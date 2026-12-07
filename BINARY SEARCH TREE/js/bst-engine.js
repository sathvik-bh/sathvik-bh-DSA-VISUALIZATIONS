/**
 * bst-engine.js
 * Core Binary Search Tree data structure, mutations, generators,
 * validation, serialization, layout coordinate calculation, and undo/redo history.
 *
 * Compatible with classic <script defer> (file://) and Node.js CommonJS tests.
 */
(function (global) {
    'use strict';

    var NS = global.BSTVisualizer = global.BSTVisualizer || {};

    /**
     * Predefined BST examples for quick loading and demonstrations.
     */
    var PREDEFINED_EXAMPLES = [
        {
            id: 'default',
            name: 'Default Classic BST (7 nodes)',
            description: 'Balanced 3-level BST: 50, 30, 70, 20, 40, 60, 80',
            values: [50, 30, 70, 20, 40, 60, 80]
        },
        {
            id: 'balanced15',
            name: 'Perfectly Balanced (15 nodes)',
            description: '4-level complete BST ideal for level & vertical order',
            values: [50, 25, 75, 12, 37, 62, 87, 6, 18, 31, 43, 56, 68, 81, 93]
        },
        {
            id: 'asymmetric',
            name: 'Asymmetric Demo BST (10 nodes)',
            description: 'Shows boundary, Morris threading, and pruning clearly',
            values: [45, 22, 68, 10, 35, 55, 82, 28, 40, 74]
        },
        {
            id: 'negative_zero',
            name: 'Negative, Zero & Positive',
            description: 'Demonstrates full integer key support (-30 to 40)',
            values: [0, -20, 25, -30, -10, 15, 40, -5, 30]
        },
        {
            id: 'left_skewed',
            name: 'Left-Skewed BST (7 nodes)',
            description: 'Worst-case O(n) height skewed left: 70 down to 10',
            values: [70, 60, 50, 40, 30, 20, 10]
        },
        {
            id: 'right_skewed',
            name: 'Right-Skewed BST (7 nodes)',
            description: 'Worst-case O(n) height skewed right: 10 up to 70',
            values: [10, 20, 30, 40, 50, 60, 70]
        },
        {
            id: 'balanced_compare',
            name: 'Balanced Comparison Set (7 nodes)',
            description: 'Balanced counterpart to skewed 10..70: 40, 20, 60, 10, 30, 50, 70',
            values: [40, 20, 60, 10, 30, 50, 70]
        }
    ];

    /**
     * Creates a new BST Node with a unique ID and simulated memory address.
     */
    function BSTNode(data, id, addr) {
        this.id = id;
        this.data = data;
        this.left = null;
        this.right = null;
        this.addr = addr;
    }

    /**
     * Main BST Engine managing tree state, mutations, generators, and history.
     */
    function BSTree() {
        this.root = null;
        this._nextId = 1;
        this._baseAddr = 0x1040;
        this.insertionOrder = [];
        this._history = [];
        this._historyIndex = -1;
    }

    BSTree.prototype._allocateNode = function (data) {
        var idx = this._nextId++;
        var id = 'n' + idx;
        var addrNum = this._baseAddr + (idx - 1) * 0x20;
        var addr = '0x' + addrNum.toString(16).toUpperCase();
        return new BSTNode(data, id, addr);
    };

    /**
     * Parses a value as a safe integer. Returns { ok, value, error }.
     */
    BSTree.parseInteger = function (raw) {
        if (typeof raw === 'number') {
            if (!Number.isFinite(raw) || !Number.isInteger(raw)) {
                return { ok: false, error: 'Value "' + raw + '" is not a valid integer.' };
            }
            if (raw < -999999 || raw > 999999) {
                return { ok: false, error: 'Integer must be between -999999 and 999999.' };
            }
            return { ok: true, value: raw };
        }
        if (typeof raw === 'string') {
            var trimmed = raw.trim();
            if (trimmed === '') {
                return { ok: false, error: 'Empty value provided.' };
            }
            if (!/^-?\d+$/.test(trimmed)) {
                return { ok: false, error: '"' + trimmed + '" is not a valid integer.' };
            }
            var parsed = Number(trimmed);
            if (!Number.isSafeInteger(parsed) || parsed < -999999 || parsed > 999999) {
                return { ok: false, error: 'Integer "' + trimmed + '" is out of supported range (-999999 to 999999).' };
            }
            return { ok: true, value: parsed };
        }
        return { ok: false, error: 'Unsupported value type.' };
    };

    /**
     * Inserts a single integer value while maintaining the BST property.
     * Rejects duplicates with a clear explanation.
     */
    BSTree.prototype.insert = function (rawValue, recordHistory) {
        if (recordHistory === undefined) recordHistory = true;
        var parsed = BSTree.parseInteger(rawValue);
        if (!parsed.ok) {
            return { ok: false, error: parsed.error };
        }
        var val = parsed.value;
        var path = [];

        if (!this.root) {
            var newRoot = this._allocateNode(val);
            this.root = newRoot;
            this.insertionOrder.push(val);
            if (recordHistory) this._pushHistory('Insert ' + val + ' (root)');
            return { ok: true, node: newRoot, path: [newRoot.id], message: 'Inserted ' + val + ' as root node.' };
        }

        var curr = this.root;
        var parent = null;
        while (curr !== null) {
            path.push(curr.id);
            if (val === curr.data) {
                return {
                    ok: false,
                    duplicate: true,
                    existingNode: curr,
                    path: path,
                    error: 'Duplicate value ' + val + ' rejected: Standard BST keys must be strictly unique (left < node < right).'
                };
            }
            parent = curr;
            curr = val < curr.data ? curr.left : curr.right;
        }

        var node = this._allocateNode(val);
        if (val < parent.data) {
            parent.left = node;
        } else {
            parent.right = node;
        }
        path.push(node.id);
        this.insertionOrder.push(val);
        if (recordHistory) this._pushHistory('Insert ' + val);
        return {
            ok: true,
            node: node,
            parent: parent,
            path: path,
            message: 'Inserted ' + val + ' as ' + (val < parent.data ? 'left' : 'right') + ' child of ' + parent.data + '.'
        };
    };

    /**
     * Inserts multiple values (array or comma/whitespace-separated string).
     */
    BSTree.prototype.insertMany = function (input, recordHistory) {
        if (recordHistory === undefined) recordHistory = true;
        var items = Array.isArray(input)
            ? input
            : String(input || '').split(/[\s,;]+/).filter(function (s) { return s.length > 0; });

        if (items.length === 0) {
            return { ok: false, inserted: [], rejected: [], error: 'No values provided to insert.' };
        }

        var inserted = [];
        var rejected = [];
        for (var i = 0; i < items.length; i++) {
            var res = this.insert(items[i], false);
            if (res.ok) {
                inserted.push(res.node.data);
            } else {
                rejected.push({ input: items[i], reason: res.error });
            }
        }

        if (inserted.length > 0 && recordHistory) {
            this._pushHistory('Batch insert (' + inserted.length + ' nodes)');
        }

        return {
            ok: inserted.length > 0,
            inserted: inserted,
            rejected: rejected,
            error: inserted.length === 0 && rejected.length > 0 ? rejected[0].reason : null
        };
    };

    /**
     * Searches for a value in the BST.
     */
    BSTree.prototype.search = function (rawValue) {
        var parsed = BSTree.parseInteger(rawValue);
        if (!parsed.ok) return { found: false, node: null, path: [], error: parsed.error };
        var val = parsed.value;
        var curr = this.root;
        var path = [];
        while (curr !== null) {
            path.push(curr.id);
            if (val === curr.data) {
                return { found: true, node: curr, path: path };
            }
            curr = val < curr.data ? curr.left : curr.right;
        }
        return { found: false, node: null, path: path };
    };

    /**
     * Deletes a node by value while preserving global BST ordering.
     */
    BSTree.prototype.delete = function (rawValue, recordHistory) {
        if (recordHistory === undefined) recordHistory = true;
        var parsed = BSTree.parseInteger(rawValue);
        if (!parsed.ok) {
            return { ok: false, error: parsed.error };
        }
        var val = parsed.value;
        var deletedInfo = { found: false, caseType: null, replacement: null };

        function removeRec(node, target) {
            if (node === null) return null;
            if (target < node.data) {
                node.left = removeRec(node.left, target);
                return node;
            }
            if (target > node.data) {
                node.right = removeRec(node.right, target);
                return node;
            }

            deletedInfo.found = true;
            if (node.left === null && node.right === null) {
                deletedInfo.caseType = 'leaf';
                return null;
            }
            if (node.left === null) {
                deletedInfo.caseType = 'single-right';
                deletedInfo.replacement = node.right.data;
                return node.right;
            }
            if (node.right === null) {
                deletedInfo.caseType = 'single-left';
                deletedInfo.replacement = node.left.data;
                return node.left;
            }

            deletedInfo.caseType = 'two-children';
            var succ = node.right;
            while (succ.left !== null) {
                succ = succ.left;
            }
            deletedInfo.replacement = succ.data;
            node.data = succ.data;
            node.right = removeRec(node.right, succ.data);
            return node;
        }

        this.root = removeRec(this.root, val);
        if (!deletedInfo.found) {
            return { ok: false, error: 'Value ' + val + ' was not found in the BST.' };
        }

        this.insertionOrder = this.insertionOrder.filter(function (x) { return x !== val; });
        if (recordHistory) {
            this._pushHistory('Delete ' + val + ' (' + deletedInfo.caseType + ')');
        }
        return {
            ok: true,
            value: val,
            caseType: deletedInfo.caseType,
            replacement: deletedInfo.replacement,
            message: 'Deleted ' + val + (deletedInfo.replacement !== null ? ' (replaced with ' + deletedInfo.replacement + ')' : ' (leaf node)') + '.'
        };
    };

    /**
     * Clears the tree completely.
     */
    BSTree.prototype.clear = function (recordHistory) {
        if (recordHistory === undefined) recordHistory = true;
        this.root = null;
        this.insertionOrder = [];
        this._nextId = 1;
        if (recordHistory) this._pushHistory('Clear tree');
    };

    /**
     * Loads a sequence of integers cleanly into a fresh tree.
     */
    BSTree.prototype.loadSequence = function (values, label, recordHistory) {
        if (recordHistory === undefined) recordHistory = true;
        this.root = null;
        this.insertionOrder = [];
        this._nextId = 1;
        var res = this.insertMany(values, false);
        if (recordHistory) {
            this._pushHistory(label || 'Load BST (' + res.inserted.length + ' nodes)');
        }
        return res;
    };

    /**
     * Loads the default 7-node BST: 50, 30, 70, 20, 40, 60, 80.
     */
    BSTree.prototype.loadDefault = function (recordHistory) {
        return this.loadSequence([50, 30, 70, 20, 40, 60, 80], 'Load Default BST', recordHistory);
    };

    /**
     * Generates unique integers in [min, max].
     */
    BSTree._sampleUnique = function (count, min, max) {
        if (count < 0 || !Number.isInteger(count)) {
            return { ok: false, error: 'Node count must be a non-negative integer.' };
        }
        if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
            return { ok: false, error: 'Invalid min/max bounds: ensure min <= max and both are integers.' };
        }
        var span = max - min + 1;
        if (count > span) {
            return { ok: false, error: 'Cannot pick ' + count + ' unique integers from range [' + min + ', ' + max + '] (only ' + span + ' available).' };
        }
        if (count > 100) {
            return { ok: false, error: 'For smooth interactive visualization, maximum generated nodes is 100.' };
        }

        // For small spans, Fisher-Yates shuffle; for huge spans, Set sampling.
        var picked = [];
        if (span <= 2000) {
            var pool = [];
            for (var v = min; v <= max; v++) pool.push(v);
            for (var i = pool.length - 1; i > 0; i--) {
                var j = Math.floor(Math.random() * (i + 1));
                var tmp = pool[i];
                pool[i] = pool[j];
                pool[j] = tmp;
            }
            picked = pool.slice(0, count);
        } else {
            var seen = new Set();
            while (picked.length < count) {
                var candidate = min + Math.floor(Math.random() * span);
                if (!seen.has(candidate)) {
                    seen.add(candidate);
                    picked.push(candidate);
                }
            }
        }
        return { ok: true, values: picked };
    };

    /**
     * Generates a random, balanced, left-skewed, or right-skewed BST.
     */
    BSTree.prototype.generate = function (shape, count, min, max) {
        var sample = BSTree._sampleUnique(count, min, max);
        if (!sample.ok) return sample;

        var vals = sample.values.slice();
        var sequence = [];
        if (shape === 'random') {
            sequence = vals;
        } else if (shape === 'left-skewed') {
            sequence = vals.sort(function (a, b) { return b - a; });
        } else if (shape === 'right-skewed') {
            sequence = vals.sort(function (a, b) { return a - b; });
        } else if (shape === 'balanced') {
            vals.sort(function (a, b) { return a - b; });
            (function buildMid(lo, hi) {
                if (lo > hi) return;
                var mid = Math.floor((lo + hi) / 2);
                sequence.push(vals[mid]);
                buildMid(lo, mid - 1);
                buildMid(mid + 1, hi);
            })(0, vals.length - 1);
        } else {
            return { ok: false, error: 'Unknown BST shape: ' + shape };
        }

        this.loadSequence(sequence, 'Generate ' + shape + ' (' + count + ' nodes)', true);
        return { ok: true, sequence: sequence };
    };

    /**
     * Deep clones a BST node tree (preserving node IDs and simulated addresses).
     */
    BSTree.cloneSubtree = function (node) {
        if (!node) return null;
        var copy = new BSTNode(node.data, node.id, node.addr);
        copy.left = BSTree.cloneSubtree(node.left);
        copy.right = BSTree.cloneSubtree(node.right);
        return copy;
    };

    BSTree.prototype.clone = function () {
        var copy = new BSTree();
        copy.root = BSTree.cloneSubtree(this.root);
        copy._nextId = this._nextId;
        copy.insertionOrder = this.insertionOrder.slice();
        return copy;
    };

    /**
     * Checks structural acyclicity and global BST ordering invariant.
     * Returns { valid, reason }.
     */
    BSTree.validateStructure = function (root) {
        var visited = new Set();
        var seenKeys = new Set();

        function check(node, minBound, maxBound) {
            if (node === null) return { valid: true };
            if (visited.has(node)) {
                return { valid: false, reason: 'Cycle detected in tree pointer structure at node ' + node.data + '.' };
            }
            visited.add(node);

            var parsed = BSTree.parseInteger(node.data);
            if (!parsed.ok) {
                return { valid: false, reason: 'Invalid node key: ' + parsed.error };
            }
            if (seenKeys.has(node.data)) {
                return { valid: false, reason: 'Duplicate key ' + node.data + ' violates strict BST uniqueness.' };
            }
            seenKeys.add(node.data);

            if (node.data <= minBound || node.data >= maxBound) {
                return {
                    valid: false,
                    reason: 'BST ordering violation at key ' + node.data + ': expected strictly between ' +
                        (minBound === -Infinity ? '-∞' : minBound) + ' and ' +
                        (maxBound === Infinity ? '+∞' : maxBound) + '.'
                };
            }

            var leftRes = check(node.left, minBound, node.data);
            if (!leftRes.valid) return leftRes;
            return check(node.right, node.data, maxBound);
        }

        return check(root, -Infinity, Infinity);
    };

    /**
     * Computes structural metrics of the BST.
     * Height is measured in edges: Empty = -1, Single-node = 0.
     */
    BSTree.getMetrics = function (root) {
        if (!root) {
            return {
                totalNodes: 0,
                totalEdges: 0,
                height: -1,
                levels: 0,
                leafNodes: 0,
                internalNodes: 0,
                maxWidth: 0,
                minVal: null,
                maxVal: null,
                isValidBST: true
            };
        }

        var totalNodes = 0;
        var leafNodes = 0;
        var internalNodes = 0;
        var maxDepth = 0;
        var minVal = Infinity;
        var maxVal = -Infinity;
        var levelCounts = [];
        var seen = new Set();
        var queue = [{ node: root, depth: 0 }];

        while (queue.length > 0) {
            var item = queue.shift();
            var n = item.node;
            var d = item.depth;
            if (seen.has(n)) break; // guard against malformed cyclic trees
            seen.add(n);

            totalNodes++;
            if (d > maxDepth) maxDepth = d;
            levelCounts[d] = (levelCounts[d] || 0) + 1;

            if (n.data < minVal) minVal = n.data;
            if (n.data > maxVal) maxVal = n.data;

            if (n.left === null && n.right === null) {
                leafNodes++;
            } else {
                internalNodes++;
            }
            if (n.left) queue.push({ node: n.left, depth: d + 1 });
            if (n.right) queue.push({ node: n.right, depth: d + 1 });
        }

        var maxWidth = 0;
        for (var i = 0; i < levelCounts.length; i++) {
            if (levelCounts[i] > maxWidth) maxWidth = levelCounts[i];
        }

        var validation = BSTree.validateStructure(root);

        return {
            totalNodes: totalNodes,
            totalEdges: Math.max(0, totalNodes - 1),
            height: maxDepth,
            levels: maxDepth + 1,
            leafNodes: leafNodes,
            internalNodes: internalNodes,
            maxWidth: maxWidth,
            minVal: minVal,
            maxVal: maxVal,
            isValidBST: validation.valid
        };
    };

    BSTree.prototype.getMetrics = function () {
        return BSTree.getMetrics(this.root);
    };

    /**
     * Collects a flat list of nodes with metadata (parent, depth, side) safely.
     */
    BSTree.collectNodes = function (root) {
        var list = [];
        var seen = new Set();
        function dfs(node, parent, side, depth) {
            if (!node || seen.has(node)) return;
            seen.add(node);
            list.push({
                id: node.id,
                data: node.data,
                addr: node.addr,
                leftAddr: node.left ? node.left.addr : 'NULL',
                rightAddr: node.right ? node.right.addr : 'NULL',
                leftId: node.left ? node.left.id : null,
                rightId: node.right ? node.right.id : null,
                parentId: parent ? parent.id : null,
                side: side,
                depth: depth
            });
            dfs(node.left, node, 'L', depth + 1);
            dfs(node.right, node, 'R', depth + 1);
        }
        dfs(root, null, 'root', 0);
        return list;
    };

    /**
     * Computes overlap-free 2D positions for every node using inorder x-rank
     * and level y-depth. Guarantees left < node < right horizontally and zero edge overlap.
     */
    BSTree.computeLayout = function (root, options) {
        options = options || {};
        var xSpacing = options.xSpacing || 74;
        var ySpacing = options.ySpacing || 92;
        var padding = options.padding || 60;

        if (!root) {
            return {
                nodes: {},
                nodeList: [],
                edges: [],
                bounds: { minX: 0, maxX: 400, minY: 0, maxY: 300, width: 400, height: 300 }
            };
        }

        var rank = 0;
        var positions = {};
        var nodeList = [];
        var edges = [];
        var seen = new Set();

        function assign(node, depth, parent) {
            if (!node || seen.has(node)) return;
            seen.add(node);
            assign(node.left, depth + 1, node);

            var x = padding + rank * xSpacing;
            var y = padding + depth * ySpacing;
            rank++;

            var info = {
                id: node.id,
                data: node.data,
                addr: node.addr,
                x: x,
                y: y,
                depth: depth,
                parentId: parent ? parent.id : null,
                leftId: node.left ? node.left.id : null,
                rightId: node.right ? node.right.id : null
            };
            positions[node.id] = info;
            nodeList.push(info);

            if (parent) {
                edges.push({
                    fromId: parent.id,
                    toId: node.id,
                    side: parent.left === node ? 'left' : 'right'
                });
            }

            assign(node.right, depth + 1, node);
        }

        assign(root, 0, null);

        var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (var i = 0; i < nodeList.length; i++) {
            var p = nodeList[i];
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
        }

        return {
            nodes: positions,
            nodeList: nodeList,
            edges: edges,
            bounds: {
                minX: minX - padding,
                maxX: maxX + padding,
                minY: minY - padding,
                maxY: maxY + padding,
                width: Math.max(260, (maxX - minX) + padding * 2),
                height: Math.max(220, (maxY - minY) + padding * 2)
            }
        };
    };

    /**
     * Serializes the BST cleanly to a JSON-compatible object.
     */
    BSTree.prototype.exportJSON = function () {
        function serializeNode(node) {
            if (!node) return null;
            return {
                id: node.id,
                data: node.data,
                left: serializeNode(node.left),
                right: serializeNode(node.right)
            };
        }

        return {
            format: 'bst-traversal-visualizer-v1',
            exportedAt: new Date().toISOString(),
            insertionOrder: this.insertionOrder.slice(),
            metrics: this.getMetrics(),
            tree: serializeNode(this.root)
        };
    };

    /**
     * Imports a BST from JSON string or object.
     * Strictly rejects cycles, malformed nodes, duplicates, and BST ordering violations.
     */
    BSTree.prototype.importJSON = function (rawInput, recordHistory) {
        if (recordHistory === undefined) recordHistory = true;
        var obj;
        try {
            obj = typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;
        } catch (err) {
            return { ok: false, error: 'Invalid JSON syntax: ' + err.message };
        }

        if (!obj || typeof obj !== 'object') {
            return { ok: false, error: 'JSON root must be an object or array.' };
        }

        // Convenience: if user passes an array of integers, load as insertion sequence
        if (Array.isArray(obj)) {
            var tempTree = new BSTree();
            var arrRes = tempTree.insertMany(obj, false);
            if (!arrRes.ok || arrRes.rejected.length > 0) {
                return {
                    ok: false,
                    error: arrRes.rejected.length > 0
                        ? 'Import rejected: ' + arrRes.rejected[0].reason
                        : 'No valid integers found in array.'
                };
            }
            this.root = tempTree.root;
            this._nextId = tempTree._nextId;
            this.insertionOrder = tempTree.insertionOrder;
            if (recordHistory) this._pushHistory('Import JSON array (' + this.insertionOrder.length + ' nodes)');
            return { ok: true, count: this.insertionOrder.length };
        }

        // Validate explicit tree object
        if (!('tree' in obj)) {
            return { ok: false, error: 'JSON object must contain a "tree" field (or be a flat integer array).' };
        }

        var nextId = 1;
        var baseAddr = this._baseAddr;
        var visitedRefs = new Set();
        var seenIds = new Set();

        function buildFromPlain(plain) {
            if (plain === null) return { ok: true, node: null };
            if (typeof plain !== 'object' || Array.isArray(plain)) {
                return { ok: false, error: 'Each tree node must be an object or null.' };
            }
            if (visitedRefs.has(plain)) {
                return { ok: false, error: 'Cyclic object reference detected in imported JSON.' };
            }
            visitedRefs.add(plain);

            if (!('data' in plain)) {
                return { ok: false, error: 'Tree node is missing required "data" integer field.' };
            }
            var parsed = BSTree.parseInteger(plain.data);
            if (!parsed.ok) return { ok: false, error: parsed.error };

            if (plain.id !== undefined && plain.id !== null) {
                if (seenIds.has(String(plain.id))) {
                    return { ok: false, error: 'Duplicate node id "' + plain.id + '" (possible cycle or corrupted export).' };
                }
                seenIds.add(String(plain.id));
            }

            var idx = nextId++;
            var addr = '0x' + (baseAddr + (idx - 1) * 0x20).toString(16).toUpperCase();
            var node = new BSTNode(parsed.value, 'n' + idx, addr);

            var leftBuild = buildFromPlain(plain.left === undefined ? null : plain.left);
            if (!leftBuild.ok) return leftBuild;
            var rightBuild = buildFromPlain(plain.right === undefined ? null : plain.right);
            if (!rightBuild.ok) return rightBuild;

            node.left = leftBuild.node;
            node.right = rightBuild.node;
            return { ok: true, node: node };
        }

        var built = buildFromPlain(obj.tree);
        if (!built.ok) return built;

        var validation = BSTree.validateStructure(built.node);
        if (!validation.valid) {
            return { ok: false, error: 'Imported tree rejected: ' + validation.reason };
        }

        this.root = built.node;
        this._nextId = nextId;
        if (Array.isArray(obj.insertionOrder)) {
            this.insertionOrder = obj.insertionOrder.slice();
        } else {
            // Derive valid preorder insertion sequence from structure
            var seq = [];
            (function pre(n) {
                if (!n) return;
                seq.push(n.data);
                pre(n.left);
                pre(n.right);
            })(this.root);
            this.insertionOrder = seq;
        }

        if (recordHistory) this._pushHistory('Import JSON BST');
        return { ok: true, count: BSTree.getMetrics(this.root).totalNodes };
    };

    /**
     * Undo / Redo History Management
     */
    BSTree.prototype._pushHistory = function (label) {
        if (this._historyIndex < this._history.length - 1) {
            this._history = this._history.slice(0, this._historyIndex + 1);
        }
        this._history.push({
            label: label,
            timestamp: new Date().toLocaleTimeString(),
            snapshot: this.exportJSON()
        });
        if (this._history.length > 50) {
            this._history.shift();
        }
        this._historyIndex = this._history.length - 1;
    };

    BSTree.prototype.canUndo = function () {
        return this._historyIndex > 0;
    };

    BSTree.prototype.canRedo = function () {
        return this._historyIndex >= 0 && this._historyIndex < this._history.length - 1;
    };

    BSTree.prototype.undo = function () {
        if (!this.canUndo()) return { ok: false, error: 'Nothing to undo.' };
        this._historyIndex--;
        var entry = this._history[this._historyIndex];
        this.importJSON(entry.snapshot, false);
        return { ok: true, label: entry.label };
    };

    BSTree.prototype.redo = function () {
        if (!this.canRedo()) return { ok: false, error: 'Nothing to redo.' };
        this._historyIndex++;
        var entry = this._history[this._historyIndex];
        this.importJSON(entry.snapshot, false);
        return { ok: true, label: entry.label };
    };

    BSTree.prototype.getHistory = function () {
        return {
            entries: this._history.map(function (h, i) {
                return { index: i, label: h.label, timestamp: h.timestamp };
            }),
            currentIndex: this._historyIndex
        };
    };

    NS.BSTNode = BSTNode;
    NS.BSTree = BSTree;
    NS.PREDEFINED_EXAMPLES = PREDEFINED_EXAMPLES;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {
            BSTNode: BSTNode,
            BSTree: BSTree,
            PREDEFINED_EXAMPLES: PREDEFINED_EXAMPLES
        };
    }
})(typeof window !== 'undefined' ? window : globalThis);
