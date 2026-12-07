/**
 * Comprehensive Educational Reference Content for the Learn DSA Modal:
 * - Introduction & Terminology (Root, Parent, Child, Sibling, Leaf, Internal, Degree, Level, Height, Depth, Subtree, Ancestors, Descendants)
 * - Mathematical Binary Tree Properties
 * - Recursive Algorithms & All 6 Traversals
 * - Real-World Applications (accurately distinguishing Binary Trees vs general N-ary / B-Trees)
 * - Summary Table of All 15 Binary Tree Types
 */

import { TREE_TYPES, TREE_TYPE_ORDER } from './tree-types.js';

export function renderEducationHTML() {
  const typeRows = TREE_TYPE_ORDER.map((id) => {
    const t = TREE_TYPES[id];
    return `
      <tr>
        <td><strong>${t.name}</strong><br><small class="muted">${t.badge}</small></td>
        <td>${t.definition}</td>
        <td><code>${t.complexities.search}</code></td>
        <td><code>${t.complexities.insert}</code></td>
        <td><code>${t.complexities.delete}</code></td>
        <td>${t.applications[0] || ''}</td>
      </tr>
    `;
  }).join('');

  return `
    <div class="edu-tabs" role="tablist">
      <button type="button" class="edu-tab active" data-edu="terminology">1. Terminology &amp; Properties</button>
      <button type="button" class="edu-tab" data-edu="types">2. All 15 Tree Types</button>
      <button type="button" class="edu-tab" data-edu="traversals">3. Recursion &amp; Traversals</button>
      <button type="button" class="edu-tab" data-edu="apps">4. Real-World Applications</button>
    </div>

    <div class="edu-pane active" data-edu-pane="terminology">
      <h3>Introduction to Binary Trees</h3>
      <p>
        A <strong>Binary Tree</strong> is a non-linear hierarchical data structure where each node stores a value and at most two child references: <code>left</code> and <code>right</code>. Unlike linear lists, trees branch hierarchically, allowing logarithmic $O(\log n)$ operations when ordered and height-balanced.
      </p>

      <div class="edu-grid">
        <div class="edu-card"><strong>Root</strong><span>Topmost node with no parent (depth = 0).</span></div>
        <div class="edu-card"><strong>Parent &amp; Child</strong><span>Node <code>P</code> directly linking to <code>C</code> is its parent; <code>C</code> is a left or right child.</span></div>
        <div class="edu-card"><strong>Sibling</strong><span>Two nodes sharing the exact same parent node.</span></div>
        <div class="edu-card"><strong>Leaf (External Node)</strong><span>Node with degree 0 (both <code>left == NULL</code> and <code>right == NULL</code>).</span></div>
        <div class="edu-card"><strong>Internal Node</strong><span>Node with at least one non-NULL child (degree 1 or 2).</span></div>
        <div class="edu-card"><strong>Degree of a Node</strong><span>Number of direct children of a node (0, 1, or 2 in binary trees).</span></div>
        <div class="edu-card"><strong>Depth &amp; Level</strong><span>Number of edges from root to node. Root is at depth 0 (level 0).</span></div>
        <div class="edu-card"><strong>Height Convention</strong><span>Longest path in edges from node to a leaf. <strong>Single node = 0, Empty tree = -1.</strong></span></div>
        <div class="edu-card"><strong>Subtree</strong><span>Any node together with all of its descendants forms a valid binary tree.</span></div>
        <div class="edu-card"><strong>Ancestors &amp; Descendants</strong><span>Ancestors lie on the path from root to node; descendants lie in the node's left/right subtrees.</span></div>
      </div>

      <h3>Core Mathematical Properties</h3>
      <ul class="edu-list">
        <li><strong>Edges invariant:</strong> Any non-empty binary tree with $n$ nodes has exactly $n - 1$ edges.</li>
        <li><strong>Level capacity:</strong> Level $l$ (with root at $l=0$) contains at most $2^l$ nodes.</li>
        <li><strong>Height capacity:</strong> A binary tree of height $h \ge 0$ contains at most $2^{h+1} - 1$ nodes and at least $h + 1$ nodes.</li>
        <li><strong>Minimum height:</strong> For $n$ nodes, minimum height is $\lfloor \log_2 n \rfloor$; maximum height is $n - 1$.</li>
        <li><strong>Leaf vs degree-2 identity:</strong> In any non-empty binary tree, $n_0 = n_2 + 1$ (number of leaves equals number of degree-2 nodes plus 1).</li>
        <li><strong>Wasted pointers:</strong> Out of $2n$ child pointers in a tree of $n$ nodes, $n + 1$ pointers are <code>NULL</code> (which Threaded Binary Trees reclaim).</li>
      </ul>
    </div>

    <div class="edu-pane" data-edu-pane="types">
      <h3>Comparison of All 15 Binary Tree Types</h3>
      <div class="edu-table-wrap">
        <table class="edu-table">
          <thead>
            <tr>
              <th>Tree Type</th>
              <th>Definition</th>
              <th>Search</th>
              <th>Insert</th>
              <th>Delete</th>
              <th>Primary Application</th>
            </tr>
          </thead>
          <tbody>${typeRows}</tbody>
        </table>
      </div>
    </div>

    <div class="edu-pane" data-edu-pane="traversals">
      <h3>Recursive Algorithms &amp; Binary Tree Traversals</h3>
      <p>
        Because every binary tree is defined recursively as <code>(root, leftSubtree, rightSubtree)</code>, recursive DFS traversals mirror the data structure directly using the runtime call stack ($O(h)$ auxiliary space).
      </p>
      <div class="edu-grid">
        <div class="edu-card">
          <strong>Inorder (Left → Root → Right)</strong>
          <span>Produces sorted ascending output on BST/AVL/RBT and parenthesized infix expressions on Expression Trees.</span>
        </div>
        <div class="edu-card">
          <strong>Preorder (Root → Left → Right)</strong>
          <span>Captures root-first hierarchy for cloning trees, prefix Polish notation, and reconstruction with Inorder.</span>
        </div>
        <div class="edu-card">
          <strong>Postorder (Left → Right → Root)</strong>
          <span>Processes children before parent — essential for bottom-up expression evaluation, height calculation, and freeing memory (<code>free</code>).</span>
        </div>
        <div class="edu-card">
          <strong>Level Order (BFS Queue)</strong>
          <span>Visits nodes breadth-first level by level using a FIFO queue; finds shortest root-to-node paths and packs Complete trees.</span>
        </div>
        <div class="edu-card">
          <strong>Reverse Level Order</strong>
          <span>Prints bottom level left-to-right upward using a Queue + Stack.</span>
        </div>
        <div class="edu-card">
          <strong>Zigzag (Spiral) Level Order</strong>
          <span>Alternates Left→Right and Right→Left across consecutive levels.</span>
        </div>
      </div>
      <h4>Advantages &amp; Disadvantages of Binary Trees</h4>
      <ul class="edu-list">
        <li><strong>Advantages:</strong> Natural hierarchical representation; $O(\log n)$ search/insert/delete when balanced (AVL/RBT); dynamic memory growth without contiguous array reallocation; $O(1)$ priority extremum peek with Binary Heaps.</li>
        <li><strong>Disadvantages:</strong> Pointer memory overhead ($2$ pointers per node for linked trees); naive BSTs degrade to $O(n)$ on sorted input; poorer CPU cache locality than contiguous arrays (except array-backed Binary Heaps).</li>
      </ul>
    </div>

    <div class="edu-pane" data-edu-pane="apps">
      <h3>Practical Real-World Applications (Binary vs General Trees)</h3>
      <div class="edu-grid">
        <div class="edu-card">
          <strong>Ordered Dictionaries &amp; OS Kernels (Red-Black / AVL)</strong>
          <span><em>Exact Binary Tree fit:</em> C++ <code>std::map</code>, Java <code>TreeMap</code>, and the Linux CFS CPU scheduler use Red-Black Trees for guaranteed $O(\log n)$ worst-case updates.</span>
        </div>
        <div class="edu-card">
          <strong>Database Disk Indexing (B-Trees / B+ Trees vs BST)</strong>
          <span><em>Important distinction:</em> In-memory indexes use AVL/BSTs, whereas disk/SSD databases use high-fanout <strong>multi-way B+ Trees</strong> (generalized ordered trees) to minimize disk page reads.</span>
        </div>
        <div class="edu-card">
          <strong>Compilers &amp; Calculators (Expression Trees)</strong>
          <span><em>Exact Binary Tree fit:</em> Binary arithmetic operators form binary Expression Trees; full multi-construct language ASTs generalize to n-ary trees.</span>
        </div>
        <div class="edu-card">
          <strong>Priority Queues &amp; Graph Algorithms (Binary Heaps)</strong>
          <span><em>Exact Binary Tree fit:</em> Min/Max Heaps power Dijkstra’s shortest path, Prim’s MST, event simulators, and $O(n \log n)$ in-place Heap Sort.</span>
        </div>
        <div class="edu-card">
          <strong>Data Compression (Huffman Coding)</strong>
          <span><em>Exact Binary Tree fit:</em> Huffman trees are strictly <strong>Full Binary Trees</strong> assigning shorter bit prefixes to frequent symbols.</span>
        </div>
        <div class="edu-card">
          <strong>File Systems &amp; DOM (General N-ary Trees)</strong>
          <span><em>Distinction:</em> Directories and HTML DOM elements allow arbitrary child counts (n-ary trees), though any n-ary tree can be encoded as a binary tree via Left-Child Right-Sibling representation.</span>
        </div>
        <div class="edu-card">
          <strong>AI Decision Trees &amp; Game Dev (BSP / Quadtrees)</strong>
          <span>Binary yes/no decision splits and Binary Space Partitioning (BSP) trees directly use binary trees; 2D/3D spatial grids extend to Quadtrees (4-way) and Octrees (8-way).</span>
        </div>
        <div class="edu-card">
          <strong>Memory Allocators</strong>
          <span>Buddy memory allocators split blocks in powers of two along a binary tree; free-list allocators often index free blocks by size using balanced BSTs/Red-Black trees.</span>
        </div>
      </div>
    </div>
  `;
}
