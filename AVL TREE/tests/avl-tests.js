/**
 * Automated AVL Tree Test Suite
 * -----------------------------
 * Run with: node tests/avl-tests.js
 */
'use strict';

const assert = require('assert');
const path = require('path');

global.window = global;
require(path.join(__dirname, '..', 'js', 'avl-engine.js'));
require(path.join(__dirname, '..', 'js', 'c-code.js'));
require(path.join(__dirname, '..', 'js', 'animation-controller.js'));

const E = global.AVLApp.Engine;
const C = global.AVLApp.CCode;
const A = global.AVLApp.Animator;

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('✔ PASS:', name);
  } catch (err) {
    console.error('✘ FAIL:', name);
    console.error(err);
    process.exitCode = 1;
  }
}

function assertValidAVLState(root, expectedValuesSorted) {
  const val = E.validateAVL(root);
  assert.strictEqual(val.noCycles, true, 'Tree must be acyclic');
  assert.strictEqual(val.isBST, true, 'Tree must satisfy BST ordering');
  assert.strictEqual(val.heightsValid, true, 'Stored heights must match edge-based heights');
  assert.strictEqual(val.balanceValid, true, 'Balance factors must be in [-1, +1]');
  assert.strictEqual(val.isValidAVL, true, 'Tree must be valid AVL');
  const ino = E.inorder(root);
  assert.deepStrictEqual(ino, expectedValuesSorted, 'Inorder traversal must match sorted expected values');
}

// 1. Empty & Single-node trees
test('Empty tree metrics and validation', () => {
  assert.strictEqual(E.getHeight(null), -1);
  assert.strictEqual(E.getBalanceFactor(null), 0);
  assertValidAVLState(null, []);
  const m = E.computeMetrics(null);
  assert.strictEqual(m.totalNodes, 0);
  assert.strictEqual(m.treeHeight, -1);
  assert.strictEqual(m.isValidAVL, true);
});

test('Single-node tree height = 0, BF = 0', () => {
  const t = E.insertWithTrace(null, 42);
  assertValidAVLState(t.finalRoot, [42]);
  assert.strictEqual(t.finalRoot.height, 0);
  assert.strictEqual(E.getBalanceFactor(t.finalRoot), 0);
});

// 2. Negative, Zero, and Duplicate rejection
test('Negative integers, zero, and duplicate rejection', () => {
  let root = null;
  const vals = [0, -10, 10, -20, -5, 5, 20];
  for (const v of vals) {
    const res = E.insertWithTrace(root, v);
    assert.strictEqual(res.duplicate, false);
    root = res.finalRoot;
  }
  assertValidAVLState(root, [-20, -10, -5, 0, 5, 10, 20]);

  const dupRes = E.insertWithTrace(root, -10);
  assert.strictEqual(dupRes.duplicate, true);
  assertValidAVLState(dupRes.finalRoot, [-20, -10, -5, 0, 5, 10, 20]);
});

// 3. All 4 Rotation Cases (3-node and nonempty intermediate T2)
test('LL Rotation (30, 20, 10)', () => {
  let r = E.buildFromArray([30, 20]).root;
  const tr = E.insertWithTrace(r, 10);
  assert.strictEqual(tr.counters.llCases, 1);
  assert.strictEqual(tr.counters.primitiveRotations, 1);
  assert.strictEqual(tr.finalRoot.data, 20);
  assertValidAVLState(tr.finalRoot, [10, 20, 30]);
});

test('RR Rotation (10, 20, 30)', () => {
  let r = E.buildFromArray([10, 20]).root;
  const tr = E.insertWithTrace(r, 30);
  assert.strictEqual(tr.counters.rrCases, 1);
  assert.strictEqual(tr.counters.primitiveRotations, 1);
  assert.strictEqual(tr.finalRoot.data, 20);
  assertValidAVLState(tr.finalRoot, [10, 20, 30]);
});

test('LR Rotation (30, 10, 20) with intermediate frame', () => {
  let r = E.buildFromArray([30, 10]).root;
  const tr = E.insertWithTrace(r, 20);
  assert.strictEqual(tr.counters.lrCases, 1);
  assert.strictEqual(tr.counters.primitiveRotations, 2);
  assert.strictEqual(tr.finalRoot.data, 20);
  const inter = tr.frames.find(f => f.phase === 'rotate_intermediate');
  assert.ok(inter, 'Must capture intermediate frame between left and right rotation');
  assertValidAVLState(tr.finalRoot, [10, 20, 30]);
});

