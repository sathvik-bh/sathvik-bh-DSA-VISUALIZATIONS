/**
 * Compilable C11 Implementations, Line-Tag Mappings, Pseudocode,
 * and Time/Space Complexity metadata for Binary Tree operations.
 */

export const C_STRUCTS = {
  standard: `struct Node {
    int data;
    struct Node *left;
    struct Node *right;
};

struct Node* createNode(int data) {
    struct Node *n = (struct Node*)malloc(sizeof(struct Node));
    if (!n) return NULL;
    n->data = data;
    n->left = n->right = NULL;
    return n;
}`,

  avl: `struct AVLNode {
    int data;
    struct AVLNode *left;
    struct AVLNode *right;
    int height;
};

int height(struct AVLNode *n) { return n ? n->height : -1; }
int balanceFactor(struct AVLNode *n) {
    return n ? height(n->left) - height(n->right) : 0;
}`,

  rbt: `enum Color { RED, BLACK };

struct RBNode {
    int data;
    enum Color color;
    struct RBNode *left;
    struct RBNode *right;
    struct RBNode *parent;
};`,

  threaded: `struct ThreadedNode {
    int data;
    struct ThreadedNode *left;
    struct ThreadedNode *right;
    int lthread;
    int rthread;
};`,

  expression: `struct ExprNode {
    char token[16];
    int isOp;
    struct ExprNode *left;
    struct ExprNode *right;
};`,

  heap: `#define MAX_HEAP 128

struct BinaryHeap {
    int arr[MAX_HEAP];
    int size;
};
// Parent: (i - 1) / 2 | Left: 2 * i + 1 | Right: 2 * i + 2`,
};

export function getStructKeyForTreeType(type) {
  if (type === 'avl') return 'avl';
  if (type === 'rbt') return 'rbt';
  if (type === 'threaded') return 'threaded';
  if (type === 'expression') return 'expression';
  if (type === 'min-heap' || type === 'max-heap') return 'heap';
  return 'standard';
}

