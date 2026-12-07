(function (global) {
  'use strict';

  var NS = global.DSAPortal = global.DSAPortal || {};

  NS.CATEGORY_FILTERS = [
    'All',
    'Linear Data Structures',
    'Non-Linear Data Structures',
    'Matrix Representation',
    'Recursive Algorithms',
    'Tree Algorithms'
  ];

  NS.MODULES = [
    {
      id: 'linked-list',
      title: 'Linked List',
      category: 'Linear Data Structures',
      description: 'Explore Singly, Doubly, Circular Singly, and Circular Doubly Linked Lists with 3D pointer links, Floyd cycle detection, reversal, sorting, and heap memory inspection.',
      operations: ['Insert & Delete', 'Reversal Studio', 'Floyd Cycle Lab', 'Sorting & Merge', 'Polynomials'],
      keywords: ['sll', 'dll', 'csll', 'cdll', 'pointer', 'node', 'malloc', 'free', 'c code'],
      url: 'https://linkedlist044.netlify.app',
      fallbackUrl: './LINKED%20LIST/index.html',
      deploymentType: 'netlify',
      deploymentLabel: 'Live on Netlify',
      complexityNote: 'O(1) head insert/delete • O(n) search',
      supports: {
        liveCCodeSync: true,
        memorySim: true,
        complexity: true,
        challengeMode: true,
        presentationMode: true
      }
    },
    {
      id: 'sparse-matrix',
      title: 'Sparse Matrix',
      category: 'Matrix Representation',
      description: 'Compress zero-heavy matrices into Triplet, CSR, CSC, and Linked List representations with Simple vs. Fast Transpose, arithmetic, and byte-level memory analysis.',
      operations: ['Triplet 3-Tuple', 'CSR & CSC', 'Fast Transpose', 'A + B / A × B', 'Memory Savings'],
      keywords: ['dense', 'compressed', 'rowPtr', 'colPtr', 'transpose', 'matrix', 'c code'],
      url: 'https://sparsematrix044.netlify.app',
      fallbackUrl: './SPARSE%20MATRIX/index.html',
      deploymentType: 'netlify',
      deploymentLabel: 'Live on Netlify',
      complexityNote: 'Fast Transpose O(cols + nnz)',
      supports: {
        liveCCodeSync: true,
        memorySim: true,
        complexity: true,
        challengeMode: false,
        presentationMode: true
      }
    },
    {
      id: 'binary-tree',
      title: 'Binary Tree',
      category: 'Non-Linear Data Structures',
      description: 'Interactive 2D, 3D-Style, and 3D Orbit studio covering 15 binary tree types including General, Heap, Red-Black, Expression, and Threaded trees.',
      operations: ['15 Tree Types', 'Insert & Delete', 'LCA & Diameter', 'Mirror & Validate', '6 Traversals'],
      keywords: ['tree', 'heap', 'rbt', 'expression', 'threaded', '3d', 'lca', 'c code'],
      url: 'https://binarytreegat044.netlify.app',
      fallbackUrl: './BINARY%20TREE/index.html',
      deploymentType: 'netlify',
      deploymentLabel: 'Live on Netlify',
      complexityNote: 'O(n) structural ops • O(log n) balanced',
      supports: {
        liveCCodeSync: true,
        memorySim: true,
        complexity: true,
        challengeMode: false,
        presentationMode: true
      }
    },
    {
      id: 'binary-search-tree',
      title: 'Binary Search Tree',
      category: 'Non-Linear Data Structures',
      description: 'Build balanced or skewed BSTs, trace search and traversal paths step by step, compare 4 algorithms side by side, and inspect recursion stacks.',
      operations: ['Insert & Delete', '4-Way Studio', 'Morris O(1)', 'Reconstruction', 'Balanced vs Skewed'],
      keywords: ['bst', 'search', 'ordered', 'inorder', 'recursion', 'challenge', 'c code'],
      url: 'https://binarysearchtree044.netlify.app',
      fallbackUrl: './BINARY%20SEARCH%20TREE/index.html',
      deploymentType: 'netlify',
      deploymentLabel: 'Live on Netlify',
      complexityNote: 'O(h) search/insert • O(log n) balanced',
      supports: {
        liveCCodeSync: true,
        memorySim: true,
        complexity: true,
        challengeMode: true,
        presentationMode: true
      }
    },
    {
      id: 'avl-tree',
      title: 'AVL Tree',
      category: 'Tree Algorithms',
      description: 'Visualize self-balancing height updates, balance factor calculations, and animated LL, RR, LR, and RL rotations with T1–T4 subtree preservation.',
      operations: ['LL / RR / LR / RL', 'Balance Factor Lab', 'BST vs AVL', '2-Child Delete', 'Rotation Quiz'],
      keywords: ['self-balancing', 'rotation', 'height', 'balance factor', 'avl', 'c code'],
      url: 'https://avltree044.netlify.app',
      fallbackUrl: './AVL%20TREE/index.html',
      deploymentType: 'netlify',
      deploymentLabel: 'Live on Netlify',
      complexityNote: 'Guaranteed O(log n) search, insert, delete',
      supports: {
        liveCCodeSync: true,
        memorySim: true,
        complexity: true,
        challengeMode: true,
        presentationMode: true
      }
    },
    {
      id: 'bst-traversal',
      title: 'BST Traversal',
      category: 'Tree Algorithms',
      description: 'Trace Recursive & Iterative DFS, BFS Level & Zigzag orders, O(1) Morris Traversal, Boundary, Vertical, Diagonal, and Tree Views with live C traces.',
      operations: ['DFS & BFS', '4-Way Compare', 'Morris Studio', 'Boundary & Views', 'Expression Lab'],
      keywords: ['inorder', 'preorder', 'postorder', 'level order', 'morris', 'zigzag', 'vertical', 'c code'],
      url: 'https://traversal044.netlify.app',
      fallbackUrl: './TRVERSAL/index.html',
      deploymentType: 'netlify',
      deploymentLabel: 'Live on Netlify',
      complexityNote: 'O(n) traversal • O(1) Morris aux space',
      supports: {
        liveCCodeSync: true,
        memorySim: true,
        complexity: true,
        challengeMode: true,
        presentationMode: true
      }
    },
    {
      id: 'stack',
      title: 'Stack',
      category: 'Linear Data Structures',
      description: 'Demonstrates LIFO (Last In, First Out) execution with animated Push and Pop blocks, overflow/underflow checks, adjustable capacity, and C snippets.',
      operations: ['Push', 'Pop', 'Peek', 'isEmpty / isFull', 'Clear'],
      keywords: ['lifo', 'top', 'overflow', 'underflow', 'linear', 'c code'],
      url: 'https://stack-visualizer-044.netlify.app',
      fallbackUrl: './STACK/index.html',
      deploymentType: 'netlify',
      deploymentLabel: 'Live on Netlify',
      complexityNote: 'O(1) Push, Pop, and Peek',
      supports: {
        liveCCodeSync: false,
        cCodeDisplay: true,
        memorySim: false,
        complexity: true,
        challengeMode: false,
        presentationMode: false
      }
    },
    {
      id: 'queue',
      title: 'Queue',
      category: 'Linear Data Structures',
      description: 'Explore FIFO principles across four queue modes—Linear, Circular (with SVG ring view), Priority Queue, and Deque—complete with FRONT/REAR pointers.',
      operations: ['Linear Queue', 'Circular Queue', 'Priority Queue', 'Deque', 'Enqueue / Dequeue'],
      keywords: ['fifo', 'front', 'rear', 'circular', 'deque', 'priority', 'c code'],
      url: 'https://queue-visualizer-044.netlify.app',
      fallbackUrl: './QUEUE/index.html',
      deploymentType: 'netlify',
      deploymentLabel: 'Live on Netlify',
      complexityNote: 'O(1) Enqueue & Dequeue (Linear/Circular)',
      supports: {
        liveCCodeSync: false,
        cCodeDisplay: true,
        memorySim: false,
        complexity: true,
        challengeMode: false,
        presentationMode: false
      }
    },
    {
      id: 'tower-of-hanoi',
      title: 'Tower of Hanoi',
      category: 'Recursive Algorithms',
      description: 'Interactive 3D recursive puzzle where every peg operates as a stack, supporting automatic recursive solving, step-by-step playback, and manual disk moves.',
      operations: ['Auto Solve', 'Next Step', 'Manual Peg Play', '3–8 Disks', 'Peg Stacks'],
      keywords: ['recursion', 'disks', 'pegs', '3d', 'stack', 'exponential'],
      url: 'https://tower-of-hanoi-044.netlify.app',
      fallbackUrl: './TOWER%20OF%20HANOI/index.html',
      deploymentType: 'netlify',
      deploymentLabel: 'Live on Netlify',
      complexityNote: 'O(2^n) time • O(n) recursion stack',
      supports: {
        liveCCodeSync: false,
        cCodeDisplay: true,
        memorySim: false,
        complexity: true,
        challengeMode: false,
        presentationMode: false
      }
    }
  ];

  NS.getStats = function () {
    var modules = NS.MODULES;
    var uniqueCategories = new Set(modules.map(function (m) { return m.category; }));
    var deployedCount = modules.filter(function (m) { return m.deploymentType === 'netlify'; }).length;
    return {
      totalModules: modules.length,
      totalCategories: uniqueCategories.size,
      deployedModules: deployedCount,
      frontendOnlyPercent: 100
    };
  };
})(window);
