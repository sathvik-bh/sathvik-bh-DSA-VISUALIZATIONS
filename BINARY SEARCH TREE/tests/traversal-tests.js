/**
 * tests/traversal-tests.js
 * Comprehensive automated Node.js test suite for the BST Traversal Visualizer.
 * Run: node tests/traversal-tests.js
 */
'use strict';

var assert = require('assert');
var path = require('path');

var bstMod = require(path.join(__dirname, '..', 'js', 'bst-engine.js'));
var cMod = require(path.join(__dirname, '..', 'js', 'c-code.js'));
var travMod = require(path.join(__dirname, '..', 'js', 'traversal-engine.js'));
var AnimCtrl = require(path.join(__dirname, '..', 'js', 'animation-controller.js'));
var reconMod = require(path.join(__dirname, '..', 'js', 'reconstruction.js'));
var modesMod = require(path.join(__dirname, '..', 'js', 'modes.js'));

var BSTree = bstMod.BSTree;
var PREDEFINED_EXAMPLES = bstMod.PREDEFINED_EXAMPLES;
var TraversalEngine = travMod;
var reconstructBST = reconMod.reconstructBST;

var passed = 0;
var failed = 0;

function test(name, fn) {
    try {
        fn();
        passed++;
        console.log('  [PASS] ' + name);
    } catch (err) {
        failed++;
        console.error('  [FAIL] ' + name + ' -> ' + err.message);
    }
}

function isAscending(arr) {
    for (var i = 1; i < arr.length; i++) {
        if (arr[i] <= arr[i - 1]) return false;
    }
    return true;
}

function isDescending(arr) {
    for (var i = 1; i < arr.length; i++) {
        if (arr[i] >= arr[i - 1]) return false;
    }
    return true;
}

function sameMultiset(a, b) {
    if (a.length !== b.length) return false;
    var sa = a.slice().sort(function (x, y) { return x - y; });
    var sb = b.slice().sort(function (x, y) { return x - y; });
    return JSON.stringify(sa) === JSON.stringify(sb);
}

console.log('\n=== BST Traversal Visualizer Automated Test Suite ===\n');

test('Default 7-node BST produces exact expected outputs for all fundamental & reverse traversals', function () {
    var tree = new BSTree();
    tree.loadDefault(false);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'inorder_recursive'), [20, 30, 40, 50, 60, 70, 80]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'inorder_iterative'), [20, 30, 40, 50, 60, 70, 80]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'preorder_recursive'), [50, 30, 20, 40, 70, 60, 80]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'preorder_iterative'), [50, 30, 20, 40, 70, 60, 80]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'postorder_recursive'), [20, 40, 30, 60, 80, 70, 50]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'postorder_one_stack'), [20, 40, 30, 60, 80, 70, 50]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'postorder_two_stack'), [20, 40, 30, 60, 80, 70, 50]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'level_order'), [50, 30, 70, 20, 40, 60, 80]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'reverse_inorder'), [80, 70, 60, 50, 40, 30, 20]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'reverse_level_order'), [20, 40, 60, 80, 30, 70, 50]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'zigzag'), [50, 70, 30, 20, 40, 60, 80]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'morris_inorder'), [20, 30, 40, 50, 60, 70, 80]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'morris_preorder'), [50, 30, 20, 40, 70, 60, 80]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'boundary'), [50, 30, 20, 40, 60, 80, 70]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'vertical_order'), [20, 30, 50, 40, 60, 70, 80]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'range_inorder', { rangeMin: 30, rangeMax: 65 }), [30, 40, 50, 60]);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'tree_destruction'), [20, 40, 30, 60, 80, 70, 50]);
});

