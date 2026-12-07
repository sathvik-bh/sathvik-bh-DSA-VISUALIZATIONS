/**
 * c-code.js
 * Synchronized C implementations (with exact line numbers), pseudocode,
 * complexity notes, syntax highlighting, and complete compilable C program generator.
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  var C_STRUCT_HEADER = [
    '#include <stdio.h>',
    '#include <stdlib.h>',
    '',
    'struct Node {',
    '    int data;',
    '    struct Node *left;',
    '    struct Node *right;',
    '};',
    '',
    'struct Node *createNode(int value) {',
    '    struct Node *node = (struct Node *)malloc(sizeof(struct Node));',
    '    if (!node) return NULL;',
    '    node->data = value;',
    '    node->left = NULL;',
    '    node->right = NULL;',
    '    return node;',
    '}',
    '',
    'void freeTree(struct Node *root) {',
    '    if (root == NULL) return;',
    '    freeTree(root->left);',
    '    freeTree(root->right);',
    '    free(root);',
    '}'
  ].join('\n');

  /**
   * Line numbers in `snippet` align directly with `cLine` emitted by traversal-engine.js.
   */
  var SNIPPETS = {
    inorder_rec: {
      title: 'Recursive Inorder Traversal',
      time: 'O(n)',
      space: 'O(h) auxiliary (call stack)',
      pseudocode: 'inorder(node):\n  if node == NULL: return\n  inorder(node.left)\n  visit(node)\n  inorder(node.right)',
      explanation: 'Explores the entire left subtree before visiting the current root, then explores the right subtree. Produces sorted ascending output on a valid Binary Search Tree.',
      snippet: [
        'void inorder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    inorder(root->left);',
        '    printf("%d ", root->data);',
        '    inorder(root->right);',
        '}'
      ].join('\n'),
      mainCall: '    printf("Inorder: ");\n    inorder(root);\n    printf("\\n");'
    },

    inorder_iter: {
      title: 'Iterative Inorder Traversal (Explicit Stack)',
      time: 'O(n)',
      space: 'O(h) auxiliary (explicit stack)',
      pseudocode: 'curr = root; stack = []\nwhile curr != NULL or stack not empty:\n  while curr != NULL: stack.push(curr); curr = curr.left\n  curr = stack.pop()\n  visit(curr)\n  curr = curr.right',
      explanation: 'Simulates the recursion stack explicitly. Pushes left descendants until reaching NULL, pops and visits, then advances to the right child.',
      snippet: [
        'void inorderIterative(struct Node *root) {',
        '    struct Node *stack[256];',
        '    int top = -1;',
        '    struct Node *curr = root;',
        '    while (curr != NULL || top >= 0) {',
        '        while (curr != NULL) {',
        '            stack[++top] = curr;',
        '            curr = curr->left;',
        '        }',
        '        curr = stack[top--];',
        '        printf("%d ", curr->data);',
        '        curr = curr->right;',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Iterative Inorder: ");\n    inorderIterative(root);\n    printf("\\n");'
    },

    preorder_rec: {
      title: 'Recursive Preorder Traversal',
      time: 'O(n)',
      space: 'O(h) auxiliary (call stack)',
      pseudocode: 'preorder(node):\n  if node == NULL: return\n  visit(node)\n  preorder(node.left)\n  preorder(node.right)',
      explanation: 'Visits the root before either subtree. Used for cloning trees, prefix expressions, and serialization.',
      snippet: [
        'void preorder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    printf("%d ", root->data);',
        '    preorder(root->left);',
        '    preorder(root->right);',
        '}'
      ].join('\n'),
      mainCall: '    printf("Preorder: ");\n    preorder(root);\n    printf("\\n");'
    },

    preorder_iter: {
      title: 'Iterative Preorder Traversal',
      time: 'O(n)',
      space: 'O(h) auxiliary (explicit stack)',
      pseudocode: 'if root == NULL: return\nstack.push(root)\nwhile stack not empty:\n  curr = stack.pop()\n  visit(curr)\n  if curr.right: stack.push(curr.right)\n  if curr.left: stack.push(curr.left)',
      explanation: 'Pushes the right child BEFORE the left child onto the LIFO stack so the left child sits on top and is visited first.',
      snippet: [
        'void preorderIterative(struct Node *root) {',
        '    if (root == NULL) return;',
        '    struct Node *stack[256];',
        '    int top = -1;',
        '    stack[++top] = root;',
        '    while (top >= 0) {',
        '        struct Node *curr = stack[top--];',
        '        printf("%d ", curr->data);',
        '        if (curr->right) stack[++top] = curr->right;',
        '        if (curr->left) stack[++top] = curr->left;',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Iterative Preorder: ");\n    preorderIterative(root);\n    printf("\\n");'
    },

    postorder_rec: {
      title: 'Recursive Postorder Traversal',
      time: 'O(n)',
      space: 'O(h) auxiliary (call stack)',
      pseudocode: 'postorder(node):\n  if node == NULL: return\n  postorder(node.left)\n  postorder(node.right)\n  visit(node)',
      explanation: 'Processes both children before visiting the parent. Ideal for safely freeing/deleting a tree, postfix expressions, and bottom-up evaluation.',
      snippet: [
        'void postorder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    postorder(root->left);',
        '    postorder(root->right);',
        '    printf("%d ", root->data);',
        '}'
      ].join('\n'),
      mainCall: '    printf("Postorder: ");\n    postorder(root);\n    printf("\\n");'
    },

    postorder_2stack: {
      title: 'Postorder Traversal (Two Stacks)',
      time: 'O(n)',
      space: 'O(n) auxiliary (two stacks)',
      pseudocode: 's1.push(root)\nwhile s1 not empty:\n  curr = s1.pop(); s2.push(curr)\n  if curr.left: s1.push(curr.left)\n  if curr.right: s1.push(curr.right)\nwhile s2 not empty: visit(s2.pop())',
      explanation: 'First stack generates Root -> Right -> Left into Stack 2; popping Stack 2 reverses it into Left -> Right -> Root.',
      snippet: [
        'void postorderTwoStacks(struct Node *root) {',
        '    if (root == NULL) return;',
        '    struct Node *s1[256], *s2[256];',
        '    int t1 = -1, t2 = -1;',
        '    s1[++t1] = root;',
        '    while (t1 >= 0) {',
        '        struct Node *curr = s1[t1--];',
        '        s2[++t2] = curr;',
        '        if (curr->left) s1[++t1] = curr->left;',
        '        if (curr->right) s1[++t1] = curr->right;',
        '    }',
        '    while (t2 >= 0) {',
        '        printf("%d ", s2[t2--]->data);',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Postorder (2-Stack): ");\n    postorderTwoStacks(root);\n    printf("\\n");'
    },

    postorder_1stack: {
      title: 'Postorder Traversal (Single Stack)',
      time: 'O(n)',
      space: 'O(h) auxiliary (single stack)',
      pseudocode: 'curr = root; last = NULL\nwhile curr != NULL or stack not empty:\n  if curr != NULL: stack.push(curr); curr = curr.left\n  else:\n    peek = stack.top()\n    if peek.right != NULL and last != peek.right: curr = peek.right\n    else: visit(peek); last = stack.pop()',
      explanation: 'Tracks `lastVisited` to distinguish whether we are returning from the left child or the right child, saving an entire stack compared to the 2-stack approach.',
      snippet: [
        'void postorderOneStack(struct Node *root) {',
        '    struct Node *stack[256];',
        '    int top = -1;',
        '    struct Node *curr = root, *lastVisited = NULL;',
        '    while (curr != NULL || top >= 0) {',
        '        if (curr != NULL) {',
        '            stack[++top] = curr;',
        '            curr = curr->left;',
        '        } else {',
        '            struct Node *peek = stack[top];',
        '            if (peek->right != NULL && lastVisited != peek->right) {',
        '                curr = peek->right;',
        '            } else {',
        '                printf("%d ", peek->data);',
        '                lastVisited = stack[top--];',
        '            }',
        '        }',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Postorder (1-Stack): ");\n    postorderOneStack(root);\n    printf("\\n");'
    },

    reverse_inorder: {
      title: 'Reverse Inorder Traversal (Right -> Root -> Left)',
      time: 'O(n)',
      space: 'O(h) auxiliary',
      pseudocode: 'reverseInorder(node):\n  if node == NULL: return\n  reverseInorder(node.right)\n  visit(node)\n  reverseInorder(node.left)',
      explanation: 'Explores the right subtree first, then the root, then the left subtree. Produces sorted descending order on a Binary Search Tree.',
      snippet: [
        'void reverseInorder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    reverseInorder(root->right);',
        '    printf("%d ", root->data);',
        '    reverseInorder(root->left);',
        '}'
      ].join('\n'),
      mainCall: '    printf("Reverse Inorder: ");\n    reverseInorder(root);\n    printf("\\n");'
    },

    level_order: {
      title: 'Level Order Traversal (BFS with Queue)',
      time: 'O(n)',
      space: 'O(w) auxiliary (queue width)',
      pseudocode: 'queue.enqueue(root)\nwhile queue not empty:\n  curr = queue.dequeue()\n  visit(curr)\n  if curr.left: queue.enqueue(curr.left)\n  if curr.right: queue.enqueue(curr.right)',
      explanation: 'Uses a FIFO queue to explore nodes level by level from top to bottom and left to right — the classic Breadth-First Search on trees.',
      snippet: [
        'void levelOrder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    struct Node *queue[256];',
        '    int front = 0, rear = 0;',
        '    queue[rear++] = root;',
        '    while (front < rear) {',
        '        struct Node *curr = queue[front++];',
        '        printf("%d ", curr->data);',
        '        if (curr->left) queue[rear++] = curr->left;',
        '        if (curr->right) queue[rear++] = curr->right;',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Level Order: ");\n    levelOrder(root);\n    printf("\\n");'
    },

    reverse_level_order: {
      title: 'Reverse Level Order Traversal',
      time: 'O(n)',
      space: 'O(n) auxiliary (queue + stack)',
      pseudocode: 'queue.enqueue(root)\nwhile queue not empty:\n  curr = queue.dequeue(); stack.push(curr)\n  if curr.right: queue.enqueue(curr.right)\n  if curr.left: queue.enqueue(curr.left)\nwhile stack not empty: visit(stack.pop())',
      explanation: 'Enqueues right child before left child into the queue, then pushes dequeued nodes onto a stack. Popping the stack prints levels bottom-to-top, left-to-right.',
      snippet: [
        'void reverseLevelOrder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    struct Node *queue[256], *stack[256];',
        '    int front = 0, rear = 0, top = -1;',
        '    queue[rear++] = root;',
        '    while (front < rear) {',
        '        struct Node *curr = queue[front++];',
        '        stack[++top] = curr;',
        '        if (curr->right) queue[rear++] = curr->right;',
        '        if (curr->left) queue[rear++] = curr->left;',
        '    }',
        '    while (top >= 0) {',
        '        printf("%d ", stack[top--]->data);',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Reverse Level Order: ");\n    reverseLevelOrder(root);\n    printf("\\n");'
    },

    zigzag: {
      title: 'Zigzag (Spiral) Level Order Traversal',
      time: 'O(n)',
      space: 'O(w) auxiliary',
      pseudocode: 'leftToRight = true\nwhile queue not empty:\n  collect levelSize nodes\n  if !leftToRight: reverse level array\n  visit all in level\n  leftToRight = !leftToRight',
      explanation: 'Processes the tree level by level via BFS while alternating output direction (Left->Right on even levels, Right->Left on odd levels).',
      snippet: [
        'void zigzagOrder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    struct Node *queue[256];',
        '    int front = 0, rear = 0, leftToRight = 1;',
        '    queue[rear++] = root;',
        '    while (front < rear) {',
        '        int levelSize = rear - front;',
        '        int row[256];',
        '        for (int i = 0; i < levelSize; i++) {',
        '            struct Node *curr = queue[front++];',
        '            int idx = leftToRight ? i : (levelSize - 1 - i);',
        '            row[idx] = curr->data;',
        '            if (curr->left) queue[rear++] = curr->left;',
        '            if (curr->right) queue[rear++] = curr->right;',
        '        }',
        '        for (int i = 0; i < levelSize; i++) printf("%d ", row[i]);',
        '        leftToRight = !leftToRight;',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Zigzag Order: ");\n    zigzagOrder(root);\n    printf("\\n");'
    },

    morris_inorder: {
      title: 'Morris Inorder Traversal (O(1) Space)',
      time: 'O(n)',
      space: 'O(1) auxiliary (threaded pointers)',
      pseudocode: 'curr = root\nwhile curr != NULL:\n  if curr.left == NULL: visit(curr); curr = curr.right\n  else:\n    pred = rightmost of curr.left\n    if pred.right == NULL: pred.right = curr; curr = curr.left\n    else: pred.right = NULL; visit(curr); curr = curr.right',
      explanation: 'Uses temporary threaded right pointers from each node\'s inorder predecessor back to itself to traverse in O(1) auxiliary space without recursion or a stack, restoring all pointers before finishing.',
      snippet: [
        'void morrisInorder(struct Node *root) {',
        '    struct Node *curr = root;',
        '    while (curr != NULL) {',
        '        if (curr->left == NULL) {',
        '            printf("%d ", curr->data);',
        '            curr = curr->right;',
        '        } else {',
        '            struct Node *pred = curr->left;',
        '            while (pred->right != NULL && pred->right != curr)',
        '                pred = pred->right;',
        '            if (pred->right == NULL) {',
        '                pred->right = curr;',
        '                curr = curr->left;',
        '            } else {',
        '                pred->right = NULL;',
        '                printf("%d ", curr->data);',
        '                curr = curr->right;',
        '            }',
        '        }',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Morris Inorder: ");\n    morrisInorder(root);\n    printf("\\n");'
    },

    morris_preorder: {
      title: 'Morris Preorder Traversal (O(1) Space)',
      time: 'O(n)',
      space: 'O(1) auxiliary (threaded pointers)',
      pseudocode: 'curr = root\nwhile curr != NULL:\n  if curr.left == NULL: visit(curr); curr = curr.right\n  else:\n    pred = rightmost of curr.left\n    if pred.right == NULL: visit(curr); pred.right = curr; curr = curr.left\n    else: pred.right = NULL; curr = curr.right',
      explanation: 'Identical threading mechanics to Morris Inorder, except `curr` is visited immediately BEFORE creating the thread and descending left.',
      snippet: [
        'void morrisPreorder(struct Node *root) {',
        '    struct Node *curr = root;',
        '    while (curr != NULL) {',
        '        if (curr->left == NULL) {',
        '            printf("%d ", curr->data);',
        '            curr = curr->right;',
        '        } else {',
        '            struct Node *pred = curr->left;',
        '            while (pred->right != NULL && pred->right != curr)',
        '                pred = pred->right;',
        '            if (pred->right == NULL) {',
        '                printf("%d ", curr->data);',
        '                pred->right = curr;',
        '                curr = curr->left;',
        '            } else {',
        '                pred->right = NULL;',
        '                curr = curr->right;',
        '            }',
        '        }',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Morris Preorder: ");\n    morrisPreorder(root);\n    printf("\\n");'
    },

    boundary: {
      title: 'Anticlockwise Boundary Traversal',
      time: 'O(n)',
      space: 'O(h) auxiliary',
      pseudocode: 'visit(root)\nleftBoundary(root.left) // excl. leaves\nleaves(root) // L -> R\nrightBoundaryReverse(root.right) // excl. leaves',
      explanation: 'Collects outer perimeter anticlockwise: root, top-down left boundary (excluding leaves), all leaves left-to-right, and bottom-up right boundary (excluding leaves).',
      snippet: [
        'int isLeaf(struct Node *n) { return n && !n->left && !n->right; }',
        'void printLeaves(struct Node *r) {',
        '    if (!r) return;',
        '    if (isLeaf(r)) { printf("%d ", r->data); return; }',
        '    printLeaves(r->left); printLeaves(r->right);',
        '}',
        'void boundaryTraversal(struct Node *root) {',
        '    if (!root) return;',
        '    printf("%d ", root->data);',
        '    if (isLeaf(root)) return;',
        '    struct Node *curr = root->left;',
        '    while (curr) {',
        '        if (!isLeaf(curr)) printf("%d ", curr->data);',
        '        curr = curr->left ? curr->left : curr->right;',
        '    }',
        '    printLeaves(root);',
        '    struct Node *rightStack[256]; int top = -1;',
        '    curr = root->right;',
        '    while (curr) {',
        '        if (!isLeaf(curr)) rightStack[++top] = curr;',
        '        curr = curr->right ? curr->right : curr->left;',
        '    }',
        '    while (top >= 0) printf("%d ", rightStack[top--]->data);',
        '}'
      ].join('\n'),
      mainCall: '    printf("Boundary: ");\n    boundaryTraversal(root);\n    printf("\\n");'
    },

    vertical: {
      title: 'Vertical Order Traversal',
      time: 'O(n log n) or O(n) with offset array',
      space: 'O(n) auxiliary',
      pseudocode: 'BFS tracking (node, hd)\nappend node to column[hd]\nfor hd from minHD to maxHD:\n  visit all nodes in column[hd]',
      explanation: 'Assigns Horizontal Distance (HD): root = 0, left = HD - 1, right = HD + 1. Uses BFS so nodes sharing an HD appear top-to-bottom, left-to-right.',
      snippet: [
        'struct QItem { struct Node *node; int hd; };',
        'void verticalOrder(struct Node *root) {',
        '    if (!root) return;',
        '    struct QItem q[256]; int f = 0, r = 0;',
        '    int cols[512][64], colSize[512] = {0}, minH = 256, maxH = 256;',
        '    q[r++] = (struct QItem){root, 0};',
        '    while (f < r) {',
        '        struct QItem it = q[f++];',
        '        int idx = it.hd + 256;',
        '        if (idx < minH) minH = idx; if (idx > maxH) maxH = idx;',
        '        cols[idx][colSize[idx]++] = it.node->data;',
        '        if (it.node->left) q[r++] = (struct QItem){it.node->left, it.hd - 1};',
        '        if (it.node->right) q[r++] = (struct QItem){it.node->right, it.hd + 1};',
        '    }',
        '    for (int h = minH; h <= maxH; h++)',
        '        for (int i = 0; i < colSize[h]; i++) printf("%d ", cols[h][i]);',
        '}'
      ].join('\n'),
      mainCall: '    printf("Vertical Order: ");\n    verticalOrder(root);\n    printf("\\n");'
    },

    diagonal: {
      title: 'Diagonal Traversal',
      time: 'O(n)',
      space: 'O(n) auxiliary',
      pseudocode: 'queue.enqueue(root)\nwhile queue not empty:\n  curr = queue.dequeue()\n  while curr != NULL:\n    visit(curr)\n    if curr.left: queue.enqueue(curr.left)\n    curr = curr.right',
      explanation: 'Groups nodes along right-leaning slopes: moving right stays on the current diagonal; left children are queued for the next diagonal.',
      snippet: [
        'void diagonalTraversal(struct Node *root) {',
        '    if (!root) return;',
        '    struct Node *q[256]; int f = 0, r = 0;',
        '    q[r++] = root;',
        '    while (f < r) {',
        '        struct Node *curr = q[f++];',
        '        while (curr != NULL) {',
        '            printf("%d ", curr->data);',
        '            if (curr->left) q[r++] = curr->left;',
        '            curr = curr->right;',
        '        }',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Diagonal: ");\n    diagonalTraversal(root);\n    printf("\\n");'
    },

    left_view: {
      title: 'Left View of Binary Tree',
      time: 'O(n)',
      space: 'O(w) auxiliary',
      pseudocode: 'BFS level by level:\n  visit first node (i == 0) of each level',
      explanation: 'Outputs the leftmost node visible at each depth level using level-order BFS.',
      snippet: [
        'void leftView(struct Node *root) {',
        '    if (!root) return;',
        '    struct Node *q[256]; int f = 0, r = 0;',
        '    q[r++] = root;',
        '    while (f < r) {',
        '        int sz = r - f;',
        '        for (int i = 0; i < sz; i++) {',
        '            struct Node *curr = q[f++];',
        '            if (i == 0) printf("%d ", curr->data);',
        '            if (curr->left) q[r++] = curr->left;',
        '            if (curr->right) q[r++] = curr->right;',
        '        }',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Left View: ");\n    leftView(root);\n    printf("\\n");'
    },

    right_view: {
      title: 'Right View of Binary Tree',
      time: 'O(n)',
      space: 'O(w) auxiliary',
      pseudocode: 'BFS level by level:\n  visit last node (i == levelSize - 1) of each level',
      explanation: 'Outputs the rightmost node visible at each depth level using level-order BFS.',
      snippet: [
        'void rightView(struct Node *root) {',
        '    if (!root) return;',
        '    struct Node *q[256]; int f = 0, r = 0;',
        '    q[r++] = root;',
        '    while (f < r) {',
        '        int sz = r - f;',
        '        for (int i = 0; i < sz; i++) {',
        '            struct Node *curr = q[f++];',
        '            if (i == sz - 1) printf("%d ", curr->data);',
        '            if (curr->left) q[r++] = curr->left;',
        '            if (curr->right) q[r++] = curr->right;',
        '        }',
        '    }',
        '}'
      ].join('\n'),
      mainCall: '    printf("Right View: ");\n    rightView(root);\n    printf("\\n");'
    },

    top_view: {
      title: 'Top View of Binary Tree',
      time: 'O(n)',
      space: 'O(n) auxiliary',
      pseudocode: 'BFS tracking (node, hd)\nfirst time hd is seen -> store node\nprint stored nodes from minHD to maxHD',
      explanation: 'For each Horizontal Distance (HD), the shallowest node (first seen in BFS) is visible from above.',
      snippet: [
        'struct VItem { struct Node *node; int hd; };',
        'void topView(struct Node *root) {',
        '    if (!root) return;',
        '    struct VItem q[256]; int f = 0, r = 0;',
        '    int seen[512] = {0}, val[512], minH = 256, maxH = 256;',
        '    q[r++] = (struct VItem){root, 0};',
        '    while (f < r) {',
        '        struct VItem it = q[f++];',
        '        int idx = it.hd + 256;',
        '        if (!seen[idx]) { seen[idx] = 1; val[idx] = it.node->data; }',
        '        if (idx < minH) minH = idx; if (idx > maxH) maxH = idx;',
        '        if (it.node->left) q[r++] = (struct VItem){it.node->left, it.hd - 1};',
        '        if (it.node->right) q[r++] = (struct VItem){it.node->right, it.hd + 1};',
        '    }',
        '    for (int h = minH; h <= maxH; h++) if (seen[h]) printf("%d ", val[h]);',
        '}'
      ].join('\n'),
      mainCall: '    printf("Top View: ");\n    topView(root);\n    printf("\\n");'
    },

    bottom_view: {
      title: 'Bottom View of Binary Tree',
      time: 'O(n)',
      space: 'O(n) auxiliary',
      pseudocode: 'BFS tracking (node, hd)\noverwrite map[hd] = node on every visit\nprint map from minHD to maxHD',
      explanation: 'For each Horizontal Distance (HD), the deepest/latest node encountered in BFS overwrites earlier candidates and is visible from below.',
      snippet: [
        'struct BItem { struct Node *node; int hd; };',
        'void bottomView(struct Node *root) {',
        '    if (!root) return;',
        '    struct BItem q[256]; int f = 0, r = 0;',
        '    int seen[512] = {0}, val[512], minH = 256, maxH = 256;',
        '    q[r++] = (struct BItem){root, 0};',
        '    while (f < r) {',
        '        struct BItem it = q[f++];',
        '        int idx = it.hd + 256;',
        '        seen[idx] = 1; val[idx] = it.node->data;',
        '        if (idx < minH) minH = idx; if (idx > maxH) maxH = idx;',
        '        if (it.node->left) q[r++] = (struct BItem){it.node->left, it.hd - 1};',
        '        if (it.node->right) q[r++] = (struct BItem){it.node->right, it.hd + 1};',
        '    }',
        '    for (int h = minH; h <= maxH; h++) if (seen[h]) printf("%d ", val[h]);',
        '}'
      ].join('\n'),
      mainCall: '    printf("Bottom View: ");\n    bottomView(root);\n    printf("\\n");'
    },

    reconstruction: {
      title: 'Tree Reconstruction (Inorder + Preorder)',
      time: 'O(n^2) simple / O(n) with hash map',
      space: 'O(h) recursion stack',
      pseudocode: 'build(inStart, inEnd):\n  root = createNode(preorder[preIdx++])\n  mid = indexOf(root.data in inorder)\n  root.left = build(inStart, mid - 1)\n  root.right = build(mid + 1, inEnd)\n  return root',
      explanation: 'Preorder identifies the root next in sequence; locating that root in Inorder splits the remaining elements into left and right subtrees.',
      snippet: [
        'struct Node *buildTree(int in[], int pre[], int inS, int inE, int *preIdx) {',
        '    if (inS > inE) return NULL;',
        '    struct Node *root = createNode(pre[(*preIdx)++]);',
        '    int mid = inS;',
        '    while (mid <= inE && in[mid] != root->data) mid++;',
        '    root->left = buildTree(in, pre, inS, mid - 1, preIdx);',
        '    root->right = buildTree(in, pre, mid + 1, inE, preIdx);',
        '    return root;',
        '}'
      ].join('\n'),
      mainCall: ''
    }
  };

  /**
   * Generate C code statements that build the user's current tree dynamically.
   */
  function generateTreeBuilderLines(root) {
    if (!root) return ['    struct Node *root = NULL;'];
    var lines = [];
    var idx = 0;
    function walk(node) {
      var myVar = 'n' + (idx++);
      var val = typeof node.value === 'number' ? node.value : 0;
      lines.push('    struct Node *' + myVar + ' = createNode(' + val + ');');
      if (node.left) {
        var lVar = walk(node.left);
        lines.push('    ' + myVar + '->left = ' + lVar + ';');
      }
      if (node.right) {
        var rVar = walk(node.right);
        lines.push('    ' + myVar + '->right = ' + rVar + ';');
      }
      return myVar;
    }
    var rootVar = walk(root);
    lines.push('    struct Node *root = ' + rootVar + ';');
    return lines;
  }

  /**
   * Build a complete, standalone, compilable C program for download.
   */
  function buildCompleteCProgram(cKey, root) {
    var entry = SNIPPETS[cKey] || SNIPPETS.inorder_rec;
    var treeLines = generateTreeBuilderLines(root).join('\n');
    var mainBody = entry.mainCall || '    /* Reconstruction / custom call */';
    return [
      '/* Generated by Tree Traversal Visualizer */',
      C_STRUCT_HEADER,
      '',
      '/* ' + entry.title + ' */',
      '/* Time: ' + entry.time + ' | Space: ' + entry.space + ' */',
      entry.snippet,
      '',
      'int main(void) {',
      treeLines,
      '',
      mainBody,
      '    freeTree(root);',
      '    return 0;',
      '}',
      ''
    ].join('\n');
  }

  /**
   * Lightweight C syntax highlighter returning safe HTML.
   */
  function highlightCLine(line) {
    var esc = TTV.escapeHtml(line);
    // Strings
    esc = esc.replace(/(&quot;.*?&quot;)/g, '<span class="ttv-c-str">$1</span>');
    // Preprocessor
    esc = esc.replace(/^(\s*#\w+.*)$/, '<span class="ttv-c-prep">$1</span>');
    // Keywords & types
    esc = esc.replace(/\b(struct|void|int|return|if|else|while|for|NULL)\b/g, '<span class="ttv-c-kw">$1</span>');
    // Function calls
    esc = esc.replace(/\b([a-zA-Z_]\w*)(?=\()/g, '<span class="ttv-c-fn">$1</span>');
    // Numbers
    esc = esc.replace(/\b(\d+)\b/g, '<span class="ttv-c-num">$1</span>');
    return esc || '&nbsp;';
  }

  function renderCodeHTML(cKey, activeLine) {
    var entry = SNIPPETS[cKey] || SNIPPETS.inorder_rec;
    var lines = entry.snippet.split('\n');
    var html = ['<div class="ttv-code-lines">'];
    for (var i = 0; i < lines.length; i++) {
      var lineNo = i + 1;
      var isActive = (activeLine === lineNo);
      html.push(
        '<div class="ttv-code-line' + (isActive ? ' is-active' : '') + '" data-line="' + lineNo + '">' +
        '<span class="ttv-line-num">' + lineNo + '</span>' +
        '<span class="ttv-line-src">' + highlightCLine(lines[i]) + '</span>' +
        '</div>'
      );
    }
    html.push('</div>');
    return html.join('');
  }

  TTV.CCode = {
    C_STRUCT_HEADER: C_STRUCT_HEADER,
    SNIPPETS: SNIPPETS,
    buildCompleteCProgram: buildCompleteCProgram,
    highlightCLine: highlightCLine,
    renderCodeHTML: renderCodeHTML
  };

})(typeof window !== 'undefined' ? window : globalThis);
