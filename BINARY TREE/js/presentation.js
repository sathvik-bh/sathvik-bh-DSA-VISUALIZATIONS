/**
 * Special Classroom Presentation Mode (12-Step Guided Demo Sequence):
 * Designed for engineering college demonstrations on classroom projectors.
 * Supports manual slide progression and automatic step playback.
 */

export const PRESENTATION_SLIDES = [
  {
    id: 1,
    title: '1. Introduction to Binary Trees',
    treeType: 'general',
    action: 'loadValues',
    values: [40, 20, 60, 10, 30, 50, 70],
    speakerNotes:
      'A Binary Tree is a hierarchical data structure where every node has at most two children (left and right). Notice there is no value-ordering rule here—nodes can hold arbitrary values at any branch. Root = 40 (depth 0), height = 2, edges = n - 1 = 6.',
  },
  {
    id: 2,
    title: '2. Creating a Binary Search Tree (BST)',
    treeType: 'bst',
    action: 'loadValues',
    values: [50, 30, 70, 20, 40, 60, 80],
    speakerNotes:
      'A Binary Search Tree adds a strict ordering invariant: every key in the left subtree is strictly less than the root, and every key in the right subtree is strictly greater. This cuts the search space at every comparison!',
  },
  {
    id: 3,
    title: '3. Animated Node Insertion (Insert 35)',
    treeType: 'bst',
    action: 'op',
    seedValues: [50, 30, 70, 20, 40, 60, 80],
    op: 'insert',
    value: 35,
    speakerNotes:
      'Inserting 35 into our BST: compare 35 < 50 (go left), 35 > 30 (go right), 35 < 40 (go left), reach NULL and allocate 35 as left child of 40 in just 3 comparisons.',
  },
  {
    id: 4,
    title: '4. Inorder Traversal (Left → Root → Right)',
    treeType: 'bst',
    action: 'traversal',
    seedValues: [50, 30, 70, 20, 40, 60, 80],
    traversal: 'inorder',
    speakerNotes:
      'Inorder Traversal visits Left subtree, then Root, then Right subtree. On a Binary Search Tree, Inorder ALWAYS produces the keys in sorted ascending order: 20, 30, 40, 50, 60, 70, 80.',
  },
  {
    id: 5,
    title: '5. Preorder Traversal (Root → Left → Right)',
    treeType: 'bst',
    action: 'traversal',
    seedValues: [50, 30, 70, 20, 40, 60, 80],
    traversal: 'preorder',
    speakerNotes:
      'Preorder visits the Root before its children. It is ideal for serializing or cloning a tree structure because the root always appears first.',
  },
  {
    id: 6,
    title: '6. Postorder Traversal (Left → Right → Root)',
    treeType: 'bst',
    action: 'traversal',
    seedValues: [50, 30, 70, 20, 40, 60, 80],
    traversal: 'postorder',
    speakerNotes:
      'Postorder visits children before the parent. Compilers use Postorder to evaluate Expression Trees bottom-up, and C programs use it to free() child memory safely before freeing parents.',
  },
  {
    id: 7,
    title: '7. Level Order Traversal (Breadth-First Queue)',
    treeType: 'bst',
    action: 'traversal',
    seedValues: [50, 30, 70, 20, 40, 60, 80],
    traversal: 'level',
    speakerNotes:
      'Level Order uses a FIFO Queue instead of recursion, visiting nodes level-by-level from top to bottom and left to right: [50, 30, 70, 20, 40, 60, 80].',
  },
  {
    id: 8,
    title: '8. Searching for a Node (Search 60)',
    treeType: 'bst',
    action: 'op',
    seedValues: [50, 30, 70, 20, 40, 60, 80],
    op: 'search',
    value: 60,
    speakerNotes:
      'Searching for 60 compares 60 > 50 (go right), 60 < 70 (go left), and 60 == 60 (FOUND!). Only 3 comparisons out of 7 nodes.',
  },
  {
    id: 9,
    title: '9. Deleting a Node with Two Children (Delete 30)',
    treeType: 'bst',
    action: 'op',
    seedValues: [50, 30, 70, 20, 40, 60, 80, 35, 45],
    op: 'delete',
    value: 30,
    speakerNotes:
      'Case 3 Deletion: Node 30 has two children (20 and 40). We find its Inorder Successor (minimum of right subtree = 35), copy 35 into 30, and free the old 35 leaf node!',
  },
  {
    id: 10,
    title: '10. Skewed BST vs AVL Tree (Sorted Input 10..60)',
    treeType: 'right-skewed',
    action: 'compareBSTvsAVL',
    values: [10, 20, 30, 40, 50, 60],
    speakerNotes:
      'Inserting sorted keys [10, 20, 30, 40, 50, 60] into an ordinary BST creates a right-skewed chain of height 5 (O(n) search!). An AVL Tree automatically rotates to keep height = 2 (O(log n)).',
  },
  {
    id: 11,
    title: '11. Demonstrating AVL Rotations (LR Case)',
    treeType: 'avl',
    action: 'op',
    seedValues: [30, 10],
    op: 'insert',
    value: 20,
    speakerNotes:
      'Inserting 20 under 10 makes node 30 unbalanced with Balance Factor = +2 (Left-Right case). AVL performs a Left Rotation at 10 followed by a Right Rotation at 30, making 20 the balanced root!',
  },
  {
    id: 12,
    title: '12. Algorithm Complexity & Real-World Applications',
    treeType: 'rbt',
    action: 'loadValues',
    values: [40, 20, 60, 10, 30, 50, 70],
    speakerNotes:
      'Balanced trees (AVL & Red-Black) guarantee O(log n) worst-case Search, Insert, and Delete. Red-Black Trees power C++ std::map, Java TreeMap, and the Linux CFS scheduler; Binary Heaps power Priority Queues & Dijkstra; Expression Trees power compiler ASTs!',
  },
];
