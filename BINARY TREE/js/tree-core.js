/**
 * Core Binary Tree data model, Simulated Heap Allocator,
 * mathematical invariant validators, analytics calculator,
 * and structural tree operations for all 15 Binary Tree types.
 */

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class SimulatedAllocator {
  constructor(startAddr = 0x1000, stride = 0x20) {
    this.startAddr = startAddr;
    this.stride = stride;
    this.nextAddr = startAddr;
    this.nextId = 1;
    this.freed = [];
  }

  alloc(data) {
    const addr = '0x' + this.nextAddr.toString(16).toUpperCase().padStart(4, '0');
    const id = 'n' + this.nextId++;
    this.nextAddr += this.stride;
    return { id, addr, data };
  }

  recordFree(node) {
    if (!node) return;
    this.freed.unshift({
      addr: node.addr || '0x0000',
      data: node.data,
      time: new Date().toLocaleTimeString(),
    });
    if (this.freed.length > 16) this.freed.pop();
  }

  reset() {
    this.nextAddr = this.startAddr;
    this.nextId = 1;
    this.freed = [];
  }

  snapshot() {
    return {
      nextAddr: this.nextAddr,
      nextId: this.nextId,
      freed: this.freed.map((f) => ({ ...f })),
    };
  }

  restore(snap) {
    if (!snap) return;
    this.nextAddr = snap.nextAddr;
    this.nextId = snap.nextId;
    this.freed = snap.freed.map((f) => ({ ...f }));
  }
}

export function createTreeNode(allocator, data, extra = {}) {
  const meta = allocator ? allocator.alloc(data) : { id: 'n' + Math.random().toString(36).slice(2, 8), addr: '0x1000' };
  return {
    id: meta.id,
    addr: meta.addr,
    data,
    left: null,
    right: null,
    height: 0, // single node height = 0; empty child = -1
    color: extra.color || 'RED', // for Red-Black Tree
    lthread: Boolean(extra.lthread),
    rthread: Boolean(extra.rthread),
    isOp: Boolean(extra.isOp),
    evaluatedVal: extra.evaluatedVal ?? null,
    ...extra,
  };
}

/**
 * Deep clone tree structure. For threaded trees, threads are stored as target node IDs
 * in `leftThreadId` / `rightThreadId` during serialization or cloned cleanly via map.
 */
export function cloneTree(root) {
  if (!root) return null;
  const map = new Map();

  function cloneStruct(node) {
    if (!node) return null;
    const copy = {
      id: node.id,
      addr: node.addr,
      data: node.data,
      left: null,
      right: null,
      height: node.height ?? 0,
      color: node.color || 'RED',
      lthread: Boolean(node.lthread),
      rthread: Boolean(node.rthread),
      isOp: Boolean(node.isOp),
      evaluatedVal: node.evaluatedVal ?? null,
    };
    map.set(node, copy);
    if (!node.lthread) copy.left = cloneStruct(node.left);
    if (!node.rthread) copy.right = cloneStruct(node.right);
    return copy;
  }

  const newRoot = cloneStruct(root);

  function linkThreads(orig) {
    if (!orig) return;
    const copy = map.get(orig);
    if (orig.lthread && orig.left) copy.left = map.get(orig.left) || null;
    if (orig.rthread && orig.right) copy.right = map.get(orig.right) || null;
    if (!orig.lthread && orig.left) linkThreads(orig.left);
    if (!orig.rthread && orig.right) linkThreads(orig.rthread ? null : orig.right);
  }

  linkThreads(root);
  return newRoot;
}

/** Returns actual child (ignoring threads). */
export function realLeft(node) {
  return node && !node.lthread ? node.left : null;
}

export function realRight(node) {
  return node && !node.rthread ? node.right : null;
}

export function getNodeHeight(node) {
  if (!node) return -1;
  return 1 + Math.max(getNodeHeight(realLeft(node)), getNodeHeight(realRight(node)));
}

export function updateHeights(node) {
  if (!node) return -1;
  const lh = updateHeights(realLeft(node));
  const rh = updateHeights(realRight(node));
  node.height = 1 + Math.max(lh, rh);
  return node.height;
}

export function getBalanceFactor(node) {
  if (!node) return 0;
  const lh = realLeft(node) ? realLeft(node).height : -1;
  const rh = realRight(node) ? realRight(node).height : -1;
  return lh - rh;
}

export function getAllNodesBFS(root) {
  if (!root) return [];
  const res = [];
  const q = [root];
  while (q.length) {
    const curr = q.shift();
    res.push(curr);
    const l = realLeft(curr);
    const r = realRight(curr);
    if (l) q.push(l);
    if (r) q.push(r);
  }
  return res;
}

