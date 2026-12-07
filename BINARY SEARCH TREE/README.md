# Binary Search Tree (BST) Traversal Visualizer

An interactive, mathematically accurate, standalone **Binary Search Tree (BST) Traversal Visualizer** built with **Vanilla HTML, CSS, and JavaScript** using classic `<script defer>` modules for direct `file://` execution and seamless **GitHub Pages** hosting.

## Overview

Designed as an interactive computer science learning platform and engineering demonstration studio, every visualization is driven by genuine algorithm execution traces rather than pre-scripted animations.

## Supported Traversal Algorithms

### Fundamental & Implementation Variants
- **Inorder Traversal** (`Left -> Root -> Right`) — Recursive & Iterative (Explicit Stack)
- **Preorder Traversal** (`Root -> Left -> Right`) — Recursive & Iterative (Push Right, then Left)
- **Postorder Traversal** (`Left -> Right -> Root`) — Recursive, Single-Stack Iterative, & Two-Stack Iterative
- **Level Order Traversal (BFS)** — FIFO Queue with optional Level-Grouped output

### Advanced & Specialized Traversals
- **Reverse Inorder Traversal** (`Right -> Root -> Left`) — Descending BST order + side-by-side comparison
- **Reverse Level Order Traversal** — Bottom-to-top levels preserving left-to-right order
- **Zigzag (Spiral) Traversal** — Alternating Left-to-Right and Right-to-Left per level
- **Morris Inorder & Morris Preorder Traversal** — `O(1)` auxiliary space threaded traversal with automatic pointer restoration verification
- **Boundary Traversal** — Root + Left Boundary + Leaves + Reversed Right Boundary (zero duplicate visits)
- **Vertical Order Traversal** — Horizontal distance (`HD`), depth, and deterministic tie-breaking `(HD ASC, Depth ASC, Key ASC)`
- **Range-Restricted Inorder Traversal** — BST-pruned `O(h + k)` range search skipping irrelevant subtrees
- **Safe Tree Destruction (Postorder)** — Demonstrates bottom-up `free()` on an isolated BST clone without deleting the user's live tree

## Visualization & Laboratory Features

- **2D & 3D-Style Interactive SVG Renderer**: Radial spherical shading, specular highlights, animated active edges, moving directional indicators, dashed purple Morris threads, pan/zoom, fit-to-screen, and full-screen mode.
- **Four-Way Traversal Comparison Studio**: Signature mode animating Inorder, Preorder, Postorder, and Level Order simultaneously on identical BST copies, with expandable panels and summary table.
- **Live Recursion Call Stack**: Displays active function frames, node addresses (simulated), arguments, execution stage, return status, and depth.
- **Stack & Queue Laboratory**: Visualizes Push/Pop/Top and Enqueue/Dequeue/Front/Rear operations alongside peak sizes.
- **Balanced vs Skewed BST Comparison & Recursive vs Iterative Labs**: Live comparisons using genuine measured operation counts.
- **BST Reconstruction Laboratory**: Reconstruct valid BSTs from Preorder alone, Postorder alone, Inorder + Preorder, or Inorder + Postorder, plus visual proof of why Inorder alone is ambiguous.
- **Live Synchronized C Code & Memory Inspector**: Compilable `struct Node` C implementations with syntax highlighting, active line tracking, live variable chips, simulated heap table, and downloadable complete menu-driven `.c` program.
- **Complexity Dashboard & Learning Academy**: Complete time/space table, Balanced vs Skewed auxiliary memory charts, and 19 interactive educational topic cards.
- **Interactive Challenge Arena**: Beginner, Intermediate, and Advanced node-clicking and conceptual quizzes with hints, streaks, and animated solutions.
- **18-Slide College Presentation Mode**: Projector-friendly full-screen mode with guided professor notes, synchronized C code, automatic example loading, and live 4-way highlight.
- **Utilities**: Undo/Redo history, JSON Import/Export (with cycle & BST ordering validation), SVG/PNG visualization export, keyboard shortcuts (`Space`, `Left`/`Right`, `R`, `Ctrl+Z`, `Ctrl+Y`), and Light/Dark themes.

## Complexity Analysis Summary

| Algorithm | Time | Auxiliary Space |
|---|---|---|
| Recursive Inorder / Preorder / Postorder | `O(n)` | `O(h)` |
| Iterative Inorder / Preorder / 1-Stack Postorder | `O(n)` | `O(h)` |
| Two-Stack Postorder / Reverse Level Order | `O(n)` | `O(n)` |
| Level Order / Zigzag | `O(n)` | `O(w)` |
| Morris Inorder / Morris Preorder | `O(n)` | `O(1)` |
| BST-Pruned Range Traversal | `O(h + k)` | `O(h)` |
| Vertical Order Traversal | `O(n log n)` | `O(n)` |

Where `n` = number of nodes, `h` = tree height (with constant allowance for empty-tree base case), `w` = maximum width, `k` = matching keys. Auxiliary space excludes returned output storage.

## Project Structure

```text
index.html
css/
    styles.css
js/
    bst-engine.js
    c-code.js
    traversal-engine.js
    tree-renderer.js
    animation-controller.js
    recursion-stack.js
    stack-queue.js
    comparison-studio.js
    morris-studio.js
    reconstruction.js
    modes.js
    app.js
assets/
tests/
    traversal-tests.js
README.md
```

## Instructions to Run

1. **Direct Local Execution**: Double-click `index.html` (or open `file:///.../index.html` in Chrome, Edge, or Firefox). No build step, server, or internet connection is required.
2. **GitHub Pages**: Push the folder contents to a GitHub repository and enable GitHub Pages on the root branch; all asset paths are relative.

## Instructions to Test

Run the automated Node.js test suite and JS syntax checks:

```bash
node tests/traversal-tests.js
```

## Future Integration Instructions

- All CSS classes are namespaced with `.bst-*` and variables with `--bst-*`.
- All JavaScript modules attach cleanly to `window.BSTVisualizer` using classic `defer` scripts without polluting global scope.
- To embed into a larger DSA Visualizations portal, copy the module folder and link directly to its `index.html`.

## Known Limitations

- Simulated memory addresses (`0x1040`, etc.) in the Memory & Pointer Inspector are deterministic educational heap labels rather than real browser RAM pointers.
- Random tree generation caps interactive rendering at 100 nodes (50 in the sidebar quick generator) for readable canvas spacing.
- Morris Traversal visualization records step snapshots separately for timeline scrubbing while the underlying algorithm itself executes in `O(1)` auxiliary space.
