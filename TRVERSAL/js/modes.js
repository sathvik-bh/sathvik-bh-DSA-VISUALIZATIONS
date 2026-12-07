/**
 * modes.js
 * 1) Educational Learning & Complexity Analysis Dashboard (with interactive shape graph)
 * 2) Interactive Traversal Challenge Arena (click-node predictions, quizzes, hints, animated solutions)
 * 3) Special 18-Slide College Presentation Mode (projector-friendly, guided, live demos & C code)
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  /* =========================================================================
   * 1. EDUCATIONAL LEARNING & COMPLEXITY DASHBOARD
   * ========================================================================= */
  var LEARN_TOPICS = [
    {
      id: 'intro', title: '1. Why Tree Traversal Matters',
      body: 'Unlike linear arrays or linked lists that have a single natural sequential order, a tree is a hierarchical non-linear structure. Tree traversal defines a systematic discipline to visit every node exactly once — powering compilers, databases, file systems, and AI search.'
    },
    {
      id: 'terminology', title: '2. Binary Tree Terminology',
      body: '<strong>Root:</strong> Topmost node (depth 0). <strong>Leaf:</strong> Node with zero children. <strong>Internal Node:</strong> Node with at least one child. <strong>Height (in edges):</strong> Empty tree = -1, Single node = 0, otherwise longest path from root to a leaf. <strong>Width:</strong> Maximum number of nodes at any single level.'
    },
    {
      id: 'dfs-bfs', title: '3. DFS vs BFS Strategies',
      body: '<strong>Depth-First Search (DFS)</strong> plunges down a branch until hitting NULL before backtracking — implemented via call stack recursion or an explicit LIFO stack (Inorder, Preorder, Postorder). <strong>Breadth-First Search (BFS)</strong> sweeps across each depth level completely using a FIFO queue (Level Order).'
    },
    {
      id: 'std-orders', title: '4. Inorder, Preorder & Postorder',
      body: '<strong>Inorder (L-Root-R):</strong> Produces sorted ascending output ONLY when the tree satisfies Binary Search Tree (BST) ordering. <strong>Preorder (Root-L-R):</strong> Visits root first; ideal for cloning, prefix expressions, and serialization. <strong>Postorder (L-R-Root):</strong> Processes children first; ideal for freeing memory, postfix expressions, and subtree aggregation.'
    },
    {
      id: 'morris', title: '5. Morris Traversal (O(1) Space)',
      body: 'Morris Traversal eliminates both the recursion call stack and explicit stacks by temporarily linking each node\'s inorder predecessor\'s <code>right</code> pointer back to the node itself. When revisited, the thread is removed so the original tree is 100% preserved.'
    },
    {
      id: 'advanced', title: '6. Specialized Traversals & Tree Views',
      body: '<strong>Boundary Traversal</strong> traces the outer perimeter anticlockwise without duplicates. <strong>Vertical Order</strong> groups by Horizontal Distance (HD). <strong>Diagonal Traversal</strong> groups along right-leaning slopes. <strong>Tree Views (Left/Right/Top/Bottom)</strong> filter nodes visible from a specific projection direction.'
    },
    {
      id: 'apps', title: '7. Real-World Applications (Binary vs General Trees/Graphs)',
      body: '<strong>Binary Trees:</strong> Expression trees & AST evaluation, BST sorted iteration, Huffman coding, heap/tournament trees. <strong>General Multi-way Trees & Graphs:</strong> File-system directory walking (DOM/OS folders use N-ary trees), compiler syntax trees (N-ary ASTs), shortest-path / web-crawling BFS (general graphs with visited sets).'
    }
  ];

  var COMPLEXITY_ROWS = [
    ['Recursive Inorder', 'O(n)', 'O(h)', 'Call stack depth h; base case uses O(1)'],
    ['Recursive Preorder', 'O(n)', 'O(h)', 'Call stack depth h'],
    ['Recursive Postorder', 'O(n)', 'O(h)', 'Call stack depth h'],
    ['Iterative Inorder', 'O(n)', 'O(h)', 'Explicit stack stores current left-spine'],
    ['Iterative Preorder', 'O(n)', 'O(h)', 'Push right then left (or O(h) right-spine variant)'],
    ['Single-Stack Postorder', 'O(n)', 'O(h)', 'Tracks lastVisited pointer'],
    ['Two-Stack Postorder', 'O(n)', 'O(n)', 'Second stack holds all n nodes'],
    ['Level Order (BFS)', 'O(n)', 'O(w)', 'Queue peaks at maximum level width w'],
    ['Reverse Level Order', 'O(n)', 'O(n)', 'Queue + reversal stack hold up to n nodes'],
    ['Zigzag Level Order', 'O(n)', 'O(w)', 'BFS queue + level buffer'],
    ['Morris Inorder', 'O(n)', 'O(1)', 'Temporary threads only; no stack/recursion'],
    ['Morris Preorder', 'O(n)', 'O(1)', 'Temporary threads only; no stack/recursion'],
    ['Boundary Traversal', 'O(n)', 'O(h)', 'Right-boundary stack + leaf recursion'],
    ['Vertical Order', 'O(n log n)', 'O(n)', 'Column map + BFS queue (O(n) with offset array)'],
    ['Diagonal Traversal', 'O(n)', 'O(n)', 'Queue stores left-branch heads'],
    ['Left / Right View', 'O(n)', 'O(w)', 'Level-order BFS'],
    ['Top / Bottom View', 'O(n log n)', 'O(n)', 'BFS + HD map']
  ];

  function LearnComplexityMode(container) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.activeTopic = 'intro';
    this.chartNodes = 15;
    this._mount();
  }

  LearnComplexityMode.prototype._mount = function () {
    if (!this.container) return;
    var self = this;

    var topicsNav = LEARN_TOPICS.map(function (t) {
      return '<button class="ttv-topic-btn' + (t.id === self.activeTopic ? ' is-active' : '') + '" data-topic="' + t.id + '">' + t.title + '</button>';
    }).join('');

    var rowsHtml = COMPLEXITY_ROWS.map(function (r) {
      return '<tr><td><strong>' + r[0] + '</strong></td><td><code>' + r[1] + '</code></td><td><code>' + r[2] + '</code></td><td>' + r[3] + '</td></tr>';
    }).join('');

    this.container.innerHTML = [
      '<div class="ttv-learn-grid">',
      '  <div class="ttv-card-box">',
      '    <h3>Interactive Learning Guide</h3>',
      '    <div class="ttv-topic-layout">',
      '      <div class="ttv-topic-nav">' + topicsNav + '</div>',
      '      <div class="ttv-topic-content" id="ttv-learn-body"></div>',
      '    </div>',
      '  </div>',
      '  <div class="ttv-card-box">',
      '    <h3>Tree Shape vs Auxiliary Space Graph</h3>',
      '    <div class="ttv-btn-group" style="margin-bottom:10px;">',
      '      <label>Tree Size (n): <strong id="ttv-chart-n-lbl">15</strong></label>',
      '      <input id="ttv-chart-n" type="range" min="3" max="63" value="15">',
      '    </div>',
      '    <div id="ttv-learn-chart"></div>',
      '    <p class="ttv-small-text"><strong>Space Convention:</strong> Auxiliary space excludes the returned output list/array. Here <code>n</code> = nodes, <code>h</code> = height (in edges, with constant base-case frame allowance), and <code>w</code> = maximum level width.</p>',
      '  </div>',
      '</div>',
      '<div class="ttv-card-box" style="margin-top:16px;">',
      '  <h3>Comprehensive Time &amp; Auxiliary Space Complexity Table</h3>',
      '  <div class="ttv-table-wrap"><table class="ttv-data-table">',
      '    <thead><tr><th>Algorithm</th><th>Time Complexity</th><th>Auxiliary Space</th><th>Implementation Notes</th></tr></thead>',
      '    <tbody>' + rowsHtml + '</tbody>',
      '  </table></div>',
      '</div>'
    ].join('\n');

    var topicBtns = this.container.querySelectorAll('.ttv-topic-btn');
    for (var i = 0; i < topicBtns.length; i++) {
      topicBtns[i].addEventListener('click', function () {
        self.activeTopic = this.getAttribute('data-topic');
        for (var j = 0; j < topicBtns.length; j++) topicBtns[j].classList.remove('is-active');
        this.classList.add('is-active');
        self._renderTopic();
      });
    }

    this.container.querySelector('#ttv-chart-n').addEventListener('input', function () {
      self.chartNodes = parseInt(this.value, 10) || 15;
      self.container.querySelector('#ttv-chart-n-lbl').textContent = self.chartNodes;
      self._renderShapeChart();
    });

    this._renderTopic();
    this._renderShapeChart();
  };

  LearnComplexityMode.prototype._renderTopic = function () {
    var topic = LEARN_TOPICS[0];
    for (var i = 0; i < LEARN_TOPICS.length; i++) {
      if (LEARN_TOPICS[i].id === this.activeTopic) { topic = LEARN_TOPICS[i]; break; }
    }
    var el = this.container.querySelector('#ttv-learn-body');
    if (el) {
      el.innerHTML = '<h4>' + topic.title + '</h4><p>' + topic.body + '</p>';
    }
  };

  LearnComplexityMode.prototype._renderShapeChart = function () {
    var n = this.chartNodes;
    var balancedH = Math.floor(Math.log2(n)) + 1; // call stack depth
    var balancedW = Math.ceil((n + 1) / 2);
    var skewedH = n;
    var skewedW = 1;
    var morrisSpace = 1;
    var maxVal = Math.max(n, balancedW, skewedH);

    function bar(lbl, val, color) {
      var wPct = Math.max(4, Math.round((val / maxVal) * 100));
      return '<div class="ttv-bar-row"><span class="ttv-bar-lbl">' + lbl + '</span>' +
        '<div class="ttv-bar-track"><div class="ttv-bar-fill" style="width:' + wPct + '%;background:' + color + ';"></div></div>' +
        '<span class="ttv-bar-val">' + val + '</span></div>';
    }

    this.container.querySelector('#ttv-learn-chart').innerHTML =
      '<div class="ttv-chart-bars">' +
      bar('Balanced Tree: DFS Stack O(log n)', balancedH, '#9333ea') +
      bar('Balanced Tree: BFS Queue O(n/2)', balancedW, '#f97316') +
      bar('Skewed Tree: DFS Stack O(n)', skewedH, '#ef4444') +
      bar('Skewed Tree: BFS Queue O(1)', skewedW, '#06b6d4') +
      bar('Any Tree: Morris Space O(1)', morrisSpace, '#22c55e') +
      '</div>';
  };

  /* =========================================================================
   * 2. INTERACTIVE TRAVERSAL CHALLENGE ARENA
   * ========================================================================= */
  function ChallengeArena(container, getMode3DFn) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.getMode3D = getMode3DFn;
    this.difficulty = 'beginner';
    this.score = 0;
    this.attempts = 0;
    this.streak = 0;
    this.currentQ = null;
    this.clickedIds = [];
    this.renderer = null;
    this.animCtrl = null;
    this._mount();
  }

  ChallengeArena.prototype._mount = function () {
    if (!this.container) return;
    var self = this;

    this.container.innerHTML = [
      '<div class="ttv-studio-bar">',
      '  <div class="ttv-btn-group">',
      '    <label>Difficulty:</label>',
      '    <select id="ttv-ch-diff" class="ttv-select">',
      '      <option value="beginner">Beginner (Standard Traversals)</option>',
      '      <option value="intermediate">Intermediate (Stack, Queue, Depth, Views)</option>',
      '      <option value="advanced">Advanced (Morris, Expressions, Reconstruction)</option>',
      '    </select>',
      '    <button class="ttv-btn ttv-btn-primary" id="ttv-ch-new">New Challenge</button>',
      '    <button class="ttv-btn" id="ttv-ch-hint">Hint</button>',
      '    <button class="ttv-btn" id="ttv-ch-anim" style="display:none;">&#9654; Animate Solution</button>',
      '  </div>',
      '  <div class="ttv-score-pill">',
      '    Score: <strong id="ttv-ch-score">0</strong> / <span id="ttv-ch-attempts">0</span> &bull; Streak: <strong id="ttv-ch-streak">0</strong>',
      '  </div>',
      '</div>',
      '<div class="ttv-ch-grid">',
      '  <div class="ttv-ch-canvas-card">',
      '    <div id="ttv-ch-canvas" class="ttv-ch-canvas"></div>',
      '    <div id="ttv-ch-click-bar" class="ttv-ch-click-bar"></div>',
      '  </div>',
      '  <div class="ttv-ch-panel">',
      '    <div class="ttv-card-box">',
      '      <div class="ttv-ch-badge" id="ttv-ch-type">Challenge</div>',
      '      <h4 id="ttv-ch-prompt">Loading question...</h4>',
      '      <div id="ttv-ch-options" class="ttv-ch-options"></div>',
      '      <div class="ttv-btn-group" style="margin-top:12px;">',
      '        <button class="ttv-btn ttv-btn-primary" id="ttv-ch-submit">Check Answer</button>',
      '        <button class="ttv-btn" id="ttv-ch-clear">Clear Selection</button>',
      '      </div>',
      '      <div id="ttv-ch-hint-box" class="ttv-info-note" style="display:none;margin-top:10px;"></div>',
      '      <div id="ttv-ch-feedback" class="ttv-ch-feedback" style="display:none;"></div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    this.renderer = new TTV.TreeRenderer(this.container.querySelector('#ttv-ch-canvas'), {
      mode3D: this.getMode3D(), nodeRadius: 24, levelGap: 80, minXGap: 62,
      onNodeClick: function (node) { self._onNodeClick(node); }
    });

    this.animCtrl = new TTV.AnimationController({
      onStep: function (step, idx) {
        if (self.currentQ && self.currentQ.tree) {
          self.renderer.render(self.currentQ.tree, step, { preserveView: idx >= 0 });
        }
      }
    });

    this.container.querySelector('#ttv-ch-diff').addEventListener('change', function () {
      self.difficulty = this.value;
      self.nextQuestion();
    });
    this.container.querySelector('#ttv-ch-new').addEventListener('click', function () { self.nextQuestion(); });
    this.container.querySelector('#ttv-ch-hint').addEventListener('click', function () {
      var hb = self.container.querySelector('#ttv-ch-hint-box');
      if (self.currentQ && hb) {
        hb.textContent = 'Hint: ' + self.currentQ.hint;
        hb.style.display = 'block';
      }
    });
    this.container.querySelector('#ttv-ch-submit').addEventListener('click', function () { self.submitAnswer(); });
    this.container.querySelector('#ttv-ch-clear').addEventListener('click', function () {
      self.clickedIds = [];
      self._updateClickBar();
    });
    this.container.querySelector('#ttv-ch-anim').addEventListener('click', function () {
      if (self.currentQ && self.currentQ.algoId && self.currentQ.tree) {
        var steps = TTV.TraversalEngine.generateSteps(self.currentQ.tree, self.currentQ.algoId);
        self.animCtrl.loadSteps(steps, false);
        self.animCtrl.play();
      }
    });

    this.nextQuestion();
  };

  ChallengeArena.prototype._makeUniqueTree = function (count) {
    // Generate BST or random tree with strictly distinct values so answers are crystal clear
    return TTV.TreeEngine.generateBST(count || 7);
  };

  ChallengeArena.prototype.nextQuestion = function () {
    this.animCtrl.pause();
    this.clickedIds = [];
    this.selectedChoice = null;
    this.answered = false;

    var fb = this.container.querySelector('#ttv-ch-feedback');
    var hb = this.container.querySelector('#ttv-ch-hint-box');
    var animBtn = this.container.querySelector('#ttv-ch-anim');
    if (fb) fb.style.display = 'none';
    if (hb) hb.style.display = 'none';
    if (animBtn) animBtn.style.display = 'none';

    var q;
    if (this.difficulty === 'beginner') {
      q = this._genClickOrderQuestion(['inorder-rec', 'preorder-rec', 'postorder-rec', 'level-order']);
    } else if (this.difficulty === 'intermediate') {
      var pick = Math.floor(Math.random() * 4);
      if (pick === 0) q = this._genNextNodeQuestion();
      else if (pick === 1) q = this._genRecDepthQuestion();
      else if (pick === 2) q = this._genIdentifyAlgoQuestion();
      else q = this._genAuxContentQuestion();
    } else {
      var advPick = Math.floor(Math.random() * 4);
      if (advPick === 0) q = this._genMorrisThreadQuestion();
      else if (advPick === 1) q = this._genExpressionQuestion();
      else if (advPick === 2) q = this._genReconstructionQuestion();
      else q = this._genClickOrderQuestion(['boundary', 'zigzag', 'left-view', 'morris-inorder']);
    }

    this.currentQ = q;
    this.renderer.setMode3D(this.getMode3D());
    this.renderer.render(q.tree, q.initialStep || null, { preserveView: false });

    this.container.querySelector('#ttv-ch-type').textContent = q.badge;
    this.container.querySelector('#ttv-ch-prompt').textContent = q.prompt;

    var optEl = this.container.querySelector('#ttv-ch-options');
    var clearBtn = this.container.querySelector('#ttv-ch-clear');
    var self = this;

    if (q.kind === 'click-order') {
      clearBtn.style.display = '';
      optEl.innerHTML = '<div class="ttv-small-text">Click the tree nodes in order on the canvas to build your predicted sequence.</div>';
    } else {
      clearBtn.style.display = 'none';
      optEl.innerHTML = q.choices.map(function (c, i) {
        return '<button class="ttv-choice-btn" data-idx="' + i + '">' + TTV.escapeHtml(c) + '</button>';
      }).join('');
      var btns = optEl.querySelectorAll('.ttv-choice-btn');
      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function () {
          for (var j = 0; j < btns.length; j++) btns[j].classList.remove('is-selected');
          this.classList.add('is-selected');
          self.selectedChoice = parseInt(this.getAttribute('data-idx'), 10);
        });
      }
    }
    this._updateClickBar();
  };

  ChallengeArena.prototype._genClickOrderQuestion = function (algos) {
    var algoId = algos[Math.floor(Math.random() * algos.length)];
    var meta = TTV.getAlgoMeta(algoId);
    var tree = this._makeUniqueTree(7);
    var steps = TTV.TraversalEngine.generateSteps(tree, algoId);
    var last = steps[steps.length - 1];
    var expectedIds = last.output.map(function (o) { return o.id; });
    var expectedVals = last.output.map(function (o) { return o.value; });

    return {
      kind: 'click-order',
      badge: 'Interactive Node Prediction',
      tree: tree,
      algoId: algoId,
      expectedIds: expectedIds,
      expectedVals: expectedVals,
      prompt: 'Click the tree nodes in the exact visitation order of ' + meta.name + ' (' + meta.order + ').',
      hint: 'Follow ' + meta.order + '. First node to visit is ' + expectedVals[0] + '.',
      explanation: meta.name + ' visits nodes in order: ' + expectedVals.join(', ') + '.'
    };
  };

  ChallengeArena.prototype._genNextNodeQuestion = function () {
    var algos = ['inorder-rec', 'preorder-rec', 'postorder-rec', 'level-order'];
    var algoId = algos[Math.floor(Math.random() * algos.length)];
    var meta = TTV.getAlgoMeta(algoId);
    var tree = this._makeUniqueTree(7);
    var steps = TTV.TraversalEngine.generateSteps(tree, algoId);
    var visitSteps = steps.filter(function (s) { return s.phase === 'visit'; });
    var cutIdx = Math.min(visitSteps.length - 2, Math.max(1, Math.floor(visitSteps.length / 2)));
    var snap = visitSteps[cutIdx];
    var nextVal = visitSteps[cutIdx + 1].output[visitSteps[cutIdx + 1].output.length - 1].value;

    var allVals = TTV.TreeEngine.collectNodes(tree).map(function (x) { return x.node.value; });
    var choices = [String(nextVal)];
    for (var i = 0; i < allVals.length && choices.length < 4; i++) {
      if (choices.indexOf(String(allVals[i])) === -1) choices.push(String(allVals[i]));
    }
    choices.sort(function () { return Math.random() - 0.5; });

    return {
      kind: 'mcq',
      badge: 'Next Visited Node',
      tree: tree,
      algoId: algoId,
      initialStep: snap,
      choices: choices,
      correctIndex: choices.indexOf(String(nextVal)),
      prompt: 'During ' + meta.name + ', nodes [' + snap.output.map(function (o) { return o.value; }).join(', ') + '] have been visited. Which node is visited NEXT?',
      hint: 'Trace ' + meta.order + ' starting right after ' + snap.output[snap.output.length - 1].value + '.',
      explanation: 'The next node visited in ' + meta.name + ' is ' + nextVal + '.'
    };
  };

  ChallengeArena.prototype._genRecDepthQuestion = function () {
    var shape = Math.random() < 0.5 ? 'skewed' : 'bst';
    var tree = shape === 'skewed' ? TTV.TreeEngine.generateSkewedTree(5, Math.random() < 0.5 ? 'left' : 'right') : this._makeUniqueTree(7);
    var steps = TTV.TraversalEngine.generateSteps(tree, 'inorder-rec');
    var maxDepth = steps[steps.length - 1].metrics.maxRecDepth;
    var choicesSet = {};
    choicesSet[maxDepth] = true;
    var candidates = [maxDepth - 1, maxDepth + 1, maxDepth + 2, 1, 2, 3, 4, 6];
    for (var i = 0; i < candidates.length && Object.keys(choicesSet).length < 4; i++) {
      if (candidates[i] > 0) choicesSet[candidates[i]] = true;
    }
    var choices = Object.keys(choicesSet).sort(function (a, b) { return a - b; }).map(function (n) { return n + ' frames'; });
    return {
      kind: 'mcq',
      badge: 'Recursion Depth',
      tree: tree,
      algoId: 'inorder-rec',
      choices: choices,
      correctIndex: choices.indexOf(maxDepth + ' frames'),
      prompt: 'What is the maximum recursion stack depth (including the NULL base-case call) during Recursive Inorder on this tree?',
      hint: 'Max recursion depth equals (tree height + 2) because leaf calls also invoke NULL children.',
      explanation: 'Peak recursion stack depth reaches ' + maxDepth + ' frames.'
    };
  };

  ChallengeArena.prototype._genIdentifyAlgoQuestion = function () {
    var tree = this._makeUniqueTree(7);
    var candidates = ['inorder-rec', 'preorder-rec', 'postorder-rec', 'level-order'];
    var targetId = candidates[Math.floor(Math.random() * candidates.length)];
    var out = TTV.TraversalEngine.getFinalOutput(tree, targetId);
    var labels = ['Inorder Traversal', 'Preorder Traversal', 'Postorder Traversal', 'Level Order Traversal'];
    var correctIdx = candidates.indexOf(targetId);

    return {
      kind: 'mcq',
      badge: 'Identify Algorithm',
      tree: tree,
      algoId: targetId,
      choices: labels,
      correctIndex: correctIdx,
      prompt: 'Which traversal algorithm produces the output sequence: [ ' + out.join(', ') + ' ] on this tree?',
      hint: 'Check whether the root (' + tree.value + ') appears first (Preorder/Level), middle (Inorder), or last (Postorder).',
      explanation: labels[correctIdx] + ' produces [' + out.join(', ') + '].'
    };
  };

  ChallengeArena.prototype._genAuxContentQuestion = function () {
    var useQueue = Math.random() < 0.5;
    var tree = this._makeUniqueTree(7);
    var algoId = useQueue ? 'level-order' : 'inorder-iter';
    var steps = TTV.TraversalEngine.generateSteps(tree, algoId);
    var midStep = steps[Math.floor(steps.length * 0.45)];
    var arr = useQueue ? midStep.auxQueue : midStep.auxStack;
    var correctStr = arr.length ? arr.map(function (x) { return x.value; }).join(', ') : '(empty)';

    var fake1 = arr.slice().reverse().map(function (x) { return x.value; }).join(', ') || String(tree.value);
    var fake2 = String(tree.value) + (tree.right ? ', ' + tree.right.value : '');
    var fake3 = TTV.TreeEngine.collectNodes(tree).slice(0, 3).map(function (x) { return x.node.value; }).join(', ');
    var pool = [correctStr];
    [fake1, fake2, fake3, '(empty)', '1, 2'].forEach(function (f) {
      if (pool.length < 4 && pool.indexOf(f) === -1) pool.push(f);
    });
    pool.sort(function () { return Math.random() - 0.5; });

    return {
      kind: 'mcq',
      badge: useQueue ? 'Queue State' : 'Stack State',
      tree: tree,
      algoId: algoId,
      initialStep: midStep,
      choices: pool,
      correctIndex: pool.indexOf(correctStr),
      prompt: 'At this exact step (' + midStep.message + '), what are the contents of the ' + (useQueue ? 'Queue (Front -> Rear)' : 'Explicit Stack (Bottom -> Top)') + '?',
      hint: 'Look at the orange-highlighted nodes waiting in the ' + (useQueue ? 'queue' : 'stack') + '.',
      explanation: 'The ' + (useQueue ? 'queue' : 'stack') + ' currently holds: [' + correctStr + '].'
    };
  };

  ChallengeArena.prototype._genMorrisThreadQuestion = function () {
    var tree = TTV.TreeEngine.parseLevelOrderInput([1, 2, 3, 4, 5, 6, 7]).root;
    var choices = [
      'Predecessor 5->right temporarily points to 1',
      'Predecessor 4->right temporarily points to 1',
      'Root 1->right temporarily points to 5',
      'Node 2->left temporarily points to 4'
    ];
    return {
      kind: 'mcq',
      badge: 'Morris Threading',
      tree: tree,
      algoId: 'morris-inorder',
      choices: choices,
      correctIndex: 0,
      prompt: 'Before Morris Inorder descends into the left subtree of root 1, which temporary threaded pointer does it create?',
      hint: 'Find the rightmost node (inorder predecessor) in root 1\'s left subtree.',
      explanation: 'The rightmost node of 1\'s left subtree is 5, so Morris Traversal sets 5->right = 1 temporarily.'
    };
  };

  ChallengeArena.prototype._genExpressionQuestion = function () {
    var samples = [
      { expr: '(A + B) * (C - D)', ask: 'Postfix' },
      { expr: '(X + Y) * Z', ask: 'Prefix' },
      { expr: 'A * B + C * D', ask: 'Postfix' }
    ];
    var pick = samples[Math.floor(Math.random() * samples.length)];
    var parsed = TTV.ExpressionTree.parseExpressionToTree(pick.expr);
    var nots = TTV.ExpressionTree.getNotations(parsed.root);
    var correct = pick.ask === 'Prefix' ? nots.prefix : nots.postfix;
    var wrong1 = pick.ask === 'Prefix' ? nots.postfix : nots.prefix;
    var wrong2 = nots.infix;
    var wrong3 = correct.split(' ').reverse().join(' ');
    var choices = [correct, wrong1, wrong2, wrong3].filter(function (v, i, a) { return a.indexOf(v) === i; });
    while (choices.length < 4) choices.push(correct + ' +');
    choices.sort(function () { return Math.random() - 0.5; });

    return {
      kind: 'mcq',
      badge: 'Expression Notation',
      tree: parsed.root,
      algoId: pick.ask === 'Prefix' ? 'preorder-rec' : 'postorder-rec',
      choices: choices,
      correctIndex: choices.indexOf(correct),
      prompt: 'For the expression tree of "' + pick.expr + '", what is the ' + pick.ask + ' notation?',
      hint: pick.ask === 'Prefix' ? 'Prefix comes from Preorder (Root -> Left -> Right).' : 'Postfix comes from Postorder (Left -> Right -> Root).',
      explanation: pick.ask + ' notation is: ' + correct
    };
  };

  ChallengeArena.prototype._genReconstructionQuestion = function () {
    var tree = TTV.TreeEngine.parseLevelOrderInput([10, 5, 15, 2, 7]).root;
    var inOut = TTV.TraversalEngine.getFinalOutput(tree, 'inorder-rec');
    var preOut = TTV.TraversalEngine.getFinalOutput(tree, 'preorder-rec');
    var choices = [
      'Root is 10; Left Inorder = [2, 5, 7]; Right Inorder = [15]',
      'Root is 5; Left Inorder = [2]; Right Inorder = [7, 10, 15]',
      'Root is 15; Left Inorder = [2, 5, 7, 10]; Right Inorder = []',
      'Root is 2; Left Inorder = []; Right Inorder = [5, 7, 10, 15]'
    ];
    return {
      kind: 'mcq',
      badge: 'Tree Reconstruction',
      tree: tree,
      algoId: 'preorder-rec',
      choices: choices,
      correctIndex: 0,
      prompt: 'Given Inorder [' + inOut.join(', ') + '] and Preorder [' + preOut.join(', ') + '], how is the root and first split determined?',
      hint: 'The very first element of Preorder is always the root of the tree.',
      explanation: 'Preorder[0] = 10 is the root. Splitting Inorder around 10 gives Left=[2,5,7] and Right=[15].'
    };
  };

  ChallengeArena.prototype._onNodeClick = function (node) {
    if (!this.currentQ || this.currentQ.kind !== 'click-order' || this.answered) return;
    if (this.clickedIds.indexOf(node.id) !== -1) return; // already picked
    this.clickedIds.push(node.id);
    this._updateClickBar();
  };

  ChallengeArena.prototype._updateClickBar = function () {
    var bar = this.container.querySelector('#ttv-ch-click-bar');
    if (!bar || !this.currentQ) return;
    if (this.currentQ.kind !== 'click-order') {
      bar.innerHTML = '<span class="ttv-small-text">Select an option on the right and click <strong>Check Answer</strong>.</span>';
      return;
    }
    var tree = this.currentQ.tree;
    var chips = this.clickedIds.map(function (id) {
      var n = TTV.TreeEngine.findNodeById(tree, id);
      return '<span class="ttv-chip">' + (n ? n.value : '?') + '</span>';
    }).join('');
    bar.innerHTML = '<strong>Your Order (' + this.clickedIds.length + '/' + this.currentQ.expectedIds.length + '):</strong> ' +
      (chips || '<span class="ttv-muted">Click nodes on the tree...</span>');
  };

  ChallengeArena.prototype.submitAnswer = function () {
    if (!this.currentQ || this.answered) return;
    var q = this.currentQ;
    var isCorrect = false;

    if (q.kind === 'click-order') {
      if (this.clickedIds.length !== q.expectedIds.length) {
        alert('Please select all ' + q.expectedIds.length + ' nodes in your predicted order first.');
        return;
      }
      isCorrect = q.expectedIds.every(function (id, idx) { return this[idx] === id; }, this.clickedIds);
    } else {
      if (this.selectedChoice === null) {
        alert('Please select one of the answer choices.');
        return;
      }
      isCorrect = (this.selectedChoice === q.correctIndex);
    }

    this.answered = true;
    this.attempts++;
    if (isCorrect) {
      this.score++;
      this.streak++;
    } else {
      this.streak = 0;
    }

    this.container.querySelector('#ttv-ch-score').textContent = this.score;
    this.container.querySelector('#ttv-ch-attempts').textContent = this.attempts;
    this.container.querySelector('#ttv-ch-streak').textContent = this.streak;

    var fb = this.container.querySelector('#ttv-ch-feedback');
    fb.className = 'ttv-ch-feedback ' + (isCorrect ? 'is-ok' : 'is-err');
    fb.innerHTML = '<strong>' + (isCorrect ? 'Correct!' : 'Not quite.') + '</strong> ' + TTV.escapeHtml(q.explanation);
    fb.style.display = 'block';

    var animBtn = this.container.querySelector('#ttv-ch-anim');
    if (animBtn && q.algoId) animBtn.style.display = '';
  };

  /* =========================================================================
   * 3. SPECIAL 18-SLIDE COLLEGE PRESENTATION MODE
   * ========================================================================= */
  var PRESENTATION_SLIDES = [
    { title: '1. Introduction to Tree Traversal', subtitle: 'Visiting Every Node Systematically', algo: 'inorder-rec', tree: 'default', cKey: 'inorder_rec',
      notes: 'Trees are hierarchical data structures with no single linear index. Traversal defines a deterministic rule to visit every node exactly once — forming the backbone of compilers, databases, and AI.' },
    { title: '2. Binary Tree Terminology', subtitle: 'Root, Leaves, Internal Nodes, Height & Width', algo: 'level-order', tree: 'balanced', cKey: 'level_order',
      notes: 'Height is measured in edges (empty = -1, single node = 0). Leaves have no children; internal nodes have 1 or 2 children. Maximum width w governs BFS queue memory.' },
    { title: '3. Depth-First Search (DFS)', subtitle: 'Go Deep Before Backtracking', algo: 'preorder-rec', tree: 'default', cKey: 'preorder_rec',
      notes: 'DFS explores as far down a branch as possible before backtracking via recursion or an explicit stack. Auxiliary space scales with tree height O(h).' },
    { title: '4. Inorder Traversal (Left -> Root -> Right)', subtitle: 'Sorted Output on Binary Search Trees', algo: 'inorder-rec', tree: 'balanced', cKey: 'inorder_rec',
      notes: 'Entering a node does not visit it immediately! We recurse left, visit the root upon returning, then recurse right. On a BST, this always yields ascending sorted order.' },
    { title: '5. Preorder Traversal (Root -> Left -> Right)', subtitle: 'Root-First Hierarchical Capture', algo: 'preorder-rec', tree: 'default', cKey: 'preorder_rec',
      notes: 'Visits the root immediately upon entry. Essential for copying trees, serializing structure, and generating prefix mathematical notation.' },
    { title: '6. Postorder Traversal (Left -> Right -> Root)', subtitle: 'Bottom-Up Dependency Resolution', algo: 'postorder-rec', tree: 'default', cKey: 'postorder_rec',
      notes: 'Both left and right subtrees must complete before the root is visited. Crucial for safely freeing tree memory in C, directory size calculation, and postfix evaluation.' },
    { title: '7. Breadth-First Search (BFS)', subtitle: 'Layer-by-Layer Exploration', algo: 'level-order', tree: 'complete', cKey: 'level_order',
      notes: 'BFS visits all nodes at depth d before moving to depth d+1. Ideal for finding shortest unweighted paths and level-wise tree analysis.' },
    { title: '8. Level Order Traversal (FIFO Queue)', subtitle: 'Enqueue Children Left then Right', algo: 'level-order', tree: 'default', cKey: 'level_order',
      notes: 'A FIFO queue guarantees top-to-bottom, left-to-right visitation: dequeue front node, visit it, enqueue its left child, then enqueue its right child.' },
    { title: '9. Recursion Stack Visualization', subtitle: 'Activation Records & NULL Base Cases', algo: 'inorder-rec', tree: 'default', cKey: 'inorder_rec',
      notes: 'Each recursive call pushes a stack frame holding node pointers and execution stage. Notice how Inorder visits on frame return from left, whereas Preorder visits on entry.' },
    { title: '10. Stack vs Queue Mechanics', subtitle: 'LIFO Depth vs FIFO Breadth', algo: 'preorder-iter', tree: 'default', cKey: 'preorder_iter',
      notes: 'Iterative DFS uses a LIFO Stack (pushing right before left in Preorder). BFS uses a FIFO Queue. Switching the container transforms DFS into BFS!' },
    { title: '11. Four Traversals Simultaneously', subtitle: 'Signature Side-by-Side Comparison', algo: 'four-way', tree: 'default', cKey: 'inorder_rec',
      notes: 'Watch Inorder (4,2,5,1,6,3,7), Preorder (1,2,4,5,3,6,7), Postorder (4,5,2,6,7,3,1), and Level Order (1,2,3,4,5,6,7) execute simultaneously on the exact same tree!' },
    { title: '12. Recursive vs Iterative Traversal', subtitle: 'Identical Output, Explicit Control', algo: 'inorder-iter', tree: 'default', cKey: 'inorder_iter',
      notes: 'Recursive and iterative variants produce identical visitation order. Iterative traversal replaces the implicit call stack with an explicit stack to prevent stack overflow on skewed trees.' },
    { title: '13. Morris Traversal (O(1) Auxiliary Space)', subtitle: 'Threaded Binary Tree Trick', algo: 'morris-inorder', tree: 'default', cKey: 'morris_inorder',
      notes: 'Morris Traversal creates temporary dashed-purple threads from inorder predecessors back to ancestors, achieving O(1) space and restoring every pointer upon completion.' },
    { title: '14. Expression Tree Traversal', subtitle: 'Prefix, Infix & Postfix Notations', algo: 'expression', tree: 'expr', cKey: 'postorder_rec',
      notes: 'For (A + B) * (C - D): Preorder yields Prefix (* + A B - C D), Inorder yields Infix, and Postorder yields Postfix (A B + C D - *) used by stack calculators.' },
    { title: '15. Tree Reconstruction', subtitle: 'Inorder + Preorder / Postorder', algo: 'preorder-rec', tree: 'default', cKey: 'reconstruction',
      notes: 'Preorder identifies the root; Inorder partitions elements into left and right subtrees. Preorder + Postorder alone cannot uniquely determine single-child orientation.' },
    { title: '16. Time & Space Complexity Comparison', subtitle: 'O(n) Time; O(h) vs O(w) vs O(1) Space', algo: 'zigzag', tree: 'irregular', cKey: 'zigzag',
      notes: 'All standard traversals visit n nodes in O(n) time. Recursive/Iterative DFS takes O(h) space, BFS takes O(w) space, and Morris achieves O(1) auxiliary space.' },
    { title: '17. Real-World Applications', subtitle: 'Compilers, File Systems, Databases & AI', algo: 'boundary', tree: 'irregular', cKey: 'boundary',
      notes: 'Compilers traverse ASTs (N-ary trees), OS utilities walk directory hierarchies, databases scan B+ trees, and AI game engines run BFS/DFS state-space searches.' },
    { title: '18. Conclusion & Q&A', subtitle: 'Thank You — Live Interactive Demo Ready', algo: 'level-order', tree: 'perfect', cKey: 'inorder_rec',
      notes: 'Summary: Choose DFS O(h) for deep structural tasks, BFS O(w) for shortest-level tasks, and Morris O(1) when memory is tightly constrained. Questions welcome!' }
  ];

  function PresentationMode(container, getMode3DFn, onExitFn) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.getMode3D = getMode3DFn;
    this.onExit = onExitFn || function () {};
    this.slideIdx = 0;
    this.autoPlay = false;
    this._slideTimer = null;
    this.renderer = null;
    this.animCtrl = null;
    this.fourRenderers = [];
    this.fourSteps = [];
    this.fourTimer = null;
    this._mount();
  }

  PresentationMode.prototype._mount = function () {
    if (!this.container) return;
    var self = this;

    this.container.innerHTML = [
      '<div class="ttv-pres-shell">',
      '  <div class="ttv-pres-header">',
      '    <div class="ttv-pres-brand">Tree Traversal Visualizer &bull; Project Presentation</div>',
      '    <div class="ttv-pres-controls">',
      '      <span id="ttv-pres-progress" class="ttv-pres-progress">Slide 1 / 18</span>',
      '      <button class="ttv-btn" id="ttv-pres-prev">&#9664; Prev Slide</button>',
      '      <button class="ttv-btn ttv-btn-primary" id="ttv-pres-next">Next Slide &#9654;</button>',
      '      <button class="ttv-btn" id="ttv-pres-auto">Auto-Advance: Off</button>',
      '      <button class="ttv-btn" id="ttv-pres-fs">&#x26F6; Fullscreen</button>',
      '      <button class="ttv-btn ttv-btn-danger" id="ttv-pres-exit">Exit</button>',
      '    </div>',
      '  </div>',
      '  <div class="ttv-pres-progress-bar"><div id="ttv-pres-bar-fill"></div></div>',
      '  <div class="ttv-pres-stage">',
      '    <div class="ttv-pres-left">',
      '      <div class="ttv-pres-titles">',
      '        <h2 id="ttv-pres-title"></h2>',
      '        <p id="ttv-pres-sub"></p>',
      '      </div>',
      '      <div id="ttv-pres-visual" class="ttv-pres-visual"></div>',
      '      <div class="ttv-pres-anim-bar">',
      '        <button class="ttv-btn ttv-btn-primary" id="ttv-pres-anim-play">&#9654; Play Demo</button>',
      '        <button class="ttv-btn" id="ttv-pres-anim-step">Step +1</button>',
      '        <button class="ttv-btn" id="ttv-pres-anim-restart">&#8634; Restart</button>',
      '        <span id="ttv-pres-out" class="ttv-pres-out"></span>',
      '      </div>',
      '    </div>',
      '    <div class="ttv-pres-right">',
      '      <div class="ttv-card-box">',
      '        <h4>Presenter Notes</h4>',
      '        <p id="ttv-pres-notes" class="ttv-pres-notes"></p>',
      '      </div>',
      '      <div class="ttv-card-box">',
      '        <h4>Synchronized C Code</h4>',
      '        <div id="ttv-pres-code" class="ttv-code-box"></div>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    this.container.querySelector('#ttv-pres-prev').addEventListener('click', function () { self.goSlide(self.slideIdx - 1); });
    this.container.querySelector('#ttv-pres-next').addEventListener('click', function () { self.goSlide(self.slideIdx + 1); });
    this.container.querySelector('#ttv-pres-exit').addEventListener('click', function () { self.stop(); self.onExit(); });
    this.container.querySelector('#ttv-pres-fs').addEventListener('click', function () {
      var el = self.container;
      if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen();
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    });
    this.container.querySelector('#ttv-pres-auto').addEventListener('click', function () {
      self.autoPlay = !self.autoPlay;
      this.textContent = 'Auto-Advance: ' + (self.autoPlay ? 'On' : 'Off');
      self._resetAutoTimer();
    });

    this.container.querySelector('#ttv-pres-anim-play').addEventListener('click', function () {
      if (self.isFourWaySlide) {
        self._toggleFourWay();
      } else if (self.animCtrl) {
        self.animCtrl.togglePlay();
      }
    });
    this.container.querySelector('#ttv-pres-anim-step').addEventListener('click', function () {
      if (self.isFourWaySlide) self._stepFourWay();
      else if (self.animCtrl) self.animCtrl.nextStep();
    });
    this.container.querySelector('#ttv-pres-anim-restart').addEventListener('click', function () {
      if (self.isFourWaySlide) self.loadCurrentSlide();
      else if (self.animCtrl) { self.animCtrl.restart(); self.animCtrl.play(); }
    });

    this.loadCurrentSlide();
  };

  PresentationMode.prototype.stop = function () {
    if (this.animCtrl) this.animCtrl.pause();
    if (this.fourTimer) { clearInterval(this.fourTimer); this.fourTimer = null; }
    if (this._slideTimer) { clearInterval(this._slideTimer); this._slideTimer = null; }
  };

  PresentationMode.prototype._resetAutoTimer = function () {
    var self = this;
    if (this._slideTimer) { clearInterval(this._slideTimer); this._slideTimer = null; }
    if (this.autoPlay) {
      this._slideTimer = setInterval(function () {
        if (self.slideIdx < PRESENTATION_SLIDES.length - 1) self.goSlide(self.slideIdx + 1);
        else { self.autoPlay = false; self._resetAutoTimer(); }
      }, 9000);
    }
  };

  PresentationMode.prototype.goSlide = function (idx) {
    this.slideIdx = Math.max(0, Math.min(PRESENTATION_SLIDES.length - 1, idx));
    this.loadCurrentSlide();
  };

  PresentationMode.prototype.loadCurrentSlide = function () {
    this.stop();
    var slide = PRESENTATION_SLIDES[this.slideIdx];
    var self = this;

    this.container.querySelector('#ttv-pres-progress').textContent = 'Slide ' + (this.slideIdx + 1) + ' / ' + PRESENTATION_SLIDES.length;
    this.container.querySelector('#ttv-pres-bar-fill').style.width = Math.round(((this.slideIdx + 1) / PRESENTATION_SLIDES.length) * 100) + '%';
    this.container.querySelector('#ttv-pres-title').textContent = slide.title;
    this.container.querySelector('#ttv-pres-sub').textContent = slide.subtitle;
    this.container.querySelector('#ttv-pres-notes').textContent = slide.notes;

    var visualEl = this.container.querySelector('#ttv-pres-visual');
    var outEl = this.container.querySelector('#ttv-pres-out');
    var codeEl = this.container.querySelector('#ttv-pres-code');
    outEl.textContent = '';

    var sampleTree;
    if (slide.tree === 'expr') {
      sampleTree = TTV.ExpressionTree.parseExpressionToTree('(A + B) * (C - D)').root;
    } else {
      sampleTree = TTV.TreeEngine.PREDEFINED_EXAMPLES[slide.tree].build();
    }

    if (slide.algo === 'four-way') {
      this.isFourWaySlide = true;
      visualEl.innerHTML =
        '<div class="ttv-pres-four">' +
        '<div><span>Inorder</span><div id="p4-0" class="ttv-pres-mini"></div></div>' +
        '<div><span>Preorder</span><div id="p4-1" class="ttv-pres-mini"></div></div>' +
        '<div><span>Postorder</span><div id="p4-2" class="ttv-pres-mini"></div></div>' +
        '<div><span>Level Order</span><div id="p4-3" class="ttv-pres-mini"></div></div>' +
        '</div>';
      var algos = ['inorder-rec', 'preorder-rec', 'postorder-rec', 'level-order'];
      this.fourRenderers = [];
      this.fourSteps = [];
      this.fourIdx = [0, 0, 0, 0];
      for (var i = 0; i < 4; i++) {
        var r = new TTV.TreeRenderer(visualEl.querySelector('#p4-' + i), { mode3D: true, nodeRadius: 19, levelGap: 66, minXGap: 48, compact: true });
        var st = TTV.TraversalEngine.generateSteps(sampleTree, algos[i]);
        r.render(sampleTree, st[0]);
        this.fourRenderers.push(r);
        this.fourSteps.push(st);
      }
      this.fourTree = sampleTree;
      codeEl.innerHTML = TTV.CCode.renderCodeHTML(slide.cKey, null);
      this._toggleFourWay();
      return;
    }

    this.isFourWaySlide = false;
    var algoId = slide.algo === 'expression' ? 'postorder-rec' : slide.algo;
    this.renderer = new TTV.TreeRenderer(visualEl, {
      mode3D: true, nodeRadius: 29, levelGap: 92, minXGap: 76
    });
    var steps = TTV.TraversalEngine.generateSteps(sampleTree, algoId);

    this.animCtrl = new TTV.AnimationController({
      onStep: function (step, idx) {
        self.renderer.render(sampleTree, step, { preserveView: idx >= 0 });
        if (outEl) {
          outEl.textContent = step && step.output.length ? ('Output: ' + step.output.map(function (o) { return o.value; }).join(', ')) : 'Output: -';
        }
        if (codeEl) {
          codeEl.innerHTML = TTV.CCode.renderCodeHTML(slide.cKey, step ? step.cLine : null);
        }
      }
    });
    this.animCtrl.loadSteps(steps, false);
    this.animCtrl.play();
    this._resetAutoTimer();
  };

  PresentationMode.prototype._stepFourWay = function () {
    var moved = false;
    for (var i = 0; i < 4; i++) {
      if (this.fourIdx[i] < this.fourSteps[i].length - 1) {
        this.fourIdx[i]++;
        moved = true;
      }
      this.fourRenderers[i].render(this.fourTree, this.fourSteps[i][this.fourIdx[i]], { preserveView: true });
    }
    return moved;
  };

  PresentationMode.prototype._toggleFourWay = function () {
    var self = this;
    if (this.fourTimer) {
      clearInterval(this.fourTimer);
      this.fourTimer = null;
      return;
    }
    this.fourTimer = setInterval(function () {
      if (!self._stepFourWay()) {
        clearInterval(self.fourTimer);
        self.fourTimer = null;
      }
    }, 650);
  };

  TTV.Modes = {
    LEARN_TOPICS: LEARN_TOPICS,
    COMPLEXITY_ROWS: COMPLEXITY_ROWS,
    PRESENTATION_SLIDES: PRESENTATION_SLIDES,
    LearnComplexityMode: LearnComplexityMode,
    ChallengeArena: ChallengeArena,
    PresentationMode: PresentationMode
  };

})(typeof window !== 'undefined' ? window : globalThis);
