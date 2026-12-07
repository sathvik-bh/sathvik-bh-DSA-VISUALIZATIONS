import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SimulatedAllocator,
  buildFromLevelOrder,
  compareTrees,
  computeAnalytics,
  findLCA,
  isBalancedBinaryTree,
  isCompleteBinaryTree,
  isDegenerateBinaryTree,
  isFullBinaryTree,
  isLeftSkewedBinaryTree,
  isPerfectBinaryTree,
  isRightSkewedBinaryTree,
  isSymmetricBinaryTree,
  isValidBST,
  mirrorTree,
  structuralDeleteSteps,
  structuralInsertSteps,
  validateHeapTree,
  validateRedBlackTree,
} from '../js/tree-core.js';
import { computeAllTraversals, generateTraversalSteps } from '../js/algorithms/traversals.js';
import {
  avlDeleteSteps,
  avlInsertSteps,
  bstDeleteSteps,
  bstInsertSteps,
  bstSearchSteps,
  rbtDeleteSteps,
  rbtInsertSteps,
} from '../js/algorithms/bst-avl-rbt.js';
import {
  heapBuildSteps,
  heapExtractRootSteps,
  heapInsertSteps,
  heapSortSteps,
} from '../js/algorithms/heap.js';
import { buildExpressionTreeSteps, evaluateExpressionSteps } from '../js/algorithms/expression.js';
import { applyThreading, threadedInorderSteps } from '../js/algorithms/threaded.js';
import {
  reconstructFromInPostSteps,
  reconstructFromInPreSteps,
  reconstructFromLevelOrderSteps,
} from '../js/algorithms/reconstruction.js';
import { computeTreeLayout } from '../js/layout-engine.js';
import { runSequenceComparison } from '../js/comparison.js';

test('Height convention & analytics on empty and single-node trees', () => {
  const emptyStats = computeAnalytics(null, 'bst');
  assert.equal(emptyStats.height, -1);
  assert.equal(emptyStats.maxDepth, -1);
  assert.equal(emptyStats.totalNodes, 0);
  assert.equal(emptyStats.totalEdges, 0);

  const alloc = new SimulatedAllocator();
  const single = bstInsertSteps(null, 42, alloc).root;
  const sStats = computeAnalytics(single, 'bst');
  assert.equal(sStats.height, 0);
  assert.equal(sStats.totalNodes, 1);
  assert.equal(sStats.totalEdges, 0);
  assert.equal(sStats.leafNodes, 1);
  assert.equal(sStats.internalNodes, 0);
});

test('Structural binary tree invariants (Full, Complete, Perfect, Balanced, Skewed, Degenerate)', () => {
  const alloc = new SimulatedAllocator();

  // Full binary tree: insert pairs
  let fullRoot = structuralInsertSteps(null, 10, 'full', alloc).root;
  fullRoot = structuralInsertSteps(fullRoot, 20, 'full', alloc, { pairValue: 30 }).root;
  fullRoot = structuralInsertSteps(fullRoot, 40, 'full', alloc, { pairValue: 50 }).root;
  assert.equal(isFullBinaryTree(fullRoot), true);

  // Complete binary tree
  let compRoot = null;
  for (const v of [1, 2, 3, 4, 5, 6]) {
    compRoot = structuralInsertSteps(compRoot, v, 'complete', alloc).root;
  }
  assert.equal(isCompleteBinaryTree(compRoot), true);
  assert.equal(isPerfectBinaryTree(compRoot), false);

  // Perfect binary tree (7 nodes)
  const perfRoot = buildFromLevelOrder([1, 2, 3, 4, 5, 6, 7], alloc);
  assert.equal(isPerfectBinaryTree(perfRoot), true);
  assert.equal(isFullBinaryTree(perfRoot), true);
  assert.equal(isCompleteBinaryTree(perfRoot), true);
  assert.equal(isBalancedBinaryTree(perfRoot), true);

  // Left-Skewed & Right-Skewed
  let leftRoot = null;
  let rightRoot = null;
  for (const v of [50, 40, 30, 20, 10]) {
    leftRoot = structuralInsertSteps(leftRoot, v, 'left-skewed', alloc).root;
    rightRoot = structuralInsertSteps(rightRoot, v, 'right-skewed', alloc).root;
  }
  assert.equal(isLeftSkewedBinaryTree(leftRoot), true);
  assert.equal(isRightSkewedBinaryTree(rightRoot), true);
  assert.equal(isDegenerateBinaryTree(leftRoot), true);
  assert.equal(isBalancedBinaryTree(leftRoot), false);

  // Mirroring left-skewed yields right-skewed
  const mirroredLeft = mirrorTree(leftRoot);
  assert.equal(isRightSkewedBinaryTree(mirroredLeft), true);
  assert.equal(compareTrees(leftRoot, mirroredLeft), false);

  // Symmetric tree
  const sym = buildFromLevelOrder([1, 2, 2, 3, 4, 4, 3], alloc);
  assert.equal(isSymmetricBinaryTree(sym), true);
});

