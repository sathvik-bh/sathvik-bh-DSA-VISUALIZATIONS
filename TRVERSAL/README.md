# Tree Traversal Visualizer

A standalone, interactive, projector-friendly **Data Structures & Algorithms** visualization platform built with Vanilla HTML, CSS, and modular JavaScript (`file://` and GitHub Pages compatible, zero backend or build step required).

---

## Supported Traversal Algorithms

### Standard Depth-First Traversals (DFS)
- **Inorder Traversal** (`Left -> Root -> Right`) — Recursive & Iterative
- **Preorder Traversal** (`Root -> Left -> Right`) — Recursive & Iterative
- **Postorder Traversal** (`Left -> Right -> Root`) — Recursive, Two-Stack Iterative, Single-Stack Iterative
- **Reverse Inorder Traversal** (`Right -> Root -> Left`)

### Breadth-First Traversals (BFS)
- **Level Order Traversal** (FIFO Queue)
- **Reverse Level Order Traversal** (Bottom-to-top, preserving Left-to-Right per level)
- **Zigzag (Spiral) Level Order Traversal**
- **Level-by-Level Grouped Traversal**

### Advanced & Specialized Traversals
- **Morris Inorder Traversal** (`O(1)` auxiliary space via temporary right threads)
- **Morris Preorder Traversal** (`O(1)` auxiliary space via temporary right threads)
- **Anticlockwise Boundary Traversal** (Root, Left Boundary excl. leaves, Leaves L->R, Right Boundary excl. leaves reversed)
- **Vertical Order Traversal** (Grouped by Horizontal Distance `HD` ascending; ties at same `(HD, depth)` follow Left-to-Right BFS order)
- **Diagonal Traversal** (Right-slope convention: right child preserves diagonal index `d`, left child enters `d + 1`)

### Tree Views
- **Left View**, **Right View**, **Top View**, **Bottom View** (visually highlighting visible nodes and dimming occluded nodes)

---

## Key Features

- **3D-Style & 2D Interactive SVG Canvas**: Radial-shaded spherical nodes, glow rings, animated directional arrows, dashed purple Morris threads, zoom/pan/fit/reset, fullscreen mode, Light (default, projector-friendly) and Dark themes.
- **Interactive Tree Builder**: Level-order parser with `null` placeholders, click-to-select node insertion (left/right), editing, subtree deletion with confirmation, 7 generators (Random, Balanced, BST, Complete, Perfect, Left-Skewed, Right-Skewed), 10 predefined examples (including empty, single-node, negative/zero values, duplicates), Undo/Redo, operation history, JSON import/export with cycle & structure validation, and PNG/SVG export.
- **Simultaneous 4-Panel Comparison Studio**: Animates Inorder, Preorder, Postorder, and Level Order side-by-side on identical trees using each algorithm's real execution trace, with panel expansion and a final comparison table.
- **Recursive vs Iterative & DFS vs BFS Laboratories**: Side-by-side trace comparisons and interactive memory comparison charts.
- **Morris Traversal Studio**: Step-by-step predecessor search, thread creation/removal, and automated tree restoration verification.
- **Expression Tree Laboratory**: Parses arithmetic expressions (`+`, `-`, `*`, `/`, `()`, multi-digit numbers, variables) into expression trees, animates Prefix/Infix/Postfix notation, and evaluates via Postorder with error handling.
- **Tree Reconstruction Laboratory**: Reconstructs binary trees from `(Inorder + Preorder)` or `(Inorder + Postorder)` with array partition highlights and live recursion frames.
- **Synchronized C Code & Memory Inspector**: Line-highlighted C implementations, pseudocode, Copy/Download complete compilable `.c` programs (with `freeTree` cleanup), and simulated heap pointer table.
- **Challenge Arena & 18-Slide College Presentation Mode**: Click-node traversal predictions, multi-difficulty quizzes, hints, animated solutions, and a dedicated full-screen 18-slide guided demonstration mode.

---

## Time & Auxiliary Space Complexity

Auxiliary space excludes returned output storage; `n` = node count, `h` = tree height (in edges: empty `-1`, single `0`, with constant frame overhead for base cases), `w` = maximum level width.

| Algorithm | Time | Auxiliary Space |
|---|---|---|
| Recursive Inorder / Preorder / Postorder / Reverse Inorder | `O(n)` | `O(h)` |
| Iterative Inorder / Preorder / Single-Stack Postorder | `O(n)` | `O(h)` |
| Two-Stack Postorder / Reverse Level Order | `O(n)` | `O(n)` |
| Level Order / Zigzag / Left View / Right View | `O(n)` | `O(w)` |
| Morris Inorder / Morris Preorder | `O(n)` | `O(1)` |
| Boundary Traversal | `O(n)` | `O(h)` |
| Vertical Order / Top View / Bottom View | `O(n log n)` | `O(n)` |
| Diagonal Traversal | `O(n)` | `O(n)` |

---

## Project Structure

```text
TRVERSAL/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── namespace.js
│   ├── tree-engine.js
│   ├── traversal-engine.js
│   ├── c-code.js
│   ├── tree-renderer.js
│   ├── animation-controller.js
│   ├── stack-queue.js
│   ├── recursion-stack.js
│   ├── comparison-studio.js
│   ├── morris-studio.js
│   ├── expression-tree.js
│   ├── reconstruction.js
│   ├── modes.js
│   └── app.js
├── assets/
├── tests/
│   └── traversal-tests.js
└── README.md
```

---

## Usage & Running Locally

1. **Direct File Execution**: Double-click `index.html` (or open `file:///.../index.html` in any modern browser). All scripts use classic `defer` loading and relative paths, so no local server is required.
2. **GitHub Pages**: Push the folder to a GitHub repository and enable GitHub Pages on the root branch.
3. **Future Repository Integration**: JavaScript is cleanly namespaced under `window.TreeTraversalViz` and CSS classes are prefixed with `.ttv-` to avoid collisions when embedding into a larger DSA Visualizations hub.

---

## Running Automated Tests

Run the Node.js syntax check and test suite from the project root:

```bash
node tests/traversal-tests.js
```

---

## Known Limitations

- Expression Tree Laboratory supports binary arithmetic operators (`+`, `-`, `*`, `/`) and parentheses; unary negation (e.g., `-A`) is not enabled in the expression parser (negative integer nodes are supported directly in the main Tree Builder).
- Tree Reconstruction requires distinct node values because general trees with duplicate labels do not have a unique Inorder/Preorder or Inorder/Postorder mapping without positional IDs.
- Downloading PNG exports uses an offscreen HTML5 `<canvas>` generated from the SVG DOM.
