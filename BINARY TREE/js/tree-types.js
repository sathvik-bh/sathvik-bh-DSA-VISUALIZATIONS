/**
 * Comprehensive metadata, mathematical properties, supported operations,
 * duplicate policies, complexity tables, and presets for all 15 Binary Tree types.
 */

export const TREE_TYPE_ORDER = [
  'general',
  'full',
  'complete',
  'perfect',
  'balanced',
  'degenerate',
  'left-skewed',
  'right-skewed',
  'bst',
  'avl',
  'rbt',
  'threaded',
  'expression',
  'min-heap',
  'max-heap',
];

export const TREE_TYPE_GROUPS = [
  {
    label: 'Structural Binary Trees',
    types: ['general', 'full', 'complete', 'perfect', 'balanced', 'degenerate', 'left-skewed', 'right-skewed'],
  },
  {
    label: 'Search & Self-Balancing Trees',
    types: ['bst', 'avl', 'rbt'],
  },
  {
    label: 'Specialized Trees',
    types: ['threaded', 'expression'],
  },
  {
    label: 'Binary Heaps',
    types: ['min-heap', 'max-heap'],
  },
];

export const OP_CATALOG = [
  { key: 'insert', label: 'Insert Node' },
  { key: 'delete', label: 'Delete Node' },
  { key: 'search', label: 'Search Value' },
  { key: 'findMin', label: 'Find Min' },
  { key: 'findMax', label: 'Find Max' },
  { key: 'successor', label: 'Inorder Successor' },
  { key: 'predecessor', label: 'Inorder Predecessor' },
  { key: 'height', label: 'Tree Height' },
  { key: 'nodeDepth', label: 'Node Depth' },
  { key: 'countTotal', label: 'Total Nodes' },
  { key: 'countLeaves', label: 'Leaf Nodes' },
  { key: 'countInternal', label: 'Internal Nodes' },
  { key: 'countEdges', label: 'Count Edges' },
  { key: 'diameter', label: 'Tree Diameter' },
  { key: 'findParent', label: 'Find Parent' },
  { key: 'findSibling', label: 'Find Sibling' },
  { key: 'findAncestors', label: 'Find Ancestors' },
  { key: 'findDescendants', label: 'Find Descendants' },
  { key: 'lca', label: 'Lowest Common Ancestor' },
  { key: 'mirror', label: 'Mirror / Invert Tree' },
  { key: 'isBalanced', label: 'Check Balanced' },
  { key: 'isSymmetric', label: 'Check Symmetric' },
  { key: 'isFull', label: 'Check Full' },
  { key: 'isComplete', label: 'Check Complete' },
  { key: 'isPerfect', label: 'Check Perfect' },
  { key: 'validateBST', label: 'Validate BST' },
  { key: 'compareTrees', label: 'Compare Two Trees' },
  { key: 'peekRoot', label: 'Peek Root' },
  { key: 'extractRoot', label: 'Remove / Extract Root' },
  { key: 'buildHeap', label: 'Build Heap (Bottom-Up)' },
  { key: 'heapSort', label: 'Heap Sort' },
  { key: 'evaluate', label: 'Evaluate Expression' },
];

const STRUCTURAL_COMMON_OPS = [
  'insert', 'delete', 'search', 'findMin', 'findMax',
  'height', 'nodeDepth', 'countTotal', 'countLeaves', 'countInternal', 'countEdges',
  'diameter', 'findParent', 'findSibling', 'findAncestors', 'findDescendants',
  'lca', 'mirror', 'isBalanced', 'isSymmetric', 'isFull', 'isComplete', 'isPerfect',
  'validateBST', 'compareTrees',
];

const ORDERED_COMMON_OPS = [
  'insert', 'delete', 'search', 'findMin', 'findMax',
  'successor', 'predecessor',
  'height', 'nodeDepth', 'countTotal', 'countLeaves', 'countInternal', 'countEdges',
  'diameter', 'findParent', 'findSibling', 'findAncestors', 'findDescendants',
  'lca', 'isBalanced', 'isFull', 'isComplete', 'isPerfect',
  'validateBST', 'compareTrees',
];