test('BST insertion, duplicates, negative/large values, search, LCA, and all 3 deletion cases', () => {
  const alloc = new SimulatedAllocator();
  let root = null;
  for (const v of [50, -30, 7000, -50, 40, 60, 8000, 35, 45]) {
    const r = bstInsertSteps(root, v, alloc);
    assert.equal(r.error, undefined);
    root = r.root;
  }
  assert.equal(isValidBST(root), true);

  // Duplicate rejected
  const dup = bstInsertSteps(root, -30, alloc);
  assert.ok(dup.error);

  // Search hit & miss
  assert.equal(bstSearchSteps(root, 35).found, true);
  assert.equal(bstSearchSteps(root, 999).found, false);

  // Case 1: Leaf deletion (45)
  root = bstDeleteSteps(root, 45, alloc).root;
  assert.equal(isValidBST(root), true);
  assert.equal(bstSearchSteps(root, 45).found, false);

  // Case 2: Single-child deletion (40 now has only left child 35)
  root = bstDeleteSteps(root, 40, alloc).root;
  assert.equal(isValidBST(root), true);
  assert.equal(bstSearchSteps(root, 35).found, true);

  // Case 3: Two-children & Root deletion (50)
  root = bstDeleteSteps(root, 50, alloc, 'successor').root;
  assert.equal(isValidBST(root), true);
  assert.equal(bstSearchSteps(root, 50).found, false);

  // LCA check
  const n1 = bstSearchSteps(root, -50).node;
  const n2 = bstSearchSteps(root, 35).node;
  const lca = findLCA(root, n1.id, n2.id);
  assert.equal(lca.data, -30);
});

test('AVL Tree all 4 rotations (LL, RR, LR, RL) and deletion rebalancing', () => {
  const alloc = new SimulatedAllocator();

  // LL
  let ll = null;
  for (const v of [30, 20, 10]) ll = avlInsertSteps(ll, v, alloc).root;
  assert.equal(ll.data, 20);
  assert.equal(isBalancedBinaryTree(ll), true);

  // RR
  let rr = null;
  for (const v of [10, 20, 30]) rr = avlInsertSteps(rr, v, alloc).root;
  assert.equal(rr.data, 20);
  assert.equal(isBalancedBinaryTree(rr), true);

  // LR
  let lr = null;
  for (const v of [30, 10, 20]) lr = avlInsertSteps(lr, v, alloc).root;
  assert.equal(lr.data, 20);
  assert.equal(isBalancedBinaryTree(lr), true);

  // RL
  let rl = null;
  for (const v of [10, 30, 20]) rl = avlInsertSteps(rl, v, alloc).root;
  assert.equal(rl.data, 20);
  assert.equal(isBalancedBinaryTree(rl), true);

  // Sorted 1..25 insertion & deletions preserve AVL height & BST invariant
  let big = null;
  for (let i = 1; i <= 25; i++) big = avlInsertSteps(big, i, alloc).root;
  assert.equal(isValidBST(big), true);
  assert.equal(isBalancedBinaryTree(big), true);
  assert.ok(computeAnalytics(big, 'avl').height <= 5);

  for (let i = 1; i <= 15; i += 2) {
    big = avlDeleteSteps(big, i, alloc).root;
    assert.equal(isValidBST(big), true);
    assert.equal(isBalancedBinaryTree(big), true);
  }
});

test('Red-Black Tree insert & delete preserve all 5 invariants across sequences', () => {
  const alloc = new SimulatedAllocator();
  let root = null;
  const keys = [11, 2, 14, 1, 7, 15, 5, 8, 4, 20, 25, 30, 12, 6, 3];
  for (const k of keys) {
    root = rbtInsertSteps(root, k, alloc).root;
    const check = validateRedBlackTree(root);
    assert.equal(check.valid, true, `RBT invalid after inserting ${k}`);
  }
  for (const k of [1, 14, 11, 7, 15, 2, 20, 5, 8]) {
    root = rbtDeleteSteps(root, k, alloc).root;
    const check = validateRedBlackTree(root);
    assert.equal(check.valid, true, `RBT invalid after deleting ${k}`);
  }
});

test('Min Heap & Max Heap operations and Heap Sort', () => {
  const alloc = new SimulatedAllocator();
  let minArr = [];
  let minRoot = null;
  for (const v of [42, 18, 7, 29, 3, 55, 12, 7]) {
    const r = heapInsertSteps(minArr, v, 'min-heap', alloc);
    minArr = r.array;
    minRoot = r.root;
  }
  assert.equal(minArr[0], 3);
  assert.equal(validateHeapTree(minRoot, 'min-heap'), true);

  const ext = heapExtractRootSteps(minArr, 'min-heap', alloc);
  assert.equal(ext.extracted, 3);
  assert.equal(ext.array[0], 7);
  assert.equal(validateHeapTree(ext.root, 'min-heap'), true);

  // Max Heap Build & Heap Sort
  const built = heapBuildSteps([14, 65, 22, 88, 39, 5, 71, 47], 'max-heap', alloc);
  assert.equal(built.array[0], 88);
  assert.equal(validateHeapTree(built.root, 'max-heap'), true);

  const sortedRes = heapSortSteps(built.array, 'max-heap', alloc);
  assert.deepEqual(sortedRes.sorted, [5, 14, 22, 39, 47, 65, 71, 88]);
});

