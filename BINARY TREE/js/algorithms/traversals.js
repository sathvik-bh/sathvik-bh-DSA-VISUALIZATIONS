/**
 * Binary Tree Traversal Step Generators:
 * - Depth-First: Inorder, Preorder, Postorder (Recursive & Iterative)
 * - Breadth-First: Level Order, Reverse Level Order, Zigzag Level Order
 * Tracks recursion stack / explicit stack / BFS queue, active parent->child edge,
 * direction label, visited sequence, and C code line tags.
 */

import { cloneTree, realLeft, realRight } from '../tree-core.js';

export function computeAllTraversals(root) {
  const inorder = [];
  const preorder = [];
  const postorder = [];
  const level = [];
  const reverseLevel = [];
  const zigzag = [];

  if (!root) {
    return { inorder, preorder, postorder, level, reverseLevel, zigzag };
  }

  function dfs(n) {
    if (!n) return;
    preorder.push(n.data);
    dfs(realLeft(n));
    inorder.push(n.data);
    dfs(realRight(n));
    postorder.push(n.data);
  }
  dfs(root);

  const q = [root];
  const levels = [];
  while (q.length) {
    const size = q.length;
    const row = [];
    for (let i = 0; i < size; i++) {
      const c = q.shift();
      row.push(c.data);
      level.push(c.data);
      if (realLeft(c)) q.push(realLeft(c));
      if (realRight(c)) q.push(realRight(c));
    }
    levels.push(row);
  }

  for (let i = levels.length - 1; i >= 0; i--) {
    reverseLevel.push(...levels[i]);
  }
  levels.forEach((row, idx) => {
    zigzag.push(...(idx % 2 === 0 ? row : [...row].reverse()));
  });

  return { inorder, preorder, postorder, level, reverseLevel, zigzag };
}

