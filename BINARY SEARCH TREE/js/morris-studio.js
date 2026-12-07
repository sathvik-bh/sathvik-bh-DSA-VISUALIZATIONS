/**
 * morris-studio.js
 * Dedicated Morris Traversal Studio (O(1) auxiliary space threaded traversal).
 * Visualizes predecessor search, temporary purple dashed thread creation,
 * following threads back up without recursion, thread removal, and tree restoration.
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

    function MorrisStudio(rootEl) {
        this.rootEl = rootEl;
        this.renderer = null;
        this.anim = null;
        this.mode = 'morris_inorder';
        this.treeRoot = null;
    }

    MorrisStudio.prototype.mount = function (treeRoot) {
        this.treeRoot = treeRoot;
        var svg = this.rootEl.querySelector('#morris-svg');
        if (!svg) return;

        if (!this.renderer) {
            this.renderer = new NS.TreeRenderer(svg, {
                interactive: false,
                nodeRadius: 24,
                xSpacing: 76,
                ySpacing: 90,
                padding: 58,
                showAddresses: true
            });
        }

        var self = this;
        if (!this.anim) {
            this.anim = new NS.AnimationController({
                baseDelayMs: 760,
                onUpdate: function (snap, idx, total) {
                    self._renderStep(snap, idx, total);
                },
                onPlayStateChange: function (playing) {
                    var btn = self.rootEl.querySelector('#morris-play-btn');
                    if (btn) btn.textContent = playing ? 'Pause' : 'Play';
                }
            });
        }

        this.reloadTrace();
    };

    MorrisStudio.prototype.setMode = function (algoId) {
        this.mode = algoId === 'morris_preorder' ? 'morris_preorder' : 'morris_inorder';
        this.reloadTrace();
    };

    MorrisStudio.prototype.setMode3D = function (flag) {
        if (this.renderer) this.renderer.setOption('mode3D', flag);
    };

    MorrisStudio.prototype.reloadTrace = function () {
        if (!this.anim) return;
        var steps = NS.TraversalEngine.generateTrace(this.treeRoot, this.mode);
        this.anim.loadSteps(steps, true);
        if (this.renderer) this.renderer.fitToScreen();
    };

    MorrisStudio.prototype._renderStep = function (snap, idx, total) {
        if (this.renderer) {
            this.renderer.render(this.treeRoot, snap);
        }

        var stepEl = this.rootEl.querySelector('#morris-step-label');
        var explainEl = this.rootEl.querySelector('#morris-explain');
        var threadsEl = this.rootEl.querySelector('#morris-threads-list');
        var statsEl = this.rootEl.querySelector('#morris-stats');
        var outEl = this.rootEl.querySelector('#morris-output');
        var ptrEl = this.rootEl.querySelector('#morris-pointer-box');
        var restoreEl = this.rootEl.querySelector('#morris-restore-status');
        var scrubber = this.rootEl.querySelector('#morris-scrubber');

        if (stepEl) stepEl.textContent = 'Step ' + (idx + 1) + ' / ' + Math.max(1, total);
        if (scrubber) {
            scrubber.max = Math.max(0, total - 1);
            scrubber.value = Math.max(0, idx);
        }
        if (!snap) return;

        if (explainEl) explainEl.textContent = snap.explanation;

        if (threadsEl) {
            var th = snap.morrisThreads || [];
            if (th.length === 0) {
                threadsEl.innerHTML = '<span class="bst-muted-text">No active temporary threads</span>';
            } else {
                var nodesById = {};
                if (this.renderer && this.renderer.lastLayout) {
                    nodesById = this.renderer.lastLayout.nodes;
                }
                threadsEl.innerHTML = th.map(function (t) {
                    var f = nodesById[t.fromId] ? nodesById[t.fromId].data : t.fromId;
                    var to = nodesById[t.toId] ? nodesById[t.toId].data : t.toId;
                    return '<span class="bst-thread-pill">' + f + ' &rarr; ' + to + ' (temp)</span>';
                }).join('');
            }
        }

        if (statsEl) {
            var m = snap.metrics || {};
            statsEl.innerHTML =
                '<span>Threads Created: <strong>' + (m.threadsCreated || 0) + '</strong></span>' +
                '<span>Threads Removed: <strong>' + (m.threadsRemoved || 0) + '</strong></span>' +
                '<span>Active Now: <strong>' + (snap.morrisThreads ? snap.morrisThreads.length : 0) + '</strong></span>' +
                '<span>Algorithm Aux Space: <strong>O(1)</strong></span>';
        }

        if (ptrEl && snap.pointerState) {
            ptrEl.innerHTML =
                '<div><strong>curr:</strong> <code>' + escapeHtml(snap.pointerState.currentAddr) + '</code></div>' +
                '<div><strong>temp/pred:</strong> <code>' + escapeHtml(snap.pointerState.tempAddr) + '</code></div>' +
                '<div class="bst-muted-text">' + escapeHtml(snap.pointerState.note) + '</div>';
        }

        if (restoreEl) {
            if (snap.restorationVerified === true) {
                restoreEl.innerHTML = '<span class="bst-badge-ok">Verified: All temporary threads removed; original BST 100% restored.</span>';
            } else if (snap.morrisThreads && snap.morrisThreads.length > 0) {
                restoreEl.innerHTML = '<span class="bst-badge-warn">Temporary threads active during traversal (will be restored before exit).</span>';
            } else {
                restoreEl.innerHTML = '<span class="bst-muted-text">Original BST structure clean (no pending threads).</span>';
            }
        }

        if (outEl) {
            outEl.innerHTML = snap.output.length
                ? snap.output.map(function (o) { return '<span class="bst-mini-chip">' + o.value + '</span>'; }).join('')
                : '<span class="bst-muted-text">No nodes visited yet...</span>';
        }
    };

    NS.MorrisStudio = MorrisStudio;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = MorrisStudio;
    }
})(typeof window !== 'undefined' ? window : globalThis);
