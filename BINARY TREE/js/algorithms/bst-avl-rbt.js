/**
 * Mathematically exact step-frame generators for:
 * 1. Binary Search Tree (BST): Insert, Search, Delete (Leaf / 1-Child / 2-Child Successor or Predecessor)
 * 2. AVL Tree: Insert, Search, Delete with LL, RR, LR, RL Rotation steps & height/BF updates
 * 3. Red-Black Tree: CLRS Insert + Fixup, Search, CLRS Delete + Double-Black Fixup + Live 5-Property Checklist
 */

import {
  cloneTree,
  createTreeNode,
  findNodeByValue,
  getBalanceFactor,
  updateHeights,
  validateRedBlackTree,
} from '../tree-core.js';

/* ============================================================================
 * 1. BINARY SEARCH TREE (BST)
 * ========================================================================== */

export function bstSearchSteps(root, key) {
  if (!root) {
    return { found: false, comparisons: 0, steps: [{ tree: null, highlights: {}, message: 'Tree is empty. Search terminated.', codeLine: 'empty', comparisons: 0, rotations: 0 }] };
  }
  const steps = [];
  const working = cloneTree(root);
  let curr = working;
  let comparisons = 0;
  const visited = [];

  while (curr) {
    comparisons++;
    const expr = key === curr.data ? `${key} == ${curr.data}` : key < curr.data ? `${key} < ${curr.data}` : `${key} > ${curr.data}`;
    const hl = {};
    visited.forEach((id) => { hl[id] = 'visited'; });
    hl[curr.id] = 'active';

    steps.push({
      tree: cloneTree(working),
      highlights: hl,
      comparisonExpr: expr,
      message: `Comparison #${comparisons}: ${expr}. ${key === curr.data ? 'Match found!' : key < curr.data ? 'Moving to left child.' : 'Moving to right child.'}`,
      codeLine: key === curr.data ? 'found' : key < curr.data ? 'go_left' : 'go_right',
      variables: { key, curr: curr.data, comparisons },
      comparisons,
      rotations: 0,
    });

    if (key === curr.data) {
      const fhl = { ...hl, [curr.id]: 'found' };
      steps.push({
        tree: cloneTree(working),
        highlights: fhl,
        comparisonExpr: `${key} == ${curr.data} ✓`,
        message: `Found ${key} at ${curr.addr} in ${comparisons} comparison${comparisons > 1 ? 's' : ''}.`,
        codeLine: 'return_found',
        variables: { key, foundAddr: curr.addr, comparisons },
        comparisons,
        rotations: 0,
      });
      return { found: true, node: curr, comparisons, steps };
    }

    visited.push(curr.id);
    const next = key < curr.data ? curr.left : curr.right;
    if (next) {
      steps[steps.length - 1].activeEdge = [curr.id, next.id, key < curr.data ? '< left' : '> right'];
    }
    curr = next;
  }

  const endHl = {};
  visited.forEach((id) => { endHl[id] = 'visited'; });
  steps.push({
    tree: cloneTree(working),
    highlights: endHl,
    comparisonExpr: `${key} not found (NULL)`,
    message: `Reached NULL pointer after ${comparisons} comparison${comparisons > 1 ? 's' : ''}. Value ${key} is not in the BST.`,
    codeLine: 'not_found',
    variables: { key, comparisons },
    comparisons,
    rotations: 0,
  });
  return { found: false, comparisons, steps };
}

export function bstInsertSteps(root, key, allocator) {
  const steps = [];
  let working = cloneTree(root);
  let comparisons = 0;

  if (!working) {
    working = createTreeNode(allocator, key);
    updateHeights(working);
    steps.push({
      tree: cloneTree(working),
      highlights: { [working.id]: 'found' },
      comparisonExpr: 'Tree empty -> Root',
      message: `BST is empty. Allocated root node ${key} at ${working.addr} (0 comparisons).`,
      codeLine: 'alloc_root',
      variables: { key, root: working.addr, comparisons: 0 },
      memoryEvents: [{ addr: working.addr, type: 'alloc' }],
      freedBlocks: allocator.freed.map((f) => ({ ...f })),
      comparisons: 0,
      rotations: 0,
    });
    return { root: working, comparisons: 0, steps };
  }

  let curr = working;
  let parent = null;
  const visited = [];

  while (curr) {
    comparisons++;
    if (key === curr.data) {
      return {
        error: `Duplicate key ${key} rejected: BST enforces strict ordering (left < root < right).`,
        root,
        comparisons,
        steps: [],
      };
    }
    const goLeft = key < curr.data;
    const expr = goLeft ? `${key} < ${curr.data} -> go LEFT` : `${key} > ${curr.data} -> go RIGHT`;
    const hl = {};
    visited.forEach((id) => { hl[id] = 'visited'; });
    hl[curr.id] = 'active';
    const next = goLeft ? curr.left : curr.right;

    steps.push({
      tree: cloneTree(working),
      highlights: hl,
      activeEdge: next ? [curr.id, next.id, goLeft ? '< left' : '> right'] : null,
      comparisonExpr: expr,
      message: `Comparison #${comparisons}: ${expr}.`,
      codeLine: goLeft ? 'go_left' : 'go_right',
      variables: { key, curr: curr.data, comparisons },
      comparisons,
      rotations: 0,
    });

    visited.push(curr.id);
    parent = curr;
    curr = next;
  }

  const newNode = createTreeNode(allocator, key);
  if (key < parent.data) parent.left = newNode;
  else parent.right = newNode;
  updateHeights(working);

  const finalHl = {};
  visited.forEach((id) => { finalHl[id] = 'visited'; });
  finalHl[newNode.id] = 'found';

  steps.push({
    tree: cloneTree(working),
    highlights: finalHl,
    activeEdge: [parent.id, newNode.id, key < parent.data ? 'insert L' : 'insert R'],
    comparisonExpr: `Inserted ${key} (${comparisons} comparisons)`,
    message: `Allocated ${key} (${newNode.addr}) as ${key < parent.data ? 'LEFT' : 'RIGHT'} child of ${parent.data} after ${comparisons} comparison${comparisons > 1 ? 's' : ''}.`,
    codeLine: 'attach',
    variables: { key, parent: parent.data, addr: newNode.addr, comparisons },
    memoryEvents: [{ addr: newNode.addr, type: 'alloc' }, { addr: parent.addr, type: 'write' }],
    freedBlocks: allocator.freed.map((f) => ({ ...f })),
    comparisons,
    rotations: 0,
  });

  return { root: working, comparisons, steps };
}

