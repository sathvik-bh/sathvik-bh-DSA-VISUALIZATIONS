/**
 * Live C Code Repository, Tokenizer, & Complete Compilable C Program
 * ------------------------------------------------------------------
 * Namespace: window.AVLApp.CCode
 *
 * Uses the exact edge-based height convention:
 *   height(NULL) = -1
 *   height(leaf) = 0
 *   BF(node) = height(node->left) - height(node->right)
 */
(function (global) {
  'use strict';

  var AVLApp = global.AVLApp = global.AVLApp || {};

  var FUNCTIONS = {
    nodeStruct: {
      title: 'AVL Node Structure & Utilities',
      complexity: 'Time: O(1) | Space: O(1)',
      pseudocode: [
        'struct Node { int data, height; Node *left, *right; }',
        'height(n): return (n == NULL) ? -1 : n->height',
        'balanceFactor(n): return height(n->left) - height(n->right)',
        'createNode(key): allocate Node, data=key, height=0, left=right=NULL'
      ],
      lines: [
        'struct Node {',
        '    int data;',
        '    int height;',
        '    struct Node *left;',
        '    struct Node *right;',
        '};',
        '',
        'int maxInt(int a, int b) { return (a > b) ? a : b; }',
        'int height(struct Node *n) { return n ? n->height : -1; }',
        'int getBalance(struct Node *n) { return n ? height(n->left) - height(n->right) : 0; }',
        '',
        'struct Node* createNode(int data) {',
        '    struct Node *node = (struct Node*)malloc(sizeof(struct Node));',
        '    node->data = data;',
        '    node->height = 0;  /* leaf height in edges */',
        '    node->left = NULL;',
        '    node->right = NULL;',
        '    return node;',
        '}'
      ]
    },
    rightRotate: {
      title: 'Single Right Rotation (LL Fix)',
      complexity: 'Time: O(1) | Space: O(1)',
      pseudocode: [
        'x = y->left; T2 = x->right',
        'x->right = y; y->left = T2',
        'update height(y) then height(x)',
        'return x as new subtree root'
      ],
      lines: [
        'struct Node* rightRotate(struct Node *y) {',
        '    struct Node *x = y->left;',
        '    struct Node *T2 = x->right;',
        '    x->right = y;   /* pointer reassignment */',
        '    y->left = T2;   /* preserve T2 subtree */',
        '    y->height = 1 + maxInt(height(y->left), height(y->right));',
        '    x->height = 1 + maxInt(height(x->left), height(x->right));',
        '    return x;',
        '}'
      ]
    },
    leftRotate: {
      title: 'Single Left Rotation (RR Fix)',
      complexity: 'Time: O(1) | Space: O(1)',
      pseudocode: [
        'y = x->right; T2 = y->left',
        'y->left = x; x->right = T2',
        'update height(x) then height(y)',
        'return y as new subtree root'
      ],
      lines: [
        'struct Node* leftRotate(struct Node *x) {',
        '    struct Node *y = x->right;',
        '    struct Node *T2 = y->left;',
        '    y->left = x;    /* pointer reassignment */',
        '    x->right = T2;  /* preserve T2 subtree */',
        '    x->height = 1 + maxInt(height(x->left), height(x->right));',
        '    y->height = 1 + maxInt(height(y->left), height(y->right));',
        '    return y;',
        '}'
      ]
    },
    insertNode: {
      title: 'AVL Recursive Insertion',
      complexity: 'Time: O(log n) worst-case | Aux Space: O(log n) stack',
      pseudocode: [
        '1. If node is NULL, return createNode(key)',
        '2. Recurse left if key < node->data, right if key > node->data',
        '3. Update node->height = 1 + max(h(left), h(right))',
        '4. Compute bf = h(left) - h(right)',
        '5. Rebalance via LL, RR, LR, or RL rotation if |bf| > 1'
      ],
      lines: [
        'struct Node* insertNode(struct Node *node, int key) {',
        '    if (node == NULL)',
        '        return createNode(key);',
        '',
        '    if (key < node->data)',
        '        node->left = insertNode(node->left, key);',
        '    else if (key > node->data)',
        '        node->right = insertNode(node->right, key);',
        '    else',
        '        return node; /* Reject duplicate key */',
        '',
        '    node->height = 1 + maxInt(height(node->left), height(node->right));',
        '    int bf = getBalance(node);',
        '',
        '    if (bf > 1 && key < node->left->data)       /* LL Case */',
        '        return rightRotate(node);',
        '',
        '    if (bf < -1 && key > node->right->data)     /* RR Case */',
        '        return leftRotate(node);',
        '',
        '    if (bf > 1 && key > node->left->data) {     /* LR Case */',
        '        node->left = leftRotate(node->left);',
        '        return rightRotate(node);',
        '    }',
        '    if (bf < -1 && key < node->right->data) {   /* RL Case */',
        '        node->right = rightRotate(node->right);',
        '        return leftRotate(node);',
        '    }',
        '    return node;',
        '}'
      ]
    },
    deleteNode: {
      title: 'AVL Recursive Deletion',
      complexity: 'Time: O(log n) worst-case | Aux Space: O(log n) stack',
      pseudocode: [
        '1. Standard BST search for key',
        '2. 0 or 1 child: free node, return child (or NULL)',
        '3. 2 children: copy inorder successor (min of right), delete successor',
        '4. Update height and compute bf = h(left) - h(right)',
        '5. Rebalance using child balance factors (handles BF(child) == 0)'
      ],
      lines: [
        'struct Node* deleteNode(struct Node *root, int key) {',
        '    if (root == NULL) return root;',
        '',
        '    if (key < root->data)',
        '        root->left = deleteNode(root->left, key);',
        '    else if (key > root->data)',
        '        root->right = deleteNode(root->right, key);',
        '    else {',
        '        if ((root->left == NULL) || (root->right == NULL)) {',
        '            struct Node *temp = root->left ? root->left : root->right;',
        '            if (temp == NULL) {',
        '                free(root);',
        '                return NULL;',
        '            } else {',
        '                struct Node *old = root;',
        '                root = temp;',
        '                free(old);',
        '            }',
        '        } else {',
        '            struct Node *temp = minValueNode(root->right);',
        '            root->data = temp->data;',
        '            root->right = deleteNode(root->right, temp->data);',
        '        }',
        '    }',
        '    root->height = 1 + maxInt(height(root->left), height(root->right));',
        '    int bf = getBalance(root);',
        '',
        '    if (bf > 1 && getBalance(root->left) >= 0)   /* Deletion LL */',
        '        return rightRotate(root);',
        '    if (bf > 1 && getBalance(root->left) < 0) {  /* Deletion LR */',
        '        root->left = leftRotate(root->left);',
        '        return rightRotate(root);',
        '    }',
        '    if (bf < -1 && getBalance(root->right) <= 0) /* Deletion RR */',
        '        return leftRotate(root);',
        '    if (bf < -1 && getBalance(root->right) > 0) {/* Deletion RL */',
        '        root->right = rightRotate(root->right);',
        '        return leftRotate(root);',
        '    }',
        '    return root;',
        '}'
      ]
    },
    searchRecursive: {
      title: 'Recursive AVL Search',
      complexity: 'Time: O(log n) worst-case | Aux Space: O(log n) stack',
      pseudocode: [
        'if root == NULL or root->data == key: return root',
        'if key < root->data: return search(root->left, key)',
        'return search(root->right, key)'
      ],
      lines: [
        'struct Node* searchRecursive(struct Node *root, int key) {',
        '    if (root == NULL) return NULL;',
        '    if (root->data == key) return root;',
        '    if (key < root->data)',
        '        return searchRecursive(root->left, key);',
        '    return searchRecursive(root->right, key);',
        '}'
      ]
    },
    searchIterative: {
      title: 'Iterative AVL Search',
      complexity: 'Time: O(log n) worst-case | Aux Space: O(1)',
      pseudocode: [
        'cur = root',
        'while cur != NULL: if key == cur->data return cur',
        'advance left if key < cur->data else right'
      ],
      lines: [
        'struct Node* searchIterative(struct Node *root, int key) {',
        '    struct Node *cur = root;',
        '    while (cur != NULL) {',
        '        if (key == cur->data) return cur;',
        '        if (key < cur->data) cur = cur->left;',
        '        else cur = cur->right;',
        '    }',
        '    return NULL;',
        '}'
      ]
    },
    inorder: {
      title: 'Inorder Traversal (Left → Root → Right)',
      complexity: 'Time: O(n) | Aux Space: O(log n) stack',
      pseudocode: ['inorder(left); print(root->data); inorder(right)'],
      lines: [
        'void inorder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    inorder(root->left);',
        '    printf("%d ", root->data);',
        '    inorder(root->right);',
        '}'
      ]
    },
    preorder: {
      title: 'Preorder Traversal (Root → Left → Right)',
      complexity: 'Time: O(n) | Aux Space: O(log n) stack',
      pseudocode: ['print(root->data); preorder(left); preorder(right)'],
      lines: [
        'void preorder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    printf("%d ", root->data);',
        '    preorder(root->left);',
        '    preorder(root->right);',
        '}'
      ]
    },
    postorder: {
      title: 'Postorder Traversal (Left → Right → Root)',
      complexity: 'Time: O(n) | Aux Space: O(log n) stack',
      pseudocode: ['postorder(left); postorder(right); print(root->data)'],
      lines: [
        'void postorder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    postorder(root->left);',
        '    postorder(root->right);',
        '    printf("%d ", root->data);',
        '}'
      ]
    },
    levelorder: {
      title: 'Level-Order Traversal (Breadth-First Queue)',
      complexity: 'Time: O(n) | Aux Space: O(n) queue',
      pseudocode: ['enqueue root; while queue non-empty: dequeue cur, print, enqueue children'],
      lines: [
        'void levelOrder(struct Node *root) {',
        '    if (root == NULL) return;',
        '    Queue *q = createQueue(); enqueue(q, root);',
        '    while (!isEmpty(q)) {',
        '        struct Node *cur = dequeue(q);',
        '        printf("%d ", cur->data);',
        '        if (cur->left) enqueue(q, cur->left);',
        '        if (cur->right) enqueue(q, cur->right);',
        '    }',
        '}'
      ]
    }
  };

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function highlightCLine(rawLine) {
    var escaped = escapeHtml(rawLine);
    // Tokenize comments first
    var commentIdx = escaped.indexOf('/*');
    var codePart = commentIdx >= 0 ? escaped.slice(0, commentIdx) : escaped;
    var commentPart = commentIdx >= 0 ? '<span class="c-com">' + escaped.slice(commentIdx) + '</span>' : '';

    codePart = codePart
      .replace(/\b(struct|int|void|if|else|while|return|sizeof)\b/g, '<span class="c-kw">$1</span>')
      .replace(/\b(NULL|Node)\b/g, '<span class="c-type">$1</span>')
      .replace(/\b(malloc|free|printf|maxInt|height|getBalance|createNode|rightRotate|leftRotate|insertNode|deleteNode|minValueNode|searchRecursive|searchIterative|inorder|preorder|postorder|levelOrder|enqueue|dequeue|isEmpty|createQueue)\b/g, '<span class="c-fn">$1</span>')
      .replace(/\b(-?\d+)\b/g, '<span class="c-num">$1</span>');

    return codePart + commentPart;
  }

  function renderCodeHTML(fnKey, activeLines) {
    var fn = FUNCTIONS[fnKey] || FUNCTIONS.insertNode;
    var activeSet = new Set(activeLines || []);
    return fn.lines.map(function (line, idx) {
      var lineNum = idx + 1;
      var isActive = activeSet.has(lineNum);
      return '<div class="avl-code-line' + (isActive ? ' active' : '') + '">' +
        '<span class="avl-line-num">' + lineNum + '</span>' +
        '<span class="avl-line-text">' + highlightCLine(line) + '</span>' +
        '</div>';
    }).join('');
  }

  function getCompleteCProgram() {
    return [
      '/*',
      ' * Complete Self-Balancing AVL Tree Implementation in C',
      ' * Height Convention: Edges (empty subtree = -1, leaf = 0)',
      ' * Balance Factor: height(left) - height(right) in {-1, 0, +1}',
      ' * Compile: gcc -Wall -Wextra -std=c11 avl_tree.c -o avl_tree',
      ' */',
      '#include <stdio.h>',
      '#include <stdlib.h>',
      '#include <limits.h>',
      '',
      'struct Node {',
      '    int data;',
      '    int height;',
      '    struct Node *left;',
      '    struct Node *right;',
      '};',
      '',
      'int maxInt(int a, int b) {',
      '    return (a > b) ? a : b;',
      '}',
      '',
      'int height(struct Node *n) {',
      '    return n ? n->height : -1;',
      '}',
      '',
      'int getBalance(struct Node *n) {',
      '    return n ? height(n->left) - height(n->right) : 0;',
      '}',
      '',
      'struct Node* createNode(int data) {',
      '    struct Node *node = (struct Node*)malloc(sizeof(struct Node));',
      '    if (!node) {',
      '        fprintf(stderr, "Memory allocation failed\\n");',
      '        exit(EXIT_FAILURE);',
      '    }',
      '    node->data = data;',
      '    node->height = 0;',
      '    node->left = NULL;',
      '    node->right = NULL;',
      '    return node;',
      '}',
      '',
      'struct Node* rightRotate(struct Node *y) {',
      '    struct Node *x = y->left;',
      '    struct Node *T2 = x->right;',
      '    x->right = y;',
      '    y->left = T2;',
      '    y->height = 1 + maxInt(height(y->left), height(y->right));',
      '    x->height = 1 + maxInt(height(x->left), height(x->right));',
      '    return x;',
      '}',
      '',
      'struct Node* leftRotate(struct Node *x) {',
      '    struct Node *y = x->right;',
      '    struct Node *T2 = y->left;',
      '    y->left = x;',
      '    x->right = T2;',
      '    x->height = 1 + maxInt(height(x->left), height(x->right));',
      '    y->height = 1 + maxInt(height(y->left), height(y->right));',
      '    return y;',
      '}',
      '',
      'struct Node* minValueNode(struct Node *node) {',
      '    struct Node *cur = node;',
      '    while (cur && cur->left != NULL)',
      '        cur = cur->left;',
      '    return cur;',
      '}',
      '',
      'struct Node* maxValueNode(struct Node *node) {',
      '    struct Node *cur = node;',
      '    while (cur && cur->right != NULL)',
      '        cur = cur->right;',
      '    return cur;',
      '}',
      '',
      'struct Node* insertNode(struct Node *node, int key) {',
      '    if (node == NULL)',
      '        return createNode(key);',
      '',
      '    if (key < node->data)',
      '        node->left = insertNode(node->left, key);',
      '    else if (key > node->data)',
      '        node->right = insertNode(node->right, key);',
      '    else',
      '        return node; /* Duplicate keys rejected */',
      '',
      '    node->height = 1 + maxInt(height(node->left), height(node->right));',
      '    int bf = getBalance(node);',
      '',
      '    if (bf > 1 && key < node->left->data)',
      '        return rightRotate(node);',
      '    if (bf < -1 && key > node->right->data)',
      '        return leftRotate(node);',
      '    if (bf > 1 && key > node->left->data) {',
      '        node->left = leftRotate(node->left);',
      '        return rightRotate(node);',
      '    }',
      '    if (bf < -1 && key < node->right->data) {',
      '        node->right = rightRotate(node->right);',
      '        return leftRotate(node);',
      '    }',
      '    return node;',
      '}',
      '',
      'struct Node* deleteNode(struct Node *root, int key) {',
      '    if (root == NULL)',
      '        return NULL;',
      '',
      '    if (key < root->data)',
      '        root->left = deleteNode(root->left, key);',
      '    else if (key > root->data)',
      '        root->right = deleteNode(root->right, key);',
      '    else {',
      '        if (root->left == NULL || root->right == NULL) {',
      '            struct Node *temp = root->left ? root->left : root->right;',
      '            free(root);',
      '            return temp;',
      '        } else {',
      '            struct Node *temp = minValueNode(root->right);',
      '            root->data = temp->data;',
      '            root->right = deleteNode(root->right, temp->data);',
      '        }',
      '    }',
      '',
      '    root->height = 1 + maxInt(height(root->left), height(root->right));',
      '    int bf = getBalance(root);',
      '',
      '    if (bf > 1 && getBalance(root->left) >= 0)',
      '        return rightRotate(root);',
      '    if (bf > 1 && getBalance(root->left) < 0) {',
      '        root->left = leftRotate(root->left);',
      '        return rightRotate(root);',
      '    }',
      '    if (bf < -1 && getBalance(root->right) <= 0)',
      '        return leftRotate(root);',
      '    if (bf < -1 && getBalance(root->right) > 0) {',
      '        root->right = rightRotate(root->right);',
      '        return leftRotate(root);',
      '    }',
      '    return root;',
      '}',
      '',
      'struct Node* searchRecursive(struct Node *root, int key) {',
      '    if (root == NULL || root->data == key) return root;',
      '    if (key < root->data) return searchRecursive(root->left, key);',
      '    return searchRecursive(root->right, key);',
      '}',
      '',
      'struct Node* searchIterative(struct Node *root, int key) {',
      '    struct Node *cur = root;',
      '    while (cur != NULL) {',
      '        if (key == cur->data) return cur;',
      '        cur = (key < cur->data) ? cur->left : cur->right;',
      '    }',
      '    return NULL;',
      '}',
      '',
      'void inorder(struct Node *root) {',
      '    if (!root) return;',
      '    inorder(root->left);',
      '    printf("%d(h=%d,bf=%d) ", root->data, root->height, getBalance(root));',
      '    inorder(root->right);',
      '}',
      '',
      'void preorder(struct Node *root) {',
      '    if (!root) return;',
      '    printf("%d ", root->data);',
      '    preorder(root->left);',
      '    preorder(root->right);',
      '}',
      '',
      'void postorder(struct Node *root) {',
      '    if (!root) return;',
      '    postorder(root->left);',
      '    postorder(root->right);',
      '    printf("%d ", root->data);',
      '}',
      '',
      'int validateAVLHelper(struct Node *node, long minB, long maxB, int *valid) {',
      '    if (!node) return -1;',
      '    if (node->data <= minB || node->data >= maxB) *valid = 0;',
      '    int lh = validateAVLHelper(node->left, minB, node->data, valid);',
      '    int rh = validateAVLHelper(node->right, node->data, maxB, valid);',
      '    int expH = 1 + maxInt(lh, rh);',
      '    int bf = lh - rh;',
      '    if (node->height != expH || bf < -1 || bf > 1) *valid = 0;',
      '    return expH;',
      '}',
      '',
      'int isValidAVL(struct Node *root) {',
      '    int valid = 1;',
      '    validateAVLHelper(root, LONG_MIN, LONG_MAX, &valid);',
      '    return valid;',
      '}',
      '',
      'void freeTree(struct Node *root) {',
      '    if (!root) return;',
      '    freeTree(root->left);',
      '    freeTree(root->right);',
      '    free(root);',
      '}',
      '',
      'int main(void) {',
      '    struct Node *root = NULL;',
      '    int choice, val;',
      '    while (1) {',
      '        printf("\\n--- AVL Tree Menu ---\\n");',
      '        printf("1. Insert  2. Delete  3. Search  4. Traversals  5. Validate  0. Exit\\nChoice: ");',
      '        if (scanf("%d", &choice) != 1) break;',
      '        if (choice == 0) break;',
      '        switch (choice) {',
      '            case 1:',
      '                printf("Enter integer to insert: ");',
      '                if (scanf("%d", &val) == 1) root = insertNode(root, val);',
      '                break;',
      '            case 2:',
      '                printf("Enter integer to delete: ");',
      '                if (scanf("%d", &val) == 1) root = deleteNode(root, val);',
      '                break;',
      '            case 3:',
      '                printf("Enter integer to search: ");',
      '                if (scanf("%d", &val) == 1) {',
      '                    struct Node *res = searchIterative(root, val);',
      '                    printf(res ? "Found %d (h=%d, bf=%d)\\n" : "%d not found\\n", val, res ? res->height : -1, res ? getBalance(res) : 0);',
      '                }',
      '                break;',
      '            case 4:',
      '                printf("Inorder:   "); inorder(root); printf("\\n");',
      '                printf("Preorder:  "); preorder(root); printf("\\n");',
      '                printf("Postorder: "); postorder(root); printf("\\n");',
      '                break;',
      '            case 5:',
      '                printf("AVL Valid: %s | Height: %d\\n", isValidAVL(root) ? "YES" : "NO", height(root));',
      '                break;',
      '            default:',
      '                printf("Invalid choice.\\n");',
      '        }',
      '    }',
      '    freeTree(root);',
      '    return 0;',
      '}'
    ].join('\n');
  }

  AVLApp.CCode = {
    FUNCTIONS: FUNCTIONS,
    renderCodeHTML: renderCodeHTML,
    getCompleteCProgram: getCompleteCProgram
  };
})(window);
