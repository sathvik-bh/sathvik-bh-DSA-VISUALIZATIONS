/**
 * comparison-studio.js
 * 1) Simultaneous 4-Panel Traversal Comparison Studio (Inorder, Preorder, Postorder, Level Order)
 * 2) Recursive vs Iterative Side-by-Side Comparison
 * 3) DFS vs BFS Laboratory with interactive SVG memory comparison charts
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  var FOUR_PANEL_DEFS = [
    { key: 'inorder', algoId: 'inorder-rec', title: 'Panel 1: Inorder Traversal', dir: 'Left -> Root -> Right', aux: 'Call Stack (O(h))' },
    { key: 'preorder', algoId: 'preorder-rec', title: 'Panel 2: Preorder Traversal', dir: 'Root -> Left -> Right', aux: 'Call Stack (O(h))' },
    { key: 'postorder', algoId: 'postorder-rec', title: 'Panel 3: Postorder Traversal', dir: 'Left -> Right -> Root', aux: 'Call Stack (O(h))' },
    { key: 'level', algoId: 'level-order', title: 'Panel 4: Level Order (BFS)', dir: 'Level by Level (L -> R)', aux: 'FIFO Queue (O(w))' }
  ];

  function ComparisonStudio(container, getTreeFn, getMode3DFn) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.getTree = getTreeFn;
    this.getMode3D = getMode3DFn;
    this.subMode = 'four-way'; // 'four-way' | 'rec-iter' | 'dfs-bfs'

    // 4-way state
    this.panels = {};
    this.playing = false;
    this.speed = 1;
    this._timer = null;

    // Rec vs Iter state
    this.recIterAlgo = 'inorder'; // 'inorder' | 'preorder' | 'postorder-1' | 'postorder-2'
    this.recIterPlaying = false;
    this._recIterTimer = null;
    this.recPanel = null;
    this.iterPanel = null;

    // DFS vs BFS state
    this.dfsBfsShape = 'current'; // 'current' | 'balanced' | 'skewed' | 'wide' | 'irregular'
    this.dfsBfsPlaying = false;
    this._dfsBfsTimer = null;
    this.dfsPanel = null;
    this.bfsPanel = null;

    this._renderShell();
  }

  ComparisonStudio.prototype._renderShell = function () {
    if (!this.container) return;
    this.container.innerHTML = [
      '<div class="ttv-studio-bar">',
      '  <div class="ttv-subtabs">',
      '    <button class="ttv-subtab is-active" data-sub="four-way">4-Way Simultaneous Comparison</button>',
      '    <button class="ttv-subtab" data-sub="rec-iter">Recursive vs Iterative</button>',
      '    <button class="ttv-subtab" data-sub="dfs-bfs">DFS vs BFS Laboratory</button>',
      '  </div>',
      '</div>',
      '<div id="ttv-comp-body" class="ttv-comp-body"></div>'
    ].join('\n');

    var self = this;
    var btns = this.container.querySelectorAll('.ttv-subtab');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        self.stopAll();
        self.subMode = this.getAttribute('data-sub');
        for (var j = 0; j < btns.length; j++) btns[j].classList.remove('is-active');
        this.classList.add('is-active');
        self.refresh();
      });
    }

    this.bodyEl = this.container.querySelector('#ttv-comp-body');
    this.refresh();
  };

  ComparisonStudio.prototype.stopAll = function () {
    this.playing = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    this.recIterPlaying = false;
    if (this._recIterTimer) { clearInterval(this._recIterTimer); this._recIterTimer = null; }
    this.dfsBfsPlaying = false;
    if (this._dfsBfsTimer) { clearInterval(this._dfsBfsTimer); this._dfsBfsTimer = null; }
  };

  ComparisonStudio.prototype.refresh = function () {
    this.stopAll();
    if (!this.bodyEl) return;
    if (this.subMode === 'four-way') this._mountFourWay();
    else if (this.subMode === 'rec-iter') this._mountRecIter();
    else this._mountDfsBfs();
  };

  /* =========================================================================
   * 1. FOUR-WAY SIMULTANEOUS TRAVERSAL COMPARISON
   * ========================================================================= */
  ComparisonStudio.prototype._mountFourWay = function () {
    var self = this;
    var root = this.getTree();
    var mode3D = this.getMode3D();

    var cardsHtml = FOUR_PANEL_DEFS.map(function (def) {
      return [
        '<div class="ttv-comp-card" id="ttv-comp-card-' + def.key + '">',
        '  <div class="ttv-comp-card-head">',
        '    <div>',
        '      <h4>' + def.title + '</h4>',
        '      <span class="ttv-comp-dir">' + def.dir + ' &bull; ' + def.aux + '</span>',
        '    </div>',
        '    <div class="ttv-comp-head-right">',
        '      <span class="ttv-status-pill" id="ttv-comp-status-' + def.key + '">Ready</span>',
        '      <button class="ttv-btn ttv-btn-xs" data-expand="' + def.key + '" title="Expand Panel">&#x26F6;</button>',
        '    </div>',
        '  </div>',
        '  <div class="ttv-comp-canvas" id="ttv-comp-canvas-' + def.key + '"></div>',
        '  <div class="ttv-comp-stats" id="ttv-comp-stats-' + def.key + '"></div>',
        '  <div class="ttv-comp-output" id="ttv-comp-out-' + def.key + '"></div>',
        '</div>'
      ].join('\n');
    }).join('\n');

    this.bodyEl.innerHTML = [
      '<div class="ttv-comp-toolbar">',
      '  <div class="ttv-btn-group">',
      '    <button class="ttv-btn ttv-btn-primary" id="ttv-4w-play">&#9654; Start All</button>',
      '    <button class="ttv-btn" id="ttv-4w-pause">&#10074;&#10074; Pause All</button>',
      '    <button class="ttv-btn" id="ttv-4w-step">Step All +1</button>',
      '    <button class="ttv-btn" id="ttv-4w-restart">&#8634; Restart All</button>',
      '    <button class="ttv-btn" id="ttv-4w-finish">&#9197; Finish All</button>',
      '  </div>',
      '  <div class="ttv-speed-group">',
      '    <label>Speed:</label>',
      '    <select id="ttv-4w-speed" class="ttv-select">',
      '      <option value="0.25">0.25x</option><option value="0.5">0.5x</option>',
      '      <option value="1" selected>1x</option><option value="1.5">1.5x</option>',
      '      <option value="2">2x</option><option value="3">3x</option>',
      '    </select>',
      '    <span class="ttv-hint-pill">Each panel follows its own real execution trace length</span>',
      '  </div>',
      '</div>',
      '<div class="ttv-four-grid">' + cardsHtml + '</div>',
      '<div class="ttv-comp-summary" id="ttv-4w-summary"></div>'
    ].join('\n');

    this.panels = {};
    for (var i = 0; i < FOUR_PANEL_DEFS.length; i++) {
      var def = FOUR_PANEL_DEFS[i];
      var canvasEl = this.bodyEl.querySelector('#ttv-comp-canvas-' + def.key);
      var renderer = new TTV.TreeRenderer(canvasEl, {
        mode3D: mode3D, nodeRadius: 21, levelGap: 72, minXGap: 54, compact: true
      });
      var steps = TTV.TraversalEngine.generateSteps(root, def.algoId);
      this.panels[def.key] = {
        def: def,
        renderer: renderer,
        steps: steps,
        idx: -1,
        root: root
      };
    }

    this._renderFourWayPanels();

    // Controls
    this.bodyEl.querySelector('#ttv-4w-play').addEventListener('click', function () { self.startFourWay(); });
    this.bodyEl.querySelector('#ttv-4w-pause').addEventListener('click', function () { self.pauseFourWay(); });
    this.bodyEl.querySelector('#ttv-4w-step').addEventListener('click', function () { self.pauseFourWay(); self.stepFourWay(); });
    this.bodyEl.querySelector('#ttv-4w-restart').addEventListener('click', function () { self.restartFourWay(); });
    this.bodyEl.querySelector('#ttv-4w-finish').addEventListener('click', function () { self.finishFourWay(); });
    this.bodyEl.querySelector('#ttv-4w-speed').addEventListener('change', function () {
      self.speed = parseFloat(this.value) || 1;
      if (self.playing) { self.pauseFourWay(); self.startFourWay(); }
    });

    var expBtns = this.bodyEl.querySelectorAll('[data-expand]');
    for (var b = 0; b < expBtns.length; b++) {
      expBtns[b].addEventListener('click', function () {
        var key = this.getAttribute('data-expand');
        var card = self.bodyEl.querySelector('#ttv-comp-card-' + key);
        if (card) {
          card.classList.toggle('is-expanded');
          setTimeout(function () { self.panels[key].renderer.fitToScreen(); }, 60);
        }
      });
    }
  };

  ComparisonStudio.prototype.startFourWay = function () {
    var self = this;
    var allDone = FOUR_PANEL_DEFS.every(function (d) {
      var p = self.panels[d.key];
      return p.idx >= p.steps.length - 1;
    });
    if (allDone) {
      for (var k in this.panels) this.panels[k].idx = -1;
    }
    if (this.playing) return;
    this.playing = true;
    var delay = Math.max(120, Math.round(680 / this.speed));
    this._timer = setInterval(function () {
      if (!self.stepFourWay()) {
        self.pauseFourWay();
      }
    }, delay);
  };

  ComparisonStudio.prototype.pauseFourWay = function () {
    this.playing = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  };

  ComparisonStudio.prototype.stepFourWay = function () {
    var advancedAny = false;
    for (var i = 0; i < FOUR_PANEL_DEFS.length; i++) {
      var p = this.panels[FOUR_PANEL_DEFS[i].key];
      if (p.idx < p.steps.length - 1) {
        p.idx++;
        advancedAny = true;
      }
    }
    this._renderFourWayPanels();
    return advancedAny;
  };

  ComparisonStudio.prototype.restartFourWay = function () {
    this.pauseFourWay();
    for (var k in this.panels) this.panels[k].idx = 0;
    this._renderFourWayPanels();
  };

  ComparisonStudio.prototype.finishFourWay = function () {
    this.pauseFourWay();
    for (var k in this.panels) {
      var p = this.panels[k];
      p.idx = Math.max(-1, p.steps.length - 1);
    }
    this._renderFourWayPanels();
  };

  ComparisonStudio.prototype._renderFourWayPanels = function () {
    var summaryRows = [];
    for (var i = 0; i < FOUR_PANEL_DEFS.length; i++) {
      var def = FOUR_PANEL_DEFS[i];
      var p = this.panels[def.key];
      var step = (p.idx >= 0 && p.idx < p.steps.length) ? p.steps[p.idx] : null;
      p.renderer.render(p.root, step, { preserveView: p.idx >= 0 });

      var statusEl = this.bodyEl.querySelector('#ttv-comp-status-' + def.key);
      var statsEl = this.bodyEl.querySelector('#ttv-comp-stats-' + def.key);
      var outEl = this.bodyEl.querySelector('#ttv-comp-out-' + def.key);

      var done = p.steps.length > 0 && p.idx >= p.steps.length - 1;
      if (statusEl) {
        statusEl.textContent = done ? 'Completed' : (p.idx < 0 ? 'Ready' : 'Step ' + (p.idx + 1) + '/' + p.steps.length);
        statusEl.className = 'ttv-status-pill' + (done ? ' is-done' : (p.idx >= 0 ? ' is-running' : ''));
      }

      var currVal = '-';
      if (step && step.currentNodeId) {
        var found = TTV.TreeEngine.findNodeById(p.root, step.currentNodeId);
        if (found) currVal = found.value;
      }
      var visitedCount = step ? step.visitedIds.length : 0;
      var auxStat = def.key === 'level'
        ? ('Queue: ' + (step ? step.auxQueue.length : 0))
        : ('Rec Depth: ' + (step ? step.recursionFrames.length : 0));

      if (statsEl) {
        statsEl.innerHTML =
          '<span>Current: <strong>' + TTV.escapeHtml(currVal) + '</strong></span>' +
          '<span>Visited: <strong>' + visitedCount + '</strong></span>' +
          '<span>' + auxStat + '</span>';
      }

      var vals = step ? step.output.map(function (o) { return o.value; }) : [];
      if (outEl) {
        outEl.innerHTML = '<strong>Output:</strong> ' + (vals.length ? vals.map(function (v) {
          return '<span class="ttv-chip">' + TTV.escapeHtml(v) + '</span>';
        }).join('') : '<span class="ttv-muted">Waiting...</span>');
      }

      var finalStep = p.steps[p.steps.length - 1];
      var finalOut = finalStep ? finalStep.output.map(function (o) { return o.value; }).join(', ') : '-';
      summaryRows.push(
        '<tr><td><strong>' + def.title.replace(/^Panel \d+: /, '') + '</strong></td>' +
        '<td><code>' + def.dir + '</code></td>' +
        '<td>' + def.aux + '</td>' +
        '<td>' + p.steps.length + ' steps</td>' +
        '<td><code>' + TTV.escapeHtml(finalOut || '(empty)') + '</code></td></tr>'
      );
    }

    var sumEl = this.bodyEl.querySelector('#ttv-4w-summary');
    if (sumEl) {
      sumEl.innerHTML =
        '<h4>Final Traversal Comparison Table</h4>' +
        '<div class="ttv-table-wrap"><table class="ttv-data-table">' +
        '<thead><tr><th>Algorithm</th><th>Order</th><th>Auxiliary DS</th><th>Trace Steps</th><th>Complete Output</th></tr></thead>' +
        '<tbody>' + summaryRows.join('') + '</tbody></table></div>';
    }
  };

  /* =========================================================================
   * 2. RECURSIVE VS ITERATIVE COMPARISON
   * ========================================================================= */
  ComparisonStudio.prototype._mountRecIter = function () {
    var self = this;
    var pairs = {
      'inorder': { rec: 'inorder-rec', iter: 'inorder-iter', label: 'Inorder Traversal', recSpace: 'O(h)', iterSpace: 'O(h)' },
      'preorder': { rec: 'preorder-rec', iter: 'preorder-iter', label: 'Preorder Traversal', recSpace: 'O(h)', iterSpace: 'O(h)' },
      'postorder-1': { rec: 'postorder-rec', iter: 'postorder-1stack', label: 'Postorder (Recursive vs 1-Stack)', recSpace: 'O(h)', iterSpace: 'O(h)' },
      'postorder-2': { rec: 'postorder-rec', iter: 'postorder-2stack', label: 'Postorder (Recursive vs 2-Stack)', recSpace: 'O(h)', iterSpace: 'O(n)' }
    };
    var cfg = pairs[this.recIterAlgo] || pairs.inorder;
    var root = this.getTree();
    var mode3D = this.getMode3D();

    this.bodyEl.innerHTML = [
      '<div class="ttv-comp-toolbar">',
      '  <div class="ttv-btn-group">',
      '    <label>Traversal:</label>',
      '    <select id="ttv-ri-algo" class="ttv-select">',
      '      <option value="inorder"' + (this.recIterAlgo === 'inorder' ? ' selected' : '') + '>Inorder (Recursive vs Iterative)</option>',
      '      <option value="preorder"' + (this.recIterAlgo === 'preorder' ? ' selected' : '') + '>Preorder (Recursive vs Iterative)</option>',
      '      <option value="postorder-1"' + (this.recIterAlgo === 'postorder-1' ? ' selected' : '') + '>Postorder (Recursive vs Single-Stack)</option>',
      '      <option value="postorder-2"' + (this.recIterAlgo === 'postorder-2' ? ' selected' : '') + '>Postorder (Recursive vs Two-Stack)</option>',
      '    </select>',
      '    <button class="ttv-btn ttv-btn-primary" id="ttv-ri-play">&#9654; Play</button>',
      '    <button class="ttv-btn" id="ttv-ri-step">Step +1</button>',
      '    <button class="ttv-btn" id="ttv-ri-finish">&#9197; Finish</button>',
      '    <button class="ttv-btn" id="ttv-ri-restart">&#8634; Restart</button>',
      '  </div>',
      '  <span class="ttv-hint-pill">Both produce identical visitation order with different stack mechanics</span>',
      '</div>',
      '<div class="ttv-two-grid">',
      '  <div class="ttv-comp-card">',
      '    <div class="ttv-comp-card-head"><h4>Recursive Implementation</h4><span class="ttv-status-pill" id="ttv-ri-rec-stat">Ready</span></div>',
      '    <div class="ttv-comp-canvas" id="ttv-ri-rec-canvas"></div>',
      '    <div class="ttv-comp-output" id="ttv-ri-rec-out"></div>',
      '  </div>',
      '  <div class="ttv-comp-card">',
      '    <div class="ttv-comp-card-head"><h4>Iterative Implementation</h4><span class="ttv-status-pill" id="ttv-ri-iter-stat">Ready</span></div>',
      '    <div class="ttv-comp-canvas" id="ttv-ri-iter-canvas"></div>',
      '    <div class="ttv-comp-output" id="ttv-ri-iter-out"></div>',
      '  </div>',
      '</div>',
      '<div class="ttv-comp-summary" id="ttv-ri-table"></div>'
    ].join('\n');

    this.recPanel = {
      renderer: new TTV.TreeRenderer(this.bodyEl.querySelector('#ttv-ri-rec-canvas'), { mode3D: mode3D, nodeRadius: 22, levelGap: 76, minXGap: 58, compact: true }),
      steps: TTV.TraversalEngine.generateSteps(root, cfg.rec),
      idx: -1, root: root, cfg: cfg
    };
    this.iterPanel = {
      renderer: new TTV.TreeRenderer(this.bodyEl.querySelector('#ttv-ri-iter-canvas'), { mode3D: mode3D, nodeRadius: 22, levelGap: 76, minXGap: 58, compact: true }),
      steps: TTV.TraversalEngine.generateSteps(root, cfg.iter),
      idx: -1, root: root, cfg: cfg
    };

    this._renderRecIter();

    this.bodyEl.querySelector('#ttv-ri-algo').addEventListener('change', function () {
      self.recIterAlgo = this.value;
      self._mountRecIter();
    });
    this.bodyEl.querySelector('#ttv-ri-play').addEventListener('click', function () {
      if (self.recIterPlaying) {
        self.recIterPlaying = false;
        clearInterval(self._recIterTimer);
        this.innerHTML = '&#9654; Play';
      } else {
        if (self.recPanel.idx >= self.recPanel.steps.length - 1 && self.iterPanel.idx >= self.iterPanel.steps.length - 1) {
          self.recPanel.idx = -1; self.iterPanel.idx = -1;
        }
        self.recIterPlaying = true;
        this.innerHTML = '&#10074;&#10074; Pause';
        self._recIterTimer = setInterval(function () {
          var moved = false;
          if (self.recPanel.idx < self.recPanel.steps.length - 1) { self.recPanel.idx++; moved = true; }
          if (self.iterPanel.idx < self.iterPanel.steps.length - 1) { self.iterPanel.idx++; moved = true; }
          self._renderRecIter();
          if (!moved) {
            self.recIterPlaying = false;
            clearInterval(self._recIterTimer);
            var pb = self.bodyEl.querySelector('#ttv-ri-play');
            if (pb) pb.innerHTML = '&#9654; Play';
          }
        }, 650);
      }
    });
    this.bodyEl.querySelector('#ttv-ri-step').addEventListener('click', function () {
      if (self.recPanel.idx < self.recPanel.steps.length - 1) self.recPanel.idx++;
      if (self.iterPanel.idx < self.iterPanel.steps.length - 1) self.iterPanel.idx++;
      self._renderRecIter();
    });
    this.bodyEl.querySelector('#ttv-ri-finish').addEventListener('click', function () {
      self.recPanel.idx = self.recPanel.steps.length - 1;
      self.iterPanel.idx = self.iterPanel.steps.length - 1;
      self._renderRecIter();
    });
    this.bodyEl.querySelector('#ttv-ri-restart').addEventListener('click', function () {
      self.recPanel.idx = 0; self.iterPanel.idx = 0;
      self._renderRecIter();
    });
  };

  ComparisonStudio.prototype._renderRecIter = function () {
    var rp = this.recPanel;
    var ip = this.iterPanel;
    var rStep = rp.idx >= 0 ? rp.steps[rp.idx] : null;
    var iStep = ip.idx >= 0 ? ip.steps[ip.idx] : null;
    rp.renderer.render(rp.root, rStep, { preserveView: rp.idx >= 0 });
    ip.renderer.render(ip.root, iStep, { preserveView: ip.idx >= 0 });

    var rOut = rStep ? rStep.output.map(function (o) { return o.value; }).join(', ') : 'Waiting...';
    var iOut = iStep ? iStep.output.map(function (o) { return o.value; }).join(', ') : 'Waiting...';

    this.bodyEl.querySelector('#ttv-ri-rec-stat').textContent = 'Step ' + (rp.idx + 1) + '/' + rp.steps.length;
    this.bodyEl.querySelector('#ttv-ri-iter-stat').textContent = 'Step ' + (ip.idx + 1) + '/' + ip.steps.length;
    this.bodyEl.querySelector('#ttv-ri-rec-out').innerHTML = '<strong>Output:</strong> <code>' + TTV.escapeHtml(rOut) + '</code>';
    this.bodyEl.querySelector('#ttv-ri-iter-out').innerHTML = '<strong>Output:</strong> <code>' + TTV.escapeHtml(iOut) + '</code>';

    var rFinal = rp.steps[rp.steps.length - 1];
    var iFinal = ip.steps[ip.steps.length - 1];
    var rFinOut = rFinal ? rFinal.output.map(function (o) { return o.value; }).join(', ') : '';
    var iFinOut = iFinal ? iFinal.output.map(function (o) { return o.value; }).join(', ') : '';

    this.bodyEl.querySelector('#ttv-ri-table').innerHTML =
      '<h4>Measured Execution & Complexity Comparison</h4>' +
      '<div class="ttv-table-wrap"><table class="ttv-data-table">' +
      '<thead><tr><th>Metric</th><th>Recursive</th><th>Iterative</th></tr></thead>' +
      '<tbody>' +
      '<tr><td>Final Output Sequence</td><td><code>' + TTV.escapeHtml(rFinOut || '(empty)') + '</code></td><td><code>' + TTV.escapeHtml(iFinOut || '(empty)') + '</code></td></tr>' +
      '<tr><td>Output Match Verified</td><td colspan="2"><strong class="ttv-text-ok">' + (rFinOut === iFinOut ? 'Exact Match (' + (rFinal ? rFinal.output.length : 0) + ' nodes)' : 'Mismatch') + '</strong></td></tr>' +
      '<tr><td>Function Calls / Stack Pushes</td><td>' + (rFinal ? rFinal.metrics.calls + ' calls (' + rFinal.metrics.nullCalls + ' NULL)' : 0) + '</td><td>' + (iFinal ? iFinal.metrics.pushes + ' pushes / ' + iFinal.metrics.pops + ' pops' : 0) + '</td></tr>' +
      '<tr><td>Peak Recursion Depth / Stack Size</td><td>' + (rFinal ? rFinal.metrics.maxRecDepth : 0) + ' frames</td><td>' + (iFinal ? iFinal.metrics.peakStack : 0) + ' items</td></tr>' +
      '<tr><td>Theoretical Time / Aux Space</td><td>O(n) / ' + rp.cfg.recSpace + '</td><td>O(n) / ' + rp.cfg.iterSpace + '</td></tr>' +
      '</tbody></table></div>';
  };

  /* =========================================================================
   * 3. DFS VS BFS LABORATORY
   * ========================================================================= */
  ComparisonStudio.prototype._getDfsBfsTree = function () {
    switch (this.dfsBfsShape) {
      case 'balanced': return TTV.TreeEngine.generatePerfectTree(3);
      case 'skewed': return TTV.TreeEngine.generateSkewedTree(7, 'right');
      case 'wide': return TTV.TreeEngine.generateCompleteTree(15);
      case 'irregular': return TTV.TreeEngine.PREDEFINED_EXAMPLES.irregular.build();
      default: return this.getTree();
    }
  };

  ComparisonStudio.prototype._mountDfsBfs = function () {
    var self = this;
    var root = this._getDfsBfsTree();
    var mode3D = this.getMode3D();

    this.bodyEl.innerHTML = [
      '<div class="ttv-comp-toolbar">',
      '  <div class="ttv-btn-group">',
      '    <label>Tree Shape:</label>',
      '    <select id="ttv-db-shape" class="ttv-select">',
      '      <option value="current"' + (this.dfsBfsShape === 'current' ? ' selected' : '') + '>Current Workspace Tree</option>',
      '      <option value="balanced"' + (this.dfsBfsShape === 'balanced' ? ' selected' : '') + '>Balanced Perfect Tree (15 nodes)</option>',
      '      <option value="skewed"' + (this.dfsBfsShape === 'skewed' ? ' selected' : '') + '>Deep Skewed Tree (h=6, w=1)</option>',
      '      <option value="wide"' + (this.dfsBfsShape === 'wide' ? ' selected' : '') + '>Wide Complete Tree (15 nodes, w=8)</option>',
      '      <option value="irregular"' + (this.dfsBfsShape === 'irregular' ? ' selected' : '') + '>Irregular Binary Tree</option>',
      '    </select>',
      '    <button class="ttv-btn ttv-btn-primary" id="ttv-db-play">&#9654; Play Both</button>',
      '    <button class="ttv-btn" id="ttv-db-step">Step +1</button>',
      '    <button class="ttv-btn" id="ttv-db-finish">&#9197; Finish</button>',
      '  </div>',
      '  <span class="ttv-hint-pill">DFS uses O(h) stack depth; BFS uses O(w) queue width; both run in O(n) time</span>',
      '</div>',
      '<div class="ttv-two-grid">',
      '  <div class="ttv-comp-card">',
      '    <div class="ttv-comp-card-head"><h4>DFS (Preorder — Depth-First)</h4><span class="ttv-status-pill" id="ttv-db-dfs-stat">Ready</span></div>',
      '    <div class="ttv-comp-canvas" id="ttv-db-dfs-canvas"></div>',
      '    <div class="ttv-comp-output" id="ttv-db-dfs-out"></div>',
      '  </div>',
      '  <div class="ttv-comp-card">',
      '    <div class="ttv-comp-card-head"><h4>BFS (Level Order — Breadth-First)</h4><span class="ttv-status-pill" id="ttv-db-bfs-stat">Ready</span></div>',
      '    <div class="ttv-comp-canvas" id="ttv-db-bfs-canvas"></div>',
      '    <div class="ttv-comp-output" id="ttv-db-bfs-out"></div>',
      '  </div>',
      '</div>',
      '<div class="ttv-comp-summary" id="ttv-db-chart"></div>'
    ].join('\n');

    this.dfsPanel = {
      renderer: new TTV.TreeRenderer(this.bodyEl.querySelector('#ttv-db-dfs-canvas'), { mode3D: mode3D, nodeRadius: 21, levelGap: 72, minXGap: 52, compact: true }),
      steps: TTV.TraversalEngine.generateSteps(root, 'preorder-rec'),
      idx: -1, root: root
    };
    this.bfsPanel = {
      renderer: new TTV.TreeRenderer(this.bodyEl.querySelector('#ttv-db-bfs-canvas'), { mode3D: mode3D, nodeRadius: 21, levelGap: 72, minXGap: 52, compact: true }),
      steps: TTV.TraversalEngine.generateSteps(root, 'level-order'),
      idx: -1, root: root
    };

    this._renderDfsBfs();

    this.bodyEl.querySelector('#ttv-db-shape').addEventListener('change', function () {
      self.dfsBfsShape = this.value;
      self._mountDfsBfs();
    });
    this.bodyEl.querySelector('#ttv-db-play').addEventListener('click', function () {
      if (self.dfsBfsPlaying) {
        self.dfsBfsPlaying = false;
        clearInterval(self._dfsBfsTimer);
        this.innerHTML = '&#9654; Play Both';
      } else {
        if (self.dfsPanel.idx >= self.dfsPanel.steps.length - 1 && self.bfsPanel.idx >= self.bfsPanel.steps.length - 1) {
          self.dfsPanel.idx = -1; self.bfsPanel.idx = -1;
        }
        self.dfsBfsPlaying = true;
        this.innerHTML = '&#10074;&#10074; Pause';
        self._dfsBfsTimer = setInterval(function () {
          var moved = false;
          if (self.dfsPanel.idx < self.dfsPanel.steps.length - 1) { self.dfsPanel.idx++; moved = true; }
          if (self.bfsPanel.idx < self.bfsPanel.steps.length - 1) { self.bfsPanel.idx++; moved = true; }
          self._renderDfsBfs();
          if (!moved) {
            self.dfsBfsPlaying = false;
            clearInterval(self._dfsBfsTimer);
            var pb = self.bodyEl.querySelector('#ttv-db-play');
            if (pb) pb.innerHTML = '&#9654; Play Both';
          }
        }, 560);
      }
    });
    this.bodyEl.querySelector('#ttv-db-step').addEventListener('click', function () {
      if (self.dfsPanel.idx < self.dfsPanel.steps.length - 1) self.dfsPanel.idx++;
      if (self.bfsPanel.idx < self.bfsPanel.steps.length - 1) self.bfsPanel.idx++;
      self._renderDfsBfs();
    });
    this.bodyEl.querySelector('#ttv-db-finish').addEventListener('click', function () {
      self.dfsPanel.idx = self.dfsPanel.steps.length - 1;
      self.bfsPanel.idx = self.bfsPanel.steps.length - 1;
      self._renderDfsBfs();
    });
  };

  ComparisonStudio.prototype._renderDfsBfs = function () {
    var dp = this.dfsPanel;
    var bp = this.bfsPanel;
    var dStep = dp.idx >= 0 ? dp.steps[dp.idx] : null;
    var bStep = bp.idx >= 0 ? bp.steps[bp.idx] : null;
    dp.renderer.render(dp.root, dStep, { preserveView: dp.idx >= 0 });
    bp.renderer.render(bp.root, bStep, { preserveView: bp.idx >= 0 });

    this.bodyEl.querySelector('#ttv-db-dfs-stat').textContent = 'Step ' + (dp.idx + 1) + '/' + dp.steps.length;
    this.bodyEl.querySelector('#ttv-db-bfs-stat').textContent = 'Step ' + (bp.idx + 1) + '/' + bp.steps.length;
    this.bodyEl.querySelector('#ttv-db-dfs-out').innerHTML = '<strong>DFS Output:</strong> <code>' + (dStep ? dStep.output.map(function (o) { return o.value; }).join(', ') : 'Waiting...') + '</code>';
    this.bodyEl.querySelector('#ttv-db-bfs-out').innerHTML = '<strong>BFS Output:</strong> <code>' + (bStep ? bStep.output.map(function (o) { return o.value; }).join(', ') : 'Waiting...') + '</code>';

    var dFin = dp.steps[dp.steps.length - 1];
    var bFin = bp.steps[bp.steps.length - 1];
    var stats = TTV.TreeEngine.analyzeTree(dp.root);
    var peakStack = dFin ? dFin.metrics.maxRecDepth : 0;
    var peakQueue = bFin ? bFin.metrics.peakQueue : 0;
    var maxVal = Math.max(1, peakStack, peakQueue, stats.totalNodes);

    function bar(label, val, color) {
      var pct = Math.round((val / maxVal) * 100);
      return '<div class="ttv-bar-row"><span class="ttv-bar-lbl">' + label + '</span>' +
        '<div class="ttv-bar-track"><div class="ttv-bar-fill" style="width:' + pct + '%;background:' + color + ';"></div></div>' +
        '<span class="ttv-bar-val">' + val + '</span></div>';
    }

    this.bodyEl.querySelector('#ttv-db-chart').innerHTML =
      '<h4>Auxiliary Memory & Structural Comparison (n = ' + stats.totalNodes + ', h = ' + stats.height + ', max width w = ' + stats.maxWidth + ')</h4>' +
      '<div class="ttv-chart-bars">' +
      bar('DFS Peak Recursion Depth (O(h))', peakStack, '#9333ea') +
      bar('BFS Peak Queue Size (O(w))', peakQueue, '#f97316') +
      bar('Total Nodes Visited (O(n))', stats.totalNodes, '#22c55e') +
      '</div>' +
      '<p class="ttv-info-note">Notice: On a <strong>deep skewed tree</strong>, DFS uses O(n) stack space while BFS uses only O(1) queue space. On a <strong>wide complete tree</strong>, BFS queue peaks at w ≈ n/2 while DFS stack stays O(log n).</p>';
  };

  TTV.ComparisonStudio = ComparisonStudio;

})(typeof window !== 'undefined' ? window : globalThis);