export const C_SNIPPETS = {
  bst_insert: {
    title: 'BST Insert (Iterative Pointer Descent)',
    time: 'Avg O(log n) | Worst O(n)',
    space: 'O(1) auxiliary',
    pseudocode: [
      'If root is NULL: allocate root and return',
      'Set curr = root, parent = NULL',
      'While curr != NULL:',
      '  parent = curr',
      '  If key < curr.data: curr = curr.left',
      '  Else if key > curr.data: curr = curr.right',
      '  Else: reject duplicate and return',
      'Allocate new node and attach to parent.left or parent.right',
    ],
    lines: [
      { text: 'struct Node* insertBST(struct Node *root, int key) {', tag: '' },
      { text: '    struct Node *newNode = createNode(key);', tag: 'alloc_root' },
      { text: '    if (root == NULL) return newNode;', tag: 'alloc_root' },
      { text: '    struct Node *curr = root, *parent = NULL;', tag: '' },
      { text: '    while (curr != NULL) {', tag: '' },
      { text: '        parent = curr;', tag: '' },
      { text: '        if (key < curr->data) curr = curr->left;', tag: 'go_left' },
      { text: '        else if (key > curr->data) curr = curr->right;', tag: 'go_right' },
      { text: '        else { free(newNode); return root; }', tag: 'dup' },
      { text: '    }', tag: '' },
      { text: '    if (key < parent->data) parent->left = newNode;', tag: 'attach' },
      { text: '    else parent->right = newNode;', tag: 'attach' },
      { text: '    return root;', tag: 'done' },
      { text: '}', tag: '' },
    ],
  },

  bst_search: {
    title: 'BST Search',
    time: 'Avg O(log n) | Worst O(n)',
    space: 'O(1) auxiliary',
    pseudocode: [
      'Start curr at root',
      'While curr != NULL:',
      '  If key == curr.data: return curr',
      '  If key < curr.data: curr = curr.left',
      '  Else: curr = curr.right',
      'Return NULL (not found)',
    ],
    lines: [
      { text: 'struct Node* searchBST(struct Node *root, int key) {', tag: 'empty' },
      { text: '    struct Node *curr = root;', tag: '' },
      { text: '    while (curr != NULL) {', tag: '' },
      { text: '        if (key == curr->data) return curr;', tag: 'found,return_found' },
      { text: '        if (key < curr->data)', tag: 'go_left' },
      { text: '            curr = curr->left;', tag: 'go_left' },
      { text: '        else', tag: 'go_right' },
      { text: '            curr = curr->right;', tag: 'go_right' },
      { text: '    }', tag: '' },
      { text: '    return NULL;', tag: 'not_found' },
      { text: '}', tag: '' },
    ],
  },

  bst_delete: {
    title: 'BST Delete (All 3 Cases + free)',
    time: 'Avg O(log n) | Worst O(n)',
    space: 'O(h) recursion stack',
    pseudocode: [
      'Locate node matching key in BST',
      'Case 1 (Leaf): free node and return NULL',
      'Case 2 (One Child): save non-NULL child, free node, return child',
      'Case 3 (Two Children): find inorder successor in right subtree',
      'Copy successor data into node, recursively delete successor',
    ],
    lines: [
      { text: 'struct Node* deleteBST(struct Node *root, int key) {', tag: '' },
      { text: '    if (root == NULL) return NULL;', tag: '' },
      { text: '    if (key < root->data) root->left = deleteBST(root->left, key);', tag: 'search_left' },
      { text: '    else if (key > root->data) root->right = deleteBST(root->right, key);', tag: 'search_right' },
      { text: '    else {', tag: '' },
      { text: '        if (!root->left && !root->right) { free(root); return NULL; }', tag: 'case_leaf,free_node' },
      { text: '        if (!root->left || !root->right) {', tag: 'case_one_child' },
      { text: '            struct Node *tmp = root->left ? root->left : root->right;', tag: 'case_one_child' },
      { text: '            free(root); return tmp;', tag: 'free_node' },
      { text: '        }', tag: '' },
      { text: '        struct Node *succ = root->right;', tag: 'case_two_children,find_successor' },
      { text: '        while (succ->left != NULL) succ = succ->left;', tag: 'find_successor' },
      { text: '        root->data = succ->data;', tag: 'copy_successor' },
      { text: '        root->right = deleteBST(root->right, succ->data);', tag: 'free_successor' },
      { text: '    }', tag: '' },
      { text: '    return root;', tag: '' },
      { text: '}', tag: '' },
    ],
  },

  avl_insert: {
    title: 'AVL Insert & 4-Case Rebalancing',
    time: 'O(log n) worst-case',
    space: 'O(log n) recursion stack',
    pseudocode: [
      'Perform standard BST recursive insertion',
      'Update node height = 1 + max(h(left), h(right))',
      'Compute Balance Factor BF = h(left) - h(right)',
      'If BF > 1 and key < left.data -> LL Right Rotation',
      'If BF < -1 and key > right.data -> RR Left Rotation',
      'If BF > 1 and key > left.data -> LR (Left then Right)',
      'If BF < -1 and key < right.data -> RL (Right then Left)',
    ],
    lines: [
      { text: 'struct AVLNode* insertAVL(struct AVLNode *node, int key) {', tag: '' },
      { text: '    if (!node) return createAVLNode(key);', tag: 'alloc_root,attach' },
      { text: '    if (key < node->data) node->left = insertAVL(node->left, key);', tag: 'go_left' },
      { text: '    else if (key > node->data) node->right = insertAVL(node->right, key);', tag: 'go_right' },
      { text: '    else return node;', tag: '' },
      { text: '    node->height = 1 + max(height(node->left), height(node->right));', tag: 'rebalanced' },
      { text: '    int bf = balanceFactor(node);', tag: '' },
      { text: '    if (bf > 1 && key < node->left->data) return rightRotate(node);', tag: 'case_ll' },
      { text: '    if (bf < -1 && key > node->right->data) return leftRotate(node);', tag: 'case_rr' },
      { text: '    if (bf > 1 && key > node->left->data) {', tag: 'case_lr,lr_step1' },
      { text: '        node->left = leftRotate(node->left); return rightRotate(node);', tag: 'lr_step1,rebalanced' },
      { text: '    }', tag: '' },
      { text: '    if (bf < -1 && key < node->right->data) {', tag: 'case_rl,rl_step1' },
      { text: '        node->right = rightRotate(node->right); return leftRotate(node);', tag: 'rl_step1,rebalanced' },
      { text: '    }', tag: '' },
      { text: '    return node;', tag: 'done' },
      { text: '}', tag: '' },
    ],
  },

  avl_delete: {
    title: 'AVL Delete & Rebalance',
    time: 'O(log n) worst-case',
    space: 'O(log n) recursion stack',
    pseudocode: [
      'Delete node as in standard BST (leaf, 1 child, or inorder successor)',
      'Update ancestor height while unwinding recursion',
      'Recompute BF; apply LL, RR, LR, or RL if |BF| > 1',
    ],
    lines: [
      { text: 'struct AVLNode* deleteAVL(struct AVLNode *root, int key) {', tag: '' },
      { text: '    if (!root) return NULL;', tag: '' },
      { text: '    if (key < root->data) root->left = deleteAVL(root->left, key);', tag: 'search_left' },
      { text: '    else if (key > root->data) root->right = deleteAVL(root->right, key);', tag: 'search_right' },
      { text: '    else {', tag: 'found' },
      { text: '        if (!root->left || !root->right) {', tag: 'free_node' },
      { text: '            struct AVLNode *tmp = root->left ? root->left : root->right;', tag: 'free_node' },
      { text: '            free(root); return tmp;', tag: 'free_node' },
      { text: '        }', tag: '' },
      { text: '        struct AVLNode *succ = minValueNode(root->right);', tag: 'copy_successor' },
      { text: '        root->data = succ->data;', tag: 'copy_successor' },
      { text: '        root->right = deleteAVL(root->right, succ->data);', tag: '' },
      { text: '    }', tag: '' },
      { text: '    root->height = 1 + max(height(root->left), height(root->right));', tag: 'rebalanced' },
      { text: '    int bf = balanceFactor(root);', tag: '' },
      { text: '    if (bf > 1 && balanceFactor(root->left) >= 0) return rightRotate(root);', tag: 'case_ll' },
      { text: '    if (bf > 1 && balanceFactor(root->left) < 0) { root->left = leftRotate(root->left); return rightRotate(root); }', tag: 'case_lr' },
      { text: '    if (bf < -1 && balanceFactor(root->right) <= 0) return leftRotate(root);', tag: 'case_rr' },
      { text: '    if (bf < -1 && balanceFactor(root->right) > 0) { root->right = rightRotate(root->right); return leftRotate(root); }', tag: 'case_rl' },
      { text: '    return root;', tag: 'done' },
      { text: '}', tag: '' },
    ],
  },

  rbt_insert: {
    title: 'Red-Black Insert & Fixup',
    time: 'O(log n) worst-case',
    space: 'O(1) iterative fixup',
    pseudocode: [
      'Insert new node z as RED via BST descent',
      'While z.parent is RED:',
      '  If uncle is RED: recolor parent & uncle BLACK, grandparent RED, z = gp',
      '  Else if z is inner child (triangle): rotate parent toward outer side',
      '  Recolor parent BLACK, grandparent RED, rotate grandparent',
      'Set root.color = BLACK',
    ],
    lines: [
      { text: 'void rbInsertFixup(struct RBNode **root, struct RBNode *z) {', tag: 'insert_node' },
      { text: '    while (z != *root && z->parent->color == RED) {', tag: '' },
      { text: '        struct RBNode *p = z->parent, *gp = p->parent;', tag: '' },
      { text: '        struct RBNode *uncle = (p == gp->left) ? gp->right : gp->left;', tag: '' },
      { text: '        if (uncle && uncle->color == RED) {', tag: 'case1_uncle_red' },
      { text: '            p->color = BLACK; uncle->color = BLACK;', tag: 'case1_uncle_red,recolor_done' },
      { text: '            gp->color = RED; z = gp;', tag: 'recolor_done' },
      { text: '        } else {', tag: '' },
      { text: '            if ((p == gp->left && z == p->right) || (p == gp->right && z == p->left)) {', tag: 'case2_rotate' },
      { text: '                z = p; (p == gp->left) ? leftRotate(root, z) : rightRotate(root, z);', tag: 'case2_rotate' },
      { text: '            }', tag: '' },
      { text: '            z->parent->color = BLACK; gp->color = RED;', tag: 'case3_rotate' },
      { text: '            (z->parent == gp->left) ? rightRotate(root, gp) : leftRotate(root, gp);', tag: 'case3_rotate,rotate_done' },
      { text: '        }', tag: '' },
      { text: '    }', tag: '' },
      { text: '    (*root)->color = BLACK;', tag: 'fix_root,done' },
      { text: '}', tag: '' },
    ],
  },

  rbt_delete: {
    title: 'Red-Black Delete & Double-Black Fixup',
    time: 'O(log n) worst-case',
    space: 'O(1) iterative fixup',
    pseudocode: [
      'Transplant deleted node (or inorder successor); record removed color',
      'If removed color was BLACK: resolve double-black x via Cases 1–4:',
      '  Case 1: Red sibling -> recolor & rotate parent',
      '  Case 2: Black sibling + 2 black children -> recolor sibling RED, move x up',
      '  Case 3: Black sibling + red near child -> rotate sibling',
      '  Case 4: Black sibling + red far child -> recolor & rotate parent',
    ],
    lines: [
      { text: 'void rbDeleteFixup(struct RBNode **root, struct RBNode *x, struct RBNode *p) {', tag: 'transplant' },
      { text: '    while (x != *root && (!x || x->color == BLACK)) {', tag: '' },
      { text: '        struct RBNode *w = (x == p->left) ? p->right : p->left;', tag: '' },
      { text: '        if (w && w->color == RED) {', tag: 'del_case1' },
      { text: '            w->color = BLACK; p->color = RED;', tag: 'del_case1' },
      { text: '            (x == p->left) ? leftRotate(root, p) : rightRotate(root, p);', tag: 'del_case1' },
      { text: '        }', tag: '' },
      { text: '        if (isBlack(w->left) && isBlack(w->right)) {', tag: 'del_case2' },
      { text: '            w->color = RED; x = p; p = x ? x->parent : NULL;', tag: 'del_case2' },
      { text: '        } else {', tag: '' },
      { text: '            if (farChildIsBlack(w, x == p->left)) { rotateNear(root, w); }', tag: 'del_case3' },
      { text: '            w->color = p->color; p->color = BLACK; setFarBlack(w);', tag: 'del_case4' },
      { text: '            (x == p->left) ? leftRotate(root, p) : rightRotate(root, p);', tag: 'del_case4' },
      { text: '            x = *root;', tag: '' },
      { text: '        }', tag: '' },
      { text: '    }', tag: '' },
      { text: '    if (x) x->color = BLACK;', tag: 'done' },
      { text: '}', tag: '' },
    ],
  },

  heap_insert: {
    title: 'Binary Heap Insert (Sift-Up)',
    time: 'O(log n)',
    space: 'O(1)',
    pseudocode: [
      'Append key at arr[size], increment size',
      'While i > 0 and violates heap order with parent (i-1)/2:',
      '  Swap arr[i] and arr[(i-1)/2]',
      '  Set i = (i-1)/2',
    ],
    lines: [
      { text: 'void heapInsert(struct BinaryHeap *h, int key, int isMin) {', tag: '' },
      { text: '    int i = h->size++;', tag: 'append' },
      { text: '    h->arr[i] = key;', tag: 'append' },
      { text: '    while (i > 0) {', tag: '' },
      { text: '        int p = (i - 1) / 2;', tag: 'compare_parent' },
      { text: '        int viol = isMin ? (h->arr[i] < h->arr[p]) : (h->arr[i] > h->arr[p]);', tag: 'compare_parent' },
      { text: '        if (!viol) break;', tag: 'compare_parent' },
      { text: '        swap(&h->arr[i], &h->arr[p]);', tag: 'swap_up' },
      { text: '        i = p;', tag: 'swap_up' },
      { text: '    }', tag: '' },
      { text: '}', tag: 'done' },
    ],
  },

  heap_extract: {
    title: 'Binary Heap Extract Root (Sift-Down)',
    time: 'O(log n)',
    space: 'O(1)',
    pseudocode: [
      'Save root = arr[0]',
      'Move arr[size - 1] to arr[0] and decrement size',
      'Sift-down from index 0 comparing left (2i+1) & right (2i+2)',
    ],
    lines: [
      { text: 'int extractRoot(struct BinaryHeap *h, int isMin) {', tag: '' },
      { text: '    int root = h->arr[0];', tag: 'peek_root' },
      { text: '    h->arr[0] = h->arr[--h->size];', tag: 'move_last' },
      { text: '    int i = 0;', tag: '' },
      { text: '    while (1) {', tag: '' },
      { text: '        int l = 2 * i + 1, r = 2 * i + 2, best = i;', tag: '' },
      { text: '        if (l < h->size && cmp(h->arr[l], h->arr[best], isMin)) best = l;', tag: 'sift_done' },
      { text: '        if (r < h->size && cmp(h->arr[r], h->arr[best], isMin)) best = r;', tag: 'sift_done' },
      { text: '        if (best == i) break;', tag: 'sift_done' },
      { text: '        swap(&h->arr[i], &h->arr[best]);', tag: 'swap_down' },
      { text: '        i = best;', tag: 'swap_down' },
      { text: '    }', tag: '' },
      { text: '    return root;', tag: 'done' },
      { text: '}', tag: '' },
    ],
  },

  heap_build: {
    title: 'Floyd’s Bottom-Up Build Heap',
    time: 'O(n) tight bound',
    space: 'O(1) in-place',
    pseudocode: [
      'For i = floor(n/2) - 1 down to 0:',
      '  heapify(arr, n, i) (sift-down)',
    ],
    lines: [
      { text: 'void buildHeap(int arr[], int n, int isMin) {', tag: '' },
      { text: '    for (int i = n / 2 - 1; i >= 0; i--) {', tag: 'start_build' },
      { text: '        heapify(arr, n, i, isMin);', tag: 'swap_down,heapify_ok' },
      { text: '    }', tag: '' },
      { text: '}', tag: 'done' },
    ],
  },

  heap_sort: {
    title: 'In-Place Heap Sort',
    time: 'O(n log n) worst-case',
    space: 'O(1) auxiliary',
    pseudocode: [
      'Build valid heap over arr[0..n-1]',
      'For end = n - 1 down to 1:',
      '  Swap arr[0] and arr[end]',
      '  Heapify(arr, end, 0)',
    ],
    lines: [
      { text: 'void heapSort(int arr[], int n, int isMin) {', tag: '' },
      { text: '    buildHeap(arr, n, isMin);', tag: 'start_sort' },
      { text: '    for (int end = n - 1; end > 0; end--) {', tag: '' },
      { text: '        swap(&arr[0], &arr[end]);', tag: 'swap_root_end,locked' },
      { text: '        heapify(arr, end, 0, isMin);', tag: 'sift_down' },
      { text: '    }', tag: '' },
      { text: '}', tag: 'done' },
    ],
  },

  inorder: {
    title: 'Recursive Inorder Traversal (L -> Root -> R)',
    time: 'O(n)',
    space: 'O(h) call stack',
    pseudocode: ['inorder(node.left)', 'visit(node)', 'inorder(node.right)'],
    lines: [
      { text: 'void inorder(struct Node *root) {', tag: 'enter' },
      { text: '    if (root == NULL) return;', tag: 'enter' },
      { text: '    inorder(root->left);', tag: '' },
      { text: '    printf("%d ", root->data);', tag: 'visit' },
      { text: '    inorder(root->right);', tag: '' },
      { text: '}', tag: 'return,done' },
    ],
  },

  preorder: {
    title: 'Recursive Preorder Traversal (Root -> L -> R)',
    time: 'O(n)',
    space: 'O(h) call stack',
    pseudocode: ['visit(node)', 'preorder(node.left)', 'preorder(node.right)'],
    lines: [
      { text: 'void preorder(struct Node *root) {', tag: 'enter' },
      { text: '    if (root == NULL) return;', tag: 'enter' },
      { text: '    printf("%d ", root->data);', tag: 'visit' },
      { text: '    preorder(root->left);', tag: '' },
      { text: '    preorder(root->right);', tag: '' },
      { text: '}', tag: 'return,done' },
    ],
  },

  postorder: {
    title: 'Recursive Postorder Traversal (L -> R -> Root)',
    time: 'O(n)',
    space: 'O(h) call stack',
    pseudocode: ['postorder(node.left)', 'postorder(node.right)', 'visit(node)'],
    lines: [
      { text: 'void postorder(struct Node *root) {', tag: 'enter' },
      { text: '    if (root == NULL) return;', tag: 'enter' },
      { text: '    postorder(root->left);', tag: '' },
      { text: '    postorder(root->right);', tag: '' },
      { text: '    printf("%d ", root->data);', tag: 'visit' },
      { text: '}', tag: 'return,done' },
    ],
  },

  inorder_iter: {
    title: 'Iterative Inorder Traversal (Explicit Stack)',
    time: 'O(n)',
    space: 'O(h) explicit stack',
    pseudocode: ['While curr != NULL or stack not empty:', '  Push left spine', '  Pop curr, visit curr', '  curr = curr.right'],
    lines: [
      { text: 'void inorderIterative(struct Node *root) {', tag: '' },
      { text: '    struct Node *stack[128], *curr = root;', tag: '' },
      { text: '    int top = -1;', tag: '' },
      { text: '    while (curr != NULL || top >= 0) {', tag: '' },
      { text: '        while (curr != NULL) { stack[++top] = curr; curr = curr->left; }', tag: 'push_left' },
      { text: '        curr = stack[top--];', tag: 'visit' },
      { text: '        printf("%d ", curr->data);', tag: 'visit' },
      { text: '        curr = curr->right;', tag: '' },
      { text: '    }', tag: '' },
      { text: '}', tag: 'done' },
    ],
  },

  preorder_iter: {
    title: 'Iterative Preorder Traversal (Explicit Stack)',
    time: 'O(n)',
    space: 'O(h) explicit stack',
    pseudocode: ['Push root', 'While stack not empty:', '  Pop curr, visit curr', '  Push right child, then left child'],
    lines: [
      { text: 'void preorderIterative(struct Node *root) {', tag: '' },
      { text: '    if (!root) return;', tag: '' },
      { text: '    struct Node *stack[128]; int top = -1;', tag: '' },
      { text: '    stack[++top] = root;', tag: 'init_stack' },
      { text: '    while (top >= 0) {', tag: '' },
      { text: '        struct Node *curr = stack[top--];', tag: 'visit' },
      { text: '        printf("%d ", curr->data);', tag: 'visit' },
      { text: '        if (curr->right) stack[++top] = curr->right;', tag: 'push_right' },
      { text: '        if (curr->left) stack[++top] = curr->left;', tag: 'push_left' },
      { text: '    }', tag: '' },
      { text: '}', tag: 'done' },
    ],
  },

  postorder_iter: {
    title: 'Iterative Postorder Traversal (Explicit Stack)',
    time: 'O(n)',
    space: 'O(h) explicit stack',
    pseudocode: ['Push left path', 'Peek top: if unvisited right child exists, descend right', 'Else pop, visit, update lastVisited'],
    lines: [
      { text: 'void postorderIterative(struct Node *root) {', tag: '' },
      { text: '    struct Node *st[128], *curr = root, *last = NULL; int top = -1;', tag: '' },
      { text: '    while (curr || top >= 0) {', tag: '' },
      { text: '        if (curr) { st[++top] = curr; curr = curr->left; }', tag: 'push_left' },
      { text: '        else {', tag: '' },
      { text: '            struct Node *peek = st[top];', tag: '' },
      { text: '            if (peek->right && last != peek->right) curr = peek->right;', tag: 'go_right' },
      { text: '            else { printf("%d ", peek->data); last = st[top--]; }', tag: 'visit' },
      { text: '        }', tag: '' },
      { text: '    }', tag: '' },
      { text: '}', tag: 'done' },
    ],
  },

  level_order: {
    title: 'Level Order Traversal (BFS Queue)',
    time: 'O(n)',
    space: 'O(w) queue (up to n/2)',
    pseudocode: ['Enqueue root', 'While queue not empty:', '  Dequeue curr and visit', '  Enqueue left and right children if non-NULL'],
    lines: [
      { text: 'void levelOrder(struct Node *root) {', tag: '' },
      { text: '    if (!root) return;', tag: '' },
      { text: '    struct Node *q[128]; int front = 0, rear = 0;', tag: '' },
      { text: '    q[rear++] = root;', tag: 'init_queue' },
      { text: '    while (front < rear) {', tag: '' },
      { text: '        struct Node *curr = q[front++];', tag: 'dequeue' },
      { text: '        printf("%d ", curr->data);', tag: 'dequeue' },
      { text: '        if (curr->left) q[rear++] = curr->left;', tag: 'enq_left' },
      { text: '        if (curr->right) q[rear++] = curr->right;', tag: 'enq_right' },
      { text: '    }', tag: '' },
      { text: '}', tag: 'done' },
    ],
  },

  reverse_level: {
    title: 'Reverse Level Order (Queue + Stack)',
    time: 'O(n)',
    space: 'O(n)',
    pseudocode: ['Enqueue root', 'Dequeue curr, push onto stack, enqueue right then left', 'Pop and print entire stack'],
    lines: [
      { text: 'void reverseLevelOrder(struct Node *root) {', tag: '' },
      { text: '    if (!root) return;', tag: '' },
      { text: '    struct Node *q[128], *st[128]; int f = 0, r = 0, top = -1;', tag: '' },
      { text: '    q[r++] = root;', tag: 'init_queue' },
      { text: '    while (f < r) {', tag: '' },
      { text: '        struct Node *c = q[f++]; st[++top] = c;', tag: 'push_stack' },
      { text: '        if (c->right) q[r++] = c->right;', tag: 'push_stack' },
      { text: '        if (c->left) q[r++] = c->left;', tag: 'push_stack' },
      { text: '    }', tag: '' },
      { text: '    while (top >= 0) printf("%d ", st[top--]->data);', tag: 'pop_visit' },
      { text: '}', tag: 'done' },
    ],
  },

  zigzag_level: {
    title: 'Zigzag (Spiral) Level Order Traversal',
    time: 'O(n)',
    space: 'O(w)',
    pseudocode: ['BFS level by level using queue', 'Alternate left-to-right and right-to-left emission per level'],
    lines: [
      { text: 'void zigzagOrder(struct Node *root) {', tag: '' },
      { text: '    if (!root) return;', tag: '' },
      { text: '    struct Node *q[128]; int f = 0, r = 0, ltr = 1;', tag: '' },
      { text: '    q[r++] = root;', tag: '' },
      { text: '    while (f < r) {', tag: '' },
      { text: '        int sz = r - f; int row[128];', tag: '' },
      { text: '        for (int i = 0; i < sz; i++) {', tag: '' },
      { text: '            struct Node *c = q[f++];', tag: 'visit' },
      { text: '            row[ltr ? i : sz - 1 - i] = c->data;', tag: 'visit' },
      { text: '            if (c->left) q[r++] = c->left;', tag: '' },
      { text: '            if (c->right) q[r++] = c->right;', tag: '' },
      { text: '        }', tag: '' },
      { text: '        for (int i = 0; i < sz; i++) printf("%d ", row[i]);', tag: 'visit' },
      { text: '        ltr = !ltr;', tag: '' },
      { text: '    }', tag: '' },
      { text: '}', tag: 'done' },
    ],
  },

  threaded_inorder: {
    title: 'Threaded Binary Tree Inorder (Stackless)',
    time: 'O(n)',
    space: 'O(1) auxiliary (no stack!)',
    pseudocode: ['curr = leftmost(root)', 'While curr != NULL:', '  visit(curr)', '  If curr.rthread: curr = curr.right (follow successor thread)', '  Else: curr = leftmost(curr.right)'],
    lines: [
      { text: 'struct ThreadedNode* leftmost(struct ThreadedNode *n) {', tag: 'leftmost' },
      { text: '    while (n && !n->lthread && n->left) n = n->left;', tag: 'leftmost' },
      { text: '    return n;', tag: '' },
      { text: '}', tag: '' },
      { text: 'void threadedInorder(struct ThreadedNode *root) {', tag: '' },
      { text: '    struct ThreadedNode *curr = leftmost(root);', tag: '' },
      { text: '    while (curr != NULL) {', tag: '' },
      { text: '        printf("%d ", curr->data);', tag: 'visit' },
      { text: '        if (curr->rthread) curr = curr->right;', tag: 'follow_thread' },
      { text: '        else curr = leftmost(curr->right);', tag: 'leftmost' },
      { text: '    }', tag: '' },
      { text: '}', tag: 'done' },
    ],
  },

  expr_build: {
    title: 'Expression Tree Construction (Postfix Stack)',
    time: 'O(n)',
    space: 'O(n) stack',
    pseudocode: ['Scan tokens left-to-right', 'Operand -> allocate leaf and push onto stack', 'Operator -> pop right, pop left, attach children, push root'],
    lines: [
      { text: 'struct ExprNode* buildFromPostfix(char *tokens[], int n) {', tag: '' },
      { text: '    struct ExprNode *st[128]; int top = -1;', tag: '' },
      { text: '    for (int i = 0; i < n; i++) {', tag: '' },
      { text: '        if (!isOperator(tokens[i])) {', tag: 'push_operand' },
      { text: '            st[++top] = createExprNode(tokens[i], 0);', tag: 'push_operand' },
      { text: '        } else {', tag: 'build_operator' },
      { text: '            struct ExprNode *op = createExprNode(tokens[i], 1);', tag: 'build_operator' },
      { text: '            op->right = st[top--]; op->left = st[top--];', tag: 'build_operator' },
      { text: '            st[++top] = op;', tag: 'build_operator' },
      { text: '        }', tag: '' },
      { text: '    }', tag: '' },
      { text: '    return st[top];', tag: 'done' },
      { text: '}', tag: '' },
    ],
  },

  expr_eval: {
    title: 'Expression Tree Bottom-Up Evaluation',
    time: 'O(n)',
    space: 'O(h) call stack',
    pseudocode: ['If leaf -> return numeric operand value', 'Recursively evaluate left & right subtrees', 'Apply root operator (checking divisor != 0)'],
    lines: [
      { text: 'double evalExpr(struct ExprNode *root) {', tag: '' },
      { text: '    if (!root->left && !root->right) return atof(root->token);', tag: 'eval_leaf' },
      { text: '    double L = evalExpr(root->left);', tag: 'eval_op' },
      { text: '    double R = evalExpr(root->right);', tag: 'eval_op' },
      { text: '    if (root->token[0] == \'+\') return L + R;', tag: 'eval_op' },
      { text: '    if (root->token[0] == \'-\') return L - R;', tag: 'eval_op' },
      { text: '    if (root->token[0] == \'*\') return L * R;', tag: 'eval_op' },
      { text: '    if (root->token[0] == \'/\') { if (R == 0) exit(1); return L / R; }', tag: 'div_zero,eval_op' },
      { text: '    return pow(L, R);', tag: 'eval_op' },
      { text: '}', tag: '' },
    ],
  },

  struct_insert: {
    title: 'Level-Order Binary Tree Insertion',
    time: 'O(n)',
    space: 'O(w) queue',
    pseudocode: ['If root == NULL: return new node', 'BFS queue from root', 'Attach to first NULL left or right child slot'],
    lines: [
      { text: 'struct Node* insertLevelOrder(struct Node *root, int key) {', tag: '' },
      { text: '    struct Node *newNode = createNode(key);', tag: 'alloc_root' },
      { text: '    if (!root) return newNode;', tag: 'alloc_root' },
      { text: '    struct Node *q[128]; int f = 0, r = 0; q[r++] = root;', tag: '' },
      { text: '    while (f < r) {', tag: '' },
      { text: '        struct Node *c = q[f++];', tag: 'visit' },
      { text: '        if (!c->left) { c->left = newNode; return root; }', tag: 'attach_child,check_null' },
      { text: '        q[r++] = c->left;', tag: '' },
      { text: '        if (!c->right) { c->right = newNode; return root; }', tag: 'attach_child,check_null' },
      { text: '        q[r++] = c->right;', tag: '' },
      { text: '    }', tag: '' },
      { text: '    return root;', tag: '' },
      { text: '}', tag: '' },
    ],
  },

  struct_delete: {
    title: 'Binary Tree Delete (Deepest Rightmost Replacement)',
    time: 'O(n)',
    space: 'O(w) queue',
    pseudocode: ['Locate target node and deepest rightmost node via BFS', 'Copy deepest node data into target', 'Unlink and free deepest node'],
    lines: [
      { text: 'struct Node* deleteBinaryTree(struct Node *root, int key) {', tag: '' },
      { text: '    if (!root) return NULL;', tag: '' },
      { text: '    /* BFS to locate target and deepest rightmost node */', tag: 'find_target' },
      { text: '    if (target && deepest) {', tag: 'replace_last' },
      { text: '        target->data = deepest->data;', tag: 'replace_last' },
      { text: '        unlinkAndFree(root, deepest);', tag: 'free_node' },
      { text: '    }', tag: '' },
      { text: '    return root;', tag: '' },
      { text: '}', tag: '' },
    ],
  },

  reconstruct: {
    title: 'Reconstruct Binary Tree (Inorder + Preorder)',
    time: 'O(n) with index map / O(n^2) scan',
    space: 'O(h) recursion stack',
    pseudocode: ['Pick next root from Preorder', 'Find root index in Inorder to split Left & Right slices', 'Recursively construct left and right subtrees'],
    lines: [
      { text: 'struct Node* buildTree(int in[], int pre[], int inS, int inE, int *preIdx) {', tag: '' },
      { text: '    if (inS > inE) return NULL;', tag: '' },
      { text: '    struct Node *root = createNode(pre[(*preIdx)++]);', tag: 'pick_root,init_root' },
      { text: '    int idx = findIndex(in, inS, inE, root->data);', tag: 'pick_root' },
      { text: '    root->left  = buildTree(in, pre, inS, idx - 1, preIdx);', tag: 'attach_left' },
      { text: '    root->right = buildTree(in, pre, idx + 1, inE, preIdx);', tag: 'attach_right' },
      { text: '    return root;', tag: 'done' },
      { text: '}', tag: '' },
    ],
  },
};

