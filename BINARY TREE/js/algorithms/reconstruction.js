/**
 * Tree Reconstruction Engine:
 * - Inorder + Preorder -> Unique Binary Tree (distinct values)
 * - Inorder + Postorder -> Unique Binary Tree (distinct values)
 * - Level-Order (with null placeholders) -> Binary Tree
 * Produces step-by-step recursive construction frames highlighting root selection
 * and left/right subtree slices, plus an interactive ambiguity demo for Preorder + Postorder.
 */

import { cloneTree, createTreeNode, updateHeights } from '../tree-core.js';

export function parseTokenList(input, allowNull = false) {
  const parts = String(input || '')
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const res = [];
  for (const p of parts) {
    if (allowNull && (p.toLowerCase() === 'null' || p === '#' || p === '-')) {
      res.push(null);
      continue;
    }
    const n = Number(p);
    if (!Number.isSafeInteger(n) || Math.abs(n) > 9999) {
      return { error: `Invalid integer value "${p}". Use integers between -9999 and 9999${allowNull ? ' (or null)' : ''}.` };
    }
    res.push(n);
  }
  return { values: res };
}

function validateTraversalPair(inorder, other, otherName) {
  if (!inorder.length || !other.length) {
    return 'Both traversal sequences must be non-empty.';
  }
  if (inorder.length !== other.length) {
    return `Length mismatch: Inorder has ${inorder.length} elements, while ${otherName} has ${other.length}.`;
  }
  if (new Set(inorder).size !== inorder.length) {
    return 'Duplicate values detected in Inorder. Distinct values are required to uniquely locate subtree splits.';
  }
  if (new Set(other).size !== other.length) {
    return `Duplicate values detected in ${otherName}. Distinct values are required for unambiguous reconstruction.`;
  }
  const setIn = new Set(inorder);
  for (const v of other) {
    if (!setIn.has(v)) {
      return `Mismatch: value ${v} appears in ${otherName} but not in Inorder.`;
    }
  }
  return null;
}

export function reconstructFromInPreSteps(inorder, preorder, allocator) {
  const err = validateTraversalPair(inorder, preorder, 'Preorder');
  if (err) return { error: err, root: null, steps: [] };

  const inMap = new Map(inorder.map((v, i) => [v, i]));
  const steps = [];
  let rootRef = null;
  let preIdx = 0;

  function build(inStart, inEnd, parent = null, side = null) {
    if (inStart > inEnd) return null;
    const rootVal = preorder[preIdx++];
    const inRootIdx = inMap.get(rootVal);

    if (inRootIdx < inStart || inRootIdx > inEnd) {
      throw new Error(`Impossible traversal pair: Preorder element ${rootVal} falls outside Inorder slice [${inorder.slice(inStart, inEnd + 1).join(', ')}].`);
    }

    const node = createTreeNode(allocator, rootVal);
    if (!parent) rootRef = node;
    else parent[side] = node;
    if (rootRef) updateHeights(rootRef);

    const leftSlice = inorder.slice(inStart, inRootIdx);
    const rightSlice = inorder.slice(inRootIdx + 1, inEnd + 1);

    steps.push({
      tree: cloneTree(rootRef),
      highlights: { [node.id]: 'found', ...(parent ? { [parent.id]: 'active' } : {}) },
      reconstructionState: {
        currentRoot: rootVal,
        inorderSlice: inorder.slice(inStart, inEnd + 1),
        leftSlice,
        rightSlice,
        preIndex: preIdx - 1,
      },
      message: `Picked root ${rootVal} from Preorder[${preIdx - 1}]. Split Inorder into Left [${leftSlice.join(', ') || '∅'}] and Right [${rightSlice.join(', ') || '∅'}].`,
      codeLine: 'pick_root',
      variables: { root: rootVal, leftLen: leftSlice.length, rightLen: rightSlice.length },
      comparisons: 0,
      rotations: 0,
    });

    node.left = build(inStart, inRootIdx - 1, node, 'left');
    node.right = build(inRootIdx + 1, inEnd, node, 'right');
    return node;
  }

  try {
    rootRef = build(0, inorder.length - 1);
    updateHeights(rootRef);
    steps.push({
      tree: cloneTree(rootRef),
      highlights: {},
      message: `Successfully reconstructed unique Binary Tree from Inorder + Preorder (${inorder.length} nodes).`,
      codeLine: 'done',
      comparisons: 0,
      rotations: 0,
    });
    return { root: rootRef, steps };
  } catch (e) {
    return { error: e.message, root: null, steps: [] };
  }
}