export function getInorderNodes(root) {
  const res = [];
  function walk(n) {
    if (!n) return;
    walk(realLeft(n));
    res.push(n);
    walk(realRight(n));
  }
  walk(root);
  return res;
}

export function findNodeById(root, id) {
  if (!root || !id) return null;
  const q = [root];
  while (q.length) {
    const c = q.shift();
    if (c.id === id) return c;
    if (realLeft(c)) q.push(realLeft(c));
    if (realRight(c)) q.push(realRight(c));
  }
  return null;
}

export function findNodeByValue(root, value) {
  if (!root) return null;
  const q = [root];
  while (q.length) {
    const c = q.shift();
    if (c.data === value) return c;
    if (realLeft(c)) q.push(realLeft(c));
    if (realRight(c)) q.push(realRight(c));
  }
  return null;
}

export function findParentNode(root, targetId) {
  if (!root || root.id === targetId) return null;
  const q = [root];
  while (q.length) {
    const c = q.shift();
    const l = realLeft(c);
    const r = realRight(c);
    if ((l && l.id === targetId) || (r && r.id === targetId)) return c;
    if (l) q.push(l);
    if (r) q.push(r);
  }
  return null;
}

export function findSiblingNode(root, targetId) {
  const p = findParentNode(root, targetId);
  if (!p) return null;
  const l = realLeft(p);
  const r = realRight(p);
  if (l && l.id === targetId) return r;
  if (r && r.id === targetId) return l;
  return null;
}

export function findNodeDepth(root, targetId, depth = 0) {
  if (!root) return -1;
  if (root.id === targetId) return depth;
  const ld = findNodeDepth(realLeft(root), targetId, depth + 1);
  if (ld !== -1) return ld;
  return findNodeDepth(realRight(root), targetId, depth + 1);
}

export function findAncestors(root, targetId) {
  const path = [];
  function dfs(node) {
    if (!node) return false;
    if (node.id === targetId) return true;
    if (dfs(realLeft(node)) || dfs(realRight(node))) {
      path.push(node);
      return true;
    }
    return false;
  }
  dfs(root);
  return path.reverse(); // root -> immediate parent
}

export function findDescendants(root, targetId) {
  const target = findNodeById(root, targetId);
  if (!target) return [];
  const res = [];
  function dfs(n) {
    if (!n) return;
    res.push(n);
    dfs(realLeft(n));
    dfs(realRight(n));
  }
  dfs(realLeft(target));
  dfs(realRight(target));
  return res;
}

export function findLCA(root, idA, idB) {
  if (!root) return null;
  if (root.id === idA || root.id === idB) return root;
  const left = findLCA(realLeft(root), idA, idB);
  const right = findLCA(realRight(root), idA, idB);
  if (left && right) return root;
  return left || right;
}

export function mirrorTree(root) {
  if (!root) return null;
  const copy = cloneTree(root);
  function flip(n) {
    if (!n) return;
    const tmp = n.left;
    n.left = n.right;
    n.right = tmp;
    flip(realLeft(n));
    flip(realRight(n));
  }
  flip(copy);
  updateHeights(copy);
  return copy;
}

export function compareTrees(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return (
    a.data === b.data &&
    compareTrees(realLeft(a), realLeft(b)) &&
    compareTrees(realRight(a), realRight(b))
  );
}

export function isFullBinaryTree(root) {
  if (!root) return true;
  const l = realLeft(root);
  const r = realRight(root);
  if (!l && !r) return true;
  if (l && r) return isFullBinaryTree(l) && isFullBinaryTree(r);
  return false;
}

export function isCompleteBinaryTree(root) {
  if (!root) return true;
  const q = [root];
  let sawNull = false;
  while (q.length) {
    const c = q.shift();
    if (!c) {
      sawNull = true;
    } else {
      if (sawNull) return false;
      q.push(realLeft(c));
      q.push(realRight(c));
    }
  }
  return true;
}

export function isPerfectBinaryTree(root) {
  if (!root) return true;
  let d = 0;
  let curr = root;
  while (curr) {
    d++;
    curr = realLeft(curr);
  }
  function check(node, level) {
    if (!node) return true;
    const l = realLeft(node);
    const r = realRight(node);
    if (!l && !r) return d === level + 1;
    if (!l || !r) return false;
    return check(l, level + 1) && check(r, level + 1);
  }
  return check(root, 0);
}

export function isBalancedBinaryTree(root) {
  function check(node) {
    if (!node) return { ok: true, h: -1 };
    const l = check(realLeft(node));
    if (!l.ok) return { ok: false, h: 0 };
    const r = check(realRight(node));
    if (!r.ok) return { ok: false, h: 0 };
    if (Math.abs(l.h - r.h) > 1) return { ok: false, h: 0 };
    return { ok: true, h: 1 + Math.max(l.h, r.h) };
  }
  return check(root).ok;
}