export function bstDeleteSteps(root, key, allocator, twoChildStrategy = 'successor') {
  if (!root) return { error: 'Cannot delete from an empty BST.', root, comparisons: 0, steps: [] };
  const steps = [];
  let working = cloneTree(root);
  let comparisons = 0;

  let curr = working;
  let parent = null;
  const visited = [];

  while (curr && curr.data !== key) {
    comparisons++;
    const goLeft = key < curr.data;
    const expr = goLeft ? `${key} < ${curr.data} -> go LEFT` : `${key} > ${curr.data} -> go RIGHT`;
    const hl = {};
    visited.forEach((id) => { hl[id] = 'visited'; });
    hl[curr.id] = 'active';
    const next = goLeft ? curr.left : curr.right;
    steps.push({
      tree: cloneTree(working),
      highlights: hl,
      activeEdge: next ? [curr.id, next.id, goLeft ? '< left' : '> right'] : null,
      comparisonExpr: expr,
      message: `Searching for ${key} (Comparison #${comparisons}): ${expr}.`,
      codeLine: goLeft ? 'search_left' : 'search_right',
      variables: { key, curr: curr.data, comparisons },
      comparisons,
      rotations: 0,
    });
    visited.push(curr.id);
    parent = curr;
    curr = next;
  }

  if (!curr) {
    return { error: `Value ${key} not found in BST (${comparisons} comparisons).`, root, comparisons, steps: [] };
  }

  comparisons++;
  const foundHl = {};
  visited.forEach((id) => { foundHl[id] = 'visited'; });
  foundHl[curr.id] = 'delete';

  // Case 1: Leaf node
  if (!curr.left && !curr.right) {
    steps.push({
      tree: cloneTree(working),
      highlights: foundHl,
      comparisonExpr: `${key} == ${curr.data} (Case 1: Leaf)`,
      message: `Case 1 (Leaf Node): ${curr.data} has no children. Simply unlink and free(${curr.addr}).`,
      codeLine: 'case_leaf',
      variables: { key, case: 'Leaf', comparisons },
      comparisons,
      rotations: 0,
    });
    allocator.recordFree(curr);
    if (!parent) working = null;
    else if (parent.left === curr) parent.left = null;
    else parent.right = null;
    if (working) updateHeights(working);
    steps.push({
      tree: cloneTree(working),
      highlights: parent ? { [parent.id]: 'found' } : {},
      comparisonExpr: `Deleted leaf ${key}`,
      message: `Freed leaf ${key} (${curr.addr}). BST invariant preserved.`,
      codeLine: 'free_node',
      memoryEvents: [{ addr: curr.addr, type: 'free' }],
      freedBlocks: allocator.freed.map((f) => ({ ...f })),
      comparisons,
      rotations: 0,
    });
    return { root: working, comparisons, steps };
  }

  // Case 2: One child
  if (!curr.left || !curr.right) {
    const child = curr.left || curr.right;
    steps.push({
      tree: cloneTree(working),
      highlights: { ...foundHl, [child.id]: 'active' },
      activeEdge: [curr.id, child.id, 'promote child'],
      comparisonExpr: `${key} == ${curr.data} (Case 2: One Child)`,
      message: `Case 2 (One Child): Bypass ${curr.data} by linking ${parent ? parent.data : 'ROOT'} directly to child ${child.data}.`,
      codeLine: 'case_one_child',
      variables: { key, child: child.data, comparisons },
      comparisons,
      rotations: 0,
    });
    allocator.recordFree(curr);
    if (!parent) working = child;
    else if (parent.left === curr) parent.left = child;
    else parent.right = child;
    updateHeights(working);
    steps.push({
      tree: cloneTree(working),
      highlights: { [child.id]: 'found' },
      comparisonExpr: `Deleted ${key}, promoted ${child.data}`,
      message: `Bypassed and freed ${curr.addr}; ${child.data} promoted cleanly.`,
      codeLine: 'free_node',
      memoryEvents: [{ addr: curr.addr, type: 'free' }],
      freedBlocks: allocator.freed.map((f) => ({ ...f })),
      comparisons,
      rotations: 0,
    });
    return { root: working, comparisons, steps };
  }

  // Case 3: Two children
  steps.push({
    tree: cloneTree(working),
    highlights: foundHl,
    comparisonExpr: `${key} == ${curr.data} (Case 3: Two Children)`,
    message: `Case 3 (Two Children): ${curr.data} has both left (${curr.left.data}) and right (${curr.right.data}) subtrees. Finding Inorder ${twoChildStrategy === 'predecessor' ? 'Predecessor' : 'Successor'}...`,
    codeLine: 'case_two_children',
    variables: { key, strategy: twoChildStrategy, comparisons },
    comparisons,
    rotations: 0,
  });

  let repParent = curr;
  let rep = twoChildStrategy === 'predecessor' ? curr.left : curr.right;
  while (twoChildStrategy === 'predecessor' ? rep.right : rep.left) {
    const nextRep = twoChildStrategy === 'predecessor' ? rep.right : rep.left;
    steps.push({
      tree: cloneTree(working),
      highlights: { [curr.id]: 'delete', [rep.id]: 'active' },
      activeEdge: [rep.id, nextRep.id, twoChildStrategy === 'predecessor' ? 'max left' : 'min right'],
      comparisonExpr: `Scanning for ${twoChildStrategy}`,
      message: `Walking ${twoChildStrategy === 'predecessor' ? 'right' : 'left'} from ${rep.data} to ${nextRep.data}.`,
      codeLine: 'find_successor',
      variables: { curr: curr.data, candidate: rep.data },
      comparisons,
      rotations: 0,
    });
    repParent = rep;
    rep = nextRep;
  }

  steps.push({
    tree: cloneTree(working),
    highlights: { [curr.id]: 'delete', [rep.id]: 'orange' },
    comparisonExpr: `${twoChildStrategy === 'predecessor' ? 'Predecessor' : 'Successor'} = ${rep.data}`,
    message: `Found Inorder ${twoChildStrategy === 'predecessor' ? 'Predecessor' : 'Successor'} = ${rep.data}. Copying ${rep.data} into ${curr.data}, then removing old ${rep.data} node.`,
    codeLine: 'copy_successor',
    variables: { target: curr.data, replacement: rep.data },
    comparisons,
    rotations: 0,
  });

  const oldRepVal = rep.data;
  curr.data = oldRepVal;

  const repChild = twoChildStrategy === 'predecessor' ? rep.left : rep.right;
  allocator.recordFree(rep);
  if (repParent === curr) {
    if (twoChildStrategy === 'predecessor') repParent.left = repChild;
    else repParent.right = repChild;
  } else {
    if (twoChildStrategy === 'predecessor') repParent.right = repChild;
    else repParent.left = repChild;
  }
  updateHeights(working);

  steps.push({
    tree: cloneTree(working),
    highlights: { [curr.id]: 'found' },
    comparisonExpr: `Replaced with ${oldRepVal}`,
    message: `Replaced ${key} with ${oldRepVal} and freed duplicate node (${rep.addr}). BST ordering preserved!`,
    codeLine: 'free_successor',
    memoryEvents: [{ addr: curr.addr, type: 'write' }, { addr: rep.addr, type: 'free' }],
    freedBlocks: allocator.freed.map((f) => ({ ...f })),
    comparisons,
    rotations: 0,
  });

  return { root: working, comparisons, steps };
}

