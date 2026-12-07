/**
 * Interactive 2D & Enhanced 3D-Style Tree Canvas (Vector SVG + Smooth Physics Interpolation)
 * Features:
 * - Realistic 3D spherical radial lighting gradients, specular highlights, drop shadows, glowing halos
 * - Standard 2D flat mode toggle
 * - Smooth coordinate interpolation during insertions, deletions, and AVL/RBT rotations
 * - Animated directional edges & active traversal pulses
 * - Dashed curved predecessor/successor arrows for Threaded Binary Trees
 * - RBT structural color preservation with glowing state rings & optional NIL leaf nodes
 * - Zoom, Pan, Fit-to-Screen, Reset Camera, Click-to-Select, Hover Tooltips, and PNG/SVG Export
 */

import { computeTreeLayout } from './layout-engine.js';
import { escapeHtml, getBalanceFactor } from './tree-core.js';
import { extractThreadLinks } from './algorithms/threaded.js';

const STATE_PALETTES = {
  normal: { c1: '#60a5fa', c2: '#2563eb', c3: '#1e3a8a', flat: '#3b82f6', stroke: '#93c5fd', text: '#ffffff', glow: 'rgba(59,130,246,0.45)' },
  active: { c1: '#fef08a', c2: '#eab308', c3: '#854d0e', flat: '#eab308', stroke: '#fde047', text: '#0f172a', glow: 'rgba(234,179,8,0.75)' },
  found: { c1: '#6ee7b7', c2: '#10b981', c3: '#065f46', flat: '#10b981', stroke: '#34d399', text: '#06281e', glow: 'rgba(16,185,129,0.72)' },
  visited: { c1: '#e9d5ff', c2: '#a855f7', c3: '#581c87', flat: '#a855f7', stroke: '#c084fc', text: '#ffffff', glow: 'rgba(168,85,247,0.65)' },
  delete: { c1: '#fca5a5', c2: '#ef4444', c3: '#7f1d1d', flat: '#ef4444', stroke: '#f87171', text: '#ffffff', glow: 'rgba(239,68,68,0.78)' },
  orange: { c1: '#fed7aa', c2: '#f97316', c3: '#9a3412', flat: '#f97316', stroke: '#fb923c', text: '#0f172a', glow: 'rgba(249,115,22,0.78)' },
  rb_red: { c1: '#fca5a5', c2: '#dc2626', c3: '#7f1d1d', flat: '#dc2626', stroke: '#fca5a5', text: '#ffffff', glow: 'rgba(220,38,38,0.55)' },
  rb_black: { c1: '#64748b', c2: '#1e293b', c3: '#020617', flat: '#1e293b', stroke: '#94a3b8', text: '#f8fafc', glow: 'rgba(148,163,184,0.4)' },
};

export class TreeCanvasVisualizer {
  constructor(container, { onSelectNode, onHoverNode } = {}) {
    this.container = container;
    this.onSelectNode = onSelectNode || (() => {});
    this.onHoverNode = onHoverNode || (() => {});

    this.renderMode = '3d-style'; // '2d' | '3d-style'
    this.showStats = true;
    this.showNil = false;
    this.selectedId = null;

    this.tree = null;
    this.treeType = 'bst';
    this.highlights = {};
    this.activeEdge = null;
    this.comparisonExpr = '';

    // Camera transform in SVG space
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.bounds = { minX: 0, maxX: 600, minY: 0, maxY: 400, width: 600, height: 400 };

    // Previous node positions for smooth interpolation
    this.prevPositions = new Map();
    this.animPositions = new Map();
    this.rafId = null;

    this._initDOM();
    this._bindPanZoom();
  }