test('Empty BST handles all 17 traversal algorithms safely with [] output and height -1', function () {
    var tree = new BSTree();
    var m = tree.getMetrics();
    assert.strictEqual(m.totalNodes, 0);
    assert.strictEqual(m.height, -1);
    assert.strictEqual(m.levels, 0);

    TraversalEngine.CATALOG.forEach(function (entry) {
        var out = TraversalEngine.runAlgorithmValues(tree.root, entry.id);
        assert.deepStrictEqual(out, [], 'Expected [] for empty tree on ' + entry.id);
    });
});

test('Single-node BST reports height 0 and visits [42] across all traversals', function () {
    var tree = new BSTree();
    tree.insert(42, false);
    var m = tree.getMetrics();
    assert.strictEqual(m.totalNodes, 1);
    assert.strictEqual(m.height, 0);
    assert.strictEqual(m.levels, 1);
    assert.strictEqual(m.leafNodes, 1);

    TraversalEngine.CATALOG.forEach(function (entry) {
        var opts = entry.id === 'range_inorder' ? { rangeMin: 0, rangeMax: 100 } : {};
        var out = TraversalEngine.runAlgorithmValues(tree.root, entry.id, opts);
        assert.deepStrictEqual(out, [42], 'Expected [42] on ' + entry.id);
    });
});

test('Negative integers and zero are supported and duplicates are rejected', function () {
    var tree = new BSTree();
    var batch = tree.insertMany('0, -25, 15, -50, -5, 10, 0, -25', false);
    assert.deepStrictEqual(batch.inserted, [0, -25, 15, -50, -5, 10]);
    assert.strictEqual(batch.rejected.length, 2);

    var dup = tree.insert(0, false);
    assert.strictEqual(dup.ok, false);
    assert.strictEqual(dup.duplicate, true);
    assert.ok(dup.error.toLowerCase().indexOf('duplicate') !== -1);

    var inorder = TraversalEngine.runAlgorithmValues(tree.root, 'inorder_recursive');
    assert.deepStrictEqual(inorder, [-50, -25, -5, 0, 10, 15]);
});

test('BST deletion preserves global ordering across leaf, single-child, and two-child cases', function () {
    var tree = new BSTree();
    tree.loadDefault(false);
    assert.strictEqual(tree.delete(20, false).ok, true); // leaf
    assert.strictEqual(tree.delete(30, false).ok, true); // single child (40)
    assert.strictEqual(tree.delete(50, false).ok, true); // two children (root)
    assert.strictEqual(BSTree.validateStructure(tree.root).valid, true);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'inorder_recursive'), [40, 60, 70, 80]);
    assert.strictEqual(tree.delete(999, false).ok, false);
});

test('Balanced, Left-Skewed, and Right-Skewed BST generators maintain invariants & expected heights', function () {
    var bal = new BSTree();
    bal.generate('balanced', 7, 10, 70);
    assert.strictEqual(bal.getMetrics().height, 2);
    assert.strictEqual(bal.getMetrics().isValidBST, true);

    var left = new BSTree();
    left.generate('left-skewed', 7, 1, 50);
    assert.strictEqual(left.getMetrics().height, 6);
    assert.strictEqual(left.getMetrics().isValidBST, true);

    var right = new BSTree();
    right.generate('right-skewed', 7, 1, 50);
    assert.strictEqual(right.getMetrics().height, 6);
    assert.strictEqual(right.getMetrics().isValidBST, true);
});