/* ============================================================================
 * 2. AVL TREE (Self-Balancing BST with LL, RR, LR, RL)
 * ========================================================================== */

function avlRightRotate(y) {
  const x = y.left;
  const T2 = x.right;
  x.right = y;
  y.left = T2;
  updateHeights(x);
  return x;
}

function avlLeftRotate(x) {
  const y = x.right;
  const T2 = y.left;
  y.left = x;
  x.right = T2;
  updateHeights(y);
  return y;
}

export function avlInsertSteps(root, key, allocator) {
  const steps = [];
  let working = cloneTree(root);
  let comparisons = 0;
  let rotations = 0;

  if (findNodeByValue(working, key)) {
    return { error: `Duplicate key ${key} rejected: AVL Tree enforces unique BST keys.`, root, comparisons: 0, rotations: 0, steps: [] };
  }

  function insertRec(node, path) {
    if (!node) {
      const n = createTreeNode(allocator, key);
      n.height = 0;
      return { node: n, inserted: n };
    }
    comparisons++;
    const goLeft = key < node.data;
    const hl = { [node.id]: 'active' };
    path.forEach((p) => { if (hl[p.id] !== 'active') hl[p.id] = 'visited'; });
    steps.push({
      tree: cloneTree(working),
      highlights: hl,
      comparisonExpr: goLeft ? `${key} < ${node.data} -> Left` : `${key} > ${node.data} -> Right`,
      message: `Comparison #${comparisons}: ${key} ${goLeft ? '<' : '>'} ${node.data}, descending ${goLeft ? 'left' : 'right'}.`,
      codeLine: goLeft ? 'go_left' : 'go_right',
      variables: { key, curr: node.data, comparisons, rotations },
      comparisons,
      rotations,
    });

    if (goLeft) {
      const res = insertRec(node.left, [...path, node]);
      node.left = res.node;
      if (!working) working = node;
      return { node: rebalanceAVL(node, 'insert'), inserted: res.inserted };
    } else {
      const res = insertRec(node.right, [...path, node]);
      node.right = res.node;
      if (!working) working = node;
      return { node: rebalanceAVL(node, 'insert'), inserted: res.inserted };
    }
  }

  function replaceChildInWorking(oldNode, newNode) {
    if (working === oldNode) {
      working = newNode;
      return;
    }
    const q = [working];
    while (q.length) {
      const c = q.shift();
      if (c.left === oldNode) { c.left = newNode; return; }
      if (c.right === oldNode) { c.right = newNode; return; }
      if (c.left) q.push(c.left);
      if (c.right) q.push(c.right);
    }
  }

  function rebalanceAVL(node, opName) {
    updateHeights(node);
    const bf = getBalanceFactor(node);
    if (bf >= -1 && bf <= 1) return node;

    let rotCase = '';
    const involved = { [node.id]: 'delete' }; // unbalanced node highlighted red first
    if (bf > 1) {
      const lbf = getBalanceFactor(node.left);
      rotCase = lbf >= 0 ? 'LL' : 'LR';
      if (node.left) involved[node.left.id] = 'orange';
      if (rotCase === 'LR' && node.left?.right) involved[node.left.right.id] = 'orange';
      if (rotCase === 'LL' && node.left?.left) involved[node.left.left.id] = 'orange';
    } else {
      const rbf = getBalanceFactor(node.right);
      rotCase = rbf <= 0 ? 'RR' : 'RL';
      if (node.right) involved[node.right.id] = 'orange';
      if (rotCase === 'RL' && node.right?.left) involved[node.right.left.id] = 'orange';
      if (rotCase === 'RR' && node.right?.right) involved[node.right.right.id] = 'orange';
    }

    steps.push({
      tree: cloneTree(working),
      highlights: involved,
      comparisonExpr: `Unbalanced at ${node.data} (BF = ${bf > 0 ? '+' + bf : bf}) -> ${rotCase} Rotation`,
      message: `Unbalanced node ${node.data} has Balance Factor = ${bf > 0 ? '+' + bf : bf}. Required fix: ${rotCase} Rotation.`,
      codeLine: `case_${rotCase.toLowerCase()}`,
      variables: { unbalanced: node.data, bf, rotation: rotCase, comparisons, rotations },
      comparisons,
      rotations,
    });

    let newSubtreeRoot = node;
    if (rotCase === 'LL') {
      rotations++;
      newSubtreeRoot = avlRightRotate(node);
      replaceChildInWorking(node, newSubtreeRoot);
    } else if (rotCase === 'RR') {
      rotations++;
      newSubtreeRoot = avlLeftRotate(node);
      replaceChildInWorking(node, newSubtreeRoot);
    } else if (rotCase === 'LR') {
      rotations++;
      const child = node.left;
      node.left = avlLeftRotate(child);
      updateHeights(working);
      steps.push({
        tree: cloneTree(working),
        highlights: { [node.id]: 'delete', [node.left.id]: 'orange' },
        comparisonExpr: `LR Step 1: Left-Rotate(${child.data})`,
        message: `LR Step 1: Performed Left Rotation on left child ${child.data}. Next: Right Rotation on ${node.data}.`,
        codeLine: 'lr_step1',
        variables: { rotation: 'LR (1/2)', rotations },
        comparisons,
        rotations,
      });
      rotations++;
      newSubtreeRoot = avlRightRotate(node);
      replaceChildInWorking(node, newSubtreeRoot);
    } else if (rotCase === 'RL') {
      rotations++;
      const child = node.right;
      node.right = avlRightRotate(child);
      updateHeights(working);
      steps.push({
        tree: cloneTree(working),
        highlights: { [node.id]: 'delete', [node.right.id]: 'orange' },
        comparisonExpr: `RL Step 1: Right-Rotate(${child.data})`,
        message: `RL Step 1: Performed Right Rotation on right child ${child.data}. Next: Left Rotation on ${node.data}.`,
        codeLine: 'rl_step1',
        variables: { rotation: 'RL (1/2)', rotations },
        comparisons,
        rotations,
      });
      rotations++;
      newSubtreeRoot = avlLeftRotate(node);
      replaceChildInWorking(node, newSubtreeRoot);
    }

    updateHeights(working);
    steps.push({
      tree: cloneTree(working),
      highlights: { [newSubtreeRoot.id]: 'found' },
      comparisonExpr: `${rotCase} Rotation Complete`,
      message: `${rotCase} Rotation complete! Subtree root is now ${newSubtreeRoot.data} (BF = ${getBalanceFactor(newSubtreeRoot)}). Heights updated.`,
      codeLine: 'rebalanced',
      variables: { newRoot: newSubtreeRoot.data, bf: getBalanceFactor(newSubtreeRoot), rotations },
      comparisons,
      rotations,
    });

    return newSubtreeRoot;
  }

  if (!working) {
    working = createTreeNode(allocator, key);
    updateHeights(working);
    steps.push({
      tree: cloneTree(working),
      highlights: { [working.id]: 'found' },
      comparisonExpr: `Inserted root ${key}`,
      message: `AVL Tree was empty. Allocated root ${key} (${working.addr}, h=0, BF=0).`,
      codeLine: 'alloc_root',
      memoryEvents: [{ addr: working.addr, type: 'alloc' }],
      freedBlocks: allocator.freed.map((f) => ({ ...f })),
      comparisons: 0,
      rotations: 0,
    });
    return { root: working, comparisons: 0, rotations: 0, steps };
  }

  // Insert cleanly first via recursive path so working tree stays coherent during step capture
  function insertStepwise(node) {
    if (!node) {
      const n = createTreeNode(allocator, key);
      n.height = 0;
      return { node: n, created: n };
    }
    comparisons++;
    const goLeft = key < node.data;
    steps.push({
      tree: cloneTree(working),
      highlights: { [node.id]: 'active' },
      comparisonExpr: goLeft ? `${key} < ${node.data} -> Left` : `${key} > ${node.data} -> Right`,
      message: `Comparison #${comparisons}: ${key} ${goLeft ? '<' : '>'} ${node.data}.`,
      codeLine: goLeft ? 'go_left' : 'go_right',
      variables: { key, curr: node.data, comparisons },
      comparisons,
      rotations,
    });
    if (goLeft) {
      const r = insertStepwise(node.left);
      node.left = r.node;
      if (!r.announced) {
        r.announced = true;
        updateHeights(working);
        steps.push({
          tree: cloneTree(working),
          highlights: { [r.created.id]: 'found', [node.id]: 'visited' },
          comparisonExpr: `Inserted ${key}`,
          message: `Inserted ${key} (${r.created.addr}) as left child of ${node.data}. Checking balance factors upward...`,
          codeLine: 'attach',
          memoryEvents: [{ addr: r.created.addr, type: 'alloc' }],
          comparisons,
          rotations,
        });
      }
      const balanced = rebalanceAVL(node, 'insert');
      return { node: balanced, created: r.created, announced: true };
    } else {
      const r = insertStepwise(node.right);
      node.right = r.node;
      if (!r.announced) {
        r.announced = true;
        updateHeights(working);
        steps.push({
          tree: cloneTree(working),
          highlights: { [r.created.id]: 'found', [node.id]: 'visited' },
          comparisonExpr: `Inserted ${key}`,
          message: `Inserted ${key} (${r.created.addr}) as right child of ${node.data}. Checking balance factors upward...`,
          codeLine: 'attach',
          memoryEvents: [{ addr: r.created.addr, type: 'alloc' }],
          comparisons,
          rotations,
        });
      }
      const balanced = rebalanceAVL(node, 'insert');
      return { node: balanced, created: r.created, announced: true };
    }
  }

  const finalRes = insertStepwise(working);
  working = finalRes.node;
  updateHeights(working);
  steps.push({
    tree: cloneTree(working),
    highlights: { [finalRes.created.id]: 'found' },
    comparisonExpr: `AVL Balanced (${comparisons} comp, ${rotations} rot)`,
    message: `AVL insertion of ${key} finished: ${comparisons} comparisons, ${rotations} rotation(s).`,
    codeLine: 'done',
    variables: { key, comparisons, rotations },
    freedBlocks: allocator.freed.map((f) => ({ ...f })),
    comparisons,
    rotations,
  });

  return { root: working, comparisons, rotations, steps };
}

