/**
 * tree-renderer.js
 * Interactive 2D / 3D-style SVG Binary Search Tree renderer.
 * Supports radial 3D sphere shading, animated active paths, moving directional
 * indicators, Morris temporary purple dashed thread curves, level bands,
 * pan/zoom/fit/reset, node selection, and SVG/PNG export.
 */
(function (global) {
    'use strict';

    var NS = global.BSTVisualizer = global.BSTVisualizer || {};
    var SVG_NS = 'http://www.w3.org/2000/svg';

    var uidCounter = 1;

    function createSvgEl(tag, attrs) {
        var el = document.createElementNS(SVG_NS, tag);
        if (attrs) {
            Object.keys(attrs).forEach(function (k) {
                el.setAttribute(k, String(attrs[k]));
            });
        }
        return el;
    }

    /**
     * TreeRenderer manages rendering and viewport interaction for a single SVG element.
     */
    function TreeRenderer(svgElement, options) {
        this.svg = svgElement;
        this.uid = 'tr' + (uidCounter++);
        this.options = Object.assign({
            mode3D: true,
            interactive: true,
            nodeRadius: 24,
            xSpacing: 74,
            ySpacing: 92,
            padding: 64,
            showVisitationNumbers: true,
            showTraversalPaths: true,
            showCompletedHighlights: true,
            showAddresses: false,
            onNodeClick: null,
            onNodeHover: null
        }, options || {});

        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.selectedNodeId = null;
        this.errorNodeIds = [];
        this.lastRoot = null;
        this.lastSnapshot = null;
        this.lastLayout = null;
        this._isDragging = false;
        this._dragMoved = false;
        this._dragStart = { x: 0, y: 0 };

        this._initSvgStructure();
        if (this.options.interactive) {
            this._bindInteractions();
        }
    }

    TreeRenderer.prototype._initSvgStructure = function () {
        this.svg.innerHTML = '';
        this.svg.setAttribute('class', (this.svg.getAttribute('class') || '') + ' bst-svg-canvas');

        var defs = createSvgEl('defs');
        var id = this.uid;

        // 3D Sphere Radial Gradients
        var palettes = [
            { name: 'blue',   hi: '#93c5fd', mid: '#3b82f6', lo: '#1d4ed8' },
            { name: 'yellow', hi: '#fef08a', mid: '#eab308', lo: '#a16207' },
            { name: 'green',  hi: '#86efac', mid: '#22c55e', lo: '#15803d' },
            { name: 'orange', hi: '#fed7aa', mid: '#f97316', lo: '#c2410c' },
            { name: 'purple', hi: '#d8b4fe', mid: '#a855f7', lo: '#6b21a8' },
            { name: 'grey',   hi: '#e2e8f0', mid: '#94a3b8', lo: '#475569' },
            { name: 'red',    hi: '#fecaca', mid: '#ef4444', lo: '#b91c1c' }
        ];

        palettes.forEach(function (p) {
            var grad = createSvgEl('radialGradient', {
                id: id + '-grad-' + p.name,
                cx: '35%', cy: '30%', r: '70%', fx: '30%', fy: '25%'
            });
            grad.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': p.hi }));
            grad.appendChild(createSvgEl('stop', { offset: '52%', 'stop-color': p.mid }));
            grad.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': p.lo }));
            defs.appendChild(grad);
        });

        // Soft drop shadow filter for 3D depth
        var shadow = createSvgEl('filter', {
            id: id + '-shadow',
            x: '-30%', y: '-30%', width: '160%', height: '160%'
        });
        shadow.appendChild(createSvgEl('feDropShadow', {
            dx: '0', dy: '4', stdDeviation: '4',
            'flood-color': '#0f172a', 'flood-opacity': '0.22'
        }));
        defs.appendChild(shadow);

        // Glow filter for active node
        var glow = createSvgEl('filter', {
            id: id + '-glow',
            x: '-50%', y: '-50%', width: '200%', height: '200%'
        });
        glow.appendChild(createSvgEl('feDropShadow', {
            dx: '0', dy: '0', stdDeviation: '6',
            'flood-color': '#eab308', 'flood-opacity': '0.75'
        }));
        defs.appendChild(glow);

        // Arrow markers
        function addMarker(name, color) {
            var m = createSvgEl('marker', {
                id: id + '-arrow-' + name,
                viewBox: '0 0 10 10',
                refX: '8', refY: '5',
                markerWidth: '6', markerHeight: '6',
                orient: 'auto-start-reverse'
            });
            m.appendChild(createSvgEl('path', {
                d: 'M 0 1.5 L 9 5 L 0 8.5 z',
                fill: color
            }));
            defs.appendChild(m);
        }
        addMarker('cyan', '#06b6d4');
        addMarker('thread', '#9333ea');
        addMarker('backtrack', '#8b5cf6');

        this.svg.appendChild(defs);

        this.viewportG = createSvgEl('g', { class: 'bst-viewport' });
        this.bandsG = createSvgEl('g', { class: 'bst-level-bands' });
        this.edgesG = createSvgEl('g', { class: 'bst-edges-layer' });
        this.threadsG = createSvgEl('g', { class: 'bst-threads-layer' });
        this.indicatorsG = createSvgEl('g', { class: 'bst-indicators-layer' });
        this.nodesG = createSvgEl('g', { class: 'bst-nodes-layer' });

        this.viewportG.appendChild(this.bandsG);
        this.viewportG.appendChild(this.edgesG);
        this.viewportG.appendChild(this.threadsG);
        this.viewportG.appendChild(this.indicatorsG);
        this.viewportG.appendChild(this.nodesG);
        this.svg.appendChild(this.viewportG);
    };

    TreeRenderer.prototype._bindInteractions = function () {
        var self = this;

        this.svg.addEventListener('pointerdown', function (e) {
            if (e.button !== 0) return;
            // Don't start pan if clicking directly on a node
            if (e.target && e.target.closest && e.target.closest('.bst-node-group')) {
                return;
            }
            self._isDragging = true;
            self._dragMoved = false;
            self._dragStart = { x: e.clientX - self.panX, y: e.clientY - self.panY };
            self.svg.classList.add('bst-grabbing');
        });

        global.addEventListener('pointermove', function (e) {
            if (!self._isDragging) return;
            self._dragMoved = true;
            self.panX = e.clientX - self._dragStart.x;
            self.panY = e.clientY - self._dragStart.y;
            self._applyTransform();
        });

        global.addEventListener('pointerup', function () {
            if (self._isDragging) {
                self._isDragging = false;
                self.svg.classList.remove('bst-grabbing');
            }
        });

        this.svg.addEventListener('wheel', function (e) {
            e.preventDefault();
            var rect = self.svg.getBoundingClientRect();
            var mx = e.clientX - rect.left;
            var my = e.clientY - rect.top;
            var factor = e.deltaY < 0 ? 1.12 : 0.89;
            var nextZoom = Math.max(0.35, Math.min(2.8, self.zoom * factor));
            var scaleRatio = nextZoom / self.zoom;
            self.panX = mx - (mx - self.panX) * scaleRatio;
            self.panY = my - (my - self.panY) * scaleRatio;
            self.zoom = nextZoom;
            self._applyTransform();
        }, { passive: false });
    };

    TreeRenderer.prototype._applyTransform = function () {
        this.viewportG.setAttribute(
            'transform',
            'translate(' + this.panX.toFixed(1) + ',' + this.panY.toFixed(1) + ') scale(' + this.zoom.toFixed(3) + ')'
        );
    };

    TreeRenderer.prototype.setOption = function (key, value) {
        this.options[key] = value;
        if (this.lastRoot !== undefined) {
            this.render(this.lastRoot, this.lastSnapshot);
        }
    };

    TreeRenderer.prototype.zoomIn = function () {
        this.setZoom(Math.min(2.8, this.zoom * 1.2));
    };

    TreeRenderer.prototype.zoomOut = function () {
        this.setZoom(Math.max(0.35, this.zoom * 0.83));
    };

    TreeRenderer.prototype.setZoom = function (nextZoom) {
        var rect = this.svg.getBoundingClientRect();
        var cx = (rect.width || 600) / 2;
        var cy = (rect.height || 400) / 2;
        var clamped = Math.max(0.35, Math.min(2.8, nextZoom));
        var ratio = clamped / this.zoom;
        this.panX = cx - (cx - this.panX) * ratio;
        this.panY = cy - (cy - this.panY) * ratio;
        this.zoom = clamped;
        this._applyTransform();
    };

    TreeRenderer.prototype.fitToScreen = function () {
        if (!this.lastLayout || this.lastLayout.nodeList.length === 0) {
            this.resetView();
            return;
        }
        var rect = this.svg.getBoundingClientRect();
        var w = rect.width || this.svg.clientWidth || 640;
        var h = rect.height || this.svg.clientHeight || 420;
        var b = this.lastLayout.bounds;
        var scaleX = (w - 32) / b.width;
        var scaleY = (h - 32) / b.height;
        var scale = Math.max(0.35, Math.min(1.35, Math.min(scaleX, scaleY)));
        this.zoom = scale;
        this.panX = (w - b.width * scale) / 2 - b.minX * scale;
        this.panY = (h - b.height * scale) / 2 - b.minY * scale;
        this._applyTransform();
    };

    TreeRenderer.prototype.resetView = function () {
        this.fitToScreen();
    };

    TreeRenderer.prototype.setSelectedNode = function (nodeId) {
        this.selectedNodeId = nodeId;
        this.render(this.lastRoot, this.lastSnapshot);
    };

    /**
     * Main render entry point. Draws edges, level bands, Morris threads,
     * directional flow indicators, and 2D/3D nodes cleanly.
     */
    TreeRenderer.prototype.render = function (root, snapshot, extra) {
        this.lastRoot = root;
        this.lastSnapshot = snapshot || null;
        extra = extra || {};

        var layout = NS.BSTree.computeLayout(root, {
            xSpacing: this.options.xSpacing,
            ySpacing: this.options.ySpacing,
            padding: this.options.padding
        });
        var firstRender = !this.lastLayout || this.lastLayout.nodeList.length !== layout.nodeList.length;
        this.lastLayout = layout;

        this.bandsG.innerHTML = '';
        this.edgesG.innerHTML = '';
        this.threadsG.innerHTML = '';
        this.indicatorsG.innerHTML = '';
        this.nodesG.innerHTML = '';

        if (!root || layout.nodeList.length === 0) {
            var emptyText = createSvgEl('text', {
                x: '50%', y: '50%',
                'text-anchor': 'middle',
                'dominant-baseline': 'middle',
                class: 'bst-empty-tree-label'
            });
            emptyText.textContent = 'Empty BST (root == NULL) — Insert values or load an example';
            this.nodesG.appendChild(emptyText);
            return layout;
        }

        var r = this.options.nodeRadius;
        var visitedMap = {};
        var visitedSet = new Set();
        var queuedSet = new Set();
        var frameSet = new Set();
        var skippedSet = new Set();
        var destroyedSet = new Set();
        var levelHighlightSet = new Set();
        var activePathKeys = new Set();
        var currentNodeId = null;

        if (snapshot) {
            snapshot.visitedIds.forEach(function (id, idx) {
                visitedSet.add(id);
                visitedMap[id] = idx + 1;
            });
            (snapshot.queuedIds || []).forEach(function (id) { queuedSet.add(id); });
            (snapshot.activeFrameNodeIds || []).forEach(function (id) { frameSet.add(id); });
            (snapshot.skippedIds || []).forEach(function (id) { skippedSet.add(id); });
            (snapshot.destroyedIds || []).forEach(function (id) { destroyedSet.add(id); });
            (snapshot.levelHighlightIds || []).forEach(function (id) { levelHighlightSet.add(id); });
            currentNodeId = snapshot.currentNodeId;
            if (this.options.showTraversalPaths && snapshot.activePathEdges) {
                snapshot.activePathEdges.forEach(function (e) {
                    activePathKeys.add(e.fromId + '->' + e.toId);
                });
            }
        }

        // Level highlight band (especially clear during Level Order & Zigzag)
        if (snapshot && snapshot.currentLevel !== null && snapshot.levelHighlightIds && snapshot.levelHighlightIds.length > 0) {
            var bandY = this.options.padding + snapshot.currentLevel * this.options.ySpacing;
            var band = createSvgEl('rect', {
                x: layout.bounds.minX + 12,
                y: bandY - r - 10,
                width: Math.max(120, layout.bounds.width - 24),
                height: (r + 10) * 2,
                rx: 14,
                class: 'bst-level-band'
            });
            var lvlTag = createSvgEl('text', {
                x: layout.bounds.minX + 24,
                y: bandY - r + 4,
                class: 'bst-level-band-text'
            });
            lvlTag.textContent = 'Level ' + snapshot.currentLevel;
            this.bandsG.appendChild(band);
            this.bandsG.appendChild(lvlTag);
        }

        // Render normal parent-child edges
        var self = this;
        layout.edges.forEach(function (edge) {
            var from = layout.nodes[edge.fromId];
            var to = layout.nodes[edge.toId];
            if (!from || !to) return;

            var isSkipped = skippedSet.has(to.id) || skippedSet.has(from.id);
            var isCurrentEdge = snapshot && snapshot.activeEdge &&
                ((snapshot.activeEdge.fromId === from.id && snapshot.activeEdge.toId === to.id) ||
                 (snapshot.activeEdge.fromId === to.id && snapshot.activeEdge.toId === from.id));
            var inPath = activePathKeys.has(from.id + '->' + to.id) || activePathKeys.has(to.id + '->' + from.id);

            var edgeClass = 'bst-edge';
            if (isSkipped) edgeClass += ' bst-edge-skipped';
            else if (isCurrentEdge) edgeClass += ' bst-edge-active';
            else if (inPath) edgeClass += ' bst-edge-path';

            // Slight graceful curve for visual polish
            var dx = to.x - from.x;
            var dy = to.y - from.y;
            var dist = Math.hypot(dx, dy) || 1;
            var x1 = from.x + (dx / dist) * r;
            var y1 = from.y + (dy / dist) * r;
            var x2 = to.x - (dx / dist) * r;
            var y2 = to.y - (dy / dist) * r;

            var line = createSvgEl('line', {
                x1: x1, y1: y1, x2: x2, y2: y2,
                class: edgeClass
            });
            if (isCurrentEdge && snapshot.activeEdge.type !== 'thread') {
                line.setAttribute('marker-end', 'url(#' + self.uid + '-arrow-' +
                    (snapshot.activeEdge.type === 'backtrack' ? 'backtrack' : 'cyan') + ')');
            }
            self.edgesG.appendChild(line);
        });

        // Render temporary Morris threaded links (dashed purple curved arrows)
        if (snapshot && snapshot.morrisThreads && snapshot.morrisThreads.length > 0) {
            snapshot.morrisThreads.forEach(function (t) {
                var from = layout.nodes[t.fromId];
                var to = layout.nodes[t.toId];
                if (!from || !to) return;

                var midX = Math.max(from.x, to.x) + 42;
                var midY = (from.y + to.y) / 2;
                var d = 'M ' + (from.x + r * 0.7) + ' ' + (from.y - r * 0.4) +
                        ' Q ' + midX + ' ' + midY + ' ' +
                        (to.x + r * 0.75) + ' ' + (to.y + r * 0.45);
                var threadPath = createSvgEl('path', {
                    d: d,
                    class: 'bst-morris-thread',
                    'marker-end': 'url(#' + self.uid + '-arrow-thread)'
                });
                self.threadsG.appendChild(threadPath);
            });
        }

        // Moving directional indicator on active edge
        if (snapshot && snapshot.activeEdge) {
            var eFrom = layout.nodes[snapshot.activeEdge.fromId];
            var eTo = layout.nodes[snapshot.activeEdge.toId];
            if (eFrom && eTo) {
                var dot = createSvgEl('circle', {
                    cx: (eFrom.x + eTo.x) / 2,
                    cy: (eFrom.y + eTo.y) / 2,
                    r: 5,
                    class: snapshot.activeEdge.type === 'thread'
                        ? 'bst-moving-indicator bst-indicator-thread'
                        : 'bst-moving-indicator'
                });
                var animX = createSvgEl('animate', {
                    attributeName: 'cx',
                    values: eFrom.x + ';' + eTo.x,
                    dur: '0.65s',
                    repeatCount: 'indefinite'
                });
                var animY = createSvgEl('animate', {
                    attributeName: 'cy',
                    values: eFrom.y + ';' + eTo.y,
                    dur: '0.65s',
                    repeatCount: 'indefinite'
                });
                dot.appendChild(animX);
                dot.appendChild(animY);
                this.indicatorsG.appendChild(dot);
            }
        }

        // Render Nodes
        var use3D = !!this.options.mode3D;
        var flatFills = {
            blue: '#3b82f6',
            yellow: '#eab308',
            green: '#22c55e',
            orange: '#f97316',
            purple: '#a855f7',
            grey: '#94a3b8',
            red: '#ef4444'
        };

        layout.nodeList.forEach(function (nodeInfo) {
            var isCurrent = currentNodeId === nodeInfo.id;
            var isVisited = visitedSet.has(nodeInfo.id);
            var isQueued = queuedSet.has(nodeInfo.id);
            var isInFrame = frameSet.has(nodeInfo.id);
            var isSkipped = skippedSet.has(nodeInfo.id);
            var isDestroyed = destroyedSet.has(nodeInfo.id);
            var isSelected = self.selectedNodeId === nodeInfo.id;
            var isError = self.errorNodeIds.indexOf(nodeInfo.id) !== -1 || (extra.wrongNodeId === nodeInfo.id);

            var colorKey = 'blue';
            var stateLabel = 'Unvisited';
            if (isError || isDestroyed) {
                colorKey = 'red';
                stateLabel = isDestroyed ? 'Freed' : 'Invalid';
            } else if (isSkipped) {
                colorKey = 'grey';
                stateLabel = 'Skipped';
            } else if (isCurrent) {
                colorKey = 'yellow';
                stateLabel = 'Current';
            } else if (isVisited && self.options.showCompletedHighlights) {
                colorKey = 'green';
                stateLabel = 'Visited';
            } else if (isQueued) {
                colorKey = 'orange';
                stateLabel = 'Queued';
            } else if (isInFrame) {
                colorKey = 'purple';
                stateLabel = 'In Stack';
            }

            var g = createSvgEl('g', {
                class: 'bst-node-group' +
                    (isCurrent ? ' is-current' : '') +
                    (isSkipped ? ' is-skipped' : '') +
                    (isDestroyed ? ' is-destroyed' : '') +
                    (isSelected ? ' is-selected' : ''),
                transform: 'translate(' + nodeInfo.x + ',' + nodeInfo.y + ')',
                'data-node-id': nodeInfo.id,
                'data-node-val': nodeInfo.data,
                tabindex: self.options.interactive ? '0' : '-1',
                role: 'button',
                'aria-label': 'BST node ' + nodeInfo.data + ', status ' + stateLabel
            });

            // Outer purple recursion frame ring if node is on active call stack
            if (isInFrame && !isDestroyed) {
                g.appendChild(createSvgEl('circle', {
                    cx: 0, cy: 0, r: r + 7,
                    class: 'bst-recursion-halo'
                }));
            }

            // Outer selection or active pulse ring
            if (isCurrent) {
                g.appendChild(createSvgEl('circle', {
                    cx: 0, cy: 0, r: r + 10,
                    class: 'bst-active-pulse-ring'
                }));
            } else if (isSelected) {
                g.appendChild(createSvgEl('circle', {
                    cx: 0, cy: 0, r: r + 6,
                    class: 'bst-selected-ring'
                }));
            }

            // Main node sphere / circle
            var circleAttrs = {
                cx: 0, cy: 0, r: r,
                class: 'bst-node-circle bst-node-' + colorKey,
                fill: use3D ? 'url(#' + self.uid + '-grad-' + colorKey + ')' : flatFills[colorKey]
            };
            if (use3D) {
                circleAttrs.filter = isCurrent
                    ? 'url(#' + self.uid + '-glow)'
                    : 'url(#' + self.uid + '-shadow)';
            }
            g.appendChild(createSvgEl('circle', circleAttrs));

            // Specular highlight gloss in 3D mode
            if (use3D && !isDestroyed) {
                g.appendChild(createSvgEl('ellipse', {
                    cx: -r * 0.28,
                    cy: -r * 0.34,
                    rx: r * 0.38,
                    ry: r * 0.2,
                    transform: 'rotate(-24 ' + (-r * 0.28) + ' ' + (-r * 0.34) + ')',
                    fill: 'rgba(255,255,255,0.34)',
                    'pointer-events': 'none'
                }));
            }

            // Node value text
            var valText = createSvgEl('text', {
                x: 0, y: 1,
                'text-anchor': 'middle',
                'dominant-baseline': 'middle',
                class: 'bst-node-value' + (String(nodeInfo.data).length >= 4 ? ' is-compact' : '') +
                    (colorKey === 'yellow' || colorKey === 'grey' ? ' is-dark-ink' : '')
            });
            valText.textContent = isDestroyed ? 'FREE' : String(nodeInfo.data);
            g.appendChild(valText);

            // Visitation order badge (#1, #2, ...)
            if (self.options.showVisitationNumbers && visitedMap[nodeInfo.id]) {
                var badgeG = createSvgEl('g', {
                    transform: 'translate(' + (r * 0.78) + ',' + (-r * 0.78) + ')',
                    class: 'bst-visit-badge'
                });
                badgeG.appendChild(createSvgEl('circle', { cx: 0, cy: 0, r: 10, class: 'bst-visit-badge-bg' }));
                var bTxt = createSvgEl('text', {
                    x: 0, y: 0.5,
                    'text-anchor': 'middle',
                    'dominant-baseline': 'middle',
                    class: 'bst-visit-badge-text'
                });
                bTxt.textContent = String(visitedMap[nodeInfo.id]);
                badgeG.appendChild(bTxt);
                g.appendChild(badgeG);
            }

            // Optional simulated address label underneath node
            if (self.options.showAddresses) {
                var addrTxt = createSvgEl('text', {
                    x: 0, y: r + 14,
                    'text-anchor': 'middle',
                    class: 'bst-node-addr-label'
                });
                addrTxt.textContent = nodeInfo.addr;
                g.appendChild(addrTxt);
            }

            // Tooltip via <title>
            var titleEl = createSvgEl('title');
            titleEl.textContent = 'Key: ' + nodeInfo.data +
                ' | Addr: ' + nodeInfo.addr + ' (sim)' +
                ' | Depth: ' + nodeInfo.depth +
                ' | Status: ' + stateLabel;
            g.appendChild(titleEl);

            if (self.options.interactive) {
                g.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (self.options.onNodeClick) {
                        self.options.onNodeClick(nodeInfo);
                    }
                });
                g.addEventListener('keydown', function (e) {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (self.options.onNodeClick) {
                            self.options.onNodeClick(nodeInfo);
                        }
                    }
                });
            }

            self.nodesG.appendChild(g);
        });

        if (firstRender) {
            this.fitToScreen();
        } else {
            this._applyTransform();
        }
        return layout;
    };

    /**
     * Generates a clean standalone SVG string with embedded CSS for export.
     */
    TreeRenderer.prototype.serializeSVGString = function () {
        var clone = this.svg.cloneNode(true);
        var b = this.lastLayout ? this.lastLayout.bounds : { minX: 0, minY: 0, width: 800, height: 500 };
        var vp = clone.querySelector('.bst-viewport');
        if (vp) vp.setAttribute('transform', 'translate(0,0) scale(1)');
        clone.setAttribute('xmlns', SVG_NS);
        clone.setAttribute('viewBox', b.minX + ' ' + b.minY + ' ' + b.width + ' ' + b.height);
        clone.setAttribute('width', Math.max(800, Math.round(b.width)));
        clone.setAttribute('height', Math.max(500, Math.round(b.height)));

        var style = createSvgEl('style');
        style.textContent = [
            'svg { background: #ffffff; font-family: Inter, Segoe UI, Arial, sans-serif; }',
            '.bst-edge { stroke: #94a3b8; stroke-width: 2.5; }',
            '.bst-edge-active { stroke: #06b6d4; stroke-width: 4; }',
            '.bst-edge-path { stroke: #0891b2; stroke-width: 3; }',
            '.bst-edge-skipped { stroke: #cbd5e1; stroke-dasharray: 4 4; opacity: 0.55; }',
            '.bst-morris-thread { fill: none; stroke: #9333ea; stroke-width: 2.5; stroke-dasharray: 6 4; }',
            '.bst-node-circle { stroke: rgba(15,23,42,0.22); stroke-width: 1.5; }',
            '.bst-node-value { fill: #ffffff; font-weight: 700; font-size: 14px; }',
            '.bst-node-value.is-dark-ink { fill: #0f172a; }',
            '.bst-visit-badge-bg { fill: #0f172a; stroke: #ffffff; stroke-width: 1.5; }',
            '.bst-visit-badge-text { fill: #ffffff; font-size: 10px; font-weight: 700; }',
            '.bst-recursion-halo { fill: none; stroke: #9333ea; stroke-width: 2.5; stroke-dasharray: 5 3; }',
            '.bst-active-pulse-ring { fill: none; stroke: #eab308; stroke-width: 3; }',
            '.bst-level-band { fill: rgba(59,130,246,0.08); stroke: rgba(59,130,246,0.25); }',
            '.bst-level-band-text { fill: #1d4ed8; font-size: 12px; font-weight: 700; }'
        ].join('\n');
        clone.insertBefore(style, clone.firstChild);

        return new XMLSerializer().serializeToString(clone);
    };

    TreeRenderer.prototype.exportSVG = function (filename) {
        var svgStr = this.serializeSVGString();
        var blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename || 'bst-traversal.svg';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    };

    TreeRenderer.prototype.exportPNG = function (filename) {
        var svgStr = this.serializeSVGString();
        var b = this.lastLayout ? this.lastLayout.bounds : { width: 800, height: 500 };
        var w = Math.max(1000, Math.round(b.width * 1.5));
        var h = Math.max(620, Math.round(b.height * 1.5));

        var img = new Image();
        var svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        var url = URL.createObjectURL(svgBlob);
        img.onload = function () {
            var canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            URL.revokeObjectURL(url);
            canvas.toBlob(function (pngBlob) {
                if (!pngBlob) return;
                var pngUrl = URL.createObjectURL(pngBlob);
                var a = document.createElement('a');
                a.href = pngUrl;
                a.download = filename || 'bst-traversal.png';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(function () { URL.revokeObjectURL(pngUrl); }, 1000);
            }, 'image/png');
        };
        img.src = url;
    };

    NS.TreeRenderer = TreeRenderer;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = TreeRenderer;
    }
})(typeof window !== 'undefined' ? window : globalThis);