export function reconstructFromInPostSteps(inorder, postorder, allocator) {
  const err = validateTraversalPair(inorder, postorder, 'Postorder');
  if (err) return { error: err, root: null, steps: [] };

  const inMap = new Map(inorder.map((v, i) => [v, i]));
  const steps = [];
  let rootRef = null;
  let postIdx = postorder.length - 1;

  function build(inStart, inEnd, parent = null, side = null) {
    if (inStart > inEnd) return null;
    const rootVal = postorder[postIdx--];
    const inRootIdx = inMap.get(rootVal);

    if (inRootIdx < inStart || inRootIdx > inEnd) {
      throw new Error(`Impossible traversal pair: Postorder element ${rootVal} falls outside Inorder slice [${inorder.slice(inStart, inEnd + 1).join(', ')}].`);
    }

    const node = createTreeNode(allocator, rootVal);
    if (!parent) rootRef = node;
    else parent[side] = node;
    if (rootRef) updateHeights(rootRef);

    const leftSlice = inorder.slice(inStart, inRootIdx);
    const rightSlice = inorder.slice(inRootIdx + 1, inEnd + 1);

    steps.push({
      tree: cloneTree(rootRef),
      highlights: { [node.id]: 'found', ...(parent ? { [parent.id]: 'active' } : {}) },
      reconstructionState: {
        currentRoot: rootVal,
        inorderSlice: inorder.slice(inStart, inEnd + 1),
        leftSlice,
        rightSlice,
        postIndex: postIdx + 1,
      },
      message: `Picked root ${rootVal} from Postorder[${postIdx + 1}] (right-to-left). Split Inorder into Left [${leftSlice.join(', ') || '∅'}] and Right [${rightSlice.join(', ') || '∅'}]. Build Right subtree before Left.`,
      codeLine: 'pick_root',
      variables: { root: rootVal, leftLen: leftSlice.length, rightLen: rightSlice.length },
      comparisons: 0,
      rotations: 0,
    });

    // Postorder reversed hits Root -> Right -> Left
    node.right = build(inRootIdx + 1, inEnd, node, 'right');
    node.left = build(inStart, inRootIdx - 1, node, 'left');
    return node;
  }

  try {
    rootRef = build(0, inorder.length - 1);
    updateHeights(rootRef);
    steps.push({
      tree: cloneTree(rootRef),
      highlights: {},
      message: `Successfully reconstructed unique Binary Tree from Inorder + Postorder (${inorder.length} nodes).`,
      codeLine: 'done',
      comparisons: 0,
      rotations: 0,
    });
    return { root: rootRef, steps };
  } catch (e) {
    return { error: e.message, root: null, steps: [] };
  }
}

export function reconstructFromLevelOrderSteps(arr, allocator) {
  if (!arr || !arr.length || arr[0] === null) {
    return { error: 'Level-order input cannot start with null or be empty.', root: null, steps: [] };
  }

  const steps = [];
  const root = createTreeNode(allocator, arr[0]);
  updateHeights(root);
  const q = [root];
  let i = 1;

  steps.push({
    tree: cloneTree(root),
    highlights: { [root.id]: 'found' },
    message: `Allocated root ${arr[0]} from level-order[0].`,
    codeLine: 'init_root',
    comparisons: 0,
    rotations: 0,
  });

  while (q.length && i < arr.length) {
    const curr = q.shift();
    if (i < arr.length) {
      const lv = arr[i++];
      if (lv !== null) {
        curr.left = createTreeNode(allocator, lv);
        q.push(curr.left);
        updateHeights(root);
        steps.push({
          tree: cloneTree(root),
          highlights: { [curr.id]: 'active', [curr.left.id]: 'found' },
          message: `Attached LEFT child ${lv} under ${curr.data} (index ${i - 1}).`,
          codeLine: 'attach_left',
          comparisons: 0,
          rotations: 0,
        });
      }
    }
    if (i < arr.length) {
      const rv = arr[i++];
      if (rv !== null) {
        curr.right = createTreeNode(allocator, rv);
        q.push(curr.right);
        updateHeights(root);
        steps.push({
          tree: cloneTree(root),
          highlights: { [curr.id]: 'active', [curr.right.id]: 'found' },
          message: `Attached RIGHT child ${rv} under ${curr.data} (index ${i - 1}).`,
          codeLine: 'attach_right',
          comparisons: 0,
          rotations: 0,
        });
      }
    }
  }

  if (i < arr.length) {
    const remainingNonNull = arr.slice(i).some((v) => v !== null);
    if (remainingNonNull) {
      return {
        error: 'Malformed level-order input: non-null children specified after all parent slots were null.',
        root: null,
        steps: [],
      };
    }
  }

  steps.push({
    tree: cloneTree(root),
    highlights: {},
    message: 'Level-order reconstruction complete!',
    codeLine: 'done',
    comparisons: 0,
    rotations: 0,
  });

  return { root, steps };
}
