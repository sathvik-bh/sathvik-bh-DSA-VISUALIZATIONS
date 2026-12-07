/**
 * tree-engine.js
 * Core Binary Tree model, generators, predefined examples, undo/redo history,
 * strict JSON import/export validation, analytics, and overlap-free layout.
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  var nextIdCounter = 1;

  function resetIdCounter(startAt) {
    nextIdCounter = startAt || 1;
  }

  function createNode(value, left, right, explicitId) {
    var seq = nextIdCounter++;
    var id = explicitId || ('n' + seq);
    return {
      id: id,
      value: value,
      left: left || null,
      right: right || null,
      addr: TTV.formatSimAddress(seq)
    };
  }

  function cloneTree(root) {
    if (!root) return null;
    return {
      id: root.id,
      value: root.value,
      addr: root.addr,
      left: cloneTree(root.left),
      right: cloneTree(root.right)
    };
  }

  /**
   * Synchronize global ID counter above any existing numeric node IDs.
   */
  function syncIdCounterFromTree(root) {
    var maxNum = nextIdCounter - 1;
    function walk(node) {
      if (!node) return;
      var m = /^n(\d+)$/.exec(node.id);
      if (m) {
        var num = parseInt(m[1], 10);
        if (num > maxNum) maxNum = num;
      }
      walk(node.left);
      walk(node.right);
    }
    walk(root);
    nextIdCounter = maxNum + 1;
  }

  /**
   * Parse level-order input string or array with NULL placeholders.
   * Supports integers (including negative and 0) and null tokens: null, nil, n, #, _
   */
  function parseLevelOrderInput(input) {
    var tokens;
    if (Array.isArray(input)) {
      tokens = input;
    } else {
      var trimmed = String(input || '').trim();
      if (!trimmed || trimmed === '[]') return { ok: true, root: null };
      trimmed = trimmed.replace(/^\[|\]$/g, '').trim();
      if (!trimmed) return { ok: true, root: null };
      tokens = trimmed.split(/[\s,]+/);
    }

    if (tokens.length === 0) return { ok: true, root: null };

    function parseToken(raw) {
      if (raw === null || raw === undefined) return { isNull: true };
      var s = String(raw).trim();
      if (!s || /^(null|nil|n|#|_|-)$/i.test(s)) return { isNull: true };
      if (!/^-?\d+$/.test(s)) {
        return { error: 'Invalid token "' + s + '". Enter integers (including negative/0) or null/N.' };
      }
      var num = parseInt(s, 10);
      if (num < -99999 || num > 99999) {
        return { error: 'Value ' + num + ' out of supported range (-99999 to 99999).' };
      }
      return { isNull: false, value: num };
    }

    var first = parseToken(tokens[0]);
    if (first.error) return { ok: false, error: first.error };
    if (first.isNull) {
      return { ok: true, root: null };
    }

    resetIdCounter(1);
    var root = createNode(first.value);
    var queue = [root];
    var idx = 1;

    while (queue.length > 0 && idx < tokens.length) {
      var curr = queue.shift();

      if (idx < tokens.length) {
        var leftTok = parseToken(tokens[idx++]);
        if (leftTok.error) return { ok: false, error: leftTok.error };
        if (!leftTok.isNull) {
          curr.left = createNode(leftTok.value);
          queue.push(curr.left);
        }
      }

      if (idx < tokens.length) {
        var rightTok = parseToken(tokens[idx++]);
        if (rightTok.error) return { ok: false, error: rightTok.error };
        if (!rightTok.isNull) {
          curr.right = createNode(rightTok.value);
          queue.push(curr.right);
        }
      }
    }

    return { ok: true, root: root };
  }

  /**
   * Convert a binary tree to compact level-order array (with nulls for gaps).
   */
  function toLevelOrderArray(root) {
    if (!root) return [];
    var out = [];
    var queue = [root];
    while (queue.length > 0) {
      var node = queue.shift();
      if (node) {
        out.push(node.value);
        queue.push(node.left);
        queue.push(node.right);
      } else {
        out.push(null);
      }
    }
    while (out.length > 0 && out[out.length - 1] === null) {
      out.pop();
    }
    return out;
  }

  function findNodeById(root, id) {
    if (!root || !id) return null;
    if (root.id === id) return root;
    return findNodeById(root.left, id) || findNodeById(root.right, id);
  }

  function findParentById(root, childId, parent) {
    if (!root || !childId) return null;
    if (root.id === childId) return parent || null;
    return findParentById(root.left, childId, root) || findParentById(root.right, childId, root);
  }

  function collectNodes(root) {
    var list = [];
    function walk(node, depth, hd) {
      if (!node) return;
      list.push({ node: node, depth: depth, hd: hd });
      walk(node.left, depth + 1, hd - 1);
      walk(node.right, depth + 1, hd + 1);
    }
    walk(root, 0, 0);
    return list;
  }

  /**
   * Compute structural analytics on a binary tree.
   * Height in edges: empty = -1, single node = 0.
   */
  function analyzeTree(root) {
    if (!root) {
      return {
        totalNodes: 0,
        totalEdges: 0,
        leafNodes: 0,
        internalNodes: 0,
        height: -1,
        maxDepth: -1,
        totalLevels: 0,
        maxWidth: 0,
        isEmpty: true,
        isBST: true
      };
    }

    var totalNodes = 0;
    var leafNodes = 0;
    var maxDepth = 0;
    var levelCounts = {};

    function walk(node, depth) {
      if (!node) return;
      totalNodes++;
      if (depth > maxDepth) maxDepth = depth;
      levelCounts[depth] = (levelCounts[depth] || 0) + 1;
      if (!node.left && !node.right) {
        leafNodes++;
      }
      walk(node.left, depth + 1);
      walk(node.right, depth + 1);
    }
    walk(root, 0);

    var maxWidth = 0;
    for (var lvl in levelCounts) {
      if (Object.prototype.hasOwnProperty.call(levelCounts, lvl)) {
        if (levelCounts[lvl] > maxWidth) maxWidth = levelCounts[lvl];
      }
    }

    function checkBST(node, min, max) {
      if (!node) return true;
      if (typeof node.value !== 'number') return false;
      if (node.value <= min || node.value >= max) return false;
      return checkBST(node.left, min, node.value) && checkBST(node.right, node.value, max);
    }

    return {
      totalNodes: totalNodes,
      totalEdges: Math.max(0, totalNodes - 1),
      leafNodes: leafNodes,
      internalNodes: totalNodes - leafNodes,
      height: maxDepth,
      maxDepth: maxDepth,
      totalLevels: maxDepth + 1,
      maxWidth: maxWidth,
      isEmpty: false,
      isBST: checkBST(root, -Infinity, Infinity)
    };
  }

  /**
   * Generators
   */
  function buildBalancedFromSorted(arr, lo, hi) {
    if (lo > hi) return null;
    var mid = Math.floor((lo + hi) / 2);
    var node = createNode(arr[mid]);
    node.left = buildBalancedFromSorted(arr, lo, mid - 1);
    node.right = buildBalancedFromSorted(arr, mid + 1, hi);
    return node;
  }

  function generateBalancedTree(count) {
    count = Math.max(1, Math.min(31, count || 7));
    resetIdCounter(1);
    var arr = [];
    for (var i = 1; i <= count; i++) arr.push(i);
    return buildBalancedFromSorted(arr, 0, arr.length - 1);
  }

  function generateBST(count) {
    count = Math.max(1, Math.min(25, count || 9));
    resetIdCounter(1);
    var pool = [];
    while (pool.length < count) {
      var val = Math.floor(Math.random() * 90) + 10;
      if (pool.indexOf(val) === -1) pool.push(val);
    }
    var root = null;
    function insertBST(node, v) {
      if (!node) return createNode(v);
      if (v < node.value) node.left = insertBST(node.left, v);
      else if (v > node.value) node.right = insertBST(node.right, v);
      return node;
    }
    for (var i = 0; i < pool.length; i++) {
      root = insertBST(root, pool[i]);
    }
    return root;
  }

  function generateRandomTree(count) {
    count = Math.max(1, Math.min(25, count || 9));
    resetIdCounter(1);
    var root = createNode(Math.floor(Math.random() * 99) - 10);
    var nodes = [root];
    for (var i = 1; i < count; i++) {
      var val = Math.floor(Math.random() * 99) - 10;
      var placed = false;
      var attempts = 0;
      while (!placed && attempts < 100) {
        attempts++;
        var parent = nodes[Math.floor(Math.random() * nodes.length)];
        var goLeft = Math.random() < 0.5;
        if (goLeft && !parent.left) {
          parent.left = createNode(val);
          nodes.push(parent.left);
          placed = true;
        } else if (!goLeft && !parent.right) {
          parent.right = createNode(val);
          nodes.push(parent.right);
          placed = true;
        }
      }
      if (!placed) {
        for (var j = 0; j < nodes.length; j++) {
          if (!nodes[j].left) {
            nodes[j].left = createNode(val);
            nodes.push(nodes[j].left);
            break;
          }
          if (!nodes[j].right) {
            nodes[j].right = createNode(val);
            nodes.push(nodes[j].right);
            break;
          }
        }
      }
    }
    return root;
  }

  function generateSkewedTree(count, side) {
    count = Math.max(1, Math.min(12, count || 5));
    resetIdCounter(1);
    var root = createNode(1);
    var curr = root;
    for (var i = 2; i <= count; i++) {
      var child = createNode(i);
      if (side === 'left') curr.left = child;
      else curr.right = child;
      curr = child;
    }
    return root;
  }

  function generateCompleteTree(count) {
    count = Math.max(1, Math.min(31, count || 10));
    var arr = [];
    for (var i = 1; i <= count; i++) arr.push(i);
    return parseLevelOrderInput(arr).root;
  }

  function generatePerfectTree(height) {
    height = Math.max(0, Math.min(4, height === undefined ? 2 : height));
    var count = Math.pow(2, height + 1) - 1;
    return generateCompleteTree(count);
  }

  /**
   * Predefined examples required by specification.
   */
  var PREDEFINED_EXAMPLES = {
    'default': {
      name: 'Default Standard (1..7)',
      description: 'Classic 7-node perfect binary tree used across Inorder, Preorder, Postorder, and Level Order walkthroughs.',
      build: function () { return parseLevelOrderInput([1, 2, 3, 4, 5, 6, 7]).root; }
    },
    'empty': {
      name: 'Empty Tree',
      description: 'Empty binary tree (root = NULL, height = -1) for testing edge cases.',
      build: function () { return null; }
    },
    'single': {
      name: 'Single-Node Tree',
      description: 'Minimal non-empty binary tree with one root node (height = 0).',
      build: function () { return parseLevelOrderInput([42]).root; }
    },
    'balanced': {
      name: 'Balanced BST (10, 5, 15...)',
      description: 'Height-balanced Binary Search Tree demonstrating sorted Inorder output.',
      build: function () { return parseLevelOrderInput([10, 5, 15, 2, 7, 12, 20]).root; }
    },
    'complete': {
      name: 'Complete Binary Tree (10 nodes)',
      description: 'Every level filled except possibly the last, which is filled from left to right.',
      build: function () { return generateCompleteTree(10); }
    },
    'perfect': {
      name: 'Perfect Binary Tree (15 nodes)',
      description: 'All internal nodes have 2 children and all leaves are at depth 3.',
      build: function () { return generatePerfectTree(3); }
    },
    'left-skewed': {
      name: 'Left-Skewed Tree',
      description: 'Degenerate tree leaning left (O(n) recursion depth, O(1) BFS width).',
      build: function () { return generateSkewedTree(5, 'left'); }
    },
    'right-skewed': {
      name: 'Right-Skewed Tree',
      description: 'Degenerate tree leaning right (worst-case height h = n - 1).',
      build: function () { return generateSkewedTree(5, 'right'); }
    },
    'irregular': {
      name: 'Irregular Tree (with Negative & Zero)',
      description: 'Asymmetric tree containing negative numbers, zero, and varying branch depths — ideal for Boundary, Vertical, and View algorithms.',
      build: function () {
        return parseLevelOrderInput([10, -5, 20, null, 0, 15, 30, -2, 4, null, 18, null, null, null, null, 1]).root;
      }
    },
    'duplicates': {
      name: 'Tree with Duplicate Values',
      description: 'General binary tree containing duplicate values (5, 3, 5, 3, 7, 5, 8) tracked accurately via unique internal IDs.',
      build: function () { return parseLevelOrderInput([5, 3, 5, 3, 7, 5, 8]).root; }
    }
  };

  /**
   * Serialize tree to safe JSON format (node map + rootId).
   */
  function exportToJSON(root) {
    var nodes = {};
    function walk(node) {
      if (!node) return;
      nodes[node.id] = {
        id: node.id,
        value: node.value,
        left: node.left ? node.left.id : null,
        right: node.right ? node.right.id : null
      };
      walk(node.left);
      walk(node.right);
    }
    walk(root);
    return JSON.stringify({
      format: 'ttv-binary-tree-v1',
      rootId: root ? root.id : null,
      nodes: nodes
    }, null, 2);
  }

  /**
   * Strictly validate and import JSON tree structure.
   * Rejects malformed JSON, missing fields, invalid refs, cycles, and unreachable nodes.
   */
  function importFromJSON(jsonText) {
    var data;
    try {
      data = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
    } catch (e) {
      return { ok: false, error: 'Malformed JSON: ' + e.message };
    }

    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'Imported JSON must be an object.' };
    }
    if (data.format !== 'ttv-binary-tree-v1') {
      return { ok: false, error: 'Unsupported format. Expected "ttv-binary-tree-v1".' };
    }
    if (!Object.prototype.hasOwnProperty.call(data, 'rootId') || !data.nodes || typeof data.nodes !== 'object' || Array.isArray(data.nodes)) {
      return { ok: false, error: 'Missing required "rootId" or "nodes" object.' };
    }

    if (data.rootId === null) {
      if (Object.keys(data.nodes).length > 0) {
        return { ok: false, error: 'Orphan nodes detected while rootId is null.' };
      }
      return { ok: true, root: null };
    }

    if (typeof data.rootId !== 'string' || !Object.prototype.hasOwnProperty.call(data.nodes, data.rootId)) {
      return { ok: false, error: 'Invalid rootId reference "' + data.rootId + '".' };
    }

    var visited = {};
    var nodeCountLimit = 200;
    var seq = 1;

    function buildValidated(id) {
      if (id === null || id === undefined) return null;
      if (typeof id !== 'string') {
        throw new Error('Child reference must be a string ID or null.');
      }
      if (!Object.prototype.hasOwnProperty.call(data.nodes, id)) {
        throw new Error('Dangling node reference "' + id + '".');
      }
      if (visited[id]) {
        throw new Error('Cycle or shared child reference detected at node "' + id + '".');
      }
      visited[id] = true;
      if (Object.keys(visited).length > nodeCountLimit) {
        throw new Error('Tree exceeds maximum supported import size (' + nodeCountLimit + ' nodes).');
      }

      var raw = data.nodes[id];
      if (!raw || typeof raw !== 'object') {
        throw new Error('Invalid node record for "' + id + '".');
      }
      if (!Object.prototype.hasOwnProperty.call(raw, 'value') || (typeof raw.value !== 'number' && typeof raw.value !== 'string')) {
        throw new Error('Node "' + id + '" is missing a valid "value".');
      }
      if (typeof raw.value === 'number' && !isFinite(raw.value)) {
        throw new Error('Node "' + id + '" has non-finite numeric value.');
      }
      if (!Object.prototype.hasOwnProperty.call(raw, 'left') || !Object.prototype.hasOwnProperty.call(raw, 'right')) {
        throw new Error('Node "' + id + '" must define both "left" and "right" references.');
      }

      var node = {
        id: id,
        value: raw.value,
        addr: TTV.formatSimAddress(seq++),
        left: buildValidated(raw.left),
        right: buildValidated(raw.right)
      };
      return node;
    }

    try {
      var root = buildValidated(data.rootId);
      var totalKeys = Object.keys(data.nodes).length;
      if (Object.keys(visited).length !== totalKeys) {
        return { ok: false, error: 'Disconnected / unreachable nodes detected in JSON.' };
      }
      syncIdCounterFromTree(root);
      return { ok: true, root: root };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  /**
   * Compute overlap-free 2D positions for every node in the tree.
   * Uses inorder X-index spacing combined with parent-centered refinement,
   * guaranteeing zero horizontal node overlaps even for deep skewed or wide trees.
   */
  function computeLayout(root, options) {
    options = options || {};
    var nodeRadius = options.nodeRadius || 26;
    var minXGap = options.minXGap || (nodeRadius * 2.75);
    var levelGap = options.levelGap || 92;
    var padX = options.padX || 60;
    var padY = options.padY || 56;

    if (!root) {
      return { positions: {}, edges: [], width: 400, height: 240, bounds: { minX: 0, maxX: 400, minY: 0, maxY: 240 } };
    }

    var positions = {};
    var edges = [];
    var inorderIdx = 0;

    function assignInorderX(node, depth, hd) {
      if (!node) return;
      assignInorderX(node.left, depth + 1, hd - 1);
      var x = padX + inorderIdx * minXGap;
      var y = padY + depth * levelGap;
      inorderIdx++;
      positions[node.id] = {
        id: node.id,
        value: node.value,
        x: x,
        y: y,
        depth: depth,
        hd: hd,
        node: node
      };
      assignInorderX(node.right, depth + 1, hd + 1);
    }
    assignInorderX(root, 0, 0);

    function collectEdges(node) {
      if (!node) return;
      if (node.left) {
        edges.push({ from: node.id, to: node.left.id, side: 'left' });
        collectEdges(node.left);
      }
      if (node.right) {
        edges.push({ from: node.id, to: node.right.id, side: 'right' });
        collectEdges(node.right);
      }
    }
    collectEdges(root);

    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var id in positions) {
      if (Object.prototype.hasOwnProperty.call(positions, id)) {
        var p = positions[id];
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
    }

    return {
      positions: positions,
      edges: edges,
      width: (maxX - minX) + padX * 2,
      height: (maxY - minY) + padY * 2,
      bounds: {
        minX: minX - padX,
        maxX: maxX + padX,
        minY: minY - padY,
        maxY: maxY + padY
      }
    };
  }

  /**
   * Stateful TreeManager supporting Undo/Redo, Operation History, and mutations.
   */
  function TreeManager() {
    this.root = PREDEFINED_EXAMPLES['default'].build();
    this.selectedNodeId = this.root ? this.root.id : null;
    this.undoStack = [];
    this.redoStack = [];
    this.history = [{ time: new Date().toLocaleTimeString(), action: 'Loaded Default Standard Tree (1..7)' }];
    this.locked = false;
  }

  TreeManager.prototype._snapshot = function (actionLabel) {
    this.undoStack.push(cloneTree(this.root));
    if (this.undoStack.length > 50) this.undoStack.shift();
    this.redoStack = [];
    this.history.unshift({
      time: new Date().toLocaleTimeString(),
      action: actionLabel
    });
    if (this.history.length > 40) this.history.pop();
  };

  TreeManager.prototype.setLocked = function (locked) {
    this.locked = !!locked;
  };

  TreeManager.prototype.setTree = function (newRoot, label) {
    this._snapshot(label || 'Updated tree');
    this.root = cloneTree(newRoot);
    syncIdCounterFromTree(this.root);
    if (!findNodeById(this.root, this.selectedNodeId)) {
      this.selectedNodeId = this.root ? this.root.id : null;
    }
    TTV.events.emit('tree:changed', { root: this.root, action: label });
    return { ok: true };
  };

  TreeManager.prototype.loadExample = function (key) {
    var ex = PREDEFINED_EXAMPLES[key];
    if (!ex) return { ok: false, error: 'Unknown example: ' + key };
    var newRoot = ex.build();
    return this.setTree(newRoot, 'Loaded example: ' + ex.name);
  };

  TreeManager.prototype.insertChild = function (parentId, side, value) {
    if (typeof value !== 'number' || !isFinite(value)) {
      return { ok: false, error: 'Node value must be a valid integer.' };
    }
    var nextTree = cloneTree(this.root);
    if (!nextTree) {
      resetIdCounter(1);
      var newRoot = createNode(value);
      this._snapshot('Inserted root node (' + value + ')');
      this.root = newRoot;
      this.selectedNodeId = newRoot.id;
      TTV.events.emit('tree:changed', { root: this.root, action: 'Inserted root' });
      return { ok: true, nodeId: newRoot.id };
    }
    var parent = findNodeById(nextTree, parentId);
    if (!parent) return { ok: false, error: 'Please select a valid parent node.' };
    if (side !== 'left' && side !== 'right') return { ok: false, error: 'Side must be left or right.' };
    if (parent[side] !== null) {
      return { ok: false, error: 'Parent ' + parent.value + ' already has a ' + side + ' child.' };
    }
    syncIdCounterFromTree(nextTree);
    var child = createNode(value);
    parent[side] = child;
    this._snapshot('Inserted ' + side + ' child (' + value + ') under ' + parent.value);
    this.root = nextTree;
    this.selectedNodeId = child.id;
    TTV.events.emit('tree:changed', { root: this.root, action: 'Inserted node' });
    return { ok: true, nodeId: child.id };
  };

  TreeManager.prototype.editNodeValue = function (nodeId, newValue) {
    if (typeof newValue !== 'number' || !isFinite(newValue)) {
      return { ok: false, error: 'Node value must be a valid integer.' };
    }
    var nextTree = cloneTree(this.root);
    var target = findNodeById(nextTree, nodeId);
    if (!target) return { ok: false, error: 'Selected node not found.' };
    var oldVal = target.value;
    target.value = newValue;
    this._snapshot('Edited node ' + oldVal + ' -> ' + newValue);
    this.root = nextTree;
    TTV.events.emit('tree:changed', { root: this.root, action: 'Edited node' });
    return { ok: true };
  };

  TreeManager.prototype.removeSubtree = function (nodeId) {
    var nextTree = cloneTree(this.root);
    if (!nextTree) return { ok: false, error: 'Tree is already empty.' };
    if (nextTree.id === nodeId) {
      this._snapshot('Removed entire tree (root ' + nextTree.value + ')');
      this.root = null;
      this.selectedNodeId = null;
      TTV.events.emit('tree:changed', { root: this.root, action: 'Cleared tree' });
      return { ok: true };
    }
    var parent = findParentById(nextTree, nodeId, null);
    if (!parent) return { ok: false, error: 'Node not found.' };
    var removedVal = '';
    if (parent.left && parent.left.id === nodeId) {
      removedVal = parent.left.value;
      parent.left = null;
    } else if (parent.right && parent.right.id === nodeId) {
      removedVal = parent.right.value;
      parent.right = null;
    }
    this._snapshot('Removed subtree rooted at ' + removedVal);
    this.root = nextTree;
    this.selectedNodeId = parent.id;
    TTV.events.emit('tree:changed', { root: this.root, action: 'Removed subtree' });
    return { ok: true };
  };

  TreeManager.prototype.undo = function () {
    if (this.undoStack.length === 0) return false;
    this.redoStack.push(cloneTree(this.root));
    this.root = this.undoStack.pop();
    syncIdCounterFromTree(this.root);
    this.history.unshift({ time: new Date().toLocaleTimeString(), action: 'Undo' });
    if (!findNodeById(this.root, this.selectedNodeId)) {
      this.selectedNodeId = this.root ? this.root.id : null;
    }
    TTV.events.emit('tree:changed', { root: this.root, action: 'Undo' });
    return true;
  };

  TreeManager.prototype.redo = function () {
    if (this.redoStack.length === 0) return false;
    this.undoStack.push(cloneTree(this.root));
    this.root = this.redoStack.pop();
    syncIdCounterFromTree(this.root);
    this.history.unshift({ time: new Date().toLocaleTimeString(), action: 'Redo' });
    if (!findNodeById(this.root, this.selectedNodeId)) {
      this.selectedNodeId = this.root ? this.root.id : null;
    }
    TTV.events.emit('tree:changed', { root: this.root, action: 'Redo' });
    return true;
  };

  TTV.TreeEngine = {
    createNode: createNode,
    cloneTree: cloneTree,
    resetIdCounter: resetIdCounter,
    parseLevelOrderInput: parseLevelOrderInput,
    toLevelOrderArray: toLevelOrderArray,
    findNodeById: findNodeById,
    findParentById: findParentById,
    collectNodes: collectNodes,
    analyzeTree: analyzeTree,
    generateBalancedTree: generateBalancedTree,
    generateBST: generateBST,
    generateRandomTree: generateRandomTree,
    generateSkewedTree: generateSkewedTree,
    generateCompleteTree: generateCompleteTree,
    generatePerfectTree: generatePerfectTree,
    PREDEFINED_EXAMPLES: PREDEFINED_EXAMPLES,
    exportToJSON: exportToJSON,
    importFromJSON: importFromJSON,
    computeLayout: computeLayout,
    TreeManager: TreeManager
  };

})(typeof window !== 'undefined' ? window : globalThis);
