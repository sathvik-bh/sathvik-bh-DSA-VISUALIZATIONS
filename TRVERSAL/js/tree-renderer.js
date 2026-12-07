/**
 * tree-renderer.js
 * Interactive 2D & 3D-style SVG Binary Tree Renderer with radial shading,
 * animated directional arrows, Morris dashed purple threads, pan/zoom/fit,
 * node selection, and SVG/PNG export.
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var instanceCounter = 0;

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] !== undefined && attrs[k] !== null) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
    }
    return el;
  }

  /**
   * Reusable SVG TreeCanvas instance.
   */
  function TreeRenderer(container, options) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.uid = 'ttv-svg-' + (++instanceCounter);
    this.options = Object.assign({
      mode3D: true,
      nodeRadius: 25,
      levelGap: 88,
      minXGap: 68,
      showVisitNumbers: true,
      showTraversalPath: true,
      showVisitedEdges: true,
      showCompletedNodes: true,
      showPendingNodes: true,
      interactive: true,
      compact: false,
      onNodeClick: null
    }, options || {});

    this.root = null;
    this.layout = null;
    this.step = null;
    this.selectedNodeId = null;

    this.view = { scale: 1, tx: 0, ty: 0 };
    this._dragging = false;
    this._dragStart = { x: 0, y: 0, tx: 0, ty: 0 };
    this._didPan = false;

    this._initDOM();
  }

  TreeRenderer.prototype._initDOM = function () {
    if (!this.container) return;
    this.container.innerHTML = '';
    this.container.classList.add('ttv-canvas-host');

    this.svg = createSvgEl('svg', {
      'class': 'ttv-tree-svg',
      width: '100%',
      height: '100%',
      xmlns: SVG_NS
    });

    this.defs = createSvgEl('defs');
    this._buildDefs();
    this.svg.appendChild(this.defs);

    this.viewport = createSvgEl('g', { 'class': 'ttv-svg-viewport' });
    this.levelLayer = createSvgEl('g', { 'class': 'ttv-layer-levels' });
    this.edgeLayer = createSvgEl('g', { 'class': 'ttv-layer-edges' });
    this.threadLayer = createSvgEl('g', { 'class': 'ttv-layer-threads' });
    this.nodeLayer = createSvgEl('g', { 'class': 'ttv-layer-nodes' });
    this.overlayLayer = createSvgEl('g', { 'class': 'ttv-layer-overlay' });

    this.viewport.appendChild(this.levelLayer);
    this.viewport.appendChild(this.edgeLayer);
    this.viewport.appendChild(this.threadLayer);
    this.viewport.appendChild(this.nodeLayer);
    this.viewport.appendChild(this.overlayLayer);
    this.svg.appendChild(this.viewport);

    this.container.appendChild(this.svg);

    if (this.options.interactive) {
      this._bindPanZoom();
    }

    var self = this;
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(function () {
        if (self.root && self.container.offsetParent !== null) {
          self.fitToScreen();
        }
      });
      this._ro.observe(this.container);
    } else if (typeof global.addEventListener === 'function') {
      global.addEventListener('resize', function () {
        if (self.root && self.container.offsetParent !== null) {
          self.fitToScreen();
        }
      });
    }
  };

  TreeRenderer.prototype._buildDefs = function () {
    var uid = this.uid;
    var palette = {
      blue:   ['#93c5fd', '#3b82f6', '#1d4ed8'],
      yellow: ['#fef08a', '#facc15', '#ca8a04'],
      green:  ['#86efac', '#22c55e', '#15803d'],
      purple: ['#e9d5ff', '#a855f7', '#6b21a8'],
      orange: ['#fed7aa', '#f97316', '#c2410c'],
      red:    ['#fecaca', '#ef4444', '#b91c1c'],
      grey:   ['#f1f5f9', '#cbd5e1', '#64748b']
    };

    for (var name in palette) {
      if (Object.prototype.hasOwnProperty.call(palette, name)) {
        var stops = palette[name];
        var grad = createSvgEl('radialGradient', {
          id: uid + '-grad-' + name,
          cx: '34%', cy: '30%', r: '68%'
        });
        grad.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': '0.92' }));
        grad.appendChild(createSvgEl('stop', { offset: '22%', 'stop-color': stops[0] }));
        grad.appendChild(createSvgEl('stop', { offset: '68%', 'stop-color': stops[1] }));
        grad.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': stops[2] }));
        this.defs.appendChild(grad);
      }
    }

    // Drop shadow filter
    var shadow = createSvgEl('filter', { id: uid + '-shadow', x: '-30%', y: '-30%', width: '160%', height: '160%' });
    shadow.appendChild(createSvgEl('feDropShadow', {
      dx: '0', dy: '4', stdDeviation: '3.5', 'flood-color': '#0f172a', 'flood-opacity': '0.18'
    }));
    this.defs.appendChild(shadow);

    // Active glow filter
    var glow = createSvgEl('filter', { id: uid + '-glow', x: '-45%', y: '-45%', width: '190%', height: '190%' });
    glow.appendChild(createSvgEl('feGaussianBlur', { stdDeviation: '4.5', result: 'blur' }));
    var merge = createSvgEl('feMerge');
    merge.appendChild(createSvgEl('feMergeNode', { in: 'blur' }));
    merge.appendChild(createSvgEl('feMergeNode', { in: 'SourceGraphic' }));
    glow.appendChild(merge);
    this.defs.appendChild(glow);

    // Arrowhead markers
    function addMarker(id, color) {
      var m = createSvgEl('marker', {
        id: id, viewBox: '0 0 10 10', refX: '8.5', refY: '5',
        markerWidth: '6.5', markerHeight: '6.5', orient: 'auto-start-reverse'
      });
      m.appendChild(createSvgEl('path', { d: 'M 0 1.5 L 9 5 L 0 8.5 z', fill: color }));
      return m;
    }
    this.defs.appendChild(addMarker(uid + '-arrow-inactive', '#94a3b8'));
    this.defs.appendChild(addMarker(uid + '-arrow-active', '#06b6d4'));
    this.defs.appendChild(addMarker(uid + '-arrow-visited', '#22c55e'));
    this.defs.appendChild(addMarker(uid + '-arrow-morris', '#9333ea'));
  };

  TreeRenderer.prototype._bindPanZoom = function () {
    var self = this;

    this.svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rect = self.svg.getBoundingClientRect();
      var cx = e.clientX - rect.left;
      var cy = e.clientY - rect.top;
      var factor = e.deltaY < 0 ? 1.12 : 0.89;
      self.zoomAt(factor, cx, cy);
    }, { passive: false });

    this.svg.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      self._dragging = true;
      self._didPan = false;
      self._dragStart = { x: e.clientX, y: e.clientY, tx: self.view.tx, ty: self.view.ty };
      self.svg.style.cursor = 'grabbing';
    });

    global.addEventListener('mousemove', function (e) {
      if (!self._dragging) return;
      var dx = e.clientX - self._dragStart.x;
      var dy = e.clientY - self._dragStart.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) self._didPan = true;
      self.view.tx = self._dragStart.tx + dx;
      self.view.ty = self._dragStart.ty + dy;
      self._applyTransform();
    });

    global.addEventListener('mouseup', function () {
      if (self._dragging) {
        self._dragging = false;
        self.svg.style.cursor = 'grab';
      }
    });
  };

  TreeRenderer.prototype._applyTransform = function () {
    if (!this.viewport) return;
    this.viewport.setAttribute(
      'transform',
      'translate(' + this.view.tx.toFixed(1) + ',' + this.view.ty.toFixed(1) + ') scale(' + this.view.scale.toFixed(3) + ')'
    );
  };

  TreeRenderer.prototype.zoomAt = function (factor, cx, cy) {
    var oldScale = this.view.scale;
    var newScale = Math.max(0.22, Math.min(3.2, oldScale * factor));
    var ratio = newScale / oldScale;
    this.view.tx = cx - (cx - this.view.tx) * ratio;
    this.view.ty = cy - (cy - this.view.ty) * ratio;
    this.view.scale = newScale;
    this._applyTransform();
  };

  TreeRenderer.prototype.zoomIn = function () {
    var rect = this.svg.getBoundingClientRect();
    this.zoomAt(1.2, rect.width / 2 || 200, rect.height / 2 || 150);
  };

  TreeRenderer.prototype.zoomOut = function () {
    var rect = this.svg.getBoundingClientRect();
    this.zoomAt(0.83, rect.width / 2 || 200, rect.height / 2 || 150);
  };

  TreeRenderer.prototype.resetView = function () {
    this.fitToScreen();
  };

  TreeRenderer.prototype.fitToScreen = function () {
    if (!this.svg || !this.layout) return;
    var rect = this.svg.getBoundingClientRect();
    var w = rect.width || this.container.clientWidth || 640;
    var h = rect.height || this.container.clientHeight || 420;
    var bounds = this.layout.bounds;
    var treeW = Math.max(120, bounds.maxX - bounds.minX);
    var treeH = Math.max(120, bounds.maxY - bounds.minY);
    var pad = this.options.compact ? 18 : 34;
    var scale = Math.min((w - pad * 2) / treeW, (h - pad * 2) / treeH, 1.45);
    scale = Math.max(0.25, scale);

    var centerX = (bounds.minX + bounds.maxX) / 2;
    var centerY = (bounds.minY + bounds.maxY) / 2;

    this.view.scale = scale;
    this.view.tx = (w / 2) - centerX * scale;
    this.view.ty = (h / 2) - centerY * scale;
    this._applyTransform();
  };

  TreeRenderer.prototype.setMode3D = function (enabled) {
    this.options.mode3D = !!enabled;
    this.render(this.root, this.step, { preserveView: true });
  };

  TreeRenderer.prototype.setDisplayOptions = function (opts) {
    Object.assign(this.options, opts || {});
    this.render(this.root, this.step, { preserveView: true });
  };

  TreeRenderer.prototype.setSelectedNode = function (nodeId) {
    this.selectedNodeId = nodeId;
    this.render(this.root, this.step, { preserveView: true });
  };

  /**
   * Determine semantic color state for a given node based on current animation step.
   */
  TreeRenderer.prototype._resolveNodeState = function (nodeId, step) {
    if (!step) {
      return { key: 'blue', flat: TTV.COLORS.unvisited.fill, stroke: TTV.COLORS.unvisited.stroke, statusText: 'Unvisited', dimmed: false };
    }

    var isCurrent = step.currentNodeId === nodeId;
    var isVisited = step.visitedOrderMap && !!step.visitedOrderMap[nodeId];
    var isInRecStack = step.recStackIds && step.recStackIds.indexOf(nodeId) !== -1;
    var isQueued = (step.auxQueue && step.auxQueue.some(function (q) { return q.id === nodeId; })) ||
                   (step.auxStack && step.auxStack.some(function (s) { return s.id === nodeId; })) ||
                   (step.auxStack2 && step.auxStack2.some(function (s) { return s.id === nodeId; }));
    var isHidden = step.hiddenNodeIds && step.hiddenNodeIds.indexOf(nodeId) !== -1;

    if (isCurrent) {
      return { key: 'yellow', flat: TTV.COLORS.current.fill, stroke: TTV.COLORS.current.stroke, statusText: 'Current', glow: true, dimmed: false };
    }
    if (isVisited) {
      return {
        key: 'green', flat: TTV.COLORS.visited.fill, stroke: TTV.COLORS.visited.stroke, statusText: 'Visited',
        dimmed: !this.options.showCompletedNodes
      };
    }
    if (isHidden) {
      return { key: 'grey', flat: TTV.COLORS.hidden.fill, stroke: TTV.COLORS.hidden.stroke, statusText: 'Hidden', dimmed: true };
    }
    if (isInRecStack) {
      return { key: 'purple', flat: TTV.COLORS.recStack.fill, stroke: TTV.COLORS.recStack.stroke, statusText: 'Call Stack', dimmed: false };
    }
    if (isQueued) {
      return { key: 'orange', flat: TTV.COLORS.queued.fill, stroke: TTV.COLORS.queued.stroke, statusText: 'Waiting', dimmed: false };
    }
    return {
      key: 'blue', flat: TTV.COLORS.unvisited.fill, stroke: TTV.COLORS.unvisited.stroke, statusText: 'Unvisited',
      dimmed: !this.options.showPendingNodes
    };
  };

  /**
   * Main render entry point.
   */
  TreeRenderer.prototype.render = function (root, step, renderOpts) {
    if (!this.svg) return;
    renderOpts = renderOpts || {};
    var treeChanged = (this.root !== root);
    this.root = root;
    this.step = step || null;

    this.layout = TTV.TreeEngine.computeLayout(root, {
      nodeRadius: this.options.nodeRadius,
      minXGap: this.options.minXGap,
      levelGap: this.options.levelGap
    });

    this.levelLayer.innerHTML = '';
    this.edgeLayer.innerHTML = '';
    this.threadLayer.innerHTML = '';
    this.nodeLayer.innerHTML = '';
    this.overlayLayer.innerHTML = '';

    if (!root) {
      var emptyText = createSvgEl('text', {
        x: '200', y: '115', 'text-anchor': 'middle', 'class': 'ttv-empty-tree-msg'
      });
      emptyText.textContent = 'Empty Binary Tree (root = NULL)';
      this.overlayLayer.appendChild(emptyText);
      var emptySub = createSvgEl('text', {
        x: '200', y: '140', 'text-anchor': 'middle', 'class': 'ttv-empty-tree-sub'
      });
      emptySub.textContent = 'Use Tree Builder to insert nodes or load an example.';
      this.overlayLayer.appendChild(emptySub);
      if (!renderOpts.preserveView) this.fitToScreen();
      return;
    }

    var r = this.options.nodeRadius;
    var positions = this.layout.positions;

    // 1. Highlighted BFS Level Band
    if (step && step.highlightedLevel !== null && step.highlightedLevel !== undefined) {
      var levelY = 56 + step.highlightedLevel * this.options.levelGap;
      var band = createSvgEl('rect', {
        x: this.layout.bounds.minX + 12,
        y: levelY - r - 12,
        width: Math.max(80, (this.layout.bounds.maxX - this.layout.bounds.minX) - 24),
        height: (r + 12) * 2,
        rx: 14,
        'class': 'ttv-level-band'
      });
      this.levelLayer.appendChild(band);
      var lvlTag = createSvgEl('text', {
        x: this.layout.bounds.minX + 22,
        y: levelY - r + 4,
        'class': 'ttv-level-tag'
      });
      lvlTag.textContent = 'Level ' + step.highlightedLevel;
      this.levelLayer.appendChild(lvlTag);
    }

    // 2. Standard Tree Edges
    for (var i = 0; i < this.layout.edges.length; i++) {
      var e = this.layout.edges[i];
      var p1 = positions[e.from];
      var p2 = positions[e.to];
      if (!p1 || !p2) continue;

      var dx = p2.x - p1.x;
      var dy = p2.y - p1.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var ux = dx / dist;
      var uy = dy / dist;

      var sx = p1.x + ux * (r + 1);
      var sy = p1.y + uy * (r + 1);
      var ex = p2.x - ux * (r + 4);
      var ey = p2.y - uy * (r + 4);

      var isActiveEdge = step && step.activeEdge && step.activeEdge.kind !== 'morris' &&
        ((step.activeEdge.from === e.from && step.activeEdge.to === e.to) ||
         (step.activeEdge.from === e.to && step.activeEdge.to === e.from));

      var bothVisited = step && step.visitedOrderMap &&
        step.visitedOrderMap[e.from] && step.visitedOrderMap[e.to];

      var strokeColor = '#94a3b8';
      var strokeWidth = 2.2;
      var markerId = this.uid + '-arrow-inactive';
      var edgeClass = 'ttv-edge';

      if (isActiveEdge) {
        strokeColor = TTV.COLORS.edgeActive.stroke;
        strokeWidth = 3.8;
        markerId = this.uid + '-arrow-active';
        edgeClass += ' is-active';
      } else if (bothVisited && this.options.showVisitedEdges) {
        strokeColor = '#22c55e';
        strokeWidth = 2.8;
        markerId = this.uid + '-arrow-visited';
        edgeClass += ' is-visited';
      }

      var line = createSvgEl('line', {
        x1: sx, y1: sy, x2: ex, y2: ey,
        stroke: strokeColor,
        'stroke-width': strokeWidth,
        'marker-end': 'url(#' + markerId + ')',
        'class': edgeClass
      });
      this.edgeLayer.appendChild(line);

      // Moving traversal dot on active edge
      if (isActiveEdge) {
        var pulse = createSvgEl('circle', {
          cx: (sx + ex) / 2,
          cy: (sy + ey) / 2,
          r: 5.5,
          fill: '#06b6d4',
          'class': 'ttv-edge-pulse'
        });
        this.edgeLayer.appendChild(pulse);
      }
    }

    // 3. Traversal Path polyline connecting visited nodes in visitation order
    if (step && this.options.showTraversalPath && step.visitedIds && step.visitedIds.length > 1) {
      var pts = [];
      for (var v = 0; v < step.visitedIds.length; v++) {
        var vp = positions[step.visitedIds[v]];
        if (vp) pts.push(vp.x + ',' + vp.y);
      }
      if (pts.length > 1) {
        var pathLine = createSvgEl('polyline', {
          points: pts.join(' '),
          fill: 'none',
          stroke: '#06b6d4',
          'stroke-width': '2',
          'stroke-dasharray': '5 5',
          'stroke-opacity': '0.5',
          'class': 'ttv-traversal-path'
        });
        this.edgeLayer.appendChild(pathLine);
      }
    }

    // 4. Temporary Morris Threads (dashed curved purple arrows)
    if (step && step.morrisThreads && step.morrisThreads.length > 0) {
      for (var m = 0; m < step.morrisThreads.length; m++) {
        var th = step.morrisThreads[m];
        var fp = positions[th.fromId];
        var tp = positions[th.toId];
        if (!fp || !tp) continue;
        var midX = (fp.x + tp.x) / 2 + 46;
        var midY = (fp.y + tp.y) / 2 - 12;
        var dAttr = 'M ' + (fp.x + r * 0.7) + ' ' + (fp.y - r * 0.3) +
                    ' Q ' + midX + ' ' + midY + ' ' + (tp.x + r * 0.75) + ' ' + (tp.y + r * 0.45);
        var threadPath = createSvgEl('path', {
          d: dAttr,
          fill: 'none',
          stroke: TTV.COLORS.morris.stroke,
          'stroke-width': '2.8',
          'stroke-dasharray': '7 5',
          'marker-end': 'url(#' + this.uid + '-arrow-morris)',
          'class': 'ttv-morris-thread'
        });
        this.threadLayer.appendChild(threadPath);
      }
    }

    // 5. Render Nodes
    var self = this;
    for (var id in positions) {
      if (!Object.prototype.hasOwnProperty.call(positions, id)) continue;
      var pos = positions[id];
      var state = this._resolveNodeState(id, step);
      var isSelected = (this.selectedNodeId === id);

      var g = createSvgEl('g', {
        'class': 'ttv-node-group' + (state.glow ? ' is-current' : '') + (isSelected ? ' is-selected' : '') + (state.dimmed ? ' is-dimmed' : ''),
        transform: 'translate(' + pos.x + ',' + pos.y + ')',
        'data-node-id': id,
        style: this.options.onNodeClick ? 'cursor:pointer;' : ''
      });

      if (isSelected) {
        g.appendChild(createSvgEl('circle', {
          cx: 0, cy: 0, r: r + 7,
          fill: 'none', stroke: '#0f172a', 'stroke-width': '2.2', 'stroke-dasharray': '4 3',
          'class': 'ttv-select-ring'
        }));
      }

      if (state.glow) {
        g.appendChild(createSvgEl('circle', {
          cx: 0, cy: 0, r: r + 6,
          fill: 'none', stroke: '#eab308', 'stroke-width': '3',
          'class': 'ttv-pulse-ring'
        }));
      }

      var circleAttrs = {
        cx: 0, cy: 0, r: r,
        fill: this.options.mode3D ? ('url(#' + this.uid + '-grad-' + state.key + ')') : state.flat,
        stroke: state.stroke,
        'stroke-width': state.glow ? '3' : '2',
        'class': 'ttv-node-circle'
      };
      if (this.options.mode3D) {
        circleAttrs.filter = state.glow ? ('url(#' + this.uid + '-glow)') : ('url(#' + this.uid + '-shadow)');
      }
      g.appendChild(createSvgEl('circle', circleAttrs));

      // Subtle 3D specular gleam
      if (this.options.mode3D) {
        g.appendChild(createSvgEl('ellipse', {
          cx: -r * 0.28, cy: -r * 0.34, rx: r * 0.32, ry: r * 0.17,
          fill: '#ffffff', 'fill-opacity': '0.45',
          transform: 'rotate(-24 ' + (-r * 0.28) + ' ' + (-r * 0.34) + ')',
          'pointer-events': 'none'
        }));
      }

      // Node value text
      var valStr = String(pos.value);
      var fontSize = valStr.length >= 4 ? 12 : (valStr.length === 3 ? 13.5 : 15.5);
      var textColor = (state.key === 'yellow' || state.key === 'grey') ? '#0f172a' : '#ffffff';
      var label = createSvgEl('text', {
        x: 0, y: 1,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        fill: textColor,
        'font-size': fontSize,
        'font-weight': '700',
        'class': 'ttv-node-label'
      });
      label.textContent = valStr;
      g.appendChild(label);

      // Visitation order badge (#1, #2...)
      var visitNum = step && step.visitedOrderMap ? step.visitedOrderMap[id] : null;
      if (visitNum && this.options.showVisitNumbers) {
        var bx = r * 0.78;
        var by = -r * 0.78;
        g.appendChild(createSvgEl('circle', {
          cx: bx, cy: by, r: 10.5,
          fill: '#0f172a', stroke: '#ffffff', 'stroke-width': '1.6',
          'class': 'ttv-visit-badge-bg'
        }));
        var bTxt = createSvgEl('text', {
          x: bx, y: by + 0.5,
          'text-anchor': 'middle', 'dominant-baseline': 'central',
          fill: '#ffffff', 'font-size': '10', 'font-weight': '700'
        });
        bTxt.textContent = String(visitNum);
        g.appendChild(bTxt);
      }

      // Click handler
      (function (nodeObj) {
        g.addEventListener('click', function (ev) {
          if (self._didPan) return;
          ev.stopPropagation();
          if (typeof self.options.onNodeClick === 'function') {
            self.options.onNodeClick(nodeObj);
          }
        });
      })(pos.node);

      this.nodeLayer.appendChild(g);
    }

    if (treeChanged && !renderOpts.preserveView) {
      this.fitToScreen();
    } else {
      this._applyTransform();
    }
  };

  /**
   * Export current SVG visualization to standalone SVG text.
   */
  TreeRenderer.prototype.exportSVGString = function () {
    if (!this.svg || !this.layout) return '';
    var clone = this.svg.cloneNode(true);
    var b = this.layout.bounds;
    var w = Math.max(400, b.maxX - b.minX + 40);
    var h = Math.max(260, b.maxY - b.minY + 40);
    clone.setAttribute('viewBox', (b.minX - 20) + ' ' + (b.minY - 20) + ' ' + w + ' ' + h);
    clone.setAttribute('width', w);
    clone.setAttribute('height', h);
    var vp = clone.querySelector('.ttv-svg-viewport');
    if (vp) vp.setAttribute('transform', 'translate(0,0) scale(1)');
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
  };

  /**
   * Export current visualization as PNG via offscreen canvas.
   */
  TreeRenderer.prototype.exportPNG = function (filename, bgColor) {
    var svgStr = this.exportSVGString();
    if (!svgStr) return;
    var b = this.layout.bounds;
    var w = Math.max(600, Math.round((b.maxX - b.minX + 40) * 1.5));
    var h = Math.max(360, Math.round((b.maxY - b.minY + 40) * 1.5));

    var img = new Image();
    var svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(svgBlob);

    img.onload = function () {
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = bgColor || '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      canvas.toBlob(function (pngBlob) {
        if (!pngBlob) return;
        var a = document.createElement('a');
        a.href = URL.createObjectURL(pngBlob);
        a.download = filename || 'tree-traversal.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      });
    };
    img.src = url;
  };

  TTV.TreeRenderer = TreeRenderer;

})(typeof window !== 'undefined' ? window : globalThis);
