# DSA Visualizations — Sparse Matrix Studio

An interactive, projector-ready **Data Structures and Algorithms (DSA)** visualization platform built with pure frontend **HTML5, CSS3, and modular ES6+ JavaScript** (zero build step, zero backend, 100% GitHub Pages compatible).

---

## Sparse Matrix Module Overview

The **Sparse Matrix Visualization Studio** (`sparse-matrix.html`) provides step-by-step, mathematically accurate visual execution of Sparse Matrix concepts, representations, and operations. Every animation frame is generated directly by the underlying algorithm so **Next Step**, **Previous Step**, **Timeline Scrubbing**, **Play/Pause**, and **Live C Code Line Highlighting** stay strictly synchronized.

---

## Supported Concepts & Operations

1. **Introduction to Sparse Matrix** — Sparsity classification (`zeros > (R × C) / 2`) and zero vs non-zero inspection.
2. **Dense Matrix vs Sparse Matrix** — Visual comparison of contiguous 2D storage against compressed coordinate storage.
3. **Triplet (3-Tuple) Representation** — Row-by-row scan extracting 0-based `(row, col, val)` tuples with metadata header `[rows, cols, nnz]`.
4. **Conversion: Dense → Sparse** — Animated compression into Triplet format.
5. **Conversion: Sparse → Dense** — Zero-initialized dense allocation and tuple scattering.
6. **Compressed Sparse Row (CSR)** — Live construction of `values[]`, `colIndex[]`, and `rowPtr[]`.
7. **Compressed Sparse Column (CSC)** — Live construction of `values[]`, `rowIndex[]`, and `colPtr[]`.
8. **Linked List Representation** — Dynamic row-linked node lists `head[r] → Node(row, col, val, next*) → NULL`.
9. **Simple Transpose** — Column-by-column scan of the Triplet table swapping `(r, c) → (c, r)` in $O(\text{cols} \times \text{nnz})$.
10. **Fast Transpose** — Two-pass linear transpose visualizing `rowTerms[]` (column frequencies), `startingPos[]` (prefix sums), and direct placement, paired with a side-by-side comparison against Simple Transpose.
11. **Sparse Matrix Addition (`A + B`)** — 2-pointer sorted Triplet merge handling negative values and zero cancellations.
12. **Sparse Matrix Subtraction (`A − B`)** — 2-pointer sorted Triplet merge with negation and zero omission.
13. **Sparse Matrix Multiplication (`A × B`)** — Dimension-validated sparse dot product matching `A.col == B.row` with intermediate product highlighting.

---

## Key Features

- **Interactive Matrix Creation**: Adjust dimensions (`1×1` up to `8×8`), edit individual cells inline, generate random sparse matrices with a **zero-percentage slider**, clear matrices, or load curated presets (including edge cases: all-zero, fully populated, single-row, single-column, rectangular, and cancellation pairs).
- **3D-Style Matrix Cells & Semantic Color Legend**:
  - **Grey**: Zero (`0`) elements
  - **Blue**: Non-zero elements
  - **Yellow**: Currently processed element
  - **Green**: Successfully processed element
  - **Purple**: Element transferring to compressed storage
  - **Red**: Errors or invalid dimensions
- **True Step-by-Step Playback**: Play, Pause, Next Step, Previous Step (exact state restoration), Restart, Speed control (`150 ms` – `1800 ms`), interactive Timeline Scrubber, Fullscreen mode, and Keyboard Shortcuts (`Space`, `←`, `→`, `R`, `F`).
- **Real-Time Memory Efficiency Dashboard**: Computes Dense, Triplet, CSR, CSC, and Linked List byte footprints with configurable `sizeof(int)` (`2`, `4`, or `8` bytes) and `sizeof(pointer) = 8` bytes. Honestly displays **negative savings** when compressed storage exceeds dense storage.
- **Live ANSI C Code & Pseudocode Sync**: Syntax-highlighted C implementations with line numbers, active line highlight synced to every algorithm step, Copy Code button, Time/Space complexity badges, and key variable explanations.
- **Educational Reference Panel**: Definition, advantages/disadvantages, storage format comparison, complexity table, and 7 real-world application domains (AI/ML, Graph Algorithms, Recommendation Systems, Scientific Computing, Search Engines, NLP, Computer Vision).
- **Projector-Friendly Presentation Demo Mode**: Dedicated guided walkthrough mode (`?demo=1` or **Demo Mode** button) with large typography, clean layout, fullscreen support, and manual topic/step navigation.
- **Data Export & History**: Export Matrix A (and B/Triplets) as **JSON** or **CSV**, plus live Operation History log.
- **Dark & Light Themes**: Accessible high-contrast dark and light modes persisted via `localStorage`.

