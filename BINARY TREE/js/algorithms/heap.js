/**
 * Binary Heap (Min Heap & Max Heap) Step Generators:
 * - Tree <-> 0-based Array bidirectional sync
 * - Insert (append + Sift-Up)
 * - Peek Root
 * - Extract Root (swap root with last + Sift-Down)
 * - Build Heap (Floyd's O(n) bottom-up heapify)
 * - Heap Sort (in-place sorting showing sorted suffix in array)
 */

import { cloneTree, createTreeNode, updateHeights } from '../tree-core.js';

export function buildTreeFromHeapArray(arr, allocator, existingNodes = []) {
  if (!arr || arr.length === 0) return { root: null, nodes: [] };
  const nodes = arr.map((val, idx) => {
    const prev = existingNodes[idx];
    const node = prev
      ? { ...prev, data: val, left: null, right: null }
      : createTreeNode(allocator, val);
    node.heapIndex = idx;
    return node;
  });

  for (let i = 0; i < nodes.length; i++) {
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    if (l < nodes.length) nodes[i].left = nodes[l];
    if (r < nodes.length) nodes[i].right = nodes[r];
  }
  updateHeights(nodes[0]);
  return { root: nodes[0], nodes };
}

export function extractHeapArrayFromTree(root) {
  if (!root) return [];
  const res = [];
  const q = [root];
  while (q.length) {
    const c = q.shift();
    res.push(c.data);
    if (c.left) q.push(c.left);
    if (c.right) q.push(c.right);
  }
  return res;
}

function cmp(kind, a, b) {
  return kind === 'min-heap' ? a < b : a > b; // returns true if a should be above b
}

export function heapInsertSteps(currentArr, key, kind = 'min-heap', allocator) {
  const arr = [...currentArr];
  const steps = [];
  let comparisons = 0;

  arr.push(key);
  let i = arr.length - 1;

  const emit = (hlIdx = {}, msg = '', codeLine = '', vars = {}, sortedBoundary = null) => {
    const { root, nodes } = buildTreeFromHeapArray(arr, allocator);
    const highlights = {};
    Object.entries(hlIdx).forEach(([idxStr, color]) => {
      const n = nodes[Number(idxStr)];
      if (n) highlights[n.id] = color;
    });
    steps.push({
      tree: cloneTree(root),
      highlights,
      heapState: {
        array: [...arr],
        highlights: { ...hlIdx },
        sortedBoundary,
        activeFormula: vars.formula || '',
      },
      message: msg,
      codeLine,
      variables: { ...vars, comparisons },
      comparisons,
      rotations: 0,
    });
  };

  emit(
    { [i]: 'found' },
    `Appended ${key} at array index ${i} (first open level-order slot).`,
    'append',
    { i, val: key, formula: `index = ${i}` }
  );

  while (i > 0) {
    const p = Math.floor((i - 1) / 2);
    comparisons++;
    const shouldSwap = cmp(kind, arr[i], arr[p]);
    const opStr = kind === 'min-heap' ? `${arr[i]} < ${arr[p]}` : `${arr[i]} > ${arr[p]}`;
    emit(
      { [i]: 'active', [p]: 'active' },
      `Compare child[${i}]=${arr[i]} with parent[${p}]=${arr[p]} (parent = (${i}-1)/2 = ${p}). ${shouldSwap ? `${opStr} -> Sift-Up swap!` : 'Heap property satisfied.'}`,
      'compare_parent',
      { i, p, child: arr[i], parent: arr[p], formula: `parent(${i}) = floor((${i}-1)/2) = ${p}` }
    );
    if (!shouldSwap) break;

    const tmp = arr[i];
    arr[i] = arr[p];
    arr[p] = tmp;

    emit(
      { [i]: 'orange', [p]: 'orange' },
      `Swapped index ${i} and parent index ${p}. New position of ${key} is ${p}.`,
      'swap_up',
      { i: p, swappedWith: i, formula: `swapped [${i}] ↔ [${p}]` }
    );
    i = p;
  }

  emit({ [i]: 'found' }, `Inserted ${key} cleanly into ${kind === 'min-heap' ? 'Min' : 'Max'} Heap (${comparisons} comparisons).`, 'done', { i, key });
  const { root } = buildTreeFromHeapArray(arr, allocator);
  return { array: arr, root, comparisons, steps };
}

