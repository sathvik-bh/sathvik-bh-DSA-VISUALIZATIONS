# Linked List Visualizer — Interactive DSA Learning Platform

A complete, standalone, interactive **Linked List Visualizer** built in **Vanilla HTML, CSS, and JavaScript** with zero mandatory build steps, zero backend dependencies, direct `file://` execution (`index.html`), and GitHub Pages compatibility.

## Supported Linked List Types

1. **Singly Linked List (`SLL`)** — `| DATA | NEXT |`, `TAIL->next = NULL`.
2. **Doubly Linked List (`DLL`)** — `| PREV | DATA | NEXT |`, bidirectional traversal (`HEAD->prev = NULL`, `TAIL->next = NULL`).
3. **Circular Singly Linked List (`CSLL`)** — `TAIL->next = HEAD`, single-node self-loop, horizontal curved return arc and circular ring layout.
4. **Circular Doubly Linked List (`CDLL`)** — `TAIL->next = HEAD` and `HEAD->prev = TAIL`, continuous bidirectional ring navigation.

Each list type preserves its own independent state when switching between playgrounds.

## Core & Studio Features

- **3D-Style Interactive SVG Visualization**: Extruded 3D node blocks (toggleable to flat 2D), distinct compartments for `PREV`, `DATA`, `NEXT`, 1-based positions, simulated memory addresses, explicit `HEAD`, `TAIL`, and `NULL` badges, color-coded node roles, zoom/pan/fit/reset/fullscreen, and **SVG & PNG export**.
- **Complete Operations**: Create (empty, bulk comma-separated, random w/ count & min/max, 8 predefined examples), Insert (beginning, end, 1-based position, before/after value), Delete (beginning, end, position, by value first/all), Search (value/position/backward), Traversal (forward/backward + Copy Output), Min/Max, Update node value (click-to-edit), Middle Node, Remove Duplicates, Destroy (`free()`).
- **Reversal Studio**: Iterative 3-pointer SLL reversal (`prev`, `curr`, `next`), Recursive SLL reversal with live **Recursion Call Stack**, DLL `prev`/`next` swap, CSLL & CDLL ring-preserving reversal.
- **Fast & Slow Pointer & Floyd's Cycle Lab**: Middle node (1st & 2nd middle conventions), Nth from end, Palindrome check (with second-half restoration), and an isolated diagnostic workspace for Floyd's Tortoise & Hare cycle detection, meeting point, cycle entry point, cycle length, and cycle removal.
- **Sorting Studio**: Bubble Sort (data swapping), Insertion Sort (actual pointer relinking), and Merge Sort (slow/fast split + recursive merge + recursion stack).
- **Merge & Concatenation Studio**: Dual List A & B workspace with Concatenation, Sorted Merge, Split, Alternating Merge, Sorted Intersection, and Sorted Union (with choice of non-destructive copy or destructive relinking).
- **Polynomial Representation Lab**: Linked list representation (`struct PolynomialNode { int coefficient; int exponent; struct PolynomialNode *next; }`) supporting addition, subtraction, multiplication, and evaluation with safe numeric range checking.
- **Four-Way Linked List Comparison Studio**: Synchronized side-by-side execution of SLL, DLL, CSLL, and CDLL initialized to `[10, 20, 30, 40, 50]` using each algorithm's true execution trace.
- **Array vs Linked List Laboratory**: Contiguous memory & array element shifting vs heap pointer relinking with actual operation counts.
- **Simulated Heap Memory & Analytics Dashboard**: Non-contiguous simulated 64-bit addresses (`0x1000`, `0x1038`, ...), `malloc()` / `free()` tracking, illustrative 64-bit C struct memory estimates (`int=4B`, `ptr=8B`, SLL `16B`, DLL `24B`), and live benchmark bar charts.
- **Live Synchronized C Code & Downloadable Programs**: Syntax-highlighted C snippets with active-line tracking, variable tracking, and 6 downloadable menu-driven `.c` files (`singly_linked_list.c`, `doubly_linked_list.c`, `circular_singly_linked_list.c`, `circular_doubly_linked_list.c`, `advanced_linked_lists.c`, `polynomial_linked_list.c`).
- **Learning Hub, Challenge Arena & 20-Slide College Presentation Mode**: Interactive real-world demos (Music Playlist, Browser History, Round-Robin Scheduler, LRU Cache), Beginner/Intermediate/Advanced quizzes, an interactive Pointer Repair Challenge, and a fullscreen-ready 20-slide presentation mode.

## Project Structure

```text
LINKED LIST/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── linked-list-engine.js
│   ├── singly-linked-list.js
│   ├── doubly-linked-list.js
│   ├── circular-singly-linked-list.js
│   ├── circular-doubly-linked-list.js
│   ├── list-algorithms.js
│   ├── list-renderer.js
│   ├── animation-controller.js
│   ├── memory-visualizer.js
│   ├── c-code.js
│   ├── reversal-studio.js
│   ├── cycle-detection.js
│   ├── sorting-merge-lab.js
│   ├── polynomial-engine.js
│   ├── comparison-studio.js
│   ├── modes.js
│   └── app.js
├── tests/
│   └── linked-list-tests.js
└── README.md
```

## Running the Application

1. **Direct Local Execution (`file://`)**: Double-click `index.html` in your file explorer or open it directly in any modern browser (Chrome, Edge, Firefox). All scripts load via relative `<script defer>` tags with no ES module CORS restrictions.
2. **GitHub Pages**: Push the folder to a repository and enable GitHub Pages on the root branch. All asset paths are relative.

## Running Automated Tests

Requires Node.js (tested on Node v24):

```bash
node tests/linked-list-tests.js
```

## Future Integration Notes

- All CSS rules are scoped with the `.llv-` prefix and root `.llv-root` class.
- All JavaScript modules attach cleanly under the single global namespace `window.LLV`.
- To embed into a larger DSA Visualizations portal, include `css/styles.css` and the `js/*.js` scripts in order (preserving `defer` or placing before `</body>`).

## Known Limitations

- **Simulated Heap Addresses**: Displayed hex memory addresses (`0x1000`, etc.) and 64-bit byte counts (`16B` / `24B`) are educational simulations, not actual JavaScript engine heap pointers.
- **Input Size Cap**: Interactive lists are capped at `30` nodes (`LIMITS.MAX_NODES`) to preserve SVG readability and step-snapshot responsiveness.
- **Local C Compiler**: Downloadable `.c` programs require an external C compiler (`gcc`/`clang`) on your machine to compile natively.