test('All 6 traversals (Recursive + Iterative) match expected outputs', () => {
  const alloc = new SimulatedAllocator();
  let root = null;
  for (const v of [40, 20, 60, 10, 30, 50, 70]) {
    root = bstInsertSteps(root, v, alloc).root;
  }
  const all = computeAllTraversals(root);
  assert.deepEqual(all.inorder, [10, 20, 30, 40, 50, 60, 70]);
  assert.deepEqual(all.preorder, [40, 20, 10, 30, 60, 50, 70]);
  assert.deepEqual(all.postorder, [10, 30, 20, 50, 70, 60, 40]);
  assert.deepEqual(all.level, [40, 20, 60, 10, 30, 50, 70]);
  assert.deepEqual(all.reverseLevel, [10, 30, 50, 70, 20, 60, 40]);
  assert.deepEqual(all.zigzag, [40, 60, 20, 10, 30, 50, 70]);

  // Verify iterative step outputs match recursive
  for (const kind of ['inorder', 'preorder', 'postorder']) {
    const rec = generateTraversalSteps(root, kind, 'recursive');
    const iter = generateTraversalSteps(root, kind, 'iterative');
    assert.deepEqual(iter.output, rec.output);
  }
});

test('Threaded Binary Tree stackless inorder matches sorted BST inorder', () => {
  const alloc = new SimulatedAllocator();
  let root = null;
  for (const v of [50, 30, 70, 20, 40, 60, 80]) {
    root = bstInsertSteps(root, v, alloc).root;
  }
  applyThreading(root, 'double');
  const res = threadedInorderSteps(root, 'double');
  assert.deepEqual(res.output, [20, 30, 40, 50, 60, 70, 80]);
});

test('Expression Tree parsing, evaluation, variables, and division-by-zero rejection', () => {
  const alloc = new SimulatedAllocator();
  const built = buildExpressionTreeSteps('(3 + 5) * (10 - 2)', 'infix', alloc);
  assert.equal(built.error, undefined);
  assert.equal(built.notations.postfix, '3 5 + 10 2 - *');
  assert.equal(built.notations.prefix, '* + 3 5 - 10 2');
  const evalOk = evaluateExpressionSteps(built.root);
  assert.equal(evalOk.result, 64);

  // Variables
  const varTree = buildExpressionTreeSteps('a + b * c ^ 2', 'infix', alloc);
  const evalVar = evaluateExpressionSteps(varTree.root, { a: 4, b: 3, c: 2 });
  assert.equal(evalVar.result, 16);

  // Division by zero
  const divZeroTree = buildExpressionTreeSteps('10 / (5 - 5)', 'infix', alloc);
  const evalDivZero = evaluateExpressionSteps(divZeroTree.root);
  assert.ok(evalDivZero.error);

  // Malformed syntax
  const bad = buildExpressionTreeSteps('(3 + * 5)', 'infix', alloc);
  assert.ok(bad.error);
});

test('Tree reconstruction from Inorder+Preorder, Inorder+Postorder, and Level-Order', () => {
  const alloc = new SimulatedAllocator();
  const ino = [10, 20, 30, 40, 50, 60, 70];
  const pre = [40, 20, 10, 30, 60, 50, 70];
  const post = [10, 30, 20, 50, 70, 60, 40];

  const r1 = reconstructFromInPreSteps(ino, pre, alloc);
  const r2 = reconstructFromInPostSteps(ino, post, alloc);
  assert.equal(compareTrees(r1.root, r2.root), true);

  const r3 = reconstructFromLevelOrderSteps([40, 20, 60, 10, 30, 50, 70], alloc);
  assert.equal(compareTrees(r1.root, r3.root), true);

  // Invalid duplicate check
  const bad = reconstructFromInPreSteps([10, 10], [10, 10], alloc);
  assert.ok(bad.error);
});

test('Layout engine avoids node coordinate collisions & sequence comparison reports real counts', () => {
  const alloc = new SimulatedAllocator();
  let root = null;
  for (let i = 1; i <= 20; i++) root = avlInsertSteps(root, i, alloc).root;
  const layout = computeTreeLayout(root);
  const seen = new Set();
  for (const n of layout.nodes) {
    const key = `${Math.round(n.x)}:${Math.round(n.y)}`;
    assert.equal(seen.has(key), false, `Overlap at ${key}`);
    seen.add(key);
  }

  const cmp = runSequenceComparison([10, 20, 30, 40, 50, 60, 70]);
  const bst = cmp.results.find((r) => r.key === 'bst');
  const avl = cmp.results.find((r) => r.key === 'avl');
  assert.equal(bst.height, 6);
  assert.equal(avl.height, 2);
  assert.ok(avl.rotations > 0);
});