export function heapExtractRootSteps(currentArr, kind = 'min-heap', allocator) {
  if (!currentArr.length) {
    return { error: 'Heap is empty. Nothing to extract.', array: [], root: null, comparisons: 0, steps: [] };
  }
  const arr = [...currentArr];
  const steps = [];
  let comparisons = 0;

  const emit = (hlIdx = {}, msg = '', codeLine = '', vars = {}) => {
    const { root, nodes } = buildTreeFromHeapArray(arr, allocator);
    const highlights = {};
    Object.entries(hlIdx).forEach(([idxStr, color]) => {
      const n = nodes[Number(idxStr)];
      if (n) highlights[n.id] = color;
    });
    steps.push({
      tree: cloneTree(root),
      highlights,
      heapState: {
        array: [...arr],
        highlights: { ...hlIdx },
        activeFormula: vars.formula || '',
      },
      message: msg,
      codeLine,
      variables: { ...vars, comparisons },
      comparisons,
      rotations: 0,
    });
  };

  const rootVal = arr[0];
  emit({ 0: 'delete' }, `Extracting root ${rootVal} at index 0.`, 'peek_root', { rootVal });

  if (arr.length === 1) {
    arr.pop();
    emit({}, `Removed sole root ${rootVal}. Heap is now empty.`, 'done', { extracted: rootVal });
    return { array: arr, root: null, extracted: rootVal, comparisons: 0, steps };
  }

  const lastIdx = arr.length - 1;
  emit(
    { 0: 'delete', [lastIdx]: 'orange' },
    `Moving last element arr[${lastIdx}]=${arr[lastIdx]} to root index 0 and shrinking heap size.`,
    'move_last',
    { lastVal: arr[lastIdx], lastIdx }
  );

  arr[0] = arr[lastIdx];
  arr.pop();

  let i = 0;
  const n = arr.length;
  while (true) {
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    let best = i;
    if (l < n) {
      comparisons++;
      if (cmp(kind, arr[l], arr[best])) best = l;
    }
    if (r < n) {
      comparisons++;
      if (cmp(kind, arr[r], arr[best])) best = r;
    }

    const hl = { [i]: 'active' };
    if (l < n) hl[l] = 'visited';
    if (r < n) hl[r] = 'visited';

    if (best === i) {
      emit(hl, `Sift-Down check at index ${i} (${arr[i]}): children satisfy heap order.`, 'sift_done', { i, left: l, right: r, formula: `L=2(${i})+1=${l}, R=2(${i})+2=${r}` });
      break;
    }

    emit(
      { ...hl, [best]: 'orange' },
      `Sift-Down at index ${i} (${arr[i]}): swapping with ${best === l ? 'left' : 'right'} child[${best}]=${arr[best]}.`,
      'swap_down',
      { i, best, formula: `L=${l}, R=${r} -> best=${best}` }
    );

    const tmp = arr[i];
    arr[i] = arr[best];
    arr[best] = tmp;
    i = best;
  }

  emit({ [i]: 'found' }, `Extracted ${rootVal} and restored ${kind === 'min-heap' ? 'Min' : 'Max'} Heap (${comparisons} comparisons).`, 'done', { extracted: rootVal });
  const { root } = buildTreeFromHeapArray(arr, allocator);
  return { array: arr, root, extracted: rootVal, comparisons, steps };
}

