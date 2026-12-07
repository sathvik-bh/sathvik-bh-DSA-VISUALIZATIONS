# AVL Tree Visualizer — Interactive Self-Balancing BST Learning Platform

A standalone, mathematically accurate, 3D-styled interactive **AVL Tree Visualizer** built with Vanilla HTML, CSS, and modular JavaScript. Designed for direct `file://` execution, GitHub Pages hosting, and engineering college demonstrations.

## Features

- **Interactive 2D / 3D-Style Tree Canvas**: Radial spherical node shading, specular highlights, smooth layout interpolation during rotations, animated curved rotation arrows, `T2` intermediate subtree badges, pan, zoom, fit-to-screen, reset view, and full-screen mode.
- **Step-by-Step Insertion & Deletion Visualization**: Traces every comparison, recursive call-stack frame, edge-based height update (`NULL = -1`, `leaf = 0`), balance factor calculation (`BF = h(left) - h(right)`), imbalance detection, and rotation fix.
- **Dedicated Rotation Studio**: Independent replayable demos for **LL** (`30, 20, 10`), **RR** (`10, 20, 30`), **LR** (`30, 10, 20`), **RL** (`10, 30, 20`), plus **Nonempty `T1–T4` Subtree** examples illustrating intermediate subtree preservation.
- **Complete AVL Deletion**: Supports 0-child, 1-child, and 2-child deletion (Inorder Successor or Predecessor), `BF(child) == 0` cases, and multi-rotation ancestor unwinding.
- **Search & Traversals**: Recursive and iterative search with dimmed irrelevant branches and `NULL` termination; Inorder, Preorder, Postorder, and Level-order traversals with FIFO queue & call-stack visualization.
- **Balance Factor Laboratory**: Inspect any node's left/right subtree heights and test diagnostic valid/invalid trees (valid BST vs. height-balanced vs. valid AVL).
- **Ordinary BST vs. AVL Comparison**: Side-by-side trees on identical inputs (default `10..70`), search comparison, and live operation-count bar charts.
- **Rotation Decision Simulator & Challenge Arena**: Beginner, Intermediate, and Advanced interactive drills with score tracking, hints, and animated solutions.
- **Synchronized Live C Code & Memory Inspector**: Syntax-highlighted C code using `struct Node { int data; int height; struct Node *left; struct Node *right; }`, active-line tracking, simulated heap addresses, pointer reassignments, and downloadable compilable `avl_tree.c`.
- **17-Slide College Presentation Mode**: Full-screen projector-friendly guided deck with auto-loaded rotation & deletion animations and synchronized C code.
- **Import / Export**: Validated JSON import/export, PNG export, SVG export, Undo/Redo, and operation history.

## Supported Algorithms

- Node creation, Insertion, Deletion (Leaf / 1-Child / 2-Child), Search (Recursive & Iterative)
- Left Rotation, Right Rotation, Left-Right Double Rotation, Right-Left Double Rotation
- Edge-based Height & Balance Factor calculation
- Inorder, Preorder, Postorder, Level-Order Traversals
- Minimum, Maximum, Node Depth, Total/Leaf/Internal Counts, Inorder Successor & Predecessor, LCA, Kth Smallest/Largest, Range Search, Full AVL Validation

## AVL Tree Fundamentals & Rotations

An **AVL Tree** (Adelson-Velsky & Landis, 1962) is a self-balancing Binary Search Tree where every node satisfies:

```
Balance Factor (BF) = height(left) - height(right)   ∈ {-1, 0, +1}
height(NULL) = -1,   height(leaf) = 0
```

| Case | Condition | Fix | Primitive Rotations |
| --- | --- | --- | --- |
| **LL** | `BF(node) > +1` and `BF(node->left) >= 0` | Single Right Rotation on `node` | 1 |
| **RR** | `BF(node) < -1` and `BF(node->right) <= 0` | Single Left Rotation on `node` | 1 |
| **LR** | `BF(node) > +1` and `BF(node->left) < 0` | Left Rotate `node->left`, then Right Rotate `node` | 2 |
| **RL** | `BF(node) < -1` and `BF(node->right) > 0` | Right Rotate `node->right`, then Left Rotate `node` | 2 |

## Time & Space Complexity

| Operation | Worst Case | Average | Notes |
| --- | --- | --- | --- |
| Search | `O(log n)` | `O(log n)` | Height strictly ≤ `~1.44 log₂(n)` |
| Insertion | `O(log n)` | `O(log n)` | At most 1 single or double rotation |
| Deletion | `O(log n)` | `O(log n)` | Up to `O(log n)` ancestor rotations |
| Rotation (Single / Double) | `O(1)` | `O(1)` | Constant pointer reassignments |
| Stored Height / BF Lookup | `O(1)` | `O(1)` | Stored `height` field |
| Traversal / Full Validation | `O(n)` | `O(n)` | Visits every node once |

## Project Structure

```
AVL TREE/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── avl-engine.js
│   ├── c-code.js
│   ├── tree-renderer.js
│   ├── animation-controller.js
│   ├── rotation-studio.js
│   ├── modes.js
│   └── app.js
├── assets/
│   └── avl-icon.svg
├── tests/
│   └── avl-tests.js
└── README.md
```

## How to Run

1. **Direct Local Execution (`file://`)**: Double-click `index.html` in Windows Explorer or open it directly in Chrome, Edge, or Firefox. No build tool, server, or internet connection required.
2. **GitHub Pages**: Push the folder to a GitHub repository and enable GitHub Pages on the branch/folder. All paths are relative.

## How to Test

Run the automated JavaScript test suite with Node.js:

```bash
node tests/avl-tests.js
```

To compile and test the downloadable C program manually with GCC:

```bash
gcc -Wall -Wextra -std=c11 avl_tree.c -o avl_tree
./avl_tree
```

## Future Integration Notes

- All JavaScript modules attach cleanly under `window.AVLApp` using classic `defer` scripts (safe for both `file://` and static hosting).
- CSS classes and variables are prefixed with `.avl-*` and `--avl-*` to avoid collisions when embedding into a larger DSA Visualizations hub.

## Known Limitations

- Simulated C heap addresses (`0x1020`, etc.) are deterministic educational visualizations rather than real browser/OS memory pointers.
- Random tree generation in the UI is capped at 31 nodes for comfortable visual clarity on screen.
- Client-side C execution is simulated via step traces; compiling `avl_tree.c` natively requires a local C compiler (`gcc` or `clang`).