export function avlDeleteSteps(root, key, allocator) {
  if (!root) return { error: 'Cannot delete from an empty AVL Tree.', root, comparisons: 0, rotations: 0, steps: [] };
  if (!findNodeByValue(root, key)) {
    return { error: `Value ${key} not found in AVL Tree.`, root, comparisons: 0, rotations: 0, steps: [] };
  }

  const steps = [];
  let working = cloneTree(root);
  let comparisons = 0;
  let rotations = 0;

  function replaceInWorking(oldNode, newNode) {
    if (working === oldNode) { working = newNode; return; }
    const q = [working];
    while (q.length) {
      const c = q.shift();
      if (c.left === oldNode) { c.left = newNode; return; }
      if (c.right === oldNode) { c.right = newNode; return; }
      if (c.left) q.push(c.left);
      if (c.right) q.push(c.right);
    }
  }

  function rebalance(node) {
    if (!node) return null;
    updateHeights(node);
    const bf = getBalanceFactor(node);
    if (bf >= -1 && bf <= 1) return node;

    let rotCase = '';
    if (bf > 1) rotCase = getBalanceFactor(node.left) >= 0 ? 'LL' : 'LR';
    else rotCase = getBalanceFactor(node.right) <= 0 ? 'RR' : 'RL';

    steps.push({
      tree: cloneTree(working),
      highlights: { [node.id]: 'delete' },
      comparisonExpr: `Unbalanced at ${node.data} (BF=${bf}) -> ${rotCase}`,
      message: `After deletion, node ${node.data} has BF = ${bf}. Applying ${rotCase} Rotation.`,
      codeLine: `case_${rotCase.toLowerCase()}`,
      comparisons,
      rotations,
    });

    let res = node;
    if (rotCase === 'LL') {
      rotations++;
      res = avlRightRotate(node);
    } else if (rotCase === 'RR') {
      rotations++;
      res = avlLeftRotate(node);
    } else if (rotCase === 'LR') {
      rotations += 2;
      node.left = avlLeftRotate(node.left);
      res = avlRightRotate(node);
    } else {
      rotations += 2;
      node.right = avlRightRotate(node.right);
      res = avlLeftRotate(node);
    }
    replaceInWorking(node, res);
    updateHeights(working);
    steps.push({
      tree: cloneTree(working),
      highlights: { [res.id]: 'found' },
      comparisonExpr: `${rotCase} Rebalance Done`,
      message: `${rotCase} rebalance complete. New subtree root: ${res.data} (BF=${getBalanceFactor(res)}).`,
      codeLine: 'rebalanced',
      comparisons,
      rotations,
    });
    return res;
  }

  function delRec(node, targetKey) {
    if (!node) return null;
    comparisons++;
    if (targetKey < node.data) {
      steps.push({
        tree: cloneTree(working),
        highlights: { [node.id]: 'active' },
        comparisonExpr: `${targetKey} < ${node.data} -> Left`,
        message: `Searching: ${targetKey} < ${node.data}, moving left.`,
        codeLine: 'search_left',
        comparisons,
        rotations,
      });
      node.left = delRec(node.left, targetKey);
    } else if (targetKey > node.data) {
      steps.push({
        tree: cloneTree(working),
        highlights: { [node.id]: 'active' },
        comparisonExpr: `${targetKey} > ${node.data} -> Right`,
        message: `Searching: ${targetKey} > ${node.data}, moving right.`,
        codeLine: 'search_right',
        comparisons,
        rotations,
      });
      node.right = delRec(node.right, targetKey);
    } else {
      steps.push({
        tree: cloneTree(working),
        highlights: { [node.id]: 'delete' },
        comparisonExpr: `Found ${targetKey}`,
        message: `Located ${targetKey} (${node.addr}) for AVL deletion.`,
        codeLine: 'found',
        comparisons,
        rotations,
      });
      if (!node.left || !node.right) {
        const temp = node.left || node.right;
        allocator.recordFree(node);
        replaceInWorking(node, temp);
        if (working) updateHeights(working);
        steps.push({
          tree: cloneTree(working),
          highlights: temp ? { [temp.id]: 'found' } : {},
          comparisonExpr: `Removed ${targetKey}`,
          message: `Freed ${node.addr}; checking balance factors back to root.`,
          codeLine: 'free_node',
          memoryEvents: [{ addr: node.addr, type: 'free' }],
          comparisons,
          rotations,
        });
        return temp;
      }
      let succ = node.right;
      while (succ.left) succ = succ.left;
      node.data = succ.data;
      steps.push({
        tree: cloneTree(working),
        highlights: { [node.id]: 'orange', [succ.id]: 'delete' },
        comparisonExpr: `Successor = ${succ.data}`,
        message: `Two children: copied inorder successor ${succ.data} into node, now deleting duplicate ${succ.data} from right subtree.`,
        codeLine: 'copy_successor',
        comparisons,
        rotations,
      });
      node.right = delRec(node.right, succ.data);
    }
    return rebalance(node);
  }

  working = delRec(working, key);
  if (working) updateHeights(working);
  steps.push({
    tree: cloneTree(working),
    highlights: {},
    comparisonExpr: `AVL Deletion Complete`,
    message: `Deleted ${key} cleanly (${comparisons} comparisons, ${rotations} rotations).`,
    codeLine: 'done',
    freedBlocks: allocator.freed.map((f) => ({ ...f })),
    comparisons,
    rotations,
  });

  return { root: working, comparisons, rotations, steps };
}

