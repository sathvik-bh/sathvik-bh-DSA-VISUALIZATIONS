/**
 * traversal-engine.js
 * Deterministic step-trace generator for all 21 supported traversal & view algorithms.
 * Operates dynamically on any binary tree without modifying the user's original tree.
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  /**
   * Helper to build immutable-style snapshot objects for smooth Previous/Next step restoration.
   */
  function Tracer(algoId) {
    this.algoId = algoId;
    this.steps = [];
    this.visitedIds = [];
    this.visitedOrderMap = {};
    this.output = [];
    this.groupedOutput = null;
    this.recStack = []; // array of frames
    this.auxStack = [];
    this.auxStack2 = [];
    this.auxQueue = [];
    this.morrisThreads = []; // [{ fromId, toId }]
    this.hiddenNodeIds = [];
    this.metrics = {
      calls: 0,
      nullCalls: 0,
      pushes: 0,
      pops: 0,
      enqueues: 0,
      dequeues: 0,
      maxRecDepth: 0,
      peakStack: 0,
      peakQueue: 0,
      morrisThreadsCreated: 0,
      currentLevel: 0
    };
  }

  Tracer.prototype._cloneThreads = function () {
    return this.morrisThreads.map(function (t) { return { fromId: t.fromId, toId: t.toId }; });
  };

  Tracer.prototype.visitNode = function (node, groupLabel) {
    if (!node) return;
    if (!this.visitedOrderMap[node.id]) {
      this.visitedIds.push(node.id);
      this.visitedOrderMap[node.id] = this.visitedIds.length;
      this.output.push({ id: node.id, value: node.value, groupLabel: groupLabel || null });
    }
  };

  Tracer.prototype.updatePeaks = function () {
    if (this.recStack.length > this.metrics.maxRecDepth) {
      this.metrics.maxRecDepth = this.recStack.length;
    }
    var totalStack = this.auxStack.length + this.auxStack2.length;
    if (totalStack > this.metrics.peakStack) {
      this.metrics.peakStack = totalStack;
    }
    if (this.auxQueue.length > this.metrics.peakQueue) {
      this.metrics.peakQueue = this.auxQueue.length;
    }
  };

  Tracer.prototype.snap = function (opts) {
    this.updatePeaks();
    opts = opts || {};
    var step = {
      index: this.steps.length,
      algoId: this.algoId,
      phase: opts.phase || 'info',
      message: opts.message || '',
      currentNodeId: opts.currentNodeId || null,
      activeEdge: opts.activeEdge ? { from: opts.activeEdge.from, to: opts.activeEdge.to, kind: opts.activeEdge.kind || 'tree' } : null,
      visitedIds: this.visitedIds.slice(),
      visitedOrderMap: TTV.clone(this.visitedOrderMap),
      output: TTV.clone(this.output),
      groupedOutput: this.groupedOutput ? TTV.clone(this.groupedOutput) : null,
      recStackIds: this.recStack.map(function (f) { return f.nodeId; }).filter(Boolean),
      recursionFrames: TTV.clone(this.recStack),
      auxStack: TTV.clone(this.auxStack),
      auxStack2: TTV.clone(this.auxStack2),
      auxQueue: TTV.clone(this.auxQueue),
      morrisThreads: this._cloneThreads(),
      hiddenNodeIds: this.hiddenNodeIds.slice(),
      highlightedLevel: opts.highlightedLevel !== undefined ? opts.highlightedLevel : null,
      pointerState: opts.pointerState ? TTV.clone(opts.pointerState) : null,
      cLine: opts.cLine || null,
      metrics: TTV.clone(this.metrics)
    };
    this.steps.push(step);
  };

  function isLeaf(node) {
    return node && !node.left && !node.right;
  }

  /* =========================================================================
   * 1. RECURSIVE DFS TRAVERSALS (Inorder, Preorder, Postorder, Reverse Inorder)
   * ========================================================================= */

  function traceInorderRec(root) {
    var t = new Tracer('inorder-rec');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty (root == NULL). Inorder output is empty.', cLine: 2 });
      return t.steps;
    }

    function dfs(node, depth) {
      t.metrics.calls++;
      if (!node) {
        t.metrics.nullCalls++;
        t.recStack.push({
          fn: 'inorder', nodeId: null, nodeVal: 'NULL', addr: 'NULL',
          stage: 'Base Case (root == NULL)', args: 'root = NULL',
          localVars: '-', returnStatus: 'Returning', depth: depth
        });
        t.snap({ phase: 'null-child', message: 'Reached NULL child — base case returns immediately.', cLine: 2 });
        t.recStack.pop();
        return;
      }

      var frame = {
        fn: 'inorder', nodeId: node.id, nodeVal: node.value, addr: node.addr,
        stage: 'Entered function', args: 'root = ' + node.value + ' (' + node.addr + ')',
        localVars: 'left=' + (node.left ? node.left.value : 'NULL') + ', right=' + (node.right ? node.right.value : 'NULL'),
        returnStatus: 'Active', depth: depth
      };
      t.recStack.push(frame);
      t.snap({
        phase: 'enter', currentNodeId: node.id,
        message: 'Enter inorder(' + node.value + '). Note: entering a node does NOT visit it yet in Inorder.',
        pointerState: { currId: node.id, action: 'Enter recursive frame for ' + node.value },
        cLine: 1
      });

      frame.stage = 'Calling left subtree';
      t.snap({
        phase: 'go-left', currentNodeId: node.id,
        activeEdge: node.left ? { from: node.id, to: node.left.id } : null,
        message: 'Moving to left child of ' + node.value + ' (' + (node.left ? node.left.value : 'NULL') + ').',
        pointerState: { currId: node.id, nextId: node.left ? node.left.id : null, action: 'Recurse root->left' },
        cLine: 3
      });
      dfs(node.left, depth + 1);

      frame.stage = 'Returned from left -> Visiting node';
      t.visitNode(node);
      t.snap({
        phase: 'visit', currentNodeId: node.id,
        message: 'Returned to ' + node.value + ' from left subtree. VISIT node ' + node.value + ' and append to output.',
        pointerState: { currId: node.id, action: 'Visit & print ' + node.value },
        cLine: 4
      });

      frame.stage = 'Calling right subtree';
      t.snap({
        phase: 'go-right', currentNodeId: node.id,
        activeEdge: node.right ? { from: node.id, to: node.right.id } : null,
        message: 'Moving to right child of ' + node.value + ' (' + (node.right ? node.right.value : 'NULL') + ').',
        pointerState: { currId: node.id, nextId: node.right ? node.right.id : null, action: 'Recurse root->right' },
        cLine: 5
      });
      dfs(node.right, depth + 1);

      frame.stage = 'Completed -> Returning';
      frame.returnStatus = 'Popping frame';
      t.snap({
        phase: 'return', currentNodeId: node.id,
        message: 'Completed both subtrees of ' + node.value + '. Returning from inorder(' + node.value + ').',
        pointerState: { currId: node.id, action: 'Return from ' + node.value },
        cLine: 6
      });
      t.recStack.pop();
    }

    dfs(root, 1);
    t.snap({ phase: 'complete', message: 'Recursive Inorder Traversal complete!', cLine: 6 });
    return t.steps;
  }

  function tracePreorderRec(root) {
    var t = new Tracer('preorder-rec');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty (root == NULL). Preorder output is empty.', cLine: 2 });
      return t.steps;
    }

    function dfs(node, depth) {
      t.metrics.calls++;
      if (!node) {
        t.metrics.nullCalls++;
        t.recStack.push({
          fn: 'preorder', nodeId: null, nodeVal: 'NULL', addr: 'NULL',
          stage: 'Base Case (root == NULL)', args: 'root = NULL',
          localVars: '-', returnStatus: 'Returning', depth: depth
        });
        t.snap({ phase: 'null-child', message: 'Reached NULL child — base case returns.', cLine: 2 });
        t.recStack.pop();
        return;
      }

      var frame = {
        fn: 'preorder', nodeId: node.id, nodeVal: node.value, addr: node.addr,
        stage: 'Entered function', args: 'root = ' + node.value + ' (' + node.addr + ')',
        localVars: 'left=' + (node.left ? node.left.value : 'NULL') + ', right=' + (node.right ? node.right.value : 'NULL'),
        returnStatus: 'Active', depth: depth
      };
      t.recStack.push(frame);
      t.snap({
        phase: 'enter', currentNodeId: node.id,
        message: 'Enter preorder(' + node.value + ').',
        pointerState: { currId: node.id, action: 'Enter frame for ' + node.value },
        cLine: 1
      });

      frame.stage = 'Visiting root immediately';
      t.visitNode(node);
      t.snap({
        phase: 'visit', currentNodeId: node.id,
        message: 'VISIT root ' + node.value + ' immediately upon entry and add to output.',
        pointerState: { currId: node.id, action: 'Visit & print ' + node.value },
        cLine: 3
      });

      frame.stage = 'Exploring left subtree';
      t.snap({
        phase: 'go-left', currentNodeId: node.id,
        activeEdge: node.left ? { from: node.id, to: node.left.id } : null,
        message: 'Explore left subtree of ' + node.value + ' (' + (node.left ? node.left.value : 'NULL') + ').',
        pointerState: { currId: node.id, nextId: node.left ? node.left.id : null, action: 'Recurse root->left' },
        cLine: 4
      });
      dfs(node.left, depth + 1);

      frame.stage = 'Exploring right subtree';
      t.snap({
        phase: 'go-right', currentNodeId: node.id,
        activeEdge: node.right ? { from: node.id, to: node.right.id } : null,
        message: 'Explore right subtree of ' + node.value + ' (' + (node.right ? node.right.value : 'NULL') + ').',
        pointerState: { currId: node.id, nextId: node.right ? node.right.id : null, action: 'Recurse root->right' },
        cLine: 5
      });
      dfs(node.right, depth + 1);

      frame.stage = 'Returning';
      frame.returnStatus = 'Popping frame';
      t.snap({
        phase: 'return', currentNodeId: node.id,
        message: 'Finished subtrees of ' + node.value + '. Returning from preorder(' + node.value + ').',
        cLine: 6
      });
      t.recStack.pop();
    }

    dfs(root, 1);
    t.snap({ phase: 'complete', message: 'Recursive Preorder Traversal complete!', cLine: 6 });
    return t.steps;
  }

  function tracePostorderRec(root) {
    var t = new Tracer('postorder-rec');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty (root == NULL). Postorder output is empty.', cLine: 2 });
      return t.steps;
    }

    function dfs(node, depth) {
      t.metrics.calls++;
      if (!node) {
        t.metrics.nullCalls++;
        t.recStack.push({
          fn: 'postorder', nodeId: null, nodeVal: 'NULL', addr: 'NULL',
          stage: 'Base Case (root == NULL)', args: 'root = NULL',
          localVars: '-', returnStatus: 'Returning', depth: depth
        });
        t.snap({ phase: 'null-child', message: 'Reached NULL child — base case returns.', cLine: 2 });
        t.recStack.pop();
        return;
      }

      var frame = {
        fn: 'postorder', nodeId: node.id, nodeVal: node.value, addr: node.addr,
        stage: 'Entered function', args: 'root = ' + node.value + ' (' + node.addr + ')',
        localVars: 'left=' + (node.left ? node.left.value : 'NULL') + ', right=' + (node.right ? node.right.value : 'NULL'),
        returnStatus: 'Active', depth: depth
      };
      t.recStack.push(frame);
      t.snap({
        phase: 'enter', currentNodeId: node.id,
        message: 'Enter postorder(' + node.value + '). Node waits until both children finish.',
        pointerState: { currId: node.id, action: 'Enter frame for ' + node.value },
        cLine: 1
      });

      frame.stage = 'Exploring left subtree';
      t.snap({
        phase: 'go-left', currentNodeId: node.id,
        activeEdge: node.left ? { from: node.id, to: node.left.id } : null,
        message: 'Explore left subtree of ' + node.value + '.',
        pointerState: { currId: node.id, nextId: node.left ? node.left.id : null, action: 'Recurse root->left' },
        cLine: 3
      });
      dfs(node.left, depth + 1);

      frame.stage = 'Returned from left -> Exploring right subtree';
      t.snap({
        phase: 'go-right', currentNodeId: node.id,
        activeEdge: node.right ? { from: node.id, to: node.right.id } : null,
        message: 'Returned to ' + node.value + '. Now explore right subtree.',
        pointerState: { currId: node.id, nextId: node.right ? node.right.id : null, action: 'Recurse root->right' },
        cLine: 4
      });
      dfs(node.right, depth + 1);

      frame.stage = 'Both subtrees done -> Visiting root';
      t.visitNode(node);
      t.snap({
        phase: 'visit', currentNodeId: node.id,
        message: 'Both subtrees of ' + node.value + ' completed. VISIT ' + node.value + ' and append to output.',
        pointerState: { currId: node.id, action: 'Visit & print ' + node.value },
        cLine: 5
      });

      frame.stage = 'Returning';
      frame.returnStatus = 'Popping frame';
      t.snap({
        phase: 'return', currentNodeId: node.id,
        message: 'Returning from postorder(' + node.value + ').',
        cLine: 6
      });
      t.recStack.pop();
    }

    dfs(root, 1);
    t.snap({ phase: 'complete', message: 'Recursive Postorder Traversal complete!', cLine: 6 });
    return t.steps;
  }

  function traceReverseInorder(root) {
    var t = new Tracer('reverse-inorder');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Reverse Inorder output is empty.', cLine: 2 });
      return t.steps;
    }

    function dfs(node, depth) {
      t.metrics.calls++;
      if (!node) {
        t.metrics.nullCalls++;
        t.snap({ phase: 'null-child', message: 'Reached NULL child — returning.', cLine: 2 });
        return;
      }
      var frame = {
        fn: 'reverseInorder', nodeId: node.id, nodeVal: node.value, addr: node.addr,
        stage: 'Exploring right subtree', args: 'root = ' + node.value,
        localVars: '-', returnStatus: 'Active', depth: depth
      };
      t.recStack.push(frame);
      t.snap({
        phase: 'enter', currentNodeId: node.id,
        message: 'Enter reverseInorder(' + node.value + '). Explore RIGHT subtree first.',
        cLine: 1
      });

      if (node.right) {
        t.snap({
          phase: 'go-right', currentNodeId: node.id,
          activeEdge: { from: node.id, to: node.right.id },
          message: 'Moving right from ' + node.value + ' to ' + node.right.value + '.',
          cLine: 3
        });
      }
      dfs(node.right, depth + 1);

      frame.stage = 'Visiting node';
      t.visitNode(node);
      t.snap({
        phase: 'visit', currentNodeId: node.id,
        message: 'VISIT node ' + node.value + ' (produces descending order on a BST).',
        cLine: 4
      });

      frame.stage = 'Exploring left subtree';
      if (node.left) {
        t.snap({
          phase: 'go-left', currentNodeId: node.id,
          activeEdge: { from: node.id, to: node.left.id },
          message: 'Moving left from ' + node.value + ' to ' + node.left.value + '.',
          cLine: 5
        });
      }
      dfs(node.left, depth + 1);

      frame.returnStatus = 'Popping frame';
      t.recStack.pop();
    }

    dfs(root, 1);
    t.snap({ phase: 'complete', message: 'Reverse Inorder Traversal (Right -> Root -> Left) complete!', cLine: 6 });
    return t.steps;
  }

  /* =========================================================================
   * 2. ITERATIVE DFS TRAVERSALS (Stack-based)
   * ========================================================================= */

  function traceInorderIter(root) {
    var t = new Tracer('inorder-iter');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Iterative Inorder finishes immediately.', cLine: 2 });
      return t.steps;
    }

    var stack = [];
    var curr = root;
    t.snap({ phase: 'enter', currentNodeId: curr.id, message: 'Initialize curr = root (' + curr.value + '), explicit stack = [].', cLine: 2 });

    while (curr !== null || stack.length > 0) {
      while (curr !== null) {
        stack.push(curr);
        t.auxStack.push({ id: curr.id, value: curr.value, note: 'Pending' });
        t.metrics.pushes++;
        t.snap({
          phase: 'push', currentNodeId: curr.id,
          activeEdge: curr.left ? { from: curr.id, to: curr.left.id } : null,
          message: 'Push ' + curr.value + ' onto explicit stack, then move curr = curr->left.',
          pointerState: { currId: curr.id, nextId: curr.left ? curr.left.id : null, action: 'Push ' + curr.value + ', move left' },
          cLine: 6
        });
        curr = curr.left;
      }

      curr = stack.pop();
      t.auxStack.pop();
      t.metrics.pops++;
      t.snap({
        phase: 'pop', currentNodeId: curr.id,
        message: 'curr is NULL. Pop ' + curr.value + ' from stack.',
        pointerState: { currId: curr.id, action: 'Pop ' + curr.value },
        cLine: 9
      });

      t.visitNode(curr);
      t.snap({
        phase: 'visit', currentNodeId: curr.id,
        message: 'VISIT popped node ' + curr.value + ' and append to output.',
        pointerState: { currId: curr.id, action: 'Visit ' + curr.value },
        cLine: 10
      });

      var prevNode = curr;
      curr = curr.right;
      t.snap({
        phase: 'go-right', currentNodeId: curr ? curr.id : prevNode.id,
        activeEdge: curr ? { from: prevNode.id, to: curr.id } : null,
        message: 'Move curr = ' + prevNode.value + '->right (' + (curr ? curr.value : 'NULL') + ').',
        pointerState: { currId: curr ? curr.id : null, prevId: prevNode.id, action: 'Advance to right child' },
        cLine: 11
      });
    }

    t.snap({ phase: 'complete', message: 'Iterative Inorder Traversal complete!', cLine: 13 });
    return t.steps;
  }

  function tracePreorderIter(root) {
    var t = new Tracer('preorder-iter');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Iterative Preorder finishes immediately.', cLine: 2 });
      return t.steps;
    }

    var stack = [root];
    t.auxStack.push({ id: root.id, value: root.value, note: 'Root' });
    t.metrics.pushes++;
    t.snap({
      phase: 'push', currentNodeId: root.id,
      message: 'Push root (' + root.value + ') onto stack.',
      pointerState: { currId: root.id, action: 'Push root' },
      cLine: 4
    });

    while (stack.length > 0) {
      var curr = stack.pop();
      t.auxStack.pop();
      t.metrics.pops++;
      t.snap({
        phase: 'pop', currentNodeId: curr.id,
        message: 'Pop ' + curr.value + ' from top of stack.',
        pointerState: { currId: curr.id, action: 'Pop ' + curr.value },
        cLine: 6
      });

      t.visitNode(curr);
      t.snap({
        phase: 'visit', currentNodeId: curr.id,
        message: 'VISIT ' + curr.value + ' immediately upon popping.',
        pointerState: { currId: curr.id, action: 'Visit ' + curr.value },
        cLine: 7
      });

      if (curr.right) {
        stack.push(curr.right);
        t.auxStack.push({ id: curr.right.id, value: curr.right.value, note: 'Right' });
        t.metrics.pushes++;
        t.snap({
          phase: 'push', currentNodeId: curr.right.id,
          activeEdge: { from: curr.id, to: curr.right.id },
          message: 'Push RIGHT child (' + curr.right.value + ') FIRST so it is processed after left.',
          pointerState: { currId: curr.id, nextId: curr.right.id, action: 'Push right child first' },
          cLine: 8
        });
      }

      if (curr.left) {
        stack.push(curr.left);
        t.auxStack.push({ id: curr.left.id, value: curr.left.value, note: 'Left' });
        t.metrics.pushes++;
        t.snap({
          phase: 'push', currentNodeId: curr.left.id,
          activeEdge: { from: curr.id, to: curr.left.id },
          message: 'Push LEFT child (' + curr.left.value + ') SECOND so it sits on top (LIFO).',
          pointerState: { currId: curr.id, nextId: curr.left.id, action: 'Push left child on top' },
          cLine: 9
        });
      }
    }

    t.snap({ phase: 'complete', message: 'Iterative Preorder Traversal complete!', cLine: 11 });
    return t.steps;
  }

  function tracePostorderTwoStack(root) {
    var t = new Tracer('postorder-2stack');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Two-Stack Postorder finishes immediately.', cLine: 2 });
      return t.steps;
    }

    var s1 = [root];
    var s2 = [];
    t.auxStack.push({ id: root.id, value: root.value, note: 'S1' });
    t.metrics.pushes++;
    t.snap({
      phase: 'push', currentNodeId: root.id,
      message: 'Phase 1: Push root (' + root.value + ') to Stack 1.',
      cLine: 4
    });

    while (s1.length > 0) {
      var curr = s1.pop();
      t.auxStack.pop();
      t.metrics.pops++;
      s2.push(curr);
      t.auxStack2.push({ id: curr.id, value: curr.value, note: 'S2' });
      t.metrics.pushes++;
      t.snap({
        phase: 'push', currentNodeId: curr.id,
        message: 'Pop ' + curr.value + ' from Stack 1 and push to Stack 2 (reverses Root-Right-Left).',
        cLine: 7
      });

      if (curr.left) {
        s1.push(curr.left);
        t.auxStack.push({ id: curr.left.id, value: curr.left.value, note: 'S1-L' });
        t.metrics.pushes++;
        t.snap({
          phase: 'push', currentNodeId: curr.left.id,
          activeEdge: { from: curr.id, to: curr.left.id },
          message: 'Push left child (' + curr.left.value + ') to Stack 1.',
          cLine: 8
        });
      }
      if (curr.right) {
        s1.push(curr.right);
        t.auxStack.push({ id: curr.right.id, value: curr.right.value, note: 'S1-R' });
        t.metrics.pushes++;
        t.snap({
          phase: 'push', currentNodeId: curr.right.id,
          activeEdge: { from: curr.id, to: curr.right.id },
          message: 'Push right child (' + curr.right.value + ') to Stack 1.',
          cLine: 9
        });
      }
    }

    t.snap({ phase: 'info', message: 'Phase 2: Stack 1 is empty. Pop all nodes from Stack 2 to obtain Left -> Right -> Root.', cLine: 11 });

    while (s2.length > 0) {
      var node = s2.pop();
      t.auxStack2.pop();
      t.metrics.pops++;
      t.visitNode(node);
      t.snap({
        phase: 'visit', currentNodeId: node.id,
        message: 'Pop ' + node.value + ' from Stack 2 and VISIT it.',
        cLine: 13
      });
    }

    t.snap({ phase: 'complete', message: 'Two-Stack Iterative Postorder Traversal complete!', cLine: 15 });
    return t.steps;
  }

  function tracePostorderOneStack(root) {
    var t = new Tracer('postorder-1stack');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Single-Stack Postorder finishes immediately.', cLine: 2 });
      return t.steps;
    }

    var stack = [];
    var curr = root;
    var lastVisited = null;

    t.snap({ phase: 'enter', currentNodeId: root.id, message: 'Initialize curr = root (' + root.value + '), lastVisited = NULL.', cLine: 3 });

    while (curr !== null || stack.length > 0) {
      if (curr !== null) {
        stack.push(curr);
        t.auxStack.push({ id: curr.id, value: curr.value, note: 'Wait' });
        t.metrics.pushes++;
        t.snap({
          phase: 'push', currentNodeId: curr.id,
          activeEdge: curr.left ? { from: curr.id, to: curr.left.id } : null,
          message: 'Push ' + curr.value + ' and descend left.',
          pointerState: { currId: curr.id, prevId: lastVisited ? lastVisited.id : null, action: 'Push & go left' },
          cLine: 6
        });
        curr = curr.left;
      } else {
        var peekNode = stack[stack.length - 1];
        if (peekNode.right !== null && lastVisited !== peekNode.right) {
          t.snap({
            phase: 'go-right', currentNodeId: peekNode.id,
            activeEdge: { from: peekNode.id, to: peekNode.right.id },
            message: 'Peek top (' + peekNode.value + '): unvisited right child (' + peekNode.right.value + ') exists -> move right.',
            pointerState: { currId: peekNode.right.id, prevId: lastVisited ? lastVisited.id : null, action: 'Explore unvisited right subtree' },
            cLine: 10
          });
          curr = peekNode.right;
        } else {
          stack.pop();
          t.auxStack.pop();
          t.metrics.pops++;
          t.visitNode(peekNode);
          lastVisited = peekNode;
          t.snap({
            phase: 'visit', currentNodeId: peekNode.id,
            message: 'Right child of ' + peekNode.value + ' is NULL or already visited -> Pop & VISIT ' + peekNode.value + '.',
            pointerState: { currId: peekNode.id, prevId: lastVisited.id, action: 'Pop, visit, set lastVisited' },
            cLine: 13
          });
        }
      }
    }

    t.snap({ phase: 'complete', message: 'Single-Stack Iterative Postorder Traversal complete!', cLine: 16 });
    return t.steps;
  }

  /* =========================================================================
   * 3. BREADTH-FIRST TRAVERSALS (Level Order, Reverse, Zigzag, Grouped)
   * ========================================================================= */

  function traceLevelOrder(root, groupedMode) {
    var algoId = groupedMode ? 'level-by-level' : 'level-order';
    var t = new Tracer(algoId);
    if (groupedMode) t.groupedOutput = [];
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Level Order output is empty.', cLine: 2 });
      return t.steps;
    }

    var queue = [{ node: root, level: 0 }];
    t.auxQueue.push({ id: root.id, value: root.value, level: 0 });
    t.metrics.enqueues++;
    t.snap({
      phase: 'enqueue', currentNodeId: root.id, highlightedLevel: 0,
      message: 'Enqueue root (' + root.value + ') at Level 0.',
      cLine: 4
    });

    while (queue.length > 0) {
      var levelSize = queue.length;
      var currentLevel = queue[0].level;
      var levelVals = [];
      t.metrics.currentLevel = currentLevel;

      if (groupedMode) {
        t.snap({
          phase: 'info', highlightedLevel: currentLevel,
          message: 'Starting Level ' + currentLevel + ' (' + levelSize + ' node' + (levelSize > 1 ? 's' : '') + ' in queue).',
          cLine: 6
        });
      }

      for (var i = 0; i < levelSize; i++) {
        var item = queue.shift();
        t.auxQueue.shift();
        t.metrics.dequeues++;
        var curr = item.node;
        t.snap({
          phase: 'dequeue', currentNodeId: curr.id, highlightedLevel: currentLevel,
          message: 'Dequeue front node ' + curr.value + ' (Level ' + currentLevel + ').',
          cLine: 7
        });

        t.visitNode(curr, 'L' + currentLevel);
        levelVals.push(curr.value);
        t.snap({
          phase: 'visit', currentNodeId: curr.id, highlightedLevel: currentLevel,
          message: 'VISIT ' + curr.value + ' and append to output.',
          cLine: 8
        });

        if (curr.left) {
          queue.push({ node: curr.left, level: currentLevel + 1 });
          t.auxQueue.push({ id: curr.left.id, value: curr.left.value, level: currentLevel + 1 });
          t.metrics.enqueues++;
          t.snap({
            phase: 'enqueue', currentNodeId: curr.left.id, highlightedLevel: currentLevel,
            activeEdge: { from: curr.id, to: curr.left.id },
            message: 'Enqueue left child (' + curr.left.value + ') at Level ' + (currentLevel + 1) + '.',
            cLine: 9
          });
        }
        if (curr.right) {
          queue.push({ node: curr.right, level: currentLevel + 1 });
          t.auxQueue.push({ id: curr.right.id, value: curr.right.value, level: currentLevel + 1 });
          t.metrics.enqueues++;
          t.snap({
            phase: 'enqueue', currentNodeId: curr.right.id, highlightedLevel: currentLevel,
            activeEdge: { from: curr.id, to: curr.right.id },
            message: 'Enqueue right child (' + curr.right.value + ') at Level ' + (currentLevel + 1) + '.',
            cLine: 10
          });
        }
      }

      if (groupedMode) {
        t.groupedOutput.push({ label: 'Level ' + currentLevel, values: levelVals });
        t.snap({
          phase: 'info', highlightedLevel: currentLevel,
          message: 'Completed Level ' + currentLevel + ': [' + levelVals.join(', ') + '].',
          cLine: 11
        });
      }
    }

    t.snap({
      phase: 'complete',
      message: (groupedMode ? 'Level-by-Level Grouped' : 'Level Order (BFS)') + ' Traversal complete!',
      cLine: 12
    });
    return t.steps;
  }

  function traceReverseLevelOrder(root) {
    var t = new Tracer('reverse-level-order');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Reverse Level Order output is empty.', cLine: 2 });
      return t.steps;
    }

    var queue = [{ node: root, level: 0 }];
    var stack = [];
    t.auxQueue.push({ id: root.id, value: root.value, level: 0 });
    t.metrics.enqueues++;
    t.snap({ phase: 'enqueue', currentNodeId: root.id, message: 'Enqueue root (' + root.value + ') into queue.', cLine: 4 });

    while (queue.length > 0) {
      var item = queue.shift();
      t.auxQueue.shift();
      t.metrics.dequeues++;
      var curr = item.node;
      t.metrics.currentLevel = item.level;

      stack.push(curr);
      t.auxStack.push({ id: curr.id, value: curr.value, note: 'L' + item.level });
      t.metrics.pushes++;
      t.snap({
        phase: 'push', currentNodeId: curr.id, highlightedLevel: item.level,
        message: 'Dequeue ' + curr.value + ' and push onto Stack (will reverse levels).',
        cLine: 7
      });

      // Enqueue RIGHT before LEFT so popping stack yields Left -> Right at every level
      if (curr.right) {
        queue.push({ node: curr.right, level: item.level + 1 });
        t.auxQueue.push({ id: curr.right.id, value: curr.right.value, level: item.level + 1 });
        t.metrics.enqueues++;
        t.snap({
          phase: 'enqueue', currentNodeId: curr.right.id,
          activeEdge: { from: curr.id, to: curr.right.id },
          message: 'Enqueue RIGHT child (' + curr.right.value + ') first so Left is popped before Right.',
          cLine: 8
        });
      }
      if (curr.left) {
        queue.push({ node: curr.left, level: item.level + 1 });
        t.auxQueue.push({ id: curr.left.id, value: curr.left.value, level: item.level + 1 });
        t.metrics.enqueues++;
        t.snap({
          phase: 'enqueue', currentNodeId: curr.left.id,
          activeEdge: { from: curr.id, to: curr.left.id },
          message: 'Enqueue LEFT child (' + curr.left.value + ') second.',
          cLine: 9
        });
      }
    }

    t.snap({ phase: 'info', message: 'Queue empty. Pop stack from bottom level up to root (preserving L -> R order).', cLine: 11 });

    while (stack.length > 0) {
      var n = stack.pop();
      t.auxStack.pop();
      t.metrics.pops++;
      t.visitNode(n);
      t.snap({
        phase: 'visit', currentNodeId: n.id,
        message: 'Pop & VISIT ' + n.value + '.',
        cLine: 13
      });
    }

    t.snap({ phase: 'complete', message: 'Reverse Level Order Traversal complete!', cLine: 15 });
    return t.steps;
  }

  function traceZigzag(root) {
    var t = new Tracer('zigzag');
    t.groupedOutput = [];
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Zigzag Traversal output is empty.', cLine: 2 });
      return t.steps;
    }

    var queue = [{ node: root, level: 0 }];
    t.auxQueue.push({ id: root.id, value: root.value, level: 0 });
    t.metrics.enqueues++;
    var leftToRight = true;

    t.snap({ phase: 'enqueue', currentNodeId: root.id, highlightedLevel: 0, message: 'Enqueue root (' + root.value + '). Direction starts Left -> Right.', cLine: 4 });

    while (queue.length > 0) {
      var size = queue.length;
      var currentLevel = queue[0].level;
      t.metrics.currentLevel = currentLevel;
      var levelNodes = [];

      for (var i = 0; i < size; i++) {
        var item = queue.shift();
        t.auxQueue.shift();
        t.metrics.dequeues++;
        var curr = item.node;
        levelNodes.push(curr);

        if (curr.left) {
          queue.push({ node: curr.left, level: currentLevel + 1 });
          t.auxQueue.push({ id: curr.left.id, value: curr.left.value, level: currentLevel + 1 });
          t.metrics.enqueues++;
        }
        if (curr.right) {
          queue.push({ node: curr.right, level: currentLevel + 1 });
          t.auxQueue.push({ id: curr.right.id, value: curr.right.value, level: currentLevel + 1 });
          t.metrics.enqueues++;
        }
      }

      var ordered = leftToRight ? levelNodes : levelNodes.slice().reverse();
      var dirLabel = leftToRight ? 'Left -> Right' : 'Right -> Left';
      t.snap({
        phase: 'info', highlightedLevel: currentLevel,
        message: 'Level ' + currentLevel + ' direction: ' + dirLabel + '.',
        cLine: 7
      });

      var vals = [];
      for (var k = 0; k < ordered.length; k++) {
        t.visitNode(ordered[k], 'L' + currentLevel);
        vals.push(ordered[k].value);
        t.snap({
          phase: 'visit', currentNodeId: ordered[k].id, highlightedLevel: currentLevel,
          message: 'VISIT ' + ordered[k].value + ' (' + dirLabel + ' on Level ' + currentLevel + ').',
          cLine: 9
        });
      }
      t.groupedOutput.push({ label: 'L' + currentLevel + ' (' + (leftToRight ? 'L->R' : 'R->L') + ')', values: vals });
      leftToRight = !leftToRight;
    }

    t.snap({ phase: 'complete', message: 'Zigzag Level Order Traversal complete!', cLine: 14 });
    return t.steps;
  }

  /* =========================================================================
   * 4. MORRIS TRAVERSAL (O(1) Auxiliary Space, Non-Destructive Thread Tracking)
   * ========================================================================= */

  function addVirtualThread(t, fromId, toId) {
    t.morrisThreads.push({ fromId: fromId, toId: toId });
    t.metrics.morrisThreadsCreated++;
  }

  function removeVirtualThread(t, fromId) {
    t.morrisThreads = t.morrisThreads.filter(function (th) { return th.fromId !== fromId; });
  }

  function traceMorris(root, mode) {
    var isPreorder = (mode === 'preorder');
    var t = new Tracer(isPreorder ? 'morris-preorder' : 'morris-inorder');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Morris Traversal finishes immediately.', cLine: 2 });
      return t.steps;
    }

    // Virtual right-thread map: nodeId -> targetNode (never mutates user's tree!)
    var threadTarget = {};
    var curr = root;

    t.snap({
      phase: 'enter', currentNodeId: curr.id,
      message: 'Start Morris ' + (isPreorder ? 'Preorder' : 'Inorder') + ' at root (' + curr.value + '). No recursion or stack needed!',
      pointerState: { currId: curr.id, action: 'curr = root' },
      cLine: 2
    });

    while (curr !== null) {
      if (curr.left === null) {
        t.visitNode(curr);
        t.snap({
          phase: 'visit', currentNodeId: curr.id,
          message: curr.value + ' has no left child -> VISIT ' + curr.value + ', then move to curr->right.',
          pointerState: { currId: curr.id, nextId: (threadTarget[curr.id] || curr.right) ? (threadTarget[curr.id] || curr.right).id : null, action: 'No left child: visit & go right' },
          cLine: 4
        });
        var nextViaThread = threadTarget[curr.id];
        if (nextViaThread) {
          t.snap({
            phase: 'thread-traverse', currentNodeId: nextViaThread.id,
            activeEdge: { from: curr.id, to: nextViaThread.id, kind: 'morris' },
            message: 'Follow temporary Morris thread from ' + curr.value + ' -> ' + nextViaThread.value + '!',
            pointerState: { currId: nextViaThread.id, prevId: curr.id, action: 'Follow temporary thread' },
            cLine: 5
          });
          curr = nextViaThread;
        } else {
          curr = curr.right;
        }
      } else {
        // Find inorder predecessor in left subtree
        var pred = curr.left;
        t.snap({
          phase: 'thread-search', currentNodeId: pred.id,
          activeEdge: { from: curr.id, to: pred.id },
          message: 'Find inorder predecessor of ' + curr.value + ': start at curr->left (' + pred.value + ') and walk right.',
          pointerState: { currId: curr.id, predId: pred.id, action: 'Searching inorder predecessor' },
          cLine: 7
        });

        while ((pred.right !== null || threadTarget[pred.id]) && threadTarget[pred.id] !== curr) {
          var nextPred = threadTarget[pred.id] || pred.right;
          pred = nextPred;
          t.snap({
            phase: 'thread-search', currentNodeId: pred.id,
            message: 'Advance predecessor pointer right to ' + pred.value + '.',
            pointerState: { currId: curr.id, predId: pred.id, action: 'pred = pred->right' },
            cLine: 8
          });
        }

        if (threadTarget[pred.id] !== curr) {
          // Predecessor's right is NULL -> Create thread
          if (isPreorder) {
            t.visitNode(curr);
            t.snap({
              phase: 'visit', currentNodeId: curr.id,
              message: 'Morris Preorder: VISIT ' + curr.value + ' BEFORE creating thread and descending left.',
              pointerState: { currId: curr.id, predId: pred.id, action: 'Preorder visit before threading' },
              cLine: 11
            });
          }

          threadTarget[pred.id] = curr;
          addVirtualThread(t, pred.id, curr.id);
          t.snap({
            phase: 'thread-create', currentNodeId: curr.id,
            activeEdge: { from: pred.id, to: curr.id, kind: 'morris' },
            message: 'Create temporary Morris thread: ' + pred.value + '->right = ' + curr.value + '. Now move curr = curr->left.',
            pointerState: { currId: curr.id, predId: pred.id, action: 'pred->right = curr (threaded)' },
            cLine: isPreorder ? 12 : 10
          });
          curr = curr.left;
        } else {
          // Thread already exists -> Remove thread and restore tree
          delete threadTarget[pred.id];
          removeVirtualThread(t, pred.id);
          t.snap({
            phase: 'thread-remove', currentNodeId: curr.id,
            message: 'Thread ' + pred.value + '->right == ' + curr.value + ' already exists! Restore ' + pred.value + '->right = NULL.',
            pointerState: { currId: curr.id, predId: pred.id, action: 'Remove thread (pred->right = NULL)' },
            cLine: isPreorder ? 15 : 13
          });

          if (!isPreorder) {
            t.visitNode(curr);
            t.snap({
              phase: 'visit', currentNodeId: curr.id,
              message: 'Morris Inorder: VISIT ' + curr.value + ' after removing thread, then move to curr->right.',
              pointerState: { currId: curr.id, action: 'Inorder visit & move right' },
              cLine: 14
            });
          }
          var nextAfterRestore = threadTarget[curr.id];
          if (nextAfterRestore) {
            t.snap({
              phase: 'thread-traverse', currentNodeId: nextAfterRestore.id,
              activeEdge: { from: curr.id, to: nextAfterRestore.id, kind: 'morris' },
              message: 'Follow temporary Morris thread from ' + curr.value + ' -> ' + nextAfterRestore.value + '!',
              pointerState: { currId: nextAfterRestore.id, prevId: curr.id, action: 'Follow temporary thread' },
              cLine: isPreorder ? 16 : 15
            });
            curr = nextAfterRestore;
          } else {
            curr = curr.right;
          }
        }
      }
    }

    t.snap({
      phase: 'complete',
      message: 'Morris ' + (isPreorder ? 'Preorder' : 'Inorder') + ' complete! All temporary threads removed — original tree restored.',
      cLine: isPreorder ? 18 : 17
    });
    return t.steps;
  }

  /* =========================================================================
   * 5. SPECIALIZED TRAVERSALS (Boundary, Vertical Order, Diagonal)
   * ========================================================================= */

  function traceBoundary(root) {
    var t = new Tracer('boundary');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Boundary Traversal output is empty.', cLine: 2 });
      return t.steps;
    }

    t.visitNode(root, 'Root');
    t.snap({
      phase: 'visit', currentNodeId: root.id,
      message: 'Step 1 (Root): VISIT root node ' + root.value + '.',
      cLine: 3
    });

    if (isLeaf(root)) {
      t.snap({ phase: 'complete', message: 'Single-node tree: root is also a leaf, already visited. Boundary complete!', cLine: 4 });
      return t.steps;
    }

    // Left Boundary excluding leaves
    t.snap({ phase: 'info', message: 'Step 2 (Left Boundary): Traverse left edge top-down, excluding root and leaf nodes.', cLine: 6 });
    var curr = root.left;
    while (curr) {
      if (!isLeaf(curr)) {
        t.visitNode(curr, 'LeftB');
        t.snap({
          phase: 'visit', currentNodeId: curr.id,
          message: 'Left boundary (non-leaf): VISIT ' + curr.value + '.',
          cLine: 8
        });
      }
      curr = curr.left ? curr.left : curr.right;
    }

    // Leaf nodes L -> R
    t.snap({ phase: 'info', message: 'Step 3 (Leaves): Collect all leaf nodes from left to right.', cLine: 11 });
    function collectLeaves(node) {
      if (!node) return;
      if (isLeaf(node)) {
        t.visitNode(node, 'Leaf');
        t.snap({
          phase: 'visit', currentNodeId: node.id,
          message: 'Leaf node: VISIT ' + node.value + '.',
          cLine: 12
        });
        return;
      }
      collectLeaves(node.left);
      collectLeaves(node.right);
    }
    collectLeaves(root);

    // Right Boundary excluding leaves in reverse
    t.snap({ phase: 'info', message: 'Step 4 (Right Boundary): Collect right boundary (excluding leaves), then visit bottom-up.', cLine: 15 });
    var rightStack = [];
    curr = root.right;
    while (curr) {
      if (!isLeaf(curr)) {
        rightStack.push(curr);
      }
      curr = curr.right ? curr.right : curr.left;
    }
    for (var i = rightStack.length - 1; i >= 0; i--) {
      t.visitNode(rightStack[i], 'RightB');
      t.snap({
        phase: 'visit', currentNodeId: rightStack[i].id,
        message: 'Right boundary (bottom-up): VISIT ' + rightStack[i].value + '.',
        cLine: 17
      });
    }

    t.snap({ phase: 'complete', message: 'Anticlockwise Boundary Traversal complete (zero duplicate boundary nodes)!', cLine: 19 });
    return t.steps;
  }

  function traceVertical(root) {
    var t = new Tracer('vertical');
    t.groupedOutput = [];
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Vertical Order output is empty.', cLine: 2 });
      return t.steps;
    }

    // Policy: BFS order naturally orders same-column nodes by (depth asc, left-to-right).
    var columns = {};
    var queue = [{ node: root, hd: 0, depth: 0 }];
    t.auxQueue.push({ id: root.id, value: root.value, hd: 0, level: 0 });
    t.metrics.enqueues++;

    t.snap({
      phase: 'enqueue', currentNodeId: root.id,
      message: 'Policy: Group by Horizontal Distance (HD). Ties at same (HD, depth) follow Left-to-Right BFS order. Enqueue root at HD=0.',
      cLine: 4
    });

    while (queue.length > 0) {
      var item = queue.shift();
      t.auxQueue.shift();
      t.metrics.dequeues++;
      var n = item.node;
      if (!columns[item.hd]) columns[item.hd] = [];
      columns[item.hd].push(n);

      t.snap({
        phase: 'dequeue', currentNodeId: n.id,
        message: 'Dequeue ' + n.value + ' at HD = ' + item.hd + ', depth = ' + item.depth + '.',
        cLine: 7
      });

      if (n.left) {
        queue.push({ node: n.left, hd: item.hd - 1, depth: item.depth + 1 });
        t.auxQueue.push({ id: n.left.id, value: n.left.value, hd: item.hd - 1, level: item.depth + 1 });
        t.metrics.enqueues++;
      }
      if (n.right) {
        queue.push({ node: n.right, hd: item.hd + 1, depth: item.depth + 1 });
        t.auxQueue.push({ id: n.right.id, value: n.right.value, hd: item.hd + 1, level: item.depth + 1 });
        t.metrics.enqueues++;
      }
    }

    var hds = Object.keys(columns).map(Number).sort(function (a, b) { return a - b; });
    for (var i = 0; i < hds.length; i++) {
      var hd = hds[i];
      var colNodes = columns[hd];
      var vals = [];
      for (var j = 0; j < colNodes.length; j++) {
        t.visitNode(colNodes[j], 'HD=' + hd);
        vals.push(colNodes[j].value);
        t.snap({
          phase: 'visit', currentNodeId: colNodes[j].id,
          message: 'Column HD=' + hd + ': VISIT ' + colNodes[j].value + '.',
          cLine: 13
        });
      }
      t.groupedOutput.push({ label: 'HD ' + hd, values: vals });
    }

    t.snap({ phase: 'complete', message: 'Vertical Order Traversal complete!', cLine: 15 });
    return t.steps;
  }

  function traceDiagonal(root) {
    var t = new Tracer('diagonal');
    t.groupedOutput = [];
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. Diagonal Traversal output is empty.', cLine: 2 });
      return t.steps;
    }

    // Convention: Right-slope diagonals (diag = 0 at root). Going right stays on same diagonal; going left starts diag + 1.
    var queue = [{ node: root, diag: 0 }];
    t.auxQueue.push({ id: root.id, value: root.value, diag: 0 });
    t.metrics.enqueues++;
    t.snap({
      phase: 'enqueue', currentNodeId: root.id,
      message: 'Convention: Going RIGHT keeps diagonal index d unchanged; going LEFT enters diagonal d+1. Enqueue root (d=0).',
      cLine: 4
    });

    var currentDiag = -1;
    var diagBuckets = {};

    while (queue.length > 0) {
      var item = queue.shift();
      t.auxQueue.shift();
      t.metrics.dequeues++;
      var curr = item.node;
      var d = item.diag;
      if (d !== currentDiag) {
        currentDiag = d;
        t.snap({ phase: 'info', message: 'Processing Diagonal d = ' + d + '.', cLine: 7 });
      }
      if (!diagBuckets[d]) diagBuckets[d] = [];

      while (curr !== null) {
        t.visitNode(curr, 'D' + d);
        diagBuckets[d].push(curr.value);
        if (curr.left) {
          queue.push({ node: curr.left, diag: d + 1 });
          t.auxQueue.push({ id: curr.left.id, value: curr.left.value, diag: d + 1 });
          t.metrics.enqueues++;
        }
        t.snap({
          phase: 'visit', currentNodeId: curr.id,
          activeEdge: curr.right ? { from: curr.id, to: curr.right.id } : null,
          message: 'Diagonal d=' + d + ': VISIT ' + curr.value + (curr.left ? ' (queued left child ' + curr.left.value + ' for d=' + (d + 1) + ')' : '') + '.',
          cLine: 10
        });
        curr = curr.right;
      }
    }

    var keys = Object.keys(diagBuckets).map(Number).sort(function (a, b) { return a - b; });
    for (var k = 0; k < keys.length; k++) {
      t.groupedOutput.push({ label: 'Diag ' + keys[k], values: diagBuckets[keys[k]] });
    }

    t.snap({ phase: 'complete', message: 'Diagonal Traversal complete!', cLine: 14 });
    return t.steps;
  }

  /* =========================================================================
   * 6. TREE VIEWS (Left, Right, Top, Bottom)
   * ========================================================================= */

  function collectAllIds(root) {
    var ids = [];
    function walk(n) {
      if (!n) return;
      ids.push(n.id);
      walk(n.left);
      walk(n.right);
    }
    walk(root);
    return ids;
  }

  function traceSideView(root, side) {
    var algoId = side === 'left' ? 'left-view' : 'right-view';
    var t = new Tracer(algoId);
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. ' + (side === 'left' ? 'Left' : 'Right') + ' View is empty.', cLine: 2 });
      return t.steps;
    }

    var allIds = collectAllIds(root);
    var visibleMap = {};
    var queue = [{ node: root, level: 0 }];
    t.auxQueue.push({ id: root.id, value: root.value, level: 0 });
    t.metrics.enqueues++;

    t.snap({
      phase: 'enqueue', currentNodeId: root.id,
      message: 'Compute ' + (side === 'left' ? 'Left' : 'Right') + ' View via BFS: select the ' + (side === 'left' ? 'FIRST' : 'LAST') + ' node at each depth.',
      cLine: 4
    });

    while (queue.length > 0) {
      var size = queue.length;
      var level = queue[0].level;
      t.metrics.currentLevel = level;

      for (var i = 0; i < size; i++) {
        var item = queue.shift();
        t.auxQueue.shift();
        t.metrics.dequeues++;
        var curr = item.node;
        var isVisible = (side === 'left') ? (i === 0) : (i === size - 1);

        if (isVisible) {
          visibleMap[curr.id] = true;
          t.visitNode(curr, 'L' + level);
          t.snap({
            phase: 'visit', currentNodeId: curr.id, highlightedLevel: level,
            message: 'Level ' + level + ': ' + curr.value + ' is VISIBLE from the ' + side + '!',
            cLine: 9
          });
        } else {
          t.hiddenNodeIds.push(curr.id);
          t.snap({
            phase: 'dequeue', currentNodeId: curr.id, highlightedLevel: level,
            message: 'Level ' + level + ': ' + curr.value + ' is HIDDEN behind another node from the ' + side + '.',
            cLine: 10
          });
        }

        if (curr.left) {
          queue.push({ node: curr.left, level: level + 1 });
          t.auxQueue.push({ id: curr.left.id, value: curr.left.value, level: level + 1 });
          t.metrics.enqueues++;
        }
        if (curr.right) {
          queue.push({ node: curr.right, level: level + 1 });
          t.auxQueue.push({ id: curr.right.id, value: curr.right.value, level: level + 1 });
          t.metrics.enqueues++;
        }
      }
    }

    t.hiddenNodeIds = allIds.filter(function (id) { return !visibleMap[id]; });
    t.snap({
      phase: 'complete',
      message: (side === 'left' ? 'Left' : 'Right') + ' View complete! Visible nodes are highlighted in green; occluded nodes are dimmed.',
      cLine: 14
    });
    return t.steps;
  }

  function traceVerticalView(root, mode) {
    var isTop = (mode === 'top');
    var t = new Tracer(isTop ? 'top-view' : 'bottom-view');
    if (!root) {
      t.snap({ phase: 'complete', message: 'Tree is empty. ' + (isTop ? 'Top' : 'Bottom') + ' View is empty.', cLine: 2 });
      return t.steps;
    }

    var allIds = collectAllIds(root);
    var hdWinner = {};
    var queue = [{ node: root, hd: 0, level: 0 }];
    t.auxQueue.push({ id: root.id, value: root.value, hd: 0, level: 0 });
    t.metrics.enqueues++;

    t.snap({
      phase: 'enqueue', currentNodeId: root.id,
      message: (isTop
        ? 'Top View: Keep the FIRST node encountered at each Horizontal Distance (HD).'
        : 'Bottom View: Keep the LAST (deepest/rightmost) node encountered at each Horizontal Distance (HD).'),
      cLine: 4
    });

    while (queue.length > 0) {
      var item = queue.shift();
      t.auxQueue.shift();
      t.metrics.dequeues++;
      var curr = item.node;

      if (isTop) {
        if (!Object.prototype.hasOwnProperty.call(hdWinner, item.hd)) {
          hdWinner[item.hd] = curr;
          t.snap({
            phase: 'dequeue', currentNodeId: curr.id,
            message: 'HD=' + item.hd + ' unseen -> select ' + curr.value + ' for Top View.',
            cLine: 8
          });
        } else {
          t.snap({
            phase: 'dequeue', currentNodeId: curr.id,
            message: 'HD=' + item.hd + ' already occupied by ' + hdWinner[item.hd].value + ' -> ' + curr.value + ' is hidden from above.',
            cLine: 9
          });
        }
      } else {
        hdWinner[item.hd] = curr;
        t.snap({
          phase: 'dequeue', currentNodeId: curr.id,
          message: 'Update HD=' + item.hd + ' candidate to ' + curr.value + ' (depth ' + item.level + ').',
          cLine: 8
        });
      }

      if (curr.left) {
        queue.push({ node: curr.left, hd: item.hd - 1, level: item.level + 1 });
        t.auxQueue.push({ id: curr.left.id, value: curr.left.value, hd: item.hd - 1, level: item.level + 1 });
        t.metrics.enqueues++;
      }
      if (curr.right) {
        queue.push({ node: curr.right, hd: item.hd + 1, level: item.level + 1 });
        t.auxQueue.push({ id: curr.right.id, value: curr.right.value, hd: item.hd + 1, level: item.level + 1 });
        t.metrics.enqueues++;
      }
    }

    var hds = Object.keys(hdWinner).map(Number).sort(function (a, b) { return a - b; });
    var visibleMap = {};
    for (var i = 0; i < hds.length; i++) {
      var winner = hdWinner[hds[i]];
      visibleMap[winner.id] = true;
      t.visitNode(winner, 'HD=' + hds[i]);
    }
    t.hiddenNodeIds = allIds.filter(function (id) { return !visibleMap[id]; });

    t.snap({
      phase: 'complete',
      message: (isTop ? 'Top' : 'Bottom') + ' View complete (ordered HD ' + hds[0] + ' to ' + hds[hds.length - 1] + ').',
      cLine: 14
    });
    return t.steps;
  }

  /**
   * Public dispatch entry point.
   */
  function generateSteps(root, algoId) {
    switch (algoId) {
      case 'inorder-rec': return traceInorderRec(root);
      case 'inorder-iter': return traceInorderIter(root);
      case 'preorder-rec': return tracePreorderRec(root);
      case 'preorder-iter': return tracePreorderIter(root);
      case 'postorder-rec': return tracePostorderRec(root);
      case 'postorder-2stack': return tracePostorderTwoStack(root);
      case 'postorder-1stack': return tracePostorderOneStack(root);
      case 'reverse-inorder': return traceReverseInorder(root);
      case 'level-order': return traceLevelOrder(root, false);
      case 'level-by-level': return traceLevelOrder(root, true);
      case 'reverse-level-order': return traceReverseLevelOrder(root);
      case 'zigzag': return traceZigzag(root);
      case 'morris-inorder': return traceMorris(root, 'inorder');
      case 'morris-preorder': return traceMorris(root, 'preorder');
      case 'boundary': return traceBoundary(root);
      case 'vertical': return traceVertical(root);
      case 'diagonal': return traceDiagonal(root);
      case 'left-view': return traceSideView(root, 'left');
      case 'right-view': return traceSideView(root, 'right');
      case 'top-view': return traceVerticalView(root, 'top');
      case 'bottom-view': return traceVerticalView(root, 'bottom');
      default: return traceInorderRec(root);
    }
  }

  /**
   * Convenience helper returning just the final value array for an algorithm.
   */
  function getFinalOutput(root, algoId) {
    var steps = generateSteps(root, algoId);
    if (!steps || steps.length === 0) return [];
    var last = steps[steps.length - 1];
    return last.output.map(function (item) { return item.value; });
  }

  TTV.TraversalEngine = {
    generateSteps: generateSteps,
    getFinalOutput: getFinalOutput
  };

})(typeof window !== 'undefined' ? window : globalThis);