export function isSymmetricBinaryTree(root) {
  if (!root) return true;
  function mirrorEq(a, b) {
    if (!a && !b) return true;
    if (!a || !b) return false;
    return a.data === b.data && mirrorEq(realLeft(a), realRight(b)) && mirrorEq(realRight(a), realLeft(b));
  }
  return mirrorEq(realLeft(root), realRight(root));
}

export function isValidBST(root) {
  function check(node, min, max) {
    if (!node) return true;
    if (typeof node.data !== 'number') return false;
    if (node.data <= min || node.data >= max) return false;
    return check(realLeft(node), min, node.data) && check(realRight(node), node.data, max);
  }
  return check(root, -Infinity, Infinity);
}

export function isDegenerateBinaryTree(root) {
  if (!root) return true;
  let curr = root;
  while (curr) {
    const l = realLeft(curr);
    const r = realRight(curr);
    if (l && r) return false;
    curr = l || r;
  }
  return true;
}

export function isLeftSkewedBinaryTree(root) {
  let curr = root;
  while (curr) {
    if (realRight(curr)) return false;
    curr = realLeft(curr);
  }
  return true;
}

export function isRightSkewedBinaryTree(root) {
  let curr = root;
  while (curr) {
    if (realLeft(curr)) return false;
    curr = realRight(curr);
  }
  return true;
}

/**
 * Validates all 5 Red-Black Tree properties and returns detailed checklist.
 */
export function validateRedBlackTree(root) {
  const props = [
    { id: 1, label: 'Every node is RED or BLACK', ok: true, detail: 'All nodes valid' },
    { id: 2, label: 'Root is BLACK', ok: true, detail: root ? (root.color === 'BLACK' ? 'Root is BLACK' : 'Root is RED (violation)') : 'Empty tree (trivial)' },
    { id: 3, label: 'Every NIL leaf is BLACK', ok: true, detail: 'Sentinel NIL leaves are implicitly BLACK' },
    { id: 4, label: 'No two consecutive RED nodes', ok: true, detail: 'No RED-RED parent/child pair' },
    { id: 5, label: 'Equal black-height on all paths', ok: true, detail: 'Uniform black-height across all NIL paths' },
  ];

  const badNodeIds = new Set();

  if (!root) return { valid: true, props, badNodeIds, blackHeight: 0 };

  if (root.color !== 'BLACK') {
    props[1].ok = false;
    badNodeIds.add(root.id);
  }

  let expectedBH = null;
  let bhMismatch = false;
  let redRedViolation = false;
  let colorViolation = false;

  function dfs(node, bh) {
    if (!node) {
      const pathBH = bh + 1; // NIL leaf counts as 1 black
      if (expectedBH === null) expectedBH = pathBH;
      else if (expectedBH !== pathBH) bhMismatch = true;
      return;
    }
    if (node.color !== 'RED' && node.color !== 'BLACK') {
      colorViolation = true;
      badNodeIds.add(node.id);
    }
    const nextBH = bh + (node.color === 'BLACK' ? 1 : 0);
    const l = realLeft(node);
    const r = realRight(node);
    if (node.color === 'RED') {
      if ((l && l.color === 'RED') || (r && r.color === 'RED')) {
        redRedViolation = true;
        badNodeIds.add(node.id);
        if (l && l.color === 'RED') badNodeIds.add(l.id);
        if (r && r.color === 'RED') badNodeIds.add(r.id);
      }
    }
    dfs(l, nextBH);
    dfs(r, nextBH);
  }

  dfs(root, 0);

  if (colorViolation) {
    props[0].ok = false;
    props[0].detail = 'Invalid node color detected';
  }
  if (redRedViolation) {
    props[3].ok = false;
    props[3].detail = 'RED parent has RED child!';
  }
  if (bhMismatch) {
    props[4].ok = false;
    props[4].detail = 'Different black-heights along root-to-NIL paths!';
  } else if (expectedBH !== null) {
    props[4].detail = `Uniform black-height = ${expectedBH} (including NIL)`;
  }

  const bstOk = isValidBST(root);
  const valid = props.every((p) => p.ok) && bstOk;
  return { valid, bstOk, props, badNodeIds, blackHeight: expectedBH ?? 0 };
}

export function validateHeapTree(root, kind = 'min-heap') {
  if (!isCompleteBinaryTree(root)) return false;
  let ok = true;
  function check(node) {
    if (!node || !ok) return;
    const l = realLeft(node);
    const r = realRight(node);
    if (l) {
      if (kind === 'min-heap' ? node.data > l.data : node.data < l.data) ok = false;
      check(l);
    }
    if (r) {
      if (kind === 'min-heap' ? node.data > r.data : node.data < r.data) ok = false;
      check(r);
    }
  }
  check(root);
  return ok;
}