  _initDOM() {
    this.container.innerHTML = `
      <svg class="tree-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Interactive Binary Tree Visualization">
        <defs>
          ${Object.entries(STATE_PALETTES)
            .map(
              ([k, p]) => `
            <radialGradient id="sphere-${k}" cx="33%" cy="28%" r="68%">
              <stop offset="0%" stop-color="${p.c1}" />
              <stop offset="52%" stop-color="${p.c2}" />
              <stop offset="100%" stop-color="${p.c3}" />
            </radialGradient>`
            )
            .join('')}
          <filter id="node-shadow-3d" x="-35%" y="-35%" width="170%" height="180%">
            <feDropShadow dx="0" dy="7" stdDeviation="5" flood-color="#020617" flood-opacity="0.42" />
          </filter>
          <filter id="node-glow" x="-45%" y="-45%" width="190%" height="190%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker id="arrow-normal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--edge-color, #64748b)" />
          </marker>
          <marker id="arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#facc15" />
          </marker>
          <marker id="arrow-lthread" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#06b6d4" />
          </marker>
          <marker id="arrow-rthread" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#a855f7" />
          </marker>
        </defs>
        <g class="tree-viewport">
          <g class="layer-threads"></g>
          <g class="layer-edges"></g>
          <g class="layer-nil"></g>
          <g class="layer-nodes"></g>
          <g class="layer-badges"></g>
        </g>
      </svg>
      <div class="canvas-empty-state hidden">
        <div class="empty-icon">🌳</div>
        <p><strong>Empty Tree</strong></p>
        <p>Insert a node, enter values, or load a preset to begin.</p>
      </div>
    `;

    this.svg = this.container.querySelector('.tree-svg');
    this.viewport = this.container.querySelector('.tree-viewport');
    this.layerThreads = this.container.querySelector('.layer-threads');
    this.layerEdges = this.container.querySelector('.layer-edges');
    this.layerNil = this.container.querySelector('.layer-nil');
    this.layerNodes = this.container.querySelector('.layer-nodes');
    this.layerBadges = this.container.querySelector('.layer-badges');
    this.emptyEl = this.container.querySelector('.canvas-empty-state');
  }

