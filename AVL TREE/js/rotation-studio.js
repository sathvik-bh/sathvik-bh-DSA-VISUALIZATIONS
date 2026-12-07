/**
 * Dedicated Interactive Rotation Studio (LL, RR, LR, RL + Nonempty Subtree T2 Demos)
 * ---------------------------------------------------------------------------------
 * Namespace: window.AVLApp.RotationStudio
 */
(function (global) {
  'use strict';

  var AVLApp = global.AVLApp = global.AVLApp || {};

  var CASES = {
    LL: {
      id: 'LL',
      name: 'LL Case — Single Right Rotation',
      sequence: '30, 20, 10',
      reason: 'Insertion into the Left subtree of the Left child causes Balance Factor +2 at ancestor 30 while left child 20 has BF +1.',
      unbalancedVal: 30,
      pivotVal: 20,
      affectedSubtrees: 'Left subtree of 20 (10), Right subtree T2 of 20 (NULL here), Right subtree T3 of 30 (NULL here)',
      pointerChanges: [
        'T2 = pivot->right  (20->right = NULL)',
        'pivot->right = unbalanced  (20->right = 30)',
        'unbalanced->left = T2  (30->left = NULL)'
      ],
      heightChanges: 'h(30): 2 → 0 (BF: +2 → 0) | h(20): 1 → 1 (BF: +1 → 0) | h(10): 0 (BF: 0)',
      cFn: 'rightRotate',
      cLines: [1, 2, 3, 4, 5, 6, 7, 8],
      initial: [30, 20],
      insertVal: 10,
      advanced: {
        name: 'LL Case with Nonempty Subtrees (T1, T2, T3)',
        initial: [50, 30, 70, 20, 40],
        insertVal: 10,
        note: 'Watch T2 (node 40, right child of pivot 30) smoothly transfer from 30->right to 50->left while preserving BST ordering (30 < 40 < 50)!'
      }
    },
    RR: {
      id: 'RR',
      name: 'RR Case — Single Left Rotation',
      sequence: '10, 20, 30',
      reason: 'Insertion into the Right subtree of the Right child causes Balance Factor -2 at ancestor 10 while right child 20 has BF -1.',
      unbalancedVal: 10,
      pivotVal: 20,
      affectedSubtrees: 'Left subtree T1 of 10 (NULL), Left subtree T2 of 20 (NULL), Right subtree of 20 (30)',
      pointerChanges: [
        'T2 = pivot->left  (20->left = NULL)',
        'pivot->left = unbalanced  (20->left = 10)',
        'unbalanced->right = T2  (10->right = NULL)'
      ],
      heightChanges: 'h(10): 2 → 0 (BF: -2 → 0) | h(20): 1 → 1 (BF: -1 → 0) | h(30): 0 (BF: 0)',
      cFn: 'leftRotate',
      cLines: [1, 2, 3, 4, 5, 6, 7, 8],
      initial: [10, 20],
      insertVal: 30,
      advanced: {
        name: 'RR Case with Nonempty Subtrees (T1, T2, T3)',
        initial: [30, 10, 50, 40, 60],
        insertVal: 70,
        note: 'Watch T2 (node 40, left child of pivot 50) transfer from 50->left to 30->right, preserving 30 < 40 < 50!'
      }
    },
    LR: {
      id: 'LR',
      name: 'LR Case — Left-Right Double Rotation',
      sequence: '30, 10, 20',
      reason: 'Insertion into the Right subtree of the Left child (10->right = 20) creates an angled "zig-zag" imbalance (BF(30) = +2, BF(10) = -1).',
      unbalancedVal: 30,
      pivotVal: '10 (step 1), then 20 (step 2)',
      affectedSubtrees: 'Left child 10, inserted node 20 (with T2/T3 subtrees in general case), Right subtree of 30',
      pointerChanges: [
        'Step 1 (Left Rotate on 10): 20->left = 10; 10->right = T2; 30->left = 20',
        'Step 2 (Right Rotate on 30): 20->right = 30; 30->left = T3; new root = 20'
      ],
      heightChanges: 'Intermediate: 30(h=2,BF=+2) -> 20(h=1,BF=+1) -> 10(h=0) | Final: 20(h=1,BF=0), 10(h=0,BF=0), 30(h=0,BF=0)',
      cFn: 'insertNode',
      cLines: [21, 22, 23, 24],
      initial: [30, 10],
      insertVal: 20,
      advanced: {
        name: 'LR Case with Nonempty Subtrees (T1, T2, T3, T4)',
        initial: [50, 20, 80, 10, 35, 70, 90, 5, 15, 25, 40],
        insertVal: 28,
        note: 'Node 35 rises to become the new root after Step 1 (Left Rotate 20) and Step 2 (Right Rotate 50), distributing T2(25,28) and T3(40) cleanly!'
      }
    },
    RL: {
      id: 'RL',
      name: 'RL Case — Right-Left Double Rotation',
      sequence: '10, 30, 20',
      reason: 'Insertion into the Left subtree of the Right child (30->left = 20) creates an angled imbalance (BF(10) = -2, BF(30) = +1).',
      unbalancedVal: 10,
      pivotVal: '30 (step 1), then 20 (step 2)',
      affectedSubtrees: 'Left subtree of 10, Right child 30, inserted node 20 (with T2/T3 subtrees in general case)',
      pointerChanges: [
        'Step 1 (Right Rotate on 30): 20->right = 30; 30->left = T3; 10->right = 20',
        'Step 2 (Left Rotate on 10): 20->left = 10; 10->right = T2; new root = 20'
      ],
      heightChanges: 'Intermediate: 10(h=2,BF=-2) -> 20(h=1,BF=-1) -> 30(h=0) | Final: 20(h=1,BF=0), 10(h=0,BF=0), 30(h=0,BF=0)',
      cFn: 'insertNode',
      cLines: [25, 26, 27, 28],
      initial: [10, 30],
      insertVal: 20,
      advanced: {
        name: 'RL Case with Nonempty Subtrees (T1, T2, T3, T4)',
        initial: [50, 20, 80, 10, 30, 65, 90, 60, 70, 85, 95],
        insertVal: 62,
        note: 'Node 65 rises through two rotations while preserving intermediate subtrees T2(60,62) and T3(70) under 50 and 80!'
      }
    }
  };

  function RotationStudioController(containerEl, opts) {
    this.container = containerEl;
    this.opts = opts || {};
    this.activeCaseKey = 'LL';
    this.useAdvanced = false;
    this.canvas = null;
    this.animator = null;
    this._renderUI();
    this.loadCase('LL');
  }

  RotationStudioController.prototype._renderUI = function () {
    this.container.innerHTML = [
      '<div class="avl-studio-header">',
      '  <div class="avl-studio-tabs" role="tablist" aria-label="AVL Rotation Cases">',
      '    <button class="avl-studio-tab active" data-case="LL">LL Case (30,20,10)</button>',
      '    <button class="avl-studio-tab" data-case="RR">RR Case (10,20,30)</button>',
      '    <button class="avl-studio-tab" data-case="LR">LR Case (30,10,20)</button>',
      '    <button class="avl-studio-tab" data-case="RL">RL Case (10,30,20)</button>',
      '  </div>',
      '  <div class="avl-studio-toggles">',
      '    <label class="avl-switch-label">',
      '      <input type="checkbox" id="studio-adv-toggle"> Nonempty T1–T4 Subtree Mode',
      '    </label>',
      '    <button class="avl-btn avl-btn-primary" id="studio-replay-btn">Replay Rotation</button>',
      '    <button class="avl-btn" id="studio-prev-btn">Prev Step</button>',
      '    <button class="avl-btn" id="studio-next-btn">Next Step</button>',
      '    <button class="avl-btn" id="studio-play-btn">Play / Pause</button>',
      '  </div>',
      '</div>',
      '<div class="avl-studio-grid">',
      '  <div class="avl-studio-stage-card">',
      '    <div class="avl-stage-banner" id="studio-step-banner"></div>',
      '    <div class="avl-studio-canvas" id="studio-canvas-host"></div>',
      '    <div class="avl-studio-timeline">',
      '      <input type="range" id="studio-scrubber" min="0" max="0" value="0" aria-label="Rotation step timeline">',
      '      <span id="studio-step-counter">Step 0 / 0</span>',
      '    </div>',
      '    <div class="avl-studio-snapshots" id="studio-snapshots"></div>',
      '  </div>',
      '  <div class="avl-studio-details-card">',
      '    <h3 id="studio-case-title"></h3>',
      '    <p id="studio-case-reason" class="avl-muted"></p>',
      '    <div class="avl-meta-grid" id="studio-meta-grid"></div>',
      '    <div class="avl-pointer-box">',
      '      <h4>Pointer Reassignments</h4>',
      '      <ul id="studio-ptr-list"></ul>',
      '    </div>',
      '    <div class="avl-pointer-box">',
      '      <h4>Height &amp; Balance Factor Updates</h4>',
      '      <p id="studio-height-updates" class="avl-mono-sm"></p>',
      '    </div>',
      '    <div class="avl-studio-code-wrap">',
      '      <h4>Synchronized C Rotation Code</h4>',
      '      <div class="avl-code-box" id="studio-c-code"></div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    var self = this;
    var canvasHost = this.container.querySelector('#studio-canvas-host');
    this.canvas = new AVLApp.Renderer.TreeCanvas(canvasHost, {
      mode3D: true,
      showLabels: true,
      nodeRadius: 28,
      minXGap: 84,
      levelGap: 102
    });

    this.animator = new AVLApp.Animator.AnimationController({
      onFrame: function (frame, idx, total) {
        self._applyFrame(frame, idx, total);
      },
      onStateChange: function (st) {
        var playBtn = self.container.querySelector('#studio-play-btn');
        if (playBtn) playBtn.textContent = st.playing ? 'Pause' : 'Play';
      }
    });

    this.container.querySelectorAll('.avl-studio-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self.container.querySelectorAll('.avl-studio-tab').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        self.loadCase(btn.getAttribute('data-case'));
      });
    });

    this.container.querySelector('#studio-adv-toggle').addEventListener('change', function (e) {
      self.useAdvanced = !!e.target.checked;
      self.loadCase(self.activeCaseKey);
    });

    this.container.querySelector('#studio-replay-btn').addEventListener('click', function () {
      self.loadCase(self.activeCaseKey, true);
    });
    this.container.querySelector('#studio-prev-btn').addEventListener('click', function () {
      self.animator.prevStep();
    });
    this.container.querySelector('#studio-next-btn').addEventListener('click', function () {
      self.animator.nextStep();
    });
    this.container.querySelector('#studio-play-btn').addEventListener('click', function () {
      self.animator.togglePlay();
    });
    this.container.querySelector('#studio-scrubber').addEventListener('input', function (e) {
      self.animator.seekTo(Number(e.target.value));
    });
  };

  RotationStudioController.prototype.loadCase = function (caseKey, autoPlay) {
    this.activeCaseKey = caseKey;
    var spec = CASES[caseKey] || CASES.LL;
    var initialArr = this.useAdvanced ? spec.advanced.initial : spec.initial;
    var insertVal = this.useAdvanced ? spec.advanced.insertVal : spec.insertVal;

    var built = AVLApp.Engine.buildFromArray(initialArr);
    var trace = AVLApp.Engine.insertWithTrace(built.root, insertVal);

    // Build mini-preview stage descriptions (Original -> Intermediate -> Final)
    var imbalanceFrame = trace.frames.find(function (f) { return f.phase === 'imbalance'; });
    var intermediateFrame = trace.frames.find(function (f) { return f.phase === 'rotate_intermediate'; });
    var finalFrame = trace.frames[trace.frames.length - 1];

    this.container.querySelector('#studio-case-title').textContent = this.useAdvanced ? spec.advanced.name : spec.name;
    this.container.querySelector('#studio-case-reason').textContent = this.useAdvanced ? spec.advanced.note : spec.reason;

    var metaGrid = this.container.querySelector('#studio-meta-grid');
    metaGrid.innerHTML = [
      '<div class="avl-meta-chip"><span>Sequence</span><strong>' + (this.useAdvanced ? initialArr.join(', ') + ' + ' + insertVal : spec.sequence) + '</strong></div>',
      '<div class="avl-meta-chip"><span>Unbalanced Node</span><strong class="txt-red">' + (this.useAdvanced ? 'Auto-detected' : spec.unbalancedVal) + '</strong></div>',
      '<div class="avl-meta-chip"><span>Pivot Node</span><strong class="txt-orange">' + (this.useAdvanced ? 'Child / Grandchild' : spec.pivotVal) + '</strong></div>',
      '<div class="avl-meta-chip"><span>Affected Subtrees</span><strong>' + spec.affectedSubtrees + '</strong></div>'
    ].join('');

    this.container.querySelector('#studio-ptr-list').innerHTML = spec.pointerChanges.map(function (p) {
      return '<li><code>' + p + '</code></li>';
    }).join('');
    this.container.querySelector('#studio-height-updates').textContent = spec.heightChanges;

    // Snapshots summary cards
    var snapHost = this.container.querySelector('#studio-snapshots');
    var cards = [];
    if (imbalanceFrame) {
      cards.push({ label: '1. Original Unbalanced Tree', frameIdx: trace.frames.indexOf(imbalanceFrame), inorder: AVLApp.Engine.inorder(imbalanceFrame.tree).join(' → ') });
    }
    if (intermediateFrame) {
      cards.push({ label: '2. Intermediate Tree (After 1st Rotation)', frameIdx: trace.frames.indexOf(intermediateFrame), inorder: AVLApp.Engine.inorder(intermediateFrame.tree).join(' → ') });
    }
    if (finalFrame) {
      cards.push({ label: (intermediateFrame ? '3.' : '2.') + ' Final Balanced AVL Tree', frameIdx: trace.frames.length - 1, inorder: AVLApp.Engine.inorder(finalFrame.tree).join(' → ') });
    }
    snapHost.innerHTML = cards.map(function (c) {
      return '<button class="avl-snap-pill" data-jump="' + c.frameIdx + '">' +
        '<strong>' + c.label + '</strong>' +
        '<span>Inorder: ' + c.inorder + '</span>' +
        '</button>';
    }).join('');
    var self = this;
    snapHost.querySelectorAll('.avl-snap-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self.animator.seekTo(Number(btn.getAttribute('data-jump')));
      });
    });

    var scrubber = this.container.querySelector('#studio-scrubber');
    scrubber.max = Math.max(0, trace.frames.length - 1);
    scrubber.value = 0;

    this.animator.load(trace.frames, autoPlay !== false);
  };

  RotationStudioController.prototype._applyFrame = function (frame, idx, total) {
    this.canvas.render(frame.tree, frame.highlights, idx === 0);
    this.container.querySelector('#studio-step-banner').innerHTML =
      '<strong>' + frame.title + '</strong><span>' + frame.explanation + '</span>';
    this.container.querySelector('#studio-step-counter').textContent = 'Step ' + (idx + 1) + ' / ' + total;
    this.container.querySelector('#studio-scrubber').value = idx;
    var fn = frame.cLines ? frame.cLines.fn : 'rightRotate';
    var lines = frame.cLines ? frame.cLines.lines : [];
    this.container.querySelector('#studio-c-code').innerHTML = AVLApp.CCode.renderCodeHTML(fn, lines);
  };

  RotationStudioController.prototype.setMode3D = function (flag) {
    if (this.canvas) this.canvas.setMode3D(flag);
  };

  AVLApp.RotationStudio = {
    CASES: CASES,
    RotationStudioController: RotationStudioController
  };
})(window);