export function validateTreeInvariant(root, type) {
  switch (type) {
    case 'general':
      return { valid: true, message: 'Valid General Binary Tree' };
    case 'full':
      return {
        valid: isFullBinaryTree(root),
        message: isFullBinaryTree(root) ? 'Every node has 0 or 2 children' : 'Violation: node with 1 child found',
      };
    case 'complete':
      return {
        valid: isCompleteBinaryTree(root),
        message: isCompleteBinaryTree(root) ? 'Complete left-packed levels' : 'Violation: gap before last node',
      };
    case 'perfect':
      return {
        valid: isPerfectBinaryTree(root),
        message: isPerfectBinaryTree(root) ? 'Perfect binary tree (n = 2^(h+1) - 1)' : 'Violation: incomplete level or uneven leaf depth',
      };
    case 'balanced':
      return {
        valid: isBalancedBinaryTree(root),
        message: isBalancedBinaryTree(root) ? 'Height balanced (|BF| <= 1 everywhere)' : 'Violation: subtree height difference > 1',
      };
    case 'degenerate':
      return {
        valid: isDegenerateBinaryTree(root),
        message: isDegenerateBinaryTree(root) ? 'Degenerate chain (<= 1 child per node)' : 'Violation: node has 2 children',
      };
    case 'left-skewed':
      return {
        valid: isLeftSkewedBinaryTree(root),
        message: isLeftSkewedBinaryTree(root) ? 'Strictly Left-Skewed' : 'Violation: right child present',
      };
    case 'right-skewed':
      return {
        valid: isRightSkewedBinaryTree(root),
        message: isRightSkewedBinaryTree(root) ? 'Strictly Right-Skewed' : 'Violation: left child present',
      };
    case 'bst':
    case 'threaded':
      return {
        valid: isValidBST(root),
        message: isValidBST(root) ? 'Valid BST ordering (left < root < right)' : 'Violation: BST ordering broken',
      };
    case 'avl': {
      const ok = isValidBST(root) && isBalancedBinaryTree(root);
      return {
        valid: ok,
        message: ok ? 'Valid AVL Tree (BST + |BF| <= 1)' : 'Violation: BST or AVL balance broken',
      };
    }
    case 'rbt': {
      const res = validateRedBlackTree(root);
      return {
        valid: res.valid,
        message: res.valid ? `Valid Red-Black Tree (BH=${res.blackHeight})` : 'Red-Black invariant violation',
      };
    }
    case 'min-heap':
      return {
        valid: validateHeapTree(root, 'min-heap'),
        message: validateHeapTree(root, 'min-heap') ? 'Valid Min Heap (Complete + Parent <= Child)' : 'Min-Heap violation',
      };
    case 'max-heap':
      return {
        valid: validateHeapTree(root, 'max-heap'),
        message: validateHeapTree(root, 'max-heap') ? 'Valid Max Heap (Complete + Parent >= Child)' : 'Max-Heap violation',
      };
    case 'expression':
      return { valid: true, message: 'Valid Expression Tree' };
    default:
      return { valid: true, message: 'OK' };
  }
}

export function getNodeBytesForType(type) {
  switch (type) {
    case 'avl':
      return 32; // int data (4) + int height (4) + left* (8) + right* (8) -> padded 32B
    case 'rbt':
      return 40; // data(4)+color(4)+left*(8)+right*(8)+parent*(8) -> 32-40B
    case 'threaded':
      return 32; // data(4)+lthread(1)+rthread(1)+pad(2)+left*(8)+right*(8) -> 24-32B
    case 'min-heap':
    case 'max-heap':
      return 4; // contiguous int array: 4 bytes per element
    case 'expression':
      return 32; // token/op + pointers
    default:
      return 24; // 64-bit struct Node { int data; Node *left; Node *right; } = 4+4pad+8+8 = 24B
  }
}