export function heapBuildSteps(values, kind = 'min-heap', allocator) {
  if (!values.length) return { error: 'Provide values to build heap.', array: [], root: null, comparisons: 0, steps: [] };
  const arr = [...values];
  const steps = [];
  let comparisons = 0;

  const emit = (hlIdx = {}, msg = '', codeLine = '', vars = {}) => {
    const { root, nodes } = buildTreeFromHeapArray(arr, allocator);
    const highlights = {};
    Object.entries(hlIdx).forEach(([idxStr, color]) => {
      const n = nodes[Number(idxStr)];
      if (n) highlights[n.id] = color;
    });
    steps.push({
      tree: cloneTree(root),
      highlights,
      heapState: {
        array: [...arr],
        highlights: { ...hlIdx },
        activeFormula: vars.formula || '',
      },
      message: msg,
      codeLine,
      variables: { ...vars, comparisons },
      comparisons,
      rotations: 0,
    });
  };

  const n = arr.length;
  const startIdx = Math.floor(n / 2) - 1;
  emit({}, `Starting Floyd's O(n) bottom-up Build Heap from last non-leaf index floor(${n}/2)-1 = ${startIdx}.`, 'start_build', { startIdx, n });

  for (let start = startIdx; start >= 0; start--) {
    let i = start;
    while (true) {
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      let best = i;
      if (l < n) {
        comparisons++;
        if (cmp(kind, arr[l], arr[best])) best = l;
      }
      if (r < n) {
        comparisons++;
        if (cmp(kind, arr[r], arr[best])) best = r;
      }
      if (best === i) {
        emit({ [i]: 'visited' }, `Subtree at index ${i} (${arr[i]}) is valid.`, 'heapify_ok', { i });
        break;
      }
      emit(
        { [i]: 'orange', [best]: 'orange' },
        `Heapify(${i}): swapping arr[${i}]=${arr[i]} with arr[${best}]=${arr[best]}.`,
        'swap_down',
        { i, best, formula: `L=${l}, R=${r}` }
      );
      const tmp = arr[i];
      arr[i] = arr[best];
      arr[best] = tmp;
      i = best;
    }
  }

  emit({}, `Bottom-up Build Heap complete in ${comparisons} comparisons!`, 'done', { comparisons });
  const { root } = buildTreeFromHeapArray(arr, allocator);
  return { array: arr, root, comparisons, steps };
}

export function heapSortSteps(currentArr, kind = 'max-heap', allocator) {
  if (!currentArr.length) return { error: 'Heap is empty.', array: [], root: null, sorted: [], comparisons: 0, steps: [] };
  const arr = [...currentArr];
  const steps = [];
  let comparisons = 0;

  // Ensure valid heap first
  const n = arr.length;
  const emit = (hlIdx = {}, msg = '', codeLine = '', sortedBoundary = n) => {
    const activeHeapSlice = arr.slice(0, sortedBoundary);
    const { root, nodes } = buildTreeFromHeapArray(activeHeapSlice, allocator);
    const highlights = {};
    Object.entries(hlIdx).forEach(([idxStr, color]) => {
      const idx = Number(idxStr);
      if (idx < sortedBoundary && nodes[idx]) highlights[nodes[idx].id] = color;
    });
    steps.push({
      tree: cloneTree(root),
      highlights,
      heapState: {
        array: [...arr],
        highlights: { ...hlIdx },
        sortedBoundary,
        activeFormula: `Heap size = ${sortedBoundary}, Sorted tail = ${n - sortedBoundary}`,
      },
      message: msg,
      codeLine,
      variables: { heapSize: sortedBoundary, comparisons },
      comparisons,
      rotations: 0,
    });
  };

  emit({}, `Starting Heap Sort on ${n} elements (${kind === 'max-heap' ? 'Ascending' : 'Descending'} order).`, 'start_sort', n);

  for (let end = n - 1; end > 0; end--) {
    emit({ 0: 'orange', [end]: 'orange' }, `Swap root arr[0]=${arr[0]} with heap end arr[${end}]=${arr[end]}.`, 'swap_root_end', end + 1);
    const t = arr[0];
    arr[0] = arr[end];
    arr[end] = t;

    // Sift down in [0 .. end-1]
    let i = 0;
    while (true) {
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      let best = i;
      if (l < end) {
        comparisons++;
        if (cmp(kind, arr[l], arr[best])) best = l;
      }
      if (r < end) {
        comparisons++;
        if (cmp(kind, arr[r], arr[best])) best = r;
      }
      if (best === i) break;
      emit({ [i]: 'active', [best]: 'orange' }, `Sift-Down within heap [0..${end - 1}]: swap ${arr[i]} ↔ ${arr[best]}.`, 'sift_down', end);
      const tmp = arr[i];
      arr[i] = arr[best];
      arr[best] = tmp;
      i = best;
    }
    emit({ [end]: 'found' }, `Locked arr[${end}]=${arr[end]} into sorted suffix.`, 'locked', end);
  }

  emit({ 0: 'found' }, `Heap Sort complete! Sorted array: [${arr.join(', ')}].`, 'done', 0);
  // Restore original heap for interactive tree or return sorted info cleanly
  return { array: currentArr, sorted: arr, comparisons, steps };
}
