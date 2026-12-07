/**
 * Educational Modes: Complexity & Chart Dashboard, Interactive Learning Hub,
 * Challenge Arena (including Pointer Repair), and 20-Slide College Presentation Mode.
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};

  /* ============================================================================
   * 1. COMPLEXITY ANALYSIS DASHBOARD & BENCHMARK CHARTS
   * ========================================================================== */
  const COMPLEXITY_ROWS = [
    ['Access by position (1..n)', 'O(n)', 'O(n)', 'O(n)', 'O(n)', 'Traversal from HEAD (or TAIL in DLL/CDLL)'],
    ['Search by value', 'O(n)', 'O(n)', 'O(n)', 'O(n)', 'Linear scan; no random-access binary search'],
    ['Insert at Beginning (HEAD)', 'O(1)', 'O(1)', 'O(1) w/ TAIL', 'O(1)', 'Direct pointer update at HEAD'],
    ['Insert at End (TAIL known)', 'O(1) w/ TAIL / O(n) HEAD-only', 'O(1)', 'O(1) w/ TAIL', 'O(1)', 'SLL without TAIL traverses O(n)'],
    ['Insert at Position / w/ Pred', 'O(n) search / O(1) relink', 'O(n) / O(1) w/ node', 'O(n) / O(1) w/ pred', 'O(n) / O(1) w/ node', 'Locating position is O(n); pointer update is O(1)'],
    ['Delete from Beginning', 'O(1)', 'O(1)', 'O(1) w/ TAIL', 'O(1)', 'Advance HEAD & free old head'],
    ['Delete from End (TAIL known)', 'O(n)', 'O(1)', 'O(n)', 'O(1)', 'SLL/CSLL need penultimate node; DLL/CDLL use TAIL->prev'],
    ['Delete at Position', 'O(n)', 'O(n) / O(1) w/ node', 'O(n)', 'O(n) / O(1) w/ node', 'DLL/CDLL delete known node in O(1)'],
    ['Reversal (Iterative)', 'O(n) time, O(1) space', 'O(n) time, O(1) space', 'O(n) time, O(1) space', 'O(n) time, O(1) space', 'SLL recursive uses O(n) call stack'],
    ['Traversal', 'O(n) fwd only', 'O(n) fwd & bwd', 'O(n) cyclic', 'O(n) cyclic fwd & bwd', 'Circular stops when returning to start'],
    ['Merge Sort', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(n log n)', 'O(log n) recursion stack space'],
    ['Memory Overhead / Node (64-bit)', '16 B (1 ptr)', '24 B (2 ptrs)', '16 B (1 ptr)', '24 B (2 ptrs)', 'Illustrative C: int=4B, ptr=8B + alignment']
  ];

  class ComplexityDashboard {
    constructor(containerEl) {
      this.container = containerEl;
      this.render('deleteEnd');
    }

    _measureActualOps(opKey) {
      const types = ['SLL', 'DLL', 'CSLL', 'CDLL'];
      const results = {};
      for (const t of types) {
        const list = LLV.createList(t, [10, 20, 30, 40, 50, 60]);
        let res;
        if (opKey === 'insertBegin') res = list.insertAtBeginning(5);
        else if (opKey === 'insertEnd') res = list.insertAtEnd(70);
        else if (opKey === 'deleteEnd') res = list.deleteFromEnd();
        else if (opKey === 'reverse') res = list.reverseIterative();
        else res = list.searchByValue(60);
        const last = res.steps[res.steps.length - 1] || { metrics: { visited: 0, comparisons: 0, pointerUpdates: 0 } };
        results[t] = last.metrics;
      }
      return results;
    }

    render(selectedOp = 'deleteEnd') {
      const stats = this._measureActualOps(selectedOp);
      const maxVal = Math.max(
        1,
        ...Object.values(stats).flatMap((m) => [m.visited, m.comparisons, m.pointerUpdates])
      );

      const barsHtml = ['SLL', 'DLL', 'CSLL', 'CDLL'].map((t) => {
        const m = stats[t];
        const w = (v) => Math.round((v / maxVal) * 100);
        return `
          <div class="llv-chart-row">
            <div class="llv-chart-lbl"><strong>${t}</strong></div>
            <div class="llv-chart-bars">
              <div class="llv-bar-line"><span class="llv-bar-tag">Visited (${m.visited})</span><div class="llv-bar-track"><div class="llv-bar-fill bar-cyan" style="width:${w(m.visited)}%"></div></div></div>
              <div class="llv-bar-line"><span class="llv-bar-tag">Comparisons (${m.comparisons})</span><div class="llv-bar-track"><div class="llv-bar-fill bar-orange" style="width:${w(m.comparisons)}%"></div></div></div>
              <div class="llv-bar-line"><span class="llv-bar-tag">Ptr Updates (${m.pointerUpdates})</span><div class="llv-bar-track"><div class="llv-bar-fill bar-purple" style="width:${w(m.pointerUpdates)}%"></div></div></div>
            </div>
          </div>
        `;
      }).join('');

      this.container.innerHTML = `
        <div class="llv-panel-card">
          <div class="llv-card-head-row">
            <h3>Complexity Comparison Matrix (SLL vs DLL vs CSLL vs CDLL)</h3>
            <span class="llv-badge-sm">Floyd's Cycle Detection: O(n) Time, O(1) Aux Space</span>
          </div>
          <div class="llv-table-wrap">
            <table class="llv-table">
              <thead>
                <tr>
                  <th>Operation</th><th>SLL</th><th>DLL</th><th>CSLL</th><th>CDLL</th><th>Notes (Predecessor / Pointer Assumptions)</th>
                </tr>
              </thead>
              <tbody>
                ${COMPLEXITY_ROWS.map((r) => `<tr>${r.map((c, i) => `<td>${i === 0 ? `<strong>${c}</strong>` : c}</td>`).join('')}</tr>`).join('')}
              </tbody>
            </table>
          </div>
          <div class="llv-compare-callout llv-mt-sm">
            <strong>Theoretical Auxiliary Space vs Snapshot Memory:</strong>
            <span>Iterative linked list operations use <code>O(1)</code> auxiliary memory in C. The visualizer additionally records immutable step snapshots in JavaScript so you can scrub <em>Previous Step</em> freely; those UI history snapshots are not part of the algorithm's theoretical space complexity.</span>
          </div>
        </div>

        <div class="llv-panel-card llv-mt-md">
          <div class="llv-card-head-row">
            <h3>Live Measured Operation Counts (6-Node List [10..60])</h3>
            <select id="llv-chart-op" class="llv-input llv-input-sm">
              <option value="deleteEnd" ${selectedOp === 'deleteEnd' ? 'selected' : ''}>Delete from End</option>
              <option value="insertBegin" ${selectedOp === 'insertBegin' ? 'selected' : ''}>Insert at Beginning</option>
              <option value="insertEnd" ${selectedOp === 'insertEnd' ? 'selected' : ''}>Insert at End</option>
              <option value="reverse" ${selectedOp === 'reverse' ? 'selected' : ''}>Reverse List</option>
              <option value="search" ${selectedOp === 'search' ? 'selected' : ''}>Search Tail (60)</option>
            </select>
          </div>
          <div class="llv-chart-box">${barsHtml}</div>
        </div>
      `;

      const sel = this.container.querySelector('#llv-chart-op');
      if (sel) sel.addEventListener('change', (e) => this.render(e.target.value));
    }
  }

  /* ============================================================================
   * 2. EDUCATIONAL LEARNING HUB & INTERACTIVE REAL-WORLD DEMOS
   * ========================================================================== */
  const LEARNING_TOPICS = [
    { id: 'intro', title: '1. Introduction & Dynamic Memory', body: 'A linked list stores elements in non-contiguous heap blocks allocated dynamically via malloc() and freed via free(). Unlike arrays, nodes do not need adjacent RAM addresses.' },
    { id: 'node', title: '2. Node Structure, HEAD, TAIL & NULL', body: 'Each node holds a data payload and pointer(s) storing the address of adjacent nodes. HEAD locates the start, TAIL locates the end, and NULL marks the termination of a linear chain.' },
    { id: 'types', title: '3. The Four Linked List Variants', body: 'SLL (data + next), DLL (prev + data + next), CSLL (TAIL->next = HEAD), and CDLL (bidirectional ring where TAIL->next = HEAD and HEAD->prev = TAIL).' },
    { id: 'ops', title: '4. Insertion, Deletion & Search', body: 'Insertion/deletion at known endpoints is O(1) pointer relinking; locating an arbitrary 1-based position or value takes O(n) sequential traversal.' },
    { id: 'adv', title: '5. Reversal, Fast/Slow, Sorting & Polynomials', body: 'Three-pointer iterative reversal runs in O(n)/O(1). Tortoise & Hare finds middles and cycles in O(n)/O(1). Merge Sort splits and merges linked lists in O(n log n). Polynomial nodes store (coeff, exp, next).' }
  ];

  class LearningHub {
    constructor(containerEl) {
      this.container = containerEl;
      this.playlist = ['Track 1: Intro', 'Track 2: Binary Beat', 'Track 3: Pointer Waltz', 'Track 4: Recursive Finale'];
      this.playIdx = 0;
      this.history = ['home.edu', 'dsa.edu/lists', 'dsa.edu/dll'];
      this.histIdx = 2;
      this.rrQueue = [{ name: 'P1', rem: 4 }, { name: 'P2', rem: 3 }, { name: 'P3', rem: 2 }];
      this.lruCache = ['Key:C', 'Key:A', 'Key:D'];
      this.render();
    }

    render() {
      const typesCards = Object.values(LLV.LIST_META).map((m) => `
        <div class="llv-learn-type-card">
          <h4>${m.name} (${m.code})</h4>
          <p>${m.definition}</p>
          <pre class="llv-mini-code">${m.structure}</pre>
          <p><strong>Pointers:</strong> ${m.pointerRelationships}</p>
          <p><strong>Memory:</strong> ${m.memoryReq}</p>
          <p><strong>Complexity:</strong> ${m.complexitySummary}</p>
          <div class="llv-two-col">
            <div><strong>Advantages:</strong><ul>${m.advantages.map((a) => `<li>${a}</li>`).join('')}</ul></div>
            <div><strong>Disadvantages:</strong><ul>${m.disadvantages.map((d) => `<li>${d}</li>`).join('')}</ul></div>
          </div>
          <p><strong>Applications:</strong> ${m.applications.join(' · ')}</p>
        </div>
      `).join('');

      this.container.innerHTML = `
        <div class="llv-panel-card">
          <h3>Core Concepts & Theory</h3>
          <div class="llv-topic-grid">
            ${LEARNING_TOPICS.map((t) => `<div class="llv-topic-box"><h4>${t.title}</h4><p>${t.body}</p></div>`).join('')}
          </div>
        </div>

        <div class="llv-panel-card llv-mt-md">
          <h3>Interactive Real-World Linked List Applications</h3>
          <div class="llv-apps-grid">
            <div class="llv-app-demo">
              <h4>🎵 Music Playlist (CDLL)</h4>
              <p>Current: <strong>${this.playlist[this.playIdx]}</strong></p>
              <div class="llv-btn-row">
                <button type="button" class="llv-btn llv-btn-xs" id="llv-demo-prev-song">⏮ Prev (<-prev)</button>
                <button type="button" class="llv-btn llv-btn-xs" id="llv-demo-next-song">Next (->next) ⏭</button>
              </div>
              <small>Circular links wrap seamlessly from last track back to Track 1.</small>
            </div>

            <div class="llv-app-demo">
              <h4>🌐 Browser Navigation & Undo/Redo (DLL)</h4>
              <p>Active Page: <code>${this.history[this.histIdx]}</code></p>
              <div class="llv-btn-row">
                <button type="button" class="llv-btn llv-btn-xs" id="llv-demo-back" ${this.histIdx === 0 ? 'disabled' : ''}>← Back</button>
                <button type="button" class="llv-btn llv-btn-xs" id="llv-demo-fwd" ${this.histIdx >= this.history.length - 1 ? 'disabled' : ''}>Forward →</button>
                <button type="button" class="llv-btn llv-btn-xs" id="llv-demo-visit">+ Visit New</button>
              </div>
              <small>Doubly linked nodes store <code>prev</code> and <code>next</code> states.</small>
            </div>

            <div class="llv-app-demo">
              <h4>⚙️ Round-Robin CPU Scheduler (CSLL)</h4>
              <p>Ready Ring: <code>${this.rrQueue.map((p, i) => (i === 0 ? `[${p.name}:${p.rem}ms]` : `${p.name}:${p.rem}ms`)).join(' → ') || 'All Done!'}</code></p>
              <div class="llv-btn-row">
                <button type="button" class="llv-btn llv-btn-xs" id="llv-demo-rr-step">Run 1 Quantum (2ms)</button>
                <button type="button" class="llv-btn llv-btn-xs" id="llv-demo-rr-reset">Reset Processes</button>
              </div>
              <small>CSLL rotates head to tail after each CPU quantum.</small>
            </div>

            <div class="llv-app-demo">
              <h4>⚡ LRU Cache (Hash Map + DLL)</h4>
              <p>MRU → LRU: <code>${this.lruCache.join(' ⇄ ')}</code></p>
              <div class="llv-btn-row">
                <button type="button" class="llv-btn llv-btn-xs" data-lru="A">Access A</button>
                <button type="button" class="llv-btn llv-btn-xs" data-lru="B">Access B</button>
                <button type="button" class="llv-btn llv-btn-xs" data-lru="E">Access E (Evict LRU)</button>
              </div>
              <small>Combines a Hash Map (O(1) lookup) with a DLL (O(1) move-to-front & tail eviction).</small>
            </div>
          </div>
        </div>

        <div class="llv-panel-card llv-mt-md">
          <h3>Complete Reference Guide for All 4 Linked List Types</h3>
          <div class="llv-learn-types-grid">${typesCards}</div>
        </div>
      `;

      this.container.querySelector('#llv-demo-prev-song').addEventListener('click', () => {
        this.playIdx = (this.playIdx - 1 + this.playlist.length) % this.playlist.length;
        this.render();
      });
      this.container.querySelector('#llv-demo-next-song').addEventListener('click', () => {
        this.playIdx = (this.playIdx + 1) % this.playlist.length;
        this.render();
      });
      this.container.querySelector('#llv-demo-back').addEventListener('click', () => {
        if (this.histIdx > 0) this.histIdx -= 1;
        this.render();
      });
      this.container.querySelector('#llv-demo-fwd').addEventListener('click', () => {
        if (this.histIdx < this.history.length - 1) this.histIdx += 1;
        this.render();
      });
      this.container.querySelector('#llv-demo-visit').addEventListener('click', () => {
        this.history = this.history.slice(0, this.histIdx + 1);
        this.history.push(`dsa.edu/node-${this.history.length + 1}`);
        this.histIdx = this.history.length - 1;
        this.render();
      });
      this.container.querySelector('#llv-demo-rr-step').addEventListener('click', () => {
        if (this.rrQueue.length === 0) return;
        const head = this.rrQueue.shift();
        head.rem -= 2;
        if (head.rem > 0) this.rrQueue.push(head);
        this.render();
      });
      this.container.querySelector('#llv-demo-rr-reset').addEventListener('click', () => {
        this.rrQueue = [{ name: 'P1', rem: 4 }, { name: 'P2', rem: 3 }, { name: 'P3', rem: 2 }];
        this.render();
      });
      this.container.querySelectorAll('[data-lru]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = 'Key:' + btn.getAttribute('data-lru');
          this.lruCache = this.lruCache.filter((k) => k !== key);
          this.lruCache.unshift(key);
          if (this.lruCache.length > 3) this.lruCache.pop();
          this.render();
        });
      });
    }
  }

  /* ============================================================================
   * 3. INTERACTIVE CHALLENGE ARENA & POINTER REPAIR WORKSPACE
   * ========================================================================== */
  const QUESTION_BANK = {
    beginner: [
      {
        q: 'Given SLL [10, 20, 30], what is the result after inserting 5 at the beginning?',
        options: ['[5, 10, 20, 30]', '[10, 20, 30, 5]', '[10, 5, 20, 30]', '[30, 20, 10, 5]'],
        ans: 0,
        hint: 'Insert at beginning sets newNode->next = head, then head = newNode.',
        explain: 'The new node 5 becomes the new HEAD pointing to 10, yielding [5, 10, 20, 30].',
        demo: () => { const l = new LLV.SinglyLinkedList([10, 20, 30]); return l.insertAtBeginning(5).steps; }
      },
      {
        q: 'Which pointer value explicitly terminates the last node of a non-empty Singly Linked List?',
        options: ['HEAD', 'TAIL', 'NULL', '0x1000'],
        ans: 2,
        hint: 'Linear lists end with a sentinel null pointer.',
        explain: 'In an SLL, TAIL->next is always NULL to terminate traversal.'
      },
      {
        q: 'In a Doubly Linked List, what is HEAD->prev?',
        options: ['TAIL', 'HEAD', 'NULL', 'Undefined garbage'],
        ans: 2,
        hint: 'Only circular lists link HEAD->prev to TAIL.',
        explain: 'A linear DLL has HEAD->prev = NULL and TAIL->next = NULL.'
      },
      {
        q: 'What is the time complexity of deleting the HEAD node of a Singly Linked List?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        ans: 0,
        hint: 'No traversal is needed to unlink the first node.',
        explain: 'Saving temp = head, advancing head = head->next, and calling free(temp) takes O(1) constant time.'
      }
    ],
    intermediate: [
      {
        q: 'Why does deleting the TAIL of a Singly Linked List generally take O(n) time even when TAIL is known?',
        options: [
          'SLL nodes cannot call free()',
          'SLL lacks a prev pointer, so finding the penultimate node requires traversing from HEAD',
          'TAIL->next must be shifted like an array',
          'Malloc takes O(n) time'
        ],
        ans: 1,
        hint: 'To update the new TAIL->next = NULL, you need the node right before TAIL.',
        explain: 'Without a prev pointer, you must traverse from HEAD until curr->next == TAIL, taking O(n) steps.',
        demo: () => { const l = new LLV.SinglyLinkedList([10, 20, 30, 40]); return l.deleteFromEnd().steps; }
      },
      {
        q: 'Given [10, 20, 30, 40, 50, 60], which node does slow point to when using standard 2nd-middle Fast & Slow pointers?',
        options: ['20 (pos 2)', '30 (pos 3)', '40 (pos 4)', '50 (pos 5)'],
        ans: 2,
        hint: 'Loop runs while (fast != NULL && fast->next != NULL).',
        explain: 'slow advances 3 times from pos 1 to pos 4 (40), while fast reaches NULL.',
        demo: () => { const l = new LLV.SinglyLinkedList([10, 20, 30, 40, 50, 60]); return l.findMiddleNode(true).steps; }
      },
      {
        q: 'During iterative SLL reversal (prev, curr, next), why must you save next = curr->next BEFORE curr->next = prev?',
        options: [
          'Otherwise free() is triggered',
          'Reassigning curr->next overwrites the link to the rest of the list',
          'To keep TAIL unchanged',
          'Because C forbids pointer assignment'
        ],
        ans: 1,
        hint: 'You only have one next pointer per SLL node.',
        explain: 'Once curr->next is overwritten to prev, the reference to the remaining unreversed nodes would be lost if not saved in next.',
        demo: () => { const l = new LLV.SinglyLinkedList([10, 20, 30, 40]); return l.reverseIterative().steps; }
      },
      {
        q: 'What is the result of adding P(x) = 5x³ + 4x² + 2 and Q(x) = 3x³ - 4x² + 7x + 1?',
        options: ['8x³ + 7x + 3', '8x³ + 8x² + 7x + 3', '2x³ + 7x + 1', '8x³ + 7x + 2'],
        ans: 0,
        hint: 'Notice +4x² + (-4x²) cancels out!',
        explain: 'Matching exponents combine: (5+3)x³ + (4-4)x² + 7x + (2+1) = 8x³ + 7x + 3 (zero-coefficient term removed).'
      }
    ],
    advanced: [
      {
        q: "In Floyd's Cycle Detection, after slow and fast meet inside the cycle, why do we reset slow = HEAD and move both 1 step at a time?",
        options: [
          'To sort the cycle nodes',
          'Because distance(HEAD, entry) equals k * cycleLen - distance(entry, meetingPoint)',
          'To double the speed of slow',
          'To free the meeting node'
        ],
        ans: 1,
        hint: '2 * (L1 + L2) = L1 + L2 + k*C implies L1 = k*C - L2.',
        explain: 'Advancing both 1 step from HEAD and meeting point causes them to arrive simultaneously at the cycle entry node in O(n) time and O(1) space.',
        demo: () => { const f = new LLV.FloydDiagnosticEngine([10, 20, 30, 40, 50], 2); return f.runFloydAlgorithm(false).steps; }
      },
      {
        q: 'In a Circular Doubly Linked List with 1 single node X, what are X->next and X->prev?',
        options: ['Both NULL', 'next = X, prev = NULL', 'Both point to X itself', 'next = HEAD, prev = NULL'],
        ans: 2,
        hint: 'HEAD and TAIL both equal X.',
        explain: 'In a 1-node CDLL, TAIL->next = HEAD and HEAD->prev = TAIL, so X->next == X and X->prev == X.'
      },
      {
        q: 'Which sorting algorithm achieves O(n log n) time on a Singly Linked List using pointer relinking and O(log n) recursion stack?',
        options: ['Bubble Sort', 'Insertion Sort', 'Merge Sort', 'Selection Sort'],
        ans: 2,
        hint: 'It splits via slow/fast pointers and merges without extra array allocation.',
        explain: 'Merge Sort divides in O(n) and merges sorted halves by relinking next pointers in O(n log n) total time.'
      }
    ]
  };

  class ChallengeArena {
    constructor(containerEl) {
      this.container = containerEl;
      this.level = 'beginner';
      this.qIdx = 0;
      this.score = 0;
      this.answered = 0;
      this.feedback = '';
      this.showHint = false;
      this.repairTargetNext = null;
      this._initRepairProblem();
      this.render();
    }

    _initRepairProblem() {
      // Isolated diagnostic SLL: 10 -> 20 -> 30 -> 40, where node 20's next is broken (pointing to 40, skipping 30!)
      this.repairBrokenTo = '40';
      this.repairFeedback = 'Node [20]->next currently skips [30] and points to [40]! Choose the correct node address for [20]->next to repair the list.';
    }

    render() {
      const bank = QUESTION_BANK[this.level];
      const item = bank[this.qIdx % bank.length];

      this.container.innerHTML = `
        <div class="llv-two-col-wide">
          <div class="llv-panel-card">
            <div class="llv-card-head-row">
              <h3>Interactive DSA Quiz Arena</h3>
              <div class="llv-btn-row">
                <select id="llv-ch-level" class="llv-input llv-input-sm">
                  <option value="beginner" ${this.level === 'beginner' ? 'selected' : ''}>Beginner</option>
                  <option value="intermediate" ${this.level === 'intermediate' ? 'selected' : ''}>Intermediate</option>
                  <option value="advanced" ${this.level === 'advanced' ? 'selected' : ''}>Advanced</option>
                </select>
                <span class="llv-step-pill">Score: ${this.score} / ${this.answered}</span>
              </div>
            </div>

            <div class="llv-quiz-box">
              <div class="llv-quiz-q">Q${(this.qIdx % bank.length) + 1}. ${item.q}</div>
              <div class="llv-quiz-opts">
                ${item.options.map((opt, idx) => `<button type="button" class="llv-quiz-opt" data-qopt="${idx}">${String.fromCharCode(65 + idx)}. ${opt}</button>`).join('')}
              </div>
              <div class="llv-btn-row llv-mt-sm">
                <button type="button" id="llv-ch-hint" class="llv-btn llv-btn-xs">💡 Show Hint</button>
                <button type="button" id="llv-ch-rand" class="llv-btn llv-btn-xs">🎲 Random Question</button>
                <button type="button" id="llv-ch-next" class="llv-btn llv-btn-xs llv-btn-primary">Next Question →</button>
              </div>
              ${this.showHint ? `<div class="llv-hint-box"><strong>Hint:</strong> ${item.hint}</div>` : ''}
              ${this.feedback ? `<div class="llv-feedback-box">${this.feedback}</div>` : ''}
              <div id="llv-ch-demo-stage" class="llv-ch-demo-stage"></div>
            </div>
          </div>

          <div class="llv-panel-card">
            <div class="llv-card-head-row">
              <h3>Pointer Repair Challenge (Isolated Diagnostic Workspace)</h3>
              <button type="button" id="llv-rep-reset" class="llv-btn llv-btn-xs">Reset Broken List</button>
            </div>
            <p class="llv-muted-note">Expected SLL: <code>HEAD → [10] → [20] → [30] → [40] → NULL</code></p>
            <div class="llv-repair-diagram">
              <span class="llv-mini-node">HEAD → 10 (0x1000)</span>
              <span class="llv-poly-arrow">→</span>
              <span class="llv-mini-node is-active">20 (0x1040)</span>
              <span class="llv-poly-arrow ${this.repairBrokenTo === '30' ? '' : 'is-broken'}">→</span>
              <span class="llv-mini-node ${this.repairBrokenTo === '30' ? '' : 'is-orphan'}">30 (0x1080)</span>
              <span class="llv-poly-arrow">→</span>
              <span class="llv-mini-node">40 (0x10C0) → NULL</span>
            </div>
            <div class="llv-field-group llv-mt-sm">
              <label>Reconnect <code>Node[20]->next</code> to:</label>
              <div class="llv-btn-row">
                <button type="button" class="llv-btn llv-btn-xs" data-rep="10">0x1000 (10)</button>
                <button type="button" class="llv-btn llv-btn-xs" data-rep="30">0x1080 (30)</button>
                <button type="button" class="llv-btn llv-btn-xs" data-rep="40">0x10C0 (40)</button>
                <button type="button" class="llv-btn llv-btn-xs" data-rep="NULL">NULL</button>
              </div>
            </div>
            <div class="llv-feedback-box llv-mt-sm">${this.repairFeedback}</div>
          </div>
        </div>
      `;

      this.container.querySelector('#llv-ch-level').addEventListener('change', (e) => {
        this.level = e.target.value;
        this.qIdx = 0;
        this.feedback = '';
        this.showHint = false;
        this.render();
      });

      this.container.querySelector('#llv-ch-hint').addEventListener('click', () => {
        this.showHint = !this.showHint;
        this.render();
      });

      this.container.querySelector('#llv-ch-next').addEventListener('click', () => {
        this.qIdx += 1;
        this.feedback = '';
        this.showHint = false;
        this.render();
      });

      this.container.querySelector('#llv-ch-rand').addEventListener('click', () => {
        const len = QUESTION_BANK[this.level].length;
        this.qIdx = Math.floor(Math.random() * len);
        this.feedback = '';
        this.showHint = false;
        this.render();
      });

      this.container.querySelectorAll('[data-qopt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const chosen = Number(btn.getAttribute('data-qopt'));
          this.answered += 1;
          const ok = chosen === item.ans;
          if (ok) this.score += 1;
          this.feedback = `${ok ? '✅ Correct!' : '❌ Not quite.'} ${item.explain}`;
          this.render();
          if (typeof item.demo === 'function') {
            const demoStage = this.container.querySelector('#llv-ch-demo-stage');
            if (demoStage) {
              demoStage.style.height = '220px';
              const r = new LLV.ListRenderer(demoStage, { compact: true, mode3D: true });
              const a = new LLV.AnimationController((snap) => { r.render(snap); r.fitToScreen(); });
              a.loadTrace(item.demo(), true);
            }
          }
        });
      });

      this.container.querySelector('#llv-rep-reset').addEventListener('click', () => {
        this._initRepairProblem();
        this.render();
      });

      this.container.querySelectorAll('[data-rep]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-rep');
          this.repairBrokenTo = target;
          if (target === '30') {
            this.repairFeedback = '✅ List Repaired! [20]->next now points to [30] (0x1080), which already points to [40] → NULL. All 4 nodes are reachable!';
          } else if (target === '10') {
            this.repairFeedback = '❌ Error: Pointing [20]->next to [10] creates an infinite accidental cycle and orphans [30] and [40]!';
          } else if (target === 'NULL') {
            this.repairFeedback = '❌ Error: Setting [20]->next = NULL prematurely truncates the list and leaks [30] and [40]!';
          } else {
            this.repairFeedback = '❌ Still broken: [20]->next skips [30], leaving [30] orphaned in memory.';
          }
          this.render();
        });
      });
    }
  }

  /* ============================================================================
   * 4. SPECIAL 20-SLIDE COLLEGE PRESENTATION MODE
   * ========================================================================== */
  const PRESENTATION_SLIDES = [
    {
      title: '1. Introduction to Linked Lists',
      type: 'SLL', values: [10, 20, 30, 40], op: 'idle',
      text: 'A linked list is a dynamic linear data structure composed of independent nodes connected by pointers rather than contiguous array indices.'
    },
    {
      title: '2. Dynamic Memory Allocation',
      type: 'SLL', values: [12, 24, 36], op: 'insertEnd', arg: 48,
      text: 'Nodes are allocated on the heap at runtime using malloc(). Notice the non-contiguous hex addresses (0x1000, 0x1038, ...).'
    },
    {
      title: '3. Node Structure and Pointers',
      type: 'SLL', values: [10, 20, 30], op: 'idle',
      text: 'Each Singly Linked List node holds two compartments: | DATA | NEXT |. HEAD locates the first node; TAIL->next is NULL.'
    },
    {
      title: '4. Singly Linked List (SLL)',
      type: 'SLL', values: [10, 20, 30, 40], op: 'traverse',
      text: 'Traversal in an SLL proceeds in one direction from HEAD to NULL. Random position access requires O(n) sequential pointer hops.'
    },
    {
      title: '5. Singly Linked List Insertion',
      type: 'SLL', values: [10, 20, 40], op: 'insertPos', arg: 30, pos: 3,
      text: 'Inserting at position 3 locates the predecessor (pos 2), allocates 30, sets newNode->next = curr->next, then curr->next = newNode.'
    },
    {
      title: '6. Singly Linked List Deletion',
      type: 'SLL', values: [10, 20, 30, 40], op: 'deletePos', pos: 2,
      text: 'Deletion bypasses the target node (prev->next = temp->next) and explicitly deallocates heap memory via free(temp).'
    },
    {
      title: '7. Doubly Linked List (DLL)',
      type: 'DLL', values: [10, 20, 30, 40], op: 'insertBegin', arg: 5,
      text: 'Every DLL node stores | PREV | DATA | NEXT |, enabling O(1) operations at both HEAD and TAIL when both endpoint pointers are maintained.'
    },
    {
      title: '8. Forward and Backward Traversal',
      type: 'DLL', values: [10, 20, 30, 40], op: 'traverseBack',
      text: 'Using the TAIL pointer and prev links, a DLL traverses backward from TAIL to HEAD in O(n) without recursion or extra space.'
    },
    {
      title: '9. Circular Singly Linked List (CSLL)',
      type: 'CSLL', values: [10, 20, 30, 40], op: 'rotate', arg: 1,
      text: 'In a CSLL, TAIL->next points back to HEAD. Traversal terminates when curr returns to HEAD, preventing infinite loops.'
    },
    {
      title: '10. Circular Doubly Linked List (CDLL)',
      type: 'CDLL', values: [10, 20, 30, 40], op: 'insertEnd', arg: 50,
      text: 'CDLL forms a bidirectional closed ring: TAIL->next == HEAD and HEAD->prev == TAIL, ideal for continuous wrap-around navigation.'
    },
    {
      title: '11. Linked List Reversal',
      type: 'SLL', values: [10, 20, 30, 40, 50], op: 'reverse',
      text: 'Iterative reversal uses three pointers (prev, curr, next) to flip every next link in-place in O(n) time and O(1) auxiliary space.'
    },
    {
      title: '12. Fast and Slow Pointer Technique',
      type: 'SLL', values: [10, 20, 30, 40, 50], op: 'middle',
      text: 'Moving slow by 1 node and fast by 2 nodes locates the middle node in a single pass without counting list length first.'
    },
    {
      title: "13. Floyd's Cycle Detection",
      type: 'FLOYD', values: [10, 20, 30, 40, 50, 60], entryPos: 3,
      text: 'Tortoise & Hare detects an accidental cycle in O(n) time / O(1) space, finds the meeting point, and locates the exact cycle entry.'
    },
    {
      title: '14. Linked List Sorting (Merge Sort)',
      type: 'SLL', values: [40, 10, 50, 20, 30], op: 'mergeSort',
      text: 'Merge Sort splits the list via slow/fast pointers and merges sorted halves by relinking pointers in O(n log n) time.'
    },
    {
      title: '15. Merging Two Linked Lists',
      type: 'MERGE', valuesA: [10, 30, 50], valuesB: [20, 40, 60],
      text: 'Two sorted lists are merged in O(n + m) by comparing front nodes and appending the smaller node via pointer updates.'
    },
    {
      title: '16. Polynomial Representation and Addition',
      type: 'POLY',
      text: 'Each polynomial term becomes a node (coefficient, exponent, next) kept in descending exponent order for clean O(m+n) addition.'
    },
    {
      title: '17. Four-Way Linked List Comparison',
      type: 'FOURWAY',
      text: 'Comparing SLL, DLL, CSLL, and CDLL reveals exact trade-offs between pointer overhead (16B vs 24B) and O(1) tail operations.'
    },
    {
      title: '18. Array vs Linked List Comparison',
      type: 'ARRAY_VS',
      text: 'Arrays give O(1) random indexing and great cache locality; Linked Lists give O(1) pointer-based insertion/deletion without shifting.'
    },
    {
      title: '19. Complexity Analysis Summary',
      type: 'COMPLEXITY',
      text: 'Summary of asymptotic complexities: Search O(n), Head ops O(1), DLL Tail ops O(1), Reversal O(n), Merge Sort O(n log n), Floyd O(n).'
    },
    {
      title: '20. Real-world Applications and Conclusion',
      type: 'CONCLUSION',
      text: 'Linked lists power OS schedulers (CSLL), browser history & undo/redo (DLL), LRU caches (Hash Map + DLL), and symbolic polynomials!'
    }
  ];

  class PresentationMode {
    constructor(containerEl) {
      this.container = containerEl;
      this.slideIdx = 0;
      this.autoPlay = false;
      this._autoTimer = null;
      this.renderer = null;
      this.anim = null;
      this.codeViz = null;
      this._initUI();
      this.loadSlide(0);
    }

    _initUI() {
      this.container.innerHTML = `
        <div class="llv-pres-shell">
          <div class="llv-pres-topbar">
            <div>
              <span class="llv-badge-sm" id="llv-pres-num">Slide 1 / 20</span>
              <strong id="llv-pres-title" class="llv-pres-title"></strong>
            </div>
            <div class="llv-btn-row">
              <button type="button" id="llv-pres-prev" class="llv-btn llv-btn-secondary llv-btn-xs">◀ Prev Slide</button>
              <button type="button" id="llv-pres-auto" class="llv-btn llv-btn-secondary llv-btn-xs">Auto-Advance: OFF</button>
              <button type="button" id="llv-pres-replay" class="llv-btn llv-btn-primary llv-btn-xs">▶ Animate Slide</button>
              <button type="button" id="llv-pres-next" class="llv-btn llv-btn-secondary llv-btn-xs">Next Slide ▶</button>
              <button type="button" id="llv-pres-fs" class="llv-btn llv-btn-secondary llv-btn-xs">⛶ Fullscreen</button>
            </div>
          </div>
          <div class="llv-pres-progress"><div class="llv-pres-progress-bar" id="llv-pres-bar"></div></div>
          <div class="llv-pres-body">
            <div class="llv-pres-main">
              <div class="llv-pres-caption" id="llv-pres-caption"></div>
              <div class="llv-pres-stage" id="llv-pres-stage"></div>
              <div class="llv-pres-step-note" id="llv-pres-step-note"></div>
            </div>
            <aside class="llv-pres-code" id="llv-pres-code"></aside>
          </div>
        </div>
      `;

      this.container.querySelector('#llv-pres-prev').addEventListener('click', () => this.loadSlide(this.slideIdx - 1));
      this.container.querySelector('#llv-pres-next').addEventListener('click', () => this.loadSlide(this.slideIdx + 1));
      this.container.querySelector('#llv-pres-replay').addEventListener('click', () => this.loadSlide(this.slideIdx));
      this.container.querySelector('#llv-pres-auto').addEventListener('click', (e) => {
        this.autoPlay = !this.autoPlay;
        e.target.textContent = `Auto-Advance: ${this.autoPlay ? 'ON' : 'OFF'}`;
        this._manageAutoTimer();
      });
      this.container.querySelector('#llv-pres-fs').addEventListener('click', () => {
        const shell = this.container.querySelector('.llv-pres-shell');
        if (!document.fullscreenElement) shell.requestFullscreen && shell.requestFullscreen();
        else document.exitFullscreen && document.exitFullscreen();
      });
    }

    _manageAutoTimer() {
      if (this._autoTimer) clearInterval(this._autoTimer);
      this._autoTimer = null;
      if (this.autoPlay) {
        this._autoTimer = setInterval(() => {
          this.loadSlide((this.slideIdx + 1) % PRESENTATION_SLIDES.length);
        }, 7000);
      }
    }

    loadSlide(idx) {
      if (this.anim) this.anim.pause();
      const total = PRESENTATION_SLIDES.length;
      this.slideIdx = ((idx % total) + total) % total;
      const slide = PRESENTATION_SLIDES[this.slideIdx];

      this.container.querySelector('#llv-pres-num').textContent = `Slide ${this.slideIdx + 1} / ${total}`;
      this.container.querySelector('#llv-pres-title').textContent = slide.title;
      this.container.querySelector('#llv-pres-caption').textContent = slide.text;
      this.container.querySelector('#llv-pres-bar').style.width = `${Math.round(((this.slideIdx + 1) / total) * 100)}%`;

      const stage = this.container.querySelector('#llv-pres-stage');
      const codeEl = this.container.querySelector('#llv-pres-code');
      const noteEl = this.container.querySelector('#llv-pres-step-note');
      stage.innerHTML = '';

      this.codeViz = new LLV.CCode.CCodeVisualizer(codeEl);

      // Special summary slides
      if (slide.type === 'POLY') {
        const p = LLV.PolynomialEngine.parseExpression('5x^3 + 4x^2 + 2').terms;
        const q = LLV.PolynomialEngine.parseExpression('3x^3 + 2x^2 + 7x + 1').terms;
        const sum = LLV.PolynomialEngine.addOrSubtract(p, q, false);
        stage.innerHTML = `
          <div class="llv-pres-summary">
            <p><strong>P(x):</strong> ${LLV.PolynomialEngine.formatPolynomial(p)}</p>
            <p><strong>Q(x):</strong> ${LLV.PolynomialEngine.formatPolynomial(q)}</p>
            <p><strong>P(x) + Q(x):</strong> <code>${sum.formatted}</code></p>
            <ul>${sum.steps.map((s) => `<li>${s}</li>`).join('')}</ul>
          </div>
        `;
        codeEl.innerHTML = `<pre class="llv-mini-code">${LLV.CCode.DOWNLOADABLE_PROGRAMS['polynomial_linked_list.c'].slice(0, 820)}</pre>`;
        noteEl.textContent = 'Polynomial nodes store (coefficient, exponent, next) in descending exponent order.';
        return;
      }

      if (slide.type === 'FOURWAY' || slide.type === 'ARRAY_VS' || slide.type === 'COMPLEXITY' || slide.type === 'CONCLUSION') {
        stage.innerHTML = `
          <div class="llv-pres-summary">
            <h4>Key Takeaways</h4>
            <ul>
              <li><strong>SLL:</strong> Minimal 16B node, O(1) head ops, O(n) tail deletion.</li>
              <li><strong>DLL:</strong> Bidirectional 24B node, O(1) head & tail ops, browser history & LRU cache.</li>
              <li><strong>CSLL:</strong> Ring topology (TAIL->next = HEAD), Round-Robin scheduling.</li>
              <li><strong>CDLL:</strong> Symmetric bidirectional ring, media carousels & window switchers.</li>
              <li><strong>Arrays vs Lists:</strong> O(1) random access vs O(1) known-position pointer relinking.</li>
            </ul>
          </div>
        `;
        codeEl.innerHTML = `<div class="llv-code-header"><strong>Summary Reference</strong></div><div class="llv-pres-caption">Use the dedicated tabs in the main navigation to interactively explore 4-Way Comparison, Complexity Charts, and Real-World Apps live!</div>`;
        noteEl.textContent = slide.text;
        return;
      }

      this.renderer = new LLV.ListRenderer(stage, { mode3D: true, largePresentation: true });
      this.anim = new LLV.AnimationController((snap) => {
        this.renderer.render(snap);
        this.renderer.fitToScreen();
        this.codeViz.render(snap, snap.listType || 'SLL');
        noteEl.textContent = snap.explanation || '';
      });

      let steps = [];
      if (slide.type === 'FLOYD') {
        const floyd = new LLV.FloydDiagnosticEngine(slide.values, slide.entryPos);
        steps = floyd.runFloydAlgorithm(false).steps;
      } else if (slide.type === 'MERGE') {
        steps = LLV.MergeLabEngine.runOperation(slide.valuesA, slide.valuesB, 'sortedMerge', false).steps;
      } else {
        const list = LLV.createList(slide.type, slide.values);
        if (slide.op === 'idle') {
          list._beginTrace(slide.title);
          steps = [list._recordStep({ phase: 'complete', cCodeOp: 'insertBegin', cLine: 1, explanation: slide.text })];
        } else if (slide.op === 'insertEnd') steps = list.insertAtEnd(slide.arg).steps;
        else if (slide.op === 'insertBegin') steps = list.insertAtBeginning(slide.arg).steps;
        else if (slide.op === 'insertPos') steps = list.insertAtPosition(slide.arg, slide.pos).steps;
        else if (slide.op === 'deletePos') steps = list.deleteAtPosition(slide.pos).steps;
        else if (slide.op === 'traverse') steps = list.traverseForward().steps;
        else if (slide.op === 'traverseBack') steps = list.traverseBackward().steps;
        else if (slide.op === 'rotate') steps = list.rotate(slide.arg).steps;
        else if (slide.op === 'reverse') steps = list.reverseIterative().steps;
        else if (slide.op === 'middle') steps = list.findMiddleNode(true).steps;
        else if (slide.op === 'mergeSort') steps = list.sortMerge().steps;
      }

      this.anim.loadTrace(steps, steps.length > 1);
    }
  }

  LLV.COMPLEXITY_ROWS = COMPLEXITY_ROWS;
  LLV.PRESENTATION_SLIDES = PRESENTATION_SLIDES;
  LLV.ComplexityDashboard = ComplexityDashboard;
  LLV.LearningHub = LearningHub;
  LLV.ChallengeArena = ChallengeArena;
  LLV.PresentationMode = PresentationMode;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ComplexityDashboard, LearningHub, ChallengeArena, PresentationMode, PRESENTATION_SLIDES };
  }
})(typeof window !== 'undefined' ? window : globalThis);
