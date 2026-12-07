# DSA Visualizations

### Learn Data Structures Through Interactive Visualizations

**DSA Visualizations** is a unified, frontend-only computer science learning platform designed to help engineering students understand fundamental Data Structures and Algorithms through interactive visual demonstrations, step-by-step algorithm execution, live C code traces, and classroom-ready presentation modes.

---

## Live Visualization Links

All nine visualization modules are independently deployed live on Netlify, with standalone local source folders also preserved in this repository as fallback references:

| # | Module | Category | Live Deployment | Local Fallback Path |
|---|---|---|---|---|
| 1 | **Linked List Visualizer** | Linear Data Structures | [Launch Live Visualizer](https://linkedlist044.netlify.app) | `./LINKED LIST/index.html` |
| 2 | **Sparse Matrix Visualizer** | Matrix Representation | [Launch Live Visualizer](https://sparsematrix044.netlify.app) | `./SPARSE MATRIX/index.html` |
| 3 | **Binary Tree Studio** | Non-Linear Data Structures | [Launch Live Visualizer](https://binarytreegat044.netlify.app) | `./BINARY TREE/index.html` |
| 4 | **Binary Search Tree Visualizer** | Non-Linear Data Structures | [Launch Live Visualizer](https://binarysearchtree044.netlify.app) | `./BINARY SEARCH TREE/index.html` |
| 5 | **AVL Tree Visualizer** | Tree Algorithms | [Launch Live Visualizer](https://avltree044.netlify.app) | `./AVL TREE/index.html` |
| 6 | **BST Traversal Visualizer** | Tree Algorithms | [Launch Live Visualizer](https://traversal044.netlify.app) | `./TRVERSAL/index.html` |
| 7 | **Stack Visualizer** | Linear Data Structures | [Launch Live Visualizer](https://stack-visualizer-044.netlify.app) | `./STACK/index.html` |
| 8 | **Queue Visualizer** | Linear Data Structures | [Launch Live Visualizer](https://queue-visualizer-044.netlify.app) | `./QUEUE/index.html` |
| 9 | **Tower of Hanoi 3D Visualizer** | Recursive Algorithms | [Launch Live Visualizer](https://tower-of-hanoi-044.netlify.app) | `./TOWER OF HANOI/index.html` |

---

## Features

- **Central Interactive Portal (`index.html`)**: Unified homepage with glassmorphic 3D-styled cards, animated SVG/CSS data structure previews, real-time search, category filtering, light/dark themes (projector-friendly light theme by default), and full-screen **College Presentation Mode**.
- **Interactive Learning**: Hands-on insertion, deletion, searching, traversal, rotation, matrix compression, push/pop, enqueue/dequeue, and recursive disk moves across 9 visualization modules.
- **Step-by-Step Algorithm Execution**: Play, pause, step forward/backward, timeline scrubbing, and speed controls across Tree, Linked List, Sparse Matrix, and Tower of Hanoi visualizers.
- **Live C Code Highlighting & Snippets**:
  - Line-by-line synchronized C code execution in **Linked List**, **Sparse Matrix**, **Binary Tree**, **Binary Search Tree**, **AVL Tree**, and **BST Traversal**.
  - Operation-matched C implementation panels in **Stack**, **Queue**, and **Tower of Hanoi**.
- **Memory & Pointer Simulation**: Simulated heap addresses (`0x1000+`), `malloc()`/`free()` lifecycle tracking, pointer reassignments, recursion call stacks, and dense-vs-compressed byte efficiency dashboards in supported modules.
- **Complexity Analysis & Challenge Modes**: Time/space complexity tables across modules, plus interactive Challenge Arenas / quizzes in **Linked List**, **Binary Search Tree**, **AVL Tree**, and **BST Traversal**.
- **Zero Backend Required**: 100% client-side Vanilla HTML5, CSS3, and JavaScript—no database, backend server, or API keys needed.

---

## Supported Modules

### 1. Linked List (`LINKED LIST/`)
Supports **Singly (SLL)**, **Doubly (DLL)**, **Circular Singly (CSLL)**, and **Circular Doubly (CDLL)** linked lists with 3D pointer links, Reversal Studio, Floyd's Cycle Detection, Sorting Studio, Polynomial Lab, simulated heap memory, Challenge Arena, and 20-slide presentation mode.

### 2. Sparse Matrix (`SPARSE MATRIX/`)
Covers Dense vs. Sparse comparison, **Triplet (3-Tuple)** representation, **CSR**, **CSC**, **Linked List** representation, **Simple vs. Fast Transpose**, Sparse Arithmetic (`+`, `-`, `*`), real-time byte-savings dashboard, line-synced ANSI C code, and Demo Mode.

### 3. Binary Tree (`BINARY TREE/`)
Interactive 2D, 3D-Style, and 3D Orbit visualizer supporting **15 binary tree types** (General, Full, Complete, Perfect, Balanced, Degenerate, Skewed, BST, AVL, Red-Black, Threaded, Expression, Min/Max Heap), traversals, LCA, mirror, reconstruction, and classroom presentation mode.

### 4. Binary Search Tree (`BINARY SEARCH TREE/`)
Build balanced or skewed BSTs, trace traversals and search paths step by step, compare 4 algorithms simultaneously in the 4-Way Studio, explore Morris `O(1)` traversal, reconstruct BSTs, inspect recursion stacks and simulated memory, and practice in the Challenge Arena.

### 5. AVL Tree (`AVL TREE/`)
Visualizes self-balancing height updates, balance factors (`BF = h(left) - h(right)`), **LL, RR, LR, and RL** rotations with `T1–T4` subtree preservation, Balance Factor Lab, BST vs. AVL comparison, Rotation Quiz, Challenge Arena, and 17-slide presentation mode.

### 6. BST Traversal (`TRVERSAL/`)
Traces Recursive & Iterative DFS (**Inorder**, **Preorder**, **Postorder**, **Reverse Inorder**), BFS (**Level Order**, **Reverse Level**, **Zigzag**), **Morris Inorder & Preorder**, **Boundary**, **Vertical**, **Diagonal**, and **Tree Views** with Expression Lab, Reconstruction, and 18-slide presentation mode.

### 7. Stack (`STACK/`)
Demonstrates the **LIFO (Last In, First Out)** principle with animated **Push**, **Pop**, **Peek**, **isEmpty**, **isFull**, and **Clear** operations, overflow/underflow alerts, adjustable capacity (3–10), speed control, operation history, and C implementation snippets.

### 8. Queue (`QUEUE/`)
Demonstrates the **FIFO (First In, First Out)** principle across **Linear Queue**, **Circular Queue** (with circular SVG ring view), **Priority Queue**, and **Deque** modes with `FRONT`/`REAR` pointers, live stats, operation log, and C code panel.

### 9. Tower of Hanoi (`TOWER OF HANOI/`)
Interactive 3D puzzle where each peg acts as a Stack (`A`, `B`, `C`), supporting 3–8 disks, recursive **Auto Solve**, **Next Step**, manual peg-clicking gameplay, move log, and recursive C code with $O(2^n)$ time complexity.

---

## Technologies Used

| Technology | Purpose |
|---|---|
| **HTML5** | Semantic structure, accessible landmarks, and ARIA controls |
| **CSS3** | Glassmorphism, 3D perspective transforms, light/dark themes, responsive grid, CSS animations |
| **Vanilla JavaScript** | Module filtering, search, animated SVG/CSS previews, theme persistence, and presentation mode |
| **SVG & Three.js (module-specific)** | Crisp vector diagrams on the homepage and interactive 2D/3D visuals inside individual modules |

---

## Project Structure

```text
sathvik-bh-DSA-VISUALIZATIONS/
├── index.html                  # Central DSA Visualizations homepage
├── README.md                   # Main repository documentation
├── LICENSE                     # MIT License
├── .gitignore
├── assets/
│   ├── css/
│   │   └── styles.css          # Central homepage design system & animations
│   ├── images/
│   │   └── favicon.svg         # Platform vector emblem
│   └── js/
│       ├── modules-data.js     # Module metadata, live URLs & category config
│       ├── previews.js         # Animated SVG/CSS card previews
│       └── app.js              # Search, filters, theme toggle & presentation mode
├── AVL TREE/                   # Standalone AVL Tree Visualizer
├── BINARY SEARCH TREE/         # Standalone BST Visualizer
├── BINARY TREE/                # Standalone 15-Type Binary Tree Studio
├── LINKED LIST/                # Standalone Linked List Visualizer
├── SPARSE MATRIX/              # Standalone Sparse Matrix Studio
├── TRVERSAL/                   # Standalone Tree Traversal Visualizer
├── STACK/                      # Standalone Stack Visualizer (Netlify + local fallback)
├── QUEUE/                      # Standalone Queue Visualizer (Netlify + local fallback)
├── TOWER OF HANOI/             # Standalone 3D Tower of Hanoi Visualizer (Netlify + local fallback)
├── visualizer-assets/          # Legacy hub stylesheet (preserved)
└── screenshots/                # Project screenshots
```

---

## Installation & Usage

### Prerequisites
- A modern web browser (Chrome, Edge, Firefox, or Safari).
- Optional: Python 3 or Node.js for running a local static server (recommended when testing ES module visualizers like `BINARY TREE/` and `SPARSE MATRIX/` locally).

### Running Locally

1. **Clone the repository**
   ```bash
   git clone https://github.com/sathvik-bh/sathvik-bh-DSA-VISUALIZATIONS.git
   cd sathvik-bh-DSA-VISUALIZATIONS
   ```

2. **Open the central homepage**
   - **Direct `file://` preview**: Open `index.html` in your browser (works for the homepage as well as `STACK/`, `QUEUE/`, `LINKED LIST/`, `AVL TREE/`, `BINARY SEARCH TREE/`, and `TRVERSAL/`).
   - **Local HTTP server (recommended for all local modules including ES-module apps)**:
     ```bash
     # Using Python 3
     python -m http.server 8080

     # Or using Node.js
     npx serve .
     ```
     Then visit `http://localhost:8080`.

3. **Using the Central Homepage**
   - Use the **search bar** or **category filter pills** (`All`, `Linear Data Structures`, `Non-Linear Data Structures`, `Matrix Representation`, `Recursive Algorithms`, `Tree Algorithms`) to locate modules.
   - Click **Launch Visualizer** on any card to open it in a new tab.
   - Toggle **Light / Dark** theme in the top navigation bar.
   - Click **Presentation Mode** for a full-screen classroom deck (navigate with `←`, `→`, `Space`, and `Esc`).

---

## Screenshots

| Stack Visualizer | Queue Visualizer |
|---|---|
| ![Stack Visualizer](screenshots/stack.png) | ![Queue Visualizer](screenshots/queue.png) |

| Linked List Visualizer | Tower of Hanoi Visualizer |
|---|---|
| ![Singly Linked List Visualizer](screenshots/singly-linked-list.png) | ![Tower of Hanoi Visualizer](screenshots/tower-of-hanoi.png) |

---

## Deployment Instructions

### GitHub Pages
1. Push the repository to GitHub.
2. Go to **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, then click **Save**.
4. All homepage asset paths (`./assets/...`) and preserved local fallback paths use relative paths, ensuring compatibility with `https://<username>.github.io/<repo>/`.

### Netlify
1. Log in to Netlify and choose **Add new site → Import an existing project** (or drag and drop the repository folder).
2. Set **Build command** to blank (no build step required) and **Publish directory** to `.` (repository root).
3. Deploy the site—`index.html` serves as the central entry point with zero server configuration needed.

---

## Developer Information

- **Developer:** Sathvik B H
- **Department:** Artificial Intelligence and Machine Learning
- **Institution:** Global Academy of Technology, Bengaluru
- **Project:** DSA Visualizations
- **GitHub:** [https://github.com/sathvik-bh](https://github.com/sathvik-bh)
- **Repository:** [https://github.com/sathvik-bh/sathvik-bh-DSA-VISUALIZATIONS](https://github.com/sathvik-bh/sathvik-bh-DSA-VISUALIZATIONS)

---

## License

This project is licensed under the **MIT License**. See [LICENSE](LICENSE) for details.
