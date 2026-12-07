/**
 * traversal-tests.js
 * Comprehensive automated test suite for Tree Traversal Visualizer.
 * Run with: node tests/traversal-tests.js
 */
'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');

// Load modules in browser-equivalent order
var rootDir = path.resolve(__dirname, '..');
require(path.join(rootDir, 'js/namespace.js'));
require(path.join(rootDir, 'js/tree-engine.js'));
require(path.join(rootDir, 'js/traversal-engine.js'));
require(path.join(rootDir, 'js/c-code.js'));
require(path.join(rootDir, 'js/animation-controller.js'));
require(path.join(rootDir, 'js/expression-tree.js'));
require(path.join(rootDir, 'js/reconstruction.js'));
require(path.join(rootDir, 'js/modes.js'));

var TTV = globalThis.TreeTraversalViz;
var TE = TTV.TreeEngine;
var TR = TTV.TraversalEngine;
var EX = TTV.ExpressionTree;
var RC = TTV.Reconstruction;

var passed = 0;
var failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  [PASS] ' + name);
  } catch (err) {
    failed++;
    console.error('  [FAIL] ' + name + ': ' + err.message);
  }
}

/* Independent reference traversal functions for cross-checking */
function refInorder(n) { return n ? refInorder(n.left).concat([n.value], refInorder(n.right)) : []; }
function refPreorder(n) { return n ? [n.value].concat(refPreorder(n.left), refPreorder(n.right)) : []; }
function refPostorder(n) { return n ? refPostorder(n.left).concat(refPostorder(n.right), [n.value]) : []; }
function refRevInorder(n) { return n ? refRevInorder(n.right).concat([n.value], refRevInorder(n.left)) : []; }
function refLevelOrder(n) {
  if (!n) return [];
  var q = [n], out = [];
  while (q.length) {
    var c = q.shift();
    out.push(c.value);
    if (c.left) q.push(c.left);
    if (c.right) q.push(c.right);
  }
  return out;
}

console.log('\n=== 1. Predefined Examples & Standard Traversals ===');

test('Default example [1,2,3,4,5,6,7] matches specification outputs', function () {
  var tree = TE.PREDEFINED_EXAMPLES['default'].build();
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'inorder-rec'), [4, 2, 5, 1, 6, 3, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'inorder-iter'), [4, 2, 5, 1, 6, 3, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'preorder-rec'), [1, 2, 4, 5, 3, 6, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'preorder-iter'), [1, 2, 4, 5, 3, 6, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'postorder-rec'), [4, 5, 2, 6, 7, 3, 1]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'postorder-2stack'), [4, 5, 2, 6, 7, 3, 1]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'postorder-1stack'), [4, 5, 2, 6, 7, 3, 1]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'level-order'), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'reverse-inorder'), [7, 3, 6, 1, 5, 2, 4]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'reverse-level-order'), [4, 5, 6, 7, 2, 3, 1]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'zigzag'), [1, 3, 2, 4, 5, 6, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'morris-inorder'), [4, 2, 5, 1, 6, 3, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'morris-preorder'), [1, 2, 4, 5, 3, 6, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'boundary'), [1, 2, 4, 5, 6, 7, 3]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'vertical'), [4, 2, 1, 5, 6, 3, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'diagonal'), [1, 3, 7, 2, 5, 6, 4]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'left-view'), [1, 2, 4]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'right-view'), [1, 3, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'top-view'), [4, 2, 1, 3, 7]);
  assert.deepStrictEqual(TR.getFinalOutput(tree, 'bottom-view'), [4, 2, 6, 3, 7]);
});

test('Empty tree handles all 21 algorithms cleanly with height = -1', function () {
  var empty = TE.PREDEFINED_EXAMPLES.empty.build();
  assert.strictEqual(TE.analyzeTree(empty).height, -1);
  TTV.ALGORITHMS.forEach(function (algo) {
    assert.deepStrictEqual(TR.getFinalOutput(empty, algo.id), []);
  });
});

test('Single-node tree handles all algorithms cleanly with height = 0', function () {
  var single = TE.PREDEFINED_EXAMPLES.single.build();
  assert.strictEqual(TE.analyzeTree(single).height, 0);
  TTV.ALGORITHMS.forEach(function (algo) {
    assert.deepStrictEqual(TR.getFinalOutput(single, algo.id), [42]);
  });
});

test('Balanced BST produces sorted Inorder and descending Reverse Inorder', function () {
  var bst = TE.PREDEFINED_EXAMPLES.balanced.build();
  assert.strictEqual(TE.analyzeTree(bst).isBST, true);
  assert.deepStrictEqual(TR.getFinalOutput(bst, 'inorder-rec'), [2, 5, 7, 10, 12, 15, 20]);
  assert.deepStrictEqual(TR.getFinalOutput(bst, 'reverse-inorder'), [20, 15, 12, 10, 7, 5, 2]);
});

