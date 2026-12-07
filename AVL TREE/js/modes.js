/**
 * Educational & Analytical Interactive Modes
 * ------------------------------------------
 * Namespace: window.AVLApp.Modes
 * Includes:
 * - Balance Factor Laboratory & Diagnostic Validator
 * - Ordinary BST vs AVL Tree Side-by-Side Comparison
 * - Rotation Decision Simulator
 * - Complexity Analysis & Educational Fundamentals Hub
 * - Interactive Challenge Arena
 * - 17-Slide College Presentation Mode
 */
(function (global) {
  'use strict';

  var AVLApp = global.AVLApp = global.AVLApp || {};

  /* =========================================================================
   * 1. BALANCE FACTOR LABORATORY
   * ========================================================================= */
  function BalanceLabMode(container, getMainRootFn) {
    this.container = container;
    this.getMainRoot = getMainRootFn;
    this.diagMode = 'live';
    this.selectedVal = null;
    this._render();
  }

  BalanceLabMode.prototype._getDiagnosticSamples = function () {
    var E = AVLApp.Engine;
    // 1. Valid AVL
    var validAVL = E.buildFromArray([40, 20, 60, 10, 30, 50, 70]).root;

    // 2. Valid BST, NOT Height-Balanced (Right-skewed)
    var skewedBST = E.createNode(10);
    skewedBST.right = E.createNode(20);
    skewedBST.right.right = E.createNode(30);
    skewedBST.right.right.right = E.createNode(40);
    E.recomputeAllHeights(skewedBST);

    // 3. Height-Balanced Binary Tree, NOT a valid BST (55 in left subtree of 40)
    var balancedNonBST = E.createNode(40);
    balancedNonBST.left = E.createNode(20);
    balancedNonBST.right = E.createNode(60);
    balancedNonBST.left.left = E.createNode(10);
    balancedNonBST.left.right = E.createNode(55); // violates < 40!
    E.recomputeAllHeights(balancedNonBST);

    // 4. Invalid Stored Height
    var badHeight = E.buildFromArray([30, 20, 40, 10]).root;
    badHeight.height = 9; // intentionally wrong

    return {
      live: { label: 'Live Workspace Tree', root: E.cloneTree(this.getMainRoot()), note: 'Inspecting your active AVL tree. Click any node to compute BF = h(left) − h(right).' },
      valid_avl: { label: 'Valid AVL Tree', root: validAVL, note: 'Satisfies BOTH global BST ordering AND |BF| ≤ 1 at every node.' },
      valid_bst_unbalanced: { label: 'Valid BST, Unbalanced (Not AVL)', root: skewedBST, note: 'Valid BST (10 < 20 < 30 < 40), but node 10 has BF = -3 and node 20 has BF = -2.' },
      balanced_non_bst: { label: 'Balanced Shape, Invalid BST', root: balancedNonBST, note: 'Every node has BF ∈ {-1,0,+1}, yet node 55 is in the left subtree of 40 (violates BST ordering!).' },
      corrupt_height: { label: 'Corrupted Stored Height', root: badHeight, note: 'Node 30 claims height=9 instead of 2. Stored heights must equal 1 + max(hL, hR).' }
    };
  };

  BalanceLabMode.prototype._render = function () {
    this.container.innerHTML = [
      '<div class="avl-lab-toolbar">',
      '  <div class="avl-lab-pills">',
      '    <button class="avl-pill active" data-diag="live">Active Workspace Tree</button>',
      '    <button class="avl-pill" data-diag="valid_avl">Valid AVL</button>',
      '    <button class="avl-pill" data-diag="valid_bst_unbalanced">Valid BST (Unbalanced)</button>',
      '    <button class="avl-pill" data-diag="balanced_non_bst">Balanced Shape (Invalid BST)</button>',
      '    <button class="avl-pill" data-diag="corrupt_height">Corrupt Stored Height</button>',
      '  </div>',
      '</div>',
      '<div class="avl-lab-grid">',
      '  <div class="avl-lab-canvas-card">',
      '    <p id="lab-sample-note" class="avl-muted"></p>',
      '    <div class="avl-lab-canvas" id="lab-canvas-host"></div>',
      '  </div>',
      '  <div class="avl-lab-inspector">',
      '    <h3>Balance Factor Formula</h3>',
      '    <div class="avl-formula-box">BF(node) = height(left) − height(right) &nbsp;|&nbsp; Empty = −1, Leaf = 0</div>',
      '    <div id="lab-node-calc" class="avl-calc-card">Click any node in the tree to inspect its left/right subtree heights.</div>',
      '    <h4>AVL Diagnostic Checklist</h4>',
      '    <ul id="lab-checklist" class="avl-checklist"></ul>',
      '    <div class="avl-distinction-box">',
      '      <strong>Key Distinction:</strong>',
      '      <p><strong>Valid BST:</strong> Every left key &lt; node &lt; right key.<br>',
      '      <strong>Height-Balanced Tree:</strong> Every node has |BF| ≤ 1.<br>',
      '      <strong>Valid AVL Tree:</strong> Must satisfy <em>both</em> BST ordering and height balance.</p>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    var self = this;
    this.canvas = new AVLApp.Renderer.TreeCanvas(this.container.querySelector('#lab-canvas-host'), {
      mode3D: true,
      showLabels: true,
      onNodeClick: function (node) {
        self.selectedVal = node.data;
        self._inspectNode(node);
        self.refresh();
      }
    });

    this.container.querySelectorAll('[data-diag]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self.container.querySelectorAll('[data-diag]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        self.diagMode = btn.getAttribute('data-diag');
        self.selectedVal = null;
        self.refresh();
      });
    });

    this.refresh();
  };

  BalanceLabMode.prototype._inspectNode = function (node) {
    var calc = this.container.querySelector('#lab-node-calc');
    if (!node) {
      calc.innerHTML = 'Select a node on the canvas to inspect its Balance Factor breakdown.';
      return;
    }
    var bf = node.lh - node.rh;
    var bfStr = bf > 0 ? '+' + bf : String(bf);
    var status = Math.abs(bf) <= 1 ? '<span class="avl-badge-ok">AVL Balanced</span>' : '<span class="avl-badge-err">Unbalanced (|BF| &gt; 1)</span>';
    var reqRot = 'None required';
    if (bf > 1) reqRot = 'Left-heavy: LL (Right Rotate) or LR (Left-Right Rotate)';
    if (bf < -1) reqRot = 'Right-heavy: RR (Left Rotate) or RL (Right-Left Rotate)';

    var maxH = Math.max(1, node.lh + 1, node.rh + 1);
    var lPct = Math.max(8, Math.round(((node.lh + 1) / maxH) * 100));
    var rPct = Math.max(8, Math.round(((node.rh + 1) / maxH) * 100));

    calc.innerHTML = [
      '<div class="avl-calc-header"><strong>Node ' + node.data + '</strong> ' + status + '</div>',
      '<div class="avl-calc-equation">BF(' + node.data + ') = ' + node.lh + ' − ' + node.rh + ' = <strong>' + bfStr + '</strong></div>',
      '<div class="avl-height-bars">',
      '  <div class="avl-hbar-row"><span>Left Height (edges): <strong>' + node.lh + '</strong></span><div class="avl-hbar-track"><div class="avl-hbar-fill left" style="width:' + lPct + '%"></div></div></div>',
      '  <div class="avl-hbar-row"><span>Right Height (edges): <strong>' + node.rh + '</strong></span><div class="avl-hbar-track"><div class="avl-hbar-fill right" style="width:' + rPct + '%"></div></div></div>',
      '</div>',
      '<p class="avl-mono-sm">Stored Height: ' + node.height + ' | Recommended Rotation: ' + reqRot + '</p>'
    ].join('');
  };

  BalanceLabMode.prototype.refresh = function () {
    var samples = this._getDiagnosticSamples();
    var sample = samples[this.diagMode] || samples.live;
    this.container.querySelector('#lab-sample-note').textContent = sample.note;

    var validation = AVLApp.Engine.validateAVL(sample.root);
    var hl = {};
    if (validation.unbalancedIds.length > 0) hl.unbalancedId = validation.unbalancedIds[0];
    if (validation.invalidIds.length > 0) hl.deletedIds = validation.invalidIds;

    if (sample.root) {
      var target = this.selectedVal !== null
        ? AVLApp.Engine.findNodeByValue(sample.root, this.selectedVal)
        : sample.root;
      if (target) {
        hl.selectedId = target.id;
        var lh = AVLApp.Engine.getHeight(target.left);
        var rh = AVLApp.Engine.getHeight(target.right);
        this._inspectNode({ data: target.data, height: target.height, lh: lh, rh: rh });
      }
    } else {
      this._inspectNode(null);
    }

    this.canvas.render(sample.root, hl, true);

    var listEl = this.container.querySelector('#lab-checklist');
    listEl.innerHTML = validation.checklist.map(function (c) {
      return '<li class="' + (c.passed ? 'pass' : 'fail') + '">' +
        (c.passed ? '✔ ' : '✘ ') + c.label + '</li>';
    }).join('');

    if (validation.bstViolations.length > 0) {
      listEl.innerHTML += validation.bstViolations.map(function (v) {
        return '<li class="fail-detail">BST Error: ' + v.reason + '</li>';
      }).join('');
    }
    if (validation.heightViolations.length > 0) {
      listEl.innerHTML += validation.heightViolations.map(function (v) {
        return '<li class="fail-detail">Height Error at ' + v.data + ': stored=' + v.stored + ', expected=' + v.expected + '</li>';
      }).join('');
    }
  };

  /* =========================================================================
   * 2. ORDINARY BST vs AVL TREE SIDE-BY-SIDE COMPARISON
   * ========================================================================= */
  function ComparisonMode(container) {
    this.container = container;
    this.bstRoot = null;
    this.avlRoot = null;
    this.bstStats = { comparisons: 0 };
    this.avlStats = { comparisons: 0, primitiveRotations: 0 };
    this.lastSearch = null;
    this._render();
    this.runSequence([10, 20, 30, 40, 50, 60, 70]);
  }

  ComparisonMode.prototype._render = function () {
    this.container.innerHTML = [
      '<div class="avl-cmp-controls">',
      '  <div class="avl-cmp-presets">',
      '    <button class="avl-btn avl-btn-primary" data-seq="10,20,30,40,50,60,70">Default Ascending (10..70)</button>',
      '    <button class="avl-btn" data-seq="70,60,50,40,30,20,10">Descending (70..10)</button>',
      '    <button class="avl-btn" id="cmp-random-btn">Random 12 Nodes</button>',
      '  </div>',
      '  <div class="avl-cmp-inputs">',
      '    <input type="text" id="cmp-custom-seq" class="avl-input" placeholder="e.g. 10, 20, 30, 40, 50" value="10, 20, 30, 40, 50, 60, 70" aria-label="Custom sequence">',
      '    <button class="avl-btn" id="cmp-run-custom">Build Both Trees</button>',
      '    <input type="number" id="cmp-search-val" class="avl-input avl-input-sm" value="70" aria-label="Search value in both trees">',
      '    <button class="avl-btn avl-btn-accent" id="cmp-search-btn">Compare Search</button>',
      '  </div>',
      '</div>',
      '<div class="avl-cmp-note">',
      '  <strong>Balanced Perspective:</strong> AVL insertion maintains heights and performs rotations, so an unskewed single insert can do slightly more constant-factor work than a plain BST. However, for sorted or adversarial inputs, an ordinary BST degrades to <code>O(n)</code> height (linked list), while AVL guarantees <code>O(log n)</code> height and search.',
      '</div>',
      '<div class="avl-cmp-trees">',
      '  <div class="avl-cmp-pane">',
      '    <div class="avl-cmp-pane-head"><h3>Ordinary BST (No Balancing)</h3><span id="cmp-bst-badge" class="avl-badge-warn"></span></div>',
      '    <div class="avl-cmp-canvas" id="cmp-bst-canvas"></div>',
      '  </div>',
      '  <div class="avl-cmp-pane">',
      '    <div class="avl-cmp-pane-head"><h3>AVL Tree (Self-Balancing)</h3><span id="cmp-avl-badge" class="avl-badge-ok"></span></div>',
      '    <div class="avl-cmp-canvas" id="cmp-avl-canvas"></div>',
      '  </div>',
      '</div>',
      '<div class="avl-cmp-metrics-grid">',
      '  <div class="avl-cmp-table-wrap"><table class="avl-table" id="cmp-metrics-table"></table></div>',
      '  <div class="avl-cmp-chart-wrap"><h4>Measured Operation Counts (Actual Execution)</h4><div id="cmp-bar-chart"></div></div>',
      '</div>'
    ].join('');

    var self = this;
    this.bstCanvas = new AVLApp.Renderer.TreeCanvas(this.container.querySelector('#cmp-bst-canvas'), {
      mode3D: true, showLabels: true, nodeRadius: 23, minXGap: 68, levelGap: 84
    });
    this.avlCanvas = new AVLApp.Renderer.TreeCanvas(this.container.querySelector('#cmp-avl-canvas'), {
      mode3D: true, showLabels: true, nodeRadius: 23, minXGap: 68, levelGap: 84
    });

    this.container.querySelectorAll('[data-seq]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var seqStr = btn.getAttribute('data-seq');
        self.container.querySelector('#cmp-custom-seq').value = seqStr;
        self.runSequence(seqStr.split(',').map(Number));
      });
    });

    this.container.querySelector('#cmp-random-btn').addEventListener('click', function () {
      var set = new Set();
      while (set.size < 12) {
        set.add(Math.floor(Math.random() * 190) - 40);
      }
      var arr = Array.from(set);
      self.container.querySelector('#cmp-custom-seq').value = arr.join(', ');
      self.runSequence(arr);
    });

    this.container.querySelector('#cmp-run-custom').addEventListener('click', function () {
      var raw = self.container.querySelector('#cmp-custom-seq').value;
      var nums = raw.split(/[\s,]+/).filter(Boolean).map(Number).filter(function (n) { return Number.isInteger(n); });
      if (nums.length > 0) self.runSequence(nums);
    });

    this.container.querySelector('#cmp-search-btn').addEventListener('click', function () {
      var v = Number(self.container.querySelector('#cmp-search-val').value);
      if (Number.isInteger(v)) self.compareSearch(v);
    });
  };

  ComparisonMode.prototype.runSequence = function (values) {
    var E = AVLApp.Engine;
    this.bstRoot = null;
    this.avlRoot = null;
    this.bstStats = { comparisons: 0 };
    this.avlStats = { comparisons: 0, primitiveRotations: 0, llCases: 0, rrCases: 0, lrCases: 0, rlCases: 0 };
    this.lastSearch = null;

    var seen = new Set();
    var unique = [];
    for (var i = 0; i < values.length; i++) {
      if (Number.isInteger(values[i]) && !seen.has(values[i])) {
        seen.add(values[i]);
        unique.push(values[i]);
      }
    }

    for (var j = 0; j < unique.length; j++) {
      this.bstRoot = E.insertPlainBST(this.bstRoot, unique[j], this.bstStats);
      this.avlRoot = E.insertFast(this.avlRoot, unique[j], this.avlStats);
    }

    var bstVal = E.validateAVL(this.bstRoot);
    this.bstCanvas.render(this.bstRoot, { deletedIds: bstVal.unbalancedIds }, true);
    this.avlCanvas.render(this.avlRoot, {}, true);
    this._updateMetrics();
  };

  ComparisonMode.prototype.compareSearch = function (val) {
    var E = AVLApp.Engine;
    var bstRes = E.searchPlainBST(this.bstRoot, val);
    var avlTrace = E.searchWithTrace(this.avlRoot, val, 'iterative');
    var lastAvlFrame = avlTrace.frames[avlTrace.frames.length - 1];

    this.lastSearch = {
      value: val,
      bstComparisons: bstRes.comparisons,
      bstPathLen: bstRes.path.length,
      avlComparisons: avlTrace.comparisons,
      avlPathLen: lastAvlFrame && lastAvlFrame.highlights.pathIds ? lastAvlFrame.highlights.pathIds.length : 0
    };

    this.bstCanvas.render(this.bstRoot, {
      pathIds: bstRes.path,
      greenIds: bstRes.found && bstRes.node ? [bstRes.node.id] : []
    }, true);
    this.avlCanvas.render(this.avlRoot, lastAvlFrame ? lastAvlFrame.highlights : {}, true);
    this._updateMetrics();
  };

  ComparisonMode.prototype._updateMetrics = function () {
    var E = AVLApp.Engine;
    var nB = E.countNodes(this.bstRoot);
    var nA = E.countNodes(this.avlRoot);
    var hB = E.getHeight(this.bstRoot);
    var hA = E.getHeight(this.avlRoot);
    var bstBalanced = E.validateAVL(this.bstRoot).isValidAVL;

    this.container.querySelector('#cmp-bst-badge').textContent = 'Height: ' + hB + (bstBalanced ? ' (Balanced)' : ' (Skewed / Unbalanced)');
    this.container.querySelector('#cmp-avl-badge').textContent = 'Height: ' + hA + ' (AVL Validated)';

    var sB = this.lastSearch ? this.lastSearch.bstComparisons : '—';
    var sA = this.lastSearch ? this.lastSearch.avlComparisons : '—';
    var pB = this.lastSearch ? this.lastSearch.bstPathLen : '—';
    var pA = this.lastSearch ? this.lastSearch.avlPathLen : '—';

    this.container.querySelector('#cmp-metrics-table').innerHTML = [
      '<thead><tr><th>Metric</th><th>Ordinary BST</th><th>AVL Tree</th></tr></thead>',
      '<tbody>',
      '<tr><td>Total Nodes</td><td>' + nB + '</td><td>' + nA + '</td></tr>',
      '<tr><td>Tree Height / Max Depth</td><td><strong>' + hB + '</strong></td><td><strong>' + hA + '</strong> (Δ ' + (hB - hA) + ')</td></tr>',
      '<tr><td>Insertion Comparisons</td><td>' + this.bstStats.comparisons + '</td><td>' + this.avlStats.comparisons + '</td></tr>',
      '<tr><td>Rotations Performed</td><td>0</td><td>' + this.avlStats.primitiveRotations + '</td></tr>',
      '<tr><td>Search Comparisons' + (this.lastSearch ? ' (' + this.lastSearch.value + ')' : '') + '</td><td>' + sB + '</td><td>' + sA + '</td></tr>',
      '<tr><td>Search Path Length</td><td>' + pB + '</td><td>' + pA + '</td></tr>',
      '<tr><td>AVL Balance Status</td><td>' + (bstBalanced ? 'Balanced' : 'Unbalanced') + '</td><td>Balanced</td></tr>',
      '<tr><td>Worst-Case Search / Insert</td><td>O(n)</td><td>O(log n)</td></tr>',
      '</tbody>'
    ].join('');

    var chartItems = [
      { label: 'Tree Height', bst: Math.max(0, hB), avl: Math.max(0, hA) },
      { label: 'Insert Comparisons', bst: this.bstStats.comparisons, avl: this.avlStats.comparisons },
      { label: 'Search Comparisons', bst: this.lastSearch ? this.lastSearch.bstComparisons : 0, avl: this.lastSearch ? this.lastSearch.avlComparisons : 0 }
    ];
    var maxVal = Math.max(1, Math.max.apply(null, chartItems.map(function (c) { return Math.max(c.bst, c.avl); })));

    this.container.querySelector('#cmp-bar-chart').innerHTML = chartItems.map(function (c) {
      var wB = Math.round((c.bst / maxVal) * 100);
      var wA = Math.round((c.avl / maxVal) * 100);
      return '<div class="avl-chart-group">' +
        '<div class="avl-chart-label">' + c.label + '</div>' +
        '<div class="avl-chart-bar-row"><span>BST</span><div class="avl-chart-track"><div class="avl-chart-bar bst" style="width:' + wB + '%"></div></div><strong>' + c.bst + '</strong></div>' +
        '<div class="avl-chart-bar-row"><span>AVL</span><div class="avl-chart-track"><div class="avl-chart-bar avl" style="width:' + wA + '%"></div></div><strong>' + c.avl + '</strong></div>' +
        '</div>';
    }).join('');
  };

  /* =========================================================================
   * 3. ROTATION DECISION SIMULATOR
   * ========================================================================= */
  function RotationSimulatorMode(container) {
    this.container = container;
    this.difficulty = 'beginner';
    this.score = 0;
    this.attempts = 0;
    this.currentScenario = null;
    this._render();
    this.nextScenario();
  }

  RotationSimulatorMode.prototype._getPool = function () {
    return {
      beginner: [
        { kind: 'insert', init: [30, 20], opVal: 10, answer: 'LL', explain: 'BF(30) = +2 and new key 10 < 20 (Left-Left) → Single Right Rotation (LL).' },
        { kind: 'insert', init: [10, 20], opVal: 30, answer: 'RR', explain: 'BF(10) = -2 and new key 30 > 20 (Right-Right) → Single Left Rotation (RR).' },
        { kind: 'insert', init: [30, 10], opVal: 20, answer: 'LR', explain: 'BF(30) = +2 and new key 20 > 10 (Left-Right) → Left Rotate(10) then Right Rotate(30).' },
        { kind: 'insert', init: [10, 30], opVal: 20, answer: 'RL', explain: 'BF(10) = -2 and new key 20 < 30 (Right-Left) → Right Rotate(30) then Left Rotate(10).' },
        { kind: 'insert', init: [40, 20, 60], opVal: 10, answer: 'NONE', explain: 'After inserting 10, BF(20)=+1 and BF(40)=+1. Every |BF| ≤ 1, so no rotation is needed!' }
      ],
      intermediate: [
        { kind: 'insert', init: [50, 30, 70, 20, 40], opVal: 10, answer: 'LL', explain: '50 becomes unbalanced (BF=+2) with left child 30 having BF=+1 (T2=40 transfers cleanly).' },
        { kind: 'insert', init: [30, 10, 50, 40, 60], opVal: 70, answer: 'RR', explain: '30 becomes unbalanced (BF=-2) with right child 50 having BF=-1 (T2=40 moves to 30->right).' },
        { kind: 'delete', init: [40, 20, 60, 10, 30], opVal: 60, answer: 'LL', explain: 'Deleting 60 gives 40 BF=+2, while left child 20 has BF=0 (≥ 0) → Deletion LL (Single Right Rotation).' },
        { kind: 'delete', init: [20, 10, 40, 30, 50], opVal: 10, answer: 'RR', explain: 'Deleting 10 gives 20 BF=-2, while right child 40 has BF=0 (≤ 0) → Deletion RR (Single Left Rotation).' }
      ],
      advanced: [
        { kind: 'insert', init: [50, 20, 80, 10, 35, 70, 90, 5, 15, 25, 40], opVal: 28, answer: 'LR', explain: 'Inserting 28 makes 50 unbalanced (BF=+2) with left child 20 having BF=-1 → LR Double Rotation.' },
        { kind: 'insert', init: [50, 20, 80, 10, 30, 65, 90, 60, 70, 85, 95], opVal: 62, answer: 'RL', explain: 'Inserting 62 makes 50 unbalanced (BF=-2) with right child 80 having BF=+1 → RL Double Rotation.' },
        { kind: 'delete', init: [50, 20, 70, 10, 30, 80, 25], opVal: 80, answer: 'LR', explain: 'Deleting 80 makes 50 unbalanced (BF=+2) and left child 20 has BF=-1 → Deletion LR Double Rotation!' },
        { kind: 'delete', init: [40, 20, 60, 10, 50, 70, 55], opVal: 10, answer: 'RL', explain: 'Deleting 10 gives 40 BF=-2 and right child 60 has BF=+1 → Deletion RL Double Rotation!' }
      ]
    };
  };

  RotationSimulatorMode.prototype._render = function () {
    this.container.innerHTML = [
      '<div class="avl-sim-top">',
      '  <div class="avl-lab-pills">',
      '    <button class="avl-pill active" data-diff="beginner">Beginner</button>',
      '    <button class="avl-pill" data-diff="intermediate">Intermediate</button>',
      '    <button class="avl-pill" data-diff="advanced">Advanced</button>',
      '  </div>',
      '  <div class="avl-score-pill">Score: <strong id="sim-score">0 / 0</strong></div>',
      '  <button class="avl-btn avl-btn-primary" id="sim-next-btn">Next Scenario →</button>',
      '</div>',
      '<div class="avl-sim-grid">',
      '  <div class="avl-sim-canvas-card">',
      '    <div class="avl-stage-banner" id="sim-prompt"></div>',
      '    <div class="avl-sim-canvas" id="sim-canvas-host"></div>',
      '  </div>',
      '  <div class="avl-sim-controls-card">',
      '    <h3>Predict the Required Rotation</h3>',
      '    <p class="avl-muted">Inspect the Balance Factors of the unbalanced node and its heavier child, then select the exact AVL decision:</p>',
      '    <div class="avl-choice-stack" id="sim-choices">',
      '      <button class="avl-choice-btn" data-ans="LL"><strong>LL</strong> — Single Right Rotation</button>',
      '      <button class="avl-choice-btn" data-ans="RR"><strong>RR</strong> — Single Left Rotation</button>',
      '      <button class="avl-choice-btn" data-ans="LR"><strong>LR</strong> — Left then Right Rotation</button>',
      '      <button class="avl-choice-btn" data-ans="RL"><strong>RL</strong> — Right then Left Rotation</button>',
      '      <button class="avl-choice-btn" data-ans="NONE"><strong>No Rotation Required</strong> — Already Balanced</button>',
      '    </div>',
      '    <div id="sim-feedback" class="avl-feedback-box" style="display:none"></div>',
      '  </div>',
      '</div>'
    ].join('');

    var self = this;
    this.canvas = new AVLApp.Renderer.TreeCanvas(this.container.querySelector('#sim-canvas-host'), {
      mode3D: true, showLabels: true
    });
    this.animator = new AVLApp.Animator.AnimationController({
      onFrame: function (frame, idx) {
        self.canvas.render(frame.tree, frame.highlights, idx === 0);
      }
    });

    this.container.querySelectorAll('[data-diff]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self.container.querySelectorAll('[data-diff]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        self.difficulty = btn.getAttribute('data-diff');
        self.nextScenario();
      });
    });

    this.container.querySelectorAll('.avl-choice-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self._submitAnswer(btn.getAttribute('data-ans'), btn);
      });
    });

    this.container.querySelector('#sim-next-btn').addEventListener('click', function () {
      self.nextScenario();
    });
  };

  RotationSimulatorMode.prototype.nextScenario = function () {
    var pool = this._getPool()[this.difficulty] || this._getPool().beginner;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    // Avoid immediate repeat if pool > 1
    if (this.currentScenario && pool.length > 1 && pick.opVal === this.currentScenario.opVal && pick.answer === this.currentScenario.answer) {
      pick = pool[(pool.indexOf(pick) + 1) % pool.length];
    }
    this.currentScenario = pick;
    this.answered = false;

    var built = AVLApp.Engine.buildFromArray(pick.init);
    var trace = pick.kind === 'insert'
      ? AVLApp.Engine.insertWithTrace(built.root, pick.opVal)
      : AVLApp.Engine.deleteWithTrace(built.root, pick.opVal, 'successor');

    var imbIdx = trace.frames.findIndex(function (f) { return f.phase === 'imbalance'; });
    var startIdx = imbIdx >= 0 ? imbIdx : trace.frames.length - 1;
    this.currentTrace = trace;
    this.imbalanceIdx = startIdx;

    var previewFrame = trace.frames[startIdx];
    this.canvas.render(previewFrame.tree, previewFrame.highlights, true);
    this.container.querySelector('#sim-prompt').innerHTML =
      '<strong>Operation: ' + (pick.kind === 'insert' ? 'Insert ' : 'Delete ') + pick.opVal + '</strong>' +
      '<span>Inspect the highlighted tree state and predict which rotation restores AVL balance.</span>';

    var fb = this.container.querySelector('#sim-feedback');
    fb.style.display = 'none';
    this.container.querySelectorAll('.avl-choice-btn').forEach(function (b) {
      b.classList.remove('correct', 'wrong');
      b.disabled = false;
    });
  };

  RotationSimulatorMode.prototype._submitAnswer = function (ans, btn) {
    if (this.answered) return;
    this.answered = true;
    this.attempts++;

    // Determine actual answer directly from trace counters as ground truth
    var c = this.currentTrace.counters;
    var actual = 'NONE';
    if (c.llCases > 0) actual = 'LL';
    else if (c.rrCases > 0) actual = 'RR';
    else if (c.lrCases > 0) actual = 'LR';
    else if (c.rlCases > 0) actual = 'RL';

    var isCorrect = ans === actual;
    if (isCorrect) this.score++;

    this.container.querySelectorAll('.avl-choice-btn').forEach(function (b) {
      b.disabled = true;
      if (b.getAttribute('data-ans') === actual) b.classList.add('correct');
    });
    if (!isCorrect) btn.classList.add('wrong');

    this.container.querySelector('#sim-score').textContent = this.score + ' / ' + this.attempts;
    var fb = this.container.querySelector('#sim-feedback');
    fb.style.display = 'block';
    fb.className = 'avl-feedback-box ' + (isCorrect ? 'ok' : 'err');
    fb.innerHTML = '<strong>' + (isCorrect ? 'Correct!' : 'Not quite — Correct Answer: ' + actual) + '</strong>' +
      '<p>' + this.currentScenario.explain + '</p>';

    // Animate from imbalance frame through final balanced frame
    var animFrames = this.currentTrace.frames.slice(this.imbalanceIdx);
    if (animFrames.length > 1) {
      this.animator.load(animFrames, true);
    }
  };

  /* =========================================================================
   * 4. COMPLEXITY ANALYSIS & FUNDAMENTALS LEARNING HUB
   * ========================================================================= */
  function renderLearningAndComplexity(learnEl, complexityEl) {
    if (learnEl) {
      learnEl.innerHTML = [
        '<div class="avl-learn-hero">',
        '  <h2>AVL Tree Fundamentals &amp; Theory</h2>',
        '  <p>Named after Soviet computer scientists <strong>Georgy Adelson-Velsky</strong> and <strong>Evgenii Landis</strong> (1962), the AVL Tree was the first self-balancing binary search tree ever invented.</p>',
        '</div>',
        '<div class="avl-learn-grid">',
        '  <article class="avl-learn-card">',
        '    <h3>1. Why Self-Balancing Matters</h3>',
        '    <p>An ordinary BST degrades to a skewed linked list of height <code>n − 1</code> when sorted keys like <code>10, 20, 30, 40</code> are inserted, turning search into <code>O(n)</code>. An AVL tree enforces height balance so height stays bounded by <code>~1.44 log₂(n)</code>, guaranteeing <code>O(log n)</code> lookup.</p>',
        '  </article>',
        '  <article class="avl-learn-card">',
        '    <h3>2. Height &amp; Balance Factor Convention</h3>',
        '    <p>Height is measured in <strong>edges</strong>: empty subtree <code>NULL = −1</code>, leaf node <code>= 0</code>, internal node <code>= 1 + max(hL, hR)</code>.</p>',
        '    <div class="avl-formula-box">BF(node) = height(left) − height(right)</div>',
        '    <p>A node is AVL-balanced iff <code>BF ∈ {−1, 0, +1}</code>. Every node must satisfy this invariant after every completed insertion or deletion.</p>',
        '  </article>',
        '  <article class="avl-learn-card">',
        '    <h3>3. BST vs. AVL Tree</h3>',
        '    <p><strong>Ordinary BST:</strong> Preserves ordering (<code>left &lt; root &lt; right</code>), no height constraint.<br><strong>AVL Tree:</strong> Preserves BST ordering <em>plus</em> strict height balance via automatic rotations during insertion and deletion unwinding.</p>',
        '  </article>',
        '  <article class="avl-learn-card">',
        '    <h3>4. The Four Rotations</h3>',
        '    <ul>',
        '      <li><strong>LL (BF &gt; +1, left child BF ≥ 0):</strong> Single Right Rotation.</li>',
        '      <li><strong>RR (BF &lt; −1, right child BF ≤ 0):</strong> Single Left Rotation.</li>',
        '      <li><strong>LR (BF &gt; +1, left child BF &lt; 0):</strong> Left Rotation on left child, then Right Rotation on ancestor.</li>',
        '      <li><strong>RL (BF &lt; −1, right child BF &gt; 0):</strong> Right Rotation on right child, then Left Rotation on ancestor.</li>',
        '    </ul>',
        '  </article>',
        '  <article class="avl-learn-card">',
        '    <h3>5. Insertion vs. Deletion Rebalancing</h3>',
        '    <p><strong>Insertion:</strong> Fixes the first unbalanced ancestor with at most <strong>one</strong> single or double rotation, which restores the subtree’s original height.<br><strong>Deletion:</strong> Removing a node can shrink a subtree’s height and propagate upward, potentially triggering <code>O(log n)</code> rotations all the way up to the root.</p>',
        '  </article>',
        '  <article class="avl-learn-card">',
        '    <h3>6. Real-World Applications &amp; Trade-offs</h3>',
        '    <p><strong>Best for:</strong> Lookup-intensive workloads, ordered in-memory dictionaries/maps, dynamic sorted ranges, database indices where reads far outnumber writes.<br><strong>Trade-offs:</strong> Extra 4-byte <code>height</code> field per node and slightly higher rotation frequency on updates compared to Red-Black Trees.</p>',
        '  </article>',
        '</div>'
      ].join('');
    }

    if (complexityEl) {
      complexityEl.innerHTML = [
        '<div class="avl-learn-hero">',
        '  <h2>Time &amp; Space Complexity Dashboard</h2>',
        '  <p>Theoretical asymptotic bounds vs. practical implementation characteristics. Note that AVL trees enforce stricter balance than Red-Black trees, trading slightly more rotations during updates for shallower lookup paths.</p>',
        '</div>',
        '<div class="avl-complexity-cards">',
        '  <div class="avl-cx-card"><span>Search (Worst / Avg)</span><strong>O(log n)</strong><small>Max height ≤ 1.44 log₂(n + 2)</small></div>',
        '  <div class="avl-cx-card"><span>Insertion (Worst Case)</span><strong>O(log n)</strong><small>At most 1 single or double rotation</small></div>',
        '  <div class="avl-cx-card"><span>Deletion (Worst Case)</span><strong>O(log n)</strong><small>Up to O(log n) ancestor rotations</small></div>',
        '  <div class="avl-cx-card"><span>Single / Double Rotation</span><strong>O(1)</strong><small>Constant pointer reassignments</small></div>',
        '  <div class="avl-cx-card"><span>Stored Height / BF Lookup</span><strong>O(1)</strong><small>Direct field read at node</small></div>',
        '  <div class="avl-cx-card"><span>Full Recomputation / Validation / Traversal</span><strong>O(n)</strong><small>Visits every node once</small></div>',
        '</div>',
        '<div class="avl-table-card">',
        '  <h3>Data Structure Comparison: Ordinary BST vs. AVL Tree vs. Red-Black Tree</h3>',
        '  <table class="avl-table">',
        '    <thead><tr><th>Property</th><th>Ordinary BST</th><th>AVL Tree</th><th>Red-Black Tree</th></tr></thead>',
        '    <tbody>',
        '      <tr><td>Max Height (n nodes)</td><td>O(n) worst case</td><td>~1.44 log₂(n) (Strict)</td><td>≤ 2 log₂(n + 1) (Relaxed)</td></tr>',
        '      <tr><td>Search (Worst Case)</td><td>O(n)</td><td>O(log n) — fastest lookups</td><td>O(log n)</td></tr>',
        '      <tr><td>Insert (Worst Case)</td><td>O(n)</td><td>O(log n), ≤ 2 primitive rotations</td><td>O(log n), ≤ 2 rotations</td></tr>',
        '      <tr><td>Delete (Worst Case)</td><td>O(n)</td><td>O(log n), up to O(log n) rotations</td><td>O(log n), ≤ 3 rotations</td></tr>',
        '      <tr><td>Balancing Strictness</td><td>None</td><td>|h(L) − h(R)| ≤ 1</td><td>Longest path ≤ 2× shortest</td></tr>',
        '      <tr><td>Metadata Overhead</td><td>0 extra fields</td><td>int height (typically 4 bytes)</td><td>1 color bit (red/black)</td></tr>',
        '      <tr><td>Best Workload</td><td>Random static inserts</td><td>Read-heavy / range queries</td><td>Write-heavy maps (C++ std::map)</td></tr>',
        '    </tbody>',
        '  </table>',
        '</div>'
      ].join('');
    }
  }

  /* =========================================================================
   * 5. INTERACTIVE CHALLENGE ARENA
   * ========================================================================= */
  function ChallengeArenaMode(container) {
    this.container = container;
    this.difficulty = 'beginner';
    this.score = 0;
    this.total = 0;
    this.currentQ = null;
    this._render();
    this.nextQuestion();
  }

  ChallengeArenaMode.prototype._buildQuestion = function () {
    var E = AVLApp.Engine;
    var diff = this.difficulty;
    var types = [
      'calc_bf', 'unbalanced_node', 'req_rotation', 'new_root',
      'final_inorder', 'insertion_path', 'deletion_case', 'tree_height',
      'inorder_seq', 'valid_avl'
    ];
    var qType = types[Math.floor(Math.random() * types.length)];

    function randUnique(count, min, max) {
      var s = new Set();
      while (s.size < count) s.add(Math.floor(Math.random() * (max - min + 1)) + min);
      return Array.from(s);
    }

    var count = diff === 'beginner' ? 5 : (diff === 'intermediate' ? 7 : 9);
    var vals = randUnique(count, 5, 95);
    var built = E.buildFromArray(vals);
    var root = built.root;

    if (qType === 'calc_bf') {
      var nodes = E.levelorder(root);
      var pick = E.findNodeByValue(root, nodes[0]);
      var bf = E.getBalanceFactor(pick);
      var bfStr = bf > 0 ? '+' + bf : String(bf);
      var opts = Array.from(new Set([bfStr, '+2', '-2', '0', '+1', '-1'])).slice(0, 4);
      if (opts.indexOf(bfStr) === -1) opts[0] = bfStr;
      return {
        tag: 'Balance Factor',
        tree: root,
        hl: { activeId: pick.id },
        prompt: 'What is the Balance Factor of node ' + pick.data + ' (highlighted in yellow)?',
        hint: 'Use BF = height(left) − height(right), where empty subtree = −1 and leaf = 0.',
        options: opts.sort(),
        answer: bfStr,
        explain: 'h(left) = ' + E.getHeight(pick.left) + ', h(right) = ' + E.getHeight(pick.right) + ' → BF = ' + bfStr + '.'
      };
    }

    if (qType === 'tree_height') {
      var h = E.getHeight(root);
      var optsH = Array.from(new Set([String(h), String(h + 1), String(Math.max(0, h - 1)), String(h + 2)])).slice(0, 4);
      return {
        tag: 'Tree Height (Edges)',
        tree: root,
        hl: {},
        prompt: 'What is the height of this AVL Tree measured in edges (leaf = 0, NULL = −1)?',
        hint: 'Count the number of edges on the longest path from the root to any leaf.',
        options: optsH.sort(),
        answer: String(h),
        explain: 'The longest root-to-leaf path has ' + h + ' edges, so root->height = ' + h + '.'
      };
    }

    if (qType === 'inorder_seq' || qType === 'final_inorder') {
      var sorted = E.inorder(root);
      var pre = E.preorder(root);
      var post = E.postorder(root);
      var lvl = E.levelorder(root);
      var ansStr = sorted.join(', ');
      return {
        tag: 'Inorder Traversal',
        tree: root,
        hl: {},
        prompt: 'What is the Inorder traversal of this AVL tree?',
        hint: 'Inorder traversal of any valid BST/AVL tree always produces values in ascending sorted order.',
        options: [ansStr, pre.join(', '), post.join(', '), lvl.join(', ')].filter(function (v, i, a) { return a.indexOf(v) === i; }),
        answer: ansStr,
        explain: 'Inorder visits Left → Root → Right, yielding ascending order: [' + ansStr + '].'
      };
    }

    if (qType === 'valid_avl') {
      var makeInvalid = Math.random() < 0.5;
      var testTree = E.cloneTree(root);
      var reason = 'All BST ordering, stored height, and |BF| ≤ 1 checks pass.';
      if (makeInvalid) {
        var r = E.createNode(50);
        r.left = E.createNode(20);
        r.left.left = E.createNode(10);
        E.recomputeAllHeights(r);
        testTree = r;
        reason = 'Node 50 has left height 1 and right height −1, giving BF(50) = +2 (violates |BF| ≤ 1).';
      }
      return {
        tag: 'AVL Validity',
        tree: testTree,
        hl: {},
        prompt: 'Is this tree a valid AVL Tree?',
        hint: 'Check both BST ordering and |BF| ≤ 1 at every node.',
        options: ['Yes — Valid AVL Tree', 'No — Invalid AVL Tree'],
        answer: makeInvalid ? 'No — Invalid AVL Tree' : 'Yes — Valid AVL Tree',
        explain: reason
      };
    }

    if (qType === 'deletion_case') {
      var delPool = [
        { init: [40, 20, 60, 10, 30], del: 60, ans: 'Leaf deletion + LL rotation', exp: '60 is a leaf; removing it gives root 40 BF=+2 with left BF=0 → Single Right Rotation (LL).' },
        { init: [40, 20, 60, 50, 70], del: 40, ans: 'Two-child deletion (Inorder Successor 50)', exp: '40 has two children (20 and 60); replaced by inorder successor 50.' },
        { init: [40, 20, 60, 10], del: 20, ans: 'Single-child deletion (1 child: 10)', exp: '20 has only left child 10, so 10 replaces 20 directly.' }
      ];
      var dPick = delPool[Math.floor(Math.random() * delPool.length)];
      var dRoot = E.buildFromArray(dPick.init).root;
      var dNode = E.findNodeByValue(dRoot, dPick.del);
      return {
        tag: 'Deletion Case',
        tree: dRoot,
        hl: { deletedIds: dNode ? [dNode.id] : [] },
        prompt: 'If we delete node ' + dPick.del + ' (red), which deletion case occurs?',
        hint: 'Count the children of ' + dPick.del + ' and check if any ancestor becomes unbalanced.',
        options: [
          'Leaf deletion + LL rotation',
          'Two-child deletion (Inorder Successor 50)',
          'Single-child deletion (1 child: 10)',
          'No deletion possible'
        ],
        answer: dPick.ans,
        explain: dPick.exp
      };
    }

    if (qType === 'insertion_path') {
      var newVal = 100;
      while (vals.indexOf(newVal) !== -1) newVal -= 3;
      var pTrace = E.searchWithTrace(root, newVal, 'iterative');
      var lastF = pTrace.frames[pTrace.frames.length - 1];
      var pathVals = lastF.highlights.pathIds.map(function (id) { return E.findNodeById(root, id).data; });
      var correctPath = pathVals.join(' → ');
      var wrong1 = pathVals.slice().reverse().join(' → ');
      var wrong2 = E.levelorder(root).slice(0, Math.max(2, pathVals.length)).join(' → ');
      return {
        tag: 'Insertion Path',
        tree: root,
        hl: {},
        prompt: 'Which comparison path from the root will inserting ' + newVal + ' follow?',
        hint: 'At each node, go left if ' + newVal + ' < node, or right if ' + newVal + ' > node.',
        options: Array.from(new Set([correctPath, wrong1, wrong2, String(root.data)])),
        answer: correctPath,
        explain: 'Comparing ' + newVal + ' down from root ' + root.data + ' visits: ' + correctPath + '.'
      };
    }

    // Rotation-based questions (unbalanced_node, req_rotation, new_root)
    var rotCases = [
      { init: [30, 20], ins: 10, unb: 30, rot: 'LL (Single Right Rotation)', newRoot: 20 },
      { init: [10, 20], ins: 30, unb: 10, rot: 'RR (Single Left Rotation)', newRoot: 20 },
      { init: [30, 10], ins: 20, unb: 30, rot: 'LR (Left-Right Rotation)', newRoot: 20 },
      { init: [10, 30], ins: 20, unb: 10, rot: 'RL (Right-Left Rotation)', newRoot: 20 },
      { init: [50, 30, 70, 20, 40], ins: 10, unb: 50, rot: 'LL (Single Right Rotation)', newRoot: 30 }
    ];
    var rc = rotCases[Math.floor(Math.random() * rotCases.length)];
    var rTree = E.buildFromArray(rc.init).root;
    var rTrace = E.insertWithTrace(rTree, rc.ins);
    var rImb = rTrace.frames.find(function (f) { return f.phase === 'imbalance'; }) || rTrace.frames[rTrace.frames.length - 1];

    if (qType === 'unbalanced_node') {
      return {
        tag: 'Detect Unbalanced Node',
        tree: rImb.tree,
        hl: {},
        prompt: 'After inserting ' + rc.ins + ', which node is the first unbalanced ancestor (|BF| > 1)?',
        hint: 'Walk upward from the newly inserted node and check BF = h(L) − h(R).',
        options: Array.from(new Set([String(rc.unb), String(rc.ins), String(rc.newRoot), 'None'])),
        answer: String(rc.unb),
        explain: 'Node ' + rc.unb + ' violates |BF| ≤ 1 first while unwinding from ' + rc.ins + '.'
      };
    }

    if (qType === 'new_root') {
      return {
        tag: 'Predict New Subtree Root',
        tree: rImb.tree,
        hl: rImb.highlights,
        prompt: 'After resolving this imbalance via rotation, which value becomes the new root of the rotated subtree?',
        hint: 'In LL/RR the child pivot rises; in LR/RL the grandchild rises to the top.',
        options: Array.from(new Set([String(rc.newRoot), String(rc.unb), String(rc.ins), '0'])),
        answer: String(rc.newRoot),
        explain: 'Rotation promotes ' + rc.newRoot + ' to become the balanced subtree root.'
      };
    }

    return {
      tag: 'Predict Rotation',
      tree: rImb.tree,
      hl: rImb.highlights,
      prompt: 'Inserting ' + rc.ins + ' created the highlighted imbalance. Which rotation restores AVL balance?',
      hint: 'Check the sign of BF at the unbalanced node and its child.',
      options: [
        'LL (Single Right Rotation)',
        'RR (Single Left Rotation)',
        'LR (Left-Right Rotation)',
        'RL (Right-Left Rotation)'
      ],
      answer: rc.rot,
      explain: 'Unbalanced node ' + rc.unb + ' requires ' + rc.rot + '.',
      animTrace: rTrace
    };
  };

  ChallengeArenaMode.prototype._render = function () {
    this.container.innerHTML = [
      '<div class="avl-sim-top">',
      '  <div class="avl-lab-pills">',
      '    <button class="avl-pill active" data-cdiff="beginner">Beginner</button>',
      '    <button class="avl-pill" data-cdiff="intermediate">Intermediate</button>',
      '    <button class="avl-pill" data-cdiff="advanced">Advanced</button>',
      '  </div>',
      '  <div class="avl-score-pill">Challenge Score: <strong id="ch-score">0 / 0</strong></div>',
      '  <button class="avl-btn avl-btn-primary" id="ch-next-btn">New Question →</button>',
      '</div>',
      '<div class="avl-sim-grid">',
      '  <div class="avl-sim-canvas-card">',
      '    <div class="avl-stage-banner" id="ch-banner"></div>',
      '    <div class="avl-sim-canvas" id="ch-canvas-host"></div>',
      '  </div>',
      '  <div class="avl-sim-controls-card">',
      '    <div class="avl-q-tag" id="ch-tag"></div>',
      '    <h3 id="ch-prompt"></h3>',
      '    <button class="avl-btn avl-btn-sm" id="ch-hint-btn">Show Hint</button>',
      '    <p id="ch-hint-text" class="avl-hint-box" style="display:none"></p>',
      '    <div class="avl-choice-stack" id="ch-options"></div>',
      '    <div id="ch-feedback" class="avl-feedback-box" style="display:none"></div>',
      '  </div>',
      '</div>'
    ].join('');

    var self = this;
    this.canvas = new AVLApp.Renderer.TreeCanvas(this.container.querySelector('#ch-canvas-host'), {
      mode3D: true, showLabels: true
    });
    this.animator = new AVLApp.Animator.AnimationController({
      onFrame: function (f, i) { self.canvas.render(f.tree, f.highlights, i === 0); }
    });

    this.container.querySelectorAll('[data-cdiff]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self.container.querySelectorAll('[data-cdiff]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        self.difficulty = btn.getAttribute('data-cdiff');
        self.nextQuestion();
      });
    });

    this.container.querySelector('#ch-hint-btn').addEventListener('click', function () {
      self.container.querySelector('#ch-hint-text').style.display = 'block';
    });
    this.container.querySelector('#ch-next-btn').addEventListener('click', function () {
      self.nextQuestion();
    });
  };

  ChallengeArenaMode.prototype.nextQuestion = function () {
    this.animator.pause();
    this.currentQ = this._buildQuestion();
    this.answered = false;

    this.container.querySelector('#ch-tag').textContent = this.currentQ.tag + ' • ' + this.difficulty.toUpperCase();
    this.container.querySelector('#ch-prompt').textContent = this.currentQ.prompt;
    this.container.querySelector('#ch-banner').innerHTML = '<strong>Interactive Challenge Question</strong><span>Analyze the tree carefully before answering.</span>';
    this.container.querySelector('#ch-hint-text').textContent = this.currentQ.hint;
    this.container.querySelector('#ch-hint-text').style.display = 'none';
    this.container.querySelector('#ch-feedback').style.display = 'none';

    this.canvas.render(this.currentQ.tree, this.currentQ.hl, true);

    var optHost = this.container.querySelector('#ch-options');
    optHost.innerHTML = '';
    var self = this;
    this.currentQ.options.forEach(function (opt) {
      var b = document.createElement('button');
      b.className = 'avl-choice-btn';
      b.textContent = opt;
      b.addEventListener('click', function () {
        if (self.answered) return;
        self.answered = true;
        self.total++;
        var ok = opt === self.currentQ.answer;
        if (ok) self.score++;
        optHost.querySelectorAll('.avl-choice-btn').forEach(function (el) {
          el.disabled = true;
          if (el.textContent === self.currentQ.answer) el.classList.add('correct');
        });
        if (!ok) b.classList.add('wrong');
        self.container.querySelector('#ch-score').textContent = self.score + ' / ' + self.total;
        var fb = self.container.querySelector('#ch-feedback');
        fb.style.display = 'block';
        fb.className = 'avl-feedback-box ' + (ok ? 'ok' : 'err');
        fb.innerHTML = '<strong>' + (ok ? 'Correct!' : 'Incorrect — Answer: ' + self.currentQ.answer) + '</strong><p>' + self.currentQ.explain + '</p>';
        if (self.currentQ.animTrace) {
          self.animator.load(self.currentQ.animTrace.frames, true);
        }
      });
      optHost.appendChild(b);
    });
  };

  /* =========================================================================
   * 6. SPECIAL 17-SLIDE COLLEGE PRESENTATION MODE
   * ========================================================================= */
  function PresentationMode(overlayEl) {
    this.overlay = overlayEl;
    this.slideIdx = 0;
    this.autoTimer = null;
    this.autoAdvance = false;
    this.slides = this._buildSlides();
    this._renderShell();
  }

  PresentationMode.prototype._buildSlides = function () {
    return [
      { title: '1. Introduction to AVL Trees', note: 'Invented by Adelson-Velsky & Landis (1962), an AVL Tree is a self-balancing Binary Search Tree that maintains O(log n) height automatically.', demo: 'balanced', cFn: 'nodeStruct', cLines: [1, 2, 3, 4, 5, 6] },
      { title: '2. Limitations of Ordinary BSTs', note: 'Inserting sorted values [10, 20, 30, 40, 50] into an ordinary BST creates a skewed O(n) chain. AVL rotations prevent this degradation.', demo: 'skewed_bst', cFn: 'nodeStruct', cLines: [8, 9] },
      { title: '3. Explanation of Balance Factor', note: 'Height is measured in edges (NULL = -1, Leaf = 0). Balance Factor = h(Left) - h(Right). Every AVL node must stay within {-1, 0, +1}.', demo: 'balanced', cFn: 'nodeStruct', cLines: [9, 10] },
      { title: '4. AVL Tree Insertion', note: 'Insert like a normal BST, then unwind the recursion stack upward: update heights, recalculate BF, and fix the first unbalanced ancestor.', demo: 'trace_insert', init: [40, 20, 60, 10, 30], val: 25, cFn: 'insertNode', cLines: [12, 13] },
      { title: '5. LL Rotation Demonstration (30, 20, 10)', note: 'Left-Left imbalance (BF = +2, Left Child BF = +1) is resolved in O(1) time by a Single Right Rotation.', demo: 'trace_insert', init: [30, 20], val: 10, cFn: 'rightRotate', cLines: [1, 2, 3, 4, 5, 6, 7] },
      { title: '6. RR Rotation Demonstration (10, 20, 30)', note: 'Right-Right imbalance (BF = -2, Right Child BF = -1) is resolved in O(1) time by a Single Left Rotation.', demo: 'trace_insert', init: [10, 20], val: 30, cFn: 'leftRotate', cLines: [1, 2, 3, 4, 5, 6, 7] },
      { title: '7. LR Rotation Demonstration (30, 10, 20)', note: 'Left-Right zig-zag imbalance requires two steps: (1) Left Rotation on left child 10, then (2) Right Rotation on ancestor 30.', demo: 'trace_insert', init: [30, 10], val: 20, cFn: 'insertNode', cLines: [21, 22, 23] },
      { title: '8. RL Rotation Demonstration (10, 30, 20)', note: 'Right-Left zig-zag imbalance requires two steps: (1) Right Rotation on right child 30, then (2) Left Rotation on ancestor 10.', demo: 'trace_insert', init: [10, 30], val: 20, cFn: 'insertNode', cLines: [25, 26, 27] },
      { title: '9. Rotation Pointer Visualization (T2 Subtree)', note: 'In a non-trivial rotation, intermediate subtree T2 (40) smoothly moves from pivot->right (30) to unbalanced->left (50) with zero node allocations.', demo: 'trace_insert', init: [50, 30, 70, 20, 40], val: 10, cFn: 'rightRotate', cLines: [3, 4, 5] },
      { title: '10. AVL Tree Searching', note: 'Because AVL height is strictly bounded by ~1.44 log2(n), binary search eliminates half the tree per step in O(log n) worst-case time.', demo: 'trace_search', init: [40, 20, 60, 10, 30, 50, 70], val: 50, cFn: 'searchIterative', cLines: [1, 2, 3, 4, 5, 6, 7] },
      { title: '11. AVL Tree Traversals', note: 'Inorder (Left-Root-Right) always produces sorted keys in O(n). Preorder, Postorder, and Level-order support serialization and cloning.', demo: 'trace_inorder', init: [40, 20, 60, 10, 30, 50, 70], cFn: 'inorder', cLines: [1, 2, 3, 4, 5] },
      { title: '12. AVL Tree Deletion', note: 'Supports 0-child (leaf), 1-child, and 2-child (inorder successor/predecessor) removal, freeing the removed node in memory.', demo: 'trace_delete', init: [40, 20, 60, 10, 30, 50, 70], val: 40, cFn: 'deleteNode', cLines: [19, 20, 21, 22] },
      { title: '13. Deletion-Triggered Rebalancing', note: 'Unlike insertion, deletion checks child balance factors (including BF == 0) and can trigger multiple rotations up to the root.', demo: 'trace_delete', init: [50, 25, 75, 15, 35, 60, 85, 5, 20, 30, 40, 55, 1, 10], val: 85, cFn: 'deleteNode', cLines: [27, 28, 33, 34] },
      { title: '14. Ordinary BST vs. AVL Tree Comparison', note: 'For [10,20,30,40,50,60,70], BST height reaches 6 while AVL keeps height at 2 through automatic rotations.', demo: 'balanced', cFn: 'insertNode', cLines: [15, 18] },
      { title: '15. Complexity Analysis', note: 'Search, Insert, Delete: O(log n) worst case. Rotations & height lookups: O(1). Traversals & full validation: O(n).', demo: 'balanced', cFn: 'nodeStruct', cLines: [8, 9, 10] },
      { title: '16. Advantages, Disadvantages & Applications', note: 'Ideal for lookup-heavy ordered collections, database/in-memory indices, and range queries. Trade-off: stricter balancing than Red-Black trees.', demo: 'balanced', cFn: 'nodeStruct', cLines: [1, 2, 3] },
      { title: '17. Conclusion & Q&A', note: 'AVL Trees mathematically guarantee logarithmic worst-case performance by keeping |BF| ≤ 1 via O(1) rotations. Thank you!', demo: 'balanced', cFn: 'insertNode', cLines: [29] }
    ];
  };

  PresentationMode.prototype._renderShell = function () {
    this.overlay.innerHTML = [
      '<div class="avl-pres-shell">',
      '  <header class="avl-pres-header">',
      '    <div class="avl-pres-brand">AVL Tree Visualizer — College Presentation Mode</div>',
      '    <div class="avl-pres-progress" id="pres-progress">Slide 1 / 17</div>',
      '    <div class="avl-pres-actions">',
      '      <label class="avl-switch-label"><input type="checkbox" id="pres-auto-chk"> Auto-Advance (8s)</label>',
      '      <button class="avl-btn" id="pres-prev-btn">← Prev Slide</button>',
      '      <button class="avl-btn avl-btn-primary" id="pres-next-btn">Next Slide →</button>',
      '      <button class="avl-btn avl-btn-danger" id="pres-exit-btn">Exit Presentation (Esc)</button>',
      '    </div>',
      '  </header>',
      '  <div class="avl-pres-body">',
      '    <div class="avl-pres-stage">',
      '      <h2 id="pres-slide-title"></h2>',
      '      <p id="pres-slide-note" class="avl-pres-note"></p>',
      '      <div class="avl-pres-canvas" id="pres-canvas-host"></div>',
      '      <div class="avl-pres-step-bar">',
      '        <button class="avl-btn avl-btn-sm" id="pres-replay-btn">Replay Animation</button>',
      '        <span id="pres-step-caption" class="avl-mono-sm"></span>',
      '      </div>',
      '    </div>',
      '    <aside class="avl-pres-code-pane">',
      '      <h4>Synchronized C Implementation</h4>',
      '      <div class="avl-code-box" id="pres-c-code"></div>',
      '    </aside>',
      '  </div>',
      '</div>'
    ].join('');

    var self = this;
    this.canvas = new AVLApp.Renderer.TreeCanvas(this.overlay.querySelector('#pres-canvas-host'), {
      mode3D: true, showLabels: true, nodeRadius: 32, minXGap: 92, levelGap: 112
    });
    this.animator = new AVLApp.Animator.AnimationController({
      onFrame: function (frame, idx, total) {
        self.canvas.render(frame.tree, frame.highlights, idx === 0);
        self.overlay.querySelector('#pres-step-caption').textContent = frame.title + ' (' + (idx + 1) + '/' + total + ')';
        if (frame.cLines) {
          self.overlay.querySelector('#pres-c-code').innerHTML = AVLApp.CCode.renderCodeHTML(frame.cLines.fn, frame.cLines.lines);
        }
      }
    });

    this.overlay.querySelector('#pres-prev-btn').addEventListener('click', function () { self.go(self.slideIdx - 1); });
    this.overlay.querySelector('#pres-next-btn').addEventListener('click', function () { self.go(self.slideIdx + 1); });
    this.overlay.querySelector('#pres-replay-btn').addEventListener('click', function () { self.go(self.slideIdx); });
    this.overlay.querySelector('#pres-exit-btn').addEventListener('click', function () { self.close(); });
    this.overlay.querySelector('#pres-auto-chk').addEventListener('change', function (e) {
      self.autoAdvance = !!e.target.checked;
      self._resetAutoTimer();
    });
  };

  PresentationMode.prototype.open = function () {
    this.overlay.classList.add('open');
    this.go(0);
    if (this.overlay.requestFullscreen) {
      this.overlay.requestFullscreen().catch(function () {});
    }
  };

  PresentationMode.prototype.close = function () {
    this.animator.pause();
    clearInterval(this.autoTimer);
    this.overlay.classList.remove('open');
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
  };

  PresentationMode.prototype._resetAutoTimer = function () {
    clearInterval(this.autoTimer);
    if (!this.autoAdvance) return;
    var self = this;
    this.autoTimer = setInterval(function () {
      if (self.slideIdx < self.slides.length - 1) self.go(self.slideIdx + 1);
      else clearInterval(self.autoTimer);
    }, 8000);
  };

  PresentationMode.prototype.go = function (idx) {
    this.slideIdx = Math.max(0, Math.min(this.slides.length - 1, idx));
    var s = this.slides[this.slideIdx];
    this.overlay.querySelector('#pres-progress').textContent = 'Slide ' + (this.slideIdx + 1) + ' / ' + this.slides.length;
    this.overlay.querySelector('#pres-slide-title').textContent = s.title;
    this.overlay.querySelector('#pres-slide-note').textContent = s.note;
    this.overlay.querySelector('#pres-c-code').innerHTML = AVLApp.CCode.renderCodeHTML(s.cFn, s.cLines);
    this.overlay.querySelector('#pres-step-caption').textContent = '';

    var E = AVLApp.Engine;
    this.animator.pause();

    if (s.demo === 'balanced') {
      var r = E.buildFromArray([40, 20, 60, 10, 30, 50, 70]).root;
      this.canvas.render(r, {}, true);
    } else if (s.demo === 'skewed_bst') {
      var bst = null;
      [10, 20, 30, 40, 50].forEach(function (v) { bst = E.insertPlainBST(bst, v); });
      var valRes = E.validateAVL(bst);
      this.canvas.render(bst, { deletedIds: valRes.unbalancedIds }, true);
    } else if (s.demo === 'trace_insert') {
      var builtI = E.buildFromArray(s.init);
      var trI = E.insertWithTrace(builtI.root, s.val);
      this.animator.load(trI.frames, true);
    } else if (s.demo === 'trace_delete') {
      var builtD = E.buildFromArray(s.init);
      var trD = E.deleteWithTrace(builtD.root, s.val, 'successor');
      this.animator.load(trD.frames, true);
    } else if (s.demo === 'trace_search') {
      var builtS = E.buildFromArray(s.init);
      var trS = E.searchWithTrace(builtS.root, s.val, 'iterative');
      this.animator.load(trS.frames, true);
    } else if (s.demo === 'trace_inorder') {
      var builtT = E.buildFromArray(s.init);
      var trT = E.traverseWithTrace(builtT.root, 'inorder');
      this.animator.load(trT.frames, true);
    }
    this._resetAutoTimer();
  };

  AVLApp.Modes = {
    BalanceLabMode: BalanceLabMode,
    ComparisonMode: ComparisonMode,
    RotationSimulatorMode: RotationSimulatorMode,
    ChallengeArenaMode: ChallengeArenaMode,
    PresentationMode: PresentationMode,
    renderLearningAndComplexity: renderLearningAndComplexity
  };
})(window);
