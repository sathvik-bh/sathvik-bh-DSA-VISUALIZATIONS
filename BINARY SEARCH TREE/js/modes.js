/**
 * modes.js
 * Implements:
 * 1. Complexity Dashboard & Balanced-vs-Skewed Memory Charts
 * 2. Interactive Educational Learning Academy
 * 3. Interactive Challenge Arena (click-node & quiz challenges + animated solutions)
 * 4. College Presentation Mode (18-slide full-screen guided demo with live animations)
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

    /* ======================================================================
       1. COMPLEXITY DASHBOARD
       ====================================================================== */

    var COMPLEXITY_ROWS = [
        { name: 'Recursive Inorder',      time: 'O(n)',     space: 'O(h)', notes: 'Call stack depth h + 1; yields ascending sorted BST output.' },
        { name: 'Recursive Preorder',     time: 'O(n)',     space: 'O(h)', notes: 'Visits root before subtrees; preserves unique BST insertion structure.' },
        { name: 'Recursive Postorder',    time: 'O(n)',     space: 'O(h)', notes: 'Visits children before parent; ideal for safe bottom-up tree freeing.' },
        { name: 'Iterative Inorder',      time: 'O(n)',     space: 'O(h)', notes: 'Explicit stack tracks left spine; zero function-call overhead.' },
        { name: 'Iterative Preorder',     time: 'O(n)',     space: 'O(h)', notes: 'Pushes right child before left so LIFO pops left child first.' },
        { name: 'Single-Stack Postorder', time: 'O(n)',     space: 'O(h)', notes: 'Uses lastVisited pointer to avoid revisiting completed right subtrees.' },
        { name: 'Two-Stack Postorder',    time: 'O(n)',     space: 'O(n)', notes: 'Stack 2 stores all n nodes in reverse postorder before emitting.' },
        { name: 'Level Order (BFS)',      time: 'O(n)',     space: 'O(w)', notes: 'FIFO queue peak equals maximum tree width w (up to (n+1)/2).' },
        { name: 'Morris Inorder',         time: 'O(n)',     space: 'O(1)', notes: 'Temporary predecessor threads eliminate stack/recursion; restores BST.' },
        { name: 'Morris Preorder',        time: 'O(n)',     space: 'O(1)', notes: 'Visits node upon thread creation; each edge traversed at most 3 times.' },
        { name: 'BST Range Traversal',    time: 'O(h + k)', space: 'O(h)', notes: 'BST ordering prunes subtrees outside [low, high]; visits O(h + k) nodes.' },
        { name: 'Reverse Inorder',        time: 'O(n)',     space: 'O(h)', notes: 'Right -> Root -> Left produces descending sorted output.' },
        { name: 'Reverse Level Order',    time: 'O(n)',     space: 'O(n)', notes: 'BFS queue O(w) + reversal stack O(n) to print bottom-up.' },
        { name: 'Zigzag Traversal',       time: 'O(n)',     space: 'O(w)', notes: 'Queue + level buffer of max width w; reverses alternate levels.' },
        { name: 'Boundary Traversal',     time: 'O(n)',     space: 'O(h)', notes: 'Root + left boundary + leaves + reversed right boundary (no duplicates).' },
        { name: 'Vertical Order',         time: 'O(n log n)', space: 'O(n)', notes: 'BFS + column grouping sorted by (HD, depth, key).' }
    ];

    function renderComplexityDashboard(containerEl) {
        if (!containerEl) return;
        var tbody = containerEl.querySelector('#complexity-tbody');
        if (tbody) {
            tbody.innerHTML = COMPLEXITY_ROWS.map(function (r) {
                return (
                    '<tr>' +
                    '<td><strong>' + escapeHtml(r.name) + '</strong></td>' +
                    '<td><span class="bst-complexity-pill is-time">' + escapeHtml(r.time) + '</span></td>' +
                    '<td><span class="bst-complexity-pill is-space">' + escapeHtml(r.space) + '</span></td>' +
                    '<td>' + escapeHtml(r.notes) + '</td>' +
                    '</tr>'
                );
            }).join('');
        }

        var chartEl = containerEl.querySelector('#complexity-charts');
        if (chartEl) {
            // SVG Comparison Bar Chart: Balanced vs Skewed Auxiliary Space across n = 7, 15, 31, 63
            var sizes = [
                { n: 7,  balDepth: 3,  skewDepth: 7,  balWidth: 4,  skewWidth: 1 },
                { n: 15, balDepth: 4,  skewDepth: 15, balWidth: 8,  skewWidth: 1 },
                { n: 31, balDepth: 5,  skewDepth: 31, balWidth: 16, skewWidth: 1 },
                { n: 63, balDepth: 6,  skewDepth: 63, balWidth: 32, skewWidth: 1 }
            ];

            function buildBarChart(title, subtitle, metricA, labelA, colorA, metricB, labelB, colorB, maxVal) {
                var w = 420, h = 210, padL = 44, padB = 34, chartW = 350, chartH = 130;
                var bars = sizes.map(function (s, idx) {
                    var gx = padL + idx * (chartW / 4) + 14;
                    var barW = 24;
                    var hA = Math.max(4, Math.round((s[metricA] / maxVal) * chartH));
                    var hB = Math.max(4, Math.round((s[metricB] / maxVal) * chartH));
                    var yA = 30 + (chartH - hA);
                    var yB = 30 + (chartH - hB);
                    return (
                        '<rect x="' + gx + '" y="' + yA + '" width="' + barW + '" height="' + hA + '" rx="4" fill="' + colorA + '"/>' +
                        '<text x="' + (gx + barW / 2) + '" y="' + (yA - 4) + '" text-anchor="middle" class="bst-chart-val">' + s[metricA] + '</text>' +
                        '<rect x="' + (gx + barW + 6) + '" y="' + yB + '" width="' + barW + '" height="' + hB + '" rx="4" fill="' + colorB + '"/>' +
                        '<text x="' + (gx + barW + 6 + barW / 2) + '" y="' + (yB - 4) + '" text-anchor="middle" class="bst-chart-val">' + s[metricB] + '</text>' +
                        '<text x="' + (gx + barW + 3) + '" y="' + (30 + chartH + 16) + '" text-anchor="middle" class="bst-chart-axis">n=' + s.n + '</text>'
                    );
                }).join('');

                return (
                    '<div class="bst-chart-card">' +
                    '<h4>' + escapeHtml(title) + '</h4>' +
                    '<p class="bst-muted-text">' + escapeHtml(subtitle) + '</p>' +
                    '<svg viewBox="0 0 ' + w + ' ' + h + '" class="bst-chart-svg">' +
                    '<line x1="' + padL + '" y1="30" x2="' + padL + '" y2="' + (30 + chartH) + '" stroke="#94a3b8" stroke-width="1.5"/>' +
                    '<line x1="' + padL + '" y1="' + (30 + chartH) + '" x2="' + (w - 16) + '" y2="' + (30 + chartH) + '" stroke="#94a3b8" stroke-width="1.5"/>' +
                    bars +
                    '</svg>' +
                    '<div class="bst-chart-legend">' +
                    '<span><i style="background:' + colorA + '"></i> ' + escapeHtml(labelA) + '</span>' +
                    '<span><i style="background:' + colorB + '"></i> ' + escapeHtml(labelB) + '</span>' +
                    '</div></div>'
                );
            }

            chartEl.innerHTML =
                buildBarChart('DFS Stack / Recursion Depth: Balanced vs Skewed', 'Balanced grows O(log n), Skewed degrades to O(n)', 'balDepth', 'Balanced O(log n)', '#22c55e', 'skewDepth', 'Skewed O(n)', '#ef4444', 65) +
                buildBarChart('BFS Queue Peak Width: Balanced vs Skewed', 'Balanced BFS queue peaks at O(n/2), Skewed needs only O(1)', 'balWidth', 'Balanced Width (n+1)/2', '#3b82f6', 'skewWidth', 'Skewed Width (1)', '#f97316', 34);
        }
    }

    /* ======================================================================
       2. EDUCATIONAL LEARNING ACADEMY
       ====================================================================== */

    var LEARNING_TOPICS = [
        { title: '1. Binary Search Tree Fundamentals', tag: 'Core', algo: 'inorder_recursive', body: 'A Binary Search Tree (BST) is a node-based binary tree where every node holds a comparable key and at most two children (left and right), enabling logarithmic search, insertion, and deletion on average.' },
        { title: '2. Global BST Ordering Property', tag: 'Invariant', algo: 'inorder_recursive', body: 'For every node X, ALL keys in X.left are strictly less than X.key, and ALL keys in X.right are strictly greater than X.key. Checking only immediate children is insufficient — bounds propagate globally.' },
        { title: '3. Introduction to Tree Traversal', tag: 'Concept', algo: 'inorder_recursive', body: 'Unlike linear arrays, trees branch in two directions. Traversal systematically visits every node exactly once in a defined order, classified into Depth-First Search (DFS) and Breadth-First Search (BFS).' },
        { title: '4. Depth-First Search (DFS)', tag: 'Strategy', algo: 'preorder_recursive', body: 'DFS plunges down a branch to leaf/NULL base cases before backtracking. Preorder, Inorder, and Postorder are all DFS variants differing solely in when the parent node is visited.' },
        { title: '5. Breadth-First Search (BFS)', tag: 'Strategy', algo: 'level_order', body: 'BFS explores nodes level-by-level starting from the root using a FIFO Queue. It finds shortest paths in unweighted trees and exposes tree width w.' },
        { title: '6. Inorder Traversal (Left -> Root -> Right)', tag: 'DFS', algo: 'inorder_recursive', body: 'Distinguishes entering a node from visiting it: descend left completely, visit the node on return, then descend right. In any valid BST, output is strictly ascending.' },
        { title: '7. Preorder Traversal (Root -> Left -> Right)', tag: 'DFS', algo: 'preorder_recursive', body: 'Visits the root first, then left, then right. Re-inserting keys in Preorder sequence reconstructs the exact original BST topology.' },
        { title: '8. Postorder Traversal (Left -> Right -> Root)', tag: 'DFS', algo: 'postorder_recursive', body: 'Processes both subtrees before visiting the root. Essential for bottom-up evaluation (expression trees, subtree sizes) and safe C memory deallocation.' },
        { title: '9. Level Order Traversal', tag: 'BFS', algo: 'level_order', body: 'Enqueues root, dequeues front, visits it, and enqueues left then right child. Peak queue size equals maximum tree width w.' },
        { title: '10. Recursive Implementations', tag: 'Stack', algo: 'inorder_recursive', body: 'Relies on the runtime call stack. Clean and concise; each frame holds local pointers and current execution stage until base case root == NULL returns.' },
        { title: '11. Iterative Implementations', tag: 'Explicit DS', algo: 'inorder_iterative', body: 'Replaces implicit call frames with an explicit stack (array + top index). Eliminates call-stack overflow risk on deep skewed trees.' },
        { title: '12. Stack & Queue Mechanics', tag: 'DS Lab', algo: 'preorder_iterative', body: 'Iterative Preorder pushes RIGHT before LEFT because LIFO stacks reverse push order. Level Order uses FIFO queues to preserve left-to-right level order.' },
        { title: '13. Morris Threaded Traversal', tag: 'O(1) Space', algo: 'morris_inorder', body: 'Links the rightmost node of curr->left temporarily to curr so traversal returns upward without a stack or recursion, then restores pred->right = NULL.' },
        { title: '14. Sorted BST Output Proof', tag: 'Theorem', algo: 'inorder_recursive', body: 'By induction: every key in left subtree < root < every key in right subtree. Visiting Left, then Root, then Right guarantees monotonically increasing sequence.' },
        { title: '15. BST Range Searching [low, high]', tag: 'O(h + k)', algo: 'range_inorder', body: 'If root <= low, the entire left subtree is <= low and pruned! If root >= high, the entire right subtree is pruned, achieving O(h + k) time.' },
        { title: '16. BST Reconstruction', tag: 'O(n)', algo: 'preorder_recursive', body: 'While Inorder alone is ambiguous, Preorder (or Postorder) alone uniquely reconstructs any BST with distinct keys in O(n) using (min, max) bounds.' },
        { title: '17. Safe Tree Destruction', tag: 'C Memory', algo: 'tree_destruction', body: 'Calling free(root) before freeing children causes undefined behavior (use-after-free). Postorder frees left, then right, then root safely.' },
        { title: '18. Time & Space Complexity', tag: 'Analysis', algo: 'morris_inorder', body: 'Standard traversals run in O(n) time. Auxiliary space depends on tree height h (O(log n) balanced vs O(n) skewed) or width w, except Morris at O(1).' },
        { title: '19. Practical Applications', tag: 'Real World', algo: 'range_inorder', body: 'Database range indexes, autocomplete dictionaries, expression AST evaluation, filesystem cleanup, and sorted symbol tables.' }
    ];

    function renderLearningSection(containerEl, onTryAlgorithm) {
        if (!containerEl) return;
        containerEl.innerHTML =
            '<div class="bst-learn-grid">' +
            LEARNING_TOPICS.map(function (t) {
                return (
                    '<article class="bst-learn-card">' +
                    '<div class="bst-learn-head">' +
                    '<span class="bst-learn-tag">' + escapeHtml(t.tag) + '</span>' +
                    '<h4>' + escapeHtml(t.title) + '</h4>' +
                    '</div>' +
                    '<p>' + escapeHtml(t.body) + '</p>' +
                    '<button type="button" class="bst-btn bst-btn-sm bst-btn-outline" data-learn-try="' + escapeHtml(t.algo) + '">Try in Explorer &rarr;</button>' +
                    '</article>'
                );
            }).join('') +
            '</div>';

        containerEl.querySelectorAll('[data-learn-try]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (onTryAlgorithm) onTryAlgorithm(btn.getAttribute('data-learn-try'));
            });
        });
    }

    /* ======================================================================
       3. INTERACTIVE CHALLENGE ARENA
       ====================================================================== */

    function ChallengeArena(rootEl) {
        this.rootEl = rootEl;
        this.renderer = null;
        this.score = 0;
        this.attempts = 0;
        this.streak = 0;
        this.difficulty = 'beginner';
        this.currentQ = null;
        this.clickedOrder = [];
        this.solved = false;
        this._animTimer = null;
        this._bound = false;
    }

    ChallengeArena.prototype.mount = function () {
        var svg = this.rootEl.querySelector('#challenge-svg');
        if (svg && !this.renderer) {
            var self = this;
            this.renderer = new NS.TreeRenderer(svg, {
                interactive: true,
                nodeRadius: 23,
                xSpacing: 68,
                ySpacing: 82,
                padding: 48,
                onNodeClick: function (nodeInfo) {
                    self._handleNodeClick(nodeInfo);
                }
            });
        }
        if (!this._bound) {
            this._bound = true;
            this._bindEvents();
            this.nextQuestion();
        }
    };

    ChallengeArena.prototype._bindEvents = function () {
        var self = this;
        var diffSel = this.rootEl.querySelector('#challenge-difficulty');
        if (diffSel) {
            diffSel.addEventListener('change', function () {
                self.difficulty = diffSel.value;
                self.nextQuestion();
            });
        }
        var newBtn = this.rootEl.querySelector('#challenge-new-btn');
        if (newBtn) newBtn.addEventListener('click', function () { self.nextQuestion(); });

        var hintBtn = this.rootEl.querySelector('#challenge-hint-btn');
        if (hintBtn) hintBtn.addEventListener('click', function () { self.showHint(); });

        var undoClickBtn = this.rootEl.querySelector('#challenge-undo-click-btn');
        if (undoClickBtn) {
            undoClickBtn.addEventListener('click', function () {
                if (self.solved || self.clickedOrder.length === 0) return;
                self.clickedOrder.pop();
                self._paintTree();
                self._renderUserProgress();
            });
        }

        var animBtn = this.rootEl.querySelector('#challenge-animate-btn');
        if (animBtn) animBtn.addEventListener('click', function () { self.animateSolution(); });

        var submitMcqBtn = this.rootEl.querySelector('#challenge-submit-choice');
        if (submitMcqBtn) submitMcqBtn.addEventListener('click', function () { self._submitChoice(); });
    };

    ChallengeArena.prototype._stopAnim = function () {
        if (this._animTimer) {
            clearInterval(this._animTimer);
            this._animTimer = null;
        }
    };

    ChallengeArena.prototype._buildRandomQuestion = function () {
        var tree = new NS.BSTree();
        var count = this.difficulty === 'beginner' ? 5 : (this.difficulty === 'intermediate' ? 7 : 9);
        if (this.difficulty === 'beginner' && Math.random() < 0.35) {
            tree.loadDefault(false);
        } else {
            tree.generate('random', count, 10, 95);
        }

        var pool;
        if (this.difficulty === 'beginner') {
            pool = ['click_inorder', 'click_preorder', 'click_postorder', 'click_level', 'identify_algo'];
        } else if (this.difficulty === 'intermediate') {
            pool = ['click_inorder', 'click_preorder', 'click_postorder', 'click_level', 'click_range', 'next_node', 'predict_stack_queue', 'recursion_depth'];
        } else {
            pool = ['click_postorder', 'click_range', 'identify_algo', 'predict_stack_queue', 'reconstruct_preorder', 'recursion_depth', 'morris_thread'];
        }

        var kind = pool[Math.floor(Math.random() * pool.length)];
        var q = { kind: kind, tree: tree, type: 'click', title: '', prompt: '', hint: '', explanation: '', expectedOrder: [], algoId: 'inorder_recursive', options: {} };

        if (kind === 'click_inorder' || kind === 'click_preorder' || kind === 'click_postorder' || kind === 'click_level') {
            var map = {
                click_inorder:   { algo: 'inorder_recursive',   name: 'Inorder (Left -> Root -> Right)',   hint: 'Visit left subtree completely, then node, then right subtree. In a BST this is sorted ascending!' },
                click_preorder:  { algo: 'preorder_recursive',  name: 'Preorder (Root -> Left -> Right)',  hint: 'Always click the subtree root first before descending left, then right.' },
                click_postorder: { algo: 'postorder_recursive', name: 'Postorder (Left -> Right -> Root)', hint: 'Both children must be clicked before their parent.' },
                click_level:     { algo: 'level_order',         name: 'Level Order (BFS Queue)',           hint: 'Click nodes level-by-level from top to bottom, left to right.' }
            };
            var info = map[kind];
            q.algoId = info.algo;
            q.expectedOrder = NS.TraversalEngine.runAlgorithmValues(tree.root, info.algo);
            q.title = 'Click Nodes in ' + info.name + ' Order';
            q.prompt = 'Click each tree node in the exact visitation order produced by ' + info.name + '.';
            q.hint = info.hint;
            q.explanation = info.name + ' visits nodes in order: [' + q.expectedOrder.join(', ') + '].';
            return q;
        }

        if (kind === 'click_range') {
            var vals = NS.TraversalEngine.runAlgorithmValues(tree.root, 'inorder_recursive');
            var lo = vals[Math.floor(vals.length * 0.25)] - 2;
            var hi = vals[Math.floor(vals.length * 0.75)] + 2;
            q.algoId = 'range_inorder';
            q.options = { rangeMin: lo, rangeMax: hi };
            q.expectedOrder = NS.TraversalEngine.runAlgorithmValues(tree.root, 'range_inorder', q.options);
            q.title = 'Predict Range Traversal [' + lo + ', ' + hi + ']';
            q.prompt = 'Click ONLY the nodes visited/matched in ascending order for range [' + lo + ', ' + hi + '].';
            q.hint = 'Only keys >= ' + lo + ' and <= ' + hi + ' match, returned in ascending Inorder.';
            q.explanation = 'Pruned Range Inorder for [' + lo + ', ' + hi + '] returns [' + q.expectedOrder.join(', ') + '].';
            return q;
        }

        if (kind === 'next_node') {
            var pre = NS.TraversalEngine.runAlgorithmValues(tree.root, 'postorder_recursive');
            var cut = Math.max(1, Math.min(pre.length - 2, Math.floor(pre.length / 2)));
            q.type = 'click_one';
            q.algoId = 'postorder_recursive';
            q.expectedOrder = [pre[cut]];
            q.title = 'Identify the Next Visited Node (Postorder)';
            q.prompt = 'Postorder has already visited: [' + pre.slice(0, cut).join(', ') + ']. Click the NEXT node to be visited.';
            q.hint = 'Remember Postorder is Left -> Right -> Root: a parent is visited only after both subtrees finish.';
            q.explanation = 'After [' + pre.slice(0, cut).join(', ') + '], the next node in Postorder is ' + pre[cut] + '.';
            return q;
        }

        if (kind === 'identify_algo') {
            var algos = [
                { id: 'inorder_recursive', label: 'Inorder Traversal' },
                { id: 'preorder_recursive', label: 'Preorder Traversal' },
                { id: 'postorder_recursive', label: 'Postorder Traversal' },
                { id: 'level_order', label: 'Level Order (BFS) Traversal' }
            ];
            var chosen = algos[Math.floor(Math.random() * algos.length)];
            var out = NS.TraversalEngine.runAlgorithmValues(tree.root, chosen.id);
            q.type = 'mcq';
            q.algoId = chosen.id;
            q.title = 'Identify Traversal Algorithm from Output';
            q.prompt = 'Which traversal produces the output [' + out.join(', ') + '] on this BST?';
            q.choices = algos.map(function (a) { return a.label; });
            q.answer = chosen.label;
            q.hint = 'Check the first element (' + out[0] + '): root first suggests Preorder/Level Order; smallest key suggests Inorder; leaf first suggests Postorder.';
            q.explanation = chosen.label + ' produces [' + out.join(', ') + '] on this BST.';
            return q;
        }

        if (kind === 'predict_stack_queue') {
            var useQueue = Math.random() < 0.5;
            var traceId = useQueue ? 'level_order' : 'preorder_iterative';
            var steps = NS.TraversalEngine.generateTrace(tree.root, traceId);
            var targetStep = steps[Math.min(steps.length - 2, Math.max(2, Math.floor(steps.length / 2)))];
            var ds = useQueue ? targetStep.queue : targetStep.stack;
            var correctStr = '[' + ds.map(function (x) { return x.value; }).join(', ') + ']';
            var alt1 = '[' + ds.map(function (x) { return x.value; }).reverse().join(', ') + ']';
            var alt2 = '[' + (ds.length > 1 ? ds.slice(1).map(function (x) { return x.value; }).join(', ') : tree.root.data) + ']';
            var alt3 = '[]';
            var uniqueChoices = Array.from(new Set([correctStr, alt1, alt2, alt3]));
            while (uniqueChoices.length < 4) uniqueChoices.push('[' + (tree.root.data + uniqueChoices.length) + ']');
            uniqueChoices.sort(function () { return Math.random() - 0.5; });

            q.type = 'mcq';
            q.algoId = traceId;
            q.title = useQueue ? 'Predict FIFO Queue Contents (Level Order)' : 'Predict Explicit Stack Contents (Iterative Preorder)';
            q.prompt = 'At Step ' + (targetStep.stepIndex + 1) + ' (' + targetStep.explanation + '), what is in the ' + (useQueue ? 'Queue (Front -> Rear)' : 'Stack (Bottom -> Top)') + '?';
            q.choices = uniqueChoices;
            q.answer = correctStr;
            q.hint = useQueue ? 'FIFO Queue dequeues from Front and enqueues Left then Right at Rear.' : 'Iterative Preorder pops top, visits it, then pushes Right followed by Left.';
            q.explanation = 'At that step, the auxiliary structure holds ' + correctStr + '.';
            return q;
        }

        if (kind === 'recursion_depth') {
            var recSteps = NS.TraversalEngine.generateTrace(tree.root, 'inorder_recursive');
            var maxD = recSteps[recSteps.length - 1].metrics.maxRecursionDepth;
            var opts = Array.from(new Set([maxD, maxD + 1, Math.max(1, maxD - 1), maxD + 2])).map(String);
            opts.sort(function (a, b) { return Number(a) - Number(b); });
            q.type = 'mcq';
            q.algoId = 'inorder_recursive';
            q.title = 'Calculate Maximum Recursion Stack Depth';
            q.prompt = 'Including the NULL base-case call, what is the peak call-stack depth during Recursive Inorder on this BST?';
            q.choices = opts;
            q.answer = String(maxD);
            q.hint = 'Count the longest root-to-leaf path in nodes, plus 1 for the NULL base case frame!';
            q.explanation = 'The tree height is ' + tree.getMetrics().height + ' edges (' + (tree.getMetrics().height + 1) + ' nodes), plus 1 NULL base call = ' + maxD + ' peak frames.';
            return q;
        }

        if (kind === 'reconstruct_preorder') {
            var preSeq = NS.TraversalEngine.runAlgorithmValues(tree.root, 'preorder_recursive');
            q.type = 'mcq';
            q.algoId = 'preorder_recursive';
            q.title = 'BST Reconstruction Bounds Question';
            q.prompt = 'Given Preorder [' + preSeq.join(', ') + '], what is the allowed (min, max) bound for the RIGHT child of root ' + preSeq[0] + '?';
            var c1 = '(' + preSeq[0] + ', +∞)';
            var c2 = '(-∞, ' + preSeq[0] + ')';
            var c3 = '(-∞, +∞)';
            var c4 = '(' + (preSeq[1] || 0) + ', ' + preSeq[0] + ')';
            q.choices = [c1, c2, c3, c4].sort(function () { return Math.random() - 0.5; });
            q.answer = c1;
            q.hint = 'All keys in the right subtree of root R must be strictly greater than R.';
            q.explanation = 'Root ' + preSeq[0] + ' restricts its right subtree to keys strictly in (' + preSeq[0] + ', +∞).';
            return q;
        }

        // morris_thread
        var mSteps = NS.TraversalEngine.generateTrace(tree.root, 'morris_inorder');
        var threadStep = mSteps.find(function (s) { return s.phase === 'thread_create'; });
        if (!threadStep || threadStep.morrisThreads.length === 0) {
            return this._buildRandomQuestion();
        }
        var th = threadStep.morrisThreads[0];
        var nodesList = NS.BSTree.collectNodes(tree.root);
        var fromNode = nodesList.find(function (n) { return n.id === th.fromId; });
        var toNode = nodesList.find(function (n) { return n.id === th.toId; });
        var ans = fromNode.data + ' -> ' + toNode.data;
        var wrongA = toNode.data + ' -> ' + fromNode.data;
        var wrongB = fromNode.data + ' -> NULL';
        var wrongC = (nodesList[nodesList.length - 1].data) + ' -> ' + tree.root.data;
        q.type = 'mcq';
        q.algoId = 'morris_inorder';
        q.title = 'Identify First Morris Temporary Thread';
        q.prompt = 'During Morris Inorder on this BST, which temporary thread (pred->right = curr) is created FIRST?';
        q.choices = Array.from(new Set([ans, wrongA, wrongB, wrongC])).sort(function () { return Math.random() - 0.5; });
        q.answer = ans;
        q.hint = 'Find the inorder predecessor (rightmost node in left subtree) of the first node that has a non-NULL left child.';
        q.explanation = 'The inorder predecessor of ' + toNode.data + ' is ' + fromNode.data + ', so Morris sets ' + fromNode.data + '->right = ' + toNode.data + '.';
        return q;
    };

    ChallengeArena.prototype.nextQuestion = function () {
        this._stopAnim();
        this.solved = false;
        this.clickedOrder = [];
        this.currentQ = this._buildRandomQuestion();
        this._renderQuestionUI();
        this._paintTree();
    };

    ChallengeArena.prototype._renderQuestionUI = function () {
        var q = this.currentQ;
        var titleEl = this.rootEl.querySelector('#challenge-q-title');
        var promptEl = this.rootEl.querySelector('#challenge-q-prompt');
        var hintBox = this.rootEl.querySelector('#challenge-hint-box');
        var feedback = this.rootEl.querySelector('#challenge-feedback');
        var clickArea = this.rootEl.querySelector('#challenge-click-area');
        var mcqArea = this.rootEl.querySelector('#challenge-mcq-area');
        var scoreEl = this.rootEl.querySelector('#challenge-score');

        if (titleEl) titleEl.textContent = q.title;
        if (promptEl) promptEl.textContent = q.prompt;
        if (hintBox) { hintBox.style.display = 'none'; hintBox.textContent = q.hint; }
        if (feedback) { feedback.style.display = 'none'; feedback.className = 'bst-challenge-feedback'; }
        if (scoreEl) scoreEl.textContent = 'Score: ' + this.score + ' / ' + this.attempts + ' · Streak: ' + this.streak;

        if (q.type === 'mcq') {
            if (clickArea) clickArea.style.display = 'none';
            if (mcqArea) {
                mcqArea.style.display = 'block';
                var choicesEl = this.rootEl.querySelector('#challenge-choices');
                if (choicesEl) {
                    choicesEl.innerHTML = q.choices.map(function (c, i) {
                        return (
                            '<label class="bst-mcq-option">' +
                            '<input type="radio" name="challenge-mcq" value="' + escapeHtml(c) + '"' + (i === 0 ? ' checked' : '') + '> ' +
                            '<span>' + escapeHtml(c) + '</span>' +
                            '</label>'
                        );
                    }).join('');
                }
            }
        } else {
            if (mcqArea) mcqArea.style.display = 'none';
            if (clickArea) clickArea.style.display = 'block';
            this._renderUserProgress();
        }
    };

    ChallengeArena.prototype._paintTree = function () {
        if (!this.renderer || !this.currentQ) return;
        var visitedIds = this.clickedOrder.map(function (c) { return c.id; });
        var pseudoSnap = {
            currentNodeId: visitedIds.length ? visitedIds[visitedIds.length - 1] : null,
            visitedIds: visitedIds,
            queuedIds: [],
            activeFrameNodeIds: [],
            skippedIds: [],
            destroyedIds: [],
            activeEdge: null,
            activePathEdges: [],
            morrisThreads: []
        };
        this.renderer.render(this.currentQ.tree.root, pseudoSnap);
        this.renderer.fitToScreen();
    };

    ChallengeArena.prototype._renderUserProgress = function () {
        var box = this.rootEl.querySelector('#challenge-user-seq');
        if (!box) return;
        if (this.clickedOrder.length === 0) {
            box.innerHTML = '<span class="bst-muted-text">Click nodes directly on the tree above...</span>';
        } else {
            box.innerHTML = this.clickedOrder.map(function (c) {
                return '<span class="bst-mini-chip">' + c.data + '</span>';
            }).join('');
        }
    };

    ChallengeArena.prototype._handleNodeClick = function (nodeInfo) {
        if (!this.currentQ || this.solved || this.currentQ.type === 'mcq') return;
        var q = this.currentQ;

        // Prevent duplicate click on already clicked node
        if (this.clickedOrder.some(function (c) { return c.id === nodeInfo.id; })) return;

        var stepIdx = this.clickedOrder.length;
        var expectedVal = q.expectedOrder[stepIdx];
        if (nodeInfo.data !== expectedVal) {
            this.attempts++;
            this.streak = 0;
            this.renderer.errorNodeIds = [nodeInfo.id];
            this._paintTree();
            var self = this;
            setTimeout(function () {
                if (self.renderer) {
                    self.renderer.errorNodeIds = [];
                    self._paintTree();
                }
            }, 650);
            this._showFeedback(false, 'Not quite! Clicked ' + nodeInfo.data + ', expected ' + expectedVal + ' at position #' + (stepIdx + 1) + '. Try again or use a Hint.');
            return;
        }

        this.clickedOrder.push(nodeInfo);
        this._paintTree();
        this._renderUserProgress();

        if (this.clickedOrder.length === q.expectedOrder.length) {
            this.solved = true;
            this.score++;
            this.attempts++;
            this.streak++;
            this._showFeedback(true, 'Correct! ' + q.explanation);
        }
    };

    ChallengeArena.prototype._submitChoice = function () {
        if (!this.currentQ || this.solved || this.currentQ.type !== 'mcq') return;
        var selected = this.rootEl.querySelector('input[name="challenge-mcq"]:checked');
        if (!selected) return;
        this.attempts++;
        if (selected.value === this.currentQ.answer) {
            this.solved = true;
            this.score++;
            this.streak++;
            this._showFeedback(true, 'Correct! ' + this.currentQ.explanation);
        } else {
            this.streak = 0;
            this._showFeedback(false, 'Incorrect (' + selected.value + '). Hint: ' + this.currentQ.hint);
        }
    };

    ChallengeArena.prototype._showFeedback = function (ok, msg) {
        var feedback = this.rootEl.querySelector('#challenge-feedback');
        var scoreEl = this.rootEl.querySelector('#challenge-score');
        if (scoreEl) scoreEl.textContent = 'Score: ' + this.score + ' / ' + this.attempts + ' · Streak: ' + this.streak;
        if (feedback) {
            feedback.textContent = msg;
            feedback.className = 'bst-challenge-feedback ' + (ok ? 'is-ok' : 'is-err');
            feedback.style.display = 'block';
        }
    };

    ChallengeArena.prototype.showHint = function () {
        var hintBox = this.rootEl.querySelector('#challenge-hint-box');
        if (hintBox && this.currentQ) {
            hintBox.textContent = 'Hint: ' + this.currentQ.hint;
            hintBox.style.display = 'block';
        }
    };

    ChallengeArena.prototype.animateSolution = function () {
        if (!this.currentQ || !this.renderer) return;
        this._stopAnim();
        var q = this.currentQ;
        var steps = NS.TraversalEngine.generateTrace(q.tree.root, q.algoId, q.options);
        var idx = 0;
        var self = this;
        this.renderer.render(q.tree.root, steps[0]);
        this.renderer.fitToScreen();
        this._animTimer = setInterval(function () {
            if (idx < steps.length - 1) {
                idx++;
                self.renderer.render(q.tree.root, steps[idx]);
            } else {
                self._stopAnim();
            }
        }, 480);
    };

    /* ======================================================================
       4. SPECIAL COLLEGE PRESENTATION MODE (18 SLIDES)
       ====================================================================== */

    var PRESENTATION_SLIDES = [
        { title: '1. Introduction to Binary Search Trees',          algo: 'inorder_recursive',   seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'A Binary Search Tree (BST) organizes comparable keys hierarchically so every search, insert, and traversal follows deterministic ordering rules.' },
        { title: '2. BST Ordering Properties',                       algo: 'inorder_recursive',   seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Global Invariant: Every key in the left subtree is strictly less than the parent key, and every key in the right subtree is strictly greater.' },
        { title: '3. Introduction to Tree Traversal',                algo: 'preorder_recursive',  seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Tree traversal systematically visits every node exactly once using either Depth-First Search (DFS) or Breadth-First Search (BFS).' },
        { title: '4. Inorder Traversal (Left -> Root -> Right)',     algo: 'inorder_recursive',   seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Inorder descends left completely before visiting the parent, producing strictly ascending sorted output: 20, 30, 40, 50, 60, 70, 80.' },
        { title: '5. Preorder Traversal (Root -> Left -> Right)',    algo: 'preorder_recursive',  seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Preorder visits the root immediately on entry (50, 30, 20, 40, 70, 60, 80), preserving exact BST topology for O(n) reconstruction.' },
        { title: '6. Postorder Traversal (Left -> Right -> Root)',   algo: 'postorder_recursive', seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Postorder finishes both subtrees before visiting the parent (20, 40, 30, 60, 80, 70, 50), enabling safe bottom-up memory deallocation.' },
        { title: '7. Level Order Traversal (BFS Queue)',             algo: 'level_order',         seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Uses a FIFO Queue to visit level 0 (50), level 1 (30, 70), and level 2 (20, 40, 60, 80) from top to bottom.' },
        { title: '8. Reverse Inorder Traversal (Right -> Root -> Left)', algo: 'reverse_inorder', seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Mirrors Inorder by exploring right subtrees first, yielding strictly descending keys: 80, 70, 60, 50, 40, 30, 20.' },
        { title: '9. Recursion Stack Demonstration',                 algo: 'inorder_recursive',   seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Each recursive call allocates a stack frame holding node pointer and execution stage; moving the visit statement changes traversal order.' },
        { title: '10. Stack and Queue Comparison',                   algo: 'preorder_iterative',  seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Iterative DFS relies on a LIFO Stack (push right before left), whereas BFS relies on a FIFO Queue bounded by tree width w.' },
        { title: '11. Four Simultaneous Traversals (Signature View)', algo: 'fourway',            seq: [50, 30, 70, 20, 40, 60, 80], mode: 'fourway', notes: 'Side-by-side live comparison of Inorder, Preorder, Postorder, and Level Order executing simultaneously on identical BST copies.' },
        { title: '12. Recursive vs Iterative Traversal',             algo: 'inorder_iterative',   seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Both produce identical outputs in O(n) time and O(h) space; iterative stacks avoid OS call-stack overflow on deep skewed trees.' },
        { title: '13. Balanced vs Skewed BST Traversal',             algo: 'inorder_recursive',   seq: [10, 20, 30, 40, 50, 60, 70], mode: 'single', notes: 'Inorder visits O(n) nodes in both shapes, but skewed height h = n - 1 forces O(n) stack depth vs O(log n) when balanced.' },
        { title: '14. Morris Traversal (O(1) Threaded)',             algo: 'morris_inorder',      seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Creates temporary dashed purple threads from inorder predecessors back to ancestors, achieving O(1) space and restoring all pointers.' },
        { title: '15. BST Reconstruction',                           algo: 'preorder_recursive',  seq: [45, 22, 68, 10, 35, 55, 82], mode: 'single', notes: 'Preorder or Postorder alone uniquely rebuilds a BST in O(n) via (min, max) bounds, whereas Inorder alone is structurally ambiguous.' },
        { title: '16. Complexity Comparison',                        algo: 'range_inorder',       seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Full traversals take O(n) time; BST-pruned Range Traversal runs in O(h + k) by skipping irrelevant subtrees entirely.' },
        { title: '17. Real-World Applications',                      algo: 'range_inorder',       seq: [50, 30, 70, 20, 40, 60, 80], mode: 'single', notes: 'Database range queries (O(h+k)), ordered iterators, compiler AST destruction, and memory-constrained Morris scans.' },
        { title: '18. Conclusion & Q&A',                             algo: 'level_order',         seq: [50, 30, 70, 20, 40, 60, 80], mode: 'fourway', notes: 'Every traversal algorithm here executes live from genuine C-equivalent logic with full snapshot replay and verified invariants.' }
    ];

    function PresentationMode(overlayEl) {
        this.overlay = overlayEl;
        this.slideIdx = 0;
        this.isOpen = false;
        this.autoAdvance = false;
        this.renderer = null;
        this.fourWayRenderers = {};
        this.steps = [];
        this.fourWayTraces = {};
        this.stepIdx = 0;
        this.maxSteps = 0;
        this.tree = new NS.BSTree();
        this._animTimer = null;
        this._autoSlideTimer = null;
        this._bound = false;
    }

    PresentationMode.prototype.open = function () {
        this.isOpen = true;
        this.overlay.classList.add('is-open');
        this.overlay.setAttribute('aria-hidden', 'false');
        if (!this._bound) {
            this._bound = true;
            this._bindEvents();
        }
        if (this.overlay.requestFullscreen) {
            this.overlay.requestFullscreen().catch(function () {});
        }
        this.loadSlide(0);
    };

    PresentationMode.prototype.close = function () {
        this.isOpen = false;
        this._stopTimers();
        this.overlay.classList.remove('is-open');
        this.overlay.setAttribute('aria-hidden', 'true');
        if (document.fullscreenElement && document.exitFullscreen) {
            document.exitFullscreen().catch(function () {});
        }
    };

    PresentationMode.prototype._stopTimers = function () {
        if (this._animTimer) { clearInterval(this._animTimer); this._animTimer = null; }
        if (this._autoSlideTimer) { clearTimeout(this._autoSlideTimer); this._autoSlideTimer = null; }
    };

    PresentationMode.prototype._bindEvents = function () {
        var self = this;
        var closeBtn = this.overlay.querySelector('#pres-close-btn');
        if (closeBtn) closeBtn.addEventListener('click', function () { self.close(); });

        var prevSlideBtn = this.overlay.querySelector('#pres-prev-slide');
        if (prevSlideBtn) prevSlideBtn.addEventListener('click', function () { self.loadSlide(Math.max(0, self.slideIdx - 1)); });

        var nextSlideBtn = this.overlay.querySelector('#pres-next-slide');
        if (nextSlideBtn) nextSlideBtn.addEventListener('click', function () { self.loadSlide(Math.min(PRESENTATION_SLIDES.length - 1, self.slideIdx + 1)); });

        var replayBtn = this.overlay.querySelector('#pres-replay-btn');
        if (replayBtn) replayBtn.addEventListener('click', function () { self.startSlideAnimation(); });

        var autoToggle = this.overlay.querySelector('#pres-auto-toggle');
        if (autoToggle) {
            autoToggle.addEventListener('change', function () {
                self.autoAdvance = autoToggle.checked;
                if (!self.autoAdvance && self._autoSlideTimer) {
                    clearTimeout(self._autoSlideTimer);
                    self._autoSlideTimer = null;
                }
            });
        }

        document.addEventListener('keydown', function (e) {
            if (!self.isOpen) return;
            if (e.key === 'Escape') self.close();
            else if (e.key === 'ArrowRight') self.loadSlide(Math.min(PRESENTATION_SLIDES.length - 1, self.slideIdx + 1));
            else if (e.key === 'ArrowLeft') self.loadSlide(Math.max(0, self.slideIdx - 1));
        });
    };

    PresentationMode.prototype.loadSlide = function (index) {
        this._stopTimers();
        this.slideIdx = index;
        var slide = PRESENTATION_SLIDES[index];
        this.tree.loadSequence(slide.seq, slide.title, false);

        var titleEl = this.overlay.querySelector('#pres-slide-title');
        var notesEl = this.overlay.querySelector('#pres-slide-notes');
        var counterEl = this.overlay.querySelector('#pres-slide-counter');
        var progressFill = this.overlay.querySelector('#pres-progress-fill');
        var singleWrap = this.overlay.querySelector('#pres-single-wrap');
        var fourWrap = this.overlay.querySelector('#pres-fourway-wrap');
        var codeEl = this.overlay.querySelector('#pres-code-box');

        if (titleEl) titleEl.textContent = slide.title;
        if (notesEl) notesEl.textContent = slide.notes;
        if (counterEl) counterEl.textContent = 'Slide ' + (index + 1) + ' / ' + PRESENTATION_SLIDES.length;
        if (progressFill) progressFill.style.width = (((index + 1) / PRESENTATION_SLIDES.length) * 100).toFixed(1) + '%';

        if (slide.mode === 'fourway') {
            if (singleWrap) singleWrap.style.display = 'none';
            if (fourWrap) fourWrap.style.display = 'grid';
            this._setupFourWay();
            if (codeEl) {
                codeEl.innerHTML = '<div class="bst-pres-code-note">Simultaneous Execution: Inorder, Preorder, Postorder & Level Order running side-by-side from genuine step traces.</div>';
            }
        } else {
            if (fourWrap) fourWrap.style.display = 'none';
            if (singleWrap) singleWrap.style.display = 'block';
            var svg = this.overlay.querySelector('#pres-main-svg');
            if (svg && !this.renderer) {
                this.renderer = new NS.TreeRenderer(svg, { interactive: false, nodeRadius: 28, xSpacing: 86, ySpacing: 98, padding: 64 });
            }
            this.steps = NS.TraversalEngine.generateTrace(this.tree.root, slide.algo, { rangeMin: 30, rangeMax: 65 });
            this.maxSteps = this.steps.length;
        }

        this.startSlideAnimation();
    };

    PresentationMode.prototype._setupFourWay = function () {
        var ids = [
            { k: 'in', algo: 'inorder_recursive' },
            { k: 'pre', algo: 'preorder_recursive' },
            { k: 'post', algo: 'postorder_recursive' },
            { k: 'lvl', algo: 'level_order' }
        ];
        var self = this;
        this.maxSteps = 0;
        ids.forEach(function (item) {
            var svg = self.overlay.querySelector('[data-pres-fw="' + item.k + '"]');
            if (svg && !self.fourWayRenderers[item.k]) {
                self.fourWayRenderers[item.k] = new NS.TreeRenderer(svg, { interactive: false, nodeRadius: 20, xSpacing: 56, ySpacing: 68, padding: 38 });
            }
            var tr = NS.TraversalEngine.generateTrace(self.tree.root, item.algo);
            self.fourWayTraces[item.k] = tr;
            if (tr.length > self.maxSteps) self.maxSteps = tr.length;
        });
    };

    PresentationMode.prototype.startSlideAnimation = function () {
        this._stopTimers();
        this.stepIdx = 0;
        this._paintSlideStep();

        var self = this;
        this._animTimer = setInterval(function () {
            if (self.stepIdx < self.maxSteps - 1) {
                self.stepIdx++;
                self._paintSlideStep();
            } else {
                clearInterval(self._animTimer);
                self._animTimer = null;
                if (self.autoAdvance && self.slideIdx < PRESENTATION_SLIDES.length - 1) {
                    self._autoSlideTimer = setTimeout(function () {
                        if (self.isOpen && self.autoAdvance) {
                            self.loadSlide(self.slideIdx + 1);
                        }
                    }, 2200);
                }
            }
        }, 460);
    };

    PresentationMode.prototype._paintSlideStep = function () {
        var slide = PRESENTATION_SLIDES[this.slideIdx];
        var outEl = this.overlay.querySelector('#pres-output-box');

        if (slide.mode === 'fourway') {
            var self = this;
            var summary = [];
            ['in', 'pre', 'post', 'lvl'].forEach(function (k) {
                var tr = self.fourWayTraces[k] || [];
                var snap = tr[Math.min(self.stepIdx, tr.length - 1)];
                if (self.fourWayRenderers[k] && snap) {
                    self.fourWayRenderers[k].render(self.tree.root, snap);
                    self.fourWayRenderers[k].fitToScreen();
                    var label = k === 'in' ? 'Inorder' : k === 'pre' ? 'Preorder' : k === 'post' ? 'Postorder' : 'Level Order';
                    summary.push(label + ': [' + snap.output.map(function (o) { return o.value; }).join(', ') + ']');
                }
            });
            if (outEl) outEl.textContent = summary.join('  |  ');
            return;
        }

        var snap = this.steps[Math.min(this.stepIdx, this.steps.length - 1)];
        if (!snap) return;
        if (this.renderer) {
            this.renderer.render(this.tree.root, snap);
            this.renderer.fitToScreen();
        }
        if (outEl) {
            outEl.textContent = 'Output: [' + snap.output.map(function (o) { return o.value; }).join(', ') + '] — ' + snap.explanation;
        }

        var codeEl = this.overlay.querySelector('#pres-code-box');
        var algoCode = NS.CCodeLibrary.ALGORITHMS[slide.algo];
        if (codeEl && algoCode) {
            codeEl.innerHTML = algoCode.lines.map(function (line, i) {
                var ln = i + 1;
                var active = snap.cLine === ln ? ' is-active' : '';
                return '<div class="bst-code-line' + active + '"><span class="bst-ln">' + ln + '</span><span>' + NS.CCodeLibrary.highlightCLine(line) + '</span></div>';
            }).join('');
        }
    };

    NS.ComplexityDashboard = { render: renderComplexityDashboard, ROWS: COMPLEXITY_ROWS };
    NS.LearningAcademy = { render: renderLearningSection, TOPICS: LEARNING_TOPICS };
    NS.ChallengeArena = ChallengeArena;
    NS.PresentationMode = PresentationMode;
    NS.PRESENTATION_SLIDES = PRESENTATION_SLIDES;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {
            COMPLEXITY_ROWS: COMPLEXITY_ROWS,
            LEARNING_TOPICS: LEARNING_TOPICS,
            PRESENTATION_SLIDES: PRESENTATION_SLIDES,
            ChallengeArena: ChallengeArena,
            PresentationMode: PresentationMode
        };
    }
})(typeof window !== 'undefined' ? window : globalThis);