test('Left-skewed, Right-skewed, Complete, Perfect, Irregular, Negative & Duplicate trees', function () {
  var shapes = ['complete', 'perfect', 'left-skewed', 'right-skewed', 'irregular', 'duplicates'];
  shapes.forEach(function (key) {
    var tree = TE.PREDEFINED_EXAMPLES[key].build();
    var allNodes = TE.collectNodes(tree);
    var nCount = allNodes.length;

    assert.deepStrictEqual(TR.getFinalOutput(tree, 'inorder-rec'), refInorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'inorder-iter'), refInorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'morris-inorder'), refInorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'preorder-rec'), refPreorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'preorder-iter'), refPreorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'morris-preorder'), refPreorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'postorder-rec'), refPostorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'postorder-1stack'), refPostorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'postorder-2stack'), refPostorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'level-order'), refLevelOrder(tree));

    // Verify every standard traversal visits each unique node ID exactly once
    ['inorder-rec', 'preorder-rec', 'postorder-rec', 'level-order', 'morris-inorder'].forEach(function (algoId) {
      var steps = TR.generateSteps(tree, algoId);
      var last = steps[steps.length - 1];
      assert.strictEqual(last.visitedIds.length, nCount, key + ' ' + algoId + ' count');
      var uniq = {};
      last.visitedIds.forEach(function (id) { uniq[id] = true; });
      assert.strictEqual(Object.keys(uniq).length, nCount, key + ' ' + algoId + ' unique IDs');
    });
  });
});

test('Negative & zero values parsed and traversed accurately', function () {
  var res = TE.parseLevelOrderInput([0, -10, 15, -20, null, -5, 25]);
  assert.strictEqual(res.ok, true);
  assert.deepStrictEqual(TR.getFinalOutput(res.root, 'inorder-rec'), [-20, -10, 0, -5, 15, 25]);
});

test('Randomized tree fuzz tests (30 trees) cross-checked against references', function () {
  for (var i = 0; i < 30; i++) {
    var tree = TE.generateRandomTree(1 + (i % 18));
    var before = TE.exportToJSON(tree);

    assert.deepStrictEqual(TR.getFinalOutput(tree, 'inorder-rec'), refInorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'inorder-iter'), refInorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'morris-inorder'), refInorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'preorder-rec'), refPreorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'preorder-iter'), refPreorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'morris-preorder'), refPreorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'postorder-rec'), refPostorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'postorder-1stack'), refPostorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'postorder-2stack'), refPostorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'reverse-inorder'), refRevInorder(tree));
    assert.deepStrictEqual(TR.getFinalOutput(tree, 'level-order'), refLevelOrder(tree));

    // Verify original tree is completely unmodified (including after Morris)
    assert.strictEqual(TE.exportToJSON(tree), before);
  }
});

console.log('\n=== 2. Expression Tree & Reconstruction ===');

test('Expression Tree parses (A + B) * (C - D) and evaluates via Postorder', function () {
  var parsed = EX.parseExpressionToTree('(A + B) * (C - D)');
  assert.strictEqual(parsed.ok, true);
  var nots = EX.getNotations(parsed.root);
  assert.strictEqual(nots.prefix, '* + A B - C D');
  assert.strictEqual(nots.infix, '(A + B) * (C - D)');
  assert.strictEqual(nots.postfix, 'A B + C D - *');

  var ev = EX.evaluateExpressionTree(parsed.root, { A: 5, B: 3, C: 10, D: 4 });
  assert.strictEqual(ev.ok, true);
  assert.strictEqual(ev.result, 48);
});

test('Expression Tree handles multi-digit numbers, precedence, missing vars, and division by zero', function () {
  var p1 = EX.parseExpressionToTree('12 + 3 * (10 - 4) / 2');
  assert.strictEqual(p1.ok, true);
  var ev1 = EX.evaluateExpressionTree(p1.root, {});
  assert.strictEqual(ev1.ok, true);
  assert.strictEqual(ev1.result, 21);

  var divZero = EX.parseExpressionToTree('10 / (5 - 5)');
  assert.strictEqual(divZero.ok, true);
  assert.strictEqual(EX.evaluateExpressionTree(divZero.root, {}).ok, false);

  var missingVar = EX.parseExpressionToTree('X + 5');
  assert.strictEqual(EX.evaluateExpressionTree(missingVar.root, {}).ok, false);

  assert.strictEqual(EX.parseExpressionToTree('(A + )').ok, false);
  assert.strictEqual(EX.parseExpressionToTree('((A + B)').ok, false);
});