export function computeAnalytics(root, type, runtimeStats = {}) {
  if (!root) {
    return {
      totalNodes: 0,
      totalEdges: 0,
      height: -1,
      maxDepth: -1,
      leafNodes: 0,
      internalNodes: 0,
      levels: 0,
      rootValue: 'NULL',
      minValue: '—',
      maxValue: '—',
      diameter: 0,
      balanceStatus: 'Balanced (Empty)',
      isBalanced: true,
      isFull: true,
      isComplete: true,
      isPerfect: true,
      isBST: true,
      comparisons: runtimeStats.comparisons ?? 0,
      rotations: runtimeStats.rotations ?? 0,
      visitedCount: runtimeStats.visitedCount ?? 0,
      nodeBytes: getNodeBytesForType(type),
      estimatedBytes: 0,
    };
  }

  let totalNodes = 0;
  let leafNodes = 0;
  let internalNodes = 0;
  let minNum = Infinity;
  let maxNum = -Infinity;
  let hasNumeric = false;
  let diameter = 0;

  function dfs(node) {
    if (!node) return -1;
    totalNodes++;
    if (typeof node.data === 'number' && Number.isFinite(node.data)) {
      hasNumeric = true;
      if (node.data < minNum) minNum = node.data;
      if (node.data > maxNum) maxNum = node.data;
    }
    const l = realLeft(node);
    const r = realRight(node);
    if (!l && !r) leafNodes++;
    else internalNodes++;

    const lh = dfs(l);
    const rh = dfs(r);
    // Longest path in edges passing through this node: (lh + 1) + (rh + 1)
    diameter = Math.max(diameter, lh + rh + 2);
    return 1 + Math.max(lh, rh);
  }

  const height = dfs(root);
  const balanced = isBalancedBinaryTree(root);
  const nodeBytes = getNodeBytesForType(type);

  return {
    totalNodes,
    totalEdges: Math.max(0, totalNodes - 1),
    height,
    maxDepth: height,
    leafNodes,
    internalNodes,
    levels: height + 1,
    rootValue: root.data,
    minValue: hasNumeric ? minNum : 'N/A',
    maxValue: hasNumeric ? maxNum : 'N/A',
    diameter,
    balanceStatus: balanced ? 'Balanced' : 'Unbalanced',
    isBalanced: balanced,
    isFull: isFullBinaryTree(root),
    isComplete: isCompleteBinaryTree(root),
    isPerfect: isPerfectBinaryTree(root),
    isBST: isValidBST(root),
    comparisons: runtimeStats.comparisons ?? 0,
    rotations: runtimeStats.rotations ?? 0,
    visitedCount: runtimeStats.visitedCount ?? 0,
    nodeBytes,
    estimatedBytes: totalNodes * nodeBytes,
  };
}

export function findInorderSuccessor(root, value) {
  const inorder = getInorderNodes(root);
  const idx = inorder.findIndex((n) => n.data === value);
  if (idx === -1 || idx === inorder.length - 1) return null;
  return inorder[idx + 1];
}

export function findInorderPredecessor(root, value) {
  const inorder = getInorderNodes(root);
  const idx = inorder.findIndex((n) => n.data === value);
  if (idx <= 0) return null;
  return inorder[idx - 1];
}

/**
 * Builds a tree from a level-order array containing numbers/strings or null placeholders.
 */
export function buildFromLevelOrder(arr, allocator) {
  if (!Array.isArray(arr) || arr.length === 0 || arr[0] === null || arr[0] === undefined) {
    return null;
  }
  const root = createTreeNode(allocator, arr[0]);
  const q = [root];
  let i = 1;
  while (q.length && i < arr.length) {
    const curr = q.shift();
    if (i < arr.length) {
      const lv = arr[i++];
      if (lv !== null && lv !== undefined) {
        curr.left = createTreeNode(allocator, lv);
        q.push(curr.left);
      }
    }
    if (i < arr.length) {
      const rv = arr[i++];
      if (rv !== null && rv !== undefined) {
        curr.right = createTreeNode(allocator, rv);
        q.push(curr.right);
      }
    }
  }
  updateHeights(root);
  return root;
}

export function serializeToLevelOrder(root) {
  if (!root) return [];
  const res = [];
  const q = [root];
  while (q.length) {
    const curr = q.shift();
    if (curr) {
      res.push(curr.data);
      q.push(realLeft(curr));
      q.push(realRight(curr));
    } else {
      res.push(null);
    }
  }
  while (res.length && res[res.length - 1] === null) res.pop();
  return res;
}

/**
 * Generates structural (non-BST/AVL/RBT/Heap) insertions with step frames.
 */