export function generateTraversalSteps(root, kind, mode = 'recursive') {
  if (!root) {
    return { error: 'Tree is empty. Insert or load nodes before running a traversal.', steps: [] };
  }

  const steps = [];
  const visitedIds = new Set();
  const output = [];
  const baseTree = cloneTree(root);

  const pushFrame = ({
    activeId = null,
    activeEdge = null,
    direction = '',
    message = '',
    codeLine = '',
    auxLabel = 'Call Stack',
    auxItems = [],
    auxMode = 'stack',
    vars = {},
  }) => {
    const highlights = {};
    visitedIds.forEach((id) => {
      highlights[id] = 'visited';
    });
    if (activeId) highlights[activeId] = 'active';
    steps.push({
      tree: cloneTree(baseTree),
      highlights,
      activeEdge,
      direction,
      traversalOutput: [...output],
      auxStructure: {
        label: auxLabel,
        mode: auxMode,
        items: [...auxItems],
      },
      message,
      codeLine,
      variables: { ...vars, visited: output.length },
      comparisons: 0,
      rotations: 0,
    });
  };

  if (kind === 'inorder' || kind === 'preorder' || kind === 'postorder') {
    if (mode === 'iterative') {
      const stack = [];
      if (kind === 'preorder') {
        stack.push(baseTree);
        pushFrame({
          activeId: baseTree.id,
          direction: 'Initialize Stack',
          message: `Push root ${baseTree.data} onto explicit stack.`,
          codeLine: 'init_stack',
          auxLabel: 'Explicit Stack (Top -> Bottom)',
          auxItems: stack.map((n) => `${n.data}`),
          vars: { stackSize: stack.length },
        });
        while (stack.length) {
          const curr = stack.pop();
          output.push(curr.data);
          visitedIds.add(curr.id);
          pushFrame({
            activeId: curr.id,
            direction: 'Pop & Visit Root',
            message: `Popped ${curr.data} from stack and recorded it in Preorder output.`,
            codeLine: 'visit',
            auxLabel: 'Explicit Stack (Top -> Bottom)',
            auxItems: [...stack].reverse().map((n) => `${n.data}`),
            vars: { curr: curr.data },
          });
          const r = realRight(curr);
          const l = realLeft(curr);
          if (r) {
            stack.push(r);
            pushFrame({
              activeId: r.id,
              activeEdge: [curr.id, r.id, 'push right'],
              direction: 'Push Right Child',
              message: `Pushed right child ${r.data} onto stack (processed after left).`,
              codeLine: 'push_right',
              auxLabel: 'Explicit Stack (Top -> Bottom)',
              auxItems: [...stack].reverse().map((n) => `${n.data}`),
              vars: { curr: curr.data, pushed: r.data },
            });
          }
          if (l) {
            stack.push(l);
            pushFrame({
              activeId: l.id,
              activeEdge: [curr.id, l.id, 'push left'],
              direction: 'Push Left Child',
              message: `Pushed left child ${l.data} onto stack (visited next).`,
              codeLine: 'push_left',
              auxLabel: 'Explicit Stack (Top -> Bottom)',
              auxItems: [...stack].reverse().map((n) => `${n.data}`),
              vars: { curr: curr.data, pushed: l.data },
            });
          }
        }
      } else if (kind === 'inorder') {
        let curr = baseTree;
        while (curr || stack.length) {
          while (curr) {
            stack.push(curr);
            pushFrame({
              activeId: curr.id,
              activeEdge: realLeft(curr) ? [curr.id, realLeft(curr).id, 'go left'] : null,
              direction: 'Push & Descend Left',
              message: `Pushed ${curr.data} to stack and moving to left child.`,
              codeLine: 'push_left',
              auxLabel: 'Explicit Stack (Top -> Bottom)',
              auxItems: [...stack].reverse().map((n) => `${n.data}`),
              vars: { curr: curr.data },
            });
            curr = realLeft(curr);
          }
          curr = stack.pop();
          output.push(curr.data);
          visitedIds.add(curr.id);
          pushFrame({
            activeId: curr.id,
            direction: 'Pop & Visit Node',
            message: `Left subtree complete. Popped and visited ${curr.data}, then moving right.`,
            codeLine: 'visit',
            auxLabel: 'Explicit Stack (Top -> Bottom)',
            auxItems: [...stack].reverse().map((n) => `${n.data}`),
            vars: { curr: curr.data },
          });
          curr = realRight(curr);
        }
      } else {
        // Iterative Postorder (two-pointer / lastVisited method)
        let curr = baseTree;
        let lastVisited = null;
        while (curr || stack.length) {
          if (curr) {
            stack.push(curr);
            pushFrame({
              activeId: curr.id,
              activeEdge: realLeft(curr) ? [curr.id, realLeft(curr).id, 'go left'] : null,
              direction: 'Push & Go Left',
              message: `Pushed ${curr.data} to stack; descending left.`,
              codeLine: 'push_left',
              auxLabel: 'Explicit Stack (Top -> Bottom)',
              auxItems: [...stack].reverse().map((n) => `${n.data}`),
              vars: { curr: curr.data },
            });
            curr = realLeft(curr);
          } else {
            const peek = stack[stack.length - 1];
            const r = realRight(peek);
            if (r && lastVisited !== r) {
              pushFrame({
                activeId: peek.id,
                activeEdge: [peek.id, r.id, 'go right'],
                direction: 'Switch to Right Subtree',
                message: `Peeked ${peek.data}; right child ${r.data} not visited yet -> descend right.`,
                codeLine: 'go_right',
                auxLabel: 'Explicit Stack (Top -> Bottom)',
                auxItems: [...stack].reverse().map((n) => `${n.data}`),
                vars: { peek: peek.data, right: r.data },
              });
              curr = r;
            } else {
              stack.pop();
              output.push(peek.data);
              visitedIds.add(peek.id);
              lastVisited = peek;
              pushFrame({
                activeId: peek.id,
                direction: 'Pop & Visit Postorder',
                message: `Both subtrees of ${peek.data} complete -> popped and visited ${peek.data}.`,
                codeLine: 'visit',
                auxLabel: 'Explicit Stack (Top -> Bottom)',
                auxItems: [...stack].reverse().map((n) => `${n.data}`),
                vars: { visitedNode: peek.data },
              });
            }
          }
        }
      }
      pushFrame({
        direction: 'Complete',
        message: `${kind.toUpperCase()} (Iterative) complete: [${output.join(', ')}]`,
        codeLine: 'done',
        auxLabel: 'Explicit Stack (Empty)',
        auxItems: [],
      });
      return { steps, output };
    }

    // Recursive DFS with Call Stack tracking
    const callStack = [];
    const fnName = kind === 'inorder' ? 'inorder' : kind === 'preorder' ? 'preorder' : 'postorder';

    function walk(node, parent = null, sideLabel = '') {
      if (!node) return;
      callStack.push(`${fnName}(${node.data})`);
      pushFrame({
        activeId: node.id,
        activeEdge: parent ? [parent.id, node.id, sideLabel] : null,
        direction: parent ? `Call ${sideLabel} -> ${node.data}` : `Start at Root ${node.data}`,
        message: `Entered ${fnName}(${node.data}).`,
        codeLine: 'enter',
        auxLabel: 'Recursion Call Stack (Top -> Bottom)',
        auxItems: [...callStack].reverse(),
        vars: { node: node.data, depth: callStack.length - 1 },
      });

      if (kind === 'preorder') {
        output.push(node.data);
        visitedIds.add(node.id);
        pushFrame({
          activeId: node.id,
          direction: `Visit Root ${node.data}`,
          message: `Preorder (Root -> Left -> Right): visited ${node.data}.`,
          codeLine: 'visit',
          auxLabel: 'Recursion Call Stack (Top -> Bottom)',
          auxItems: [...callStack].reverse(),
          vars: { node: node.data },
        });
      }

      const l = realLeft(node);
      if (l) walk(l, node, 'Left');

      if (kind === 'inorder') {
        output.push(node.data);
        visitedIds.add(node.id);
        pushFrame({
          activeId: node.id,
          direction: `Visit Root ${node.data}`,
          message: `Inorder (Left -> Root -> Right): visited ${node.data} after its left subtree.`,
          codeLine: 'visit',
          auxLabel: 'Recursion Call Stack (Top -> Bottom)',
          auxItems: [...callStack].reverse(),
          vars: { node: node.data },
        });
      }

      const r = realRight(node);
      if (r) walk(r, node, 'Right');

      if (kind === 'postorder') {
        output.push(node.data);
        visitedIds.add(node.id);
        pushFrame({
          activeId: node.id,
          direction: `Visit Root ${node.data}`,
          message: `Postorder (Left -> Right -> Root): visited ${node.data} after both subtrees.`,
          codeLine: 'visit',
          auxLabel: 'Recursion Call Stack (Top -> Bottom)',
          auxItems: [...callStack].reverse(),
          vars: { node: node.data },
        });
      }

      callStack.pop();
      if (parent) {
        pushFrame({
          activeId: parent.id,
          activeEdge: [node.id, parent.id, 'return'],
          direction: `Return to ${parent.data}`,
          message: `Finished ${fnName}(${node.data}), returning to parent ${parent.data}.`,
          codeLine: 'return',
          auxLabel: 'Recursion Call Stack (Top -> Bottom)',
          auxItems: [...callStack].reverse(),
          vars: { returnedFrom: node.data },
        });
      }
    }

    walk(baseTree);
    pushFrame({
      direction: 'Complete',
      message: `${kind.toUpperCase()} Traversal complete: [${output.join(', ')}]`,
      codeLine: 'done',
      auxLabel: 'Recursion Call Stack (Empty)',
      auxItems: [],
    });
    return { steps, output };
  }

  // Breadth-First Traversals
  if (kind === 'level') {
    const queue = [baseTree];
    pushFrame({
      activeId: baseTree.id,
      direction: 'Enqueue Root',
      message: `Enqueued root ${baseTree.data} into BFS queue.`,
      codeLine: 'init_queue',
      auxLabel: 'FIFO Queue (Front -> Rear)',
      auxMode: 'queue',
      auxItems: queue.map((n) => `${n.data}`),
    });

    while (queue.length) {
      const curr = queue.shift();
      output.push(curr.data);
      visitedIds.add(curr.id);
      pushFrame({
        activeId: curr.id,
        direction: `Dequeue & Visit ${curr.data}`,
        message: `Dequeued ${curr.data} from front of queue and added to Level Order output.`,
        codeLine: 'dequeue',
        auxLabel: 'FIFO Queue (Front -> Rear)',
        auxMode: 'queue',
        auxItems: queue.map((n) => `${n.data}`),
        vars: { curr: curr.data },
      });

      const l = realLeft(curr);
      if (l) {
        queue.push(l);
        pushFrame({
          activeId: l.id,
          activeEdge: [curr.id, l.id, 'enqueue L'],
          direction: `Enqueue Left (${l.data})`,
          message: `Enqueued left child ${l.data} at rear of queue.`,
          codeLine: 'enq_left',
          auxLabel: 'FIFO Queue (Front -> Rear)',
          auxMode: 'queue',
          auxItems: queue.map((n) => `${n.data}`),
          vars: { enqueued: l.data },
        });
      }
      const r = realRight(curr);
      if (r) {
        queue.push(r);
        pushFrame({
          activeId: r.id,
          activeEdge: [curr.id, r.id, 'enqueue R'],
          direction: `Enqueue Right (${r.data})`,
          message: `Enqueued right child ${r.data} at rear of queue.`,
          codeLine: 'enq_right',
          auxLabel: 'FIFO Queue (Front -> Rear)',
          auxMode: 'queue',
          auxItems: queue.map((n) => `${n.data}`),
          vars: { enqueued: r.data },
        });
      }
    }
    pushFrame({
      direction: 'Complete',
      message: `Level Order Traversal complete: [${output.join(', ')}]`,
      codeLine: 'done',
      auxLabel: 'FIFO Queue (Empty)',
      auxMode: 'queue',
      auxItems: [],
    });
    return { steps, output };
  }

  if (kind === 'reverse-level') {
    const queue = [baseTree];
    const stack = [];
    pushFrame({
      activeId: baseTree.id,
      direction: 'Enqueue Root',
      message: `Enqueued root ${baseTree.data}. Reverse Level Order pushes right child before left onto an auxiliary stack.`,
      codeLine: 'init_queue',
      auxLabel: 'Queue + Output Stack',
      auxMode: 'queue',
      auxItems: [`Q: [${queue.map((n) => n.data).join(', ')}]`, `Stack: []`],
    });

    while (queue.length) {
      const curr = queue.shift();
      stack.push(curr);
      const r = realRight(curr);
      const l = realLeft(curr);
      if (r) queue.push(r);
      if (l) queue.push(l);
      pushFrame({
        activeId: curr.id,
        direction: `Queue -> Stack (${curr.data})`,
        message: `Dequeued ${curr.data} and pushed onto Reverse Stack; enqueued ${[r?.data, l?.data].filter((x) => x !== undefined).join(', ') || 'no children'}.`,
        codeLine: 'push_stack',
        auxLabel: 'Queue + Reverse Stack',
        auxMode: 'queue',
        auxItems: [`Q: [${queue.map((n) => n.data).join(', ')}]`, `Stack: [${stack.map((n) => n.data).join(', ')}]`],
        vars: { curr: curr.data },
      });
    }

    while (stack.length) {
      const n = stack.pop();
      output.push(n.data);
      visitedIds.add(n.id);
      pushFrame({
        activeId: n.id,
        direction: `Pop Stack -> Visit ${n.data}`,
        message: `Popped ${n.data} from reverse stack (bottom level left-to-right up to root).`,
        codeLine: 'pop_visit',
        auxLabel: 'Reverse Stack (Top -> Bottom)',
        auxMode: 'stack',
        auxItems: [...stack].reverse().map((x) => `${x.data}`),
        vars: { curr: n.data },
      });
    }

    pushFrame({
      direction: 'Complete',
      message: `Reverse Level Order complete: [${output.join(', ')}]`,
      codeLine: 'done',
      auxLabel: 'Reverse Stack (Empty)',
      auxMode: 'stack',
      auxItems: [],
    });
    return { steps, output };
  }

  // Zigzag Level Order
  const queue = [baseTree];
  let leftToRight = true;
  let levelIdx = 0;

  while (queue.length) {
    const size = queue.length;
    const levelNodes = [];
    for (let i = 0; i < size; i++) {
      const c = queue.shift();
      levelNodes.push(c);
      if (realLeft(c)) queue.push(realLeft(c));
      if (realRight(c)) queue.push(realRight(c));
    }
    const ordered = leftToRight ? levelNodes : [...levelNodes].reverse();
    const dirStr = leftToRight ? 'Left → Right' : 'Right → Left';
    for (const n of ordered) {
      output.push(n.data);
      visitedIds.add(n.id);
      pushFrame({
        activeId: n.id,
        direction: `Level ${levelIdx} (${dirStr})`,
        message: `Level ${levelIdx} (${dirStr}): visited ${n.data}.`,
        codeLine: 'visit',
        auxLabel: 'Next-Level Queue',
        auxMode: 'queue',
        auxItems: queue.map((x) => `${x.data}`),
        vars: { level: levelIdx, dir: dirStr, node: n.data },
      });
    }
    leftToRight = !leftToRight;
    levelIdx++;
  }

  pushFrame({
    direction: 'Complete',
    message: `Zigzag Level Order complete: [${output.join(', ')}]`,
    codeLine: 'done',
    auxLabel: 'BFS Queue (Empty)',
    auxMode: 'queue',
    auxItems: [],
  });

  return { steps, output };
}