test('Tree Reconstruction from (Inorder + Preorder) and (Inorder + Postorder)', function () {
  var inSeq = [4, 2, 5, 1, 6, 3, 7];
  var preSeq = [1, 2, 4, 5, 3, 6, 7];
  var postSeq = [4, 5, 2, 6, 7, 3, 1];

  var r1 = RC.reconstructWithSteps(inSeq, preSeq, 'inorder-preorder');
  assert.strictEqual(r1.ok, true);
  assert.deepStrictEqual(refInorder(r1.root), inSeq);
  assert.deepStrictEqual(refPreorder(r1.root), preSeq);
  assert.deepStrictEqual(refPostorder(r1.root), postSeq);

  var r2 = RC.reconstructWithSteps(inSeq, postSeq, 'inorder-postorder');
  assert.strictEqual(r2.ok, true);
  assert.deepStrictEqual(refInorder(r2.root), inSeq);
  assert.deepStrictEqual(refPreorder(r2.root), preSeq);
  assert.deepStrictEqual(refPostorder(r2.root), postSeq);

  // Invalid traversal sequences must be rejected
  assert.strictEqual(RC.reconstructWithSteps([1, 2, 3], [1, 2], 'inorder-preorder').ok, false);
  assert.strictEqual(RC.reconstructWithSteps([1, 2, 3], [1, 4, 3], 'inorder-preorder').ok, false);
  assert.strictEqual(RC.reconstructWithSteps([3, 1, 2], [1, 2, 3], 'inorder-preorder').ok, false);
  assert.strictEqual(RC.parseSequence('1, 2, 2').ok, false);
});

console.log('\n=== 3. Animation Snapshots, Undo/Redo, JSON Import/Export, Presentation ===');

test('AnimationController Previous Step restores exact snapshot state', function () {
  var tree = TE.PREDEFINED_EXAMPLES['default'].build();
  var steps = TR.generateSteps(tree, 'inorder-rec');
  var observed = null;
  var ctrl = new TTV.AnimationController({
    onStep: function (st) { observed = st; }
  });
  ctrl.loadSteps(steps, false);

  for (var i = 0; i < 6; i++) ctrl.nextStep();
  var snapAt5 = JSON.stringify(observed);
  ctrl.nextStep();
  ctrl.nextStep();
  assert.notStrictEqual(JSON.stringify(observed), snapAt5);
  ctrl.prevStep();
  ctrl.prevStep();
  assert.strictEqual(JSON.stringify(observed), snapAt5);
});

test('TreeManager Undo / Redo and node mutations', function () {
  var mgr = new TE.TreeManager();
  var initialJSON = TE.exportToJSON(mgr.root);
  var ins = mgr.insertChild('n4', 'left', 99);
  assert.strictEqual(ins.ok, true);
  assert.notStrictEqual(TE.exportToJSON(mgr.root), initialJSON);
  assert.strictEqual(mgr.undo(), true);
  assert.strictEqual(TE.exportToJSON(mgr.root), initialJSON);
  assert.strictEqual(mgr.redo(), true);
  assert.ok(TE.collectNodes(mgr.root).some(function (x) { return x.node.value === 99; }));
});

test('JSON Import/Export roundtrip and invalid structure rejection', function () {
  var tree = TE.PREDEFINED_EXAMPLES.irregular.build();
  var json = TE.exportToJSON(tree);
  var imp = TE.importFromJSON(json);
  assert.strictEqual(imp.ok, true);
  assert.strictEqual(TE.exportToJSON(imp.root), json);

  // Reject malformed JSON
  assert.strictEqual(TE.importFromJSON('{bad json').ok, false);
  // Reject missing fields
  assert.strictEqual(TE.importFromJSON('{"format":"ttv-binary-tree-v1"}').ok, false);
  // Reject cycle
  var cyclic = JSON.stringify({
    format: 'ttv-binary-tree-v1',
    rootId: 'n1',
    nodes: {
      n1: { id: 'n1', value: 1, left: 'n2', right: null },
      n2: { id: 'n2', value: 2, left: 'n1', right: null }
    }
  });
  assert.strictEqual(TE.importFromJSON(cyclic).ok, false);
  // Reject dangling ref
  var dangling = JSON.stringify({
    format: 'ttv-binary-tree-v1',
    rootId: 'n1',
    nodes: { n1: { id: 'n1', value: 1, left: 'n99', right: null } }
  });
  assert.strictEqual(TE.importFromJSON(dangling).ok, false);
});

test('All 18 Presentation Slides and C Code snippets are valid', function () {
  assert.strictEqual(TTV.Modes.PRESENTATION_SLIDES.length, 18);
  TTV.Modes.PRESENTATION_SLIDES.forEach(function (s, idx) {
    assert.ok(s.title && s.notes, 'Slide ' + (idx + 1) + ' has title and notes');
    assert.ok(TTV.CCode.SNIPPETS[s.cKey], 'Slide ' + (idx + 1) + ' cKey exists: ' + s.cKey);
  });
  var tree = TE.PREDEFINED_EXAMPLES['default'].build();
  var prog = TTV.CCode.buildCompleteCProgram('morris_inorder', tree);
  assert.ok(prog.indexOf('struct Node') !== -1 && prog.indexOf('freeTree(root);') !== -1);
});

console.log('\n----------------------------------------');
console.log('Summary: ' + passed + ' passed, ' + failed + ' failed.');
if (failed > 0) process.exit(1);
