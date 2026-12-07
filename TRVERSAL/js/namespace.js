/**
 * namespace.js
 * Global namespace (window.TreeTraversalViz) and shared utilities for the
 * Tree Traversal Visualizer. Designed for classic defer scripts and file:// support.
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz || {};
  global.TreeTraversalViz = TTV;

  TTV.VERSION = '1.0.0';

  /**
   * Accessible semantic color palette shared across renderers and legends.
   */
  TTV.COLORS = {
    unvisited: { fill: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8', stroke: '#1e40af', label: 'Unvisited' },
    current:   { fill: '#facc15', light: '#fef08a', dark: '#ca8a04', stroke: '#854d0e', label: 'Currently Examined' },
    visited:   { fill: '#22c55e', light: '#86efac', dark: '#15803d', stroke: '#166534', label: 'Visited' },
    recStack:  { fill: '#a855f7', light: '#d8b4fe', dark: '#7e22ce', stroke: '#581c87', label: 'Active Recursion Frame' },
    queued:    { fill: '#f97316', light: '#fdba74', dark: '#c2410c', stroke: '#9a3412', label: 'In Stack / Queue' },
    edgeActive:{ stroke: '#06b6d4', label: 'Active Traversal Edge' },
    error:     { fill: '#ef4444', light: '#fca5a5', dark: '#b91c1c', stroke: '#991b1b', label: 'Invalid / Error' },
    inactive:  { stroke: '#94a3b8', label: 'Inactive Connection' },
    morris:    { stroke: '#9333ea', label: 'Temporary Morris Thread' },
    hidden:    { fill: '#cbd5e1', light: '#e2e8f0', dark: '#64748b', stroke: '#475569', label: 'Hidden from View' }
  };

  /**
   * Algorithm catalog with metadata distinguishing standard, advanced, and view algorithms.
   */
  TTV.ALGORITHMS = [
    // Standard DFS
    { id: 'inorder-rec', name: 'Inorder (Recursive)', short: 'Inorder (Rec)', category: 'dfs', group: 'Standard Traversal', order: 'Left -> Root -> Right', time: 'O(n)', space: 'O(h)', auxType: 'recursion', cKey: 'inorder_rec' },
    { id: 'inorder-iter', name: 'Inorder (Iterative)', short: 'Inorder (Iter)', category: 'dfs', group: 'Standard Traversal', order: 'Left -> Root -> Right', time: 'O(n)', space: 'O(h)', auxType: 'stack', cKey: 'inorder_iter' },
    { id: 'preorder-rec', name: 'Preorder (Recursive)', short: 'Preorder (Rec)', category: 'dfs', group: 'Standard Traversal', order: 'Root -> Left -> Right', time: 'O(n)', space: 'O(h)', auxType: 'recursion', cKey: 'preorder_rec' },
    { id: 'preorder-iter', name: 'Preorder (Iterative)', short: 'Preorder (Iter)', category: 'dfs', group: 'Standard Traversal', order: 'Root -> Left -> Right', time: 'O(n)', space: 'O(h)', auxType: 'stack', cKey: 'preorder_iter' },
    { id: 'postorder-rec', name: 'Postorder (Recursive)', short: 'Postorder (Rec)', category: 'dfs', group: 'Standard Traversal', order: 'Left -> Right -> Root', time: 'O(n)', space: 'O(h)', auxType: 'recursion', cKey: 'postorder_rec' },
    { id: 'postorder-2stack', name: 'Postorder (Two-Stack)', short: 'Postorder (2-Stk)', category: 'dfs', group: 'Standard Traversal', order: 'Left -> Right -> Root', time: 'O(n)', space: 'O(n)', auxType: 'two-stack', cKey: 'postorder_2stack' },
    { id: 'postorder-1stack', name: 'Postorder (Single-Stack)', short: 'Postorder (1-Stk)', category: 'dfs', group: 'Standard Traversal', order: 'Left -> Right -> Root', time: 'O(n)', space: 'O(h)', auxType: 'stack', cKey: 'postorder_1stack' },
    { id: 'reverse-inorder', name: 'Reverse Inorder', short: 'Rev Inorder', category: 'dfs', group: 'Standard Traversal', order: 'Right -> Root -> Left', time: 'O(n)', space: 'O(h)', auxType: 'recursion', cKey: 'reverse_inorder' },

    // Standard BFS
    { id: 'level-order', name: 'Level Order (BFS)', short: 'Level Order', category: 'bfs', group: 'Standard Traversal', order: 'Top -> Bottom, Left -> Right', time: 'O(n)', space: 'O(w)', auxType: 'queue', cKey: 'level_order' },
    { id: 'reverse-level-order', name: 'Reverse Level Order', short: 'Rev Level Order', category: 'bfs', group: 'Specialized Traversal', order: 'Bottom -> Top, Left -> Right', time: 'O(n)', space: 'O(n)', auxType: 'queue-stack', cKey: 'reverse_level_order' },
    { id: 'zigzag', name: 'Zigzag Level Order', short: 'Zigzag', category: 'bfs', group: 'Specialized Traversal', order: 'Alternating L->R / R->L per level', time: 'O(n)', space: 'O(w)', auxType: 'queue', cKey: 'zigzag' },
    { id: 'level-by-level', name: 'Level-by-Level Grouped', short: 'Level-by-Level', category: 'bfs', group: 'Standard Traversal', order: 'Grouped by Depth [L0], [L1]...', time: 'O(n)', space: 'O(w)', auxType: 'queue', cKey: 'level_order' },

    // Advanced Traversals
    { id: 'morris-inorder', name: 'Morris Inorder Traversal', short: 'Morris Inorder', category: 'advanced', group: 'Advanced (O(1) Space)', order: 'Threaded Left -> Root -> Right', time: 'O(n)', space: 'O(1)', auxType: 'morris', cKey: 'morris_inorder' },
    { id: 'morris-preorder', name: 'Morris Preorder Traversal', short: 'Morris Preorder', category: 'advanced', group: 'Advanced (O(1) Space)', order: 'Threaded Root -> Left -> Right', time: 'O(n)', space: 'O(1)', auxType: 'morris', cKey: 'morris_preorder' },
    { id: 'boundary', name: 'Boundary Traversal', short: 'Boundary', category: 'advanced', group: 'Specialized Traversal', order: 'Root -> LeftB -> Leaves -> Rev(RightB)', time: 'O(n)', space: 'O(h)', auxType: 'none', cKey: 'boundary' },
    { id: 'vertical', name: 'Vertical Order Traversal', short: 'Vertical Order', category: 'advanced', group: 'Specialized Traversal', order: 'Columns HD min -> max (Top -> Bottom)', time: 'O(n log n)', space: 'O(n)', auxType: 'queue', cKey: 'vertical' },
    { id: 'diagonal', name: 'Diagonal Traversal', short: 'Diagonal', category: 'advanced', group: 'Specialized Traversal', order: 'Slope diagonals d = 0, 1, 2...', time: 'O(n)', space: 'O(n)', auxType: 'queue', cKey: 'diagonal' },

    // Tree Views
    { id: 'left-view', name: 'Left View', short: 'Left View', category: 'view', group: 'Tree View', order: 'First node at each depth', time: 'O(n)', space: 'O(w)', auxType: 'queue', cKey: 'left_view' },
    { id: 'right-view', name: 'Right View', short: 'Right View', category: 'view', group: 'Tree View', order: 'Last node at each depth', time: 'O(n)', space: 'O(w)', auxType: 'queue', cKey: 'right_view' },
    { id: 'top-view', name: 'Top View', short: 'Top View', category: 'view', group: 'Tree View', order: 'First node at each horizontal distance', time: 'O(n log n)', space: 'O(n)', auxType: 'queue', cKey: 'top_view' },
    { id: 'bottom-view', name: 'Bottom View', short: 'Bottom View', category: 'view', group: 'Tree View', order: 'Last node at each horizontal distance', time: 'O(n log n)', space: 'O(n)', auxType: 'queue', cKey: 'bottom_view' }
  ];

  TTV.getAlgoMeta = function (id) {
    for (var i = 0; i < TTV.ALGORITHMS.length; i++) {
      if (TTV.ALGORITHMS[i].id === id) return TTV.ALGORITHMS[i];
    }
    return TTV.ALGORITHMS[0];
  };

  /**
   * Deep clone helper for plain JSON-serializable objects.
   */
  TTV.clone = function (obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    return JSON.parse(JSON.stringify(obj));
  };

  /**
   * Lightweight pub/sub event bus.
   */
  TTV.events = (function () {
    var listeners = {};
    return {
      on: function (event, fn) {
        if (!listeners[event]) listeners[event] = [];
        listeners[event].push(fn);
        return function () {
          listeners[event] = (listeners[event] || []).filter(function (f) { return f !== fn; });
        };
      },
      emit: function (event, payload) {
        var list = listeners[event] || [];
        for (var i = 0; i < list.length; i++) {
          try { list[i](payload); } catch (err) {
            if (typeof console !== 'undefined' && console.error) {
              console.error('TTV event error [' + event + ']:', err);
            }
          }
        }
      }
    };
  })();

  /**
   * Escape HTML special chars for safe DOM rendering.
   */
  TTV.escapeHtml = function (str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  /**
   * Format a simulated hex address from an integer index.
   */
  TTV.formatSimAddress = function (seq) {
    var base = 0x1000 + (seq * 0x20);
    return '0x' + base.toString(16).toUpperCase();
  };

})(typeof window !== 'undefined' ? window : globalThis);