export const TREE_TYPES = {
  general: {
    id: 'general',
    name: 'General Binary Tree',
    shortName: 'Binary Tree',
    category: 'structural',
    badge: 'No Ordering Constraint',
    definition:
      'A hierarchical data structure in which every node has at most two children, referred to as the left child and the right child, with no key-ordering constraint.',
    properties: [
      'Each node has degree 0, 1, or 2.',
      'Maximum nodes at level l (root at l = 0) is 2^l.',
      'Maximum nodes in a tree of height h is 2^(h+1) - 1.',
      'Minimum height for n nodes is floor(log2(n)); maximum height is n - 1.',
      'Number of edges in a non-empty tree of n nodes is always n - 1.',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Duplicates Allowed',
      detail: 'General binary trees impose no ordering invariant; duplicate values are allowed at any position. Search and value-based operations target the first match in level-order.',
    },
    supportedOps: [...STRUCTURAL_COMMON_OPS, 'successor', 'predecessor'],
    unsupportedReasons: {
      peekRoot: 'Heap-specific O(1) extremum peek; in a general binary tree the root is not guaranteed to be min or max.',
      extractRoot: 'Heap-specific priority extraction; use standard Delete Node to remove nodes from a general binary tree.',
      buildHeap: 'Bottom-up Floyd heapify applies only to Binary Heaps.',
      heapSort: 'Heap Sort requires a Min Heap or Max Heap structure.',
      evaluate: 'Expression evaluation applies to Expression Trees containing operators and operands.',
    },
    advantages: [
      'Flexible parent-child placement (insert explicitly at left/right child of a chosen parent, or level-order).',
      'Foundation for specialized trees (BST, AVL, Heaps, Expression Trees).',
      'Simple pointer structure: data, left*, right*.',
    ],
    disadvantages: [
      'Searching requires O(n) traversal because keys are unordered.',
      'Can become arbitrarily skewed without structural rules.',
    ],
    applications: [
      'Syntax / parse structures before ordering.',
      'Decision trees with binary yes/no branching.',
      'Huffman coding trees (full binary tree variant).',
      'Tournament / elimination brackets.',
    ],
    complexities: {
      search: 'O(n)',
      insert: 'O(n) level-order / O(1) with parent ref',
      delete: 'O(n)',
      space: 'O(n)',
      note: 'No BST property means search must inspect nodes via BFS or DFS.',
    },
    presets: [
      { id: 'sample', label: 'Balanced Sample (7)', values: [40, 20, 60, 10, 30, 50, 70] },
      { id: 'symmetric', label: 'Symmetric Tree', levelOrder: [1, 2, 2, 3, 4, 4, 3] },
      { id: 'deep', label: 'Asymmetric Sample', levelOrder: [15, 8, 22, 4, null, 19, 30, null, 6] },
    ],
  },

  full: {
    id: 'full',
    name: 'Full Binary Tree',
    shortName: 'Full BT',
    category: 'structural',
    badge: '0 or 2 Children',
    definition:
      'A binary tree in which every node has either 0 children (leaf) or exactly 2 children (internal node) — never 1 child.',
    properties: [
      'Every internal node has degree 2.',
      'Total number of nodes n is always odd (for n >= 1).',
      'Number of leaf nodes L = I + 1, where I is the number of internal nodes.',
      'Total nodes n = 2I + 1 = 2L - 1.',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Duplicates Allowed',
      detail: 'Structural invariant only (0 or 2 children per node). Inserting into a leaf attaches a pair of children so the full-tree invariant holds.',
    },
    supportedOps: STRUCTURAL_COMMON_OPS,
    unsupportedReasons: {
      mirror: 'Supported — mirroring preserves the 0-or-2-children property!',
      successor: 'Inorder successor/predecessor by value order is primarily defined on ordered BST variants.',
      predecessor: 'Inorder predecessor by value order is primarily defined on ordered BST variants.',
      peekRoot: 'Heap-specific operation.',
      extractRoot: 'Heap-specific operation.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'Predictable leaf-to-internal-node ratio (L = I + 1).',
      'Compact representation for binary decision & Huffman trees.',
    ],
    disadvantages: [
      'Cannot insert or delete a single arbitrary node without pairing or pruning its sibling.',
      'Does not guarantee O(log n) height (can still be skewed while full).',
    ],
    applications: [
      'Huffman coding trees (every merged symbol node has 2 children).',
      'Binary expression trees with binary operators.',
      'Segment trees and tournament brackets.',
    ],
    complexities: {
      search: 'O(n)',
      insert: 'O(n) (adds sibling pair at leaf)',
      delete: 'O(n) (removes sibling leaf pair)',
      space: 'O(n)',
      note: 'To preserve fullness, insertion adds 2 children to a leaf (or you can provide pair values).',
    },
    presets: [
      { id: 'sample', label: 'Full Tree (7 nodes)', levelOrder: [10, 20, 30, 40, 50, 60, 70] },
      { id: 'skew-full', label: 'Full Skewed (7 nodes)', levelOrder: [1, 2, 3, 4, 5, null, null, 6, 7] },
    ],
  },

  complete: {
    id: 'complete',
    name: 'Complete Binary Tree',
    shortName: 'Complete BT',
    category: 'structural',
    badge: 'Left-Packed Levels',
    definition:
      'A binary tree in which every level, except possibly the last, is completely filled, and all nodes in the last level are packed as far left as possible.',
    properties: [
      'Height is strictly floor(log2(n)) for n >= 1.',
      'Maps bijectively to a 0-based array with zero wasted gaps: left = 2i+1, right = 2i+2.',
      'Insertion appends at the first available level-order slot (index n).',
      'Deletion replaces the target with the deepest rightmost node (index n-1).',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Duplicates Allowed',
      detail: 'Complete Binary Trees enforce shape only. Insertions fill level-order left-to-right; duplicates are permitted.',
    },
    supportedOps: STRUCTURAL_COMMON_OPS,
    unsupportedReasons: {
      mirror: 'Mirroring a non-perfect complete tree shifts rightmost leaves to the right side, breaking left-packed completeness! Disabled to preserve the Complete invariant.',
      successor: 'Inorder successor by key order applies to BSTs.',
      predecessor: 'Inorder predecessor by key order applies to BSTs.',
      peekRoot: 'Defined for Binary Heaps where root is min/max.',
      extractRoot: 'Defined for Binary Heaps.',
      buildHeap: 'Defined for Binary Heaps.',
      heapSort: 'Defined for Binary Heaps.',
      evaluate: 'Defined for Expression Trees.',
    },
    advantages: [
      'Guaranteed logarithmic height floor(log2(n)).',
      'Can be stored contiguously in an array without child pointers.',
    ],
    disadvantages: [
      'Not key-ordered unless combined with heap or BST rules.',
      'Arbitrary deletions require swapping with the last level-order node.',
    ],
    applications: [
      'Underlying structural basis for Binary Heaps and Priority Queues.',
      'Implicit array-backed trees in memory-constrained systems.',
    ],
    complexities: {
      search: 'O(n)',
      insert: 'O(1) with array index / O(n) pointer BFS',
      delete: 'O(n) (swap with deepest rightmost)',
      space: 'O(n)',
      note: 'Foundation for array-based heap layouts.',
    },
    presets: [
      { id: 'sample', label: 'Complete (10 nodes)', values: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] },
      { id: 'six', label: 'Complete (6 nodes)', values: [1, 2, 3, 4, 5, 6] },
    ],
  },

  perfect: {
    id: 'perfect',
    name: 'Perfect Binary Tree',
    shortName: 'Perfect BT',
    category: 'structural',
    badge: 'n = 2^(h+1) - 1',
    definition:
      'A binary tree in which all internal nodes have exactly two children and all leaf nodes lie at the exact same depth.',
    properties: [
      'Total nodes n = 2^(h+1) - 1 for height h >= 0 (1, 3, 7, 15, 31...).',
      'Every Perfect Binary Tree is both Full and Complete.',
      'More than half of the nodes are leaves: L = (n + 1) / 2 = 2^h.',
      'Height is exact: h = log2(n + 1) - 1.',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Duplicates Allowed',
      detail: 'Shape-restricted tree. Expanding height adds an entire bottom level so total nodes remain 2^(h+1) - 1.',
    },
    supportedOps: [
      'search', 'findMin', 'findMax', 'height', 'nodeDepth',
      'countTotal', 'countLeaves', 'countInternal', 'countEdges', 'diameter',
      'findParent', 'findSibling', 'findAncestors', 'findDescendants', 'lca',
      'mirror', 'isBalanced', 'isSymmetric', 'isFull', 'isComplete', 'isPerfect',
      'validateBST', 'compareTrees',
    ],
    unsupportedReasons: {
      insert: 'Single-node insertion breaks n = 2^(h+1) - 1! Use "Generate Random / Level" (snapped to 3, 7, 15, 31) or "Add Next Complete Level" to preserve perfection.',
      delete: 'Single-node deletion breaks n = 2^(h+1) - 1! Use "Trim Bottom Level" or clear the tree to preserve perfection.',
      successor: 'Value-ordered successor applies to BSTs.',
      predecessor: 'Value-ordered predecessor applies to BSTs.',
      peekRoot: 'Heap-specific operation.',
      extractRoot: 'Heap-specific operation.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'Optimal worst-case depth and maximum node packing for a given height.',
      'Every level is completely filled; ideal for static lookup structures.',
    ],
    disadvantages: [
      'Only exists for node counts n = 1, 3, 7, 15, 31, ...',
      'Adding a single element forces doubling capacity for the next level.',
    ],
    applications: [
      'Static balanced lookup trees and tournament brackets.',
      'Theoretical worst/best-case bounds analysis in algorithms.',
    ],
    complexities: {
      search: 'O(n) (unordered) / O(log n) if also BST',
      insert: 'N/A for single node (level-wise only)',
      delete: 'N/A for single node (level-wise only)',
      space: 'O(n)',
      note: 'All operations on height h run in O(2^h) time for traversals.',
    },
    presets: [
      { id: 'h2', label: 'Perfect h=2 (7 nodes)', values: [50, 25, 75, 12, 37, 62, 87] },
      { id: 'h3', label: 'Perfect h=3 (15 nodes)', values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
    ],
  },

  balanced: {
    id: 'balanced',
    name: 'Balanced Binary Tree',
    shortName: 'Balanced BT',
    category: 'structural',
    badge: '|h(L) - h(R)| ≤ 1',
    definition:
      'A binary tree in which the heights of the left and right subtrees of every node differ by at most 1 (height-balanced without requiring BST key ordering).',
    properties: [
      'For every node v, |height(v.left) - height(v.right)| <= 1.',
      'Height is bounded by O(log n) — specifically h < 1.44 * log2(n + 2).',
      'Does not enforce BST key ordering (unlike AVL, which is a Balanced BST).',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Duplicates Allowed',
      detail: 'Height-balanced structural tree without BST key ordering; insertions target the shallowest available leaf slot to keep |BF| <= 1.',
    },
    supportedOps: STRUCTURAL_COMMON_OPS,
    unsupportedReasons: {
      successor: 'Value-ordered successor applies to BSTs.',
      predecessor: 'Value-ordered predecessor applies to BSTs.',
      peekRoot: 'Heap-specific operation.',
      extractRoot: 'Heap-specific operation.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'Guarantees O(log n) depth from root to any leaf.',
      'Prevents degenerate O(n) path lengths.',
    ],
    disadvantages: [
      'Without BST ordering, searching by key still takes O(n).',
      'Maintaining strict balance on arbitrary deletions requires subtree restructuring.',
    ],
    applications: [
      'Spatial partitioning & parallel divide-and-conquer task trees.',
      'Structural foundation of AVL and Red-Black trees.',
    ],
    complexities: {
      search: 'O(n) (unordered keys)',
      insert: 'O(n) shallowest slot',
      delete: 'O(n) with rebalance check',
      space: 'O(n)',
      note: 'Combine with BST ordering to get an AVL Tree with O(log n) search.',
    },
    presets: [
      { id: 'sample', label: 'Balanced (9 nodes)', values: [40, 20, 60, 10, 30, 50, 70, 5, 55] },
      { id: 'fib', label: 'Fibonacci-like Minimal', levelOrder: [10, 5, 15, 2, 7, 12, null, 1] },
    ],
  },

  degenerate: {
    id: 'degenerate',
    name: 'Degenerate Binary Tree',
    shortName: 'Degenerate BT',
    category: 'structural',
    badge: '1 Child / Internal Node',
    definition:
      'A pathological binary tree in which every internal node has exactly one child (either left or right), causing the tree to behave structurally like a singly linked list.',
    properties: [
      'Every internal node has degree 1; there is only 1 leaf node.',
      'Tree height equals n - 1 (maximum possible height for n nodes).',
      'Can zigzag left and right at different levels while remaining degenerate.',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Duplicates Allowed',
      detail: 'New nodes attach to the single leaf (alternating or user-chosen left/right side) to preserve the 1-child chain invariant.',
    },
    supportedOps: STRUCTURAL_COMMON_OPS,
    unsupportedReasons: {
      mirror: 'Supported — mirroring flips every left/right link, keeping it degenerate.',
      successor: 'Value-ordered successor applies to BSTs.',
      predecessor: 'Value-ordered predecessor applies to BSTs.',
      peekRoot: 'Heap-specific operation.',
      extractRoot: 'Heap-specific operation.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'Important educational counterexample illustrating worst-case tree performance.',
    ],
    disadvantages: [
      'Worst-case O(n) height, search, and recursion stack depth.',
      'Wastes one null pointer per node compared to a singly linked list.',
    ],
    applications: [
      'Analyzing worst-case complexity of unbalanced BSTs.',
      'Understanding why AVL and Red-Black self-balancing trees exist.',
    ],
    complexities: {
      search: 'O(n)',
      insert: 'O(n)',
      delete: 'O(n)',
      space: 'O(n)',
      note: 'Performance degrades completely to a linked list.',
    },
    presets: [
      { id: 'zigzag', label: 'Zigzag Chain (6)', chain: [{ v: 10, dir: 'R' }, { v: 20, dir: 'L' }, { v: 30, dir: 'R' }, { v: 40, dir: 'L' }, { v: 50, dir: 'R' }, { v: 60 }] },
    ],
  },

  'left-skewed': {
    id: 'left-skewed',
    name: 'Left-Skewed Binary Tree',
    shortName: 'Left-Skewed',
    category: 'structural',
    badge: 'Only Left Children',
    definition:
      'A specialized degenerate binary tree in which every node has at most one child, and every child is strictly a left child (all right pointers are NULL).',
    properties: [
      'Every node satisfies node.right == NULL.',
      'Height h = n - 1 for n >= 1.',
      'Preorder and Reverse Postorder mirror the chain; Inorder visits bottom-to-top.',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Duplicates Allowed',
      detail: 'Appends new values as the left child of the deepest node to preserve the strictly left-skewed shape.',
    },
    supportedOps: STRUCTURAL_COMMON_OPS.filter((o) => o !== 'mirror'),
    unsupportedReasons: {
      mirror: 'Mirroring a Left-Skewed tree turns all left links into right links, producing a Right-Skewed tree and violating the Left-Skewed invariant!',
      successor: 'Value-ordered successor applies to BSTs.',
      predecessor: 'Value-ordered predecessor applies to BSTs.',
      peekRoot: 'Heap-specific operation.',
      extractRoot: 'Heap-specific operation.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'Clearly demonstrates descending-order insertion failure in naive BSTs.',
    ],
    disadvantages: [
      'O(n) traversal/search height and O(n) recursion stack space.',
    ],
    applications: [
      'Demonstrating worst-case descending-key BST insertion.',
    ],
    complexities: {
      search: 'O(n)',
      insert: 'O(n)',
      delete: 'O(n)',
      space: 'O(n)',
      note: 'Occurs naturally when inserting descending sorted keys [50, 40, 30, 20, 10] into an un-balanced BST.',
    },
    presets: [
      { id: 'sample', label: 'Left Chain (5)', values: [50, 40, 30, 20, 10] },
    ],
  },

  'right-skewed': {
    id: 'right-skewed',
    name: 'Right-Skewed Binary Tree',
    shortName: 'Right-Skewed',
    category: 'structural',
    badge: 'Only Right Children',
    definition:
      'A specialized degenerate binary tree in which every node has at most one child, and every child is strictly a right child (all left pointers are NULL).',
    properties: [
      'Every node satisfies node.left == NULL.',
      'Height h = n - 1 for n >= 1.',
      'Inorder and Preorder traversals produce the exact same top-to-bottom sequence.',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Duplicates Allowed',
      detail: 'Appends new values as the right child of the deepest node to preserve the strictly right-skewed shape.',
    },
    supportedOps: STRUCTURAL_COMMON_OPS.filter((o) => o !== 'mirror'),
    unsupportedReasons: {
      mirror: 'Mirroring a Right-Skewed tree turns all right links into left links, producing a Left-Skewed tree and violating the Right-Skewed invariant!',
      successor: 'Value-ordered successor applies to BSTs.',
      predecessor: 'Value-ordered predecessor applies to BSTs.',
      peekRoot: 'Heap-specific operation.',
      extractRoot: 'Heap-specific operation.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'Clearly demonstrates ascending-order insertion failure in naive BSTs.',
    ],
    disadvantages: [
      'O(n) traversal/search height and O(n) recursion stack space.',
    ],
    applications: [
      'Demonstrating worst-case ascending-key BST insertion.',
      'Right-vine phase in Day–Stout–Warren (DSW) tree balancing.',
    ],
    complexities: {
      search: 'O(n)',
      insert: 'O(n)',
      delete: 'O(n)',
      space: 'O(n)',
      note: 'Occurs naturally when inserting ascending sorted keys [10, 20, 30, 40, 50] into an unbalanced BST.',
    },
    presets: [
      { id: 'sample', label: 'Right Chain (5)', values: [10, 20, 30, 40, 50] },
    ],
  },

  bst: {
    id: 'bst',
    name: 'Binary Search Tree (BST)',
    shortName: 'BST',
    category: 'ordered',
    badge: 'left < root < right',
    definition:
      'An ordered binary tree where for every node, all keys in its left subtree are strictly less than the node’s key, and all keys in its right subtree are strictly greater.',
    properties: [
      'Inorder traversal always yields keys in ascending sorted order.',
      'Minimum key is the leftmost node; maximum key is the rightmost node.',
      'Deletion has 3 distinct cases: Leaf, One Child, Two Children (inorder successor/predecessor replacement).',
      'Height ranges from floor(log2(n)) (balanced) to n - 1 (skewed).',
    ],
    duplicatePolicy: {
      mode: 'reject',
      short: 'Unique Keys Only (Duplicates Rejected)',
      detail: 'Strict BST invariant: left < root < right. Duplicate keys are rejected with a clear diagnostic message so inorder uniqueness holds.',
    },
    supportedOps: ORDERED_COMMON_OPS,
    unsupportedReasons: {
      mirror: 'Mirroring a BST reverses left < root < right into left > root > right, breaking the BST invariant! Disabled on ordered search trees.',
      isSymmetric: 'A non-trivial BST with distinct keys cannot be structurally & value-symmetric.',
      peekRoot: 'Heap-specific O(1) extremum peek; BST minimum/maximum live at the leftmost/rightmost leaves.',
      extractRoot: 'Heap-specific priority extraction.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'O(h) search, insertion, deletion, min/max, successor/predecessor.',
      'Supports fast range queries and sorted iteration via Inorder traversal.',
    ],
    disadvantages: [
      'No automatic balancing: sorted input produces O(n) skewed height.',
    ],
    applications: [
      'In-memory symbol tables and ordered dictionaries (when balanced).',
      'Teaching binary search generalized to dynamic linked structures.',
    ],
    complexities: {
      search: 'Avg O(log n) | Worst O(n)',
      insert: 'Avg O(log n) | Worst O(n)',
      delete: 'Avg O(log n) | Worst O(n)',
      space: 'O(n)',
      note: 'Worst case O(n) occurs on sorted insertions unless upgraded to AVL or Red-Black.',
    },
    presets: [
      { id: 'sample', label: 'Balanced BST (7)', values: [50, 30, 70, 20, 40, 60, 80] },
      { id: 'del-cases', label: 'Deletion Cases Demo', values: [50, 30, 70, 20, 40, 60, 80, 35, 45] },
      { id: 'sorted-skew', label: 'Sorted Skew Demo', values: [10, 20, 30, 40, 50, 60] },
    ],
  },

  avl: {
    id: 'avl',
    name: 'AVL Tree',
    shortName: 'AVL Tree',
    category: 'ordered',
    badge: 'Self-Balancing |BF| ≤ 1',
    definition:
      'A strictly height-balanced Binary Search Tree (invented by Adelson-Velsky & Landis) where the balance factor BF = height(left) - height(right) of every node stays in {-1, 0, +1}.',
    properties: [
      'Maintains BST ordering: left < root < right.',
      'Balance Factor BF = height(left) - height(right) ∈ {-1, 0, +1} (empty child height = -1, leaf height = 0).',
      'Rebalances via 4 rotations: LL (Right), RR (Left), LR (Left-Right), RL (Right-Left).',
      'Height is strictly guaranteed <= 1.44 * log2(n + 2) - 0.328.',
    ],
    duplicatePolicy: {
      mode: 'reject',
      short: 'Unique Keys Only (Duplicates Rejected)',
      detail: 'Strict BST key ordering (left < root < right). Duplicate keys are rejected to preserve unique search paths.',
    },
    supportedOps: ORDERED_COMMON_OPS,
    unsupportedReasons: {
      mirror: 'Mirroring violates BST ordering (left < root < right).',
      isSymmetric: 'Distinct BST keys cannot form a value-symmetric tree.',
      peekRoot: 'Heap-specific operation.',
      extractRoot: 'Heap-specific operation.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'Guaranteed O(log n) worst-case search, insertion, and deletion.',
      'Tighter height bound than Red-Black Trees, making lookups slightly faster.',
    ],
    disadvantages: [
      'Extra height field per node and potentially multiple rotations during deletion.',
    ],
    applications: [
      'Read-heavy in-memory indexes and dictionaries where lookup speed is critical.',
      'Database memory-resident index structures.',
    ],
    complexities: {
      search: 'O(log n) worst-case',
      insert: 'O(log n) worst-case (≤ 2 rotations)',
      delete: 'O(log n) worst-case (O(log n) rotations)',
      space: 'O(n)',
      note: 'Strictly height-balanced even on sorted input sequences.',
    },
    presets: [
      { id: 'sample', label: 'Balanced AVL (7)', values: [40, 20, 60, 10, 30, 50, 70] },
      { id: 'll-demo', label: 'LL Rotation Setup (Insert 10)', values: [30, 20] },
      { id: 'rr-demo', label: 'RR Rotation Setup (Insert 30)', values: [10, 20] },
      { id: 'lr-demo', label: 'LR Rotation Setup (Insert 20)', values: [30, 10] },
      { id: 'rl-demo', label: 'RL Rotation Setup (Insert 20)', values: [10, 30] },
    ],
  },

  rbt: {
    id: 'rbt',
    name: 'Red-Black Tree',
    shortName: 'Red-Black',
    category: 'ordered',
    badge: 'Color-Balanced BST',
    definition:
      'A self-balancing Binary Search Tree in which every node carries a color (RED or BLACK) satisfying 5 invariants that keep the longest root-to-leaf path at most twice the shortest.',
    properties: [
      '1. Every node is either RED or BLACK.',
      '2. The root is always BLACK.',
      '3. Every NIL leaf sentinel is BLACK.',
      '4. No two adjacent RED nodes (a RED node cannot have a RED parent or RED child).',
      '5. Every simple path from a node to its descendant NIL leaves has the same black-height.',
    ],
    duplicatePolicy: {
      mode: 'reject',
      short: 'Unique Keys Only (Duplicates Rejected)',
      detail: 'Strict BST key ordering (left < root < right). Duplicates are rejected cleanly.',
    },
    supportedOps: ORDERED_COMMON_OPS,
    unsupportedReasons: {
      mirror: 'Mirroring breaks BST ordering.',
      isSymmetric: 'Distinct BST keys cannot be value-symmetric.',
      peekRoot: 'Heap-specific operation.',
      extractRoot: 'Heap-specific operation.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'Guaranteed O(log n) worst-case search, insertion, and deletion.',
      'At most 2 rotations on insert and 3 rotations on delete — faster write throughput than AVL.',
    ],
    disadvantages: [
      'Height can be up to 2 * log2(n + 1), slightly looser than AVL.',
      'Complex double-black deletion fixup cases.',
    ],
    applications: [
      'C++ std::map / std::set and Java TreeMap / TreeSet.',
      'Linux kernel Completely Fair Scheduler (CFS) virtual runtime tree.',
      'Virtual memory area tracking in OS kernels.',
    ],
    complexities: {
      search: 'O(log n) worst-case',
      insert: 'O(log n) (≤ 2 rotations)',
      delete: 'O(log n) (≤ 3 rotations)',
      space: 'O(n)',
      note: '1-bit color flag per node; NIL sentinel leaves optional in view.',
    },
    presets: [
      { id: 'sample', label: 'Balanced RBT (7)', values: [40, 20, 60, 10, 30, 50, 70] },
      { id: 'clrs', label: 'CLRS Fixup Demo', values: [11, 2, 14, 1, 7, 15, 5, 8] },
    ],
  },

  threaded: {
    id: 'threaded',
    name: 'Threaded Binary Tree',
    shortName: 'Threaded BT',
    category: 'threaded',
    badge: 'Stackless Traversal',
    definition:
      'A binary tree that replaces NULL child pointers with threads pointing to the inorder predecessor (left thread) and/or inorder successor (right thread), enabling stackless traversal.',
    properties: [
      'Supports Left-Threaded, Right-Threaded, and Double-Threaded modes.',
      'lthread / rthread boolean flags distinguish actual child links from thread links.',
      'Inorder traversal runs in O(n) time and O(1) auxiliary space (no recursion or stack!).',
      'Keys follow BST order here so inorder threads reflect sorted predecessor/successor.',
    ],
    duplicatePolicy: {
      mode: 'reject',
      short: 'Unique Keys Only (Duplicates Rejected)',
      detail: 'Uses BST insertion so inorder threads cleanly connect sorted predecessors and successors.',
    },
    supportedOps: [
      'insert', 'delete', 'search', 'findMin', 'findMax',
      'successor', 'predecessor', 'height', 'nodeDepth',
      'countTotal', 'countLeaves', 'countInternal', 'countEdges',
      'findParent', 'findSibling', 'findAncestors', 'findDescendants', 'lca',
      'validateBST', 'compareTrees',
    ],
    unsupportedReasons: {
      mirror: 'Mirroring flips child directions and invalidates BST order & existing threads.',
      diameter: 'Use standard structural trees for pure edge-diameter analysis.',
      isBalanced: 'Available via structural stats panel.',
      isSymmetric: 'Distinct BST keys cannot be value-symmetric.',
      isFull: 'Available via structural stats panel.',
      isComplete: 'Available via structural stats panel.',
      isPerfect: 'Available via structural stats panel.',
      peekRoot: 'Heap-specific operation.',
      extractRoot: 'Heap-specific operation.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'O(1) auxiliary space inorder traversal without recursion or explicit stack.',
      'Reclaims wasted NULL pointers (~50% of all pointers in a binary tree).',
    ],
    disadvantages: [
      'Insertion and deletion must carefully re-wire predecessor/successor threads.',
      'Two extra boolean flags (lthread, rthread) per node.',
    ],
    applications: [
      'Memory-constrained embedded systems needing stackless tree iteration.',
      'Fast forward/backward inorder cursor traversal without parent pointers.',
    ],
    complexities: {
      search: 'O(h)',
      insert: 'O(h)',
      delete: 'O(h)',
      space: 'O(n) tree | O(1) inorder aux space',
      note: 'Dashed arrows visualize thread pointers vs solid normal child pointers.',
    },
    presets: [
      { id: 'sample', label: 'Threaded BST (7)', values: [50, 30, 70, 20, 40, 60, 80] },
    ],
  },

  expression: {
    id: 'expression',
    name: 'Expression Tree',
    shortName: 'Expression',
    category: 'expression',
    badge: 'Operators & Operands',
    definition:
      'A binary tree representing a mathematical expression where internal nodes hold binary operators (+, -, *, /, ^) and leaf nodes hold operands (numbers or variables).',
    properties: [
      'Internal nodes are operators; leaves are numeric constants or variables.',
      'Preorder traversal produces Prefix (Polish) notation.',
      'Postorder traversal produces Postfix (Reverse Polish) notation.',
      'Inorder traversal with parentheses reconstructs Infix notation.',
      'Evaluates bottom-up from leaf operands toward the root.',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Repeated Operators/Operands Allowed',
      detail: 'Expressions naturally repeat operators and numbers (e.g. (3 + 3) * (3 + 3)). Construct trees by entering Infix, Prefix, or Postfix expressions.',
    },
    supportedOps: [
      'evaluate', 'height', 'nodeDepth', 'countTotal', 'countLeaves', 'countInternal', 'countEdges',
      'diameter', 'findParent', 'findSibling', 'findAncestors', 'findDescendants', 'lca',
      'isFull', 'compareTrees',
    ],
    unsupportedReasons: {
      insert: 'Use the Expression Builder (Infix / Prefix / Postfix) to construct or modify an Expression Tree.',
      delete: 'Arbitrary node deletion breaks operator arity; rebuild from a valid expression instead.',
      search: 'Use traversals or evaluation to inspect expression tokens.',
      findMin: 'Operators and variables are non-numeric symbols; use Evaluate Expression for arithmetic results.',
      findMax: 'Operators and variables are non-numeric symbols; use Evaluate Expression for arithmetic results.',
      successor: 'BST-specific key order does not apply to expression trees.',
      predecessor: 'BST-specific key order does not apply to expression trees.',
      validateBST: 'Expression trees follow operator precedence, not BST key ordering.',
      mirror: 'Mirroring reverses non-commutative operators (e.g., a - b becomes b - a), altering semantics.',
      isBalanced: 'Shape depends on expression parentheses and precedence.',
      isSymmetric: 'Shape depends on expression tokens.',
      isComplete: 'Shape depends on expression tokens.',
      isPerfect: 'Shape depends on expression tokens.',
      peekRoot: 'Heap-specific operation.',
      extractRoot: 'Heap-specific operation.',
      buildHeap: 'Heap-specific operation.',
      heapSort: 'Heap-specific operation.',
    },
    advantages: [
      'Eliminates ambiguity of operator precedence and associativity in tree form.',
      'Enables trivial conversion across Infix, Prefix, and Postfix via DFS.',
    ],
    disadvantages: [
      'Sensitive to malformed syntax or division by zero during evaluation.',
    ],
    applications: [
      'Compiler Abstract Syntax Trees (ASTs) and arithmetic code generation.',
      'Symbolic algebra systems and spreadsheet formula evaluators.',
    ],
    complexities: {
      search: 'O(n)',
      insert: 'O(n) build from expression',
      delete: 'N/A (rebuild expression)',
      space: 'O(n)',
      note: 'Infix -> Postfix -> Tree construction and Postorder evaluation both run in O(n).',
    },
    presets: [
      { id: 'arith', label: '(3 + 5) * (10 - 2)', expr: '(3 + 5) * (10 - 2)', notation: 'infix' },
      { id: 'power', label: 'a + b * c ^ 2', expr: 'a + b * c ^ 2', notation: 'infix' },
      { id: 'postfix', label: 'Postfix: 12 4 + 3 * 6 /', expr: '12 4 + 3 * 6 /', notation: 'postfix' },
      { id: 'prefix', label: 'Prefix: * + 7 3 - 9 4', expr: '* + 7 3 - 9 4', notation: 'prefix' },
    ],
  },

  'min-heap': {
    id: 'min-heap',
    name: 'Binary Heap – Min Heap',
    shortName: 'Min Heap',
    category: 'heap',
    badge: 'Parent ≤ Children',
    definition:
      'A Complete Binary Tree satisfying the Min-Heap property: the key of every parent node is less than or equal to the keys of its children, keeping the minimum key at index 0.',
    properties: [
      'Always a Complete Binary Tree stored in a 0-based array.',
      'Root (index 0) is always the global minimum.',
      'For index i: Parent = floor((i - 1) / 2), Left = 2i + 1, Right = 2i + 2.',
      'Insert appends at end and Sifts Up; Extract Min swaps root with last and Sifts Down.',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Duplicates Allowed',
      detail: 'Heaps allow duplicate priorities (parent <= child). Ties are valid at any parent-child boundary.',
    },
    supportedOps: [
      'insert', 'peekRoot', 'extractRoot', 'buildHeap', 'heapSort',
      'search', 'findMin', 'findMax', 'height', 'nodeDepth',
      'countTotal', 'countLeaves', 'countInternal', 'countEdges',
      'findParent', 'findSibling', 'findAncestors', 'findDescendants',
      'isBalanced', 'isComplete', 'compareTrees',
    ],
    unsupportedReasons: {
      delete: 'Use "Remove / Extract Root" to pop the minimum element with sift-down heapify.',
      successor: 'Binary Heaps are partially ordered (heap-ordered), not sorted BSTs.',
      predecessor: 'Binary Heaps are not sorted BSTs.',
      validateBST: 'A Min Heap satisfies parent <= children, NOT left < root < right!',
      mirror: 'Mirroring a non-perfect heap breaks the Complete Binary Tree left-packing rule.',
      lca: 'Use standard structural or BST views for arbitrary LCA queries.',
      isSymmetric: 'Heap values are not symmetric.',
      isFull: 'Available in structural stats.',
      isPerfect: 'Available in structural stats.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'O(1) peek minimum, O(log n) insert and extract-min.',
      'O(n) bottom-up Build Heap using Floyd’s algorithm.',
      'Zero pointer overhead when stored in a contiguous array.',
    ],
    disadvantages: [
      'O(n) search for arbitrary keys; finding max takes O(n) across leaves.',
    ],
    applications: [
      'Priority Queues and CPU/task schedulers.',
      'Dijkstra’s shortest path & Prim’s MST algorithms.',
      'Heap Sort and K-th largest/smallest streaming queries.',
    ],
    complexities: {
      search: 'O(n) | Peek Min: O(1)',
      insert: 'O(log n)',
      delete: 'O(log n) Extract Min',
      space: 'O(n) array',
      note: 'Bottom-up Build Heap runs in tight O(n) time!',
    },
    presets: [
      { id: 'sample', label: 'Min Heap (9)', values: [10, 15, 20, 30, 25, 40, 50, 35, 45] },
      { id: 'unsorted', label: 'Unsorted Build Demo', values: [42, 18, 7, 29, 3, 55, 12, 24] },
    ],
  },

  'max-heap': {
    id: 'max-heap',
    name: 'Binary Heap – Max Heap',
    shortName: 'Max Heap',
    category: 'heap',
    badge: 'Parent ≥ Children',
    definition:
      'A Complete Binary Tree satisfying the Max-Heap property: the key of every parent node is greater than or equal to the keys of its children, keeping the maximum key at index 0.',
    properties: [
      'Always a Complete Binary Tree stored in a 0-based array.',
      'Root (index 0) is always the global maximum.',
      'For index i: Parent = floor((i - 1) / 2), Left = 2i + 1, Right = 2i + 2.',
      'Max-Heap Sort yields an ascending sorted array in-place in O(n log n).',
    ],
    duplicatePolicy: {
      mode: 'allowed',
      short: 'Duplicates Allowed',
      detail: 'Heaps allow duplicate priorities (parent >= child).',
    },
    supportedOps: [
      'insert', 'peekRoot', 'extractRoot', 'buildHeap', 'heapSort',
      'search', 'findMin', 'findMax', 'height', 'nodeDepth',
      'countTotal', 'countLeaves', 'countInternal', 'countEdges',
      'findParent', 'findSibling', 'findAncestors', 'findDescendants',
      'isBalanced', 'isComplete', 'compareTrees',
    ],
    unsupportedReasons: {
      delete: 'Use "Remove / Extract Root" to pop the maximum element with sift-down heapify.',
      successor: 'Binary Heaps are heap-ordered, not BST-ordered.',
      predecessor: 'Binary Heaps are not BST-ordered.',
      validateBST: 'A Max Heap satisfies parent >= children, NOT left < root < right!',
      mirror: 'Mirroring breaks left-packed completeness.',
      lca: 'Use structural or BST views for arbitrary LCA queries.',
      isSymmetric: 'Heap values are not symmetric.',
      isFull: 'Available in structural stats.',
      isPerfect: 'Available in structural stats.',
      evaluate: 'Expression Tree operation.',
    },
    advantages: [
      'O(1) peek maximum, O(log n) insert and extract-max.',
      'In-place O(n log n) ascending Heap Sort.',
    ],
    disadvantages: [
      'O(n) arbitrary search; finding min requires scanning the ~n/2 leaves.',
    ],
    applications: [
      'Max-Priority Queues and bandwidth/job scheduling.',
      'In-place ascending Heap Sort.',
      'Top-K smallest elements tracking.',
    ],
    complexities: {
      search: 'O(n) | Peek Max: O(1)',
      insert: 'O(log n)',
      delete: 'O(log n) Extract Max',
      space: 'O(n) array',
      note: 'Ascending Heap Sort repeatedly swaps index 0 with the heap end and sifts down.',
    },
    presets: [
      { id: 'sample', label: 'Max Heap (9)', values: [90, 75, 80, 50, 60, 40, 30, 20, 10] },
      { id: 'unsorted', label: 'Unsorted Build Demo', values: [14, 65, 22, 88, 39, 5, 71, 47] },
    ],
  },
};
