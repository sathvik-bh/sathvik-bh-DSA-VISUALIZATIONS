/**
 * Interactive 2D / 3D-Style SVG Tree Renderer with Smooth Layout Interpolation
 * -----------------------------------------------------------------------------
 * Namespace: window.AVLApp.Renderer
 */
(function (global) {
  'use strict';

  var AVLApp = global.AVLApp = global.AVLApp || {};
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var PALETTE = {
    normal:     { id: 'normal',     gradA: '#60a5fa', gradB: '#2563eb', flat: '#dbeafe', stroke: '#1d4ed8', text: '#ffffff', flatText: '#1e3a8a', badge: 'OK' },
    active:     { id: 'active',     gradA: '#fde047', gradB: '#ca8a04', flat: '#fef9c3', stroke: '#a16207', text: '#1f2937', flatText: '#713f12', badge: 'EXM' },
    green:      { id: 'green',      gradA: '#4ade80', gradB: '#16a34a', flat: '#dcfce7', stroke: '#15803d', text: '#ffffff', flatText: '#14532d', badge: 'BAL' },
    unbalanced: { id: 'unbalanced', gradA: '#f87171', gradB: '#dc2626', flat: '#fee2e2', stroke: '#b91c1c', text: '#ffffff', flatText: '#7f1d1d', badge: 'UNB' },
    pivot:      { id: 'pivot',      gradA: '#fb923c', gradB: '#ea580c', flat: '#ffedd5', stroke: '#c2410c', text: '#ffffff', flatText: '#7c2d12', badge: 'PIV' },
    visited:    { id: 'visited',    gradA: '#c084fc', gradB: '#9333ea', flat: '#f3e8ff', stroke: '#7e22ce', text: '#ffffff', flatText: '#581c87', badge: 'VIS' },
    path:       { id: 'path',       gradA: '#22d3ee', gradB: '#0891b2', flat: '#cffafe', stroke: '#0e7490', text: '#ffffff', flatText: '#164e63', badge: 'PTH' },
    dim:        { id: 'dim',        gradA: '#cbd5e1', gradB: '#94a3b8', flat: '#f1f5f9', stroke: '#64748b', text: '#334155', flatText: '#475569', badge: 'OFF' }
  };

  function el(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] !== undefined && attrs[k] !== null) {
          node.setAttribute(k, String(attrs[k]));
        }
      }
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  /**
   * Collision-free hierarchical tree layout using inorder slot separation
   * with guaranteed minimum horizontal and vertical clearances for badges.
   */
  function computeTreeLayout(root, opts) {
    opts = opts || {};
    var nodeRadius = opts.nodeRadius || 27;
    var minXGap = opts.minXGap || 82;
    var levelGap = opts.levelGap || 106;
    var padX = opts.padX || 65;
    var padY = opts.padY || 64;

    var nodes = [];
    var edges = [];
    var byId = {};

    if (!root) {
      return { nodes: nodes, edges: edges, byId: byId, bounds: { minX: 0, minY: 0, maxX: 400, maxY: 260, width: 400, height: 260 } };
    }

    var slot = 0;
    function walk(node, depth, parent) {
      if (!node) return null;
      var leftInfo = walk(node.left, depth + 1, node);
      var x = padX + slot * minXGap;
      var y = padY + depth * levelGap;
      slot++;

      var lh = node.left ? node.left.height : -1;
      var rh = node.right ? node.right.height : -1;
      var bf = lh - rh;

      var item = {
        id: node.id,
        data: node.data,
        height: node.height,
        bf: bf,
        lh: lh,
        rh: rh,
        addr: node.addr,
        depth: depth,
        x: x,
        y: y,
        parentId: parent ? parent.id : null,
        leftId: node.left ? node.left.id : null,
        rightId: node.right ? node.right.id : null
      };
      nodes.push(item);
      byId[item.id] = item;

      var rightInfo = walk(node.right, depth + 1, node);
      if (leftInfo) {
        edges.push({ fromId: item.id, toId: leftInfo.id, side: 'left' });
      }
      if (rightInfo) {
        edges.push({ fromId: item.id, toId: rightInfo.id, side: 'right' });
      }
      return item;
    }

    walk(root, 0, null);

    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].x < minX) minX = nodes[i].x;
      if (nodes[i].x > maxX) maxX = nodes[i].x;
      if (nodes[i].y < minY) minY = nodes[i].y;
      if (nodes[i].y > maxY) maxY = nodes[i].y;
    }

    minX -= (nodeRadius + 44);
    maxX += (nodeRadius + 44);
    minY -= (nodeRadius + 44);
    maxY += (nodeRadius + 62);

    return {
      nodes: nodes,
      edges: edges,
      byId: byId,
      bounds: {
        minX: minX,
        minY: minY,
        maxX: maxX,
        maxY: maxY,
        width: Math.max(240, maxX - minX),
        height: Math.max(220, maxY - minY)
      }
    };
  }

  function TreeCanvas(containerEl, options) {
    this.container = containerEl;
    this.options = Object.assign({
      mode3D: true,
      showLabels: true,
      nodeRadius: 27,
      minXGap: 84,
      levelGap: 108,
      interactive: true,
      autoFit: true,
      onNodeClick: null,
      emptyText: 'Empty AVL Tree — Insert a value or load an example to begin'
    }, options || {});

    this.currentTree = null;
    this.currentHighlights = {};
    this.prevPositions = {};
    this.displayPositions = {};
    this.animRaf = null;
    this.durationMs = 440;

    this.view = { x: 0, y: 0, scale: 1 };
    this.isPanning = false;
    this.panStart = { x: 0, y: 0 };

    this._initSVG();
    if (this.options.interactive) {
      this._bindInteractions();
    }
  }

  TreeCanvas.prototype._initSVG = function () {
    this.container.innerHTML = '';
    this.svg = el('svg', {
      class: 'avl-svg-canvas',
      role: 'img',
      'aria-label': 'Interactive AVL Tree Visualization'
    });

    var uid = 'avl-' + Math.random().toString(36).slice(2, 8);
    this.uid = uid;

    var defs = el('defs');

    // Radial gradients for 3D-style spheres
    for (var key in PALETTE) {
      if (!Object.prototype.hasOwnProperty.call(PALETTE, key)) continue;
      var p = PALETTE[key];
      var grad = el('radialGradient', {
        id: uid + '-grad-' + key,
        cx: '35%', cy: '30%', r: '70%', fx: '30%', fy: '25%'
      });
      grad.appendChild(el('stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': '0.92' }));
      grad.appendChild(el('stop', { offset: '22%', 'stop-color': p.gradA }));
      grad.appendChild(el('stop', { offset: '100%', 'stop-color': p.gradB }));
      defs.appendChild(grad);
    }

    // Soft 3D node drop shadow
    var shadow = el('filter', { id: uid + '-shadow', x: '-30%', y: '-30%', width: '160%', height: '160%' });
    shadow.appendChild(el('feDropShadow', { dx: '0', dy: '6', stdDeviation: '5', 'flood-color': '#0f172a', 'flood-opacity': '0.22' }));
    defs.appendChild(shadow);

    // Glow filter for active/unbalanced/pivot nodes
    var glow = el('filter', { id: uid + '-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' });
    glow.appendChild(el('feGaussianBlur', { stdDeviation: '4.5', result: 'coloredBlur' }));
    var merge = el('feMerge');
    merge.appendChild(el('feMergeNode', { in: 'coloredBlur' }));
    merge.appendChild(el('feMergeNode', { in: 'SourceGraphic' }));
    glow.appendChild(merge);
    defs.appendChild(glow);

    // Arrowhead markers
    var arrowColors = [
      { name: 'rot', color: '#ea580c' },
      { name: 'search', color: '#0891b2' },
      { name: 'edge', color: '#64748b' }
    ];
    arrowColors.forEach(function (ac) {
      var marker = el('marker', {
        id: uid + '-arrow-' + ac.name,
        viewBox: '0 0 10 10',
        refX: '8', refY: '5',
        markerWidth: '6.5', markerHeight: '6.5',
        orient: 'auto-start-reverse'
      });
      marker.appendChild(el('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: ac.color }));
      defs.appendChild(marker);
    });

    this.svg.appendChild(defs);

    this.viewportG = el('g', { class: 'avl-viewport' });
    this.edgesG = el('g', { class: 'avl-edges-layer' });
    this.overlaysG = el('g', { class: 'avl-overlays-layer' });
    this.nodesG = el('g', { class: 'avl-nodes-layer' });
    this.emptyG = el('g', { class: 'avl-empty-layer' });

    this.viewportG.appendChild(this.edgesG);
    this.viewportG.appendChild(this.nodesG);
    this.viewportG.appendChild(this.overlaysG);
    this.svg.appendChild(this.viewportG);
    this.svg.appendChild(this.emptyG);
    this.container.appendChild(this.svg);
  };

  TreeCanvas.prototype._bindInteractions = function () {
    var self = this;

    this.svg.addEventListener('mousedown', function (e) {
      if (e.target.closest && e.target.closest('.avl-node-group')) return;
      self.isPanning = true;
      self.panStart = { x: e.clientX - self.view.x, y: e.clientY - self.view.y };
      self.svg.classList.add('panning');
    });

    global.addEventListener('mousemove', function (e) {
      if (!self.isPanning) return;
      self.view.x = e.clientX - self.panStart.x;
      self.view.y = e.clientY - self.panStart.y;
      self._applyTransform();
    });

    global.addEventListener('mouseup', function () {
      if (self.isPanning) {
        self.isPanning = false;
        self.svg.classList.remove('panning');
      }
    });

    this.svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rect = self.svg.getBoundingClientRect();
      var mx = e.clientX - rect.left;
      var my = e.clientY - rect.top;
      var factor = e.deltaY < 0 ? 1.12 : 0.89;
      self.zoomAt(factor, mx, my);
    }, { passive: false });
  };

  TreeCanvas.prototype._applyTransform = function () {
    this.viewportG.setAttribute('transform', 'translate(' + this.view.x.toFixed(2) + ',' + this.view.y.toFixed(2) + ') scale(' + this.view.scale.toFixed(4) + ')');
  };

  TreeCanvas.prototype.zoomAt = function (factor, cx, cy) {
    var rect = this.svg.getBoundingClientRect();
    var px = cx !== undefined ? cx : rect.width / 2;
    var py = cy !== undefined ? cy : rect.height / 2;
    var newScale = Math.max(0.25, Math.min(2.8, this.view.scale * factor));
    var ratio = newScale / this.view.scale;
    this.view.x = px - (px - this.view.x) * ratio;
    this.view.y = py - (py - this.view.y) * ratio;
    this.view.scale = newScale;
    this._applyTransform();
  };

  TreeCanvas.prototype.zoomIn = function () { this.zoomAt(1.18); };
  TreeCanvas.prototype.zoomOut = function () { this.zoomAt(0.84); };

  TreeCanvas.prototype.fitToScreen = function () {
    if (!this.lastLayout || this.lastLayout.nodes.length === 0) {
      this.resetView();
      return;
    }
    var rect = this.svg.getBoundingClientRect();
    var w = rect.width || this.container.clientWidth || 720;
    var h = rect.height || this.container.clientHeight || 440;
    var b = this.lastLayout.bounds;
    var scaleX = (w - 36) / b.width;
    var scaleY = (h - 36) / b.height;
    var scale = Math.max(0.32, Math.min(1.45, Math.min(scaleX, scaleY)));
    var cx = (b.minX + b.maxX) / 2;
    var cy = (b.minY + b.maxY) / 2;
    this.view.scale = scale;
    this.view.x = w / 2 - cx * scale;
    this.view.y = h / 2 - cy * scale;
    this._applyTransform();
  };

  TreeCanvas.prototype.resetView = function () {
    var rect = this.svg.getBoundingClientRect();
    var w = rect.width || this.container.clientWidth || 720;
    if (!this.lastLayout || this.lastLayout.nodes.length === 0) {
      this.view = { x: 0, y: 0, scale: 1 };
    } else {
      var b = this.lastLayout.bounds;
      var cx = (b.minX + b.maxX) / 2;
      this.view.scale = 1;
      this.view.x = w / 2 - cx;
      this.view.y = 24 - b.minY;
    }
    this._applyTransform();
  };

  TreeCanvas.prototype.setMode3D = function (flag) {
    this.options.mode3D = !!flag;
    if (this.lastLayout) {
      this._drawFrame(this.lastLayout, this.displayPositions, this.currentHighlights);
    }
  };

  TreeCanvas.prototype.setShowLabels = function (flag) {
    this.options.showLabels = !!flag;
    if (this.lastLayout) {
      this._drawFrame(this.lastLayout, this.displayPositions, this.currentHighlights);
    }
  };

  TreeCanvas.prototype.setAnimationSpeed = function (speed) {
    var s = Math.max(0.25, speed || 1);
    this.durationMs = Math.round(440 / s);
  };

  TreeCanvas.prototype.render = function (treeRoot, highlights, immediate) {
    this.currentTree = treeRoot;
    this.currentHighlights = highlights || {};
    var layout = computeTreeLayout(treeRoot, this.options);
    this.lastLayout = layout;

    if (this.animRaf) {
      cancelAnimationFrame(this.animRaf);
      this.animRaf = null;
    }

    if (layout.nodes.length === 0) {
      this.prevPositions = {};
      this.displayPositions = {};
      this._drawEmpty();
      return;
    }
    this.emptyG.innerHTML = '';

    var targetPos = {};
    var hasPrev = false;
    for (var i = 0; i < layout.nodes.length; i++) {
      var n = layout.nodes[i];
      targetPos[n.id] = { x: n.x, y: n.y };
      if (this.displayPositions[n.id]) hasPrev = true;
    }

    if (immediate || !hasPrev) {
      this.displayPositions = targetPos;
      this.prevPositions = targetPos;
      this._drawFrame(layout, targetPos, this.currentHighlights);
      if (this.options.autoFit) this.fitToScreen();
      return;
    }

    // Smoothly interpolate from previous known positions to new layout
    var startPos = {};
    for (var j = 0; j < layout.nodes.length; j++) {
      var node = layout.nodes[j];
      if (this.displayPositions[node.id]) {
        startPos[node.id] = { x: this.displayPositions[node.id].x, y: this.displayPositions[node.id].y };
      } else if (node.parentId && this.displayPositions[node.parentId]) {
        // Newly allocated child grows out of its parent position
        startPos[node.id] = { x: this.displayPositions[node.parentId].x, y: this.displayPositions[node.parentId].y - 10 };
      } else {
        startPos[node.id] = { x: node.x, y: node.y - 24 };
      }
    }

    var self = this;
    var startTime = performance.now();
    var duration = this.durationMs;

    if (this.options.autoFit) {
      this.fitToScreen();
    }

    function tick(now) {
      var t = Math.min(1, (now - startTime) / duration);
      // Cubic ease-in-out
      var ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      var interp = {};
      for (var k = 0; k < layout.nodes.length; k++) {
        var nd = layout.nodes[k];
        var s = startPos[nd.id];
        var e = targetPos[nd.id];
        // Slight arc offset during horizontal movement for rotation visual clarity
        var dx = e.x - s.x;
        var arc = Math.abs(dx) > 10 ? Math.sin(Math.PI * ease) * Math.min(18, Math.abs(dx) * 0.08) * (dx > 0 ? -1 : 1) : 0;
        interp[nd.id] = {
          x: s.x + dx * ease,
          y: s.y + (e.y - s.y) * ease + arc
        };
      }
      self.displayPositions = interp;
      self._drawFrame(layout, interp, self.currentHighlights);

      if (t < 1) {
        self.animRaf = requestAnimationFrame(tick);
      } else {
        self.animRaf = null;
        self.displayPositions = targetPos;
        self.prevPositions = targetPos;
      }
    }

    this.animRaf = requestAnimationFrame(tick);
  };

  TreeCanvas.prototype._drawEmpty = function () {
    this.edgesG.innerHTML = '';
    this.nodesG.innerHTML = '';
    this.overlaysG.innerHTML = '';
    var rect = this.svg.getBoundingClientRect();
    var cx = (rect.width || 600) / 2;
    var cy = (rect.height || 360) / 2;
    this.emptyG.innerHTML = '';
    var g = el('g', { transform: 'translate(' + cx + ',' + cy + ')' });
    g.appendChild(el('rect', {
      x: -210, y: -40, width: 420, height: 80, rx: 14,
      class: 'avl-empty-box'
    }));
    g.appendChild(el('text', {
      x: 0, y: -6, 'text-anchor': 'middle', class: 'avl-empty-title'
    }, 'Root = NULL (Height = -1)'));
    g.appendChild(el('text', {
      x: 0, y: 18, 'text-anchor': 'middle', class: 'avl-empty-sub'
    }, this.options.emptyText));
    this.emptyG.appendChild(g);
  };

  TreeCanvas.prototype._pickStyle = function (nodeId, hl) {
    if (hl.deletedIds && hl.deletedIds.indexOf(nodeId) !== -1) return PALETTE.unbalanced;
    if (hl.unbalancedId === nodeId) return PALETTE.unbalanced;
    if (hl.pivotId === nodeId) return PALETTE.pivot;
    if (hl.activeId === nodeId) return PALETTE.active;
    if (hl.greenIds && hl.greenIds.indexOf(nodeId) !== -1) return PALETTE.green;
    if (hl.pathIds && hl.pathIds.indexOf(nodeId) !== -1) return PALETTE.path;
    if (hl.visitedIds && hl.visitedIds.indexOf(nodeId) !== -1) return PALETTE.visited;
    if (hl.dimIds && hl.dimIds.indexOf(nodeId) !== -1) return PALETTE.dim;
    return PALETTE.normal;
  };

  TreeCanvas.prototype._drawFrame = function (layout, posMap, hl) {
    var self = this;
    var r = this.options.nodeRadius;
    var is3D = this.options.mode3D;
    var showLabels = this.options.showLabels;

    this.edgesG.innerHTML = '';
    this.nodesG.innerHTML = '';
    this.overlaysG.innerHTML = '';

    // 1. Draw parent-child edges
    layout.edges.forEach(function (edge) {
      var pA = posMap[edge.fromId];
      var pB = posMap[edge.toId];
      if (!pA || !pB) return;

      var inPath = hl.pathIds && hl.pathIds.indexOf(edge.fromId) !== -1 && hl.pathIds.indexOf(edge.toId) !== -1;
      var inAffected = hl.affectedIds && hl.affectedIds.indexOf(edge.fromId) !== -1 && hl.affectedIds.indexOf(edge.toId) !== -1;
      var dimmed = hl.dimIds && (hl.dimIds.indexOf(edge.fromId) !== -1 || hl.dimIds.indexOf(edge.toId) !== -1);

      // Slight smooth quadratic curve for organic depth
      var mx = (pA.x + pB.x) / 2;
      var my = (pA.y + pB.y) / 2 - 4;
      var d = 'M ' + pA.x.toFixed(1) + ' ' + pA.y.toFixed(1) + ' Q ' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + pB.x.toFixed(1) + ' ' + pB.y.toFixed(1);

      self.edgesG.appendChild(el('path', {
        d: d,
        class: 'avl-edge' + (inPath ? ' active-path' : '') + (inAffected ? ' affected-edge' : '') + (dimmed ? ' dimmed' : ''),
        fill: 'none'
      }));
    });

    // 2. Draw nodes
    layout.nodes.forEach(function (node) {
      var pos = posMap[node.id] || { x: node.x, y: node.y };
      var style = self._pickStyle(node.id, hl);
      var isHighlighted = style.id !== 'normal' && style.id !== 'dim';
      var isDim = style.id === 'dim';
      var isSelected = hl.selectedId === node.id;

      var g = el('g', {
        class: 'avl-node-group' + (isHighlighted ? ' is-highlighted' : '') + (isDim ? ' is-dim' : '') + (isSelected ? ' is-selected' : ''),
        transform: 'translate(' + pos.x.toFixed(1) + ',' + pos.y.toFixed(1) + ')',
        'data-node-id': node.id,
        'data-node-val': node.data
      });

      // Outer halo ring for unbalanced / pivot / selected / active
      if (isHighlighted || isSelected) {
        g.appendChild(el('circle', {
          cx: 0, cy: 0, r: r + 6,
          fill: 'none',
          stroke: isSelected ? '#0f172a' : style.stroke,
          'stroke-width': isSelected ? 3 : 2.5,
          'stroke-dasharray': style.id === 'unbalanced' ? '5 3' : (style.id === 'pivot' ? '7 3' : null),
          class: 'avl-node-halo'
        }));
      }

      // Main sphere or flat circle
      g.appendChild(el('circle', {
        cx: 0, cy: 0, r: r,
        fill: is3D ? 'url(#' + self.uid + '-grad-' + style.id + ')' : style.flat,
        stroke: style.stroke,
        'stroke-width': isHighlighted ? 2.6 : 1.8,
        filter: is3D ? ('url(#' + self.uid + (isHighlighted ? '-glow' : '-shadow') + ')') : null,
        class: 'avl-node-sphere'
      }));

      // Specular rim highlight in 3D mode
      if (is3D) {
        g.appendChild(el('ellipse', {
          cx: -r * 0.28, cy: -r * 0.32, rx: r * 0.32, ry: r * 0.16,
          transform: 'rotate(-28)',
          fill: '#ffffff',
          opacity: '0.45',
          'pointer-events': 'none'
        }));
      }

      // Node value label
      g.appendChild(el('text', {
        x: 0, y: 5,
        'text-anchor': 'middle',
        fill: is3D ? style.text : style.flatText,
        class: 'avl-node-value'
      }, node.data));

      // Height & Balance Factor pills beneath node
      if (showLabels) {
        var bfStr = node.bf > 0 ? '+' + node.bf : String(node.bf);
        var isBadBF = Math.abs(node.bf) > 1;
        var pillW = 66;
        g.appendChild(el('rect', {
          x: -pillW / 2, y: r + 5, width: pillW, height: 19, rx: 9.5,
          class: 'avl-meta-pill' + (isBadBF ? ' bad-bf' : '')
        }));
        g.appendChild(el('text', {
          x: 0, y: r + 18,
          'text-anchor': 'middle',
          class: 'avl-meta-text' + (isBadBF ? ' bad-bf' : '')
        }, 'H:' + node.height + ' BF:' + bfStr));
      }

      // Role tag (UNB / PIV / T2) above node for color-independent accessibility
      if (style.id === 'unbalanced' || style.id === 'pivot') {
        var tagText = style.id === 'unbalanced' ? 'UNBALANCED' : 'PIVOT';
        var tagW = tagText.length * 6.5 + 12;
        g.appendChild(el('rect', {
          x: -tagW / 2, y: -(r + 24), width: tagW, height: 16, rx: 8,
          fill: style.stroke
        }));
        g.appendChild(el('text', {
          x: 0, y: -(r + 12.5),
          'text-anchor': 'middle',
          fill: '#ffffff',
          class: 'avl-role-tag'
        }, tagText));
      } else if (hl.rotationOverlay && hl.rotationOverlay.t2Id === node.id) {
        g.appendChild(el('rect', {
          x: -22, y: -(r + 24), width: 44, height: 16, rx: 8,
          fill: '#0f766e'
        }));
        g.appendChild(el('text', {
          x: 0, y: -(r + 12.5),
          'text-anchor': 'middle',
          fill: '#ffffff',
          class: 'avl-role-tag'
        }, 'T2 SUB'));
      }

      if (self.options.onNodeClick) {
        g.style.cursor = 'pointer';
        g.addEventListener('click', function (ev) {
          ev.stopPropagation();
          self.options.onNodeClick(node);
        });
      }

      self.nodesG.appendChild(g);
    });

    // 3. Draw search arrow or NULL pointer target
    if (hl.searchArrow) {
      var sFrom = posMap[hl.searchArrow.fromId];
      var sTo = posMap[hl.searchArrow.toId];
      if (sFrom && sTo) {
        var ctrlX = (sFrom.x + sTo.x) / 2 + (sTo.x < sFrom.x ? -22 : 22);
        var ctrlY = (sFrom.y + sTo.y) / 2 - 14;
        self.overlaysG.appendChild(el('path', {
          d: 'M ' + sFrom.x + ' ' + sFrom.y + ' Q ' + ctrlX + ' ' + ctrlY + ' ' + sTo.x + ' ' + sTo.y,
          fill: 'none',
          stroke: '#0891b2',
          'stroke-width': 3,
          'stroke-dasharray': '6 4',
          'marker-end': 'url(#' + self.uid + '-arrow-search)',
          class: 'avl-anim-dash'
        }));
        if (hl.searchArrow.label) {
          self.overlaysG.appendChild(el('rect', {
            x: ctrlX - 36, y: ctrlY - 12, width: 72, height: 20, rx: 6,
            fill: '#ecfeff', stroke: '#0891b2', 'stroke-width': 1.2
          }));
          self.overlaysG.appendChild(el('text', {
            x: ctrlX, y: ctrlY + 2, 'text-anchor': 'middle', class: 'avl-overlay-label'
          }, hl.searchArrow.label));
        }
      }
    }

    if (hl.nullTarget && posMap[hl.nullTarget.parentId]) {
      var pNode = posMap[hl.nullTarget.parentId];
      var nx = pNode.x + (hl.nullTarget.side === 'left' ? -46 : 46);
      var ny = pNode.y + 62;
      self.overlaysG.appendChild(el('line', {
        x1: pNode.x, y1: pNode.y + r, x2: nx, y2: ny - 14,
        stroke: '#dc2626', 'stroke-width': 2.2, 'stroke-dasharray': '4 3'
      }));
      self.overlaysG.appendChild(el('rect', {
        x: nx - 26, y: ny - 14, width: 52, height: 24, rx: 6,
        fill: '#fef2f2', stroke: '#dc2626', 'stroke-width': 1.8
      }));
      self.overlaysG.appendChild(el('text', {
        x: nx, y: ny + 2, 'text-anchor': 'middle', fill: '#b91c1c', class: 'avl-null-label'
      }, 'NULL'));
    }

    // 4. Draw curved directional rotation arrows
    if (hl.rotationOverlay) {
      var ro = hl.rotationOverlay;
      var pUnb = posMap[ro.unbalancedId];
      var pPiv = posMap[ro.pivotId];
      if (pUnb && pPiv) {
        var dirRight = pPiv.x < pUnb.x; // pivot on left => rotating right (clockwise)
        var arcOffset = dirRight ? -42 : 42;
        var midX = (pUnb.x + pPiv.x) / 2 + arcOffset;
        var midY = (pUnb.y + pPiv.y) / 2 - 28;
        self.overlaysG.appendChild(el('path', {
          d: 'M ' + pPiv.x + ' ' + (pPiv.y - r - 4) + ' Q ' + midX + ' ' + midY + ' ' + pUnb.x + ' ' + (pUnb.y - r - 6),
          fill: 'none',
          stroke: '#ea580c',
          'stroke-width': 3.2,
          'stroke-dasharray': '7 4',
          'marker-end': 'url(#' + self.uid + '-arrow-rot)',
          class: 'avl-anim-dash'
        }));

        var labelW = Math.max(170, ro.label.length * 6.8 + 20);
        self.overlaysG.appendChild(el('rect', {
          x: midX - labelW / 2, y: midY - 22, width: labelW, height: 22, rx: 11,
          fill: '#fff7ed', stroke: '#ea580c', 'stroke-width': 1.5
        }));
        self.overlaysG.appendChild(el('text', {
          x: midX, y: midY - 7, 'text-anchor': 'middle', fill: '#9a3412', class: 'avl-rot-banner-text'
        }, ro.label));
      }
    }
  };

  TreeCanvas.prototype.getExportSVGString = function () {
    var clone = this.svg.cloneNode(true);
    var b = this.lastLayout ? this.lastLayout.bounds : { minX: 0, minY: 0, width: 640, height: 360 };
    clone.setAttribute('xmlns', SVG_NS);
    clone.setAttribute('viewBox', b.minX + ' ' + b.minY + ' ' + b.width + ' ' + b.height);
    clone.setAttribute('width', Math.round(b.width));
    clone.setAttribute('height', Math.round(b.height));
    var vp = clone.querySelector('.avl-viewport');
    if (vp) vp.removeAttribute('transform');

    // Inject inline styles so exported SVG/PNG looks identical standalone
    var styleNode = document.createElementNS(SVG_NS, 'style');
    styleNode.textContent = [
      'text { font-family: "Segoe UI", system-ui, -apple-system, sans-serif; }',
      '.avl-node-value { font-size: 14px; font-weight: 700; }',
      '.avl-meta-pill { fill: #f8fafc; stroke: #cbd5e1; stroke-width: 1; }',
      '.avl-meta-pill.bad-bf { fill: #fef2f2; stroke: #dc2626; }',
      '.avl-meta-text { font-size: 10px; font-weight: 700; fill: #334155; }',
      '.avl-meta-text.bad-bf { fill: #b91c1c; }',
      '.avl-role-tag { font-size: 9px; font-weight: 800; letter-spacing: 0.04em; }',
      '.avl-edge { stroke: #94a3b8; stroke-width: 2.4; }',
      '.avl-edge.active-path { stroke: #0891b2; stroke-width: 3.4; }'
    ].join('\n');
    clone.insertBefore(styleNode, clone.firstChild);

    // Add clean white background rectangle
    var bgRect = el('rect', { x: b.minX, y: b.minY, width: b.width, height: b.height, fill: '#ffffff' });
    clone.insertBefore(bgRect, styleNode.nextSibling);

    return new XMLSerializer().serializeToString(clone);
  };

  TreeCanvas.prototype.exportPNGDataURL = function (callback) {
    var svgStr = this.getExportSVGString();
    var b = this.lastLayout ? this.lastLayout.bounds : { width: 640, height: 360 };
    var scale = 2;
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(b.width * scale);
    canvas.height = Math.round(b.height * scale);
    var ctx = canvas.getContext('2d');
    var img = new Image();
    var blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    img.onload = function () {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      callback(canvas.toDataURL('image/png'));
    };
    img.src = url;
  };

  AVLApp.Renderer = {
    TreeCanvas: TreeCanvas,
    computeTreeLayout: computeTreeLayout,
    PALETTE: PALETTE
  };
})(window);
