/**
 * Threaded Binary Tree Engine:
 * - Supports Left-Threaded, Right-Threaded, and Double-Threaded Binary Trees
 * - Builds and removes threads cleanly on any binary tree structure
 * - Performs stackless O(1) auxiliary space Inorder Traversal via thread pointers
 */

import { cloneTree, realLeft, realRight, updateHeights } from '../tree-core.js';

export function stripThreads(root) {
  if (!root) return null;
  function clear(n) {
    if (!n) return;
    if (n.lthread) n.left = null;
    if (n.rthread) n.right = null;
    n.lthread = false;
    n.rthread = false;
    clear(n.left);
    clear(n.right);
  }
  clear(root);
  return root;
}

export function applyThreading(root, threadMode = 'double') {
  if (!root) return null;
  stripThreads(root);

  const inorder = [];
  function collect(n) {
    if (!n) return;
    collect(n.left);
    inorder.push(n);
    collect(n.right);
  }
  collect(root);

  for (let i = 0; i < inorder.length; i++) {
    const curr = inorder[i];
    if ((threadMode === 'left' || threadMode === 'double') && !curr.left && i > 0) {
      curr.left = inorder[i - 1];
      curr.lthread = true;
    }
    if ((threadMode === 'right' || threadMode === 'double') && !curr.right && i < inorder.length - 1) {
      curr.right = inorder[i + 1];
      curr.rthread = true;
    }
  }
  updateHeights(root);
  return root;
}

export function extractThreadLinks(root) {
  const threads = [];
  if (!root) return threads;
  function walk(n) {
    if (!n) return;
    if (n.lthread && n.left) {
      threads.push({ fromId: n.id, toId: n.left.id, kind: 'predecessor', fromVal: n.data, toVal: n.left.data });
    }
    if (n.rthread && n.right) {
      threads.push({ fromId: n.id, toId: n.right.id, kind: 'successor', fromVal: n.data, toVal: n.right.data });
    }
    walk(realLeft(n));
    walk(realRight(n));
  }
  walk(root);
  return threads;
}

export function threadedInorderSteps(root, threadMode = 'double') {
  if (!root) {
    return { error: 'Tree is empty. Insert nodes first.', steps: [], output: [] };
  }
  const working = cloneTree(root);
  applyThreading(working, threadMode);

  const steps = [];
  const output = [];
  const visitedIds = new Set();

  const pushFrame = (activeId, edge, dir, msg, codeLine, vars = {}) => {
    const highlights = {};
    visitedIds.forEach((id) => { highlights[id] = 'visited'; });
    if (activeId) highlights[activeId] = 'active';
    steps.push({
      tree: cloneTree(working),
      highlights,
      activeEdge: edge,
      direction: dir,
      traversalOutput: [...output],
      auxStructure: {
        label: 'Auxiliary Stack Usage',
        mode: 'stack',
        items: ['O(1) Space — No Stack Used!'],
      },
      message: msg,
      codeLine,
      variables: { ...vars, auxSpace: 'O(1)' },
      comparisons: 0,
      rotations: 0,
    });
  };

  if (threadMode === 'left') {
    // Left-threaded supports stackless Reverse Inorder via left threads; explain clearly and trace!
    let curr = working;
    while (curr && !curr.rthread && curr.right) curr = curr.right;
    const revOut = [];
    while (curr) {
      revOut.push(curr.data);
      visitedIds.add(curr.id);
      pushFrame(
        curr.id,
        null,
        `Visit ${curr.data} (Reverse Inorder)`,
        `Left-Threaded mode follows inorder predecessor threads (lthread) without a stack! Visited ${curr.data}.`,
        'visit',
        { curr: curr.data }
      );
      if (curr.lthread) {
        const next = curr.left;
        pushFrame(
          next ? next.id : null,
          next ? [curr.id, next.id, 'lthread (pred)'] : null,
          `Follow Left Thread -> ${next ? next.data : 'NULL'}`,
          `lthread == 1 at ${curr.data}: jumping directly via left thread to predecessor ${next ? next.data : 'NULL'}.`,
          'follow_thread',
          { from: curr.data, to: next ? next.data : 'NULL' }
        );
        curr = next;
      } else {
        curr = curr.left;
        while (curr && !curr.rthread && curr.right) curr = curr.right;
      }
    }
    return { steps, output: revOut, modeNote: 'Left-Threaded Reverse Inorder (stackless)' };
  }

  // Right-Threaded or Double-Threaded: Stackless Forward Inorder Traversal
  function leftmost(node) {
    let c = node;
    while (c && !c.lthread && c.left) {
      const next = c.left;
      pushFrame(
        next.id,
        [c.id, next.id, 'left child'],
        `Descend Left -> ${next.data}`,
        `Moving down actual left child pointer from ${c.data} to ${next.data}.`,
        'leftmost',
        { curr: next.data }
      );
      c = next;
    }
    return c;
  }

  let curr = leftmost(working);
  while (curr) {
    output.push(curr.data);
    visitedIds.add(curr.id);
    pushFrame(
      curr.id,
      null,
      `Visit ${curr.data} (Stackless)`,
      `Visited ${curr.data} in O(1) auxiliary space (no recursion or stack).`,
      'visit',
      { curr: curr.data, rthread: curr.rthread ? 1 : 0 }
    );

    if (curr.rthread) {
      const next = curr.right;
      pushFrame(
        next ? next.id : null,
        next ? [curr.id, next.id, 'rthread (succ)'] : null,
        `Follow Right Thread -> ${next ? next.data : 'NULL'}`,
        `rthread == 1 at ${curr.data}: following successor thread directly to ${next ? next.data : 'NULL'}.`,
        'follow_thread',
        { from: curr.data, to: next ? next.data : 'NULL' }
      );
      curr = next;
    } else {
      curr = leftmost(curr.right);
    }
  }

  pushFrame(null, null, 'Complete', `Stackless Threaded Inorder complete: [${output.join(', ')}].`, 'done');
  return { steps, output };
}
