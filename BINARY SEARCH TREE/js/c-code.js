/**
 * c-code.js
 * Correct, compilable C implementations for all supported BST traversals,
 * reconstruction, destruction, pseudocode, syntax highlighting, and
 * full downloadable menu-driven C program generator.
 */
(function (global) {
    'use strict';

    var NS = global.BSTVisualizer = global.BSTVisualizer || {};

    var NODE_STRUCT_LINES = [
        'struct Node {',
        '    int data;',
        '    struct Node *left;',
        '    struct Node *right;',
        '};'
    ];

    var ALGORITHMS = {
        inorder_recursive: {
            title: 'Recursive Inorder Traversal',
            rule: 'Left -> Root -> Right',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Recursion call stack depth equals tree height h (+1 base frame).',
            summary: 'Traverses the left subtree, visits the current node (producing ascending sorted output in a BST), then traverses the right subtree.',
            pseudocode: [
                'INORDER(node):',
                '  if node == NULL: return',
                '  INORDER(node.left)',
                '  VISIT(node.data)',
                '  INORDER(node.right)'
            ],
            lines: [
                'void inorderRecursive(struct Node *root) {',          // 1
                '    if (root == NULL) {',                             // 2
                '        return;',                                     // 3
                '    }',                                               // 4
                '    inorderRecursive(root->left);',                   // 5
                '    printf("%d ", root->data);',                      // 6
                '    inorderRecursive(root->right);',                  // 7
                '}'                                                    // 8
            ]
        },

        inorder_iterative: {
            title: 'Iterative Inorder Traversal',
            rule: 'Left -> Root -> Right (Explicit Stack)',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Explicit pointer stack holds at most h + 1 nodes along current left spine.',
            summary: 'Simulates recursion with an explicit stack by pushing nodes down the left spine, popping to visit, and shifting to the right child.',
            pseudocode: [
                'ITERATIVE_INORDER(root):',
                '  stack = empty, curr = root',
                '  while curr != NULL or stack not empty:',
                '    while curr != NULL: push(curr); curr = curr.left',
                '    curr = pop()',
                '    VISIT(curr.data)',
                '    curr = curr.right'
            ],
            lines: [
                'void inorderIterative(struct Node *root) {',          // 1
                '    struct Node *stack[100]; int top = -1;',          // 2
                '    struct Node *curr = root;',                       // 3
                '    while (curr != NULL || top >= 0) {',              // 4
                '        while (curr != NULL) {',                      // 5
                '            stack[++top] = curr;',                    // 6
                '            curr = curr->left;',                      // 7
                '        }',                                           // 8
                '        curr = stack[top--];',                        // 9
                '        printf("%d ", curr->data);',                  // 10
                '        curr = curr->right;',                         // 11
                '    }',                                               // 12
                '}'                                                    // 13
            ]
        },

        preorder_recursive: {
            title: 'Recursive Preorder Traversal',
            rule: 'Root -> Left -> Right',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Recursion call stack proportional to tree height h.',
            summary: 'Visits the root immediately before descending into left and right subtrees. Preserves exact BST insertion topology for reconstruction.',
            pseudocode: [
                'PREORDER(node):',
                '  if node == NULL: return',
                '  VISIT(node.data)',
                '  PREORDER(node.left)',
                '  PREORDER(node.right)'
            ],
            lines: [
                'void preorderRecursive(struct Node *root) {',         // 1
                '    if (root == NULL) {',                             // 2
                '        return;',                                     // 3
                '    }',                                               // 4
                '    printf("%d ", root->data);',                      // 5
                '    preorderRecursive(root->left);',                  // 6
                '    preorderRecursive(root->right);',                 // 7
                '}'                                                    // 8
            ]
        },

        preorder_iterative: {
            title: 'Iterative Preorder Traversal',
            rule: 'Root -> Left -> Right (Push Right, then Left)',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Explicit stack stores deferred right/left subtree roots.',
            summary: 'Pushes root, pops & visits it, then pushes right child before left child so LIFO order pops left child first.',
            pseudocode: [
                'ITERATIVE_PREORDER(root):',
                '  if root == NULL: return',
                '  push(root)',
                '  while stack not empty:',
                '    curr = pop()',
                '    VISIT(curr.data)',
                '    if curr.right != NULL: push(curr.right)',
                '    if curr.left  != NULL: push(curr.left)'
            ],
            lines: [
                'void preorderIterative(struct Node *root) {',         // 1
                '    if (root == NULL) return;',                       // 2
                '    struct Node *stack[100]; int top = -1;',          // 3
                '    stack[++top] = root;',                            // 4
                '    while (top >= 0) {',                              // 5
                '        struct Node *curr = stack[top--];',           // 6
                '        printf("%d ", curr->data);',                  // 7
                '        if (curr->right != NULL) stack[++top] = curr->right;', // 8
                '        if (curr->left  != NULL) stack[++top] = curr->left;',  // 9
                '    }',                                               // 10
                '}'                                                    // 11
            ]
        },

        postorder_recursive: {
            title: 'Recursive Postorder Traversal',
            rule: 'Left -> Right -> Root',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Recursion call stack proportional to tree height h.',
            summary: 'Processes both left and right subtrees completely before visiting the parent node. Ideal for safe bottom-up deletion.',
            pseudocode: [
                'POSTORDER(node):',
                '  if node == NULL: return',
                '  POSTORDER(node.left)',
                '  POSTORDER(node.right)',
                '  VISIT(node.data)'
            ],
            lines: [
                'void postorderRecursive(struct Node *root) {',        // 1
                '    if (root == NULL) {',                             // 2
                '        return;',                                     // 3
                '    }',                                               // 4
                '    postorderRecursive(root->left);',                 // 5
                '    postorderRecursive(root->right);',                // 6
                '    printf("%d ", root->data);',                      // 7
                '}'                                                    // 8
            ]
        },

        postorder_one_stack: {
            title: 'Single-Stack Iterative Postorder',
            rule: 'Left -> Right -> Root (1 Stack + lastVisited)',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Uses O(h) auxiliary space with a single stack and a lastVisited pointer.',
            summary: 'Descends left, peeks top node: if an unvisited right child exists, moves right; otherwise pops and visits top node.',
            pseudocode: [
                'POSTORDER_ONE_STACK(root):',
                '  curr = root, lastVisited = NULL',
                '  while curr != NULL or stack not empty:',
                '    if curr != NULL: push(curr); curr = curr.left',
                '    else peek = top(stack)',
                '      if peek.right != NULL and lastVisited != peek.right:',
                '        curr = peek.right',
                '      else: VISIT(peek); lastVisited = pop()'
            ],
            lines: [
                'void postorderOneStack(struct Node *root) {',         // 1
                '    struct Node *stack[100]; int top = -1;',          // 2
                '    struct Node *curr = root, *lastVisited = NULL;',  // 3
                '    while (curr != NULL || top >= 0) {',              // 4
                '        if (curr != NULL) {',                         // 5
                '            stack[++top] = curr;',                    // 6
                '            curr = curr->left;',                      // 7
                '        } else {',                                    // 8
                '            struct Node *peek = stack[top];',         // 9
                '            if (peek->right != NULL && lastVisited != peek->right) {', // 10
                '                curr = peek->right;',                 // 11
                '            } else {',                                // 12
                '                printf("%d ", peek->data);',          // 13
                '                lastVisited = stack[top--];',         // 14
                '            }',                                       // 15
                '        }',                                           // 16
                '    }',                                               // 17
                '}'                                                    // 18
            ]
        },

        postorder_two_stack: {
            title: 'Two-Stack Iterative Postorder',
            rule: 'Left -> Right -> Root (Reverse of Root->Right->Left)',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(n)',
            spaceNote: 'Second stack stores all n nodes in reversed postorder before printing.',
            summary: 'Runs Root -> Right -> Left using Stack 1 while pushing popped nodes into Stack 2, then pops Stack 2 to emit Left -> Right -> Root.',
            pseudocode: [
                'POSTORDER_TWO_STACK(root):',
                '  if root == NULL: return',
                '  push(s1, root)',
                '  while s1 not empty:',
                '    curr = pop(s1); push(s2, curr)',
                '    if curr.left  != NULL: push(s1, curr.left)',
                '    if curr.right != NULL: push(s1, curr.right)',
                '  while s2 not empty: VISIT(pop(s2))'
            ],
            lines: [
                'void postorderTwoStack(struct Node *root) {',         // 1
                '    if (root == NULL) return;',                       // 2
                '    struct Node *s1[100], *s2[100];',                 // 3
                '    int t1 = -1, t2 = -1;',                           // 4
                '    s1[++t1] = root;',                                // 5
                '    while (t1 >= 0) {',                               // 6
                '        struct Node *curr = s1[t1--];',               // 7
                '        s2[++t2] = curr;',                            // 8
                '        if (curr->left  != NULL) s1[++t1] = curr->left;',  // 9
                '        if (curr->right != NULL) s1[++t1] = curr->right;', // 10
                '    }',                                               // 11
                '    while (t2 >= 0) {',                               // 12
                '        printf("%d ", s2[t2--]->data);',              // 13
                '    }',                                               // 14
                '}'                                                    // 15
            ]
        },

        level_order: {
            title: 'Queue-Based Level Order (BFS)',
            rule: 'Level-by-level, Left -> Right (FIFO Queue)',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(w)',
            spaceNote: 'Queue holds at most maximum tree width w (up to (n+1)/2 in balanced trees).',
            summary: 'Enqueues root, then repeatedly dequeues front node, visits it, and enqueues its left and right children.',
            pseudocode: [
                'LEVEL_ORDER(root):',
                '  if root == NULL: return',
                '  enqueue(q, root)',
                '  while q not empty:',
                '    curr = dequeue(q)',
                '    VISIT(curr.data)',
                '    if curr.left  != NULL: enqueue(q, curr.left)',
                '    if curr.right != NULL: enqueue(q, curr.right)'
            ],
            lines: [
                'void levelOrder(struct Node *root) {',                // 1
                '    if (root == NULL) return;',                       // 2
                '    struct Node *queue[100]; int front = 0, rear = 0;', // 3
                '    queue[rear++] = root;',                           // 4
                '    while (front < rear) {',                          // 5
                '        struct Node *curr = queue[front++];',         // 6
                '        printf("%d ", curr->data);',                  // 7
                '        if (curr->left  != NULL) queue[rear++] = curr->left;',  // 8
                '        if (curr->right != NULL) queue[rear++] = curr->right;', // 9
                '    }',                                               // 10
                '}'                                                    // 11
            ]
        },

        reverse_inorder: {
            title: 'Reverse Inorder Traversal',
            rule: 'Right -> Root -> Left (Descending BST Order)',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Recursion stack depth equals tree height h.',
            summary: 'Visits right subtree before root and left subtree, producing strictly descending sorted keys in a valid BST.',
            pseudocode: [
                'REVERSE_INORDER(node):',
                '  if node == NULL: return',
                '  REVERSE_INORDER(node.right)',
                '  VISIT(node.data)',
                '  REVERSE_INORDER(node.left)'
            ],
            lines: [
                'void reverseInorder(struct Node *root) {',            // 1
                '    if (root == NULL) {',                             // 2
                '        return;',                                     // 3
                '    }',                                               // 4
                '    reverseInorder(root->right);',                    // 5
                '    printf("%d ", root->data);',                      // 6
                '    reverseInorder(root->left);',                     // 7
                '}'                                                    // 8
            ]
        },

        reverse_level_order: {
            title: 'Reverse Level Order Traversal',
            rule: 'Bottom-to-Top Levels, Left -> Right within Level',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(n)',
            spaceNote: 'Uses a Queue (O(w)) and a Stack (O(n)) to reverse level order while keeping left-to-right order.',
            summary: 'Performs BFS pushing right child then left child onto a stack, so popping the stack yields bottom-up, left-to-right order.',
            pseudocode: [
                'REVERSE_LEVEL_ORDER(root):',
                '  enqueue(q, root)',
                '  while q not empty:',
                '    curr = dequeue(q); push(s, curr)',
                '    if curr.right != NULL: enqueue(q, curr.right)',
                '    if curr.left  != NULL: enqueue(q, curr.left)',
                '  while s not empty: VISIT(pop(s))'
            ],
            lines: [
                'void reverseLevelOrder(struct Node *root) {',         // 1
                '    if (root == NULL) return;',                       // 2
                '    struct Node *q[100], *s[100];',                   // 3
                '    int front = 0, rear = 0, top = -1;',              // 4
                '    q[rear++] = root;',                               // 5
                '    while (front < rear) {',                          // 6
                '        struct Node *curr = q[front++];',             // 7
                '        s[++top] = curr;',                            // 8
                '        if (curr->right != NULL) q[rear++] = curr->right;', // 9
                '        if (curr->left  != NULL) q[rear++] = curr->left;',  // 10
                '    }',                                               // 11
                '    while (top >= 0) printf("%d ", s[top--]->data);', // 12
                '}'                                                    // 13
            ]
        },

        zigzag: {
            title: 'Zigzag (Spiral) Level Order',
            rule: 'Alternating Left->Right and Right->Left per Level',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(w)',
            spaceNote: 'Queue + level buffer store up to maximum level width w.',
            summary: 'Processes one level at a time from a queue, reversing collection order on odd-numbered levels.',
            pseudocode: [
                'ZIGZAG(root):',
                '  enqueue(q, root); leftToRight = true',
                '  while q not empty:',
                '    size = q.size; level = []',
                '    repeat size times: dequeue curr, append to level, enqueue children',
                '    if not leftToRight: reverse(level)',
                '    VISIT_ALL(level); leftToRight = !leftToRight'
            ],
            lines: [
                'void zigzagTraversal(struct Node *root) {',           // 1
                '    if (root == NULL) return;',                       // 2
                '    struct Node *q[100]; int front = 0, rear = 0;',     // 3
                '    q[rear++] = root; int leftToRight = 1;',          // 4
                '    while (front < rear) {',                          // 5
                '        int size = rear - front, buf[100];',          // 6
                '        for (int i = 0; i < size; i++) {',            // 7
                '            struct Node *curr = q[front++];',         // 8
                '            int idx = leftToRight ? i : (size - 1 - i);', // 9
                '            buf[idx] = curr->data;',                  // 10
                '            if (curr->left)  q[rear++] = curr->left;',  // 11
                '            if (curr->right) q[rear++] = curr->right;', // 12
                '        }',                                           // 13
                '        for (int i = 0; i < size; i++) printf("%d ", buf[i]);', // 14
                '        leftToRight = !leftToRight;',                 // 15
                '    }',                                               // 16
                '}'                                                    // 17
            ]
        },

        morris_inorder: {
            title: 'Morris Inorder Traversal (Threaded)',
            rule: 'Left -> Root -> Right in O(1) Auxiliary Space',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(1)',
            spaceNote: 'Uses temporary right-child threads on inorder predecessors; restores every pointer before returning.',
            summary: 'Links each node\'s inorder predecessor temporarily back to the node so traversal can return without a stack or recursion.',
            pseudocode: [
                'MORRIS_INORDER(root):',
                '  curr = root',
                '  while curr != NULL:',
                '    if curr.left == NULL: VISIT(curr); curr = curr.right',
                '    else: find pred = rightmost of curr.left',
                '      if pred.right == NULL: pred.right = curr; curr = curr.left',
                '      else: pred.right = NULL; VISIT(curr); curr = curr.right'
            ],
            lines: [
                'void morrisInorder(struct Node *root) {',             // 1
                '    struct Node *curr = root;',                       // 2
                '    while (curr != NULL) {',                          // 3
                '        if (curr->left == NULL) {',                   // 4
                '            printf("%d ", curr->data);',              // 5
                '            curr = curr->right;',                     // 6
                '        } else {',                                    // 7
                '            struct Node *pred = curr->left;',         // 8
                '            while (pred->right != NULL && pred->right != curr)', // 9
                '                pred = pred->right;',                 // 10
                '            if (pred->right == NULL) {',              // 11
                '                pred->right = curr; /* thread */',    // 12
                '                curr = curr->left;',                  // 13
                '            } else {',                                // 14
                '                pred->right = NULL; /* restore */',   // 15
                '                printf("%d ", curr->data);',          // 16
                '                curr = curr->right;',                 // 17
                '            }',                                       // 18
                '        }',                                           // 19
                '    }',                                               // 20
                '}'                                                    // 21
            ]
        },

        morris_preorder: {
            title: 'Morris Preorder Traversal (Threaded)',
            rule: 'Root -> Left -> Right in O(1) Auxiliary Space',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(1)',
            spaceNote: 'Visits node when creating the thread (before descending left); restores tree completely.',
            summary: 'Creates temporary threads on inorder predecessors just like Morris Inorder, but visits the node when establishing the thread.',
            pseudocode: [
                'MORRIS_PREORDER(root):',
                '  curr = root',
                '  while curr != NULL:',
                '    if curr.left == NULL: VISIT(curr); curr = curr.right',
                '    else: find pred = rightmost of curr.left',
                '      if pred.right == NULL: VISIT(curr); pred.right = curr; curr = curr.left',
                '      else: pred.right = NULL; curr = curr.right'
            ],
            lines: [
                'void morrisPreorder(struct Node *root) {',            // 1
                '    struct Node *curr = root;',                       // 2
                '    while (curr != NULL) {',                          // 3
                '        if (curr->left == NULL) {',                   // 4
                '            printf("%d ", curr->data);',              // 5
                '            curr = curr->right;',                     // 6
                '        } else {',                                    // 7
                '            struct Node *pred = curr->left;',         // 8
                '            while (pred->right != NULL && pred->right != curr)', // 9
                '                pred = pred->right;',                 // 10
                '            if (pred->right == NULL) {',              // 11
                '                printf("%d ", curr->data);',          // 12
                '                pred->right = curr; /* thread */',    // 13
                '                curr = curr->left;',                  // 14
                '            } else {',                                // 15
                '                pred->right = NULL; /* restore */',   // 16
                '                curr = curr->right;',                 // 17
                '            }',                                       // 18
                '        }',                                           // 19
                '    }',                                               // 20
                '}'                                                    // 21
            ]
        },

        boundary: {
            title: 'Boundary Traversal (Anti-Clockwise)',
            rule: 'Root -> Left Boundary -> Leaves -> Reversed Right Boundary',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Recursion stack O(h) for leaf collection plus O(h) buffer for reversed right boundary.',
            summary: 'Traces the outer perimeter anti-clockwise without duplicating corner leaves or the root.',
            pseudocode: [
                'BOUNDARY(root):',
                '  if root == NULL: return',
                '  if not isLeaf(root): VISIT(root)',
                '  printLeftBoundary(root.left)',
                '  printLeaves(root)',
                '  printRightBoundaryReverse(root.right)'
            ],
            lines: [
                'int isLeaf(struct Node *n) { return n && !n->left && !n->right; }', // 1
                'void leftBoundary(struct Node *n) {',                 // 2
                '    while (n && !isLeaf(n)) {',                       // 3
                '        printf("%d ", n->data);',                     // 4
                '        n = n->left ? n->left : n->right;',           // 5
                '    }',                                               // 6
                '}',                                                   // 7
                'void printLeaves(struct Node *n) {',                  // 8
                '    if (!n) return;',                                 // 9
                '    printLeaves(n->left);',                           // 10
                '    if (isLeaf(n)) printf("%d ", n->data);',          // 11
                '    printLeaves(n->right);',                          // 12
                '}',                                                   // 13
                'void rightBoundaryRev(struct Node *n) {',             // 14
                '    if (!n || isLeaf(n)) return;',                    // 15
                '    rightBoundaryRev(n->right ? n->right : n->left);',// 16
                '    printf("%d ", n->data);',                         // 17
                '}',                                                   // 18
                'void boundaryTraversal(struct Node *root) {',         // 19
                '    if (!root) return;',                              // 20
                '    if (!isLeaf(root)) printf("%d ", root->data);',   // 21
                '    leftBoundary(root->left);',                       // 22
                '    printLeaves(root);',                              // 23
                '    rightBoundaryRev(root->right);',                  // 24
                '}'                                                    // 25
            ]
        },

        vertical_order: {
            title: 'Vertical Order Traversal',
            rule: 'Sort by (HD ascending, Depth ascending, Left-to-Right)',
            timeComplexity: 'O(n log n)',
            spaceComplexity: 'O(n)',
            spaceNote: 'BFS queue O(w) + column buckets O(n) for grouping nodes by horizontal distance.',
            summary: 'Assigns root HD=0 (left: HD-1, right: HD+1) via BFS so columns print left-to-right and top-to-bottom.',
            pseudocode: [
                'VERTICAL_ORDER(root):',
                '  enqueue(q, (root, hd=0, depth=0))',
                '  while q not empty:',
                '    (node, hd, depth) = dequeue(q)',
                '    buckets[hd].append((depth, node.data))',
                '    if node.left:  enqueue((node.left, hd-1, depth+1))',
                '    if node.right: enqueue((node.right, hd+1, depth+1))',
                '  for hd from minHD to maxHD: VISIT(buckets[hd])'
            ],
            lines: [
                'void verticalOrder(struct Node *root) {',             // 1
                '    if (!root) return;',                              // 2
                '    struct QItem { struct Node *n; int hd; } q[100];',// 3
                '    int cols[201][50], cnt[201] = {0}, f = 0, r = 0;',// 4
                '    int minH = 100, maxH = 100;',                     // 5
                '    q[r++] = (struct QItem){root, 100};',             // 6
                '    while (f < r) {',                                 // 7
                '        struct QItem it = q[f++];',                   // 8
                '        if (it.hd < minH) minH = it.hd;',             // 9
                '        if (it.hd > maxH) maxH = it.hd;',             // 10
                '        cols[it.hd][cnt[it.hd]++] = it.n->data;',     // 11
                '        if (it.n->left)  q[r++] = (struct QItem){it.n->left,  it.hd - 1};', // 12
                '        if (it.n->right) q[r++] = (struct QItem){it.n->right, it.hd + 1};', // 13
                '    }',                                               // 14
                '    for (int h = minH; h <= maxH; h++)',              // 15
                '        for (int i = 0; i < cnt[h]; i++) printf("%d ", cols[h][i]);', // 16
                '}'                                                    // 17
            ]
        },

        range_inorder: {
            title: 'BST-Pruned Range Inorder Traversal',
            rule: 'Visit keys in [low, high], pruning out-of-range subtrees',
            timeComplexity: 'O(h + k)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Prunes entire subtrees outside [low, high]; visits only O(h + k) nodes.',
            summary: 'Uses BST ordering to skip left subtrees when root <= low and right subtrees when root >= high.',
            pseudocode: [
                'RANGE_INORDER(node, low, high):',
                '  if node == NULL: return',
                '  if node.data > low:  RANGE_INORDER(node.left, low, high)',
                '  if low <= node.data <= high: VISIT(node.data)',
                '  if node.data < high: RANGE_INORDER(node.right, low, high)'
            ],
            lines: [
                'void rangeInorder(struct Node *root, int low, int high) {', // 1
                '    if (root == NULL) {',                                  // 2
                '        return;',                                          // 3
                '    }',                                                    // 4
                '    if (root->data > low) {',                              // 5
                '        rangeInorder(root->left, low, high);',             // 6
                '    }',                                                    // 7
                '    if (root->data >= low && root->data <= high) {',       // 8
                '        printf("%d ", root->data);',                       // 9
                '    }',                                                    // 10
                '    if (root->data < high) {',                             // 11
                '        rangeInorder(root->right, low, high);',            // 12
                '    }',                                                    // 13
                '}'                                                         // 14
            ]
        },

        tree_destruction: {
            title: 'Safe Tree Destruction (Postorder)',
            rule: 'Free Left -> Free Right -> Free Root',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Postorder ensures child pointers are freed before parent memory is released (zero dangling pointer reads).',
            summary: 'Safely deallocates every node in bottom-up postorder so root->left and root->right are never dereferenced after free(root).',
            pseudocode: [
                'DESTROY_TREE(node):',
                '  if node == NULL: return',
                '  DESTROY_TREE(node.left)',
                '  DESTROY_TREE(node.right)',
                '  FREE(node)'
            ],
            lines: [
                'void destroyTree(struct Node *root) {',               // 1
                '    if (root == NULL) {',                             // 2
                '        return;',                                     // 3
                '    }',                                               // 4
                '    destroyTree(root->left);',                        // 5
                '    destroyTree(root->right);',                       // 6
                '    free(root);',                                     // 7
                '}'                                                    // 8
            ]
        },

        bst_reconstruction: {
            title: 'BST Reconstruction from Preorder Bounds',
            rule: 'O(n) Single-Pass Min/Max Bound Construction',
            timeComplexity: 'O(n)',
            spaceComplexity: 'O(h)',
            spaceNote: 'Each array element is inspected once with recursion depth h.',
            summary: 'Maintains (min, max) allowed range for each recursive subtree. Advances index only when pre[idx] fits inside (min, max).',
            pseudocode: [
                'BUILD_FROM_PRE(pre, &idx, min, max):',
                '  if idx >= n or pre[idx] <= min or pre[idx] >= max: return NULL',
                '  root = createNode(pre[idx++])',
                '  root.left  = BUILD_FROM_PRE(pre, &idx, min, root.data)',
                '  root.right = BUILD_FROM_PRE(pre, &idx, root.data, max)',
                '  return root'
            ],
            lines: [
                'struct Node* buildFromPre(int pre[], int n, int *idx, int min, int max) {', // 1
                '    if (*idx >= n || pre[*idx] <= min || pre[*idx] >= max)',               // 2
                '        return NULL;',                                                      // 3
                '    struct Node *root = createNode(pre[(*idx)++]);',                        // 4
                '    root->left  = buildFromPre(pre, n, idx, min, root->data);',             // 5
                '    root->right = buildFromPre(pre, n, idx, root->data, max);',             // 6
                '    return root;',                                                          // 7
                '}'                                                                          // 8
            ]
        }
    };

    var C_KEYWORDS = new Set([
        'if', 'else', 'while', 'for', 'return', 'struct', 'sizeof', 'break', 'continue', 'switch', 'case', 'default'
    ]);
    var C_TYPES = new Set([
        'void', 'int', 'char', 'long', 'double', 'float', 'NULL'
    ]);

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    /**
     * Lightweight, safe C syntax highlighter for single lines.
     */
    function highlightCLine(line) {
        var out = '';
        var i = 0;
        var len = line.length;
        while (i < len) {
            // Line or block comment
            if (line[i] === '/' && line[i + 1] === '/') {
                out += '<span class="bst-c-comment">' + escapeHtml(line.slice(i)) + '</span>';
                break;
            }
            if (line[i] === '/' && line[i + 1] === '*') {
                var end = line.indexOf('*/', i + 2);
                var slice = end === -1 ? line.slice(i) : line.slice(i, end + 2);
                out += '<span class="bst-c-comment">' + escapeHtml(slice) + '</span>';
                i += slice.length;
                continue;
            }
            // String literal
            if (line[i] === '"') {
                var j = i + 1;
                while (j < len && line[j] !== '"') {
                    if (line[j] === '\\') j++;
                    j++;
                }
                if (j < len) j++;
                out += '<span class="bst-c-string">' + escapeHtml(line.slice(i, j)) + '</span>';
                i = j;
                continue;
            }
            // Preprocessor
            if (i === 0 && line[i] === '#') {
                out += '<span class="bst-c-preproc">' + escapeHtml(line) + '</span>';
                break;
            }
            // Identifier / Keyword
            if (/[A-Za-z_]/.test(line[i])) {
                var k = i;
                while (k < len && /[A-Za-z0-9_]/.test(line[k])) k++;
                var word = line.slice(i, k);
                if (C_KEYWORDS.has(word)) {
                    out += '<span class="bst-c-kw">' + word + '</span>';
                } else if (C_TYPES.has(word)) {
                    out += '<span class="bst-c-type">' + word + '</span>';
                } else if (line[k] === '(') {
                    out += '<span class="bst-c-fn">' + word + '</span>';
                } else {
                    out += escapeHtml(word);
                }
                i = k;
                continue;
            }
            // Number
            if (/[0-9]/.test(line[i])) {
                var m = i;
                while (m < len && /[0-9]/.test(line[m])) m++;
                out += '<span class="bst-c-num">' + line.slice(i, m) + '</span>';
                i = m;
                continue;
            }
            out += escapeHtml(line[i]);
            i++;
        }
        return out || '&nbsp;';
    }

    /**
     * Generates a complete, standalone, compilable menu-driven C program
     * embedding the current BST insertion sequence and all traversal algorithms.
     */
    function generateCompleteCProgram(insertionOrder) {
        var seq = (insertionOrder && insertionOrder.length) ? insertionOrder : [50, 30, 70, 20, 40, 60, 80];
        var parts = [
            '/*',
            ' * Complete Binary Search Tree (BST) Traversal Suite in C',
            ' * Generated by BST Traversal Visualizer',
            ' * Compile: gcc -std=c11 -Wall -Wextra -O2 bst_traversals.c -o bst_traversals',
            ' */',
            '#include <stdio.h>',
            '#include <stdlib.h>',
            '#include <limits.h>',
            '',
            NODE_STRUCT_LINES.join('\n'),
            '',
            'struct Node* createNode(int data) {',
            '    struct Node *node = (struct Node*)malloc(sizeof(struct Node));',
            '    if (!node) {',
            '        fprintf(stderr, "Memory allocation failed!\\n");',
            '        exit(EXIT_FAILURE);',
            '    }',
            '    node->data = data;',
            '    node->left = NULL;',
            '    node->right = NULL;',
            '    return node;',
            '}',
            '',
            'struct Node* insertBST(struct Node *root, int data) {',
            '    if (root == NULL) return createNode(data);',
            '    if (data < root->data) {',
            '        root->left = insertBST(root->left, data);',
            '    } else if (data > root->data) {',
            '        root->right = insertBST(root->right, data);',
            '    } else {',
            '        printf("Duplicate key %d ignored.\\n", data);',
            '    }',
            '    return root;',
            '}',
            '',
            'struct Node* findMin(struct Node *node) {',
            '    while (node && node->left != NULL) node = node->left;',
            '    return node;',
            '}',
            '',
            'struct Node* deleteBST(struct Node *root, int key) {',
            '    if (root == NULL) return NULL;',
            '    if (key < root->data) root->left = deleteBST(root->left, key);',
            '    else if (key > root->data) root->right = deleteBST(root->right, key);',
            '    else {',
            '        if (root->left == NULL) {',
            '            struct Node *tmp = root->right; free(root); return tmp;',
            '        } else if (root->right == NULL) {',
            '            struct Node *tmp = root->left; free(root); return tmp;',
            '        }',
            '        struct Node *succ = findMin(root->right);',
            '        root->data = succ->data;',
            '        root->right = deleteBST(root->right, succ->data);',
            '    }',
            '    return root;',
            '}',
            ''
        ];

        var orderKeys = [
            'inorder_recursive', 'inorder_iterative',
            'preorder_recursive', 'preorder_iterative',
            'postorder_recursive', 'postorder_one_stack', 'postorder_two_stack',
            'level_order', 'reverse_inorder', 'reverse_level_order',
            'zigzag', 'morris_inorder', 'morris_preorder',
            'boundary', 'vertical_order', 'range_inorder',
            'bst_reconstruction', 'tree_destruction'
        ];
        for (var i = 0; i < orderKeys.length; i++) {
            parts.push('/* ' + ALGORITHMS[orderKeys[i]].title + ' */');
            parts.push(ALGORITHMS[orderKeys[i]].lines.join('\n'));
            parts.push('');
        }

        parts.push(
            'int main(void) {',
            '    struct Node *root = NULL;',
            '    int preset[] = {' + seq.join(', ') + '};',
            '    int presetLen = (int)(sizeof(preset) / sizeof(preset[0]));',
            '    for (int i = 0; i < presetLen; i++) root = insertBST(root, preset[i]);',
            '',
            '    int choice, val, low, high;',
            '    while (1) {',
            '        printf("\\n=== BST Traversal Menu ===\\n");',
            '        printf("1. Insert Key        2. Delete Key\\n");',
            '        printf("3. Inorder (Rec)     4. Inorder (Iter)\\n");',
            '        printf("5. Preorder (Rec)    6. Preorder (Iter)\\n");',
            '        printf("7. Postorder (Rec)   8. Postorder (1-Stack)  9. Postorder (2-Stack)\\n");',
            '        printf("10. Level Order      11. Reverse Inorder     12. Reverse Level Order\\n");',
            '        printf("13. Zigzag           14. Morris Inorder      15. Morris Preorder\\n");',
            '        printf("16. Boundary         17. Vertical Order      18. Range Traversal\\n");',
            '        printf("0. Exit & Free Tree\\nChoice: ");',
            '        if (scanf("%d", &choice) != 1) break;',
            '        switch (choice) {',
            '            case 1: printf("Enter key: "); if (scanf("%d", &val) == 1) root = insertBST(root, val); break;',
            '            case 2: printf("Delete key: "); if (scanf("%d", &val) == 1) root = deleteBST(root, val); break;',
            '            case 3: inorderRecursive(root); printf("\\n"); break;',
            '            case 4: inorderIterative(root); printf("\\n"); break;',
            '            case 5: preorderRecursive(root); printf("\\n"); break;',
            '            case 6: preorderIterative(root); printf("\\n"); break;',
            '            case 7: postorderRecursive(root); printf("\\n"); break;',
            '            case 8: postorderOneStack(root); printf("\\n"); break;',
            '            case 9: postorderTwoStack(root); printf("\\n"); break;',
            '            case 10: levelOrder(root); printf("\\n"); break;',
            '            case 11: reverseInorder(root); printf("\\n"); break;',
            '            case 12: reverseLevelOrder(root); printf("\\n"); break;',
            '            case 13: zigzagTraversal(root); printf("\\n"); break;',
            '            case 14: morrisInorder(root); printf("\\n"); break;',
            '            case 15: morrisPreorder(root); printf("\\n"); break;',
            '            case 16: boundaryTraversal(root); printf("\\n"); break;',
            '            case 17: verticalOrder(root); printf("\\n"); break;',
            '            case 18: printf("Low High: "); if (scanf("%d %d", &low, &high) == 2) rangeInorder(root, low, high); printf("\\n"); break;',
            '            case 0: destroyTree(root); printf("Memory freed safely.\\n"); return 0;',
            '            default: printf("Invalid option.\\n");',
            '        }',
            '    }',
            '    destroyTree(root);',
            '    return 0;',
            '}'
        );

        return parts.join('\n');
    }

    NS.CCodeLibrary = {
        NODE_STRUCT_LINES: NODE_STRUCT_LINES,
        ALGORITHMS: ALGORITHMS,
        highlightCLine: highlightCLine,
        escapeHtml: escapeHtml,
        generateCompleteCProgram: generateCompleteCProgram
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = NS.CCodeLibrary;
    }
})(typeof window !== 'undefined' ? window : globalThis);
