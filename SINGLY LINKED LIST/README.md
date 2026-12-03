# 🔗 Linked List Visualizer (Singly, Doubly & Circular)

An interactive, educational **Linked List Visualization System** built with plain HTML5, CSS3, and Vanilla JavaScript supporting all four linked list types:

1. **Singly Linked List** (`DATA | NEXT`)
2. **Doubly Linked List** (`PREV | DATA | NEXT`)
3. **Circular Singly Linked List** (`TAIL->next = HEAD`, no `NULL`)
4. **Circular Doubly Linked List** (`TAIL->next = HEAD` and `HEAD->prev = TAIL`)

---

## 💻 How to Run

1. Open the `Singly Linked List` folder.
2. Double-click `index.html` — it opens directly in any modern browser (`file://` compatible, no server or build step required).

---

## ✨ Features

- **4 Switchable Linked List Modes** using real pointer-based node references (`HEAD`, `TAIL`, `next`, `prev`).
- **All 11+ Operations** across every mode:
  - Insert at Beginning, Insert at End, Insert at Position
  - Delete from Beginning, Delete from End, Delete at Position, Delete by Value
  - Search by Value, Traverse Forward, Traverse Backward (Doubly / Circular Doubly), Reverse List, Clear List
- **Step-by-Step Playback System**: `Prev`, `Play / Pause`, `Next`, `Reset`, and adjustable animation speed.
- **Interactive Pointer Inspector**: Click any node to view its Memory ID, Position, `DATA`, `PREV`, `NEXT`, and `HEAD`/`TAIL` role.
- **Beginner Learning Mode**: Toggle plain-language explanations detailing *why* every pointer needs to change.
- **C Code & Complexity Panel**: Live line-highlighted C implementations (`struct Node`, `malloc`, `free`, pointer rewiring) + Best/Worst/Space complexity.
- **Comparison Reference Section**: Side-by-side structural and time-complexity comparison across all four linked list types.

---

## 📋 Time Complexity Summary (with `TAIL` pointer)

| Operation | Singly | Doubly | Circular Singly | Circular Doubly |
|---|---|---|---|---|
| Insert at Beginning | O(1) | O(1) | O(1) | O(1) |
| Insert at End | O(1)* | O(1) | O(1) | O(1) |
| Insert at Position | O(n) | O(n) | O(n) | O(n) |
| Delete from Beginning | O(1) | O(1) | O(1) | O(1) |
| Delete from End | O(n) | O(1) | O(n) | O(1) |
| Delete at Position | O(n) | O(n) | O(n) | O(n) |
| Delete by Value | O(n) | O(n) | O(n) | O(n) |
| Search / Traverse / Reverse | O(n) | O(n) | O(n) | O(n) |

*\*Without a `TAIL` pointer, Insert at End in a Singly Linked List takes `O(n)`.*