export function structuralInsertSteps(root, value, type, allocator, options = {}) {
  const steps = [];
  let working = cloneTree(root);

  const pushStep = (hl = {}, msg = '', codeLine = '', vars = {}, memEvents = []) => {
    steps.push({
      tree: cloneTree(working),
      highlights: hl,
      message: msg,
      codeLine,
      variables: vars,
      memoryEvents: memEvents,
      freedBlocks: allocator.freed.map((f) => ({ ...f })),
      comparisons: 0,
      rotations: 0,
    });
  };

  if (!working) {
    working = createTreeNode(allocator, value);
    updateHeights(working);
    pushStep(
      { [working.id]: 'found' },
      `Tree was empty. Allocated root node ${value} at ${working.addr}.`,
      'alloc_root',
      { data: value, root: working.addr },
      [{ addr: working.addr, type: 'alloc' }]
    );
    return { root: working, steps };
  }

  if (type === 'general' && options.parentId) {
    const parent = findNodeById(working, options.parentId);
    const side = options.side === 'right' ? 'right' : 'left';
    if (!parent) {
      return { error: 'Selected parent node not found.', root, steps: [] };
    }
    if (parent[side]) {
      return {
        error: `Parent ${parent.data} already has a ${side} child (${parent[side].data}). Choose an empty slot or another parent.`,
        root,
        steps: [],
      };
    }
    pushStep({ [parent.id]: 'active' }, `Selected parent node ${parent.data} (${parent.addr}). Checking ${side} pointer...`, 'visit', { parent: parent.data, side });
    const newNode = createTreeNode(allocator, value);
    parent[side] = newNode;
    updateHeights(working);
    pushStep(
      { [parent.id]: 'visited', [newNode.id]: 'found' },
      `Inserted ${value} as the ${side.toUpperCase()} child of ${parent.data}.`,
      'attach_child',
      { parent: parent.data, newNode: value, side },
      [{ addr: newNode.addr, type: 'alloc' }, { addr: parent.addr, type: 'write' }]
    );
    return { root: working, steps };
  }

  if (type === 'left-skewed') {
    let curr = working;
    while (curr.left) {
      pushStep({ [curr.id]: 'active' }, `Traversing left link at ${curr.data} -> ${curr.left.data}.`, 'visit', { curr: curr.data });
      curr = curr.left;
    }
    pushStep({ [curr.id]: 'active' }, `Reached deepest node ${curr.data} (left == NULL).`, 'check_null', { curr: curr.data });
    curr.left = createTreeNode(allocator, value);
    updateHeights(working);
    pushStep(
      { [curr.left.id]: 'found' },
      `Attached ${value} as LEFT child of ${curr.data} to preserve Left-Skewed invariant.`,
      'attach_child',
      { parent: curr.data, newNode: value },
      [{ addr: curr.left.addr, type: 'alloc' }]
    );
    return { root: working, steps };
  }

  if (type === 'right-skewed') {
    let curr = working;
    while (curr.right) {
      pushStep({ [curr.id]: 'active' }, `Traversing right link at ${curr.data} -> ${curr.right.data}.`, 'visit', { curr: curr.data });
      curr = curr.right;
    }
    pushStep({ [curr.id]: 'active' }, `Reached deepest node ${curr.data} (right == NULL).`, 'check_null', { curr: curr.data });
    curr.right = createTreeNode(allocator, value);
    updateHeights(working);
    pushStep(
      { [curr.right.id]: 'found' },
      `Attached ${value} as RIGHT child of ${curr.data} to preserve Right-Skewed invariant.`,
      'attach_child',
      { parent: curr.data, newNode: value },
      [{ addr: curr.right.addr, type: 'alloc' }]
    );
    return { root: working, steps };
  }

  if (type === 'degenerate') {
    let curr = working;
    while (curr.left || curr.right) {
      pushStep({ [curr.id]: 'active' }, `Stepping down single-child chain at ${curr.data}.`, 'visit', { curr: curr.data });
      curr = curr.left || curr.right;
    }
    const side = options.side === 'left' || options.side === 'right' ? options.side : (Math.random() < 0.5 ? 'left' : 'right');
    curr[side] = createTreeNode(allocator, value);
    updateHeights(working);
    pushStep(
      { [curr[side].id]: 'found' },
      `Attached ${value} as ${side.toUpperCase()} child of leaf ${curr.data} (1 child per internal node preserved).`,
      'attach_child',
      { parent: curr.data, newNode: value, side },
      [{ addr: curr[side].addr, type: 'alloc' }]
    );
    return { root: working, steps };
  }

  if (type === 'full') {
    // Find first leaf in level order and add a pair of children (value and value+1 or options.pairValue)
    const pairVal = Number.isInteger(options.pairValue) ? options.pairValue : value + 1;
    const q = [working];
    let targetLeaf = null;
    while (q.length) {
      const c = q.shift();
      pushStep({ [c.id]: 'active' }, `Level-order scan at ${c.data} looking for a leaf to expand with 2 children.`, 'visit', { curr: c.data });
      if (!c.left && !c.right) {
        targetLeaf = c;
        break;
      }
      if (c.left) q.push(c.left);
      if (c.right) q.push(c.right);
    }
    if (!targetLeaf) return { error: 'Could not find leaf node.', root, steps: [] };
    targetLeaf.left = createTreeNode(allocator, value);
    targetLeaf.right = createTreeNode(allocator, pairVal);
    updateHeights(working);
    pushStep(
      { [targetLeaf.id]: 'visited', [targetLeaf.left.id]: 'found', [targetLeaf.right.id]: 'found' },
      `Expanded leaf ${targetLeaf.data} with 2 children (${value}, ${pairVal}) so every node has 0 or 2 children!`,
      'attach_child',
      { parent: targetLeaf.data, left: value, right: pairVal },
      [{ addr: targetLeaf.left.addr, type: 'alloc' }, { addr: targetLeaf.right.addr, type: 'alloc' }]
    );
    return { root: working, steps };
  }

  if (type === 'balanced') {
    // Insert at shallowest node with an open child slot (BFS guarantees minimal depth delta!)
    const q = [working];
    while (q.length) {
      const c = q.shift();
      pushStep({ [c.id]: 'active' }, `Checking shallowest slot at ${c.data}...`, 'visit', { curr: c.data });
      if (!c.left) {
        c.left = createTreeNode(allocator, value);
        updateHeights(working);
        pushStep(
          { [c.left.id]: 'found' },
          `Inserted ${value} at shallowest left slot under ${c.data}, keeping |h(L)-h(R)| <= 1.`,
          'attach_child',
          { parent: c.data, newNode: value },
          [{ addr: c.left.addr, type: 'alloc' }]
        );
        return { root: working, steps };
      }
      if (!c.right) {
        c.right = createTreeNode(allocator, value);
        updateHeights(working);
        pushStep(
          { [c.right.id]: 'found' },
          `Inserted ${value} at shallowest right slot under ${c.data}, keeping |h(L)-h(R)| <= 1.`,
          'attach_child',
          { parent: c.data, newNode: value },
          [{ addr: c.right.addr, type: 'alloc' }]
        );
        return { root: working, steps };
      }
      q.push(c.left, c.right);
    }
  }

  // General (default level-order) & Complete Binary Tree
  const q = [working];
  while (q.length) {
    const c = q.shift();
    pushStep({ [c.id]: 'active' }, `BFS visiting ${c.data} looking for first open level-order slot.`, 'visit', { curr: c.data });
    if (!c.left) {
      c.left = createTreeNode(allocator, value);
      updateHeights(working);
      pushStep(
        { [c.id]: 'visited', [c.left.id]: 'found' },
        `Inserted ${value} as LEFT child of ${c.data} (first open level-order position).`,
        'attach_child',
        { parent: c.data, newNode: value },
        [{ addr: c.left.addr, type: 'alloc' }]
      );
      return { root: working, steps };
    }
    if (!c.right) {
      c.right = createTreeNode(allocator, value);
      updateHeights(working);
      pushStep(
        { [c.id]: 'visited', [c.right.id]: 'found' },
        `Inserted ${value} as RIGHT child of ${c.data} (first open level-order position).`,
        'attach_child',
        { parent: c.data, newNode: value },
        [{ addr: c.right.addr, type: 'alloc' }]
      );
      return { root: working, steps };
    }
    q.push(c.left, c.right);
  }
  return { root: working, steps };
}

