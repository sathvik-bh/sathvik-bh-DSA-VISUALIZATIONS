/**
 * Linked List 3D-Style Interactive SVG Renderer
 * Supports 2D/3D bevel modes, horizontal & circular ring layouts, bidirectional arrows,
 * accidental cycle rendering (Floyd's lab), zoom/pan, node click selection, and SVG/PNG export.
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PALETTE = {
    normal:   { fill: '#eff6ff', top: '#dbeafe', side: '#93c5fd', stroke: '#2563eb', text: '#1e3a8a', badge: '#2563eb' },
    examined: { fill: '#fef9c3', top: '#fef08a', side: '#facc15', stroke: '#ca8a04', text: '#713f12', badge: '#eab308' },
    inserted: { fill: '#dcfce7', top: '#bbf7d0', side: '#4ade80', stroke: '#16a34a', text: '#14532d', badge: '#16a34a' },
    found:    { fill: '#dcfce7', top: '#bbf7d0', side: '#4ade80', stroke: '#15803d', text: '#14532d', badge: '#16a34a' },
    deleted:  { fill: '#fee2e2', top: '#fecaca', side: '#f87171', stroke: '#dc2626', text: '#7f1d1d', badge: '#dc2626' },
    temp:     { fill: '#f3e8ff', top: '#e9d5ff', side: '#c084fc', stroke: '#9333ea', text: '#581c87', badge: '#9333ea' },
    slow:     { fill: '#cffafe', top: '#a5f3fc', side: '#22d3ee', stroke: '#0891b2', text: '#164e63', badge: '#06b6d4' },
    fast:     { fill: '#ffedd5', top: '#fed7aa', side: '#fb923c', stroke: '#ea580c', text: '#7c2d12', badge: '#f97316' },
    compared: { fill: '#ffedd5', top: '#fed7aa', side: '#fb923c', stroke: '#ea580c', text: '#7c2d12', badge: '#f97316' },
    sorted:   { fill: '#d1fae5', top: '#a7f3d0', side: '#34d399', stroke: '#059669', text: '#064e3b', badge: '#10b981' },
    freed:    { fill: '#f1f5f9', top: '#e2e8f0', side: '#cbd5e1', stroke: '#94a3b8', text: '#475569', badge: '#64748b' }
  };

  function el(tag, attrs = {}, textContent = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) node.setAttribute(k, String(v));
    }
    if (textContent !== null) node.textContent = String(textContent);
    return node;
  }

  class ListRenderer {
    constructor(containerEl, options = {}) {
      this.container = containerEl;
      this.options = {
        mode3D: true,
        showAddresses: true,
        showPointers: true,
        showPositions: true,
        layout: 'horizontal', // 'horizontal' | 'circular'
        compact: false,
        largePresentation: false,
        autoFit: true,
        onNodeClick: null,
        ...options
      };
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      this._userAdjustedView = false;
      this.selectedNodeId = null;
      this.lastSnapshot = null;
      this._svg = null;
      this._worldGroup = null;
      this._contentBBox = { x: 0, y: 0, width: 800, height: 340 };
      this._initDom();
    }

    _initDom() {
      this.container.innerHTML = '';
      this.container.classList.add('llv-canvas-host');

      this._svg = el('svg', {
        class: 'llv-svg-stage',
        width: '100%',
        height: '100%',
        role: 'img',
        'aria-label': 'Interactive Linked List Visualization'
      });

      const defs = el('defs');
      const addMarker = (id, color, refX = 8) => {
        const m = el('marker', {
          id,
          viewBox: '0 0 10 10',
          refX,
          refY: 5,
          markerWidth: 7,
          markerHeight: 7,
          orient: 'auto-start-reverse'
        });
        m.appendChild(el('path', { d: 'M 0 1.5 L 9 5 L 0 8.5 z', fill: color }));
        defs.appendChild(m);
      };

      const uid = 'm_' + Math.random().toString(36).slice(2, 7);
      this._markerUid = uid;
      addMarker(`${uid}_next`, '#2563eb');
      addMarker(`${uid}_prev`, '#7c3aed');
      addMarker(`${uid}_circ`, '#0891b2');
      addMarker(`${uid}_new`, '#16a34a');
      addMarker(`${uid}_temp`, '#9333ea');
      addMarker(`${uid}_cycle`, '#dc2626');
      addMarker(`${uid}_ptr`, '#334155');

      // Glow & drop shadow filter
      const shadow = el('filter', { id: `${uid}_shadow`, x: '-15%', y: '-20%', width: '135%', height: '150%' });
      shadow.appendChild(el('feDropShadow', { dx: '0', dy: '6', stdDeviation: '5', 'flood-color': '#0f172a', 'flood-opacity': '0.16' }));
      defs.appendChild(shadow);

      const glow = el('filter', { id: `${uid}_glow`, x: '-25%', y: '-25%', width: '150%', height: '150%' });
      glow.appendChild(el('feDropShadow', { dx: '0', dy: '0', stdDeviation: '6', 'flood-color': '#3b82f6', 'flood-opacity': '0.45' }));
      defs.appendChild(glow);

      this._svg.appendChild(defs);
      this._worldGroup = el('g', { class: 'llv-world-group' });
      this._svg.appendChild(this._worldGroup);
      this.container.appendChild(this._svg);

      this._attachPanZoom();
    }

    _attachPanZoom() {
      let dragging = false;
      let startX = 0;
      let startY = 0;

      this._svg.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.llv-node-group')) return;
        dragging = true;
        startX = e.clientX - this.panX;
        startY = e.clientY - this.panY;
        this._svg.style.cursor = 'grabbing';
      });

      global.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        this.panX = e.clientX - startX;
        this.panY = e.clientY - startY;
        this._applyTransform();
      });

      global.addEventListener('pointerup', () => {
        if (dragging) {
          dragging = false;
          this._svg.style.cursor = 'grab';
        }
      });

      this._svg.addEventListener('wheel', (e) => {
        if (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 4) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 0.9;
        this.setZoom(this.zoom * factor);
      }, { passive: false });
    }

    _applyTransform() {
      if (!this._worldGroup) return;
      this._worldGroup.setAttribute('transform', `translate(${this.panX}, ${this.panY}) scale(${this.zoom})`);
    }

    setOption(key, value) {
      this.options[key] = value;
      if (this.lastSnapshot) this.render(this.lastSnapshot);
    }

    setZoom(val) {
      this.zoom = Math.max(0.35, Math.min(2.6, Number(val) || 1));
      this._applyTransform();
    }

    zoomIn() { this._userAdjustedView = true; this.setZoom(this.zoom * 1.18); }
    zoomOut() { this._userAdjustedView = true; this.setZoom(this.zoom / 1.18); }

    resetView() {
      this._userAdjustedView = false;
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      this._applyTransform();
    }

    fitToScreen() {
      const rect = this.container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const b = this._contentBBox;
      const pad = 28;
      const scaleX = (rect.width - pad) / Math.max(200, b.width);
      const scaleY = (rect.height - pad) / Math.max(160, b.height);
      this.zoom = Math.max(0.32, Math.min(1.35, Math.min(scaleX, scaleY)));
      this.panX = (rect.width - b.width * this.zoom) / 2 - b.x * this.zoom;
      this.panY = (rect.height - b.height * this.zoom) / 2 - b.y * this.zoom;
      this._applyTransform();
    }

    render(snapshot) {
      this.lastSnapshot = snapshot;
      if (!this._worldGroup) return;
      this._worldGroup.innerHTML = '';

      if (!snapshot) return;

      const { nodes = [], detachedNodes = [], listType } = snapshot;
      const isCircular = listType === 'CSLL' || listType === 'CDLL';
      const useRing = isCircular && this.options.layout === 'circular' && nodes.length >= 2;

      if (nodes.length === 0 && detachedNodes.length === 0) {
        this._renderEmptyState(listType);
        if (this.options.autoFit && !this._userAdjustedView) this.fitToScreen();
        return;
      }

      if (useRing) {
        this._renderCircularLayout(snapshot);
      } else {
        this._renderHorizontalLayout(snapshot);
      }
      if (this.options.autoFit && !this._userAdjustedView) {
        this.fitToScreen();
      } else {
        this._applyTransform();
      }
    }

    _renderEmptyState(listType) {
      const g = el('g', { transform: 'translate(240, 140)' });
      g.appendChild(el('rect', {
        x: 0, y: 0, width: 320, height: 110, rx: 14,
        fill: '#f8fafc', stroke: '#cbd5e1', 'stroke-width': 2, 'stroke-dasharray': '6 4'
      }));
      g.appendChild(el('text', {
        x: 160, y: 40, 'text-anchor': 'middle', class: 'llv-svg-empty-title'
      }, `${listType} is Empty`));
      g.appendChild(el('text', {
        x: 160, y: 68, 'text-anchor': 'middle', class: 'llv-svg-empty-sub'
      }, 'HEAD = NULL   |   TAIL = NULL'));
      g.appendChild(el('text', {
        x: 160, y: 90, 'text-anchor': 'middle', class: 'llv-svg-empty-hint'
      }, 'Insert a node or load an example to begin'));
      this._worldGroup.appendChild(g);
      this._contentBBox = { x: 200, y: 110, width: 400, height: 180 };
    }

    _nodeDimensions(hasPrev) {
      if (this.options.compact) {
        return { w: hasPrev ? 142 : 112, h: 58, gap: 46 };
      }
      if (this.options.largePresentation) {
        return { w: hasPrev ? 196 : 156, h: 82, gap: 68 };
      }
      return { w: hasPrev ? 172 : 138, h: 72, gap: 58 };
    }

    _renderHorizontalLayout(snapshot) {
      const { nodes, detachedNodes = [], listType, headId, tailId, pointers = {}, highlights = {}, edgeHighlights = [], accidentalCycleToId } = snapshot;
      const hasPrev = listType === 'DLL' || listType === 'CDLL';
      const isCircular = listType === 'CSLL' || listType === 'CDLL';
      const dims = this._nodeDimensions(hasPrev);

      const startX = hasPrev ? 115 : 85;
      const baseY = this.options.compact ? 95 : 135;
      const positions = new Map();

      nodes.forEach((n, idx) => {
        positions.set(n.id, {
          x: startX + idx * (dims.w + dims.gap),
          y: baseY,
          node: n
        });
      });

      // Position any detached/malloc'd nodes neatly below the main chain
      detachedNodes.forEach((dn, idx) => {
        positions.set(dn.id, {
          x: startX + idx * (dims.w + dims.gap),
          y: baseY + dims.h + 95,
          node: dn
        });
      });

      // Layers: edges first, then nodes, then badges
      const edgeLayer = el('g', { class: 'llv-edge-layer' });
      const nodeLayer = el('g', { class: 'llv-node-layer' });
      const labelLayer = el('g', { class: 'llv-label-layer' });
      this._worldGroup.appendChild(edgeLayer);
      this._worldGroup.appendChild(nodeLayer);
      this._worldGroup.appendChild(labelLayer);

      const nodeMap = new Map();
      nodes.forEach((n) => nodeMap.set(n.id, n));
      detachedNodes.forEach((n) => nodeMap.set(n.id, n));

      // Draw NULL caps for linear lists
      if (!isCircular && nodes.length > 0) {
        if (hasPrev) {
          const first = positions.get(nodes[0].id);
          this._drawNullPill(edgeLayer, first.x - 76, first.y + dims.h / 2 - 13, 'NULL');
          this._drawArrow(edgeLayer, first.x, first.y + dims.h * 0.65, first.x - 20, first.y + dims.h * 0.65, 'prev');
        }
        if (!accidentalCycleToId) {
          const last = positions.get(nodes[nodes.length - 1].id);
          const nullX = last.x + dims.w + 34;
          this._drawNullPill(edgeLayer, nullX, last.y + dims.h / 2 - 13, 'NULL');
          this._drawArrow(edgeLayer, last.x + dims.w, last.y + dims.h * 0.36, nullX, last.y + dims.h * 0.36, 'next');
        }
      }

      // Draw sequential next & prev arrows
      for (let i = 0; i < nodes.length - 1; i++) {
        const u = nodes[i];
        const v = nodes[i + 1];
        const pu = positions.get(u.id);
        const pv = positions.get(v.id);

        if (u.nextId === v.id) {
          const yOff = hasPrev ? dims.h * 0.34 : dims.h * 0.5;
          const isNew = edgeHighlights.some((e) => e.fromId === u.id && e.toId === v.id && e.state === 'new');
          this._drawArrow(edgeLayer, pu.x + dims.w, pu.y + yOff, pv.x - 2, pv.y + yOff, isNew ? 'new' : 'next');
        }
        if (hasPrev && v.prevId === u.id) {
          const yOff = dims.h * 0.7;
          const isNew = edgeHighlights.some((e) => e.fromId === v.id && e.toId === u.id && e.state === 'new');
          this._drawArrow(edgeLayer, pv.x, pv.y + yOff, pu.x + dims.w + 2, pu.y + yOff, isNew ? 'new' : 'prev');
        }
      }

      // Draw non-adjacent pointer links (e.g. during reversal, temporary relinks, circular return, or Floyd's cycle)
      for (const u of [...nodes, ...detachedNodes]) {
        const pu = positions.get(u.id);
        if (!pu) continue;

        if (u.nextId && positions.has(u.nextId)) {
          const idxU = nodes.findIndex((n) => n.id === u.id);
          const idxV = nodes.findIndex((n) => n.id === u.nextId);
          const isAdjacentForward = idxU !== -1 && idxV === idxU + 1;

          if (!isAdjacentForward) {
            const pv = positions.get(u.nextId);
            if (u.id === u.nextId) {
              // Self-loop (1-node circular list)
              const loopPath = `M ${pu.x + dims.w} ${pu.y + dims.h * 0.35} C ${pu.x + dims.w + 48} ${pu.y - 35}, ${pu.x - 42} ${pu.y - 35}, ${pu.x} ${pu.y + dims.h * 0.35}`;
              this._drawCurvedPath(edgeLayer, loopPath, isCircular ? 'circ' : 'cycle');
            } else if (isCircular && idxU === nodes.length - 1 && idxV === 0) {
              // TAIL -> HEAD curved return arc underneath
              const arcY = pu.y + dims.h + 54;
              const d = `M ${pu.x + dims.w - 14} ${pu.y + dims.h} C ${pu.x + dims.w - 14} ${arcY}, ${pv.x + 14} ${arcY}, ${pv.x + 14} ${pv.y + dims.h + 2}`;
              this._drawCurvedPath(edgeLayer, d, 'circ', 'TAIL->next = HEAD');
            } else {
              // Reversal back-link or Floyd accidental cycle
              const isCycleErr = Boolean(accidentalCycleToId && u.nextId === accidentalCycleToId);
              const arcTop = Math.min(pu.y, pv.y) - (isCycleErr ? 58 : 38);
              const d = `M ${pu.x + dims.w * 0.72} ${pu.y} C ${pu.x + dims.w * 0.72} ${arcTop}, ${pv.x + dims.w * 0.3} ${arcTop}, ${pv.x + dims.w * 0.3} ${pv.y - 2}`;
              this._drawCurvedPath(edgeLayer, d, isCycleErr ? 'cycle' : 'new', isCycleErr ? 'CYCLE LINK!' : '');
            }
          }
        }

        if (hasPrev && u.prevId && positions.has(u.prevId)) {
          const idxU = nodes.findIndex((n) => n.id === u.id);
          const idxV = nodes.findIndex((n) => n.id === u.prevId);
          const isAdjacentBack = idxU !== -1 && idxV === idxU - 1;
          if (!isAdjacentBack && isCircular && idxU === 0 && idxV === nodes.length - 1) {
            if (nodes.length === 1) {
              const loopPrev = `M ${pu.x} ${pu.y + dims.h * 0.7} C ${pu.x - 45} ${pu.y + dims.h + 45}, ${pu.x + dims.w + 45} ${pu.y + dims.h + 45}, ${pu.x + dims.w} ${pu.y + dims.h * 0.7}`;
              this._drawCurvedPath(edgeLayer, loopPrev, 'prev');
            } else {
              const pv = positions.get(u.prevId);
              const arcY = pu.y + dims.h + 84;
              const d = `M ${pu.x + 14} ${pu.y + dims.h} C ${pu.x + 14} ${arcY}, ${pv.x + dims.w - 14} ${arcY}, ${pv.x + dims.w - 14} ${pv.y + dims.h + 2}`;
              this._drawCurvedPath(edgeLayer, d, 'prev', 'HEAD->prev = TAIL');
            }
          }
        }
      }

      // Draw temporary edge highlights
      for (const eh of edgeHighlights) {
        if (eh.kind === 'temp' && positions.has(eh.fromId) && positions.has(eh.toId)) {
          const p1 = positions.get(eh.fromId);
          const p2 = positions.get(eh.toId);
          this._drawArrow(edgeLayer, p1.x + dims.w * 0.5, p1.y, p2.x + dims.w * 0.5, p2.y + dims.h + 2, 'temp', true);
        }
      }

      // Render nodes
      for (const [id, pos] of positions.entries()) {
        this._drawNodeBlock(nodeLayer, pos.node, pos.x, pos.y, dims, hasPrev, highlights[id] || (pos.node.detached ? 'temp' : 'normal'), nodeMap);
      }

      // Render HEAD, TAIL, and active pointer badges cleanly stacked per node
      this._drawPointerBadges(labelLayer, positions, dims, headId, tailId, pointers);

      const maxX = Math.max(...Array.from(positions.values()).map((p) => p.x + dims.w)) + 100;
      const maxY = Math.max(...Array.from(positions.values()).map((p) => p.y + dims.h)) + (this.options.compact ? 45 : 95);
      this._contentBBox = {
        x: 10,
        y: this.options.compact ? 12 : 20,
        width: Math.max(460, maxX),
        height: Math.max(this.options.compact ? 195 : 275, maxY)
      };
    }

    _renderCircularLayout(snapshot) {
      const { nodes, detachedNodes = [], listType, headId, tailId, pointers = {}, highlights = {} } = snapshot;
      const hasPrev = listType === 'CDLL';
      const dims = this._nodeDimensions(hasPrev);
      const count = nodes.length;
      const radius = Math.max(145, Math.min(270, count * 38));
      const cx = radius + dims.w * 0.8 + 40;
      const cy = radius + dims.h + 60;

      const edgeLayer = el('g', { class: 'llv-edge-layer' });
      const nodeLayer = el('g', { class: 'llv-node-layer' });
      const labelLayer = el('g', { class: 'llv-label-layer' });
      this._worldGroup.appendChild(edgeLayer);
      this._worldGroup.appendChild(nodeLayer);
      this._worldGroup.appendChild(labelLayer);

      const positions = new Map();
      const nodeMap = new Map();
      nodes.forEach((n, i) => {
        nodeMap.set(n.id, n);
        const angle = -Math.PI / 2 + (2 * Math.PI * i) / count;
        const x = cx + radius * Math.cos(angle) - dims.w / 2;
        const y = cy + radius * Math.sin(angle) - dims.h / 2;
        positions.set(n.id, { x, y, node: n, angle });
      });

      detachedNodes.forEach((dn, idx) => {
        nodeMap.set(dn.id, dn);
        positions.set(dn.id, { x: cx + radius + dims.w + 40, y: cy - 60 + idx * 90, node: dn });
      });

      // Center ring label
      edgeLayer.appendChild(el('circle', {
        cx, cy, r: radius * 0.42,
        fill: 'none', stroke: '#cbd5e1', 'stroke-width': 1.5, 'stroke-dasharray': '5 5'
      }));
      edgeLayer.appendChild(el('text', {
        x: cx, y: cy - 4, 'text-anchor': 'middle', class: 'llv-svg-ring-label'
      }, `${listType} Ring`));
      edgeLayer.appendChild(el('text', {
        x: cx, y: cy + 16, 'text-anchor': 'middle', class: 'llv-svg-ring-sub'
      }, `${count} node(s)`));

      // Draw circular edges
      for (const n of nodes) {
        const p1 = positions.get(n.id);
        if (n.nextId && positions.has(n.nextId)) {
          const p2 = positions.get(n.nextId);
          const c1x = p1.x + dims.w / 2;
          const c1y = p1.y + dims.h / 2;
          const c2x = p2.x + dims.w / 2;
          const c2y = p2.y + dims.h / 2;
          const dx = c2x - c1x;
          const dy = c2y - c1y;
          const len = Math.hypot(dx, dy) || 1;
          const sx = c1x + (dx / len) * (dims.w * 0.44);
          const sy = c1y + (dy / len) * (dims.h * 0.52);
          const ex = c2x - (dx / len) * (dims.w * 0.48);
          const ey = c2y - (dy / len) * (dims.h * 0.56);
          const isReturn = n.id === tailId;
          this._drawArrow(edgeLayer, sx, sy, ex, ey, isReturn ? 'circ' : 'next');
        }
        if (hasPrev && n.prevId && positions.has(n.prevId)) {
          const p2 = positions.get(n.prevId);
          const mx = (p1.x + p2.x + dims.w) / 2;
          const my = (p1.y + p2.y + dims.h) / 2;
          const pullX = mx + (cx - mx) * 0.28;
          const pullY = my + (cy - my) * 0.28;
          const d = `M ${p1.x + dims.w / 2} ${p1.y + dims.h / 2} Q ${pullX} ${pullY} ${p2.x + dims.w / 2} ${p2.y + dims.h / 2}`;
          this._drawCurvedPath(edgeLayer, d, 'prev');
        }
      }

      for (const [id, pos] of positions.entries()) {
        this._drawNodeBlock(nodeLayer, pos.node, pos.x, pos.y, dims, hasPrev, highlights[id] || 'normal', nodeMap);
      }

      this._drawPointerBadges(labelLayer, positions, dims, headId, tailId, pointers);
      this._contentBBox = { x: 0, y: 0, width: cx * 2 + 60, height: cy * 2 + 40 };
    }

    _drawNodeBlock(parent, node, x, y, dims, hasPrev, role, nodeMap) {
      const pal = PALETTE[role] || PALETTE.normal;
      const isActive = role !== 'normal' && role !== 'freed';
      const isSelected = this.selectedNodeId === node.id;

      const g = el('g', {
        class: `llv-node-group llv-role-${role}`,
        transform: `translate(${x}, ${y})`,
        'data-node-id': node.id,
        style: 'cursor: pointer;'
      });

      if (this.options.mode3D) {
        const depth = 9;
        // Top 3D extruded face
        g.appendChild(el('polygon', {
          points: `0,0 ${depth},-${depth} ${dims.w + depth},-${depth} ${dims.w},0`,
          fill: pal.top,
          stroke: pal.stroke,
          'stroke-width': 1.5
        }));
        // Right 3D extruded face
        g.appendChild(el('polygon', {
          points: `${dims.w},0 ${dims.w + depth},-${depth} ${dims.w + depth},${dims.h - depth} ${dims.w},${dims.h}`,
          fill: pal.side,
          stroke: pal.stroke,
          'stroke-width': 1.5
        }));
      }

      // Main front face
      g.appendChild(el('rect', {
        x: 0, y: 0, width: dims.w, height: dims.h, rx: 6,
        fill: pal.fill,
        stroke: isSelected ? '#0f172a' : pal.stroke,
        'stroke-width': isSelected ? 3 : (isActive ? 2.5 : 1.7),
        filter: isActive ? `url(#${this._markerUid}_glow)` : `url(#${this._markerUid}_shadow)`
      }));

      // Compartments: PREV (if DLL/CDLL) | DATA | NEXT
      const prevW = hasPrev ? Math.round(dims.w * 0.26) : 0;
      const nextW = Math.round(dims.w * (hasPrev ? 0.26 : 0.36));
      const dataW = dims.w - prevW - nextW;

      if (hasPrev) {
        g.appendChild(el('line', { x1: prevW, y1: 0, x2: prevW, y2: dims.h, stroke: pal.stroke, 'stroke-width': 1.2, opacity: 0.7 }));
        g.appendChild(el('text', { x: prevW / 2, y: 15, 'text-anchor': 'middle', class: 'llv-svg-cell-lbl' }, 'PREV'));
        const prevTxt = this.options.showPointers
          ? (node.prevId && nodeMap.has(node.prevId) ? nodeMap.get(node.prevId).address : 'NULL')
          : (node.prevId ? '●' : '∅');
        g.appendChild(el('text', { x: prevW / 2, y: dims.h * 0.64, 'text-anchor': 'middle', class: 'llv-svg-ptr-txt' }, prevTxt));
      }

      // Data compartment
      const dataCx = prevW + dataW / 2;
      g.appendChild(el('text', { x: dataCx, y: 15, 'text-anchor': 'middle', class: 'llv-svg-cell-lbl' }, 'DATA'));
      g.appendChild(el('text', {
        x: dataCx,
        y: dims.h * 0.66,
        'text-anchor': 'middle',
        fill: pal.text,
        class: this.options.largePresentation ? 'llv-svg-data-lg' : 'llv-svg-data'
      }, node.data));

      // Next divider & compartment
      const nextX = prevW + dataW;
      g.appendChild(el('line', { x1: nextX, y1: 0, x2: nextX, y2: dims.h, stroke: pal.stroke, 'stroke-width': 1.2, opacity: 0.7 }));
      g.appendChild(el('text', { x: nextX + nextW / 2, y: 15, 'text-anchor': 'middle', class: 'llv-svg-cell-lbl' }, 'NEXT'));
      const nextTxt = this.options.showPointers
        ? (node.nextId && nodeMap.has(node.nextId) ? nodeMap.get(node.nextId).address : 'NULL')
        : (node.nextId ? '●' : '∅');
      g.appendChild(el('text', { x: nextX + nextW / 2, y: dims.h * 0.64, 'text-anchor': 'middle', class: 'llv-svg-ptr-txt' }, nextTxt));

      // Below node: simulated memory address + 1-based position
      const footerParts = [];
      if (this.options.showPositions && node.pos) footerParts.push(`#${node.pos}`);
      if (this.options.showAddresses && node.address) footerParts.push(node.address);
      if (footerParts.length > 0) {
        g.appendChild(el('text', {
          x: dims.w / 2,
          y: dims.h + 18,
          'text-anchor': 'middle',
          class: 'llv-svg-addr-lbl'
        }, footerParts.join(' · ')));
      }

      g.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectedNodeId = node.id;
        if (typeof this.options.onNodeClick === 'function') {
          this.options.onNodeClick(node);
        }
        if (this.lastSnapshot) this.render(this.lastSnapshot);
      });

      parent.appendChild(g);
    }

    _drawPointerBadges(layer, positions, dims, headId, tailId, pointers) {
      const grouped = new Map();
      const pushBadge = (nodeId, label, color) => {
        if (!nodeId || !positions.has(nodeId)) return;
        if (!grouped.has(nodeId)) grouped.set(nodeId, []);
        grouped.get(nodeId).push({ label, color });
      };

      pushBadge(headId, 'HEAD', '#1d4ed8');
      pushBadge(tailId, 'TAIL', '#0f766e');

      const ptrColors = {
        curr: '#ca8a04',
        prev: '#7c3aed',
        next: '#9333ea',
        newNode: '#16a34a',
        temp: '#9333ea',
        slow: '#0891b2',
        fast: '#ea580c',
        p1: '#0891b2',
        p2: '#ea580c',
        oldHead: '#64748b',
        tail: '#0f766e',
        right: '#ea580c',
        sorted: '#059669'
      };

      for (const [ptrName, targetId] of Object.entries(pointers || {})) {
        if (targetId && positions.has(targetId)) {
          pushBadge(targetId, ptrName, ptrColors[ptrName] || '#334155');
        }
      }

      for (const [nodeId, badges] of grouped.entries()) {
        const p = positions.get(nodeId);
        const cx = p.x + dims.w / 2;
        badges.forEach((b, idx) => {
          const bw = Math.max(46, b.label.length * 7.5 + 14);
          const by = p.y - 34 - idx * 24;
          layer.appendChild(el('rect', {
            x: cx - bw / 2, y: by, width: bw, height: 19, rx: 9.5,
            fill: b.color
          }));
          layer.appendChild(el('text', {
            x: cx, y: by + 13, 'text-anchor': 'middle', fill: '#ffffff', class: 'llv-svg-badge-txt'
          }, b.label));
          if (idx === 0) {
            layer.appendChild(el('line', {
              x1: cx, y1: by + 19, x2: cx, y2: p.y - 10,
              stroke: b.color, 'stroke-width': 1.8,
              'marker-end': `url(#${this._markerUid}_ptr)`
            }));
          }
        });
      }
    }

    _drawNullPill(layer, x, y, label) {
      layer.appendChild(el('rect', {
        x, y, width: 44, height: 26, rx: 6,
        fill: '#f1f5f9', stroke: '#94a3b8', 'stroke-width': 1.5
      }));
      layer.appendChild(el('text', {
        x: x + 22, y: y + 17, 'text-anchor': 'middle', class: 'llv-svg-null-txt'
      }, label));
    }

    _drawArrow(layer, x1, y1, x2, y2, kind = 'next', dashed = false) {
      const colorMap = {
        next: '#2563eb',
        prev: '#7c3aed',
        circ: '#0891b2',
        new: '#16a34a',
        temp: '#9333ea',
        cycle: '#dc2626'
      };
      const color = colorMap[kind] || '#2563eb';
      layer.appendChild(el('line', {
        x1, y1, x2, y2,
        stroke: color,
        'stroke-width': kind === 'new' ? 2.8 : 2.1,
        'stroke-dasharray': dashed || kind === 'temp' ? '5 4' : null,
        'marker-end': `url(#${this._markerUid}_${kind in colorMap ? kind : 'next'})`,
        class: 'llv-svg-arrow'
      }));
    }

    _drawCurvedPath(layer, d, kind = 'circ', label = '') {
      const colorMap = {
        next: '#2563eb',
        prev: '#7c3aed',
        circ: '#0891b2',
        new: '#16a34a',
        cycle: '#dc2626'
      };
      const color = colorMap[kind] || '#0891b2';
      layer.appendChild(el('path', {
        d,
        fill: 'none',
        stroke: color,
        'stroke-width': 2.2,
        'stroke-dasharray': kind === 'prev' ? '5 3' : null,
        'marker-end': `url(#${this._markerUid}_${kind in colorMap ? kind : 'circ'})`
      }));
      if (label) {
        // Approximate midpoint label placement from M/C coordinates
        const nums = d.match(/-?\d+(\.\d+)?/g);
        if (nums && nums.length >= 8) {
          const lx = (Number(nums[0]) + Number(nums[6])) / 2;
          const ly = (Number(nums[3]) + Number(nums[5])) / 2;
          layer.appendChild(el('text', {
            x: lx, y: ly - 4, 'text-anchor': 'middle', fill: color, class: 'llv-svg-arc-lbl'
          }, label));
        }
      }
    }

    /**
     * Serializes the SVG visualization for clean download as SVG or PNG.
     */
    exportSVGString() {
      const clone = this._svg.cloneNode(true);
      const b = this._contentBBox;
      clone.setAttribute('xmlns', SVG_NS);
      clone.setAttribute('viewBox', `${b.x} ${b.y} ${b.width} ${b.height}`);
      clone.setAttribute('width', b.width);
      clone.setAttribute('height', b.height);
      const wg = clone.querySelector('.llv-world-group');
      if (wg) wg.removeAttribute('transform');

      const style = document.createElementNS(SVG_NS, 'style');
      style.textContent = `
        svg { background: #ffffff; font-family: system-ui, -apple-system, sans-serif; }
        .llv-svg-cell-lbl { font-size: 9px; font-weight: 700; fill: #64748b; letter-spacing: 0.05em; }
        .llv-svg-data { font-size: 20px; font-weight: 800; }
        .llv-svg-data-lg { font-size: 24px; font-weight: 800; }
        .llv-svg-ptr-txt { font-size: 10px; font-family: monospace; fill: #334155; }
        .llv-svg-addr-lbl { font-size: 11px; font-family: monospace; fill: #475569; }
        .llv-svg-badge-txt { font-size: 10px; font-weight: 700; }
        .llv-svg-null-txt { font-size: 11px; font-weight: 700; fill: #475569; font-family: monospace; }
        .llv-svg-arc-lbl { font-size: 11px; font-weight: 700; }
      `;
      clone.insertBefore(style, clone.firstChild);
      return new XMLSerializer().serializeToString(clone);
    }

    downloadSVG(filename = 'linked-list-visualization.svg') {
      const svgStr = this.exportSVGString();
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    downloadPNG(filename = 'linked-list-visualization.png') {
      const svgStr = this.exportSVGString();
      const b = this._contentBBox;
      const img = new Image();
      const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = 2;
        canvas.width = Math.max(400, Math.round(b.width * scale));
        canvas.height = Math.max(260, Math.round(b.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob((pngBlob) => {
          if (!pngBlob) return;
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = filename;
          a.click();
          setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
        }, 'image/png');
      };
      img.src = url;
    }
  }

  LLV.ListRenderer = ListRenderer;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ListRenderer;
  }
})(typeof window !== 'undefined' ? window : globalThis);
