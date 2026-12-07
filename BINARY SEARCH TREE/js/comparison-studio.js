/**
 * comparison-studio.js
 * Implements:
 * 1. Four-Way Simultaneous Traversal Comparison Studio (Inorder, Preorder, Postorder, Level Order)
 * 2. Recursive vs Iterative Operation Comparison
 * 3. Inorder (Ascending) vs Reverse Inorder (Descending) Dual Lab
 * 4. Balanced vs Skewed BST Traversal Comparison Lab
 */
(function (global) {
    'use strict';

    var NS = global.BSTVisualizer = global.BSTVisualizer || {};

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    /**
     * Manages the signature 4-Way Simultaneous Comparison Studio.
     */
    function FourWayStudio(rootEl) {
        this.rootEl = rootEl;
        this.panels = [
            { id: 'inorder',   algoId: 'inorder_recursive',   title: 'Inorder (Left -> Root -> Right)',   badge: 'Sorted Ascending' },
            { id: 'preorder',  algoId: 'preorder_recursive',  title: 'Preorder (Root -> Left -> Right)',  badge: 'Top-Down Topology' },
            { id: 'postorder', algoId: 'postorder_recursive', title: 'Postorder (Left -> Right -> Root)', badge: 'Bottom-Up Safe Free' },
            { id: 'level',     algoId: 'level_order',         title: 'Level Order (BFS FIFO Queue)',      badge: 'Layer by Layer' }
        ];
        this.renderers = {};
        this.traces = {};
        this.stepIndex = 0;
        this.maxSteps = 0;
        this.speed = 1;
        this.isPlaying = false;
        this._timer = null;
        this.expandedPanel = null;
        this.currentTreeRoot = null;
    }

    FourWayStudio.prototype.mount = function (treeRoot) {
        this.currentTreeRoot = treeRoot;
        this.pause();

        var self = this;
        this.maxSteps = 0;
        this.panels.forEach(function (p) {
            var steps = NS.TraversalEngine.generateTrace(treeRoot, p.algoId);
            self.traces[p.id] = steps;
            if (steps.length > self.maxSteps) self.maxSteps = steps.length;

            var svg = self.rootEl.querySelector('[data-fourway-svg="' + p.id + '"]');
            if (svg) {
                if (!self.renderers[p.id]) {
                    self.renderers[p.id] = new NS.TreeRenderer(svg, {
                        interactive: false,
                        nodeRadius: 20,
                        xSpacing: 58,
                        ySpacing: 72,
                        padding: 42,
                        mode3D: true
                    });
                }
            }
        });

        this.stepIndex = 0;
        this._renderFrame();
        this._renderSummaryTable();
    };

    FourWayStudio.prototype.setMode3D = function (flag) {
        var self = this;
        Object.keys(this.renderers).forEach(function (k) {
            self.renderers[k].setOption('mode3D', flag);
        });
    };

    FourWayStudio.prototype.setSpeed = function (speed) {
        this.speed = Number(speed) || 1;
        if (this.isPlaying) {
            this._schedule();
        }
    };

    FourWayStudio.prototype._schedule = function () {
        var self = this;
        if (this._timer) clearTimeout(this._timer);
        if (!this.isPlaying) return;
        var delay = Math.max(100, Math.round(700 / this.speed));
        this._timer = setTimeout(function () {
            if (!self.isPlaying) return;
            if (self.stepIndex < self.maxSteps - 1) {
                self.stepIndex++;
                self._renderFrame();
                if (self.stepIndex >= self.maxSteps - 1) {
                    self.pause();
                } else {
                    self._schedule();
                }
            } else {
                self.pause();
            }
        }, delay);
    };

    FourWayStudio.prototype.play = function () {
        if (this.maxSteps <= 1) return;
        if (this.stepIndex >= this.maxSteps - 1) {
            this.stepIndex = 0;
            this._renderFrame();
        }
        this.isPlaying = true;
        this._updatePlayBtn();
        this._schedule();
    };

    FourWayStudio.prototype.pause = function () {
        if (this._timer) {
            clearTimeout(this._timer);
            this._timer = null;
        }
        this.isPlaying = false;
        this._updatePlayBtn();
    };

    FourWayStudio.prototype.nextStep = function () {
        this.pause();
        if (this.stepIndex < this.maxSteps - 1) {
            this.stepIndex++;
            this._renderFrame();
        }
    };

    FourWayStudio.prototype.prevStep = function () {
        this.pause();
        if (this.stepIndex > 0) {
            this.stepIndex--;
            this._renderFrame();
        }
    };

    FourWayStudio.prototype.restart = function () {
        this.pause();
        this.stepIndex = 0;
        this._renderFrame();
    };

    FourWayStudio.prototype.finish = function () {
        this.pause();
        this.stepIndex = Math.max(0, this.maxSteps - 1);
        this._renderFrame();
    };

    FourWayStudio.prototype.toggleExpand = function (panelId) {
        this.expandedPanel = (this.expandedPanel === panelId) ? null : panelId;
        var grid = this.rootEl.querySelector('.bst-fourway-grid');
        var cards = this.rootEl.querySelectorAll('.bst-fourway-card');
        var self = this;
        if (grid) {
            grid.classList.toggle('has-expanded', !!this.expandedPanel);
        }
        cards.forEach(function (card) {
            var id = card.getAttribute('data-fourway-card');
            var isExp = self.expandedPanel === id;
            card.classList.toggle('is-expanded', isExp);
            card.classList.toggle('is-collapsed', !!self.expandedPanel && !isExp);
            var btn = card.querySelector('[data-fourway-expand]');
            if (btn) btn.textContent = isExp ? 'Restore Grid' : 'Expand';
        });
        Object.keys(this.renderers).forEach(function (k) {
            self.renderers[k].fitToScreen();
        });
    };

    FourWayStudio.prototype._updatePlayBtn = function () {
        var btn = this.rootEl.querySelector('#fourway-play-btn');
        if (btn) btn.textContent = this.isPlaying ? 'Pause All' : 'Play All';
    };

    FourWayStudio.prototype._renderFrame = function () {
        var self = this;
        var stepCounter = this.rootEl.querySelector('#fourway-step-counter');
        if (stepCounter) {
            stepCounter.textContent = 'Step ' + (this.stepIndex + 1) + ' / ' + Math.max(1, this.maxSteps);
        }

        this.panels.forEach(function (p) {
            var steps = self.traces[p.id] || [];
            if (steps.length === 0) return;
            var localIdx = Math.min(self.stepIndex, steps.length - 1);
            var snap = steps[localIdx];
            var isDone = localIdx === steps.length - 1;

            if (self.renderers[p.id]) {
                self.renderers[p.id].render(self.currentTreeRoot, snap);
                self.renderers[p.id].fitToScreen();
            }

            var card = self.rootEl.querySelector('[data-fourway-card="' + p.id + '"]');
            if (!card) return;

            var statusEl = card.querySelector('[data-fw-status]');
            var currEl = card.querySelector('[data-fw-current]');
            var depthEl = card.querySelector('[data-fw-depth]');
            var auxEl = card.querySelector('[data-fw-aux]');
            var outEl = card.querySelector('[data-fw-output]');

            if (statusEl) {
                statusEl.textContent = isDone ? 'Completed' : 'Running (' + (localIdx + 1) + '/' + steps.length + ')';
                statusEl.className = 'bst-fw-status ' + (isDone ? 'is-done' : 'is-running');
            }
            if (currEl) {
                var currNode = snap.pointerState ? snap.pointerState.currentAddr : '—';
                currEl.textContent = currNode;
            }
            if (depthEl) {
                if (p.id === 'level') {
                    depthEl.textContent = 'Queue Size: ' + (snap.queue ? snap.queue.length : 0);
                } else {
                    depthEl.textContent = 'Rec Depth: ' + (snap.recursionStack ? snap.recursionStack.length : 0);
                }
            }
            if (auxEl) {
                if (p.id === 'level') {
                    var qVals = (snap.queue || []).map(function (q) { return q.value; });
                    auxEl.textContent = 'Q: [' + (qVals.length ? qVals.join(', ') : 'empty') + ']';
                } else {
                    var sVals = (snap.recursionStack || []).map(function (f) { return f.nodeVal; });
                    auxEl.textContent = 'Call Stack: [' + (sVals.length ? sVals.join(' -> ') : 'empty') + ']';
                }
            }
            if (outEl) {
                var vals = snap.output.map(function (o) { return o.value; });
                outEl.innerHTML = vals.length
                    ? vals.map(function (v) { return '<span class="bst-mini-chip">' + escapeHtml(v) + '</span>'; }).join('')
                    : '<span class="bst-muted-text">Waiting for first visit...</span>';
            }
        });
    };

    FourWayStudio.prototype._renderSummaryTable = function () {
        var tbody = this.rootEl.querySelector('#fourway-summary-tbody');
        if (!tbody) return;
        var self = this;
        var rows = this.panels.map(function (p) {
            var steps = self.traces[p.id] || [];
            var last = steps[steps.length - 1];
            var out = last ? last.output.map(function (o) { return o.value; }).join(', ') : '—';
            var m = last ? last.metrics : {};
            var peakAux = p.id === 'level'
                ? 'Max Queue: ' + (m.maxQueueSize || 0)
                : 'Max Depth: ' + (m.maxRecursionDepth || 0);
            return (
                '<tr>' +
                '<td><strong>' + escapeHtml(p.title) + '</strong></td>' +
                '<td><code>[' + escapeHtml(out) + ']</code></td>' +
                '<td>' + steps.length + '</td>' +
                '<td>' + escapeHtml(peakAux) + '</td>' +
                '<td>' + escapeHtml(p.badge) + '</td>' +
                '</tr>'
            );
        });
        tbody.innerHTML = rows.join('');
    };

    /**
     * Renders Recursive vs Iterative genuine measured operation comparison table,
     * Dual Inorder vs Reverse Inorder animation, and Balanced vs Skewed comparison lab.
     */
    function ComparisonLabs(containerEl) {
        this.rootEl = containerEl;
        this.balRenderer = null;
        this.skewRenderer = null;
        this.ascRenderer = null;
        this.descRenderer = null;
        this.balTimer = null;
        this.dualTimer = null;
    }

    ComparisonLabs.prototype.renderRecursiveVsIterative = function (treeRoot) {
        var tbody = this.rootEl.querySelector('#rec-vs-iter-tbody');
        if (!tbody) return;

        var pairs = [
            { label: 'Inorder (Recursive)',      id: 'inorder_recursive',   time: 'O(n)', space: 'O(h) call stack' },
            { label: 'Inorder (Iterative)',      id: 'inorder_iterative',   time: 'O(n)', space: 'O(h) explicit stack' },
            { label: 'Preorder (Recursive)',     id: 'preorder_recursive',  time: 'O(n)', space: 'O(h) call stack' },
            { label: 'Preorder (Iterative)',     id: 'preorder_iterative',  time: 'O(n)', space: 'O(h) explicit stack' },
            { label: 'Postorder (Recursive)',    id: 'postorder_recursive', time: 'O(n)', space: 'O(h) call stack' },
            { label: 'Postorder (1-Stack Iter)', id: 'postorder_one_stack', time: 'O(n)', space: 'O(h) explicit stack' },
            { label: 'Postorder (2-Stack Iter)', id: 'postorder_two_stack', time: 'O(n)', space: 'O(n) two stacks' }
        ];

        var rows = pairs.map(function (item) {
            var steps = NS.TraversalEngine.generateTrace(treeRoot, item.id);
            var last = steps[steps.length - 1];
            var m = last ? last.metrics : {};
            var out = last ? last.output.map(function (o) { return o.value; }).join(', ') : '';
            var isRec = item.id.indexOf('recursive') !== -1;
            return (
                '<tr>' +
                '<td><strong>' + escapeHtml(item.label) + '</strong></td>' +
                '<td><code>[' + escapeHtml(out) + ']</code></td>' +
                '<td>' + (isRec ? m.functionCalls + ' (' + m.nullCalls + ' NULL)' : '1 (iterative)') + '</td>' +
                '<td>' + (isRec ? '—' : (m.stackPushes + ' push / ' + m.stackPops + ' pop')) + '</td>' +
                '<td>' + (m.nodesVisited || 0) + '</td>' +
                '<td>' + (isRec ? m.maxRecursionDepth : m.maxStackSize) + '</td>' +
                '<td>' + escapeHtml(item.time) + ' / ' + escapeHtml(item.space) + '</td>' +
                '</tr>'
            );
        });
        tbody.innerHTML = rows.join('');
    };

    ComparisonLabs.prototype.mountInorderVsReverse = function (treeRoot) {
        if (this.dualTimer) clearInterval(this.dualTimer);
        var ascSvg = this.rootEl.querySelector('#dual-asc-svg');
        var descSvg = this.rootEl.querySelector('#dual-desc-svg');
        if (!ascSvg || !descSvg) return;

        if (!this.ascRenderer) {
            this.ascRenderer = new NS.TreeRenderer(ascSvg, { interactive: false, nodeRadius: 19, xSpacing: 56, ySpacing: 70, padding: 40 });
        }
        if (!this.descRenderer) {
            this.descRenderer = new NS.TreeRenderer(descSvg, { interactive: false, nodeRadius: 19, xSpacing: 56, ySpacing: 70, padding: 40 });
        }

        var ascSteps = NS.TraversalEngine.generateTrace(treeRoot, 'inorder_recursive');
        var descSteps = NS.TraversalEngine.generateTrace(treeRoot, 'reverse_inorder');
        var idx = 0;
        var maxLen = Math.max(ascSteps.length, descSteps.length);
        var self = this;

        function paint() {
            var sA = ascSteps[Math.min(idx, ascSteps.length - 1)];
            var sD = descSteps[Math.min(idx, descSteps.length - 1)];
            self.ascRenderer.render(treeRoot, sA);
            self.ascRenderer.fitToScreen();
            self.descRenderer.render(treeRoot, sD);
            self.descRenderer.fitToScreen();

            var ascOut = self.rootEl.querySelector('#dual-asc-output');
            var descOut = self.rootEl.querySelector('#dual-desc-output');
            if (ascOut) {
                ascOut.innerHTML = sA.output.map(function (o) {
                    return '<span class="bst-mini-chip">' + o.value + '</span>';
                }).join('') || '<span class="bst-muted-text">—</span>';
            }
            if (descOut) {
                descOut.innerHTML = sD.output.map(function (o) {
                    return '<span class="bst-mini-chip">' + o.value + '</span>';
                }).join('') || '<span class="bst-muted-text">—</span>';
            }
        }
        paint();

        var runBtn = this.rootEl.querySelector('#dual-play-btn');
        if (runBtn && !runBtn._bound) {
            runBtn._bound = true;
            runBtn.addEventListener('click', function () {
                if (self.dualTimer) clearInterval(self.dualTimer);
                idx = 0;
                paint();
                self.dualTimer = setInterval(function () {
                    if (idx < maxLen - 1) {
                        idx++;
                        paint();
                    } else {
                        clearInterval(self.dualTimer);
                        self.dualTimer = null;
                    }
                }, 480);
            });
        }
    };

    ComparisonLabs.prototype.mountBalancedVsSkewed = function (algoId) {
        algoId = algoId || 'inorder_recursive';
        if (this.balTimer) clearInterval(this.balTimer);

        var balTree = new NS.BSTree();
        balTree.loadSequence([40, 20, 60, 10, 30, 50, 70], 'Balanced', false);
        var skewTree = new NS.BSTree();
        skewTree.loadSequence([10, 20, 30, 40, 50, 60, 70], 'Skewed', false);

        var balSvg = this.rootEl.querySelector('#shape-bal-svg');
        var skewSvg = this.rootEl.querySelector('#shape-skew-svg');
        if (!balSvg || !skewSvg) return;

        if (!this.balRenderer) {
            this.balRenderer = new NS.TreeRenderer(balSvg, { interactive: false, nodeRadius: 19, xSpacing: 56, ySpacing: 64, padding: 38 });
        }
        if (!this.skewRenderer) {
            this.skewRenderer = new NS.TreeRenderer(skewSvg, { interactive: false, nodeRadius: 18, xSpacing: 46, ySpacing: 52, padding: 36 });
        }

        var balSteps = NS.TraversalEngine.generateTrace(balTree.root, algoId);
        var skewSteps = NS.TraversalEngine.generateTrace(skewTree.root, algoId);
        var balM = balTree.getMetrics();
        var skewM = skewTree.getMetrics();
        var maxLen = Math.max(balSteps.length, skewSteps.length);
        var idx = 0;
        var self = this;

        function paint() {
            var sB = balSteps[Math.min(idx, balSteps.length - 1)];
            var sS = skewSteps[Math.min(idx, skewSteps.length - 1)];
            self.balRenderer.render(balTree.root, sB);
            self.balRenderer.fitToScreen();
            self.skewRenderer.render(skewTree.root, sS);
            self.skewRenderer.fitToScreen();

            var statsEl = self.rootEl.querySelector('#shape-compare-stats');
            if (statsEl) {
                var bm = sB.metrics;
                var sm = sS.metrics;
                statsEl.innerHTML =
                    '<table class="bst-table">' +
                    '<thead><tr><th>Metric</th><th>Balanced BST (40,20,60,10,30,50,70)</th><th>Right-Skewed BST (10..70)</th></tr></thead>' +
                    '<tbody>' +
                    '<tr><td>Tree Height (edges)</td><td><strong>' + balM.height + '</strong></td><td><strong>' + skewM.height + '</strong></td></tr>' +
                    '<tr><td>Max Recursion Depth</td><td>' + bm.maxRecursionDepth + '</td><td>' + sm.maxRecursionDepth + '</td></tr>' +
                    '<tr><td>Max Stack / Queue Size</td><td>Stack ' + bm.maxStackSize + ' / Queue ' + bm.maxQueueSize + '</td><td>Stack ' + sm.maxStackSize + ' / Queue ' + sm.maxQueueSize + '</td></tr>' +
                    '<tr><td>Nodes Visited</td><td>' + bm.nodesVisited + ' / 7</td><td>' + sm.nodesVisited + ' / 7</td></tr>' +
                    '<tr><td>Current Output</td><td><code>[' + sB.output.map(function (o) { return o.value; }).join(', ') + ']</code></td><td><code>[' + sS.output.map(function (o) { return o.value; }).join(', ') + ']</code></td></tr>' +
                    '</tbody></table>';
            }
        }
        paint();

        var playBtn = this.rootEl.querySelector('#shape-play-btn');
        if (playBtn) {
            playBtn.onclick = function () {
                if (self.balTimer) clearInterval(self.balTimer);
                idx = 0;
                paint();
                self.balTimer = setInterval(function () {
                    if (idx < maxLen - 1) {
                        idx++;
                        paint();
                    } else {
                        clearInterval(self.balTimer);
                        self.balTimer = null;
                    }
                }, 460);
            };
        }
    };

    NS.FourWayStudio = FourWayStudio;
    NS.ComparisonLabs = ComparisonLabs;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { FourWayStudio: FourWayStudio, ComparisonLabs: ComparisonLabs };
    }
})(typeof window !== 'undefined' ? window : globalThis);