test('RL Rotation (10, 30, 20) with intermediate frame', () => {
  let r = E.buildFromArray([10, 30]).root;
  const tr = E.insertWithTrace(r, 20);
  assert.strictEqual(tr.counters.rlCases, 1);
  assert.strictEqual(tr.counters.primitiveRotations, 2);
  assert.strictEqual(tr.finalRoot.data, 20);
  const inter = tr.frames.find(f => f.phase === 'rotate_intermediate');
  assert.ok(inter, 'Must capture intermediate frame between right and left rotation');
  assertValidAVLState(tr.finalRoot, [10, 20, 30]);
});

test('Rotations with nonempty intermediate T2 subtrees (LL, RR, LR, RL)', () => {
  // LL with T2=40
  const ll = E.insertWithTrace(E.buildFromArray([50, 30, 70, 20, 40]).root, 10);
  assert.strictEqual(ll.counters.llCases, 1);
  assert.strictEqual(ll.finalRoot.data, 30);
  assert.strictEqual(ll.finalRoot.right.left.data, 40, 'T2=40 must move to 50->left');
  assertValidAVLState(ll.finalRoot, [10, 20, 30, 40, 50, 70]);

  // RR with T2=40
  const rr = E.insertWithTrace(E.buildFromArray([30, 10, 50, 40, 60]).root, 70);
  assert.strictEqual(rr.counters.rrCases, 1);
  assert.strictEqual(rr.finalRoot.data, 50);
  assert.strictEqual(rr.finalRoot.left.right.data, 40, 'T2=40 must move to 30->right');
  assertValidAVLState(rr.finalRoot, [10, 30, 40, 50, 60, 70]);

  // LR with T1..T4 nonempty
  const lr = E.insertWithTrace(E.buildFromArray([50, 20, 80, 10, 35, 70, 90, 5, 15, 25, 40]).root, 28);
  assert.strictEqual(lr.counters.lrCases, 1);
  assert.strictEqual(lr.finalRoot.data, 35);
  assertValidAVLState(lr.finalRoot, [5, 10, 15, 20, 25, 28, 35, 40, 50, 70, 80, 90]);

  // RL with T1..T4 nonempty
  const rl = E.insertWithTrace(E.buildFromArray([50, 20, 80, 10, 30, 65, 90, 60, 70, 85, 95]).root, 62);
  assert.strictEqual(rl.counters.rlCases, 1);
  assert.strictEqual(rl.finalRoot.data, 65);
  assertValidAVLState(rl.finalRoot, [10, 20, 30, 50, 60, 62, 65, 70, 80, 85, 90, 95]);
});

// 4. Ascending & Descending sequences
test('Ascending and Descending 1..50 sequences remain AVL valid', () => {
  const asc = Array.from({ length: 50 }, (_, i) => i + 1);
  const bAsc = E.buildFromArray(asc);
  assertValidAVLState(bAsc.root, asc);
  assert.ok(E.getHeight(bAsc.root) <= 6);

  const desc = asc.slice().reverse();
  const bDesc = E.buildFromArray(desc);
  assertValidAVLState(bDesc.root, asc);
  assert.ok(E.getHeight(bDesc.root) <= 6);
});

// 5. Deletion cases (Leaf, 1-child, 2-child, Root, BF(child)==0, LL/RR/LR/RL, Multi-rotation)
test('Deletion: empty, nonexistent, single-node, leaf, 1-child, 2-child (successor & predecessor), root', () => {
  assert.strictEqual(E.deleteWithTrace(null, 10).notFound, true);
  let r = E.buildFromArray([42]).root;
  const delOnly = E.deleteWithTrace(r, 42);
  assert.strictEqual(delOnly.finalRoot, null);

  r = E.buildFromArray([40, 20, 60, 10, 30, 50, 70]).root;
  assert.strictEqual(E.deleteWithTrace(r, 999).notFound, true);

  // Two-child root deletion via successor (50) and predecessor (30)
  const dSucc = E.deleteWithTrace(r, 40, 'successor');
  assert.strictEqual(dSucc.finalRoot.data, 50);
  assertValidAVLState(dSucc.finalRoot, [10, 20, 30, 50, 60, 70]);

  const dPred = E.deleteWithTrace(r, 40, 'predecessor');
  assert.strictEqual(dPred.finalRoot.data, 30);
  assertValidAVLState(dPred.finalRoot, [10, 20, 30, 50, 60, 70]);
});