/**
 * Deletes a node from structural trees while maintaining each type's invariant.
 */
export function structuralDeleteSteps(root, value, type, allocator) {
  if (!root) return { error: 'Cannot delete from an empty tree.', root, steps: [] };
  const steps = [];
  let working = cloneTree(root);

  const pushStep = (hl = {}, msg = '', codeLine = '', vars = {}, memEvents = []) => {
    steps.push({
      tree: cloneTree(working),
      highlights: hl,
      message: msg,
      codeLine,
      variables: vars,
      memoryEvents: memEvents,
      freedBlocks: allocator.freed.map((f) => ({ ...f })),
      comparisons: 0,
      rotations: 0,
    });
  };

  const q = getAllNodesBFS(working);
  const target = q.find((n) => n.data === value);
  if (!target) {
    return { error: `Value ${value} not found in tree.`, root, steps: [] };
  }

  pushStep({ [target.id]: 'delete' }, `Located target node ${value} (${target.addr}) for deletion.`, 'find_target', { target: value });

  if (type === 'full') {
    // If target is a leaf and has a sibling leaf, remove the pair of sibling leaves? Or replace target with deepest leaf pair!
    if (q.length === 1) {
      allocator.recordFree(working);
      working = null;
      pushStep({}, `Freed root ${value}. Tree is now empty.`, 'free_node', { freed: value });
      return { root: working, steps };
    }
    // Find deepest parent whose two children are both leaves, swap target value with one leaf if target isn't one of them, then prune both sibling leaves!
    const parent = findParentNode(working, target.id);
    const sib = findSiblingNode(working, target.id);
    if (!target.left && !target.right && sib && !sib.left && !sib.right && parent) {
      allocator.recordFree(target);
      allocator.recordFree(sib);
      parent.left = null;
      parent.right = null;
      updateHeights(working);
      pushStep(
        { [parent.id]: 'visited' },
        `Removed sibling leaf pair (${target.data}, ${sib.data}) under ${parent.data} to preserve the Full Binary Tree invariant (0 or 2 children).`,
        'free_node',
        { parent: parent.data }
      );
      return { root: working, steps };
    }
    // Otherwise find deepest pair of sibling leaves
    let deepParent = null;
    for (let i = q.length - 1; i >= 0; i--) {
      const p = q[i];
      if (p.left && p.right && !p.left.left && !p.left.right && !p.right.left && !p.right.right) {
        deepParent = p;
        break;
      }
    }
    if (!deepParent) return { error: 'Cannot delete while preserving Full BT invariant.', root, steps: [] };
    target.data = deepParent.right.data;
    allocator.recordFree(deepParent.left);
    allocator.recordFree(deepParent.right);
    deepParent.left = null;
    deepParent.right = null;
    updateHeights(working);
    pushStep(
      { [target.id]: 'found', [deepParent.id]: 'visited' },
      `Replaced ${value} with deepest leaf ${target.data} and pruned sibling leaf pair under ${deepParent.data} to preserve Full BT.`,
      'free_node',
      { parent: deepParent.data }
    );
    return { root: working, steps };
  }

  if (type === 'left-skewed' || type === 'right-skewed' || type === 'degenerate') {
    const parent = findParentNode(working, target.id);
    const child = target.left || target.right;
    allocator.recordFree(target);
    if (!parent) {
      working = child;
    } else if (parent.left === target) {
      parent.left = child;
    } else {
      parent.right = child;
    }
    updateHeights(working);
    pushStep(
      child ? { [child.id]: 'found' } : {},
      `Spliced out ${value} and linked ${parent ? parent.data : 'ROOT'} -> ${child ? child.data : 'NULL'}.`,
      'free_node',
      { deleted: value }
    );
    return { root: working, steps };
  }

  // General / Complete / Balanced: replace with deepest rightmost node in level-order, then delete deepest rightmost!
  if (q.length === 1) {
    allocator.recordFree(working);
    working = null;
    pushStep({}, `Freed sole root node ${value}. Tree is now empty.`, 'free_node', { deleted: value });
    return { root: working, steps };
  }

  const last = q[q.length - 1];
  pushStep(
    { [target.id]: 'delete', [last.id]: 'active' },
    `Deepest rightmost node is ${last.data} (${last.addr}). Replacing ${target.data} with ${last.data}.`,
    'replace_last',
    { target: target.data, deepest: last.data }
  );

  if (target !== last) {
    target.data = last.data;
  }
  const lastParent = findParentNode(working, last.id);
  if (lastParent) {
    if (lastParent.left === last) lastParent.left = null;
    else if (lastParent.right === last) lastParent.right = null;
  }
  allocator.recordFree(last);
  updateHeights(working);
  pushStep(
    target !== last ? { [target.id]: 'found' } : {},
    `Deleted ${value} cleanly and freed deepest node slot (${last.addr}).`,
    'free_node',
    { freedAddr: last.addr },
    [{ addr: last.addr, type: 'free' }]
  );
  return { root: working, steps };
}

/**
 * Generates a valid random tree for any of the 15 tree types.
 */
export function generateRandomValuesForType(type, count) {
  const n = Math.max(1, Math.min(31, Number(count) || 7));
  const pool = new Set();
  while (pool.size < 60) {
    pool.add(Math.floor(Math.random() * 180) - 40);
  }
  const unique = Array.from(pool);

  if (type === 'perfect') {
    // Snap count to nearest valid 2^k - 1 (1, 3, 7, 15, 31)
    const valid = [1, 3, 7, 15, 31];
    let best = 7;
    let bestDist = Infinity;
    for (const v of valid) {
      if (Math.abs(v - n) < bestDist) {
        best = v;
        bestDist = Math.abs(v - n);
      }
    }
    return unique.slice(0, best);
  }

  if (type === 'full') {
    const oddCount = n % 2 === 1 ? n : Math.max(1, n - 1);
    return unique.slice(0, oddCount);
  }

  if (type === 'left-skewed') {
    return unique.slice(0, Math.min(n, 10)).sort((a, b) => b - a);
  }
  if (type === 'right-skewed') {
    return unique.slice(0, Math.min(n, 10)).sort((a, b) => a - b);
  }

  return unique.slice(0, n);
}
