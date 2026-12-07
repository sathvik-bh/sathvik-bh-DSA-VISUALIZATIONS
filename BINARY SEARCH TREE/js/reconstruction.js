/**
 * reconstruction.js
 * Interactive BST Reconstruction Laboratory supporting:
 * 1. Preorder Traversal alone (O(n) bound-based construction)
 * 2. Postorder Traversal alone (O(n) reverse bound-based construction)
 * 3. Inorder + Preorder
 * 4. Inorder + Postorder
 *
 * Strictly validates inputs, rejects invalid BST sequences, generates animated
 * step-by-step snapshots, and demonstrates why Inorder alone is ambiguous.
 */
(function (global) {
    'use strict';

    var NS = global.BSTVisualizer = global.BSTVisualizer || {};

    function parseSequence(raw) {
        var parts = Array.isArray(raw)
            ? raw
            : String(raw || '').split(/[\s,;]+/).filter(function (s) { return s.length > 0; });

        if (parts.length === 0) {
            return { ok: false, error: 'Sequence is empty. Enter comma-separated integers.' };
        }
        var nums = [];
        var seen = new Set();
        for (var i = 0; i < parts.length; i++) {
            var p = NS.BSTree.parseInteger(parts[i]);
            if (!p.ok) return { ok: false, error: p.error };
            if (seen.has(p.value)) {
                return { ok: false, error: 'Duplicate key ' + p.value + ' rejected: BST reconstruction requires distinct keys.' };
            }
            seen.add(p.value);
            nums.push(p.value);
        }
        if (nums.length > 40) {
            return { ok: false, error: 'Maximum 40 nodes supported for animated reconstruction.' };
        }
        return { ok: true, values: nums };
    }

    function arraysEqual(a, b) {
        if (a.length !== b.length) return false;
        for (var i = 0; i < a.length; i++) {
            if (a[i] !== b[i]) return false;
        }
        return true;
    }

    /**
     * Pure reconstruction + validation + step snapshot generator.
     * mode: 'preorder' | 'postorder' | 'inorder_preorder' | 'inorder_postorder'
     */
    function reconstructBST(mode, primaryInput, inorderInput) {
        var parsedPrimary = parseSequence(primaryInput);
        if (!parsedPrimary.ok) return { ok: false, error: parsedPrimary.error };
        var seq1 = parsedPrimary.values;

        var seqIn = null;
        if (mode === 'inorder_preorder' || mode === 'inorder_postorder') {
            var parsedIn = parseSequence(inorderInput);
            if (!parsedIn.ok) return { ok: false, error: 'Inorder sequence error: ' + parsedIn.error };
            seqIn = parsedIn.values;

            if (seqIn.length !== seq1.length) {
                return { ok: false, error: 'Sequence length mismatch: Inorder has ' + seqIn.length + ' keys while ' + (mode === 'inorder_preorder' ? 'Preorder' : 'Postorder') + ' has ' + seq1.length + '.' };
            }
            // In a BST, Inorder MUST be strictly sorted ascending!
            for (var k = 1; k < seqIn.length; k++) {
                if (seqIn[k] <= seqIn[k - 1]) {
                    return { ok: false, error: 'Invalid BST Inorder sequence: keys must be strictly ascending (' + seqIn[k - 1] + ' followed by ' + seqIn[k] + ').' };
                }
            }
            var sorted1 = seq1.slice().sort(function (a, b) { return a - b; });
            if (!arraysEqual(sorted1, seqIn)) {
                return { ok: false, error: 'Sequences do not contain the same set of keys.' };
            }
        }

        var nextId = 1;
        var baseAddr = 0x2000;
        function makeNode(val) {
            var idx = nextId++;
            var addr = '0x' + (baseAddr + (idx - 1) * 0x20).toString(16).toUpperCase();
            return new NS.BSTNode(val, 'r' + idx, addr);
        }

        var steps = [];
        var rootRef = { root: null };

        function recordStep(currentId, boundsStr, callStack, explanation, activeEdge) {
            steps.push({
                stepIndex: steps.length,
                treeSnapshot: NS.BSTree.cloneSubtree(rootRef.root),
                currentNodeId: currentId,
                boundsStr: boundsStr,
                callStack: callStack.slice(),
                activeEdge: activeEdge || null,
                explanation: explanation
            });
        }

        var callStack = [];

        if (mode === 'preorder') {
            var preIdx = 0;
            function buildPre(minB, maxB, parent, side) {
                if (preIdx >= seq1.length) return null;
                var val = seq1[preIdx];
                if (val <= minB || val >= maxB) {
                    return null;
                }
                var boundsLabel = '(' + (minB === -Infinity ? '-∞' : minB) + ', ' + (maxB === Infinity ? '+∞' : maxB) + ')';
                preIdx++;
                var node = makeNode(val);
                if (!parent) {
                    rootRef.root = node;
                } else if (side === 'left') {
                    parent.left = node;
                } else {
                    parent.right = node;
                }
                callStack.push('buildPre(' + val + ', ' + boundsLabel + ')');
                recordStep(
                    node.id,
                    boundsLabel,
                    callStack,
                    'Selected ' + val + ' as ' + (parent ? side + ' child of ' + parent.data : 'ROOT') + ' within bounds ' + boundsLabel + '.',
                    parent ? { fromId: parent.id, toId: node.id } : null
                );

                buildPre(minB, val, node, 'left');
                buildPre(val, maxB, node, 'right');
                callStack.pop();
                return node;
            }
            buildPre(-Infinity, Infinity, null, null);

            if (preIdx !== seq1.length) {
                return {
                    ok: false,
                    error: 'Invalid BST Preorder sequence! Element ' + seq1[preIdx] + ' at index ' + preIdx + ' violates ancestor BST bounds.'
                };
            }
        } else if (mode === 'postorder') {
            var postIdx = seq1.length - 1;
            function buildPost(minB, maxB, parent, side) {
                if (postIdx < 0) return null;
                var val = seq1[postIdx];
                if (val <= minB || val >= maxB) return null;

                var boundsLabel = '(' + (minB === -Infinity ? '-∞' : minB) + ', ' + (maxB === Infinity ? '+∞' : maxB) + ')';
                postIdx--;
                var node = makeNode(val);
                if (!parent) {
                    rootRef.root = node;
                } else if (side === 'left') {
                    parent.left = node;
                } else {
                    parent.right = node;
                }
                callStack.push('buildPost(' + val + ', ' + boundsLabel + ')');
                recordStep(
                    node.id,
                    boundsLabel,
                    callStack,
                    'Picked ' + val + ' from end of Postorder as ' + (parent ? side + ' child of ' + parent.data : 'ROOT') + ' in bounds ' + boundsLabel + '.',
                    parent ? { fromId: parent.id, toId: node.id } : null
                );

                // Postorder from end: Root -> Right -> Left!
                buildPost(val, maxB, node, 'right');
                buildPost(minB, val, node, 'left');
                callStack.pop();
                return node;
            }
            buildPost(-Infinity, Infinity, null, null);

            if (postIdx !== -1) {
                return {
                    ok: false,
                    error: 'Invalid BST Postorder sequence! Element ' + seq1[postIdx] + ' at index ' + postIdx + ' violates ancestor BST bounds.'
                };
            }
        } else if (mode === 'inorder_preorder') {
            var pIdx = 0;
            var inMap = {};
            seqIn.forEach(function (v, idx) { inMap[v] = idx; });

            function buildInPre(inStart, inEnd, parent, side) {
                if (inStart > inEnd || pIdx >= seq1.length) return null;
                var val = seq1[pIdx++];
                var split = inMap[val];
                if (split === undefined || split < inStart || split > inEnd) {
                    throw new Error('Incompatible Inorder and Preorder sequences near key ' + val + '.');
                }
                var node = makeNode(val);
                if (!parent) rootRef.root = node;
                else if (side === 'left') parent.left = node;
                else parent.right = node;

                var boundsLabel = 'Inorder[' + inStart + '..' + inEnd + ']';
                callStack.push('build(' + val + ', ' + boundsLabel + ')');
                recordStep(
                    node.id,
                    boundsLabel,
                    callStack,
                    'Preorder root ' + val + ' splits Inorder at index ' + split + ' -> left [' + inStart + '..' + (split - 1) + '], right [' + (split + 1) + '..' + inEnd + '].',
                    parent ? { fromId: parent.id, toId: node.id } : null
                );

                buildInPre(inStart, split - 1, node, 'left');
                buildInPre(split + 1, inEnd, node, 'right');
                callStack.pop();
                return node;
            }
            try {
                buildInPre(0, seqIn.length - 1, null, null);
            } catch (e) {
                return { ok: false, error: e.message };
            }
        } else if (mode === 'inorder_postorder') {
            var poIdx = seq1.length - 1;
            var inMap2 = {};
            seqIn.forEach(function (v, idx) { inMap2[v] = idx; });

            function buildInPost(inStart, inEnd, parent, side) {
                if (inStart > inEnd || poIdx < 0) return null;
                var val = seq1[poIdx--];
                var split = inMap2[val];
                if (split === undefined || split < inStart || split > inEnd) {
                    throw new Error('Incompatible Inorder and Postorder sequences near key ' + val + '.');
                }
                var node = makeNode(val);
                if (!parent) rootRef.root = node;
                else if (side === 'left') parent.left = node;
                else parent.right = node;

                var boundsLabel = 'Inorder[' + inStart + '..' + inEnd + ']';
                callStack.push('build(' + val + ', ' + boundsLabel + ')');
                recordStep(
                    node.id,
                    boundsLabel,
                    callStack,
                    'Postorder root ' + val + ' splits Inorder at index ' + split + ' -> build right then left.',
                    parent ? { fromId: parent.id, toId: node.id } : null
                );

                buildInPost(split + 1, inEnd, node, 'right');
                buildInPost(inStart, split - 1, node, 'left');
                callStack.pop();
                return node;
            }
            try {
                buildInPost(0, seqIn.length - 1, null, null);
            } catch (e) {
                return { ok: false, error: e.message };
            }
        } else {
            return { ok: false, error: 'Unsupported reconstruction mode: ' + mode };
        }

        // Verify reconstructed tree satisfies strict BST invariant
        var valid = NS.BSTree.validateStructure(rootRef.root);
        if (!valid.valid) {
            return { ok: false, error: 'Reconstructed tree violates BST ordering: ' + valid.reason };
        }

        // Final verified step
        recordStep(null, 'Complete', [], 'Reconstruction verified! Valid BST with ' + seq1.length + ' nodes built.', null);

        return {
            ok: true,
            root: rootRef.root,
            steps: steps
        };
    }

    /**
     * UI Controller for the BST Reconstruction Laboratory tab.
     */
    function ReconstructionStudio(rootEl, onApplyToMainTree) {
        this.rootEl = rootEl;
        this.onApplyToMainTree = onApplyToMainTree || function () {};
        this.renderer = null;
        this.ambigLeftRenderer = null;
        this.ambigRightRenderer = null;
        this.steps = [];
        this.stepIndex = 0;
        this.finalRoot = null;
        this._timer = null;
        this._bound = false;
    }

    ReconstructionStudio.prototype.mount = function () {
        var svg = this.rootEl.querySelector('#recon-svg');
        if (svg && !this.renderer) {
            this.renderer = new NS.TreeRenderer(svg, { interactive: false, nodeRadius: 23, xSpacing: 70, ySpacing: 84, padding: 52 });
        }

        // Render Inorder-Ambiguity visual proof (two different BSTs with identical Inorder [10, 20, 30])
        var ambA = this.rootEl.querySelector('#recon-ambig-a');
        var ambB = this.rootEl.querySelector('#recon-ambig-b');
        if (ambA && ambB) {
            if (!this.ambigLeftRenderer) {
                this.ambigLeftRenderer = new NS.TreeRenderer(ambA, { interactive: false, nodeRadius: 18, xSpacing: 46, ySpacing: 58, padding: 34 });
            }
            if (!this.ambigRightRenderer) {
                this.ambigRightRenderer = new NS.TreeRenderer(ambB, { interactive: false, nodeRadius: 18, xSpacing: 46, ySpacing: 58, padding: 34 });
            }
            var t1 = new NS.BSTree();
            t1.loadSequence([20, 10, 30], '', false);
            var t2 = new NS.BSTree();
            t2.loadSequence([10, 20, 30], '', false);
            this.ambigLeftRenderer.render(t1.root, null);
            this.ambigLeftRenderer.fitToScreen();
            this.ambigRightRenderer.render(t2.root, null);
            this.ambigRightRenderer.fitToScreen();
        }

        if (!this._bound) {
            this._bound = true;
            this._bindEvents();
            this.runBuild();
        }
    };

    ReconstructionStudio.prototype._bindEvents = function () {
        var self = this;
        var modeSel = this.rootEl.querySelector('#recon-mode');
        var inGroup = this.rootEl.querySelector('#recon-inorder-group');
        var primaryInp = this.rootEl.querySelector('#recon-primary-input');
        var inorderInp = this.rootEl.querySelector('#recon-inorder-input');
        var primaryLbl = this.rootEl.querySelector('#recon-primary-label');

        if (modeSel) {
            modeSel.addEventListener('change', function () {
                var m = modeSel.value;
                var needsInorder = (m === 'inorder_preorder' || m === 'inorder_postorder');
                if (inGroup) inGroup.style.display = needsInorder ? 'block' : 'none';
                if (primaryLbl) {
                    primaryLbl.textContent = (m === 'postorder' || m === 'inorder_postorder')
                        ? 'Postorder Sequence'
                        : 'Preorder Sequence';
                }
                if (primaryInp && (m === 'postorder' || m === 'inorder_postorder')) {
                    primaryInp.value = '20, 40, 30, 60, 80, 70, 50';
                } else if (primaryInp) {
                    primaryInp.value = '50, 30, 20, 40, 70, 60, 80';
                }
                if (inorderInp && !inorderInp.value.trim()) {
                    inorderInp.value = '20, 30, 40, 50, 60, 70, 80';
                }
            });
        }

        var buildBtn = this.rootEl.querySelector('#recon-build-btn');
        if (buildBtn) buildBtn.addEventListener('click', function () { self.runBuild(); });

        var playBtn = this.rootEl.querySelector('#recon-play-btn');
        if (playBtn) playBtn.addEventListener('click', function () { self.play(); });

        var nextBtn = this.rootEl.querySelector('#recon-next-btn');
        if (nextBtn) nextBtn.addEventListener('click', function () { self.stop(); if (self.stepIndex < self.steps.length - 1) { self.stepIndex++; self._paint(); } });

        var prevBtn = this.rootEl.querySelector('#recon-prev-btn');
        if (prevBtn) prevBtn.addEventListener('click', function () { self.stop(); if (self.stepIndex > 0) { self.stepIndex--; self._paint(); } });

        var applyBtn = this.rootEl.querySelector('#recon-apply-btn');
        if (applyBtn) {
            applyBtn.addEventListener('click', function () {
                if (self.finalRoot) {
                    self.onApplyToMainTree(self.finalRoot);
                }
            });
        }
    };

    ReconstructionStudio.prototype.runBuild = function () {
        this.stop();
        var modeSel = this.rootEl.querySelector('#recon-mode');
        var primaryInp = this.rootEl.querySelector('#recon-primary-input');
        var inorderInp = this.rootEl.querySelector('#recon-inorder-input');
        var errBox = this.rootEl.querySelector('#recon-error');

        var res = reconstructBST(
            modeSel ? modeSel.value : 'preorder',
            primaryInp ? primaryInp.value : '50, 30, 20, 40, 70, 60, 80',
            inorderInp ? inorderInp.value : '20, 30, 40, 50, 60, 70, 80'
        );

        if (!res.ok) {
            if (errBox) {
                errBox.textContent = res.error;
                errBox.style.display = 'block';
            }
            return;
        }
        if (errBox) errBox.style.display = 'none';

        this.steps = res.steps;
        this.finalRoot = res.root;
        this.stepIndex = 0;
        this._paint();
    };

    ReconstructionStudio.prototype.play = function () {
        var self = this;
        if (this.steps.length <= 1) return;
        if (this.stepIndex >= this.steps.length - 1) this.stepIndex = 0;
        this.stop();
        this._timer = setInterval(function () {
            if (self.stepIndex < self.steps.length - 1) {
                self.stepIndex++;
                self._paint();
            } else {
                self.stop();
            }
        }, 620);
    };

    ReconstructionStudio.prototype.stop = function () {
        if (this._timer) {
            clearInterval(this._timer);
            this._timer = null;
        }
    };

    ReconstructionStudio.prototype._paint = function () {
        if (!this.steps.length) return;
        var st = this.steps[this.stepIndex];
        var pseudoSnap = {
            currentNodeId: st.currentNodeId,
            visitedIds: [],
            queuedIds: [],
            activeFrameNodeIds: [],
            skippedIds: [],
            destroyedIds: [],
            activeEdge: st.activeEdge,
            activePathEdges: [],
            morrisThreads: []
        };
        if (this.renderer) {
            this.renderer.render(st.treeSnapshot, pseudoSnap);
            this.renderer.fitToScreen();
        }
        var info = this.rootEl.querySelector('#recon-step-info');
        if (info) {
            info.innerHTML =
                '<strong>Step ' + (this.stepIndex + 1) + '/' + this.steps.length + '</strong> · Bounds: <code>' + st.boundsStr + '</code><br>' +
                '<span>' + st.explanation + '</span><br>' +
                '<span class="bst-muted-text">Call Stack: ' + (st.callStack.length ? st.callStack.join(' &rarr; ') : 'Empty') + '</span>';
        }
    };

    NS.reconstructBST = reconstructBST;
    NS.ReconstructionStudio = ReconstructionStudio;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {
            reconstructBST: reconstructBST,
            parseSequence: parseSequence,
            ReconstructionStudio: ReconstructionStudio
        };
    }
})(typeof window !== 'undefined' ? window : globalThis);