---

## Technologies Used

- **HTML5** — Semantic structure and accessible ARIA controls
- **CSS3** — Custom properties, CSS Grid, Flexbox, 3D perspective transforms, glassmorphism, dark/light themes
- **JavaScript (ES6 Modules)** — Pure algorithmic state engine, DOM renderers, and zero external runtime dependencies

---

## Usage Instructions

### Running Locally

Because the app uses native ES Modules (`<script type="module">`), serve the repository over any static HTTP server:

```bash
# Using Node.js (npx)
npx serve .

# Or using Python 3
python -m http.server 8080
```

Then open `http://localhost:8080/index.html` (or `sparse-matrix.html`).

### Deploying to GitHub Pages

1. Push the repository to GitHub.
2. Open **Settings → Pages** and select the branch (`main`) and root folder (`/`).
3. All asset links use relative paths (`./css/...`, `./js/...`, `./sparse-matrix.html`), so the site works cleanly under both root domains and `https://<user>.github.io/<repo>/` subpaths.

---

## Algorithm Descriptions & Complexity Analysis

| Operation | Algorithm Summary | Time Complexity | Space Complexity |
|---|---|---|---|
| **Dense → Triplet** | Row-major scan collecting `(r, c, val)` where `val != 0` | $O(R \times C)$ | $O(\text{nnz})$ |
| **Triplet → Dense** | Allocate `R × C` zeros and scatter `nnz` entries | $O(R \times C + \text{nnz})$ | $O(R \times C)$ |
| **CSR Construction** | Row-major scan storing `values[]`, `colIndex[]`, `rowPtr[R+1]` | $O(R \times C)$ | $O(2\cdot\text{nnz} + R)$ |
| **CSC Construction** | Column-major scan storing `values[]`, `rowIndex[]`, `colPtr[C+1]` | $O(R \times C)$ | $O(2\cdot\text{nnz} + C)$ |
| **Linked List** | Build `R` row-head pointers chaining `Node(r, c, val, next)` | $O(R \times C)$ | $O(R + \text{nnz})$ |
| **Simple Transpose** | For each `col`, scan entire Triplet `A[1..nnz]` | $O(C \times \text{nnz})$ | $O(\text{nnz})$ |
| **Fast Transpose** | Count `rowTerms[C]` + prefix sum `startingPos[C]` + direct write | $O(C + \text{nnz})$ | $O(C + \text{nnz})$ |
| **Sparse Add / Sub** | 2-pointer sorted merge on Triplet `A` and `B`, omitting zero results | $O(\text{nnz}_A + \text{nnz}_B)$ | $O(\text{nnz}_A + \text{nnz}_B)$ |
| **Sparse Multiply** | Match `A.col == B.row` per `(r, c)` pair and omit zero dot products | $O(R_A\cdot\text{nnz}_B + C_B\cdot\text{nnz}_A)$ worst | $O(\text{nnz}_B + \text{nnz}_C)$ |

---

## Project Structure

```text
├── index.html                  # DSA Visualizations Portal Homepage
├── sparse-matrix.html          # Sparse Matrix Visualization Studio
├── README.md                   # Documentation
├── css/
│   ├── theme.css               # Shared design tokens, themes, 3D cell styles, legend
│   ├── home.css                # Homepage layout & animated preview styles
│   └── sparse-matrix.css       # Studio layout, code viewer, memory bars, demo mode
└── js/
    ├── theme.js                # Dark/Light theme manager
    ├── home.js                 # Homepage animated preview
    └── sparse/
        ├── algorithms.js       # Pure step-snapshot engine for all 13 operations
        ├── c-code.js           # Line-synced ANSI C code, pseudocode & highlighter
        ├── presets.js          # Curated presets & random sparse generator
        ├── memory.js           # Byte-level memory & savings calculator
        ├── education.js        # Educational reference & real-world applications
        ├── renderers.js        # 3D matrix, Triplet, CSR/CSC, Linked List & chart renderers
        ├── demo-mode.js        # Projector-friendly Presentation Demo Mode
        └── app.js              # Main interactive Studio controller
```
