/**
 * AVL Tree Algorithm Engine & Execution Tracer
 * --------------------------------------------
 * Namespace: window.AVLApp.Engine
 *
 * Mathematical Conventions:
 * - Height is measured in edges:
 *     height(NULL) = -1
 *     height(leaf) = 0
 *     height(node) = 1 + max(height(node.left), height(node.right))
 * - Balance Factor:
 *     BF(node) = height(node.left) - height(node.right)
 * - AVL Balance Condition:
 *     -1 <= BF(node) <= 1 for every node in the tree.
 */
(function (global) {
  'use strict';

  var AVLApp = global.AVLApp = global.AVLApp || {};

  var nextNodeId = 1;

  function allocateNodeId() {
    return nextNodeId++;
  }

  function resetNodeIdCounter(val) {
    nextNodeId = typeof val === 'number' && val > 0 ? val : 1;
  }

  function formatSimulatedAddr(id) {
    var offset = 0x1000 + id * 0x20;
    return '0x' + offset.toString(16).toUpperCase();
  }

  function createNode(data, explicitId) {
    var id = explicitId != null ? explicitId : allocateNodeId();
    return {
      id: id,
      addr: formatSimulatedAddr(id),
      data: data,
      height: 0,
      left: null,
      right: null
    };
  }

  function cloneTree(node) {
    if (!node) return null;
    return {
      id: node.id,
      addr: node.addr,
      data: node.data,
      height: node.height,
      left: cloneTree(node.left),
      right: cloneTree(node.right)
    };
  }

  function getHeight(node) {
    return node ? node.height : -1;
  }

  function updateHeight(node) {
    if (!node) return -1;
    node.height = 1 + Math.max(getHeight(node.left), getHeight(node.right));
    return node.height;
  }

  function getBalanceFactor(node) {
    if (!node) return 0;
    return getHeight(node.left) - getHeight(node.right);
  }

  function maxInt(a, b) {
    return a > b ? a : b;
  }

  function collectSubtreeIds(node, out) {
    if (!node) return out;
    out.push(node.id);
    collectSubtreeIds(node.left, out);
    collectSubtreeIds(node.right, out);
    return out;
  }

  function findNodeById(node, id) {
    if (!node) return null;
    if (node.id === id) return node;
    return findNodeById(node.left, id) || findNodeById(node.right, id);
  }

  function findNodeByValue(node, val) {
    var cur = node;
    while (cur) {
      if (val === cur.data) return cur;
      cur = val < cur.data ? cur.left : cur.right;
    }
    return null;
  }

  function findMinNode(node) {
    if (!node) return null;
    var cur = node;
    while (cur.left) cur = cur.left;
    return cur;
  }

  function findMaxNode(node) {
    if (!node) return null;
    var cur = node;
    while (cur.right) cur = cur.right;
    return cur;
  }

  function inorder(node, out) {
    out = out || [];
    if (!node) return out;
    inorder(node.left, out);
    out.push(node.data);
    inorder(node.right, out);
    return out;
  }

  function preorder(node, out) {
    out = out || [];
    if (!node) return out;
    out.push(node.data);
    preorder(node.left, out);
    preorder(node.right, out);
    return out;
  }

  function postorder(node, out) {
    out = out || [];
    if (!node) return out;
    postorder(node.left, out);
    postorder(node.right, out);
    out.push(node.data);
    return out;
  }

  function levelorder(root) {
    if (!root) return [];
    var queue = [root];
    var out = [];
    while (queue.length > 0) {
      var cur = queue.shift();
      out.push(cur.data);
      if (cur.left) queue.push(cur.left);
      if (cur.right) queue.push(cur.right);
    }
    return out;
  }

  function getNodeDepth(root, value) {
    var cur = root;
    var depth = 0;
    while (cur) {
      if (value === cur.data) return depth;
      cur = value < cur.data ? cur.left : cur.right;
      depth++;
    }
    return -1;
  }

  function countNodes(node) {
    if (!node) return 0;
    return 1 + countNodes(node.left) + countNodes(node.right);
  }

  function countLeaves(node) {
    if (!node) return 0;
    if (!node.left && !node.right) return 1;
    return countLeaves(node.left) + countLeaves(node.right);
  }

  function countInternal(node) {
    if (!node || (!node.left && !node.right)) return 0;
    return 1 + countInternal(node.left) + countInternal(node.right);
  }

  function inorderSuccessor(root, value) {
    var target = findNodeByValue(root, value);
    if (!target) return null;
    if (target.right) return findMinNode(target.right).data;
    var succ = null;
    var cur = root;
    while (cur) {
      if (value < cur.data) {
        succ = cur;
        cur = cur.left;
      } else if (value > cur.data) {
        cur = cur.right;
      } else {
        break;
      }
    }
    return succ ? succ.data : null;
  }

  function inorderPredecessor(root, value) {
    var target = findNodeByValue(root, value);
    if (!target) return null;
    if (target.left) return findMaxNode(target.left).data;
    var pred = null;
    var cur = root;
    while (cur) {
      if (value > cur.data) {
        pred = cur;
        cur = cur.right;
      } else if (value < cur.data) {
        cur = cur.left;
      } else {
        break;
      }
    }
    return pred ? pred.data : null;
  }

  function lowestCommonAncestor(root, a, b) {
    var nodeA = findNodeByValue(root, a);
    var nodeB = findNodeByValue(root, b);
    if (!nodeA || !nodeB) return null;
    var cur = root;
    while (cur) {
      if (a < cur.data && b < cur.data) cur = cur.left;
      else if (a > cur.data && b > cur.data) cur = cur.right;
      else return cur.data;
    }
    return null;
  }

  function kthSmallest(root, k) {
    if (k < 1) return null;
    var arr = inorder(root);
    return k <= arr.length ? arr[k - 1] : null;
  }

  function kthLargest(root, k) {
    if (k < 1) return null;
    var arr = inorder(root);
    return k <= arr.length ? arr[arr.length - k] : null;
  }

  function rangeSearch(root, low, high) {
    var res = [];
    function dfs(node) {
      if (!node) return;
      if (node.data > low) dfs(node.left);
      if (node.data >= low && node.data <= high) res.push(node.data);
      if (node.data < high) dfs(node.right);
    }
    dfs(root);
    return res;
  }

  /**
   * Complete AVL Tree Validator
   * Checks:
   * 1. No cyclic references / shared nodes (valid tree structure)
   * 2. Global BST ordering
   * 3. Stored node height accuracy (edges convention)
   * 4. Balance factor within [-1, 1]
   */
  function validateAVL(root) {
    var visited = new Set();
    var cyclicViolation = false;
    var bstViolations = [];
    var heightViolations = [];
    var bfViolations = [];
    var unbalancedIds = [];
    var invalidIds = [];

    function check(node, minBound, maxBound) {
      if (!node) return -1;
      if (visited.has(node)) {
        cyclicViolation = true;
        return -1;
      }
      visited.add(node);

      if ((minBound !== null && node.data <= minBound) ||
          (maxBound !== null && node.data >= maxBound)) {
        bstViolations.push({
          id: node.id,
          data: node.data,
          reason: 'Node ' + node.data + ' violates BST ordering bounds (' +
            (minBound === null ? '-∞' : minBound) + ', ' +
            (maxBound === null ? '+∞' : maxBound) + ')'
        });
        invalidIds.push(node.id);
      }

      var lh = check(node.left, minBound, node.data);
      var rh = check(node.right, node.data, maxBound);
      var expectedHeight = 1 + Math.max(lh, rh);

      if (node.height !== expectedHeight) {
        heightViolations.push({
          id: node.id,
          data: node.data,
          stored: node.height,
          expected: expectedHeight
        });
        invalidIds.push(node.id);
      }

      var bf = lh - rh;
      if (bf < -1 || bf > 1) {
        bfViolations.push({
          id: node.id,
          data: node.data,
          bf: bf,
          leftHeight: lh,
          rightHeight: rh
        });
        unbalancedIds.push(node.id);
        invalidIds.push(node.id);
      }

      return expectedHeight;
    }

    check(root, null, null);

    var isBST = !cyclicViolation && bstViolations.length === 0;
    var heightsValid = !cyclicViolation && heightViolations.length === 0;
    var balanceValid = !cyclicViolation && bfViolations.length === 0;
    var isValidAVL = isBST && heightsValid && balanceValid;

    return {
      isValidAVL: isValidAVL,
      isBST: isBST,
      noCycles: !cyclicViolation,
      heightsValid: heightsValid,
      balanceValid: balanceValid,
      bstViolations: bstViolations,
      heightViolations: heightViolations,
      bfViolations: bfViolations,
      unbalancedIds: unbalancedIds,
      invalidIds: Array.from(new Set(invalidIds)),
      checklist: [
        { label: 'Acyclic tree & valid child pointers', passed: !cyclicViolation },
        { label: 'Global BST ordering (left < root < right)', passed: isBST },
        { label: 'Stored node heights accurate (leaf = 0, null = -1)', passed: heightsValid },
        { label: 'AVL balance condition (-1 ≤ BF ≤ +1)', passed: balanceValid }
      ]
    };
  }

  /**
   * Recompute stored heights bottom-up on an existing tree (utility).
   */
  function recomputeAllHeights(node) {
    if (!node) return -1;
    var lh = recomputeAllHeights(node.left);
    var rh = recomputeAllHeights(node.right);
    node.height = 1 + Math.max(lh, rh);
    return node.height;
  }

  /**
   * Primitive Right Rotation (LL / part of LR / RL)
   *       y                x
   *      / \              / \
   *     x   T3    ==>    T1  y
   *    / \                  / \
   *   T1  T2               T2  T3
   */
  function rotateRightRaw(y) {
    var x = y.left;
    var T2 = x.right;
    x.right = y;
    y.left = T2;
    updateHeight(y);
    updateHeight(x);
    return x;
  }

  /**
   * Primitive Left Rotation (RR / part of LR / RL)
   *     x                  y
   *    / \                / \
   *   T1  y     ==>      x   T3
   *      / \            / \
   *     T2  T3         T1  T2
   */
  function rotateLeftRaw(x) {
    var y = x.right;
    var T2 = y.left;
    y.left = x;
    x.right = T2;
    updateHeight(x);
    updateHeight(y);
    return y;
  }

  /**
   * Non-traced fast AVL insertion (for bulk building & randomized testing)
   */
  function insertFast(node, value, stats) {
    if (!node) {
      return createNode(value);
    }
    if (stats) stats.comparisons++;
    if (value < node.data) {
      node.left = insertFast(node.left, value, stats);
    } else if (value > node.data) {
      node.right = insertFast(node.right, value, stats);
    } else {
      if (stats) stats.duplicate = true;
      return node;
    }

    updateHeight(node);
    var bf = getBalanceFactor(node);

    // LL
    if (bf > 1 && value < node.left.data) {
      if (stats) { stats.primitiveRotations++; stats.llCases++; }
      return rotateRightRaw(node);
    }
    // RR
    if (bf < -1 && value > node.right.data) {
      if (stats) { stats.primitiveRotations++; stats.rrCases++; }
      return rotateLeftRaw(node);
    }
    // LR
    if (bf > 1 && value > node.left.data) {
      if (stats) { stats.primitiveRotations += 2; stats.lrCases++; }
      node.left = rotateLeftRaw(node.left);
      return rotateRightRaw(node);
    }
    // RL
    if (bf < -1 && value < node.right.data) {
      if (stats) { stats.primitiveRotations += 2; stats.rlCases++; }
      node.right = rotateRightRaw(node.right);
      return rotateLeftRaw(node);
    }

    return node;
  }

  /**
   * Non-traced fast AVL deletion
   */
  function deleteFast(node, value, strategy, stats) {
    if (!node) return null;
    if (stats) stats.comparisons++;

    if (value < node.data) {
      node.left = deleteFast(node.left, value, strategy, stats);
    } else if (value > node.data) {
      node.right = deleteFast(node.right, value, strategy, stats);
    } else {
      if (!node.left || !node.right) {
        var temp = node.left ? node.left : node.right;
        if (stats) stats.deleted = true;
        return temp;
      } else {
        var rep = strategy === 'predecessor'
          ? findMaxNode(node.left)
          : findMinNode(node.right);
        node.data = rep.data;
        if (stats) stats.deleted = true;
        if (strategy === 'predecessor') {
          node.left = deleteFast(node.left, rep.data, strategy, stats);
        } else {
          node.right = deleteFast(node.right, rep.data, strategy, stats);
        }
      }
    }

    if (!node) return null;
    updateHeight(node);
    var bf = getBalanceFactor(node);

    // Left heavy
    if (bf > 1) {
      if (getBalanceFactor(node.left) >= 0) {
        if (stats) { stats.primitiveRotations++; stats.llCases++; }
        return rotateRightRaw(node);
      } else {
        if (stats) { stats.primitiveRotations += 2; stats.lrCases++; }
        node.left = rotateLeftRaw(node.left);
        return rotateRightRaw(node);
      }
    }
    // Right heavy
    if (bf < -1) {
      if (getBalanceFactor(node.right) <= 0) {
        if (stats) { stats.primitiveRotations++; stats.rrCases++; }
        return rotateLeftRaw(node);
      } else {
        if (stats) { stats.primitiveRotations += 2; stats.rlCases++; }
        node.right = rotateRightRaw(node.right);
        return rotateLeftRaw(node);
      }
    }

    return node;
  }

  /**
   * Compute full analytics snapshot from a tree + operation counters
   */
  function computeMetrics(root, counters) {
    var valRes = validateAVL(root);
    var totalNodes = countNodes(root);
    var leafNodes = countLeaves(root);
    var internalNodes = countInternal(root);
    var h = getHeight(root);
    var minN = findMinNode(root);
    var maxN = findMaxNode(root);
    var c = counters || {};

    return {
      rootValue: root ? root.data : null,
      totalNodes: totalNodes,
      totalEdges: totalNodes > 0 ? totalNodes - 1 : 0,
      leafNodes: leafNodes,
      internalNodes: internalNodes,
      treeHeight: h,
      maxDepth: h,
      numLevels: totalNodes > 0 ? h + 1 : 0,
      minValue: minN ? minN.data : null,
      maxValue: maxN ? maxN.data : null,
      rootBF: root ? getBalanceFactor(root) : 0,
      unbalancedCount: valRes.bfViolations.length,
      isValidAVL: valRes.isValidAVL,
      validation: valRes,
      visited: c.visited || 0,
      comparisons: c.comparisons || 0,
      primitiveRotations: c.primitiveRotations || 0,
      llCases: c.llCases || 0,
      rrCases: c.rrCases || 0,
      lrCases: c.lrCases || 0,
      rlCases: c.rlCases || 0,
      recursionDepth: c.recursionDepth || 0,
      estimatedMemoryBytes: totalNodes * 24
    };
  }

  function makeFrame(opts) {
    return {
      tree: cloneTree(opts.tree),
      phase: opts.phase || 'step',
      title: opts.title || '',
      explanation: opts.explanation || '',
      highlights: Object.assign({
        activeId: null,
        unbalancedId: null,
        pivotId: null,
        greenIds: [],
        visitedIds: [],
        pathIds: [],
        deletedIds: [],
        dimIds: [],
        nullTarget: null,
        searchArrow: null,
        rotationOverlay: null
      }, opts.highlights || {}),
      cLines: opts.cLines || { fn: 'avl', lines: [], vars: {} },
      stack: (opts.stack || []).map(function (f) { return Object.assign({}, f); }),
      queue: opts.queue ? opts.queue.slice() : null,
      traversalOutput: opts.traversalOutput ? opts.traversalOutput.slice() : null,
      memoryEvent: opts.memoryEvent || null,
      counters: Object.assign({
        visited: 0,
        comparisons: 0,
        primitiveRotations: 0,
        llCases: 0,
        rrCases: 0,
        lrCases: 0,
        rlCases: 0,
        recursionDepth: 0
      }, opts.counters || {}),
      allowTemporaryImbalance: !!opts.allowTemporaryImbalance
    };
  }

  /**
   * Traced AVL Insertion
   * Generates a complete sequence of execution snapshots from actual recursion.
   */
  function insertWithTrace(initialRoot, value) {
    var root = cloneTree(initialRoot);
    var frames = [];
    var stack = [];
    var pathIds = [];
    var visitedIds = [];
    var counters = {
      visited: 0,
      comparisons: 0,
      primitiveRotations: 0,
      llCases: 0,
      rrCases: 0,
      lrCases: 0,
      rlCases: 0,
      recursionDepth: 0
    };

    var duplicateDetected = false;

    function pushStack(fn, node, args, locals) {
      stack.push({
        fn: fn,
        nodeVal: node ? node.data : 'NULL',
        args: args,
        locals: locals || '',
        retVal: 'pending'
      });
      if (stack.length > counters.recursionDepth) {
        counters.recursionDepth = stack.length;
      }
    }

    function popStack(retVal) {
      if (stack.length > 0) {
        stack[stack.length - 1].retVal = retVal;
        stack.pop();
      }
    }

    function record(opts) {
      var merged = Object.assign({}, opts);
      merged.tree = root;
      merged.stack = stack;
      merged.counters = Object.assign({}, counters, { recursionDepth: stack.length });
      frames.push(makeFrame(merged));
    }

    record({
      phase: 'start',
      title: 'Begin AVL Insertion of ' + value,
      explanation: root
        ? 'Start at root node ' + root.data + ' and search for the BST insertion position for ' + value + '.'
        : 'Tree is currently empty. We will allocate a new root node with value ' + value + '.',
      highlights: { activeId: root ? root.id : null },
      cLines: { fn: 'insertNode', lines: [1], vars: { key: value, node: root ? root.data : 'NULL' } }
    });

    function insertRec(node, parentNode, side) {
      pushStack('insertNode', node, 'key=' + value);

      if (!node) {
        var created = createNode(value);
        if (!parentNode) {
          root = created;
        } else if (side === 'left') {
          parentNode.left = created;
        } else {
          parentNode.right = created;
        }

        record({
          phase: 'insert',
          title: 'Allocate & Insert Node ' + value,
          explanation: 'Reached NULL ' + (parentNode ? side + ' child of ' + parentNode.data : 'root') +
            '. Allocated node ' + value + ' at simulated address ' + created.addr +
            ' with height = 0 (leaf node) and BF = 0.',
          highlights: {
            activeId: created.id,
            greenIds: [created.id],
            pathIds: pathIds.concat([created.id]),
            visitedIds: visitedIds.slice()
          },
          memoryEvent: { type: 'alloc', nodeId: created.id, detail: 'malloc() -> ' + created.addr + ' (data=' + value + ', h=0)' },
          cLines: { fn: 'insertNode', lines: [2, 3], vars: { key: value, newNode: created.addr } }
        });

        popStack(created.addr);
        return created;
      }

      visitedIds.push(node.id);
      pathIds.push(node.id);
      counters.visited++;
      counters.comparisons++;

      if (value < node.data) {
        record({
          phase: 'compare',
          title: 'Compare ' + value + ' < ' + node.data + ' → Go Left',
          explanation: 'Compare ' + value + ' with current node ' + node.data + '. Since ' + value + ' < ' + node.data + ', recursively descend into the left subtree.',
          highlights: {
            activeId: node.id,
            pathIds: pathIds.slice(),
            visitedIds: visitedIds.slice(),
            searchArrow: node.left ? { fromId: node.id, toId: node.left.id, label: value + ' < ' + node.data } : null,
            nullTarget: node.left ? null : { parentId: node.id, side: 'left' }
          },
          cLines: { fn: 'insertNode', lines: [5, 6], vars: { key: value, 'node->data': node.data, branch: 'left' } }
        });
        node.left = insertRec(node.left, node, 'left');
      } else if (value > node.data) {
        record({
          phase: 'compare',
          title: 'Compare ' + value + ' > ' + node.data + ' → Go Right',
          explanation: 'Compare ' + value + ' with current node ' + node.data + '. Since ' + value + ' > ' + node.data + ', recursively descend into the right subtree.',
          highlights: {
            activeId: node.id,
            pathIds: pathIds.slice(),
            visitedIds: visitedIds.slice(),
            searchArrow: node.right ? { fromId: node.id, toId: node.right.id, label: value + ' > ' + node.data } : null,
            nullTarget: node.right ? null : { parentId: node.id, side: 'right' }
          },
          cLines: { fn: 'insertNode', lines: [7, 8], vars: { key: value, 'node->data': node.data, branch: 'right' } }
        });
        node.right = insertRec(node.right, node, 'right');
      } else {
        duplicateDetected = true;
        record({
          phase: 'error',
          title: 'Duplicate Value ' + value + ' Rejected',
          explanation: 'Node ' + value + ' already exists in the AVL tree. Standard AVL sets reject duplicates to preserve strict BST ordering (left < node < right).',
          highlights: { activeId: node.id, unbalancedId: node.id, pathIds: pathIds.slice() },
          cLines: { fn: 'insertNode', lines: [9, 10], vars: { key: value, 'node->data': node.data } }
        });
        popStack(node.addr);
        return node;
      }

      if (duplicateDetected) {
        popStack(node.addr);
        return node;
      }

      // Unwinding: Update height & compute BF
      var oldHeight = node.height;
      var lh = getHeight(node.left);
      var rh = getHeight(node.right);
      updateHeight(node);
      var bf = lh - rh;

      record({
        phase: 'height_update',
        title: 'Unwind to Node ' + node.data + ' — Update Height & Balance Factor',
        explanation: 'Height of left subtree = ' + lh + '. Height of right subtree = ' + rh + '. ' +
          'Updated height(' + node.data + ') = 1 + max(' + lh + ', ' + rh + ') = ' + node.height +
          (oldHeight !== node.height ? ' (was ' + oldHeight + ')' : ' (unchanged)') + '. ' +
          'Balance Factor = ' + lh + ' − ' + rh + ' = ' + (bf > 0 ? '+' + bf : bf) + '.',
        highlights: {
          activeId: node.id,
          unbalancedId: Math.abs(bf) > 1 ? node.id : null,
          greenIds: Math.abs(bf) <= 1 ? [node.id] : [],
          visitedIds: visitedIds.slice()
        },
        memoryEvent: { type: 'height', nodeId: node.id, detail: 'node(' + node.data + ')->height = ' + node.height + ', BF = ' + bf },
        cLines: { fn: 'insertNode', lines: [12, 13], vars: { node: node.data, lh: lh, rh: rh, height: node.height, bf: bf } },
        allowTemporaryImbalance: true
      });

      // Check 4 rotation cases
      if (bf > 1 && value < node.left.data) {
        // LL Case
        var pivotLL = node.left;
        var t2LL = pivotLL.right;
        var affectedLL = collectSubtreeIds(node, []);
        counters.llCases++;
        counters.primitiveRotations++;

        record({
          phase: 'imbalance',
          title: 'LL Imbalance Detected at Node ' + node.data + ' (BF = +' + bf + ')',
          explanation: 'Node ' + node.data + ' has Balance Factor = ' + lh + ' − ' + rh + ' = +' + bf +
            ' (> +1), and ' + value + ' < ' + pivotLL.data + ' (inserted in Left-Left subtree). ' +
            'LL Case requires a Single Right Rotation around ' + node.data + ' with pivot ' + pivotLL.data + '.',
          highlights: {
            unbalancedId: node.id,
            pivotId: pivotLL.id,
            affectedIds: affectedLL,
            rotationOverlay: {
              type: 'LL',
              label: 'LL Case → Single Right Rotation',
              unbalancedId: node.id,
              pivotId: pivotLL.id,
              t2Id: t2LL ? t2LL.id : null
            }
          },
          cLines: { fn: 'insertNode', lines: [15, 16], vars: { unbalanced: node.data, pivot: pivotLL.data, bf: '+' + bf, case: 'LL' } },
          allowTemporaryImbalance: true
        });

        var newSubLL = rotateRightRaw(node);
        if (!parentNode) root = newSubLL;
        else if (side === 'left') parentNode.left = newSubLL;
        else parentNode.right = newSubLL;

        record({
          phase: 'rotate_done',
          title: 'Completed Right Rotation — New Subtree Root: ' + newSubLL.data,
          explanation: 'Pointer reassignment complete: ' + pivotLL.data + '->right = ' + node.data + ', ' +
            node.data + '->left = ' + (t2LL ? t2LL.data : 'NULL') + '. ' +
            'Updated heights: h(' + node.data + ')=' + node.height + ', h(' + newSubLL.data + ')=' + newSubLL.height + '. Balance restored!',
          highlights: {
            greenIds: [newSubLL.id, node.id],
            pivotId: newSubLL.id,
            affectedIds: collectSubtreeIds(newSubLL, [])
          },
          memoryEvent: { type: 'ptr', nodeId: newSubLL.id, detail: 'RightRotate: ' + pivotLL.data + '->right=' + node.data + ', ' + node.data + '->left=' + (t2LL ? t2LL.data : 'NULL') },
          cLines: { fn: 'rightRotate', lines: [1, 2, 3, 4, 5, 6, 7], vars: { y: node.data, x: pivotLL.data, T2: t2LL ? t2LL.data : 'NULL' } }
        });

        popStack(newSubLL.addr);
        return newSubLL;
      }

      if (bf < -1 && value > node.right.data) {
        // RR Case
        var pivotRR = node.right;
        var t2RR = pivotRR.left;
        var affectedRR = collectSubtreeIds(node, []);
        counters.rrCases++;
        counters.primitiveRotations++;

        record({
          phase: 'imbalance',
          title: 'RR Imbalance Detected at Node ' + node.data + ' (BF = ' + bf + ')',
          explanation: 'Node ' + node.data + ' has Balance Factor = ' + lh + ' − ' + rh + ' = ' + bf +
            ' (< -1), and ' + value + ' > ' + pivotRR.data + ' (inserted in Right-Right subtree). ' +
            'RR Case requires a Single Left Rotation around ' + node.data + ' with pivot ' + pivotRR.data + '.',
          highlights: {
            unbalancedId: node.id,
            pivotId: pivotRR.id,
            affectedIds: affectedRR,
            rotationOverlay: {
              type: 'RR',
              label: 'RR Case → Single Left Rotation',
              unbalancedId: node.id,
              pivotId: pivotRR.id,
              t2Id: t2RR ? t2RR.id : null
            }
          },
          cLines: { fn: 'insertNode', lines: [18, 19], vars: { unbalanced: node.data, pivot: pivotRR.data, bf: bf, case: 'RR' } },
          allowTemporaryImbalance: true
        });

        var newSubRR = rotateLeftRaw(node);
        if (!parentNode) root = newSubRR;
        else if (side === 'left') parentNode.left = newSubRR;
        else parentNode.right = newSubRR;

        record({
          phase: 'rotate_done',
          title: 'Completed Left Rotation — New Subtree Root: ' + newSubRR.data,
          explanation: 'Pointer reassignment complete: ' + pivotRR.data + '->left = ' + node.data + ', ' +
            node.data + '->right = ' + (t2RR ? t2RR.data : 'NULL') + '. ' +
            'Updated heights: h(' + node.data + ')=' + node.height + ', h(' + newSubRR.data + ')=' + newSubRR.height + '. Balance restored!',
          highlights: {
            greenIds: [newSubRR.id, node.id],
            pivotId: newSubRR.id,
            affectedIds: collectSubtreeIds(newSubRR, [])
          },
          memoryEvent: { type: 'ptr', nodeId: newSubRR.id, detail: 'LeftRotate: ' + pivotRR.data + '->left=' + node.data + ', ' + node.data + '->right=' + (t2RR ? t2RR.data : 'NULL') },
          cLines: { fn: 'leftRotate', lines: [1, 2, 3, 4, 5, 6, 7], vars: { x: node.data, y: pivotRR.data, T2: t2RR ? t2RR.data : 'NULL' } }
        });

        popStack(newSubRR.addr);
        return newSubRR;
      }

      if (bf > 1 && value > node.left.data) {
        // LR Case
        var leftChildLR = node.left;
        var grandChildLR = leftChildLR.right;
        var affectedLR = collectSubtreeIds(node, []);
        counters.lrCases++;
        counters.primitiveRotations += 2;

        record({
          phase: 'imbalance',
          title: 'LR Imbalance Detected at Node ' + node.data + ' (BF = +' + bf + ')',
          explanation: 'Node ' + node.data + ' has Balance Factor = +' + bf + ', and ' + value + ' > ' + leftChildLR.data +
            ' (inserted in Left-Right subtree). LR Case requires two steps: ' +
            '(1) Left Rotation on left child ' + leftChildLR.data + ', then (2) Right Rotation on unbalanced ancestor ' + node.data + '.',
          highlights: {
            unbalancedId: node.id,
            pivotId: leftChildLR.id,
            activeId: grandChildLR ? grandChildLR.id : null,
            affectedIds: affectedLR,
            rotationOverlay: {
              type: 'LR-1',
              label: 'LR Step 1: Left Rotate on ' + leftChildLR.data,
              unbalancedId: node.id,
              pivotId: leftChildLR.id,
              childPivotId: grandChildLR ? grandChildLR.id : null
            }
          },
          cLines: { fn: 'insertNode', lines: [21, 22, 23], vars: { unbalanced: node.data, leftChild: leftChildLR.data, bf: '+' + bf, case: 'LR' } },
          allowTemporaryImbalance: true
        });

        node.left = rotateLeftRaw(node.left);

        record({
          phase: 'rotate_intermediate',
          title: 'LR Intermediate State — Left Rotation on ' + leftChildLR.data + ' Complete',
          explanation: 'After Left Rotation on ' + leftChildLR.data + ', node ' + node.left.data +
            ' is now the left child of ' + node.data + '. The subtree is transformed into an LL configuration ready for Right Rotation at ' + node.data + '.',
          highlights: {
            unbalancedId: node.id,
            pivotId: node.left.id,
            affectedIds: collectSubtreeIds(node, []),
            rotationOverlay: {
              type: 'LR-2',
              label: 'LR Step 2: Right Rotate on ' + node.data,
              unbalancedId: node.id,
              pivotId: node.left.id
            }
          },
          memoryEvent: { type: 'ptr', nodeId: node.left.id, detail: 'LR Step 1 LeftRotate(' + leftChildLR.data + ') -> ' + node.left.data },
          cLines: { fn: 'leftRotate', lines: [3, 4, 5, 6], vars: { x: leftChildLR.data, y: node.left.data } },
          allowTemporaryImbalance: true
        });

        var newSubLR = rotateRightRaw(node);
        if (!parentNode) root = newSubLR;
        else if (side === 'left') parentNode.left = newSubLR;
        else parentNode.right = newSubLR;

        record({
          phase: 'rotate_done',
          title: 'LR Double Rotation Complete — New Subtree Root: ' + newSubLR.data,
          explanation: 'Right Rotation on ' + node.data + ' completed! ' + newSubLR.data + ' rises as the balanced root of this subtree with children ' +
            (newSubLR.left ? newSubLR.left.data : 'NULL') + ' and ' + (newSubLR.right ? newSubLR.right.data : 'NULL') + '.',
          highlights: {
            greenIds: [newSubLR.id, node.id, leftChildLR.id],
            pivotId: newSubLR.id,
            affectedIds: collectSubtreeIds(newSubLR, [])
          },
          memoryEvent: { type: 'ptr', nodeId: newSubLR.id, detail: 'LR Step 2 RightRotate(' + node.data + ') -> ' + newSubLR.data },
          cLines: { fn: 'rightRotate', lines: [3, 4, 5, 6], vars: { y: node.data, x: newSubLR.data } }
        });

        popStack(newSubLR.addr);
        return newSubLR;
      }

      if (bf < -1 && value < node.right.data) {
        // RL Case
        var rightChildRL = node.right;
        var grandChildRL = rightChildRL.left;
        var affectedRL = collectSubtreeIds(node, []);
        counters.rlCases++;
        counters.primitiveRotations += 2;

        record({
          phase: 'imbalance',
          title: 'RL Imbalance Detected at Node ' + node.data + ' (BF = ' + bf + ')',
          explanation: 'Node ' + node.data + ' has Balance Factor = ' + bf + ', and ' + value + ' < ' + rightChildRL.data +
            ' (inserted in Right-Left subtree). RL Case requires two steps: ' +
            '(1) Right Rotation on right child ' + rightChildRL.data + ', then (2) Left Rotation on unbalanced ancestor ' + node.data + '.',
          highlights: {
            unbalancedId: node.id,
            pivotId: rightChildRL.id,
            activeId: grandChildRL ? grandChildRL.id : null,
            affectedIds: affectedRL,
            rotationOverlay: {
              type: 'RL-1',
              label: 'RL Step 1: Right Rotate on ' + rightChildRL.data,
              unbalancedId: node.id,
              pivotId: rightChildRL.id,
              childPivotId: grandChildRL ? grandChildRL.id : null
            }
          },
          cLines: { fn: 'insertNode', lines: [25, 26, 27], vars: { unbalanced: node.data, rightChild: rightChildRL.data, bf: bf, case: 'RL' } },
          allowTemporaryImbalance: true
        });

        node.right = rotateRightRaw(node.right);

        record({
          phase: 'rotate_intermediate',
          title: 'RL Intermediate State — Right Rotation on ' + rightChildRL.data + ' Complete',
          explanation: 'After Right Rotation on ' + rightChildRL.data + ', node ' + node.right.data +
            ' is now the right child of ' + node.data + '. The subtree is transformed into an RR configuration ready for Left Rotation at ' + node.data + '.',
          highlights: {
            unbalancedId: node.id,
            pivotId: node.right.id,
            affectedIds: collectSubtreeIds(node, []),
            rotationOverlay: {
              type: 'RL-2',
              label: 'RL Step 2: Left Rotate on ' + node.data,
              unbalancedId: node.id,
              pivotId: node.right.id
            }
          },
          memoryEvent: { type: 'ptr', nodeId: node.right.id, detail: 'RL Step 1 RightRotate(' + rightChildRL.data + ') -> ' + node.right.data },
          cLines: { fn: 'rightRotate', lines: [3, 4, 5, 6], vars: { y: rightChildRL.data, x: node.right.data } },
          allowTemporaryImbalance: true
        });

        var newSubRL = rotateLeftRaw(node);
        if (!parentNode) root = newSubRL;
        else if (side === 'left') parentNode.left = newSubRL;
        else parentNode.right = newSubRL;

        record({
          phase: 'rotate_done',
          title: 'RL Double Rotation Complete — New Subtree Root: ' + newSubRL.data,
          explanation: 'Left Rotation on ' + node.data + ' completed! ' + newSubRL.data + ' rises as the balanced root of this subtree with children ' +
            (newSubRL.left ? newSubRL.left.data : 'NULL') + ' and ' + (newSubRL.right ? newSubRL.right.data : 'NULL') + '.',
          highlights: {
            greenIds: [newSubRL.id, node.id, rightChildRL.id],
            pivotId: newSubRL.id,
            affectedIds: collectSubtreeIds(newSubRL, [])
          },
          memoryEvent: { type: 'ptr', nodeId: newSubRL.id, detail: 'RL Step 2 LeftRotate(' + node.data + ') -> ' + newSubRL.data },
          cLines: { fn: 'leftRotate', lines: [3, 4, 5, 6], vars: { x: node.data, y: newSubRL.data } }
        });

        popStack(newSubRL.addr);
        return newSubRL;
      }

      popStack(node.addr);
      return node;
    }

    root = insertRec(root, null, null);

    if (!duplicateDetected) {
      var valResult = validateAVL(root);
      record({
        phase: 'complete',
        title: 'AVL Insertion Complete & Validated',
        explanation: 'All recursion frames returned. Final tree contains ' + countNodes(root) +
          ' nodes, height = ' + getHeight(root) + ', AVL Validation: ' + (valResult.isValidAVL ? 'PASSED' : 'FAILED') + '.',
        highlights: { greenIds: root ? [root.id] : [] },
        cLines: { fn: 'insertNode', lines: [29], vars: { valid: valResult.isValidAVL ? 'true' : 'false' } }
      });
    }

    return {
      finalRoot: root,
      frames: frames,
      duplicate: duplicateDetected,
      counters: counters
    };
  }

  /**
   * Traced AVL Deletion
   * Supports Leaf, One-Child, Two-Children (inorder successor or predecessor),
   * child BF == 0 cases, and multiple ancestor rotations.
   */
  function deleteWithTrace(initialRoot, value, strategy) {
    strategy = strategy === 'predecessor' ? 'predecessor' : 'successor';
    var root = cloneTree(initialRoot);
    var frames = [];
    var stack = [];
    var pathIds = [];
    var visitedIds = [];
    var counters = {
      visited: 0,
      comparisons: 0,
      primitiveRotations: 0,
      llCases: 0,
      rrCases: 0,
      lrCases: 0,
      rlCases: 0,
      recursionDepth: 0
    };
    var notFound = false;

    function pushStack(fn, node, args) {
      stack.push({
        fn: fn,
        nodeVal: node ? node.data : 'NULL',
        args: args,
        locals: '',
        retVal: 'pending'
      });
      if (stack.length > counters.recursionDepth) {
        counters.recursionDepth = stack.length;
      }
    }

    function popStack(retVal) {
      if (stack.length > 0) {
        stack[stack.length - 1].retVal = retVal;
        stack.pop();
      }
    }

    function record(opts) {
      var merged = Object.assign({}, opts);
      merged.tree = root;
      merged.stack = stack;
      merged.counters = Object.assign({}, counters, { recursionDepth: stack.length });
      frames.push(makeFrame(merged));
    }

    if (!root) {
      record({
        phase: 'error',
        title: 'Cannot Delete from Empty Tree',
        explanation: 'The AVL tree is empty (root is NULL). Nothing to delete for key ' + value + '.',
        cLines: { fn: 'deleteNode', lines: [1, 2], vars: { key: value, root: 'NULL' } }
      });
      return { finalRoot: null, frames: frames, notFound: true, counters: counters };
    }

    record({
      phase: 'start',
      title: 'Begin AVL Deletion of ' + value + ' (Strategy: Inorder ' + strategy + ')',
      explanation: 'Start at root node ' + root.data + ' and search for node ' + value + '.',
      highlights: { activeId: root.id },
      cLines: { fn: 'deleteNode', lines: [1], vars: { key: value, root: root.data } }
    });

    function deleteRec(node, parentNode, side, targetKey) {
      pushStack('deleteNode', node, 'key=' + targetKey);

      if (!node) {
        notFound = true;
        record({
          phase: 'error',
          title: 'Key ' + targetKey + ' Not Found',
          explanation: 'Reached NULL pointer while searching for ' + targetKey + '. The value does not exist in this AVL tree.',
          highlights: { pathIds: pathIds.slice(), visitedIds: visitedIds.slice() },
          cLines: { fn: 'deleteNode', lines: [2], vars: { key: targetKey, node: 'NULL' } }
        });
        popStack('NULL');
        return null;
      }

      visitedIds.push(node.id);
      pathIds.push(node.id);
      counters.visited++;
      counters.comparisons++;

      if (targetKey < node.data) {
        record({
          phase: 'compare',
          title: 'Search Left: ' + targetKey + ' < ' + node.data,
          explanation: targetKey + ' < ' + node.data + ' → descend into left subtree.',
          highlights: {
            activeId: node.id,
            pathIds: pathIds.slice(),
            visitedIds: visitedIds.slice(),
            searchArrow: node.left ? { fromId: node.id, toId: node.left.id, label: targetKey + ' < ' + node.data } : null,
            nullTarget: node.left ? null : { parentId: node.id, side: 'left' }
          },
          cLines: { fn: 'deleteNode', lines: [4, 5], vars: { key: targetKey, 'root->data': node.data } }
        });
        node.left = deleteRec(node.left, node, 'left', targetKey);
      } else if (targetKey > node.data) {
        record({
          phase: 'compare',
          title: 'Search Right: ' + targetKey + ' > ' + node.data,
          explanation: targetKey + ' > ' + node.data + ' → descend into right subtree.',
          highlights: {
            activeId: node.id,
            pathIds: pathIds.slice(),
            visitedIds: visitedIds.slice(),
            searchArrow: node.right ? { fromId: node.id, toId: node.right.id, label: targetKey + ' > ' + node.data } : null,
            nullTarget: node.right ? null : { parentId: node.id, side: 'right' }
          },
          cLines: { fn: 'deleteNode', lines: [6, 7], vars: { key: targetKey, 'root->data': node.data } }
        });
        node.right = deleteRec(node.right, node, 'right', targetKey);
      } else {
        // Found target node
        if (!node.left || !node.right) {
          var child = node.left ? node.left : node.right;
          var caseLabel = !child ? 'Leaf Node (0 children)' : 'Single-Child Node (1 child: ' + child.data + ')';
          var freedAddr = node.addr;
          var freedVal = node.data;

          record({
            phase: 'delete_match',
            title: 'Found ' + freedVal + ' — ' + caseLabel,
            explanation: !child
              ? 'Node ' + freedVal + ' is a leaf. Free memory block ' + freedAddr + ' and return NULL to parent.'
              : 'Node ' + freedVal + ' has one child (' + child.data + '). Replace link with child ' + child.data + ' and free ' + freedAddr + '.',
            highlights: { deletedIds: [node.id], greenIds: child ? [child.id] : [], pathIds: pathIds.slice() },
            memoryEvent: { type: 'free', nodeId: node.id, detail: 'free(' + freedAddr + ') [data=' + freedVal + ']', freedBlock: { id: node.id, addr: freedAddr, data: freedVal } },
            cLines: { fn: 'deleteNode', lines: [9, 10, 11, 12, 13, 14, 15, 16, 17], vars: { freed: freedVal, replacement: child ? child.data : 'NULL' } },
            allowTemporaryImbalance: true
          });

          if (!parentNode) root = child;
          else if (side === 'left') parentNode.left = child;
          else parentNode.right = child;

          popStack(child ? child.addr : 'NULL');
          return child;
        } else {
          // Two children case
          var rep = strategy === 'predecessor'
            ? findMaxNode(node.left)
            : findMinNode(node.right);
          var repLabel = strategy === 'predecessor' ? 'Inorder Predecessor' : 'Inorder Successor';

          record({
            phase: 'delete_two_child',
            title: 'Found ' + node.data + ' (2 Children) — Locate ' + repLabel + ' ' + rep.data,
            explanation: 'Node ' + node.data + ' has two children (' + node.left.data + ' and ' + node.right.data + '). ' +
              'Copy ' + repLabel.toLowerCase() + ' value ' + rep.data + ' into node ' + node.data + ', then recursively delete ' + rep.data +
              ' from the ' + (strategy === 'predecessor' ? 'left' : 'right') + ' subtree.',
            highlights: { deletedIds: [node.id], pivotId: rep.id, pathIds: pathIds.slice() },
            cLines: { fn: 'deleteNode', lines: [19, 20, 21], vars: { target: node.data, replacement: rep.data } },
            allowTemporaryImbalance: true
          });

          node.data = rep.data;
          if (strategy === 'predecessor') {
            node.left = deleteRec(node.left, node, 'left', rep.data);
          } else {
            node.right = deleteRec(node.right, node, 'right', rep.data);
          }
        }
      }

      if (notFound || !node) {
        popStack(node ? node.addr : 'NULL');
        return node;
      }

      // Unwinding: Update height & check deletion-specific balance conditions
      var lh = getHeight(node.left);
      var rh = getHeight(node.right);
      var oldH = node.height;
      updateHeight(node);
      var bf = lh - rh;

      record({
        phase: 'height_update',
        title: 'Unwind to Node ' + node.data + ' — Recompute Height & BF',
        explanation: 'Left height = ' + lh + ', Right height = ' + rh + '. ' +
          'Updated height(' + node.data + ') = ' + node.height + (oldH !== node.height ? ' (was ' + oldH + ')' : '') + '. ' +
          'Balance Factor = ' + lh + ' − ' + rh + ' = ' + (bf > 0 ? '+' + bf : bf) + '.',
        highlights: {
          activeId: node.id,
          unbalancedId: Math.abs(bf) > 1 ? node.id : null,
          greenIds: Math.abs(bf) <= 1 ? [node.id] : [],
          visitedIds: visitedIds.slice()
        },
        memoryEvent: { type: 'height', nodeId: node.id, detail: 'node(' + node.data + ')->height=' + node.height + ', BF=' + bf },
        cLines: { fn: 'deleteNode', lines: [24, 25], vars: { node: node.data, lh: lh, rh: rh, height: node.height, bf: bf } },
        allowTemporaryImbalance: true
      });

      // Left-heavy imbalance (BF > 1)
      if (bf > 1) {
        var leftBF = getBalanceFactor(node.left);
        if (leftBF >= 0) {
          // Deletion LL (handles leftBF == +1 AND leftBF == 0)
          var pivotDLL = node.left;
          var t2DLL = pivotDLL.right;
          counters.llCases++;
          counters.primitiveRotations++;

          record({
            phase: 'imbalance',
            title: 'Deletion LL Case at Node ' + node.data + ' (BF = +' + bf + ', Left Child BF = ' + (leftBF > 0 ? '+' + leftBF : leftBF) + ')',
            explanation: 'Node ' + node.data + ' is left-heavy (BF = +' + bf + ') and left child ' + pivotDLL.data +
              ' has BF = ' + (leftBF >= 0 ? (leftBF > 0 ? '+' + leftBF : '0 (≥ 0)') : leftBF) +
              '. Perform Single Right Rotation at ' + node.data + '.',
            highlights: {
              unbalancedId: node.id,
              pivotId: pivotDLL.id,
              affectedIds: collectSubtreeIds(node, []),
              rotationOverlay: {
                type: 'LL',
                label: 'Deletion LL → Single Right Rotation',
                unbalancedId: node.id,
                pivotId: pivotDLL.id,
                t2Id: t2DLL ? t2DLL.id : null
              }
            },
            cLines: { fn: 'deleteNode', lines: [27, 28], vars: { unbalanced: node.data, leftBF: leftBF, case: 'LL' } },
            allowTemporaryImbalance: true
          });

          var newSubDLL = rotateRightRaw(node);
          if (!parentNode) root = newSubDLL;
          else if (side === 'left') parentNode.left = newSubDLL;
          else parentNode.right = newSubDLL;

          record({
            phase: 'rotate_done',
            title: 'Right Rotation Complete — Subtree Root: ' + newSubDLL.data,
            explanation: 'Restored local balance at ' + newSubDLL.data + '. Continue unwinding to check all ancestors up to the root.',
            highlights: { greenIds: [newSubDLL.id, node.id], pivotId: newSubDLL.id },
            memoryEvent: { type: 'ptr', nodeId: newSubDLL.id, detail: 'RightRotate(' + node.data + ') -> ' + newSubDLL.data },
            cLines: { fn: 'rightRotate', lines: [3, 4, 5, 6, 7], vars: { y: node.data, x: newSubDLL.data } },
            allowTemporaryImbalance: true
          });

          popStack(newSubDLL.addr);
          return newSubDLL;
        } else {
          // Deletion LR (leftBF < 0)
          var leftChildDLR = node.left;
          counters.lrCases++;
          counters.primitiveRotations += 2;

          record({
            phase: 'imbalance',
            title: 'Deletion LR Case at Node ' + node.data + ' (BF = +' + bf + ', Left Child BF = ' + leftBF + ')',
            explanation: 'Node ' + node.data + ' has BF = +' + bf + ' and left child ' + leftChildDLR.data + ' has BF = ' + leftBF +
              ' (< 0). Requires Left Rotation on ' + leftChildDLR.data + ' followed by Right Rotation on ' + node.data + '.',
            highlights: {
              unbalancedId: node.id,
              pivotId: leftChildDLR.id,
              affectedIds: collectSubtreeIds(node, []),
              rotationOverlay: {
                type: 'LR-1',
                label: 'Deletion LR Step 1: Left Rotate ' + leftChildDLR.data,
                unbalancedId: node.id,
                pivotId: leftChildDLR.id
              }
            },
            cLines: { fn: 'deleteNode', lines: [29, 30, 31], vars: { unbalanced: node.data, leftBF: leftBF, case: 'LR' } },
            allowTemporaryImbalance: true
          });

          node.left = rotateLeftRaw(node.left);

          record({
            phase: 'rotate_intermediate',
            title: 'Deletion LR Intermediate — Left Rotation on ' + leftChildDLR.data + ' Done',
            explanation: 'Intermediate tree ready for Right Rotation at ' + node.data + '.',
            highlights: {
              unbalancedId: node.id,
              pivotId: node.left.id,
              rotationOverlay: { type: 'LR-2', label: 'Deletion LR Step 2: Right Rotate ' + node.data, unbalancedId: node.id, pivotId: node.left.id }
            },
            cLines: { fn: 'leftRotate', lines: [3, 4, 5, 6], vars: { x: leftChildDLR.data, y: node.left.data } },
            allowTemporaryImbalance: true
          });

          var newSubDLR = rotateRightRaw(node);
          if (!parentNode) root = newSubDLR;
          else if (side === 'left') parentNode.left = newSubDLR;
          else parentNode.right = newSubDLR;

          record({
            phase: 'rotate_done',
            title: 'Deletion LR Complete — Subtree Root: ' + newSubDLR.data,
            explanation: 'Subtree rebalanced with root ' + newSubDLR.data + '. Continue checking higher ancestors.',
            highlights: { greenIds: [newSubDLR.id, node.id], pivotId: newSubDLR.id },
            cLines: { fn: 'rightRotate', lines: [3, 4, 5, 6, 7], vars: { y: node.data, x: newSubDLR.data } },
            allowTemporaryImbalance: true
          });

          popStack(newSubDLR.addr);
          return newSubDLR;
        }
      }

      // Right-heavy imbalance (BF < -1)
      if (bf < -1) {
        var rightBF = getBalanceFactor(node.right);
        if (rightBF <= 0) {
          // Deletion RR (handles rightBF == -1 AND rightBF == 0)
          var pivotDRR = node.right;
          var t2DRR = pivotDRR.left;
          counters.rrCases++;
          counters.primitiveRotations++;

          record({
            phase: 'imbalance',
            title: 'Deletion RR Case at Node ' + node.data + ' (BF = ' + bf + ', Right Child BF = ' + rightBF + ')',
            explanation: 'Node ' + node.data + ' is right-heavy (BF = ' + bf + ') and right child ' + pivotDRR.data +
              ' has BF = ' + rightBF + ' (≤ 0). Perform Single Left Rotation at ' + node.data + '.',
            highlights: {
              unbalancedId: node.id,
              pivotId: pivotDRR.id,
              affectedIds: collectSubtreeIds(node, []),
              rotationOverlay: {
                type: 'RR',
                label: 'Deletion RR → Single Left Rotation',
                unbalancedId: node.id,
                pivotId: pivotDRR.id,
                t2Id: t2DRR ? t2DRR.id : null
              }
            },
            cLines: { fn: 'deleteNode', lines: [33, 34], vars: { unbalanced: node.data, rightBF: rightBF, case: 'RR' } },
            allowTemporaryImbalance: true
          });

          var newSubDRR = rotateLeftRaw(node);
          if (!parentNode) root = newSubDRR;
          else if (side === 'left') parentNode.left = newSubDRR;
          else parentNode.right = newSubDRR;

          record({
            phase: 'rotate_done',
            title: 'Left Rotation Complete — Subtree Root: ' + newSubDRR.data,
            explanation: 'Restored local balance at ' + newSubDRR.data + '. Continue unwinding up to root.',
            highlights: { greenIds: [newSubDRR.id, node.id], pivotId: newSubDRR.id },
            cLines: { fn: 'leftRotate', lines: [3, 4, 5, 6, 7], vars: { x: node.data, y: newSubDRR.data } },
            allowTemporaryImbalance: true
          });

          popStack(newSubDRR.addr);
          return newSubDRR;
        } else {
          // Deletion RL (rightBF > 0)
          var rightChildDRL = node.right;
          counters.rlCases++;
          counters.primitiveRotations += 2;

          record({
            phase: 'imbalance',
            title: 'Deletion RL Case at Node ' + node.data + ' (BF = ' + bf + ', Right Child BF = +' + rightBF + ')',
            explanation: 'Node ' + node.data + ' has BF = ' + bf + ' and right child ' + rightChildDRL.data + ' has BF = +' + rightBF +
              ' (> 0). Requires Right Rotation on ' + rightChildDRL.data + ' followed by Left Rotation on ' + node.data + '.',
            highlights: {
              unbalancedId: node.id,
              pivotId: rightChildDRL.id,
              affectedIds: collectSubtreeIds(node, []),
              rotationOverlay: {
                type: 'RL-1',
                label: 'Deletion RL Step 1: Right Rotate ' + rightChildDRL.data,
                unbalancedId: node.id,
                pivotId: rightChildDRL.id
              }
            },
            cLines: { fn: 'deleteNode', lines: [35, 36, 37], vars: { unbalanced: node.data, rightBF: '+' + rightBF, case: 'RL' } },
            allowTemporaryImbalance: true
          });

          node.right = rotateRightRaw(node.right);

          record({
            phase: 'rotate_intermediate',
            title: 'Deletion RL Intermediate — Right Rotation on ' + rightChildDRL.data + ' Done',
            explanation: 'Intermediate tree ready for Left Rotation at ' + node.data + '.',
            highlights: {
              unbalancedId: node.id,
              pivotId: node.right.id,
              rotationOverlay: { type: 'RL-2', label: 'Deletion RL Step 2: Left Rotate ' + node.data, unbalancedId: node.id, pivotId: node.right.id }
            },
            cLines: { fn: 'rightRotate', lines: [3, 4, 5, 6], vars: { y: rightChildDRL.data, x: node.right.data } },
            allowTemporaryImbalance: true
          });

          var newSubDRL = rotateLeftRaw(node);
          if (!parentNode) root = newSubDRL;
          else if (side === 'left') parentNode.left = newSubDRL;
          else parentNode.right = newSubDRL;

          record({
            phase: 'rotate_done',
            title: 'Deletion RL Complete — Subtree Root: ' + newSubDRL.data,
            explanation: 'Subtree rebalanced with root ' + newSubDRL.data + '. Continue checking higher ancestors.',
            highlights: { greenIds: [newSubDRL.id, node.id], pivotId: newSubDRL.id },
            cLines: { fn: 'leftRotate', lines: [3, 4, 5, 6, 7], vars: { x: node.data, y: newSubDRL.data } },
            allowTemporaryImbalance: true
          });

          popStack(newSubDRL.addr);
          return newSubDRL;
        }
      }

      popStack(node.addr);
      return node;
    }

    root = deleteRec(root, null, null, value);

    if (!notFound) {
      var valResult = validateAVL(root);
      record({
        phase: 'complete',
        title: 'AVL Deletion Complete & Validated',
        explanation: 'Deleted ' + value + ' and verified every ancestor up to root. Total primitive rotations: ' +
          counters.primitiveRotations + '. AVL Validation: ' + (valResult.isValidAVL ? 'PASSED' : 'FAILED') + '.',
        highlights: { greenIds: root ? [root.id] : [] },
        cLines: { fn: 'deleteNode', lines: [39], vars: { rotations: counters.primitiveRotations, valid: valResult.isValidAVL ? 'true' : 'false' } }
      });
    }

    return {
      finalRoot: root,
      frames: frames,
      notFound: notFound,
      counters: counters
    };
  }

  /**
   * Traced AVL Search (Recursive or Iterative)
   */
  function searchWithTrace(initialRoot, value, mode) {
    mode = mode === 'iterative' ? 'iterative' : 'recursive';
    var root = cloneTree(initialRoot);
    var frames = [];
    var stack = [];
    var pathIds = [];
    var visitedIds = [];
    var allIds = collectSubtreeIds(root, []);
    var counters = { visited: 0, comparisons: 0, primitiveRotations: 0, llCases: 0, rrCases: 0, lrCases: 0, rlCases: 0, recursionDepth: 0 };

    function record(opts) {
      frames.push(makeFrame(Object.assign({}, opts, {
        tree: root,
        stack: stack,
        counters: Object.assign({}, counters, { recursionDepth: stack.length })
      })));
    }

    if (!root) {
      record({
        phase: 'not_found',
        title: 'Search Failed — Empty Tree',
        explanation: 'Root is NULL, so target ' + value + ' cannot exist in this AVL tree.',
        cLines: { fn: mode === 'recursive' ? 'searchRecursive' : 'searchIterative', lines: [1, 2], vars: { key: value, root: 'NULL' } }
      });
      return { found: false, frames: frames, path: [], comparisons: 0 };
    }

    record({
      phase: 'start',
      title: 'Begin ' + (mode === 'recursive' ? 'Recursive' : 'Iterative') + ' Search for ' + value,
      explanation: 'AVL height is O(log n), guaranteeing at most ' + (getHeight(root) + 1) + ' node comparisons.',
      highlights: { activeId: root.id },
      cLines: { fn: mode === 'recursive' ? 'searchRecursive' : 'searchIterative', lines: [1], vars: { key: value, root: root.data } }
    });

    var foundNode = null;
    var parentOfFound = null;
    var depthOfFound = 0;

    function finishFound(node, parent, depth) {
      var dimIds = allIds.filter(function (id) { return pathIds.indexOf(id) === -1; });
      record({
        phase: 'found',
        title: 'Target ' + value + ' Found! (Comparisons: ' + counters.comparisons + ')',
        explanation: 'Found ' + value + ' at depth ' + depth + ', height = ' + node.height + ', BF = ' +
          getBalanceFactor(node) + ', parent = ' + (parent ? parent.data : 'NONE (Root)') +
          ', left = ' + (node.left ? node.left.data : 'NULL') +
          ', right = ' + (node.right ? node.right.data : 'NULL') + '.',
        highlights: {
          greenIds: [node.id],
          pathIds: pathIds.slice(),
          visitedIds: visitedIds.slice(),
          dimIds: dimIds
        },
        cLines: { fn: mode === 'recursive' ? 'searchRecursive' : 'searchIterative', lines: [3], vars: { found: node.data, depth: depth, bf: getBalanceFactor(node) } }
      });
    }

    function finishNotFound(lastParent, side) {
      var dimIds = allIds.filter(function (id) { return pathIds.indexOf(id) === -1; });
      record({
        phase: 'not_found',
        title: 'Target ' + value + ' Not Found — Reached NULL',
        explanation: 'Reached NULL ' + side + ' pointer of node ' + lastParent.data + '. Since all BST ordering invariants hold, ' +
          value + ' is absent from the tree (after ' + counters.comparisons + ' comparisons).',
        highlights: {
          pathIds: pathIds.slice(),
          visitedIds: visitedIds.slice(),
          dimIds: dimIds,
          nullTarget: { parentId: lastParent.id, side: side }
        },
        cLines: { fn: mode === 'recursive' ? 'searchRecursive' : 'searchIterative', lines: [2], vars: { key: value, result: 'NULL' } }
      });
    }

    if (mode === 'recursive') {
      function searchRec(node, parent, depth) {
        stack.push({ fn: 'searchRecursive', nodeVal: node ? node.data : 'NULL', args: 'key=' + value, retVal: 'pending' });
        if (!node) {
          finishNotFound(parent, value < parent.data ? 'left' : 'right');
          stack.pop();
          return null;
        }
        visitedIds.push(node.id);
        pathIds.push(node.id);
        counters.visited++;
        counters.comparisons++;
        var dimIds = allIds.filter(function (id) {
          return pathIds.indexOf(id) === -1 && collectSubtreeIds(node, []).indexOf(id) === -1;
        });

        if (value === node.data) {
          foundNode = node;
          parentOfFound = parent;
          depthOfFound = depth;
          finishFound(node, parent, depth);
          stack.pop();
          return node;
        } else if (value < node.data) {
          record({
            phase: 'compare',
            title: value + ' < ' + node.data + ' → Move Left',
            explanation: 'Comparison #' + counters.comparisons + ': ' + value + ' < ' + node.data +
              '. Eliminate right subtree of ' + node.data + ' and move left.',
            highlights: {
              activeId: node.id,
              pathIds: pathIds.slice(),
              visitedIds: visitedIds.slice(),
              dimIds: dimIds.concat(collectSubtreeIds(node.right, [])),
              searchArrow: node.left ? { fromId: node.id, toId: node.left.id, label: value + ' < ' + node.data } : null,
              nullTarget: node.left ? null : { parentId: node.id, side: 'left' }
            },
            cLines: { fn: 'searchRecursive', lines: [4, 5], vars: { key: value, 'root->data': node.data } }
          });
          var resL = searchRec(node.left, node, depth + 1);
          stack.pop();
          return resL;
        } else {
          record({
            phase: 'compare',
            title: value + ' > ' + node.data + ' → Move Right',
            explanation: 'Comparison #' + counters.comparisons + ': ' + value + ' > ' + node.data +
              '. Eliminate left subtree of ' + node.data + ' and move right.',
            highlights: {
              activeId: node.id,
              pathIds: pathIds.slice(),
              visitedIds: visitedIds.slice(),
              dimIds: dimIds.concat(collectSubtreeIds(node.left, [])),
              searchArrow: node.right ? { fromId: node.id, toId: node.right.id, label: value + ' > ' + node.data } : null,
              nullTarget: node.right ? null : { parentId: node.id, side: 'right' }
            },
            cLines: { fn: 'searchRecursive', lines: [6, 7], vars: { key: value, 'root->data': node.data } }
          });
          var resR = searchRec(node.right, node, depth + 1);
          stack.pop();
          return resR;
        }
      }
      searchRec(root, null, 0);
    } else {
      var cur = root;
      var parent = null;
      var depth = 0;
      var eliminated = [];
      while (cur) {
        visitedIds.push(cur.id);
        pathIds.push(cur.id);
        counters.visited++;
        counters.comparisons++;
        if (value === cur.data) {
          foundNode = cur;
          parentOfFound = parent;
          depthOfFound = depth;
          finishFound(cur, parent, depth);
          break;
        } else if (value < cur.data) {
          eliminated = eliminated.concat(collectSubtreeIds(cur.right, []));
          record({
            phase: 'compare',
            title: value + ' < ' + cur.data + ' → Advance cur = cur->left',
            explanation: 'Comparison #' + counters.comparisons + ': ' + value + ' < ' + cur.data + '. Update pointer cur = cur->left.',
            highlights: {
              activeId: cur.id,
              pathIds: pathIds.slice(),
              visitedIds: visitedIds.slice(),
              dimIds: eliminated.slice(),
              searchArrow: cur.left ? { fromId: cur.id, toId: cur.left.id, label: value + ' < ' + cur.data } : null,
              nullTarget: cur.left ? null : { parentId: cur.id, side: 'left' }
            },
            cLines: { fn: 'searchIterative', lines: [4, 5], vars: { key: value, cur: cur.data } }
          });
          parent = cur;
          cur = cur.left;
        } else {
          eliminated = eliminated.concat(collectSubtreeIds(cur.left, []));
          record({
            phase: 'compare',
            title: value + ' > ' + cur.data + ' → Advance cur = cur->right',
            explanation: 'Comparison #' + counters.comparisons + ': ' + value + ' > ' + cur.data + '. Update pointer cur = cur->right.',
            highlights: {
              activeId: cur.id,
              pathIds: pathIds.slice(),
              visitedIds: visitedIds.slice(),
              dimIds: eliminated.slice(),
              searchArrow: cur.right ? { fromId: cur.id, toId: cur.right.id, label: value + ' > ' + cur.data } : null,
              nullTarget: cur.right ? null : { parentId: cur.id, side: 'right' }
            },
            cLines: { fn: 'searchIterative', lines: [6, 7], vars: { key: value, cur: cur.data } }
          });
          parent = cur;
          cur = cur.right;
        }
        depth++;
      }
      if (!foundNode && parent) {
        finishNotFound(parent, value < parent.data ? 'left' : 'right');
      }
    }

    return {
      found: !!foundNode,
      node: foundNode,
      parent: parentOfFound,
      depth: depthOfFound,
      frames: frames,
      comparisons: counters.comparisons
    };
  }

  /**
   * Traced Traversals (Inorder, Preorder, Postorder, Level-order)
   */
  function traverseWithTrace(initialRoot, order) {
    var root = cloneTree(initialRoot);
    var frames = [];
    var stack = [];
    var visitedIds = [];
    var output = [];
    var counters = { visited: 0, comparisons: 0, primitiveRotations: 0, llCases: 0, rrCases: 0, lrCases: 0, rlCases: 0, recursionDepth: 0 };

    function record(opts) {
      frames.push(makeFrame(Object.assign({}, opts, {
        tree: root,
        stack: stack,
        traversalOutput: output.slice(),
        counters: Object.assign({}, counters, { recursionDepth: stack.length })
      })));
    }

    if (!root) {
      record({
        phase: 'complete',
        title: 'Traversal on Empty Tree',
        explanation: 'The tree is empty. Traversal output is [].',
        cLines: { fn: order, lines: [1, 2], vars: { root: 'NULL' } }
      });
      return { output: [], frames: frames };
    }

    var sortedNote = order === 'inorder'
      ? ' Because every left child < parent < right child in an AVL tree, Inorder traversal always yields values in ascending sorted order.'
      : '';

    record({
      phase: 'start',
      title: 'Begin ' + order.charAt(0).toUpperCase() + order.slice(1) + ' Traversal',
      explanation: (order === 'levelorder'
        ? 'Use a FIFO queue starting with root ' + root.data + ' to visit nodes level by level.'
        : 'Start recursive ' + order + ' walk at root ' + root.data + '.') + sortedNote,
      highlights: { activeId: root.id },
      cLines: { fn: order, lines: [1], vars: { root: root.data } }
    });

    if (order === 'levelorder') {
      var q = [root];
      while (q.length > 0) {
        var cur = q.shift();
        visitedIds.push(cur.id);
        output.push(cur.data);
        counters.visited++;

        if (cur.left) q.push(cur.left);
        if (cur.right) q.push(cur.right);

        record({
          phase: 'visit',
          title: 'Dequeue & Visit ' + cur.data,
          explanation: 'Dequeue ' + cur.data + ', append to output, and enqueue its children (' +
            (cur.left ? cur.left.data : 'none') + ', ' + (cur.right ? cur.right.data : 'none') + ').',
          highlights: { activeId: cur.id, visitedIds: visitedIds.slice(), greenIds: [cur.id] },
          queue: q.map(function (n) { return n.data; }),
          cLines: { fn: 'levelorder', lines: [4, 5, 6, 7], vars: { cur: cur.data, queueSize: q.length } }
        });
      }
    } else {
      function walk(node, parent, dir) {
        stack.push({ fn: order, nodeVal: node ? node.data : 'NULL', args: 'node=' + (node ? node.data : 'NULL'), retVal: 'pending' });
        if (stack.length > counters.recursionDepth) counters.recursionDepth = stack.length;
        if (!node) {
          stack.pop();
          return;
        }

        if (order === 'preorder') {
          visitedIds.push(node.id);
          output.push(node.data);
          counters.visited++;
          record({
            phase: 'visit',
            title: 'Preorder Visit ' + node.data + ' (Root → Left → Right)',
            explanation: 'Visit root ' + node.data + ' first, then recursively traverse left and right subtrees.',
            highlights: {
              activeId: node.id,
              visitedIds: visitedIds.slice(),
              greenIds: [node.id],
              searchArrow: parent ? { fromId: parent.id, toId: node.id, label: dir } : null
            },
            cLines: { fn: 'preorder', lines: [3, 4], vars: { 'root->data': node.data } }
          });
          walk(node.left, node, 'L');
          walk(node.right, node, 'R');
        } else if (order === 'inorder') {
          record({
            phase: 'descend',
            title: 'At ' + node.data + ' — Go Left First',
            explanation: 'Inorder visits Left → Root → Right. Descend into left subtree of ' + node.data + '.',
            highlights: {
              activeId: node.id,
              visitedIds: visitedIds.slice(),
              searchArrow: node.left ? { fromId: node.id, toId: node.left.id, label: 'L' } : null
            },
            cLines: { fn: 'inorder', lines: [3], vars: { node: node.data } }
          });
          walk(node.left, node, 'L');

          visitedIds.push(node.id);
          output.push(node.data);
          counters.visited++;
          record({
            phase: 'visit',
            title: 'Inorder Visit ' + node.data + ' (Output #' + output.length + ')',
            explanation: 'Left subtree of ' + node.data + ' done. Emit ' + node.data + ' to output, then visit right subtree.',
            highlights: { activeId: node.id, visitedIds: visitedIds.slice(), greenIds: [node.id] },
            cLines: { fn: 'inorder', lines: [4, 5], vars: { 'root->data': node.data } }
          });
          walk(node.right, node, 'R');
        } else {
          record({
            phase: 'descend',
            title: 'At ' + node.data + ' — Visit Children Before Root',
            explanation: 'Postorder visits Left → Right → Root. Traverse subtrees of ' + node.data + ' first.',
            highlights: { activeId: node.id, visitedIds: visitedIds.slice() },
            cLines: { fn: 'postorder', lines: [3, 4], vars: { node: node.data } }
          });
          walk(node.left, node, 'L');
          walk(node.right, node, 'R');

          visitedIds.push(node.id);
          output.push(node.data);
          counters.visited++;
          record({
            phase: 'visit',
            title: 'Postorder Visit ' + node.data + ' (Output #' + output.length + ')',
            explanation: 'Both left and right subtrees of ' + node.data + ' finished. Emit ' + node.data + ' to output.',
            highlights: { activeId: node.id, visitedIds: visitedIds.slice(), greenIds: [node.id] },
            cLines: { fn: 'postorder', lines: [5], vars: { 'root->data': node.data } }
          });
        }

        stack.pop();
      }
      walk(root, null, '');
    }

    record({
      phase: 'complete',
      title: order.charAt(0).toUpperCase() + order.slice(1) + ' Traversal Complete',
      explanation: 'Sequence: [' + output.join(', ') + ']. Visited all ' + output.length + ' nodes in O(n) time.' + sortedNote,
      highlights: { visitedIds: visitedIds.slice() },
      cLines: { fn: order, lines: [1], vars: { count: output.length } }
    });

    return { output: output, frames: frames };
  }

  /**
   * Build tree from array of integers (silently, rejecting duplicates)
   */
  function buildFromArray(values) {
    var root = null;
    var stats = { comparisons: 0, primitiveRotations: 0, llCases: 0, rrCases: 0, lrCases: 0, rlCases: 0 };
    for (var i = 0; i < values.length; i++) {
      root = insertFast(root, values[i], stats);
    }
    return { root: root, stats: stats };
  }

  /**
   * JSON Serialization & Validation
   */
  function exportTreeJSON(root) {
    function serialize(node) {
      if (!node) return null;
      return {
        data: node.data,
        height: node.height,
        left: serialize(node.left),
        right: serialize(node.right)
      };
    }
    return JSON.stringify({
      format: 'avl-tree-visualizer-v1',
      heightConvention: 'edges (null=-1, leaf=0)',
      balanceFactorFormula: 'height(left) - height(right)',
      root: serialize(root)
    }, null, 2);
  }

  function importTreeJSON(jsonString) {
    var parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch (e) {
      return { ok: false, error: 'Invalid JSON syntax: ' + e.message };
    }

    // Support either { root: ... } or simple array [10, 20, 30]
    if (Array.isArray(parsed)) {
      var seen = new Set();
      for (var i = 0; i < parsed.length; i++) {
        if (!Number.isInteger(parsed[i])) {
          return { ok: false, error: 'Array JSON must contain only integer values.' };
        }
        if (seen.has(parsed[i])) {
          return { ok: false, error: 'Duplicate value ' + parsed[i] + ' found in imported array.' };
        }
        seen.add(parsed[i]);
      }
      return { ok: true, root: buildFromArray(parsed).root, mode: 'array' };
    }

    if (!parsed || typeof parsed !== 'object' || !('root' in parsed)) {
      return { ok: false, error: 'JSON must contain a "root" object or an array of integers.' };
    }

    var seenVals = new Set();
    function hydrate(obj) {
      if (obj === null) return null;
      if (typeof obj !== 'object' || !Number.isInteger(obj.data) || !Number.isInteger(obj.height)) {
        throw new Error('Every node must have integer "data" and "height" properties.');
      }
      if (seenVals.has(obj.data)) {
        throw new Error('Duplicate node value ' + obj.data + ' in imported tree.');
      }
      seenVals.add(obj.data);
      var node = createNode(obj.data);
      node.height = obj.height;
      node.left = hydrate(obj.left === undefined ? null : obj.left);
      node.right = hydrate(obj.right === undefined ? null : obj.right);
      return node;
    }

    var hydratedRoot;
    try {
      hydratedRoot = hydrate(parsed.root);
    } catch (err) {
      return { ok: false, error: err.message };
    }

    var validation = validateAVL(hydratedRoot);
    if (!validation.isValidAVL) {
      var details = [];
      if (!validation.isBST) details.push('BST ordering violated');
      if (!validation.heightsValid) details.push('stored heights do not match edge-based heights (null=-1, leaf=0)');
      if (!validation.balanceValid) details.push('AVL balance factor |BF| <= 1 violated');
      return { ok: false, error: 'Imported tree is not a valid AVL Tree: ' + details.join('; ') + '.' };
    }

    return { ok: true, root: hydratedRoot, mode: 'tree' };
  }

  /**
   * Ordinary Unbalanced BST Engine (for BST vs AVL Comparison Mode)
   */
  function insertPlainBST(root, value, stats) {
    if (!root) return createNode(value);
    var cur = root;
    while (cur) {
      if (stats) stats.comparisons++;
      if (value < cur.data) {
        if (!cur.left) {
          cur.left = createNode(value);
          break;
        }
        cur = cur.left;
      } else if (value > cur.data) {
        if (!cur.right) {
          cur.right = createNode(value);
          break;
        }
        cur = cur.right;
      } else {
        if (stats) stats.duplicate = true;
        return root;
      }
    }
    recomputeAllHeights(root);
    return root;
  }

  function searchPlainBST(root, value) {
    var cur = root;
    var path = [];
    var comparisons = 0;
    while (cur) {
      path.push(cur.id);
      comparisons++;
      if (value === cur.data) {
        return { found: true, node: cur, path: path, comparisons: comparisons };
      }
      cur = value < cur.data ? cur.left : cur.right;
    }
    return { found: false, node: null, path: path, comparisons: comparisons };
  }

  /**
   * Predefined Educational & Rotation Examples
   */
  var PREDEFINED_EXAMPLES = {
    empty: {
      name: 'Empty AVL Tree',
      description: 'An empty tree (root = NULL, height = -1).',
      initial: [],
      pendingOp: null
    },
    single: {
      name: 'Single-Node AVL Tree',
      description: 'Single root node 42 (height = 0, BF = 0).',
      initial: [42],
      pendingOp: null
    },
    balanced: {
      name: 'Balanced AVL Tree',
      description: 'Perfectly balanced 7-node AVL tree [40, 20, 60, 10, 30, 50, 70].',
      initial: [40, 20, 60, 10, 30, 50, 70],
      pendingOp: null
    },
    ll: {
      name: 'LL Imbalance (Insert 10)',
      description: 'Valid starting AVL [30, 20]. Inserting 10 creates BF(+2) at 30 → Single Right Rotation.',
      initial: [30, 20],
      pendingOp: { type: 'insert', value: 10 }
    },
    rr: {
      name: 'RR Imbalance (Insert 30)',
      description: 'Valid starting AVL [10, 20]. Inserting 30 creates BF(-2) at 10 → Single Left Rotation.',
      initial: [10, 20],
      pendingOp: { type: 'insert', value: 30 }
    },
    lr: {
      name: 'LR Imbalance (Insert 20)',
      description: 'Valid starting AVL [30, 10]. Inserting 20 triggers Left Rotation(10) then Right Rotation(30).',
      initial: [30, 10],
      pendingOp: { type: 'insert', value: 20 }
    },
    rl: {
      name: 'RL Imbalance (Insert 20)',
      description: 'Valid starting AVL [10, 30]. Inserting 20 triggers Right Rotation(30) then Left Rotation(10).',
      initial: [10, 30],
      pendingOp: { type: 'insert', value: 20 }
    },
    deletion_rebalance: {
      name: 'Deletion-Triggered Rebalancing (Delete 60)',
      description: 'Valid AVL [40, 20, 60, 10, 30]. Deleting 60 unbalances root 40 (BF=+2, left BF=0) → Single Right Rotation.',
      initial: [40, 20, 60, 10, 30],
      pendingOp: { type: 'delete', value: 60 }
    },
    deletion_multi: {
      name: 'Multiple Rotations During Deletion (Delete 85)',
      description: '14-node AVL tree where deleting 85 triggers two separate rotations at different ancestor heights!',
      initial: [50, 25, 75, 15, 35, 60, 85, 5, 20, 30, 40, 55, 1, 10],
      pendingOp: { type: 'delete', value: 85 }
    }
  };

  AVLApp.Engine = {
    resetNodeIdCounter: resetNodeIdCounter,
    createNode: createNode,
    cloneTree: cloneTree,
    getHeight: getHeight,
    updateHeight: updateHeight,
    getBalanceFactor: getBalanceFactor,
    recomputeAllHeights: recomputeAllHeights,
    collectSubtreeIds: collectSubtreeIds,
    findNodeById: findNodeById,
    findNodeByValue: findNodeByValue,
    findMinNode: findMinNode,
    findMaxNode: findMaxNode,
    inorder: inorder,
    preorder: preorder,
    postorder: postorder,
    levelorder: levelorder,
    getNodeDepth: getNodeDepth,
    countNodes: countNodes,
    countLeaves: countLeaves,
    countInternal: countInternal,
    inorderSuccessor: inorderSuccessor,
    inorderPredecessor: inorderPredecessor,
    lowestCommonAncestor: lowestCommonAncestor,
    kthSmallest: kthSmallest,
    kthLargest: kthLargest,
    rangeSearch: rangeSearch,
    validateAVL: validateAVL,
    rotateRightRaw: rotateRightRaw,
    rotateLeftRaw: rotateLeftRaw,
    insertFast: insertFast,
    deleteFast: deleteFast,
    computeMetrics: computeMetrics,
    insertWithTrace: insertWithTrace,
    deleteWithTrace: deleteWithTrace,
    searchWithTrace: searchWithTrace,
    traverseWithTrace: traverseWithTrace,
    buildFromArray: buildFromArray,
    exportTreeJSON: exportTreeJSON,
    importTreeJSON: importTreeJSON,
    insertPlainBST: insertPlainBST,
    searchPlainBST: searchPlainBST,
    PREDEFINED_EXAMPLES: PREDEFINED_EXAMPLES
  };
})(window);