test('Randomized BST fuzz suite (30 random trees): equivalence, sorting, uniqueness, and Morris pointer restoration', function () {
    var fullVisitAlgos = [
        'inorder_recursive', 'inorder_iterative',
        'preorder_recursive', 'preorder_iterative',
        'postorder_recursive', 'postorder_one_stack', 'postorder_two_stack',
        'level_order', 'reverse_inorder', 'reverse_level_order',
        'zigzag', 'morris_inorder', 'morris_preorder', 'vertical_order'
    ];

    for (var trial = 0; trial < 30; trial++) {
        var tree = new BSTree();
        var n = 2 + (trial % 18);
        tree.generate('random', n, -100, 100);
        var beforeJson = JSON.stringify(tree.exportJSON().tree);
        var expectedSet = tree.insertionOrder.slice();

        var inRec = TraversalEngine.runAlgorithmValues(tree.root, 'inorder_recursive');
        assert.strictEqual(isAscending(inRec), true, 'Inorder not sorted on trial ' + trial);
        assert.strictEqual(sameMultiset(inRec, expectedSet), true);

        var revIn = TraversalEngine.runAlgorithmValues(tree.root, 'reverse_inorder');
        assert.strictEqual(isDescending(revIn), true, 'Reverse Inorder not descending on trial ' + trial);

        // Recursive vs Iterative equivalence
        assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'inorder_iterative'), inRec);
        assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'morris_inorder'), inRec);

        var preRec = TraversalEngine.runAlgorithmValues(tree.root, 'preorder_recursive');
        assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'preorder_iterative'), preRec);
        assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'morris_preorder'), preRec);

        var postRec = TraversalEngine.runAlgorithmValues(tree.root, 'postorder_recursive');
        assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'postorder_one_stack'), postRec);
        assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'postorder_two_stack'), postRec);

        // Every standard traversal visits each node exactly once
        fullVisitAlgos.forEach(function (algoId) {
            var out = TraversalEngine.runAlgorithmValues(tree.root, algoId);
            assert.strictEqual(sameMultiset(out, expectedSet), true, algoId + ' missed or duplicated nodes on trial ' + trial);
        });

        // Boundary traversal has zero duplicates
        var boundary = TraversalEngine.runAlgorithmValues(tree.root, 'boundary');
        assert.strictEqual(new Set(boundary).size, boundary.length, 'Boundary had duplicates');

        // Morris restores pointers and leaves original BST untouched
        var mInSteps = TraversalEngine.generateTrace(tree.root, 'morris_inorder');
        var lastM = mInSteps[mInSteps.length - 1];
        assert.strictEqual(lastM.morrisThreads.length, 0);
        assert.strictEqual(lastM.restorationVerified, true);
        assert.strictEqual(JSON.stringify(tree.exportJSON().tree), beforeJson);
    }
});

test('Range-restricted Inorder matches brute-force filter and prunes irrelevant subtrees', function () {
    var tree = new BSTree();
    tree.loadSequence([50, 30, 70, 20, 40, 60, 80, 10, 25, 35, 45, 55, 65, 75, 90], '', false);
    var steps = TraversalEngine.generateTrace(tree.root, 'range_inorder', { rangeMin: 32, rangeMax: 62 });
    var last = steps[steps.length - 1];
    assert.deepStrictEqual(last.output.map(function (o) { return o.value; }), [35, 40, 45, 50, 55, 60]);
    assert.ok(last.metrics.nodesSkipped > 0, 'Expected subtree pruning to skip out-of-range nodes');
});

test('BST Reconstruction works for all 4 modes and rejects invalid sequences', function () {
    var pre = '50, 30, 20, 40, 70, 60, 80';
    var post = '20, 40, 30, 60, 80, 70, 50';
    var ino = '20, 30, 40, 50, 60, 70, 80';

    ['preorder', 'postorder', 'inorder_preorder', 'inorder_postorder'].forEach(function (mode) {
        var primary = (mode === 'postorder' || mode === 'inorder_postorder') ? post : pre;
        var res = reconstructBST(mode, primary, ino);
        assert.strictEqual(res.ok, true, 'Reconstruction failed for ' + mode + ': ' + res.error);
        assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(res.root, 'preorder_recursive'), [50, 30, 20, 40, 70, 60, 80]);
        assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(res.root, 'inorder_recursive'), [20, 30, 40, 50, 60, 70, 80]);
    });

    // Invalid Preorder for BST (left child > root followed by < root)
    var badPre = reconstructBST('preorder', '50, 70, 20');
    assert.strictEqual(badPre.ok, false);

    // Invalid unsorted Inorder
    var badIn = reconstructBST('inorder_preorder', '50, 30, 70', '50, 30, 70');
    assert.strictEqual(badIn.ok, false);

    // Duplicate key rejected
    var badDup = reconstructBST('preorder', '50, 30, 50');
    assert.strictEqual(badDup.ok, false);
});

