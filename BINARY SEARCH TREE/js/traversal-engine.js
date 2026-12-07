/**
 * traversal-engine.js
 * Genuine step-by-step execution tracer for all 16 BST traversal algorithms
 * plus Postorder Tree Destruction.
 *
 * Every snapshot is completely self-contained and immutable so forward/backward
 * stepping, timeline scrubbing, recursion frames, auxiliary stacks/queues,
 * Morris threads, pointer states, analytics, and C code line highlighting
 * stay 100% synchronized.
 */
(function (global) {
    'use strict';

    var NS = global.BSTVisualizer = global.BSTVisualizer || {};

    var TRAVERSAL_CATALOG = [
        { id: 'inorder_recursive',   name: 'Inorder (Recursive)',        category: 'Fundamental', variant: 'Recursive',   rule: 'Left -> Root -> Right',           time: 'O(n)',     space: 'O(h)', aux: 'recursion' },
        { id: 'inorder_iterative',   name: 'Inorder (Iterative)',        category: 'Fundamental', variant: 'Iterative',   rule: 'Left -> Root -> Right',           time: 'O(n)',     space: 'O(h)', aux: 'stack' },
        { id: 'preorder_recursive',  name: 'Preorder (Recursive)',       category: 'Fundamental', variant: 'Recursive',   rule: 'Root -> Left -> Right',           time: 'O(n)',     space: 'O(h)', aux: 'recursion' },
        { id: 'preorder_iterative',  name: 'Preorder (Iterative)',       category: 'Fundamental', variant: 'Iterative',   rule: 'Root -> Left -> Right',           time: 'O(n)',     space: 'O(h)', aux: 'stack' },
        { id: 'postorder_recursive', name: 'Postorder (Recursive)',      category: 'Fundamental', variant: 'Recursive',   rule: 'Left -> Right -> Root',           time: 'O(n)',     space: 'O(h)', aux: 'recursion' },
        { id: 'postorder_one_stack', name: 'Postorder (1-Stack Iter.)',  category: 'Fundamental', variant: 'Iterative',   rule: 'Left -> Right -> Root',           time: 'O(n)',     space: 'O(h)', aux: 'stack' },
        { id: 'postorder_two_stack', name: 'Postorder (2-Stack Iter.)',  category: 'Fundamental', variant: 'Iterative',   rule: 'Left -> Right -> Root',           time: 'O(n)',     space: 'O(n)', aux: 'two-stack' },
        { id: 'level_order',         name: 'Level Order (BFS Queue)',    category: 'Fundamental', variant: 'Queue BFS',   rule: 'Top-to-Bottom, Left -> Right',    time: 'O(n)',     space: 'O(w)', aux: 'queue' },
        { id: 'reverse_inorder',     name: 'Reverse Inorder',            category: 'Advanced',    variant: 'Recursive',   rule: 'Right -> Root -> Left',           time: 'O(n)',     space: 'O(h)', aux: 'recursion' },
        { id: 'reverse_level_order', name: 'Reverse Level Order',        category: 'Advanced',    variant: 'Queue+Stack', rule: 'Bottom-to-Top, Left -> Right',    time: 'O(n)',     space: 'O(n)', aux: 'queue-stack' },
        { id: 'zigzag',              name: 'Zigzag (Spiral) Traversal',  category: 'Advanced',    variant: 'Queue BFS',   rule: 'Alternating L->R & R->L Levels',  time: 'O(n)',     space: 'O(w)', aux: 'queue' },
        { id: 'morris_inorder',      name: 'Morris Inorder (Threaded)',  category: 'Advanced',    variant: 'O(1) Space',  rule: 'Threaded Left -> Root -> Right',  time: 'O(n)',     space: 'O(1)', aux: 'morris' },
        { id: 'morris_preorder',     name: 'Morris Preorder (Threaded)', category: 'Advanced',    variant: 'O(1) Space',  rule: 'Threaded Root -> Left -> Right',  time: 'O(n)',     space: 'O(1)', aux: 'morris' },
        { id: 'boundary',            name: 'Boundary Traversal',         category: 'Advanced',    variant: 'Recursive',   rule: 'Root + Left + Leaves + Rev Right',time: 'O(n)',     space: 'O(h)', aux: 'recursion' },
        { id: 'vertical_order',      name: 'Vertical Order Traversal',   category: 'Advanced',    variant: 'BFS+Columns', rule: 'HD ASC, Depth ASC, L->R',         time: 'O(n log n)', space: 'O(n)', aux: 'queue' },
        { id: 'range_inorder',       name: 'Range-Restricted Inorder',   category: 'Advanced',    variant: 'BST-Pruned',  rule: 'Pruned [low, high] Inorder',      time: 'O(h + k)', space: 'O(h)', aux: 'recursion' },
        { id: 'tree_destruction',    name: 'Tree Destruction (Postorder)', category: 'Special',   variant: 'Safe Free',   rule: 'Free Left -> Free Right -> Root', time: 'O(n)',     space: 'O(h)', aux: 'recursion' }
    ];

    /**
     * Collects all descendant node IDs of a subtree safely (used for skipped subtree highlighting).
     */
    function collectSubtreeIds(node, out) {
        if (!node) return out;
        out.push(node.id);
        collectSubtreeIds(node.left, out);
        collectSubtreeIds(node.right, out);
        return out;
    }

    /**
     * Helper class that records snapshots during genuine algorithm execution.
     */
    function TraceRecorder(algorithmId, auxType) {
        this.algorithmId = algorithmId;
        this.auxType = auxType || 'none';
        this.steps = [];
        this.visitedIds = [];
        this.output = [];
        this.recursionStack = [];
        this.stack = [];
        this.stack2 = [];
        this.queue = [];
        this.skippedSet = new Set();
        this.destroyedSet = new Set();
        this.activeThreads = []; // [{ fromId, toId }]
        this.pathEdges = [];     // [{ fromId, toId, type }]
        this.levelGroups = {};
        this.verticalGroups = {};
        this.nextFrameId = 1;
        this.metrics = {
            nodesVisited: 0,
            functionCalls: 0,
            nullCalls: 0,
            stackPushes: 0,
            stackPops: 0,
            queueEnqueues: 0,
            queueDequeues: 0,
            maxRecursionDepth: 0,
            maxStackSize: 0,
            maxQueueSize: 0,
            threadsCreated: 0,
            threadsRemoved: 0,
            nodesSkipped: 0
        };
    }

    TraceRecorder.prototype.updatePeaks = function () {
        if (this.recursionStack.length > this.metrics.maxRecursionDepth) {
            this.metrics.maxRecursionDepth = this.recursionStack.length;
        }
        var totalStack = this.stack.length + this.stack2.length;
        if (totalStack > this.metrics.maxStackSize) {
            this.metrics.maxStackSize = totalStack;
        }
        if (this.queue.length > this.metrics.maxQueueSize) {
            this.metrics.maxQueueSize = this.queue.length;
        }
    };

    TraceRecorder.prototype.pushFrame = function (fnName, node, argsStr, stage) {
        this.metrics.functionCalls++;
        if (!node) this.metrics.nullCalls++;
        var frame = {
            frameId: this.nextFrameId++,
            fnName: fnName,
            nodeId: node ? node.id : null,
            nodeVal: node ? node.data : 'NULL',
            nodeAddr: node ? node.addr : 'NULL',
            argsStr: argsStr !== undefined ? argsStr : (node ? String(node.data) : 'NULL'),
            stage: stage || 'Entered',
            returnStatus: 'Active',
            depth: this.recursionStack.length + 1
        };
        this.recursionStack.push(frame);
        this.updatePeaks();
        return frame;
    };

    TraceRecorder.prototype.updateTopFrame = function (stage, returnStatus) {
        if (this.recursionStack.length === 0) return;
        var top = this.recursionStack[this.recursionStack.length - 1];
        if (stage !== undefined) top.stage = stage;
        if (returnStatus !== undefined) top.returnStatus = returnStatus;
    };

    TraceRecorder.prototype.popFrame = function () {
        return this.recursionStack.pop();
    };

    TraceRecorder.prototype.visitNode = function (node, extra) {
        extra = extra || {};
        this.visitedIds.push(node.id);
        this.metrics.nodesVisited = this.visitedIds.length;
        this.output.push({
            id: node.id,
            value: node.data,
            level: extra.level !== undefined ? extra.level : null,
            hd: extra.hd !== undefined ? extra.hd : null,
            depth: extra.depth !== undefined ? extra.depth : null
        });
    };

    TraceRecorder.prototype.snapshot = function (opts) {
        opts = opts || {};
        this.updatePeaks();

        // Queued IDs = anything currently sitting inside stack, stack2, or queue (not yet visited)
        var visitedLookup = new Set(this.visitedIds);
        var queuedIds = [];
        var pushQueued = function (item) {
            if (item && item.id && !visitedLookup.has(item.id) && queuedIds.indexOf(item.id) === -1) {
                queuedIds.push(item.id);
            }
        };
        this.stack.forEach(pushQueued);
        this.stack2.forEach(pushQueued);
        this.queue.forEach(pushQueued);

        var activeFrameNodeIds = [];
        for (var i = 0; i < this.recursionStack.length; i++) {
            var fid = this.recursionStack[i].nodeId;
            if (fid && activeFrameNodeIds.indexOf(fid) === -1) {
                activeFrameNodeIds.push(fid);
            }
        }

        if (opts.activeEdge && opts.recordEdge !== false) {
            this.pathEdges.push(opts.activeEdge);
            if (this.pathEdges.length > 60) this.pathEdges.shift();
        }

        var nodeObj = opts.node || null;
        var pointerState = opts.pointerState || {
            currentAddr: nodeObj ? nodeObj.addr + ' (' + nodeObj.data + ')' : 'NULL',
            leftAddr: nodeObj ? (nodeObj.left ? nodeObj.left.addr + ' (' + nodeObj.left.data + ')' : 'NULL') : '—',
            rightAddr: nodeObj ? (nodeObj.right ? nodeObj.right.addr + ' (' + nodeObj.right.data + ')' : 'NULL') : '—',
            tempAddr: opts.tempAddr || '—',
            note: opts.pointerNote || (nodeObj ? 'Inspecting node ' + nodeObj.data + ' at ' + nodeObj.addr : 'Base case: NULL pointer')
        };

        // Deep-clone mutable collections for snapshot safety
        var levelGroupsCopy = {};
        Object.keys(this.levelGroups).forEach(function (k) {
            levelGroupsCopy[k] = this.levelGroups[k].slice();
        }, this);

        var verticalCopy = {};
        Object.keys(this.verticalGroups).forEach(function (k) {
            verticalCopy[k] = this.verticalGroups[k].map(function (it) {
                return { id: it.id, value: it.value, depth: it.depth };
            });
        }, this);

        var snap = {
            stepIndex: this.steps.length,
            algorithmId: this.algorithmId,
            phase: opts.phase || 'step',
            currentNodeId: opts.currentNodeId !== undefined ? opts.currentNodeId : (nodeObj ? nodeObj.id : null),
            visitedIds: this.visitedIds.slice(),
            queuedIds: queuedIds,
            activeFrameNodeIds: activeFrameNodeIds,
            skippedIds: Array.from(this.skippedSet),
            destroyedIds: Array.from(this.destroyedSet),
            activeEdge: opts.activeEdge ? {
                fromId: opts.activeEdge.fromId,
                toId: opts.activeEdge.toId,
                type: opts.activeEdge.type || 'normal'
            } : null,
            activePathEdges: this.pathEdges.slice(),
            morrisThreads: this.activeThreads.map(function (t) {
                return { fromId: t.fromId, toId: t.toId };
            }),
            pointerState: pointerState,
            output: this.output.map(function (o) {
                return { id: o.id, value: o.value, level: o.level, hd: o.hd, depth: o.depth };
            }),
            recursionStack: this.recursionStack.map(function (f) {
                return {
                    frameId: f.frameId,
                    fnName: f.fnName,
                    nodeId: f.nodeId,
                    nodeVal: f.nodeVal,
                    nodeAddr: f.nodeAddr,
                    argsStr: f.argsStr,
                    stage: f.stage,
                    returnStatus: f.returnStatus,
                    depth: f.depth
                };
            }),
            auxType: this.auxType,
            stack: this.stack.map(function (s) { return { id: s.id, value: s.value, label: s.label }; }),
            stack2: this.stack2.map(function (s) { return { id: s.id, value: s.value, label: s.label }; }),
            queue: this.queue.map(function (q) { return { id: q.id, value: q.value, level: q.level }; }),
            stackOp: opts.stackOp || null,
            currentLevel: opts.currentLevel !== undefined ? opts.currentLevel : null,
            levelHighlightIds: opts.levelHighlightIds ? opts.levelHighlightIds.slice() : [],
            cLine: opts.cLine || 1,
            variables: opts.variables ? Object.assign({}, opts.variables) : {},
            metrics: Object.assign({}, this.metrics),
            explanation: opts.explanation || '',
            levelGroups: levelGroupsCopy,
            verticalGroups: verticalCopy,
            restorationVerified: opts.restorationVerified !== undefined ? opts.restorationVerified : null
        };

        this.steps.push(snap);
        return snap;
    };

    /* ======================================================================
       INDIVIDUAL TRAVERSAL IMPLEMENTATIONS
       ====================================================================== */

    function traceInorderRecursive(root) {
        var rec = new TraceRecorder('inorder_recursive', 'none');
        if (!root) {
            rec.pushFrame('inorderRecursive', null, 'NULL', 'Base Case');
            rec.snapshot({ phase: 'complete', cLine: 3, explanation: 'Tree is empty (root == NULL). Returns immediately.' });
            rec.popFrame();
            return rec.steps;
        }

        function dfs(node, parent) {
            rec.pushFrame('inorderRecursive', node, node ? String(node.data) : 'NULL', 'Enter');
            if (!node) {
                rec.snapshot({
                    phase: 'null_child',
                    node: null,
                    currentNodeId: parent ? parent.id : null,
                    cLine: 2,
                    variables: { root: 'NULL' },
                    explanation: 'Reached NULL child of ' + (parent ? parent.data : 'root') + '. Base case returns to caller.'
                });
                rec.updateTopFrame('Returning (NULL)', 'Returned');
                rec.popFrame();
                return;
            }

            rec.snapshot({
                phase: 'enter',
                node: node,
                cLine: 1,
                variables: { root: node.addr + ' (' + node.data + ')' },
                explanation: 'Enter inorderRecursive(' + node.data + '). Will process Left -> Root -> Right.'
            });

            // Go Left
            rec.updateTopFrame('Descending Left', 'Waiting');
            rec.snapshot({
                phase: 'go_left',
                node: node,
                activeEdge: node.left ? { fromId: node.id, toId: node.left.id, type: 'normal' } : null,
                cLine: 5,
                variables: { root: node.data, 'root->left': node.left ? node.left.data : 'NULL' },
                explanation: 'Calling inorderRecursive(root->left) from ' + node.data + ' -> ' + (node.left ? node.left.data : 'NULL') + '.'
            });
            dfs(node.left, node);

            // Returned from left, now Visit
            rec.updateTopFrame('Visiting Root', 'Active');
            rec.visitNode(node);
            rec.snapshot({
                phase: 'visit',
                node: node,
                activeEdge: node.left ? { fromId: node.left.id, toId: node.id, type: 'backtrack' } : null,
                cLine: 6,
                variables: { root: node.data, printed: node.data },
                explanation: 'Left subtree of ' + node.data + ' finished. Visit node ' + node.data + ' and append to sorted output.'
            });

            // Go Right
            rec.updateTopFrame('Descending Right', 'Waiting');
            rec.snapshot({
                phase: 'go_right',
                node: node,
                activeEdge: node.right ? { fromId: node.id, toId: node.right.id, type: 'normal' } : null,
                cLine: 7,
                variables: { root: node.data, 'root->right': node.right ? node.right.data : 'NULL' },
                explanation: 'Calling inorderRecursive(root->right) from ' + node.data + ' -> ' + (node.right ? node.right.data : 'NULL') + '.'
            });
            dfs(node.right, node);

            rec.updateTopFrame('Returning', 'Returned');
            rec.snapshot({
                phase: 'return',
                node: node,
                activeEdge: parent ? { fromId: node.id, toId: parent.id, type: 'backtrack' } : null,
                cLine: 8,
                variables: { root: node.data },
                explanation: 'Finished both subtrees of ' + node.data + '. Returning from frame.'
            });
            rec.popFrame();
        }

        dfs(root, null);
        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 8,
            explanation: 'Inorder Traversal complete! Output is strictly sorted in ascending order: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function traceInorderIterative(root) {
        var rec = new TraceRecorder('inorder_iterative', 'stack');
        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 4, explanation: 'Tree is empty. Loop never executes.' });
            return rec.steps;
        }

        var curr = root;
        rec.snapshot({
            phase: 'init',
            node: curr,
            cLine: 3,
            variables: { curr: curr.data, top: -1 },
            explanation: 'Initialize explicit stack (top = -1) and set curr = root (' + curr.data + ').'
        });

        while (curr !== null || rec.stack.length > 0) {
            while (curr !== null) {
                rec.stack.push({ id: curr.id, value: curr.data, label: String(curr.data) });
                rec.metrics.stackPushes++;
                rec.snapshot({
                    phase: 'push',
                    node: curr,
                    stackOp: { type: 'push', target: 'stack', value: curr.data, nodeId: curr.id },
                    cLine: 6,
                    variables: { curr: curr.data, top: rec.stack.length - 1 },
                    explanation: 'Push ' + curr.data + ' onto stack to remember parent before going left.'
                });
                var prev = curr;
                curr = curr.left;
                rec.snapshot({
                    phase: 'go_left',
                    node: curr,
                    currentNodeId: curr ? curr.id : prev.id,
                    activeEdge: curr ? { fromId: prev.id, toId: curr.id, type: 'normal' } : null,
                    cLine: 7,
                    variables: { curr: curr ? curr.data : 'NULL', top: rec.stack.length - 1 },
                    explanation: curr ? 'Move curr = curr->left (' + curr.data + ').' : 'curr->left is NULL; inner left-spine loop ends.'
                });
            }

            var popped = rec.stack.pop();
            rec.metrics.stackPops++;
            curr = popped; // placeholder; resolve actual node reference from stack item
            // Store node ref inside stack entry! Let's re-fetch cleanly:
            curr = popped._node;
            rec.snapshot({
                phase: 'pop',
                node: curr,
                stackOp: { type: 'pop', target: 'stack', value: curr.data, nodeId: curr.id },
                cLine: 9,
                variables: { curr: curr.data, top: rec.stack.length - 1 },
                explanation: 'Pop ' + curr.data + ' from top of stack.'
            });

            rec.visitNode(curr);
            rec.snapshot({
                phase: 'visit',
                node: curr,
                cLine: 10,
                variables: { curr: curr.data, printed: curr.data },
                explanation: 'Visit popped node ' + curr.data + ' and append to output.'
            });

            var fromNode = curr;
            curr = curr.right;
            rec.snapshot({
                phase: 'go_right',
                node: curr,
                currentNodeId: curr ? curr.id : fromNode.id,
                activeEdge: curr ? { fromId: fromNode.id, toId: curr.id, type: 'normal' } : null,
                cLine: 11,
                variables: { curr: curr ? curr.data : 'NULL', top: rec.stack.length - 1 },
                explanation: curr ? 'Shift curr = curr->right (' + curr.data + ').' : 'curr->right is NULL; will pop next waiting ancestor.'
            });
        }

        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 13,
            explanation: 'Iterative Inorder complete! Output matches Recursive Inorder: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    // Patch traceInorderIterative to attach _node cleanly
    function traceInorderIterativeClean(root) {
        var rec = new TraceRecorder('inorder_iterative', 'stack');
        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 4, explanation: 'Tree is empty. Loop never executes.' });
            return rec.steps;
        }
        var nodeStack = [];
        var curr = root;
        rec.snapshot({
            phase: 'init',
            node: curr,
            cLine: 3,
            variables: { curr: curr.data, top: -1 },
            explanation: 'Initialize empty stack (top = -1) and set curr = root (' + curr.data + ').'
        });

        while (curr !== null || nodeStack.length > 0) {
            while (curr !== null) {
                nodeStack.push(curr);
                rec.stack.push({ id: curr.id, value: curr.data, label: String(curr.data) });
                rec.metrics.stackPushes++;
                rec.snapshot({
                    phase: 'push',
                    node: curr,
                    stackOp: { type: 'push', target: 'stack', value: curr.data, nodeId: curr.id },
                    cLine: 6,
                    variables: { curr: curr.data, top: nodeStack.length - 1 },
                    explanation: 'Push ' + curr.data + ' onto stack before descending left.'
                });
                var prev = curr;
                curr = curr.left;
                rec.snapshot({
                    phase: 'go_left',
                    node: curr,
                    currentNodeId: curr ? curr.id : prev.id,
                    activeEdge: curr ? { fromId: prev.id, toId: curr.id, type: 'normal' } : null,
                    cLine: 7,
                    variables: { curr: curr ? curr.data : 'NULL', top: nodeStack.length - 1 },
                    explanation: curr ? 'Move curr = curr->left (' + curr.data + ').' : 'curr->left is NULL; stop descending left.'
                });
            }

            curr = nodeStack.pop();
            rec.stack.pop();
            rec.metrics.stackPops++;
            rec.snapshot({
                phase: 'pop',
                node: curr,
                stackOp: { type: 'pop', target: 'stack', value: curr.data, nodeId: curr.id },
                cLine: 9,
                variables: { curr: curr.data, top: nodeStack.length - 1 },
                explanation: 'Pop ' + curr.data + ' from top of stack.'
            });

            rec.visitNode(curr);
            rec.snapshot({
                phase: 'visit',
                node: curr,
                cLine: 10,
                variables: { curr: curr.data, printed: curr.data },
                explanation: 'Visit ' + curr.data + ' and add to sorted output.'
            });

            var parentRight = curr;
            curr = curr.right;
            rec.snapshot({
                phase: 'go_right',
                node: curr,
                currentNodeId: curr ? curr.id : parentRight.id,
                activeEdge: curr ? { fromId: parentRight.id, toId: curr.id, type: 'normal' } : null,
                cLine: 11,
                variables: { curr: curr ? curr.data : 'NULL', top: nodeStack.length - 1 },
                explanation: curr ? 'Move curr = curr->right (' + curr.data + ').' : 'curr->right is NULL; continue popping stack.'
            });
        }

        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 13,
            explanation: 'Iterative Inorder complete! Output: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function tracePreorderRecursive(root) {
        var rec = new TraceRecorder('preorder_recursive', 'none');
        if (!root) {
            rec.pushFrame('preorderRecursive', null, 'NULL', 'Base Case');
            rec.snapshot({ phase: 'complete', cLine: 3, explanation: 'Tree is empty (root == NULL).' });
            rec.popFrame();
            return rec.steps;
        }

        function dfs(node, parent) {
            rec.pushFrame('preorderRecursive', node, node ? String(node.data) : 'NULL', 'Enter');
            if (!node) {
                rec.snapshot({
                    phase: 'null_child',
                    node: null,
                    currentNodeId: parent ? parent.id : null,
                    cLine: 2,
                    variables: { root: 'NULL' },
                    explanation: 'Reached NULL child of ' + (parent ? parent.data : 'root') + '. Returning.'
                });
                rec.popFrame();
                return;
            }

            rec.updateTopFrame('Visiting Root', 'Active');
            rec.visitNode(node);
            rec.snapshot({
                phase: 'visit',
                node: node,
                cLine: 5,
                variables: { root: node.data, printed: node.data },
                explanation: 'Preorder visits root ' + node.data + ' immediately on entry!'
            });

            rec.updateTopFrame('Descending Left', 'Waiting');
            rec.snapshot({
                phase: 'go_left',
                node: node,
                activeEdge: node.left ? { fromId: node.id, toId: node.left.id, type: 'normal' } : null,
                cLine: 6,
                variables: { root: node.data, 'root->left': node.left ? node.left.data : 'NULL' },
                explanation: 'Recurse on left child of ' + node.data + ' (' + (node.left ? node.left.data : 'NULL') + ').'
            });
            dfs(node.left, node);

            rec.updateTopFrame('Descending Right', 'Waiting');
            rec.snapshot({
                phase: 'go_right',
                node: node,
                activeEdge: node.right ? { fromId: node.id, toId: node.right.id, type: 'normal' } : null,
                cLine: 7,
                variables: { root: node.data, 'root->right': node.right ? node.right.data : 'NULL' },
                explanation: 'Recurse on right child of ' + node.data + ' (' + (node.right ? node.right.data : 'NULL') + ').'
            });
            dfs(node.right, node);

            rec.updateTopFrame('Returning', 'Returned');
            rec.snapshot({
                phase: 'return',
                node: node,
                activeEdge: parent ? { fromId: node.id, toId: parent.id, type: 'backtrack' } : null,
                cLine: 8,
                variables: { root: node.data },
                explanation: 'Completed subtrees of ' + node.data + '. Returning.'
            });
            rec.popFrame();
        }

        dfs(root, null);
        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 8,
            explanation: 'Preorder Traversal complete! Output: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function tracePreorderIterative(root) {
        var rec = new TraceRecorder('preorder_iterative', 'stack');
        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 2, explanation: 'Tree is empty (root == NULL).' });
            return rec.steps;
        }

        var nodeStack = [root];
        rec.stack.push({ id: root.id, value: root.data, label: String(root.data) });
        rec.metrics.stackPushes++;
        rec.snapshot({
            phase: 'push',
            node: root,
            stackOp: { type: 'push', target: 'stack', value: root.data, nodeId: root.id },
            cLine: 4,
            variables: { top: 0, pushed: root.data },
            explanation: 'Push root (' + root.data + ') onto stack.'
        });

        while (nodeStack.length > 0) {
            var curr = nodeStack.pop();
            rec.stack.pop();
            rec.metrics.stackPops++;
            rec.snapshot({
                phase: 'pop',
                node: curr,
                stackOp: { type: 'pop', target: 'stack', value: curr.data, nodeId: curr.id },
                cLine: 6,
                variables: { curr: curr.data, top: nodeStack.length - 1 },
                explanation: 'Pop ' + curr.data + ' from top of stack.'
            });

            rec.visitNode(curr);
            rec.snapshot({
                phase: 'visit',
                node: curr,
                cLine: 7,
                variables: { curr: curr.data, printed: curr.data },
                explanation: 'Visit ' + curr.data + ' and add to Preorder output.'
            });

            if (curr.right) {
                nodeStack.push(curr.right);
                rec.stack.push({ id: curr.right.id, value: curr.right.data, label: String(curr.right.data) });
                rec.metrics.stackPushes++;
                rec.snapshot({
                    phase: 'push',
                    node: curr,
                    activeEdge: { fromId: curr.id, toId: curr.right.id, type: 'normal' },
                    stackOp: { type: 'push', target: 'stack', value: curr.right.data, nodeId: curr.right.id },
                    cLine: 8,
                    variables: { curr: curr.data, pushedRight: curr.right.data },
                    explanation: 'Push RIGHT child ' + curr.right.data + ' FIRST so LIFO order pops LEFT child before it.'
                });
            }

            if (curr.left) {
                nodeStack.push(curr.left);
                rec.stack.push({ id: curr.left.id, value: curr.left.data, label: String(curr.left.data) });
                rec.metrics.stackPushes++;
                rec.snapshot({
                    phase: 'push',
                    node: curr,
                    activeEdge: { fromId: curr.id, toId: curr.left.id, type: 'normal' },
                    stackOp: { type: 'push', target: 'stack', value: curr.left.data, nodeId: curr.left.id },
                    cLine: 9,
                    variables: { curr: curr.data, pushedLeft: curr.left.data },
                    explanation: 'Push LEFT child ' + curr.left.data + ' on top of stack so it is processed next.'
                });
            }
        }

        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 11,
            explanation: 'Iterative Preorder complete! Output: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function tracePostorderRecursive(root, isDestruction) {
        var algoId = isDestruction ? 'tree_destruction' : 'postorder_recursive';
        var fnName = isDestruction ? 'destroyTree' : 'postorderRecursive';
        var rec = new TraceRecorder(algoId, 'none');

        if (!root) {
            rec.pushFrame(fnName, null, 'NULL', 'Base Case');
            rec.snapshot({ phase: 'complete', cLine: 3, explanation: 'Tree is empty (root == NULL).' });
            rec.popFrame();
            return rec.steps;
        }

        function dfs(node, parent) {
            rec.pushFrame(fnName, node, node ? String(node.data) : 'NULL', 'Enter');
            if (!node) {
                rec.snapshot({
                    phase: 'null_child',
                    node: null,
                    currentNodeId: parent ? parent.id : null,
                    cLine: 2,
                    variables: { root: 'NULL' },
                    explanation: 'Reached NULL child of ' + (parent ? parent.data : 'root') + '. Returning.'
                });
                rec.popFrame();
                return;
            }

            rec.snapshot({
                phase: 'enter',
                node: node,
                cLine: 1,
                variables: { root: node.data },
                explanation: 'Enter ' + fnName + '(' + node.data + '). Children must finish before ' + (isDestruction ? 'freeing' : 'visiting') + ' ' + node.data + '.'
            });

            rec.updateTopFrame('Descending Left', 'Waiting');
            rec.snapshot({
                phase: 'go_left',
                node: node,
                activeEdge: node.left ? { fromId: node.id, toId: node.left.id, type: 'normal' } : null,
                cLine: 5,
                variables: { root: node.data, 'root->left': node.left ? node.left.data : 'NULL' },
                explanation: 'Recurse into left subtree of ' + node.data + '.'
            });
            dfs(node.left, node);

            rec.updateTopFrame('Descending Right', 'Waiting');
            rec.snapshot({
                phase: 'go_right',
                node: node,
                activeEdge: node.right ? { fromId: node.id, toId: node.right.id, type: 'normal' } : null,
                cLine: 6,
                variables: { root: node.data, 'root->right': node.right ? node.right.data : 'NULL' },
                explanation: 'Left finished; recurse into right subtree of ' + node.data + '.'
            });
            dfs(node.right, node);

            rec.updateTopFrame(isDestruction ? 'Freeing Node' : 'Visiting Root', 'Active');
            rec.visitNode(node);
            if (isDestruction) {
                rec.destroyedSet.add(node.id);
            }
            rec.snapshot({
                phase: 'visit',
                node: node,
                activeEdge: parent ? { fromId: node.id, toId: parent.id, type: 'backtrack' } : null,
                cLine: 7,
                variables: { root: node.data, action: isDestruction ? 'free(' + node.addr + ')' : 'print(' + node.data + ')' },
                explanation: isDestruction
                    ? 'Both children of ' + node.data + ' are already freed! Safely execute free(' + node.addr + ').'
                    : 'Both subtrees of ' + node.data + ' finished! Visit ' + node.data + ' and append to Postorder output.'
            });
            rec.popFrame();
        }

        dfs(root, null);
        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 8,
            explanation: isDestruction
                ? 'Safe Postorder Tree Destruction complete on isolated copy (original BST intact). Freed order: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
                : 'Postorder Traversal complete! Output: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function tracePostorderOneStack(root) {
        var rec = new TraceRecorder('postorder_one_stack', 'stack');
        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 4, explanation: 'Tree is empty.' });
            return rec.steps;
        }

        var nodeStack = [];
        var curr = root;
        var lastVisited = null;
        rec.snapshot({
            phase: 'init',
            node: curr,
            cLine: 3,
            variables: { curr: curr.data, lastVisited: 'NULL' },
            explanation: 'Initialize single stack, curr = root (' + curr.data + '), lastVisited = NULL.'
        });

        while (curr !== null || nodeStack.length > 0) {
            if (curr !== null) {
                nodeStack.push(curr);
                rec.stack.push({ id: curr.id, value: curr.data, label: String(curr.data) });
                rec.metrics.stackPushes++;
                rec.snapshot({
                    phase: 'push',
                    node: curr,
                    stackOp: { type: 'push', target: 'stack', value: curr.data, nodeId: curr.id },
                    cLine: 6,
                    variables: { curr: curr.data, lastVisited: lastVisited ? lastVisited.data : 'NULL' },
                    explanation: 'Push ' + curr.data + ' onto stack and descend left.'
                });
                var prev = curr;
                curr = curr.left;
                rec.snapshot({
                    phase: 'go_left',
                    node: curr,
                    currentNodeId: curr ? curr.id : prev.id,
                    activeEdge: curr ? { fromId: prev.id, toId: curr.id, type: 'normal' } : null,
                    cLine: 7,
                    variables: { curr: curr ? curr.data : 'NULL', top: nodeStack.length - 1 },
                    explanation: curr ? 'Move curr = curr->left (' + curr.data + ').' : 'curr->left is NULL; peek top of stack.'
                });
            } else {
                var peek = nodeStack[nodeStack.length - 1];
                if (peek.right !== null && lastVisited !== peek.right) {
                    curr = peek.right;
                    rec.snapshot({
                        phase: 'go_right',
                        node: peek,
                        activeEdge: { fromId: peek.id, toId: curr.id, type: 'normal' },
                        cLine: 11,
                        variables: { peek: peek.data, 'peek->right': curr.data, lastVisited: lastVisited ? lastVisited.data : 'NULL' },
                        explanation: 'Peek ' + peek.data + ': right child ' + curr.data + ' not yet visited -> move curr = peek->right.'
                    });
                } else {
                    rec.visitNode(peek);
                    var popped = nodeStack.pop();
                    rec.stack.pop();
                    rec.metrics.stackPops++;
                    lastVisited = popped;
                    rec.snapshot({
                        phase: 'visit',
                        node: popped,
                        stackOp: { type: 'pop', target: 'stack', value: popped.data, nodeId: popped.id },
                        cLine: 13,
                        variables: { visited: popped.data, lastVisited: lastVisited.data },
                        explanation: 'Right child of ' + popped.data + ' is NULL or already visited -> visit & pop ' + popped.data + '.'
                    });
                }
            }
        }

        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 18,
            explanation: 'Single-stack Postorder complete! Output: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function tracePostorderTwoStack(root) {
        var rec = new TraceRecorder('postorder_two_stack', 'two-stack');
        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 2, explanation: 'Tree is empty.' });
            return rec.steps;
        }

        var s1 = [root];
        var s2 = [];
        rec.stack.push({ id: root.id, value: root.data, label: String(root.data) });
        rec.metrics.stackPushes++;
        rec.snapshot({
            phase: 'push',
            node: root,
            stackOp: { type: 'push', target: 'stack', value: root.data, nodeId: root.id },
            cLine: 5,
            variables: { t1: 0, t2: -1 },
            explanation: 'Push root (' + root.data + ') onto Stack 1 (s1).'
        });

        while (s1.length > 0) {
            var curr = s1.pop();
            rec.stack.pop();
            rec.metrics.stackPops++;
            rec.snapshot({
                phase: 'pop',
                node: curr,
                stackOp: { type: 'pop', target: 'stack', value: curr.data, nodeId: curr.id },
                cLine: 7,
                variables: { curr: curr.data, t1: s1.length - 1, t2: s2.length - 1 },
                explanation: 'Pop ' + curr.data + ' from Stack 1.'
            });

            s2.push(curr);
            rec.stack2.push({ id: curr.id, value: curr.data, label: String(curr.data) });
            rec.metrics.stackPushes++;
            rec.snapshot({
                phase: 'push',
                node: curr,
                stackOp: { type: 'push', target: 'stack2', value: curr.data, nodeId: curr.id },
                cLine: 8,
                variables: { curr: curr.data, pushedToS2: curr.data, t2: s2.length - 1 },
                explanation: 'Push ' + curr.data + ' onto Stack 2 (s2) in reverse postorder.'
            });

            if (curr.left) {
                s1.push(curr.left);
                rec.stack.push({ id: curr.left.id, value: curr.left.data, label: String(curr.left.data) });
                rec.metrics.stackPushes++;
                rec.snapshot({
                    phase: 'push',
                    node: curr,
                    activeEdge: { fromId: curr.id, toId: curr.left.id, type: 'normal' },
                    stackOp: { type: 'push', target: 'stack', value: curr.left.data, nodeId: curr.left.id },
                    cLine: 9,
                    variables: { curr: curr.data, pushS1: curr.left.data },
                    explanation: 'Push left child ' + curr.left.data + ' onto Stack 1.'
                });
            }
            if (curr.right) {
                s1.push(curr.right);
                rec.stack.push({ id: curr.right.id, value: curr.right.data, label: String(curr.right.data) });
                rec.metrics.stackPushes++;
                rec.snapshot({
                    phase: 'push',
                    node: curr,
                    activeEdge: { fromId: curr.id, toId: curr.right.id, type: 'normal' },
                    stackOp: { type: 'push', target: 'stack', value: curr.right.data, nodeId: curr.right.id },
                    cLine: 10,
                    variables: { curr: curr.data, pushS1: curr.right.data },
                    explanation: 'Push right child ' + curr.right.data + ' onto Stack 1 (processed before left, then reversed by s2).'
                });
            }
        }

        while (s2.length > 0) {
            var outNode = s2.pop();
            rec.stack2.pop();
            rec.metrics.stackPops++;
            rec.visitNode(outNode);
            rec.snapshot({
                phase: 'visit',
                node: outNode,
                stackOp: { type: 'pop', target: 'stack2', value: outNode.data, nodeId: outNode.id },
                cLine: 13,
                variables: { poppedFromS2: outNode.data, t2: s2.length - 1 },
                explanation: 'Pop ' + outNode.data + ' from Stack 2 and emit to Postorder output!'
            });
        }

        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 15,
            explanation: 'Two-stack Postorder complete! Output: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function traceLevelOrder(root) {
        var rec = new TraceRecorder('level_order', 'queue');
        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 2, explanation: 'Tree is empty (root == NULL).' });
            return rec.steps;
        }

        var q = [{ node: root, level: 0 }];
        rec.queue.push({ id: root.id, value: root.data, level: 0 });
        rec.metrics.queueEnqueues++;
        rec.snapshot({
            phase: 'enqueue',
            node: root,
            currentLevel: 0,
            levelHighlightIds: [root.id],
            stackOp: { type: 'enqueue', target: 'queue', value: root.data, nodeId: root.id },
            cLine: 4,
            variables: { front: 0, rear: 1, level: 0 },
            explanation: 'Enqueue root node ' + root.data + ' at Level 0.'
        });

        while (q.length > 0) {
            var levelSize = q.length;
            var levelIds = q.map(function (it) { return it.node.id; });
            var curLevel = q[0].level;

            for (var i = 0; i < levelSize; i++) {
                var item = q.shift();
                rec.queue.shift();
                rec.metrics.queueDequeues++;
                var curr = item.node;

                rec.snapshot({
                    phase: 'dequeue',
                    node: curr,
                    currentLevel: curLevel,
                    levelHighlightIds: levelIds,
                    stackOp: { type: 'dequeue', target: 'queue', value: curr.data, nodeId: curr.id },
                    cLine: 6,
                    variables: { curr: curr.data, level: curLevel, queueSize: q.length },
                    explanation: 'Dequeue front node ' + curr.data + ' (Level ' + curLevel + ').'
                });

                if (!rec.levelGroups[curLevel]) rec.levelGroups[curLevel] = [];
                rec.levelGroups[curLevel].push(curr.data);
                rec.visitNode(curr, { level: curLevel });

                rec.snapshot({
                    phase: 'visit',
                    node: curr,
                    currentLevel: curLevel,
                    levelHighlightIds: levelIds,
                    cLine: 7,
                    variables: { curr: curr.data, level: curLevel },
                    explanation: 'Visit ' + curr.data + ' and append to Level ' + curLevel + ' output.'
                });

                if (curr.left) {
                    q.push({ node: curr.left, level: curLevel + 1 });
                    rec.queue.push({ id: curr.left.id, value: curr.left.data, level: curLevel + 1 });
                    rec.metrics.queueEnqueues++;
                    rec.snapshot({
                        phase: 'enqueue',
                        node: curr,
                        activeEdge: { fromId: curr.id, toId: curr.left.id, type: 'normal' },
                        currentLevel: curLevel,
                        levelHighlightIds: levelIds,
                        stackOp: { type: 'enqueue', target: 'queue', value: curr.left.data, nodeId: curr.left.id },
                        cLine: 8,
                        variables: { curr: curr.data, enqueuedLeft: curr.left.data, queueSize: q.length },
                        explanation: 'Enqueue left child ' + curr.left.data + ' (Level ' + (curLevel + 1) + ') at queue rear.'
                    });
                }

                if (curr.right) {
                    q.push({ node: curr.right, level: curLevel + 1 });
                    rec.queue.push({ id: curr.right.id, value: curr.right.data, level: curLevel + 1 });
                    rec.metrics.queueEnqueues++;
                    rec.snapshot({
                        phase: 'enqueue',
                        node: curr,
                        activeEdge: { fromId: curr.id, toId: curr.right.id, type: 'normal' },
                        currentLevel: curLevel,
                        levelHighlightIds: levelIds,
                        stackOp: { type: 'enqueue', target: 'queue', value: curr.right.data, nodeId: curr.right.id },
                        cLine: 9,
                        variables: { curr: curr.data, enqueuedRight: curr.right.data, queueSize: q.length },
                        explanation: 'Enqueue right child ' + curr.right.data + ' (Level ' + (curLevel + 1) + ') at queue rear.'
                    });
                }
            }
        }

        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 11,
            explanation: 'Level Order (BFS) complete! Output: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function traceReverseInorder(root) {
        var rec = new TraceRecorder('reverse_inorder', 'none');
        if (!root) {
            rec.pushFrame('reverseInorder', null, 'NULL', 'Base Case');
            rec.snapshot({ phase: 'complete', cLine: 3, explanation: 'Tree is empty (root == NULL).' });
            rec.popFrame();
            return rec.steps;
        }

        function dfs(node, parent) {
            rec.pushFrame('reverseInorder', node, node ? String(node.data) : 'NULL', 'Enter');
            if (!node) {
                rec.snapshot({
                    phase: 'null_child',
                    node: null,
                    currentNodeId: parent ? parent.id : null,
                    cLine: 2,
                    variables: { root: 'NULL' },
                    explanation: 'Reached NULL child of ' + (parent ? parent.data : 'root') + '. Returning.'
                });
                rec.popFrame();
                return;
            }

            rec.updateTopFrame('Descending Right', 'Waiting');
            rec.snapshot({
                phase: 'go_right',
                node: node,
                activeEdge: node.right ? { fromId: node.id, toId: node.right.id, type: 'normal' } : null,
                cLine: 5,
                variables: { root: node.data, 'root->right': node.right ? node.right.data : 'NULL' },
                explanation: 'Reverse Inorder explores RIGHT subtree of ' + node.data + ' first to collect largest keys.'
            });
            dfs(node.right, node);

            rec.updateTopFrame('Visiting Root', 'Active');
            rec.visitNode(node);
            rec.snapshot({
                phase: 'visit',
                node: node,
                activeEdge: node.right ? { fromId: node.right.id, toId: node.id, type: 'backtrack' } : null,
                cLine: 6,
                variables: { root: node.data, printed: node.data },
                explanation: 'Visit ' + node.data + ' and append to descending output.'
            });

            rec.updateTopFrame('Descending Left', 'Waiting');
            rec.snapshot({
                phase: 'go_left',
                node: node,
                activeEdge: node.left ? { fromId: node.id, toId: node.left.id, type: 'normal' } : null,
                cLine: 7,
                variables: { root: node.data, 'root->left': node.left ? node.left.data : 'NULL' },
                explanation: 'Recurse into LEFT subtree of ' + node.data + '.'
            });
            dfs(node.left, node);

            rec.popFrame();
        }

        dfs(root, null);
        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 8,
            explanation: 'Reverse Inorder complete! Output is strictly descending: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function traceReverseLevelOrder(root) {
        var rec = new TraceRecorder('reverse_level_order', 'queue-stack');
        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 2, explanation: 'Tree is empty.' });
            return rec.steps;
        }

        var q = [{ node: root, level: 0 }];
        var s = [];
        rec.queue.push({ id: root.id, value: root.data, level: 0 });
        rec.metrics.queueEnqueues++;
        rec.snapshot({
            phase: 'enqueue',
            node: root,
            stackOp: { type: 'enqueue', target: 'queue', value: root.data, nodeId: root.id },
            cLine: 5,
            variables: { queueSize: 1, stackSize: 0 },
            explanation: 'Enqueue root ' + root.data + ' to start BFS collection.'
        });

        while (q.length > 0) {
            var item = q.shift();
            rec.queue.shift();
            rec.metrics.queueDequeues++;
            var curr = item.node;
            var lvl = item.level;

            s.push({ node: curr, level: lvl });
            rec.stack.push({ id: curr.id, value: curr.data, label: String(curr.data) });
            rec.metrics.stackPushes++;
            rec.snapshot({
                phase: 'push',
                node: curr,
                currentLevel: lvl,
                stackOp: { type: 'push', target: 'stack', value: curr.data, nodeId: curr.id },
                cLine: 8,
                variables: { curr: curr.data, level: lvl },
                explanation: 'Dequeue ' + curr.data + ' and push onto Stack (enqueue right before left so pop yields L->R).'
            });

            if (curr.right) {
                q.push({ node: curr.right, level: lvl + 1 });
                rec.queue.push({ id: curr.right.id, value: curr.right.data, level: lvl + 1 });
                rec.metrics.queueEnqueues++;
                rec.snapshot({
                    phase: 'enqueue',
                    node: curr,
                    activeEdge: { fromId: curr.id, toId: curr.right.id, type: 'normal' },
                    stackOp: { type: 'enqueue', target: 'queue', value: curr.right.data, nodeId: curr.right.id },
                    cLine: 9,
                    variables: { enqueuedRight: curr.right.data },
                    explanation: 'Enqueue RIGHT child ' + curr.right.data + ' before left child.'
                });
            }
            if (curr.left) {
                q.push({ node: curr.left, level: lvl + 1 });
                rec.queue.push({ id: curr.left.id, value: curr.left.data, level: lvl + 1 });
                rec.metrics.queueEnqueues++;
                rec.snapshot({
                    phase: 'enqueue',
                    node: curr,
                    activeEdge: { fromId: curr.id, toId: curr.left.id, type: 'normal' },
                    stackOp: { type: 'enqueue', target: 'queue', value: curr.left.data, nodeId: curr.left.id },
                    cLine: 10,
                    variables: { enqueuedLeft: curr.left.data },
                    explanation: 'Enqueue LEFT child ' + curr.left.data + '.'
                });
            }
        }

        while (s.length > 0) {
            var popped = s.pop();
            rec.stack.pop();
            rec.metrics.stackPops++;
            if (!rec.levelGroups[popped.level]) rec.levelGroups[popped.level] = [];
            rec.levelGroups[popped.level].push(popped.node.data);
            rec.visitNode(popped.node, { level: popped.level });
            rec.snapshot({
                phase: 'visit',
                node: popped.node,
                currentLevel: popped.level,
                stackOp: { type: 'pop', target: 'stack', value: popped.node.data, nodeId: popped.node.id },
                cLine: 12,
                variables: { popped: popped.node.data, level: popped.level },
                explanation: 'Pop ' + popped.node.data + ' (Level ' + popped.level + ') from Stack -> bottom-up left-to-right output.'
            });
        }

        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 13,
            explanation: 'Reverse Level Order complete! Output: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function traceZigzag(root) {
        var rec = new TraceRecorder('zigzag', 'queue');
        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 2, explanation: 'Tree is empty.' });
            return rec.steps;
        }

        var q = [{ node: root, level: 0 }];
        rec.queue.push({ id: root.id, value: root.data, level: 0 });
        rec.metrics.queueEnqueues++;
        var leftToRight = true;

        rec.snapshot({
            phase: 'enqueue',
            node: root,
            currentLevel: 0,
            stackOp: { type: 'enqueue', target: 'queue', value: root.data, nodeId: root.id },
            cLine: 4,
            variables: { leftToRight: 'true (L -> R)', level: 0 },
            explanation: 'Enqueue root ' + root.data + ' with direction Left -> Right.'
        });

        while (q.length > 0) {
            var size = q.length;
            var curLevel = q[0].level;
            var levelNodes = [];
            var levelIds = q.map(function (it) { return it.node.id; });

            for (var i = 0; i < size; i++) {
                var item = q.shift();
                rec.queue.shift();
                rec.metrics.queueDequeues++;
                var curr = item.node;
                levelNodes.push(curr);

                rec.snapshot({
                    phase: 'dequeue',
                    node: curr,
                    currentLevel: curLevel,
                    levelHighlightIds: levelIds,
                    stackOp: { type: 'dequeue', target: 'queue', value: curr.data, nodeId: curr.id },
                    cLine: 8,
                    variables: { curr: curr.data, level: curLevel, direction: leftToRight ? 'L -> R' : 'R -> L' },
                    explanation: 'Dequeue ' + curr.data + ' at Level ' + curLevel + ' (' + (leftToRight ? 'L -> R' : 'R -> L') + ').'
                });

                if (curr.left) {
                    q.push({ node: curr.left, level: curLevel + 1 });
                    rec.queue.push({ id: curr.left.id, value: curr.left.data, level: curLevel + 1 });
                    rec.metrics.queueEnqueues++;
                    rec.snapshot({
                        phase: 'enqueue',
                        node: curr,
                        activeEdge: { fromId: curr.id, toId: curr.left.id, type: 'normal' },
                        currentLevel: curLevel,
                        levelHighlightIds: levelIds,
                        stackOp: { type: 'enqueue', target: 'queue', value: curr.left.data, nodeId: curr.left.id },
                        cLine: 11,
                        variables: { enqueuedLeft: curr.left.data },
                        explanation: 'Enqueue left child ' + curr.left.data + ' for next level.'
                    });
                }
                if (curr.right) {
                    q.push({ node: curr.right, level: curLevel + 1 });
                    rec.queue.push({ id: curr.right.id, value: curr.right.data, level: curLevel + 1 });
                    rec.metrics.queueEnqueues++;
                    rec.snapshot({
                        phase: 'enqueue',
                        node: curr,
                        activeEdge: { fromId: curr.id, toId: curr.right.id, type: 'normal' },
                        currentLevel: curLevel,
                        levelHighlightIds: levelIds,
                        stackOp: { type: 'enqueue', target: 'queue', value: curr.right.data, nodeId: curr.right.id },
                        cLine: 12,
                        variables: { enqueuedRight: curr.right.data },
                        explanation: 'Enqueue right child ' + curr.right.data + ' for next level.'
                    });
                }
            }

            var ordered = leftToRight ? levelNodes : levelNodes.slice().reverse();
            rec.levelGroups[curLevel] = ordered.map(function (n) { return n.data; });
            for (var k = 0; k < ordered.length; k++) {
                rec.visitNode(ordered[k], { level: curLevel });
                rec.snapshot({
                    phase: 'visit',
                    node: ordered[k],
                    currentLevel: curLevel,
                    levelHighlightIds: levelIds,
                    cLine: 14,
                    variables: { visited: ordered[k].data, level: curLevel, direction: leftToRight ? 'L -> R' : 'R -> L' },
                    explanation: 'Emit Level ' + curLevel + ' node ' + ordered[k].data + ' in ' + (leftToRight ? 'Left-to-Right' : 'Right-to-Left') + ' order.'
                });
            }
            leftToRight = !leftToRight;
        }

        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 17,
            explanation: 'Zigzag Traversal complete! Output: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function traceMorris(root, mode) {
        var isPreorder = mode === 'preorder';
        var algoId = isPreorder ? 'morris_preorder' : 'morris_inorder';
        var rec = new TraceRecorder(algoId, 'morris');

        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 3, explanation: 'Tree is empty.', restorationVerified: true });
            return rec.steps;
        }

        // Work on a deep clone so temporary pointer mutations genuinely execute
        // without any possibility of corrupting the user's live BST!
        var clonedRoot = NS.BSTree.cloneSubtree(root);
        var originalJson = JSON.stringify(root);

        var curr = clonedRoot;
        rec.snapshot({
            phase: 'init',
            node: curr,
            cLine: 2,
            variables: { curr: curr.data, pred: 'NULL' },
            explanation: 'Initialize curr = root (' + curr.data + '). O(1) extra space — no stack or recursion!'
        });

        while (curr !== null) {
            if (curr.left === null) {
                rec.visitNode(curr);
                rec.snapshot({
                    phase: 'visit',
                    node: curr,
                    cLine: 5,
                    variables: { curr: curr.data, 'curr->left': 'NULL' },
                    explanation: curr.data + ' has no left child -> visit ' + curr.data + ' directly and move to curr->right.'
                });
                var prevRight = curr;
                curr = curr.right;
                var usedThread = rec.activeThreads.some(function (t) { return t.fromId === prevRight.id && curr && t.toId === curr.id; });
                rec.snapshot({
                    phase: usedThread ? 'thread_follow' : 'go_right',
                    node: curr,
                    currentNodeId: curr ? curr.id : prevRight.id,
                    activeEdge: curr ? { fromId: prevRight.id, toId: curr.id, type: usedThread ? 'thread' : 'normal' } : null,
                    cLine: 6,
                    variables: { curr: curr ? curr.data : 'NULL' },
                    explanation: curr
                        ? (usedThread ? 'Follow temporary Morris thread from ' + prevRight.data + ' back up to ' + curr.data + '!' : 'Advance curr = curr->right (' + curr.data + ').')
                        : 'curr->right is NULL; traversal reaches end.'
                });
            } else {
                var pred = curr.left;
                rec.snapshot({
                    phase: 'find_pred',
                    node: curr,
                    activeEdge: { fromId: curr.id, toId: pred.id, type: 'normal' },
                    cLine: 8,
                    variables: { curr: curr.data, pred: pred.data },
                    pointerState: {
                        currentAddr: curr.addr + ' (' + curr.data + ')',
                        leftAddr: curr.left.addr + ' (' + curr.left.data + ')',
                        rightAddr: curr.right ? curr.right.addr + ' (' + curr.right.data + ')' : 'NULL',
                        tempAddr: pred.addr + ' (pred=' + pred.data + ')',
                        note: 'Searching for inorder predecessor of ' + curr.data + ' starting at ' + pred.data
                    },
                    explanation: 'Find inorder predecessor of ' + curr.data + ': start at curr->left (' + pred.data + ') and walk right.'
                });

                while (pred.right !== null && pred.right !== curr) {
                    var oldPred = pred;
                    pred = pred.right;
                    rec.snapshot({
                        phase: 'find_pred',
                        node: pred,
                        activeEdge: { fromId: oldPred.id, toId: pred.id, type: 'normal' },
                        cLine: 10,
                        variables: { curr: curr.data, pred: pred.data },
                        pointerState: {
                            currentAddr: curr.addr + ' (' + curr.data + ')',
                            leftAddr: curr.left.addr + ' (' + curr.left.data + ')',
                            rightAddr: curr.right ? curr.right.addr + ' (' + curr.right.data + ')' : 'NULL',
                            tempAddr: pred.addr + ' (pred=' + pred.data + ')',
                            note: 'Walking right to rightmost node of left subtree: pred = ' + pred.data
                        },
                        explanation: 'Advance predecessor pointer right -> pred = ' + pred.data + '.'
                    });
                }

                if (pred.right === null) {
                    if (isPreorder) {
                        rec.visitNode(curr);
                        rec.snapshot({
                            phase: 'visit',
                            node: curr,
                            cLine: 12,
                            variables: { curr: curr.data, pred: pred.data },
                            explanation: 'Morris Preorder: visit ' + curr.data + ' BEFORE descending left!'
                        });
                    }

                    // Create temporary thread pred.right = curr
                    pred.right = curr;
                    rec.activeThreads.push({ fromId: pred.id, toId: curr.id });
                    rec.metrics.threadsCreated++;
                    rec.snapshot({
                        phase: 'thread_create',
                        node: pred,
                        activeEdge: { fromId: pred.id, toId: curr.id, type: 'thread' },
                        cLine: isPreorder ? 13 : 12,
                        variables: { curr: curr.data, pred: pred.data, 'pred->right': curr.data + ' (THREAD)' },
                        pointerState: {
                            currentAddr: curr.addr + ' (' + curr.data + ')',
                            leftAddr: curr.left.addr + ' (' + curr.left.data + ')',
                            rightAddr: curr.right ? curr.right.addr + ' (' + curr.right.data + ')' : 'NULL',
                            tempAddr: pred.addr + '->right = ' + curr.addr,
                            note: 'Temporary thread created: ' + pred.data + '.right -> ' + curr.data
                        },
                        explanation: 'Create temporary thread: pred(' + pred.data + ')->right = ' + curr.data + ' so we can return without a stack.'
                    });

                    var prevCurr = curr;
                    curr = curr.left;
                    rec.snapshot({
                        phase: 'go_left',
                        node: curr,
                        activeEdge: { fromId: prevCurr.id, toId: curr.id, type: 'normal' },
                        cLine: isPreorder ? 14 : 13,
                        variables: { curr: curr.data },
                        explanation: 'Descend left: curr = ' + curr.data + '.'
                    });
                } else {
                    // Thread already points back to curr -> restore pred.right = NULL
                    pred.right = null;
                    rec.activeThreads = rec.activeThreads.filter(function (t) {
                        return !(t.fromId === pred.id && t.toId === curr.id);
                    });
                    rec.metrics.threadsRemoved++;
                    rec.snapshot({
                        phase: 'thread_remove',
                        node: pred,
                        cLine: isPreorder ? 16 : 15,
                        variables: { curr: curr.data, pred: pred.data, 'pred->right': 'NULL (RESTORED)' },
                        pointerState: {
                            currentAddr: curr.addr + ' (' + curr.data + ')',
                            leftAddr: curr.left.addr + ' (' + curr.left.data + ')',
                            rightAddr: curr.right ? curr.right.addr + ' (' + curr.right.data + ')' : 'NULL',
                            tempAddr: pred.addr + '->right = NULL',
                            note: 'Removed temporary thread and restored ' + pred.data + '.right = NULL'
                        },
                        explanation: 'Found existing thread ' + pred.data + ' -> ' + curr.data + '. Remove thread (pred->right = NULL) to restore original BST!'
                    });

                    if (!isPreorder) {
                        rec.visitNode(curr);
                        rec.snapshot({
                            phase: 'visit',
                            node: curr,
                            cLine: 16,
                            variables: { curr: curr.data, printed: curr.data },
                            explanation: 'Morris Inorder: left subtree of ' + curr.data + ' complete -> visit ' + curr.data + '.'
                        });
                    }

                    var oldC = curr;
                    curr = curr.right;
                    var followedThread = rec.activeThreads.some(function (t) { return t.fromId === oldC.id && curr && t.toId === curr.id; });
                    rec.snapshot({
                        phase: followedThread ? 'thread_follow' : 'go_right',
                        node: curr,
                        currentNodeId: curr ? curr.id : oldC.id,
                        activeEdge: curr ? { fromId: oldC.id, toId: curr.id, type: followedThread ? 'thread' : 'normal' } : null,
                        cLine: 17,
                        variables: { curr: curr ? curr.data : 'NULL' },
                        explanation: curr ? 'Move curr = curr->right (' + curr.data + ').' : 'curr->right is NULL; traversal finishes.'
                    });
                }
            }
        }

        var restoredOk = JSON.stringify(clonedRoot) === originalJson && rec.activeThreads.length === 0;
        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 21,
            restorationVerified: restoredOk,
            explanation: (isPreorder ? 'Morris Preorder' : 'Morris Inorder') +
                ' complete in O(1) space! All ' + rec.metrics.threadsCreated +
                ' temporary threads removed and original BST structure verified ' + (restoredOk ? '100% restored.' : 'mismatch!')
        });
        return rec.steps;
    }

    function traceBoundary(root) {
        var rec = new TraceRecorder('boundary', 'none');
        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 20, explanation: 'Tree is empty.' });
            return rec.steps;
        }

        function isLeaf(n) { return n && !n.left && !n.right; }
        var visitedIdSet = new Set();

        rec.pushFrame('boundaryTraversal', root, String(root.data), 'Root Check');
        if (!isLeaf(root)) {
            visitedIdSet.add(root.id);
            rec.visitNode(root);
            rec.snapshot({
                phase: 'visit',
                node: root,
                cLine: 21,
                variables: { stage: 'Root', visited: root.data },
                explanation: 'Root ' + root.data + ' is not a leaf -> visit root first.'
            });
        } else {
            rec.snapshot({
                phase: 'enter',
                node: root,
                cLine: 21,
                variables: { stage: 'Root (isLeaf)' },
                explanation: 'Root ' + root.data + ' is a leaf; it will be visited during the Leaves pass (avoids duplicates).'
            });
        }

        // Left Boundary (excluding leaves)
        var lb = root.left;
        while (lb && !isLeaf(lb)) {
            if (!visitedIdSet.has(lb.id)) {
                visitedIdSet.add(lb.id);
                rec.visitNode(lb);
            }
            rec.snapshot({
                phase: 'visit',
                node: lb,
                cLine: 4,
                variables: { stage: 'Left Boundary', node: lb.data },
                explanation: 'Left Boundary (top-down, non-leaf): visit ' + lb.data + '.'
            });
            lb = lb.left ? lb.left : lb.right;
        }

        // Leaf Nodes (left to right)
        function collectLeaves(node, parent) {
            if (!node) return;
            rec.pushFrame('printLeaves', node, String(node.data), 'Leaves Pass');
            collectLeaves(node.left, node);
            if (isLeaf(node) && !visitedIdSet.has(node.id)) {
                visitedIdSet.add(node.id);
                rec.visitNode(node);
                rec.snapshot({
                    phase: 'visit',
                    node: node,
                    cLine: 11,
                    variables: { stage: 'Leaf Nodes', leaf: node.data },
                    explanation: 'Leaf node ' + node.data + ' visited (left-to-right).'
                });
            }
            collectLeaves(node.right, node);
            rec.popFrame();
        }
        collectLeaves(root, null);

        // Right Boundary (bottom-up, excluding leaves)
        function collectRightRev(node) {
            if (!node || isLeaf(node)) return;
            rec.pushFrame('rightBoundaryRev', node, String(node.data), 'Right Boundary');
            collectRightRev(node.right ? node.right : node.left);
            if (!visitedIdSet.has(node.id)) {
                visitedIdSet.add(node.id);
                rec.visitNode(node);
                rec.snapshot({
                    phase: 'visit',
                    node: node,
                    cLine: 17,
                    variables: { stage: 'Reversed Right Boundary', node: node.data },
                    explanation: 'Right Boundary (bottom-up, non-leaf): visit ' + node.data + '.'
                });
            }
            rec.popFrame();
        }
        collectRightRev(root.right);
        rec.popFrame();

        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 25,
            explanation: 'Boundary Traversal complete with zero duplicate visits! Output: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '].'
        });
        return rec.steps;
    }

    function traceVerticalOrder(root) {
        var rec = new TraceRecorder('vertical_order', 'queue');
        if (!root) {
            rec.snapshot({ phase: 'complete', cLine: 2, explanation: 'Tree is empty.' });
            return rec.steps;
        }

        // Tie-breaking rule:
        // 1. Horizontal distance (hd) ascending (leftmost column to rightmost column)
        // 2. Depth ascending (top-to-bottom via BFS)
        // 3. Left-to-right BFS arrival order (which in a BST at same hd & depth is also ascending by key)
        var q = [{ node: root, hd: 0, depth: 0 }];
        rec.queue.push({ id: root.id, value: root.data, level: 0 });
        rec.metrics.queueEnqueues++;
        var buckets = {};
        var minHD = 0, maxHD = 0;

        rec.snapshot({
            phase: 'enqueue',
            node: root,
            stackOp: { type: 'enqueue', target: 'queue', value: root.data, nodeId: root.id },
            cLine: 6,
            variables: { node: root.data, hd: 0, depth: 0 },
            explanation: 'Enqueue root ' + root.data + ' with horizontal distance HD = 0, depth = 0.'
        });

        while (q.length > 0) {
            var item = q.shift();
            rec.queue.shift();
            rec.metrics.queueDequeues++;
            var n = item.node;
            if (item.hd < minHD) minHD = item.hd;
            if (item.hd > maxHD) maxHD = item.hd;
            if (!buckets[item.hd]) buckets[item.hd] = [];
            buckets[item.hd].push({ node: n, hd: item.hd, depth: item.depth });

            if (!rec.verticalGroups[item.hd]) rec.verticalGroups[item.hd] = [];
            rec.verticalGroups[item.hd].push({ id: n.id, value: n.data, depth: item.depth });

            rec.snapshot({
                phase: 'dequeue',
                node: n,
                currentLevel: item.depth,
                stackOp: { type: 'dequeue', target: 'queue', value: n.data, nodeId: n.id },
                cLine: 11,
                variables: { node: n.data, hd: item.hd, depth: item.depth },
                explanation: 'Assign ' + n.data + ' to column HD = ' + item.hd + ' (depth ' + item.depth + ').'
            });

            if (n.left) {
                q.push({ node: n.left, hd: item.hd - 1, depth: item.depth + 1 });
                rec.queue.push({ id: n.left.id, value: n.left.data, level: item.depth + 1 });
                rec.metrics.queueEnqueues++;
                rec.snapshot({
                    phase: 'enqueue',
                    node: n,
                    activeEdge: { fromId: n.id, toId: n.left.id, type: 'normal' },
                    stackOp: { type: 'enqueue', target: 'queue', value: n.left.data, nodeId: n.left.id },
                    cLine: 12,
                    variables: { child: n.left.data, hd: item.hd - 1, depth: item.depth + 1 },
                    explanation: 'Enqueue left child ' + n.left.data + ' with HD = ' + (item.hd - 1) + '.'
                });
            }
            if (n.right) {
                q.push({ node: n.right, hd: item.hd + 1, depth: item.depth + 1 });
                rec.queue.push({ id: n.right.id, value: n.right.data, level: item.depth + 1 });
                rec.metrics.queueEnqueues++;
                rec.snapshot({
                    phase: 'enqueue',
                    node: n,
                    activeEdge: { fromId: n.id, toId: n.right.id, type: 'normal' },
                    stackOp: { type: 'enqueue', target: 'queue', value: n.right.data, nodeId: n.right.id },
                    cLine: 13,
                    variables: { child: n.right.data, hd: item.hd + 1, depth: item.depth + 1 },
                    explanation: 'Enqueue right child ' + n.right.data + ' with HD = ' + (item.hd + 1) + '.'
                });
            }
        }

        for (var hd = minHD; hd <= maxHD; hd++) {
            var col = buckets[hd] || [];
            // Explicit deterministic tie-breaker: depth ascending, then data ascending
            col.sort(function (a, b) {
                if (a.depth !== b.depth) return a.depth - b.depth;
                return a.node.data - b.node.data;
            });
            for (var i = 0; i < col.length; i++) {
                var entry = col[i];
                rec.visitNode(entry.node, { hd: entry.hd, depth: entry.depth });
                rec.snapshot({
                    phase: 'visit',
                    node: entry.node,
                    cLine: 16,
                    variables: { columnHD: entry.hd, depth: entry.depth, value: entry.node.data },
                    explanation: 'Emit column HD = ' + entry.hd + ', depth ' + entry.depth + ': ' + entry.node.data + '.'
                });
            }
        }

        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 17,
            explanation: 'Vertical Order complete! Columns HD ' + minHD + ' to ' + maxHD + ' sorted by (HD ASC, Depth ASC, Key ASC).'
        });
        return rec.steps;
    }

    function traceRangeInorder(root, options) {
        options = options || {};
        var low = Number.isInteger(options.rangeMin) ? options.rangeMin : 30;
        var high = Number.isInteger(options.rangeMax) ? options.rangeMax : 65;
        if (low > high) {
            var tmp = low; low = high; high = tmp;
        }

        var rec = new TraceRecorder('range_inorder', 'none');
        if (!root) {
            rec.pushFrame('rangeInorder', null, 'NULL, ' + low + ', ' + high, 'Base Case');
            rec.snapshot({ phase: 'complete', cLine: 3, explanation: 'Tree is empty.' });
            rec.popFrame();
            return rec.steps;
        }

        var nodesExamined = 0;

        function dfs(node, parent) {
            rec.pushFrame('rangeInorder', node, (node ? node.data : 'NULL') + ', [' + low + ',' + high + ']', 'Enter');
            if (!node) {
                rec.snapshot({
                    phase: 'null_child',
                    node: null,
                    currentNodeId: parent ? parent.id : null,
                    cLine: 2,
                    variables: { root: 'NULL', low: low, high: high },
                    explanation: 'Reached NULL child. Returning.'
                });
                rec.popFrame();
                return;
            }

            nodesExamined++;
            rec.snapshot({
                phase: 'enter',
                node: node,
                cLine: 1,
                variables: { 'root->data': node.data, low: low, high: high, examined: nodesExamined },
                explanation: 'Check node ' + node.data + ' against range [' + low + ', ' + high + '].'
            });

            if (node.data > low) {
                rec.updateTopFrame('Descending Left', 'Waiting');
                rec.snapshot({
                    phase: 'go_left',
                    node: node,
                    activeEdge: node.left ? { fromId: node.id, toId: node.left.id, type: 'normal' } : null,
                    cLine: 6,
                    variables: { 'root->data': node.data, low: low },
                    explanation: node.data + ' > ' + low + ' -> left subtree may contain keys >= ' + low + '. Descend left.'
                });
                dfs(node.left, node);
            } else if (node.left) {
                var skippedLeft = collectSubtreeIds(node.left, []);
                skippedLeft.forEach(function (id) { rec.skippedSet.add(id); });
                rec.metrics.nodesSkipped = rec.skippedSet.size;
                rec.snapshot({
                    phase: 'skip_subtree',
                    node: node,
                    cLine: 5,
                    variables: { 'root->data': node.data, low: low, prunedLeftNodes: skippedLeft.length },
                    explanation: 'PRUNED left subtree of ' + node.data + ' (' + skippedLeft.length + ' node(s)): all left keys < ' + node.data + ' <= ' + low + '!'
                });
            }

            if (node.data >= low && node.data <= high) {
                rec.updateTopFrame('In Range - Visit', 'Active');
                rec.visitNode(node);
                rec.snapshot({
                    phase: 'visit',
                    node: node,
                    cLine: 9,
                    variables: { 'root->data': node.data, range: '[' + low + ', ' + high + ']' },
                    explanation: node.data + ' is inside [' + low + ', ' + high + '] -> MATCH! Visit and append to output.'
                });
            }

            if (node.data < high) {
                rec.updateTopFrame('Descending Right', 'Waiting');
                rec.snapshot({
                    phase: 'go_right',
                    node: node,
                    activeEdge: node.right ? { fromId: node.id, toId: node.right.id, type: 'normal' } : null,
                    cLine: 12,
                    variables: { 'root->data': node.data, high: high },
                    explanation: node.data + ' < ' + high + ' -> right subtree may contain keys <= ' + high + '. Descend right.'
                });
                dfs(node.right, node);
            } else if (node.right) {
                var skippedRight = collectSubtreeIds(node.right, []);
                skippedRight.forEach(function (id) { rec.skippedSet.add(id); });
                rec.metrics.nodesSkipped = rec.skippedSet.size;
                rec.snapshot({
                    phase: 'skip_subtree',
                    node: node,
                    cLine: 11,
                    variables: { 'root->data': node.data, high: high, prunedRightNodes: skippedRight.length },
                    explanation: 'PRUNED right subtree of ' + node.data + ' (' + skippedRight.length + ' node(s)): all right keys > ' + node.data + ' >= ' + high + '!'
                });
            }

            rec.popFrame();
        }

        dfs(root, null);
        rec.snapshot({
            phase: 'complete',
            currentNodeId: null,
            cLine: 14,
            variables: { examined: nodesExamined, matched: rec.output.length, pruned: rec.metrics.nodesSkipped },
            explanation: 'BST-Pruned Range [' + low + ', ' + high + '] complete! Matches: [' + rec.output.map(function (o) { return o.value; }).join(', ') + '] (' + rec.metrics.nodesSkipped + ' nodes pruned).'
        });
        return rec.steps;
    }

    /**
     * Public dispatcher to generate an authentic step-by-step trace for any supported algorithm.
     */
    function generateTrace(root, algorithmId, options) {
        options = options || {};
        switch (algorithmId) {
            case 'inorder_recursive':   return traceInorderRecursive(root);
            case 'inorder_iterative':   return traceInorderIterativeClean(root);
            case 'preorder_recursive':  return tracePreorderRecursive(root);
            case 'preorder_iterative':  return tracePreorderIterative(root);
            case 'postorder_recursive': return tracePostorderRecursive(root, false);
            case 'postorder_one_stack': return tracePostorderOneStack(root);
            case 'postorder_two_stack': return tracePostorderTwoStack(root);
            case 'level_order':         return traceLevelOrder(root);
            case 'reverse_inorder':     return traceReverseInorder(root);
            case 'reverse_level_order': return traceReverseLevelOrder(root);
            case 'zigzag':              return traceZigzag(root);
            case 'morris_inorder':      return traceMorris(root, 'inorder');
            case 'morris_preorder':     return traceMorris(root, 'preorder');
            case 'boundary':            return traceBoundary(root);
            case 'vertical_order':      return traceVerticalOrder(root);
            case 'range_inorder':       return traceRangeInorder(root, options);
            case 'tree_destruction':    return tracePostorderRecursive(root, true);
            default:
                throw new Error('Unknown traversal algorithm: ' + algorithmId);
        }
    }

    /**
     * Computes pure synchronous output array for quick verification/comparison.
     */
    function runAlgorithmValues(root, algorithmId, options) {
        var steps = generateTrace(root, algorithmId, options);
        if (steps.length === 0) return [];
        return steps[steps.length - 1].output.map(function (o) { return o.value; });
    }

    NS.TraversalEngine = {
        CATALOG: TRAVERSAL_CATALOG,
        generateTrace: generateTrace,
        runAlgorithmValues: runAlgorithmValues
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = NS.TraversalEngine;
    }
})(typeof window !== 'undefined' ? window : globalThis);