export function resolveSnippetKey(treeType, opKey) {
  if (opKey === 'reconstruct') return 'reconstruct';
  if (opKey === 'expr_build') return 'expr_build';
  if (opKey === 'expr_eval' || opKey === 'evaluate') return 'expr_eval';
  if (opKey === 'threaded_inorder') return 'threaded_inorder';
  if (['inorder', 'preorder', 'postorder'].includes(opKey)) return opKey;
  if (['inorder_iter', 'preorder_iter', 'postorder_iter'].includes(opKey)) return opKey;
  if (opKey === 'level') return 'level_order';
  if (opKey === 'reverse-level') return 'reverse_level';
  if (opKey === 'zigzag') return 'zigzag_level';

  if (treeType === 'avl') return opKey === 'delete' ? 'avl_delete' : opKey === 'search' ? 'bst_search' : 'avl_insert';
  if (treeType === 'rbt') return opKey === 'delete' ? 'rbt_delete' : opKey === 'search' ? 'bst_search' : 'rbt_insert';
  if (treeType === 'bst' || treeType === 'threaded') {
    if (opKey === 'delete') return 'bst_delete';
    if (opKey === 'search') return 'bst_search';
    return 'bst_insert';
  }
  if (treeType === 'min-heap' || treeType === 'max-heap') {
    if (opKey === 'extractRoot') return 'heap_extract';
    if (opKey === 'buildHeap') return 'heap_build';
    if (opKey === 'heapSort') return 'heap_sort';
    return 'heap_insert';
  }
  if (opKey === 'delete') return 'struct_delete';
  return 'struct_insert';
}