  _bindPanZoom() {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startPanX = 0;
    let startPanY = 0;

    this.svg.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.tree-node-group')) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startPanX = this.panX;
      startPanY = this.panY;
      this.svg.style.cursor = 'grabbing';
    });

    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      this.panX = startPanX + (e.clientX - startX);
      this.panY = startPanY + (e.clientY - startY);
      this._applyTransform();
    });

    window.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      this.svg.style.cursor = 'grab';
    });

    this.svg.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        this.setZoom(this.zoom * factor, e.offsetX, e.offsetY);
      },
      { passive: false }
    );
  }

  setZoom(nextZoom, pivotX = null, pivotY = null) {
    const clamped = Math.max(0.25, Math.min(3.2, nextZoom));
    if (pivotX !== null && pivotY !== null) {
      const ratio = clamped / this.zoom;
      this.panX = pivotX - ratio * (pivotX - this.panX);
      this.panY = pivotY - ratio * (pivotY - this.panY);
    }
    this.zoom = clamped;
    this._applyTransform();
  }

  zoomIn() {
    const rect = this.container.getBoundingClientRect();
    this.setZoom(this.zoom * 1.18, rect.width / 2, rect.height / 2);
  }

  zoomOut() {
    const rect = this.container.getBoundingClientRect();
    this.setZoom(this.zoom * 0.84, rect.width / 2, rect.height / 2);
  }

  resetCamera() {
    this.fitToScreen();
  }

  fitToScreen() {
    const rect = this.container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (!this.tree) {
      this.zoom = 1;
      this.panX = rect.width / 2 - 200;
      this.panY = rect.height / 2 - 130;
      this._applyTransform();
      return;
    }
    const { minX, minY, width, height } = this.bounds;
    const scaleX = (rect.width - 36) / width;
    const scaleY = (rect.height - 36) / height;
    this.zoom = Math.max(0.28, Math.min(1.35, Math.min(scaleX, scaleY)));
    this.panX = (rect.width - width * this.zoom) / 2 - minX * this.zoom;
    this.panY = (rect.height - height * this.zoom) / 2 - minY * this.zoom;
    this._applyTransform();
  }

  _applyTransform() {
    this.viewport.setAttribute('transform', `translate(${this.panX.toFixed(1)}, ${this.panY.toFixed(1)}) scale(${this.zoom.toFixed(3)})`);
  }

  setRenderMode(mode) {
    this.renderMode = mode;
    this.render({
      tree: this.tree,
      treeType: this.treeType,
      highlights: this.highlights,
      activeEdge: this.activeEdge,
      comparisonExpr: this.comparisonExpr,
    });
  }

  setShowStats(val) {
    this.showStats = Boolean(val);
    this.render({
      tree: this.tree,
      treeType: this.treeType,
      highlights: this.highlights,
      activeEdge: this.activeEdge,
      comparisonExpr: this.comparisonExpr,
    });
  }

  setShowNil(val) {
    this.showNil = Boolean(val);
    this.render({
      tree: this.tree,
      treeType: this.treeType,
      highlights: this.highlights,
      activeEdge: this.activeEdge,
      comparisonExpr: this.comparisonExpr,
    });
  }

  setSelectedId(id) {
    this.selectedId = id;
    this.render({
      tree: this.tree,
      treeType: this.treeType,
      highlights: this.highlights,
      activeEdge: this.activeEdge,
      comparisonExpr: this.comparisonExpr,
    });
  }

  render({ tree, treeType, highlights = {}, activeEdge = null, comparisonExpr = '', fit = false }) {
    const prevTreeWasEmpty = !this.tree;
    this.tree = tree;
    this.treeType = treeType;
    this.highlights = highlights || {};
    this.activeEdge = activeEdge;
    this.comparisonExpr = comparisonExpr;

    if (!tree) {
      this.emptyEl.classList.remove('hidden');
      this.layerThreads.innerHTML = '';
      this.layerEdges.innerHTML = '';
      this.layerNil.innerHTML = '';
      this.layerNodes.innerHTML = '';
      this.layerBadges.innerHTML = '';
      this.prevPositions.clear();
      return;
    }

    this.emptyEl.classList.add('hidden');
    const layout = computeTreeLayout(tree, {
      xSpacing: treeType === 'rbt' && this.showNil ? 92 : 78,
      ySpacing: 98,
      showNil: treeType === 'rbt' && this.showNil,
    });
    this.bounds = layout.bounds;

    if (prevTreeWasEmpty || fit) {
      this.fitToScreen();
    }

    // Smoothly interpolate node positions from previous coordinates
    if (this.rafId) cancelAnimationFrame(this.rafId);

    const targets = new Map();
    const starts = new Map();
    layout.nodes.forEach((entry) => {
      targets.set(entry.id, { x: entry.x, y: entry.y });
      const prev = this.prevPositions.get(entry.id);
      starts.set(entry.id, prev ? { ...prev } : { x: entry.x, y: Math.max(0, entry.y - 28) });
    });

    const duration = 260;
    const t0 = performance.now();

    const frameTick = (now) => {
      const rawT = Math.min(1, (now - t0) / duration);
      const ease = 1 - Math.pow(1 - rawT, 3);
      this.animPositions.clear();
      layout.nodes.forEach((entry) => {
        const s = starts.get(entry.id);
        const tg = targets.get(entry.id);
        const cx = s.x + (tg.x - s.x) * ease;
        const cy = s.y + (tg.y - s.y) * ease;
        this.animPositions.set(entry.id, { x: cx, y: cy });
        this.prevPositions.set(entry.id, { x: cx, y: cy });
      });
      this._paintLayout(layout);
      if (rawT < 1) {
        this.rafId = requestAnimationFrame(frameTick);
      } else {
        this.rafId = null;
      }
    };

    this.rafId = requestAnimationFrame(frameTick);
  }

  _paintLayout(layout) {
    const is3D = this.renderMode === '3d-style';
    const r = 24;

    // 1. Edges
    const edgesHtml = layout.edges
      .map((e) => {
        const p1 = this.animPositions.get(e.from.id) || e.from;
        const p2 = this.animPositions.get(e.to.id) || e.to;
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy) || 1;
        const x1 = p1.x + (dx / dist) * (r * 0.95);
        const y1 = p1.y + (dy / dist) * (r * 0.95);
        const x2 = p2.x - (dx / dist) * (r + 5);
        const y2 = p2.y - (dy / dist) * (r + 5);

        const isActive =
          this.activeEdge &&
          ((this.activeEdge[0] === e.from.id && this.activeEdge[1] === e.to.id) ||
            (this.activeEdge[0] === e.to.id && this.activeEdge[1] === e.from.id));

        const ctrlY = (y1 + y2) / 2;
        const d = is3D
          ? `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${ctrlY.toFixed(1)}, ${x2.toFixed(1)} ${ctrlY.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`
          : `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;

        return `
          <g class="tree-edge ${isActive ? 'edge-active' : ''}">
            <path d="${d}" fill="none"
              stroke="${isActive ? '#facc15' : 'var(--edge-color, #64748b)'}"
              stroke-width="${isActive ? 3.5 : 2.2}"
              marker-end="url(#${isActive ? 'arrow-active' : 'arrow-normal'})" />
            ${
              isActive && this.activeEdge[2]
                ? `<text x="${((x1 + x2) / 2).toFixed(1)}" y="${((y1 + y2) / 2 - 6).toFixed(1)}" text-anchor="middle" class="edge-label">${escapeHtml(this.activeEdge[2])}</text>`
                : ''
            }
          </g>
        `;
      })
      .join('');
    this.layerEdges.innerHTML = edgesHtml;

    // 2. Threaded Binary Tree Dashed Arrows
    if (this.treeType === 'threaded') {
      const threads = extractThreadLinks(this.tree);
      this.layerThreads.innerHTML = threads
        .map((th) => {
          const fromPos = this.animPositions.get(th.fromId);
          const toPos = this.animPositions.get(th.toId);
          if (!fromPos || !toPos) return '';
          const isActiveThread =
            this.activeEdge && this.activeEdge[0] === th.fromId && this.activeEdge[1] === th.toId;
          const isPred = th.kind === 'predecessor';
          const sx = fromPos.x + (isPred ? -r * 0.78 : r * 0.78);
          const sy = fromPos.y + r * 0.55;
          const ex = toPos.x + (isPred ? 8 : -8);
          const ey = toPos.y + r + 5;
          const midX = (sx + ex) / 2 + (isPred ? -36 : 36);
          const midY = Math.max(sy, ey) + 28;
          return `
            <path d="M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}"
              fill="none"
              stroke="${isActiveThread ? '#facc15' : isPred ? '#06b6d4' : '#a855f7'}"
              stroke-width="${isActiveThread ? 2.8 : 1.8}"
              stroke-dasharray="5,4"
              marker-end="url(#${isPred ? 'arrow-lthread' : 'arrow-rthread'})"
              opacity="${isActiveThread ? 1 : 0.78}" />
          `;
        })
        .join('');
    } else {
      this.layerThreads.innerHTML = '';
    }

    // 3. NIL nodes (Red-Black Tree)
    if (this.treeType === 'rbt' && this.showNil) {
      this.layerNil.innerHTML = layout.nilEdges
        .map((ne) => {
          const fp = this.animPositions.get(ne.from.id) || ne.from;
          return `<line x1="${fp.x}" y1="${fp.y + r}" x2="${ne.to.x}" y2="${ne.to.y - 10}" stroke="var(--edge-color, #64748b)" stroke-width="1.5" stroke-dasharray="3,3" opacity="0.7" />`;
        })
        .join('') +
        layout.nilNodes
          .map(
            (nil) => `
          <g transform="translate(${nil.x}, ${nil.y})">
            <rect x="-15" y="-10" width="30" height="20" rx="5" fill="#0f172a" stroke="#64748b" stroke-width="1.2" />
            <text x="0" y="3.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="#cbd5e1">NIL</text>
          </g>
        `
          )
          .join('');
    } else {
      this.layerNil.innerHTML = '';
    }

    // 4. Nodes
    const nodesHtml = layout.nodes
      .map((entry) => {
        const pos = this.animPositions.get(entry.id) || entry;
        const n = entry.node;
        const opState = this.highlights[n.id] || 'normal';
        const isRBT = this.treeType === 'rbt';
        const paletteKey = isRBT ? (n.color === 'BLACK' ? 'rb_black' : 'rb_red') : opState;
        const pal = STATE_PALETTES[paletteKey] || STATE_PALETTES.normal;
        const opPal = STATE_PALETTES[opState] || STATE_PALETTES.normal;

        const isSelected = this.selectedId === n.id;
        const showRing = isSelected || (isRBT && opState !== 'normal') || opState !== 'normal';

        const labelStr = String(n.data);
        const fontSize = labelStr.length >= 5 ? 11 : labelStr.length >= 3 ? 13 : 15;

        let subBadge = '';
        if (this.showStats) {
          if (this.treeType === 'avl') {
            const bf = getBalanceFactor(n);
            const bfBad = Math.abs(bf) > 1;
            subBadge = `<g transform="translate(0, ${r + 14})">
              <rect x="-32" y="-9" width="64" height="17" rx="6" class="node-stat-pill ${bfBad ? 'pill-bad' : ''}" />
              <text x="0" y="3" text-anchor="middle" class="node-stat-text ${bfBad ? 'text-bad' : ''}">h:${n.height} BF:${bf > 0 ? '+' + bf : bf}</text>
            </g>`;
          } else if (isRBT) {
            subBadge = `<g transform="translate(0, ${r + 14})">
              <rect x="-24" y="-9" width="48" height="17" rx="6" class="node-stat-pill" />
              <text x="0" y="3" text-anchor="middle" class="node-stat-text">${n.color}</text>
            </g>`;
          } else if (this.treeType === 'min-heap' || this.treeType === 'max-heap') {
            const idxLabel = n.heapIndex !== undefined ? `[${n.heapIndex}]` : '';
            if (idxLabel) {
              subBadge = `<g transform="translate(0, ${r + 14})">
                <rect x="-18" y="-9" width="36" height="17" rx="6" class="node-stat-pill" />
                <text x="0" y="3" text-anchor="middle" class="node-stat-text">${idxLabel}</text>
              </g>`;
            }
          } else if (this.treeType === 'expression' && n.evaluatedVal !== null && n.evaluatedVal !== undefined) {
            subBadge = `<g transform="translate(0, ${r + 14})">
              <rect x="-26" y="-9" width="52" height="17" rx="6" class="node-stat-pill pill-eval" />
              <text x="0" y="3" text-anchor="middle" class="node-stat-text">= ${escapeHtml(String(n.evaluatedVal))}</text>
            </g>`;
          } else if (this.treeType === 'threaded') {
            subBadge = `<g transform="translate(0, ${r + 14})">
              <rect x="-32" y="-9" width="64" height="17" rx="6" class="node-stat-pill" />
              <text x="0" y="3" text-anchor="middle" class="node-stat-text">L:${n.lthread ? 'T' : 'C'} R:${n.rthread ? 'T' : 'C'}</text>
            </g>`;
          } else {
            subBadge = `<g transform="translate(0, ${r + 14})">
              <rect x="-23" y="-9" width="46" height="16" rx="5" class="node-stat-pill" />
              <text x="0" y="2.5" text-anchor="middle" class="node-stat-text">h:${n.height ?? 0}</text>
            </g>`;
          }
        }

        const stateBadge =
          isRBT && opState !== 'normal'
            ? `<g transform="translate(0, ${-r - 12})">
                <rect x="-28" y="-8" width="56" height="15" rx="5" fill="${opPal.c2}" />
                <text x="0" y="2.5" text-anchor="middle" font-size="9" font-weight="800" fill="${opPal.text}">${opState.toUpperCase()}</text>
              </g>`
            : '';

        return `
          <g class="tree-node-group ${opState !== 'normal' ? 'is-highlighted' : ''}" data-node-id="${escapeHtml(n.id)}" transform="translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})" style="cursor:pointer;">
            ${
              showRing
                ? `<circle cx="0" cy="0" r="${r + (isSelected ? 7 : 5)}" fill="none" stroke="${isSelected ? '#38bdf8' : opPal.stroke}" stroke-width="${isSelected ? 3 : 2.6}" stroke-dasharray="${isSelected ? '5,3' : 'none'}" opacity="0.92" />`
                : ''
            }
            <circle cx="0" cy="0" r="${r}"
              fill="${is3D ? `url(#sphere-${paletteKey})` : pal.flat}"
              stroke="${pal.stroke}"
              stroke-width="${is3D ? 1.5 : 2.4}"
              filter="${is3D ? (opState !== 'normal' ? 'url(#node-glow)' : 'url(#node-shadow-3d)') : 'none'}" />
            ${
              is3D
                ? `<ellipse cx="-7" cy="-9" rx="7" ry="4" fill="rgba(255,255,255,0.28)" transform="rotate(-25 -7 -9)" pointer-events="none" />`
                : ''
            }
            <text x="0" y="${fontSize * 0.35}" text-anchor="middle" font-size="${fontSize}" font-weight="800" fill="${pal.text}" pointer-events="none">${escapeHtml(labelStr)}</text>
            ${stateBadge}
            ${subBadge}
          </g>
        `;
      })
      .join('');

    this.layerNodes.innerHTML = nodesHtml;

    // Bind click & hover events directly
    this.layerNodes.querySelectorAll('.tree-node-group').forEach((el) => {
      const id = el.getAttribute('data-node-id');
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onSelectNode(id);
      });
      el.addEventListener('mouseenter', (e) => {
        this.onHoverNode(id, e);
      });
      el.addEventListener('mouseleave', () => {
        this.onHoverNode(null, null);
      });
    });

    // Comparison banner inside SVG corner if active
    if (this.comparisonExpr) {
      const pos = layout.nodes[0] ? this.animPositions.get(layout.nodes[0].id) || layout.nodes[0] : { x: 200, y: 40 };
      this.layerBadges.innerHTML = `
        <g transform="translate(${pos.x.toFixed(1)}, ${(pos.y - 44).toFixed(1)})">
          <rect x="-110" y="-14" width="220" height="24" rx="12" class="cmp-pill-bg" />
          <text x="0" y="2" text-anchor="middle" class="cmp-pill-text">${escapeHtml(this.comparisonExpr)}</text>
        </g>
      `;
    } else {
      this.layerBadges.innerHTML = '';
    }
  }

  exportSVG(filename = 'binary-tree.svg') {
    const clone = this.svg.cloneNode(true);
    clone.setAttribute('width', Math.ceil(this.bounds.width));
    clone.setAttribute('height', Math.ceil(this.bounds.height));
    const vp = clone.querySelector('.tree-viewport');
    vp.setAttribute('transform', `translate(${-this.bounds.minX}, ${-this.bounds.minY}) scale(1)`);
    const serializer = new XMLSerializer();
    const blob = new Blob([serializer.serializeToString(clone)], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  exportPNG(filename = 'binary-tree.png') {
    const clone = this.svg.cloneNode(true);
    const w = Math.max(600, Math.ceil(this.bounds.width * 1.5));
    const h = Math.max(400, Math.ceil(this.bounds.height * 1.5));
    clone.setAttribute('width', w);
    clone.setAttribute('height', h);
    clone.setAttribute('viewBox', `${this.bounds.minX} ${this.bounds.minY} ${this.bounds.width} ${this.bounds.height}`);
    const vp = clone.querySelector('.tree-viewport');
    vp.removeAttribute('transform');

    // Resolve CSS vars inside exported SVG so standalone PNG renders cleanly
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const bgColor = isLight ? '#f8fafc' : '#0f172a';
    const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    styleEl.textContent = `
      .node-stat-pill { fill: ${isLight ? '#e2e8f0' : '#1e293b'}; stroke: #64748b; stroke-width: 1; }
      .node-stat-text { font-family: sans-serif; font-size: 9.5px; font-weight: 700; fill: ${isLight ? '#0f172a' : '#e2e8f0'}; }
      .edge-label { font-family: sans-serif; font-size: 11px; font-weight: 700; fill: #eab308; }
      .cmp-pill-bg { fill: #1e293b; stroke: #38bdf8; }
      .cmp-pill-text { font-family: sans-serif; font-size: 11px; font-weight: 700; fill: #f8fafc; }
    `;
    clone.insertBefore(styleEl, clone.firstChild);

    const svgStr = new XMLSerializer().serializeToString(clone).replace(/var\(--edge-color,\s*#64748b\)/g, isLight ? '#475569' : '#94a3b8');
    const img = new Image();
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        const pUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement('a');
        a.href = pUrl;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(pUrl), 1000);
      }, 'image/png');
    };
    img.src = url;
  }
}