/* ============================================================================
 * 3. RED-BLACK TREE (Exact CLRS Insert + Delete + Live 5-Property Checklist)
 * ========================================================================== */

function attachParents(node, parent = null, map = new Map()) {
  if (!node) return map;
  map.set(node, parent);
  attachParents(node.left, node, map);
  attachParents(node.right, node, map);
  return map;
}

export function rbtInsertSteps(root, key, allocator) {
  if (findNodeByValue(root, key)) {
    return { error: `Duplicate key ${key} rejected: Red-Black Tree requires unique keys.`, root, comparisons: 0, rotations: 0, steps: [] };
  }

  const steps = [];
  let working = cloneTree(root);
  let comparisons = 0;
  let rotations = 0;

  const pushRB = (hl, msg, codeLine, vars = {}, memEvents = []) => {
    const rbCheck = validateRedBlackTree(working);
    steps.push({
      tree: cloneTree(working),
      highlights: hl,
      rbStatus: rbCheck,
      message: msg,
      codeLine,
      variables: { ...vars, comparisons, rotations },
      memoryEvents: memEvents,
      freedBlocks: allocator.freed.map((f) => ({ ...f })),
      comparisons,
      rotations,
    });
  };

  const z = createTreeNode(allocator, key, { color: 'RED' });

  if (!working) {
    working = z;
    pushRB({ [z.id]: 'active' }, `Inserted new RED node ${key} as root (temporary Property 2 violation: Root is RED).`, 'insert_node', { z: key });
    z.color = 'BLACK';
    updateHeights(working);
    pushRB({ [z.id]: 'found' }, `Recolored root ${key} to BLACK to satisfy Property 2 (Root must be BLACK).`, 'fix_root', { root: key }, [{ addr: z.addr, type: 'alloc' }]);
    return { root: working, comparisons: 0, rotations: 0, steps };
  }

  const parentMap = attachParents(working);
  let y = null;
  let x = working;

  while (x) {
    comparisons++;
    y = x;
    const goLeft = key < x.data;
    pushRB(
      { [x.id]: 'active' },
      `BST Descent (Comparison #${comparisons}): ${key} ${goLeft ? '<' : '>'} ${x.data} -> go ${goLeft ? 'LEFT' : 'RIGHT'}.`,
      goLeft ? 'go_left' : 'go_right',
      { curr: x.data, key }
    );
    x = goLeft ? x.left : x.right;
  }

  parentMap.set(z, y);
  if (key < y.data) y.left = z;
  else y.right = z;
  updateHeights(working);

  pushRB(
    { [z.id]: 'found' },
    `Inserted new RED node ${key} under ${y.color} parent ${y.data}. Checking Red-Black properties...`,
    'insert_node',
    { z: key, parent: y.data },
    [{ addr: z.addr, type: 'alloc' }]
  );

  function leftRotate(node) {
    rotations++;
    const right = node.right;
    const p = parentMap.get(node);
    node.right = right.left;
    if (right.left) parentMap.set(right.left, node);
    parentMap.set(right, p);
    if (!p) working = right;
    else if (node === p.left) p.left = right;
    else p.right = right;
    right.left = node;
    parentMap.set(node, right);
    updateHeights(working);
  }

  function rightRotate(node) {
    rotations++;
    const left = node.left;
    const p = parentMap.get(node);
    node.left = left.right;
    if (left.right) parentMap.set(left.right, node);
    parentMap.set(left, p);
    if (!p) working = left;
    else if (node === p.right) p.right = left;
    else p.left = left;
    left.right = node;
    parentMap.set(node, left);
    updateHeights(working);
  }

  let curr = z;
  while (curr !== working && parentMap.get(curr)?.color === 'RED') {
    const p = parentMap.get(curr);
    const gp = parentMap.get(p);
    if (!gp) break;

    if (p === gp.left) {
      const uncle = gp.right;
      if (uncle && uncle.color === 'RED') {
        // Case 1: Uncle is RED -> recolor P, U black; GP red
        pushRB(
          { [curr.id]: 'delete', [p.id]: 'delete', [uncle.id]: 'orange', [gp.id]: 'active' },
          `RED-RED violation (${curr.data} & parent ${p.data}). Case 1: Uncle ${uncle.data} is RED -> Recolor Parent & Uncle BLACK, Grandparent ${gp.data} RED.`,
          'case1_uncle_red',
          { z: curr.data, p: p.data, uncle: uncle.data, gp: gp.data }
        );
        p.color = 'BLACK';
        uncle.color = 'BLACK';
        gp.color = 'RED';
        curr = gp;
        pushRB({ [curr.id]: 'active' }, `Recoloring complete. Continuing check at grandparent ${curr.data}.`, 'recolor_done', { z: curr.data });
      } else {
        if (curr === p.right) {
          // Case 2: Triangle -> Left rotate P
          pushRB(
            { [curr.id]: 'orange', [p.id]: 'orange', [gp.id]: 'active' },
            `Case 2 (LR Triangle): Uncle is BLACK and ${curr.data} is right child -> Left-Rotate(${p.data}).`,
            'case2_rotate',
            { z: curr.data, p: p.data }
          );
          curr = p;
          leftRotate(curr);
        }
        // Case 3: Line -> Recolor P black, GP red, Right rotate GP
        const p2 = parentMap.get(curr);
        const gp2 = parentMap.get(p2);
        pushRB(
          { [curr.id]: 'orange', [p2.id]: 'orange', [gp2.id]: 'orange' },
          `Case 3 (LL Line): Recolor ${p2.data} BLACK, ${gp2.data} RED, and Right-Rotate(${gp2.data}).`,
          'case3_rotate',
          { p: p2.data, gp: gp2.data }
        );
        p2.color = 'BLACK';
        gp2.color = 'RED';
        rightRotate(gp2);
        pushRB({ [p2.id]: 'found' }, `Right-Rotation at ${gp2.data} complete. Local black-height & Red-Black rules restored.`, 'rotate_done', { subtreeRoot: p2.data });
      }
    } else {
      const uncle = gp.left;
      if (uncle && uncle.color === 'RED') {
        pushRB(
          { [curr.id]: 'delete', [p.id]: 'delete', [uncle.id]: 'orange', [gp.id]: 'active' },
          `RED-RED violation (${curr.data} & parent ${p.data}). Case 1 (Mirror): Uncle ${uncle.data} is RED -> Recolor Parent & Uncle BLACK, Grandparent ${gp.data} RED.`,
          'case1_uncle_red',
          { z: curr.data, p: p.data, uncle: uncle.data, gp: gp.data }
        );
        p.color = 'BLACK';
        uncle.color = 'BLACK';
        gp.color = 'RED';
        curr = gp;
        pushRB({ [curr.id]: 'active' }, `Recoloring complete. Continuing check at grandparent ${curr.data}.`, 'recolor_done', { z: curr.data });
      } else {
        if (curr === p.left) {
          pushRB(
            { [curr.id]: 'orange', [p.id]: 'orange', [gp.id]: 'active' },
            `Case 2 (RL Triangle): Uncle is BLACK and ${curr.data} is left child -> Right-Rotate(${p.data}).`,
            'case2_rotate',
            { z: curr.data, p: p.data }
          );
          curr = p;
          rightRotate(curr);
        }
        const p2 = parentMap.get(curr);
        const gp2 = parentMap.get(p2);
        pushRB(
          { [curr.id]: 'orange', [p2.id]: 'orange', [gp2.id]: 'orange' },
          `Case 3 (RR Line): Recolor ${p2.data} BLACK, ${gp2.data} RED, and Left-Rotate(${gp2.data}).`,
          'case3_rotate',
          { p: p2.data, gp: gp2.data }
        );
        p2.color = 'BLACK';
        gp2.color = 'RED';
        leftRotate(gp2);
        pushRB({ [p2.id]: 'found' }, `Left-Rotation at ${gp2.data} complete.`, 'rotate_done', { subtreeRoot: p2.data });
      }
    }
  }

  if (working.color !== 'BLACK') {
    working.color = 'BLACK';
    pushRB({ [working.id]: 'found' }, `Ensured root ${working.data} is BLACK (Property 2).`, 'fix_root', { root: working.data });
  } else {
    updateHeights(working);
    pushRB({ [z.id]: 'found' }, `Red-Black Tree insertion of ${key} complete and all 5 properties verified!`, 'done', { key });
  }

  return { root: working, comparisons, rotations, steps };
}