test('Deletion-triggered LL (child BF=0), RR (child BF=0), LR, RL, and Multiple Rotations', () => {
  // LL with child BF == 0
  const dLL = E.deleteWithTrace(E.buildFromArray([40, 20, 60, 10, 30]).root, 60, 'successor');
  assert.strictEqual(dLL.counters.llCases, 1);
  assertValidAVLState(dLL.finalRoot, [10, 20, 30, 40]);

  // RR with child BF == 0
  const dRR = E.deleteWithTrace(E.buildFromArray([20, 10, 40, 30, 50]).root, 10, 'successor');
  assert.strictEqual(dRR.counters.rrCases, 1);
  assertValidAVLState(dRR.finalRoot, [20, 30, 40, 50]);

  // LR on deletion
  const dLR = E.deleteWithTrace(E.buildFromArray([50, 20, 70, 10, 30, 80, 25]).root, 80, 'successor');
  assert.strictEqual(dLR.counters.lrCases, 1);
  assertValidAVLState(dLR.finalRoot, [10, 20, 25, 30, 50, 70]);

  // RL on deletion
  const dRL = E.deleteWithTrace(E.buildFromArray([40, 20, 60, 10, 50, 70, 55]).root, 10, 'successor');
  assert.strictEqual(dRL.counters.rlCases, 1);
  assertValidAVLState(dRL.finalRoot, [20, 40, 50, 55, 60, 70]);

  // Multi-rotation deletion
  const dMulti = E.deleteWithTrace(E.buildFromArray([50, 25, 75, 15, 35, 60, 85, 5, 20, 30, 40, 55, 1, 10]).root, 85, 'successor');
  assert.ok(dMulti.counters.primitiveRotations >= 2, 'Expected >= 2 rotations on multi-rotation deletion');
  assertValidAVLState(dMulti.finalRoot, [1, 5, 10, 15, 20, 25, 30, 35, 40, 50, 55, 60, 75]);
});

// 6. Search, Traversals, and Auxiliary Algorithms
test('Search (recursive & iterative), Traversals, Min/Max, Successor/Predecessor, LCA, Kth, Range', () => {
  const r = E.buildFromArray([40, 20, 60, 10, 30, 50, 70]).root;
  assert.strictEqual(E.searchWithTrace(r, 30, 'recursive').found, true);
  assert.strictEqual(E.searchWithTrace(r, 30, 'iterative').found, true);
  assert.strictEqual(E.searchWithTrace(r, 99, 'recursive').found, false);
  assert.strictEqual(E.searchWithTrace(r, 99, 'iterative').found, false);

  assert.deepStrictEqual(E.traverseWithTrace(r, 'inorder').output, [10, 20, 30, 40, 50, 60, 70]);
  assert.deepStrictEqual(E.traverseWithTrace(r, 'preorder').output, [40, 20, 10, 30, 60, 50, 70]);
  assert.deepStrictEqual(E.traverseWithTrace(r, 'postorder').output, [10, 30, 20, 50, 70, 60, 40]);
  assert.deepStrictEqual(E.traverseWithTrace(r, 'levelorder').output, [40, 20, 60, 10, 30, 50, 70]);

  assert.strictEqual(E.findMinNode(r).data, 10);
  assert.strictEqual(E.findMaxNode(r).data, 70);
  assert.strictEqual(E.getNodeDepth(r, 30), 2);
  assert.strictEqual(E.countNodes(r), 7);
  assert.strictEqual(E.countLeaves(r), 4);
  assert.strictEqual(E.countInternal(r), 3);
  assert.strictEqual(E.inorderSuccessor(r, 30), 40);
  assert.strictEqual(E.inorderPredecessor(r, 40), 30);
  assert.strictEqual(E.lowestCommonAncestor(r, 10, 30), 20);
  assert.strictEqual(E.kthSmallest(r, 3), 30);
  assert.strictEqual(E.kthLargest(r, 2), 60);
  assert.deepStrictEqual(E.rangeSearch(r, 25, 65), [30, 40, 50, 60]);
});

