/**
 * Algorithm Performance Comparison & Side-by-Side BST vs AVL Engine:
 * - Runs the exact same sequence of values across General BT, BST, AVL, RBT, and Min/Max Heap
 * - Measures actual height, comparisons, and rotations (distinguished clearly from theoretical Big-O)
 * - Generates side-by-side SVG bar charts and dual-tree previews for Sorted BST vs AVL!
 */

import { SimulatedAllocator, computeAnalytics, structuralInsertSteps } from './tree-core.js';
import { bstInsertSteps, avlInsertSteps, rbtInsertSteps } from './algorithms/bst-avl-rbt.js';
import { heapInsertSteps } from './algorithms/heap.js';

export function runSequenceComparison(values) {
  const uniqueOrder = [];
  const seen = new Set();
  for (const v of values) {
    if (!seen.has(v)) {
      seen.add(v);
      uniqueOrder.push(v);
    }
  }

  // 1. General Binary Tree (level-order insertion)
  let genRoot = null;
  const genAlloc = new SimulatedAllocator();
  let genComp = 0;
  for (const v of values) {
    const r = structuralInsertSteps(genRoot, v, 'general', genAlloc);
    genRoot = r.root;
  }

  // 2. Binary Search Tree (unique keys)
  let bstRoot = null;
  const bstAlloc = new SimulatedAllocator();
  let bstComp = 0;
  for (const v of uniqueOrder) {
    const r = bstInsertSteps(bstRoot, v, bstAlloc);
    bstRoot = r.root;
    bstComp += r.comparisons || 0;
  }

  // 3. AVL Tree (unique keys)
  let avlRoot = null;
  const avlAlloc = new SimulatedAllocator();
  let avlComp = 0;
  let avlRot = 0;
  for (const v of uniqueOrder) {
    const r = avlInsertSteps(avlRoot, v, avlAlloc);
    avlRoot = r.root;
    avlComp += r.comparisons || 0;
    avlRot += r.rotations || 0;
  }

  // 4. Red-Black Tree (unique keys)
  let rbtRoot = null;
  const rbtAlloc = new SimulatedAllocator();
  let rbtComp = 0;
  let rbtRot = 0;
  for (const v of uniqueOrder) {
    const r = rbtInsertSteps(rbtRoot, v, rbtAlloc);
    rbtRoot = r.root;
    rbtComp += r.comparisons || 0;
    rbtRot += r.rotations || 0;
  }

  // 5. Binary Min Heap
  let heapArr = [];
  let heapRoot = null;
  const heapAlloc = new SimulatedAllocator();
  let heapComp = 0;
  for (const v of values) {
    const r = heapInsertSteps(heapArr, v, 'min-heap', heapAlloc);
    heapArr = r.array;
    heapRoot = r.root;
    heapComp += r.comparisons || 0;
  }

  return {
    inputCount: values.length,
    uniqueCount: uniqueOrder.length,
    trees: {
      general: genRoot,
      bst: bstRoot,
      avl: avlRoot,
      rbt: rbtRoot,
      heap: heapRoot,
    },
    results: [
      {
        key: 'general',
        name: 'General Binary Tree',
        height: computeAnalytics(genRoot, 'general').height,
        comparisons: genComp,
        rotations: 0,
        nodes: computeAnalytics(genRoot, 'general').totalNodes,
        searchTheo: 'O(n)',
        insertTheo: 'O(n) BFS / O(1) ref',
        deleteTheo: 'O(n)',
        balanceReq: 'None',
        overhead: '2 ptrs / node (24B)',
        apps: 'Decision trees, Huffman, ASTs',
      },
      {
        key: 'bst',
        name: 'Binary Search Tree',
        height: computeAnalytics(bstRoot, 'bst').height,
        comparisons: bstComp,
        rotations: 0,
        nodes: computeAnalytics(bstRoot, 'bst').totalNodes,
        searchTheo: 'Avg O(log n) | Worst O(n)',
        insertTheo: 'Avg O(log n) | Worst O(n)',
        deleteTheo: 'Avg O(log n) | Worst O(n)',
        balanceReq: 'None (can skew)',
        overhead: '2 ptrs / node (24B)',
        apps: 'Dynamic sorted sets (unbalanced)',
      },
      {
        key: 'avl',
        name: 'AVL Tree',
        height: computeAnalytics(avlRoot, 'avl').height,
        comparisons: avlComp,
        rotations: avlRot,
        nodes: computeAnalytics(avlRoot, 'avl').totalNodes,
        searchTheo: 'O(log n)',
        insertTheo: 'O(log n)',
        deleteTheo: 'O(log n)',
        balanceReq: 'Strict |BF| <= 1',
        overhead: '2 ptrs + height (32B)',
        apps: 'Lookup-heavy indexes',
      },
      {
        key: 'rbt',
        name: 'Red-Black Tree',
        height: computeAnalytics(rbtRoot, 'rbt').height,
        comparisons: rbtComp,
        rotations: rbtRot,
        nodes: computeAnalytics(rbtRoot, 'rbt').totalNodes,
        searchTheo: 'O(log n)',
        insertTheo: 'O(log n)',
        deleteTheo: 'O(log n)',
        balanceReq: 'Color + Black-Height',
        overhead: '3 ptrs + color (40B)',
        apps: 'C++ std::map, Linux CFS, Java TreeMap',
      },
      {
        key: 'heap',
        name: 'Binary Heap (Min)',
        height: computeAnalytics(heapRoot, 'min-heap').height,
        comparisons: heapComp,
        rotations: 0,
        nodes: computeAnalytics(heapRoot, 'min-heap').totalNodes,
        searchTheo: 'O(n) | Peek O(1)',
        insertTheo: 'O(log n)',
        deleteTheo: 'O(log n) Extract',
        balanceReq: 'Complete shape',
        overhead: '0 ptrs (4B/int array)',
        apps: 'Priority Queues, Dijkstra, Heap Sort',
      },
    ],
  };
}

export function renderComparisonBarChartSVG(results, metric, title, color) {
  const maxVal = Math.max(1, ...results.map((r) => Math.max(0, r[metric])));
  const width = 340;
  const height = 185;
  const padLeft = 105;
  const barMaxW = 185;

  const rows = results
    .map((r, idx) => {
      const y = 34 + idx * 28;
      const val = Math.max(0, r[metric]);
      const w = (val / maxVal) * barMaxW;
      return `
        <text x="${padLeft - 8}" y="${y + 13}" text-anchor="end" font-size="11" fill="currentColor" opacity="0.9">${r.name.replace('Binary ', '')}</text>
        <rect x="${padLeft}" y="${y}" width="${Math.max(4, w)}" height="18" rx="4" fill="${color}" opacity="0.88" />
        <text x="${padLeft + Math.max(4, w) + 6}" y="${y + 13}" font-size="11" font-weight="700" fill="currentColor">${r[metric]}</text>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${width} ${height}" class="cmp-chart-svg" role="img" aria-label="${title}">
      <text x="8" y="18" font-size="12" font-weight="700" fill="currentColor">${title}</text>
      ${rows}
    </svg>
  `;
}