export function rbtDeleteSteps(root, key, allocator) {
  if (!root) return { error: 'Cannot delete from an empty Red-Black Tree.', root, comparisons: 0, rotations: 0, steps: [] };
  if (!findNodeByValue(root, key)) {
    return { error: `Value ${key} not found in Red-Black Tree.`, root, comparisons: 0, rotations: 0, steps: [] };
  }

  const steps = [];
  let working = cloneTree(root);
  let comparisons = 0;
  let rotations = 0;
  const parentMap = attachParents(working);

  const pushRB = (hl, msg, codeLine, vars = {}, memEvents = []) => {
    const rbCheck = validateRedBlackTree(working);
    steps.push({
      tree: cloneTree(working),
      highlights: hl,
      rbStatus: rbCheck,
      message: msg,
      codeLine,
      variables: { ...vars, comparisons, rotations },
      memoryEvents: memEvents,
      freedBlocks: allocator.freed.map((f) => ({ ...f })),
      comparisons,
      rotations,
    });
  };

  let z = working;
  while (z && z.data !== key) {
    comparisons++;
    const goLeft = key < z.data;
    pushRB({ [z.id]: 'active' }, `Searching: ${key} ${goLeft ? '<' : '>'} ${z.data}.`, goLeft ? 'go_left' : 'go_right', { curr: z.data });
    z = goLeft ? z.left : z.right;
  }
  comparisons++;
  pushRB({ [z.id]: 'delete' }, `Found ${key} (${z.color}) for Red-Black deletion.`, 'found', { z: z.data, color: z.color });

  function leftRotate(node) {
    rotations++;
    const right = node.right;
    const p = parentMap.get(node);
    node.right = right.left;
    if (right.left) parentMap.set(right.left, node);
    parentMap.set(right, p);
    if (!p) working = right;
    else if (node === p.left) p.left = right;
    else p.right = right;
    right.left = node;
    parentMap.set(node, right);
    updateHeights(working);
  }

  function rightRotate(node) {
    rotations++;
    const left = node.left;
    const p = parentMap.get(node);
    node.left = left.right;
    if (left.right) parentMap.set(left.right, node);
    parentMap.set(left, p);
    if (!p) working = left;
    else if (node === p.right) p.right = left;
    else p.left = left;
    left.right = node;
    parentMap.set(node, left);
    updateHeights(working);
  }

  function transplant(u, v) {
    const up = parentMap.get(u);
    if (!up) working = v;
    else if (u === up.left) up.left = v;
    else up.right = v;
    if (v) parentMap.set(v, up);
    return up;
  }

  const isRed = (n) => Boolean(n && n.color === 'RED');
  const isBlack = (n) => !n || n.color === 'BLACK';

  let y = z;
  let yOrigColor = y.color;
  let x = null;
  let xParent = null;

  if (!z.left) {
    x = z.right;
    xParent = transplant(z, z.right);
    allocator.recordFree(z);
  } else if (!z.right) {
    x = z.left;
    xParent = transplant(z, z.left);
    allocator.recordFree(z);
  } else {
    y = z.right;
    while (y.left) y = y.left;
    yOrigColor = y.color;
    x = y.right;
    if (parentMap.get(y) === z) {
      xParent = y;
      if (x) parentMap.set(x, y);
    } else {
      xParent = transplant(y, y.right);
      y.right = z.right;
      if (y.right) parentMap.set(y.right, y);
    }
    transplant(z, y);
    y.left = z.left;
    if (y.left) parentMap.set(y.left, y);
    y.color = z.color;
    allocator.recordFree(z);
  }

  if (working) updateHeights(working);
  pushRB(
    x ? { [x.id]: 'active' } : {},
    `Removed node ${key} (original removed color: ${yOrigColor}). ${yOrigColor === 'BLACK' && working ? 'BLACK node removed -> running Double-Black fixup!' : 'Red node removed -> black-height unchanged.'}`,
    'transplant',
    { removedColor: yOrigColor },
    [{ addr: z.addr, type: 'free' }]
  );

  if (yOrigColor === 'BLACK' && working) {
    while (x !== working && isBlack(x)) {
      const p = x ? parentMap.get(x) : xParent;
      if (!p) break;
      if (x === p.left) {
        let w = p.right;
        if (isRed(w)) {
          pushRB({ [p.id]: 'orange', [w.id]: 'orange' }, `Delete Fixup Case 1: Sibling ${w.data} is RED -> Recolor & Left-Rotate(${p.data}).`, 'del_case1', { w: w.data });
          w.color = 'BLACK';
          p.color = 'RED';
          leftRotate(p);
          w = p.right;
        }
        if (w && isBlack(w.left) && isBlack(w.right)) {
          pushRB({ [w.id]: 'active', [p.id]: 'active' }, `Delete Fixup Case 2: Sibling ${w.data} and both children are BLACK -> Recolor ${w.data} RED, push double-black up to ${p.data}.`, 'del_case2', { w: w.data });
          w.color = 'RED';
          x = p;
          xParent = parentMap.get(x);
        } else if (w) {
          if (isBlack(w.right)) {
            pushRB({ [w.id]: 'orange' }, `Delete Fixup Case 3: Sibling ${w.data}'s far child is BLACK -> Recolor & Right-Rotate(${w.data}).`, 'del_case3', { w: w.data });
            if (w.left) w.left.color = 'BLACK';
            w.color = 'RED';
            rightRotate(w);
            w = p.right;
          }
          if (w) {
            pushRB({ [w.id]: 'orange', [p.id]: 'orange' }, `Delete Fixup Case 4: Sibling ${w.data}'s far child is RED -> Recolor & Left-Rotate(${p.data}).`, 'del_case4', { w: w.data });
            w.color = p.color;
            p.color = 'BLACK';
            if (w.right) w.right.color = 'BLACK';
            leftRotate(p);
          }
          x = working;
          break;
        } else {
          x = p;
          xParent = parentMap.get(x);
        }
      } else {
        let w = p.left;
        if (isRed(w)) {
          pushRB({ [p.id]: 'orange', [w.id]: 'orange' }, `Delete Fixup Case 1 (Mirror): Sibling ${w.data} is RED -> Recolor & Right-Rotate(${p.data}).`, 'del_case1', { w: w.data });
          w.color = 'BLACK';
          p.color = 'RED';
          rightRotate(p);
          w = p.left;
        }
        if (w && isBlack(w.right) && isBlack(w.left)) {
          pushRB({ [w.id]: 'active', [p.id]: 'active' }, `Delete Fixup Case 2 (Mirror): Sibling ${w.data} and both children BLACK -> Recolor ${w.data} RED, push up to ${p.data}.`, 'del_case2', { w: w.data });
          w.color = 'RED';
          x = p;
          xParent = parentMap.get(x);
        } else if (w) {
          if (isBlack(w.left)) {
            pushRB({ [w.id]: 'orange' }, `Delete Fixup Case 3 (Mirror): Far child BLACK -> Recolor & Left-Rotate(${w.data}).`, 'del_case3', { w: w.data });
            if (w.right) w.right.color = 'BLACK';
            w.color = 'RED';
            leftRotate(w);
            w = p.left;
          }
          if (w) {
            pushRB({ [w.id]: 'orange', [p.id]: 'orange' }, `Delete Fixup Case 4 (Mirror): Far child RED -> Recolor & Right-Rotate(${p.data}).`, 'del_case4', { w: w.data });
            w.color = p.color;
            p.color = 'BLACK';
            if (w.left) w.left.color = 'BLACK';
            rightRotate(p);
          }
          x = working;
          break;
        } else {
          x = p;
          xParent = parentMap.get(x);
        }
      }
    }
    if (x) x.color = 'BLACK';
  }

  if (working) {
    working.color = 'BLACK';
    updateHeights(working);
  }
  pushRB({}, `Red-Black Tree deletion of ${key} complete and all 5 properties verified!`, 'done', { key });
  return { root: working, comparisons, rotations, steps };
}