test('AnimationController Next/Prev step restoration restores exact snapshot state', function () {
    var tree = new BSTree();
    tree.loadDefault(false);
    var steps = TraversalEngine.generateTrace(tree.root, 'inorder_recursive');
    var latestSnap = null;
    var ctrl = new AnimCtrl({
        onUpdate: function (snap) { latestSnap = snap; }
    });
    ctrl.loadSteps(steps, true);
    var snap0 = JSON.stringify(latestSnap);

    for (var i = 0; i < 6; i++) ctrl.next();
    var snap6 = JSON.stringify(latestSnap);
    assert.notStrictEqual(snap0, snap6);

    ctrl.next();
    ctrl.prev();
    assert.strictEqual(JSON.stringify(latestSnap), snap6, 'Prev step did not restore step 6 identically');

    for (var j = 0; j < 6; j++) ctrl.prev();
    assert.strictEqual(JSON.stringify(latestSnap), snap0, 'Stepping back to 0 did not restore initial snapshot');
});

test('Undo / Redo history and JSON Import / Export (including cycle & ordering rejection)', function () {
    var tree = new BSTree();
    tree.loadDefault(true);
    tree.insert(55, true);
    tree.delete(20, true);
    assert.strictEqual(tree.canUndo(), true);

    tree.undo();
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'inorder_recursive'), [20, 30, 40, 50, 55, 60, 70, 80]);
    tree.redo();
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(tree.root, 'inorder_recursive'), [30, 40, 50, 55, 60, 70, 80]);

    var exported = JSON.stringify(tree.exportJSON());
    var importedTree = new BSTree();
    assert.strictEqual(importedTree.importJSON(exported, true).ok, true);
    assert.deepStrictEqual(TraversalEngine.runAlgorithmValues(importedTree.root, 'inorder_recursive'), [30, 40, 50, 55, 60, 70, 80]);

    // Ordering violation rejected (90 in left subtree of 50)
    var badOrder = importedTree.importJSON({
        tree: { data: 50, left: { data: 90, left: null, right: null }, right: null }
    });
    assert.strictEqual(badOrder.ok, false);

    // Cyclic reference rejected
    var cyclicNode = { data: 50, left: null, right: null };
    cyclicNode.left = cyclicNode;
    var badCycle = importedTree.importJSON({ tree: cyclicNode });
    assert.strictEqual(badCycle.ok, false);
});

test('Predefined examples, C code library, and all 18 Presentation slides validate cleanly', function () {
    PREDEFINED_EXAMPLES.forEach(function (ex) {
        var t = new BSTree();
        t.loadSequence(ex.values, ex.name, false);
        assert.strictEqual(t.getMetrics().isValidBST, true, 'Invalid example: ' + ex.id);
    });

    var prog = cMod.generateCompleteCProgram([50, 30, 70]);
    assert.ok(prog.indexOf('struct Node') !== -1 && prog.indexOf('int main(void)') !== -1);

    assert.strictEqual(modesMod.PRESENTATION_SLIDES.length, 18);
    modesMod.PRESENTATION_SLIDES.forEach(function (slide) {
        var t = new BSTree();
        t.loadSequence(slide.seq, slide.title, false);
        assert.strictEqual(t.getMetrics().isValidBST, true);
        if (slide.mode !== 'fourway') {
            var steps = TraversalEngine.generateTrace(t.root, slide.algo, { rangeMin: 30, rangeMax: 65 });
            assert.ok(steps.length > 0);
        }
    });
});

console.log('\nTest Summary: ' + passed + ' passed, ' + failed + ' failed.\n');
if (failed > 0) {
    process.exit(1);
}
