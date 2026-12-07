/**
 * Comprehensive Automated Test Suite for Linked List Visualizer
 * Run with: node tests/linked-list-tests.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Load modules into shared global LLV namespace
const LLV = require('../js/linked-list-engine.js');
global.LLV = LLV;
require('../js/singly-linked-list.js');
require('../js/doubly-linked-list.js');
require('../js/circular-singly-linked-list.js');
require('../js/circular-doubly-linked-list.js');
require('../js/list-algorithms.js');
require('../js/animation-controller.js');
require('../js/c-code.js');
require('../js/cycle-detection.js');
require('../js/sorting-merge-lab.js');
require('../js/polynomial-engine.js');
require('../js/modes.js');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  [FAIL] ${name}\n    ${err.stack || err.message}`);
  }
}

function assertValidAndMatches(list, expectedArray, contextMsg = '') {
  const val = list.validate();
  assert.strictEqual(val.valid, true, `${contextMsg} Structural validation failed: ${val.errors.join('; ')}`);
  assert.deepStrictEqual(list.toArray(), expectedArray, `${contextMsg} Array mismatch`);

  // Verify no active pointer references freed memory
  const blocks = list.memory.snapshotBlocks();
  const freedIds = new Set(blocks.filter((b) => b.status === 'FREED').map((b) => b.id));
  if (list.headId) assert.strictEqual(freedIds.has(list.headId), false, 'HEAD references freed memory');
  if (list.tailId) assert.strictEqual(freedIds.has(list.tailId), false, 'TAIL references freed memory');
  for (const [id, n] of list.nodes.entries()) {
    assert.strictEqual(freedIds.has(id), false, `Active node ${id} marked freed`);
    if (n.nextId) assert.strictEqual(freedIds.has(n.nextId), false, `nextId ${n.nextId} marked freed`);
    if (n.prevId) assert.strictEqual(freedIds.has(n.prevId), false, `prevId ${n.prevId} marked freed`);
  }
}

console.log('\n=== 1. Core Operations & Edge Cases Across All 4 Types ===');
for (const type of ['SLL', 'DLL', 'CSLL', 'CDLL']) {
  test(`${type}: empty, single, negative, zero, duplicates, invalid bounds`, () => {
    const list = LLV.createList(type, []);
    assertValidAndMatches(list, [], `${type} empty`);
    assert.strictEqual(list.deleteFromBeginning().ok, false);
    assert.strictEqual(list.deleteFromEnd().ok, false);
    assert.strictEqual(list.deleteAtPosition(1).ok, false);

    assert.strictEqual(list.insertAtBeginning(0).ok, true);
    assertValidAndMatches(list, [0], `${type} single 0`);
    assert.strictEqual(list.insertAtEnd(-15).ok, true);
    assert.strictEqual(list.insertAtPosition(0, 2).ok, true);
    assert.strictEqual(list.insertAtPosition(42, 4).ok, true);
    assertValidAndMatches(list, [0, 0, -15, 42], `${type} multi`);

    // Invalid positions & inputs
    assert.strictEqual(list.insertAtPosition(99, 0).ok, false);
    assert.strictEqual(list.insertAtPosition(99, 10).ok, false);
    assert.strictEqual(list.insertAtBeginning('abc').ok, false);
    assert.strictEqual(list.deleteAtPosition(99).ok, false);

    // Search & Delete by value (first vs all)
    const sRes = list.searchByValue(0);
    assert.strictEqual(sRes.found, true);
    assert.deepStrictEqual(sRes.positions, [1, 2]);

    assert.strictEqual(list.deleteByValue(0, false).ok, true);
    assertValidAndMatches(list, [0, -15, 42], `${type} del first 0`);

    list.insertAtEnd(0);
    assert.strictEqual(list.deleteByValue(0, true).ok, true);
    assertValidAndMatches(list, [-15, 42], `${type} del all 0`);

    // Reversal
    list.insertAtEnd(99);
    assert.strictEqual(list.reverseIterative().ok, true);
    assertValidAndMatches(list, [99, 42, -15], `${type} reverse`);

    // Destroy & free()
    assert.strictEqual(list.destroyList().ok, true);
    assertValidAndMatches(list, [], `${type} destroy`);
    assert.strictEqual(list.memory.getStats().activeBlocks, 0);
  });
}

console.log('\n=== 2. Bidirectional & Circular Specific Operations ===');
test('DLL & CDLL: forward and backward traversal & search', () => {
  for (const t of ['DLL', 'CDLL']) {
    const l = LLV.createList(t, [10, 20, 30, 40]);
    assert.deepStrictEqual(l.traverseForward().output, [10, 20, 30, 40]);
    assert.deepStrictEqual(l.traverseBackward().output, [40, 30, 20, 10]);
    assert.deepStrictEqual(l.searchBackward(20).positions, [2]);
  }
});

test('CSLL & CDLL: rotation & single-node self-loop', () => {
  for (const t of ['CSLL', 'CDLL']) {
    const single = LLV.createList(t, [77]);
    const h = single.nodes.get(single.headId);
    assert.strictEqual(h.nextId, h.id);
    if (t === 'CDLL') assert.strictEqual(h.prevId, h.id);
    assertValidAndMatches(single, [77]);

    const ring = LLV.createList(t, [10, 20, 30, 40]);
    ring.rotate(1);
    assertValidAndMatches(ring, [20, 30, 40, 10]);
    if (t === 'CDLL') {
      ring.rotate(-1);
      assertValidAndMatches(ring, [10, 20, 30, 40]);
    }
  }
});

console.log('\n=== 3. Sorting, Recursive Reversal, Deduplication, Palindrome, Fast/Slow ===');
test('SLL: Recursive Reversal + Sorting (Bubble, Insertion, Merge) + Deduplication', () => {
  const l = LLV.createList('SLL', [10, 20, 30, 40, 50]);
  l.reverseRecursive();
  assertValidAndMatches(l, [50, 40, 30, 20, 10]);

  for (const sortMethod of ['sortBubble', 'sortInsertion', 'sortMerge']) {
    const s = LLV.createList('SLL', [42, -5, 17, 0, 42, 8]);
    s[sortMethod]();
    assertValidAndMatches(s, [-5, 0, 8, 17, 42, 42], sortMethod);
  }

  const d = LLV.createList('DLL', [5, 10, 5, 20, 10, 30]);
  d.removeDuplicates();
  assertValidAndMatches(d, [5, 10, 20, 30]);
});

test('Fast & Slow: Middle Node, Nth from End, Palindrome (with list restoration)', () => {
  const even = LLV.createList('SLL', [10, 20, 30, 40]);
  assert.strictEqual(even.findMiddleNode(true).value, 30);
  assert.strictEqual(even.findMiddleNode(false).value, 20);
  assert.strictEqual(even.findNthFromEnd(2).value, 30);

  const pal = LLV.createList('SLL', [10, 20, 30, 20, 10]);
  assert.strictEqual(pal.checkPalindrome().found, true);
  assertValidAndMatches(pal, [10, 20, 30, 20, 10], 'Palindrome restored');

  const notPal = LLV.createList('SLL', [10, 20, 30, 40]);
  assert.strictEqual(notPal.checkPalindrome().found, false);
  assertValidAndMatches(notPal, [10, 20, 30, 40], 'Non-palindrome restored');
});

console.log('\n=== 4. Floyd Cycle Detection, Merge Lab & Polynomial Lab ===');
test("Floyd's Cycle Detection: detect, entry point, cycle length, removal", () => {
  const floyd = new LLV.FloydDiagnosticEngine([10, 20, 30, 40, 50, 60], 3);
  const res = floyd.runFloydAlgorithm(true);
  assert.strictEqual(res.hasCycle, true);
  assert.strictEqual(res.entryPos, 3);
  assert.strictEqual(res.cycleLength, 4);
  assertValidAndMatches(floyd.list, [10, 20, 30, 40, 50, 60], 'Post cycle removal');
});

test('Merge & Concatenation Engine: concat, sortedMerge, split, alternating, intersection, union', () => {
  const { MergeLabEngine } = LLV;
  assert.deepStrictEqual(MergeLabEngine.runOperation([1, 2], [3, 4], 'concat').finalValues, [1, 2, 3, 4]);
  assert.deepStrictEqual(MergeLabEngine.runOperation([10, 30, 50], [20, 30, 40], 'sortedMerge').finalValues, [10, 20, 30, 30, 40, 50]);
  assert.deepStrictEqual(MergeLabEngine.runOperation([1, 3], [2, 4, 6], 'alternating').finalValues, [1, 2, 3, 4, 6]);
  assert.deepStrictEqual(MergeLabEngine.runOperation([10, 20, 30, 40], [20, 40, 50], 'intersection').finalValues, [20, 40]);
  assert.deepStrictEqual(MergeLabEngine.runOperation([10, 20, 30], [20, 30, 40], 'union').finalValues, [10, 20, 30, 40]);
  const sp = MergeLabEngine.runOperation([1, 2, 3, 4, 5], [], 'split');
  assert.deepStrictEqual(sp.leftValues, [1, 2, 3]);
  assert.deepStrictEqual(sp.rightValues, [4, 5]);
});

test('Polynomial Engine: parse, add, subtract, multiply, evaluate, zero cancellation', () => {
  const { PolynomialEngine } = LLV;
  const p = PolynomialEngine.parseExpression('5x^3 + 4x^2 + 2').terms;
  const q = PolynomialEngine.parseExpression('3x^3 - 4x^2 + 7x + 1').terms;
  const sum = PolynomialEngine.addOrSubtract(p, q, false);
  assert.strictEqual(sum.formatted, '8x^3 + 7x + 3');
  const diff = PolynomialEngine.addOrSubtract(p, q, true);
  assert.strictEqual(diff.formatted, '2x^3 + 8x^2 - 7x + 1');
  const mul = PolynomialEngine.multiply(
    PolynomialEngine.parseExpression('x + 2').terms,
    PolynomialEngine.parseExpression('x - 2').terms
  );
  assert.strictEqual(mul.formatted, 'x^2 - 4');
  assert.strictEqual(PolynomialEngine.evaluate(p, 2).value, 5 * 8 + 4 * 4 + 2);
});

console.log('\n=== 5. Animation Previous Step Restoration, Undo/Redo, JSON Import/Export & Slides ===');
test('AnimationController: Previous Step restores full snapshot', () => {
  const list = LLV.createList('SLL', [10, 20, 30]);
  const trace = list.insertAtPosition(99, 2);
  let latest = null;
  const anim = new LLV.AnimationController((s) => { latest = s; });
  anim.loadTrace(trace.steps, false);
  assert.strictEqual(latest.stepIndex, 0);
  anim.nextStep();
  anim.nextStep();
  const midIdx = latest.stepIndex;
  anim.prevStep();
  assert.strictEqual(latest.stepIndex, midIdx - 1);
  anim.finish();
  assert.deepStrictEqual(latest.nodes.map((n) => n.data), [10, 99, 20, 30]);
  anim.restart();
  assert.strictEqual(latest.stepIndex, 0);
});

test('Undo/Redo via exportState/importState + JSON Validation + 20 Presentation Slides', () => {
  const list = LLV.createList('DLL', [10, 20, 30]);
  const snap0 = list.exportState();
  list.insertAtEnd(40);
  assertValidAndMatches(list, [10, 20, 30, 40]);
  list.importState(snap0);
  assertValidAndMatches(list, [10, 20, 30]);

  const goodJson = LLV.Utils.validateImportedJson('{"listType":"CSLL","values":[1, -2, 0, 5]}');
  assert.strictEqual(goodJson.ok, true);
  const badJson = LLV.Utils.validateImportedJson('{"values":["bad"]}');
  assert.strictEqual(badJson.ok, false);

  assert.strictEqual(LLV.PRESENTATION_SLIDES.length, 20);
});

console.log('\n=== 6. Randomized Fuzzing Cross-Checked Against Reference Array ===');
for (const type of ['SLL', 'DLL', 'CSLL', 'CDLL']) {
  test(`${type}: 150 random mutations cross-checked against reference array`, () => {
    const list = LLV.createList(type, []);
    const ref = [];

    for (let step = 0; step < 150; step++) {
      const r = Math.random();
      const val = Math.floor(Math.random() * 41) - 20;

      if (ref.length === 0 || (r < 0.25 && ref.length < 22)) {
        list.insertAtBeginning(val);
        ref.unshift(val);
      } else if (r < 0.45 && ref.length < 22) {
        list.insertAtEnd(val);
        ref.push(val);
      } else if (r < 0.62 && ref.length < 22) {
        const pos = Math.floor(Math.random() * (ref.length + 1)) + 1;
        list.insertAtPosition(val, pos);
        ref.splice(pos - 1, 0, val);
      } else if (r < 0.75) {
        list.deleteFromBeginning();
        ref.shift();
      } else if (r < 0.88) {
        list.deleteFromEnd();
        ref.pop();
      } else if (r < 0.95) {
        const pos = Math.floor(Math.random() * ref.length) + 1;
        list.deleteAtPosition(pos);
        ref.splice(pos - 1, 1);
      } else {
        list.reverseIterative();
        ref.reverse();
      }
      assertValidAndMatches(list, ref, `${type} fuzz step ${step}`);
    }
  });
}

console.log('\n=== 7. C Programs Sanity Checks ===');
test('All 6 downloadable C programs include stdlib/stdio, malloc checks, and main()', () => {
  const progs = LLV.CCode.DOWNLOADABLE_PROGRAMS;
  const expectedFiles = [
    'singly_linked_list.c',
    'doubly_linked_list.c',
    'circular_singly_linked_list.c',
    'circular_doubly_linked_list.c',
    'advanced_linked_lists.c',
    'polynomial_linked_list.c'
  ];
  for (const name of expectedFiles) {
    const src = progs[name];
    assert.ok(src && src.includes('#include <stdio.h>') && src.includes('#include <stdlib.h>'), `${name} missing headers`);
    assert.ok(src.includes('malloc(') && src.includes('if (!'), `${name} missing malloc check`);
    assert.ok(src.includes('int main('), `${name} missing main()`);
  }
});

console.log(`\nTest Summary: ${passed} passed, ${failed} failed.\n`);
if (failed > 0) process.exit(1);