// 7. JSON Import/Export Validation
test('JSON Export & Strict Validation on Import', () => {
  const r = E.buildFromArray([40, 20, 60, 10, 30]).root;
  const json = E.exportTreeJSON(r);
  const imp = E.importTreeJSON(json);
  assert.strictEqual(imp.ok, true);
  assertValidAVLState(imp.root, [10, 20, 30, 40, 60]);

  // Reject unbalanced JSON
  const badJson = JSON.stringify({
    root: { data: 30, height: 2, left: { data: 20, height: 1, left: { data: 10, height: 0, left: null, right: null }, right: null }, right: null }
  });
  assert.strictEqual(E.importTreeJSON(badJson).ok, false);

  // Reject wrong stored height
  const badHeight = JSON.stringify({
    root: { data: 20, height: 5, left: { data: 10, height: 0, left: null, right: null }, right: { data: 30, height: 0, left: null, right: null } }
  });
  assert.strictEqual(E.importTreeJSON(badHeight).ok, false);
});

// 8. Animation Controller Previous Step & State Restoration
test('AnimationController Next/Prev Step restores exact snapshots', () => {
  const r = E.buildFromArray([30, 20]).root;
  const tr = E.insertWithTrace(r, 10);
  let lastSeen = null;
  const ctrl = new A.AnimationController({
    onFrame: (f, idx) => { lastSeen = { f, idx }; }
  });
  ctrl.load(tr.frames, false);
  assert.strictEqual(lastSeen.idx, 0);
  ctrl.nextStep();
  ctrl.nextStep();
  const snap2 = lastSeen.f;
  ctrl.finish();
  assert.strictEqual(lastSeen.f.tree.data, 20);
  ctrl.seekTo(2);
  assert.strictEqual(lastSeen.f.title, snap2.title);
  ctrl.prevStep();
  assert.strictEqual(lastSeen.idx, 1);
});

// 9. Predefined Examples Verification
test('All predefined examples execute cleanly and yield valid AVL trees', () => {
  for (const [key, ex] of Object.entries(E.PREDEFINED_EXAMPLES)) {
    const built = E.buildFromArray(ex.initial);
    assertValidAVLState(built.root, ex.initial.slice().sort((a, b) => a - b));
    if (ex.pendingOp) {
      const tr = ex.pendingOp.type === 'insert'
        ? E.insertWithTrace(built.root, ex.pendingOp.value)
        : E.deleteWithTrace(built.root, ex.pendingOp.value, 'successor');
      const expected = ex.pendingOp.type === 'insert'
        ? ex.initial.concat([ex.pendingOp.value]).sort((a, b) => a - b)
        : ex.initial.filter(v => v !== ex.pendingOp.value).sort((a, b) => a - b);
      assertValidAVLState(tr.finalRoot, expected);
    }
  }
});

// 10. Randomized Fuzzing (500 random insertions + deletions vs ground truth Set)
test('Randomized fuzz test: 500 mixed insertions & deletions against Set ground truth', () => {
  let root = null;
  const truth = new Set();
  // Deterministic PRNG
  let seed = 133742;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (let step = 0; step < 500; step++) {
    const val = Math.floor(rand() * 120) - 40;
    if (rand() < 0.62 || truth.size === 0) {
      const res = E.insertWithTrace(root, val);
      if (truth.has(val)) {
        assert.strictEqual(res.duplicate, true);
      } else {
        assert.strictEqual(res.duplicate, false);
        truth.add(val);
        root = res.finalRoot;
      }
    } else {
      const arr = Array.from(truth);
      const pick = rand() < 0.8 ? arr[Math.floor(rand() * arr.length)] : val;
      const strat = step % 2 === 0 ? 'successor' : 'predecessor';
      const res = E.deleteWithTrace(root, pick, strat);
      if (truth.has(pick)) {
        assert.strictEqual(res.notFound, false);
        truth.delete(pick);
        root = res.finalRoot;
      } else {
        assert.strictEqual(res.notFound, true);
      }
    }
    const sortedTruth = Array.from(truth).sort((a, b) => a - b);
    assertValidAVLState(root, sortedTruth);
  }
});

// 11. Complete C Program Export Sanity Check
test('Complete C program contains struct Node, rotations, malloc, free, and main()', () => {
  const prog = C.getCompleteCProgram();
  assert.ok(prog.includes('struct Node* rightRotate'));
  assert.ok(prog.includes('struct Node* leftRotate'));
  assert.ok(prog.includes('malloc(sizeof(struct Node))'));
  assert.ok(prog.includes('freeTree('));
  assert.ok(prog.includes('int main(void)'));
});

console.log('\nAll ' + passed + ' automated AVL tests completed.');
