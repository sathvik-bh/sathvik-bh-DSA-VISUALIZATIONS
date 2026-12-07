/**
 * app.js
 * Main application controller wiring TreeManager, Main TreeRenderer,
 * AnimationController, Right Inspector panels, Studios, Labs, Theme, Shortcuts,
 * and Import/Export.
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  function initApp() {
    var treeMgr = new TTV.TreeEngine.TreeManager();
    var currentAlgoId = 'inorder-rec';
    var activeView = 'visualizer';
    var mode3D = true;

    // Lazy-instantiated studio modules
    var compStudio = null;
    var morrisStudio = null;
    var exprStudio = null;
    var reconStudio = null;
    var learnMode = null;
    var challengeArena = null;
    var presMode = null;

    // DOM Elements
    var algoSelect = document.getElementById('ttv-algo-select');
    var algoGroupBadge = document.getElementById('ttv-algo-group-badge');
    var algoMetaEl = document.getElementById('ttv-algo-meta');
    var exampleSelect = document.getElementById('ttv-example-select');
    var levelInput = document.getElementById('ttv-level-input');
    var genCountInput = document.getElementById('ttv-gen-count');
    var selectedBadge = document.getElementById('ttv-selected-badge');
    var nodeValInput = document.getElementById('ttv-node-val-input');
    var treeErrEl = document.getElementById('ttv-tree-err');
    var opHistoryEl = document.getElementById('ttv-op-history');

    var playBtn = document.getElementById('ttv-play-btn');
    var prevBtn = document.getElementById('ttv-prev-btn');
    var nextBtn = document.getElementById('ttv-next-btn');
    var restartBtn = document.getElementById('ttv-restart-btn');
    var finishBtn = document.getElementById('ttv-finish-btn');
    var resetBtn = document.getElementById('ttv-reset-btn');
    var timelineSlider = document.getElementById('ttv-timeline-slider');
    var stepCounterEl = document.getElementById('ttv-step-counter');
    var speedSelect = document.getElementById('ttv-speed-select');
    var stepMsgEl = document.getElementById('ttv-step-message');

    var outputSlotsEl = document.getElementById('ttv-output-slots');
    var groupedOutEl = document.getElementById('ttv-grouped-output');
    var outProgText = document.getElementById('ttv-out-progress-text');
    var outProgFill = document.getElementById('ttv-out-progress-fill');

    var recTabEl = document.getElementById('tab-rec');
    var dsTabEl = document.getElementById('tab-ds');
    var codeViewEl = document.getElementById('ttv-code-view');
    var codeMetaEl = document.getElementById('ttv-code-meta');
    var memTabEl = document.getElementById('tab-mem');
    var statsTabEl = document.getElementById('tab-stats');

    // Main TreeRenderer
    var renderer = new TTV.TreeRenderer(document.getElementById('ttv-main-canvas'), {
      mode3D: mode3D,
      nodeRadius: 26,
      levelGap: 90,
      minXGap: 70,
      onNodeClick: function (node) {
        treeMgr.selectedNodeId = node.id;
        renderer.setSelectedNode(node.id);
        updateSelectedBadge();
      }
    });

    // Main AnimationController
    var animCtrl = new TTV.AnimationController({
      onStep: function (step, idx, total) {
        renderAllMainPanels(step, idx, total);
      },
      onStateChange: function (st) {
        playBtn.innerHTML = st.playing ? '&#10074;&#10074; Pause' : '&#9654; Play';
        treeMgr.setLocked(st.playing);
      }
    });

    /* ---------------------------------------------------------------------
     * Populate Algorithm & Example Dropdowns
     * --------------------------------------------------------------------- */
    function populateAlgorithmSelect() {
      var groups = [
        { label: 'Depth-First Traversals (DFS — Standard)', filter: function (a) { return a.category === 'dfs'; } },
        { label: 'Breadth-First Traversals (BFS)', filter: function (a) { return a.category === 'bfs'; } },
        { label: 'Advanced & Specialized Traversals', filter: function (a) { return a.category === 'advanced'; } },
        { label: 'Tree Views (Projection)', filter: function (a) { return a.category === 'view'; } }
      ];
      algoSelect.innerHTML = '';
      for (var g = 0; g < groups.length; g++) {
        var og = document.createElement('optgroup');
        og.label = groups[g].label;
        var items = TTV.ALGORITHMS.filter(groups[g].filter);
        for (var i = 0; i < items.length; i++) {
          var opt = document.createElement('option');
          opt.value = items[i].id;
          opt.textContent = items[i].name;
          og.appendChild(opt);
        }
        algoSelect.appendChild(og);
      }
      algoSelect.value = currentAlgoId;
    }

    function populateExampleSelect() {
      exampleSelect.innerHTML = '';
      var examples = TTV.TreeEngine.PREDEFINED_EXAMPLES;
      for (var key in examples) {
        if (Object.prototype.hasOwnProperty.call(examples, key)) {
          var opt = document.createElement('option');
          opt.value = key;
          opt.textContent = examples[key].name;
          exampleSelect.appendChild(opt);
        }
      }
      exampleSelect.value = 'default';
    }

    function showTreeError(msg) {
      if (!msg) {
        treeErrEl.style.display = 'none';
        treeErrEl.textContent = '';
      } else {
        treeErrEl.textContent = msg;
        treeErrEl.style.display = 'block';
      }
    }

    function updateSelectedBadge() {
      var node = TTV.TreeEngine.findNodeById(treeMgr.root, treeMgr.selectedNodeId);
      if (node) {
        selectedBadge.textContent = node.value + ' (' + node.id + ')';
        nodeValInput.value = node.value;
      } else {
        selectedBadge.textContent = treeMgr.root ? 'None (Click node)' : 'Empty Tree';
      }
    }

    function updateHistoryUI() {
      opHistoryEl.innerHTML = treeMgr.history.slice(0, 15).map(function (h) {
        return '<li><span>' + TTV.escapeHtml(h.time) + '</span> &mdash; ' + TTV.escapeHtml(h.action) + '</li>';
      }).join('');
      document.getElementById('ttv-undo-btn').disabled = treeMgr.undoStack.length === 0;
      document.getElementById('ttv-redo-btn').disabled = treeMgr.redoStack.length === 0;
    }

    function updateAlgoMeta() {
      var meta = TTV.getAlgoMeta(currentAlgoId);
      var cEntry = TTV.CCode.SNIPPETS[meta.cKey] || TTV.CCode.SNIPPETS.inorder_rec;
      algoGroupBadge.textContent = meta.group;

      var extra = '';
      if (currentAlgoId.indexOf('inorder') === 0) {
        var analysis = TTV.TreeEngine.analyzeTree(treeMgr.root);
        extra = analysis.isBST
          ? '<div class="ttv-text-ok"><strong>BST Check:</strong> Current tree satisfies BST ordering &rarr; Inorder output is sorted!</div>'
          : '<div class="ttv-muted"><strong>Note:</strong> Inorder produces sorted output <em>only</em> when the tree satisfies BST ordering.</div>';
      } else if (currentAlgoId === 'preorder-rec' || currentAlgoId === 'preorder-iter') {
        extra = '<div class="ttv-muted"><strong>Applications:</strong> Tree copying, serialization, prefix notation.</div>';
      } else if (currentAlgoId.indexOf('postorder') === 0) {
        extra = '<div class="ttv-muted"><strong>Applications:</strong> Safe tree deletion, postfix notation, expression evaluation.</div>';
      } else if (currentAlgoId === 'level-order') {
        extra = '<div class="ttv-muted"><strong>Classification:</strong> Classic BFS using a FIFO queue across tree depths.</div>';
      } else if (currentAlgoId === 'vertical') {
        extra = '<div class="ttv-muted"><strong>Tie Policy:</strong> Grouped by HD min&rarr;max; same (HD, depth) ordered Left-to-Right via BFS.</div>';
      } else if (currentAlgoId === 'diagonal') {
        extra = '<div class="ttv-muted"><strong>Diagonal Rule:</strong> Right child stays on diagonal d; left child starts diagonal d+1.</div>';
      }

      algoMetaEl.innerHTML =
        '<div><strong>Order:</strong> ' + TTV.escapeHtml(meta.order) + '</div>' +
        '<div><strong>Complexity:</strong> Time <code>' + meta.time + '</code> &bull; Aux Space <code>' + meta.space + '</code></div>' +
        extra;

      codeMetaEl.innerHTML =
        '<div><strong>' + TTV.escapeHtml(cEntry.title) + '</strong></div>' +
        '<div>Time: <code>' + cEntry.time + '</code> &bull; Aux Space: <code>' + cEntry.space + '</code></div>' +
        '<p class="ttv-small-text">' + TTV.escapeHtml(cEntry.explanation) + '</p>' +
        '<h5>Pseudocode</h5><pre>' + TTV.escapeHtml(cEntry.pseudocode) + '</pre>';
    }

    /* ---------------------------------------------------------------------
     * Render All Synchronized Panels on Step / Tree Change
     * --------------------------------------------------------------------- */
    function renderOutputPanel(step, finalSteps, analysis) {
      var lastStep = finalSteps && finalSteps.length ? finalSteps[finalSteps.length - 1] : null;
      var expectedCount = lastStep ? lastStep.output.length : analysis.totalNodes;
      var currentOutput = step ? step.output : [];

      var slots = [];
      for (var i = 0; i < expectedCount; i++) {
        if (i < currentOutput.length) {
          var isLatest = (i === currentOutput.length - 1);
          slots.push('<div class="ttv-out-slot is-filled' + (isLatest ? ' is-latest' : '') + '">' + TTV.escapeHtml(currentOutput[i].value) + '</div>');
        } else {
          slots.push('<div class="ttv-out-slot">&bull;</div>');
        }
      }
      if (expectedCount === 0) {
        slots.push('<div class="ttv-muted">Empty output sequence</div>');
      }
      outputSlotsEl.innerHTML = slots.join('');

      var pct = expectedCount > 0 ? Math.round((currentOutput.length / expectedCount) * 100) : (step && step.phase === 'complete' ? 100 : 0);
      outProgText.textContent = currentOutput.length + ' / ' + expectedCount + ' (' + pct + '%)';
      outProgFill.style.width = pct + '%';

      if (step && step.groupedOutput && step.groupedOutput.length > 0) {
        groupedOutEl.innerHTML = step.groupedOutput.map(function (g) {
          return '<span class="ttv-group-pill"><strong>' + TTV.escapeHtml(g.label) + ':</strong> [' + g.values.join(', ') + ']</span>';
        }).join('');
      } else {
        groupedOutEl.innerHTML = '';
      }
    }

    function renderAnalytics(step, analysis, meta, expectedCount) {
      var m = step ? step.metrics : {
        calls: 0, nullCalls: 0, pushes: 0, pops: 0, enqueues: 0, dequeues: 0,
        maxRecDepth: 0, peakStack: 0, peakQueue: 0, morrisThreadsCreated: 0
      };
      var visitedCount = step ? step.visitedIds.length : 0;
      var remaining = Math.max(0, expectedCount - visitedCount);
      var pct = expectedCount > 0 ? Math.round((visitedCount / expectedCount) * 100) : (step ? 100 : 0);
      var currNode = (step && step.currentNodeId) ? TTV.TreeEngine.findNodeById(treeMgr.root, step.currentNodeId) : null;

      var tiles = [
        ['Total Nodes', analysis.totalNodes],
        ['Total Edges', analysis.totalEdges],
        ['Leaf Nodes', analysis.leafNodes],
        ['Internal Nodes', analysis.internalNodes],
        ['Tree Height (edges)', analysis.height],
        ['Max Depth / Levels', analysis.maxDepth + ' / ' + analysis.totalLevels],
        ['Current Node', currNode ? currNode.value : 'None'],
        ['Algorithm', meta.short],
        ['Nodes Visited', visitedCount],
        ['Remaining Nodes', remaining],
        ['Completion', pct + '%']
      ];

      if (meta.auxType === 'recursion') {
        tiles.push(['Recursive Calls', m.calls]);
        tiles.push(['NULL Base Calls', m.nullCalls]);
        tiles.push(['Max Recursion Depth', m.maxRecDepth]);
      } else if (meta.auxType === 'stack' || meta.auxType === 'two-stack') {
        tiles.push(['Stack Pushes / Pops', m.pushes + ' / ' + m.pops]);
        tiles.push(['Peak Stack Size', m.peakStack]);
      } else if (meta.auxType === 'queue' || meta.auxType === 'queue-stack') {
        tiles.push(['Queue Enq / Deq', m.enqueues + ' / ' + m.dequeues]);
        tiles.push(['Peak Queue Size', m.peakQueue]);
      } else if (meta.auxType === 'morris') {
        tiles.push(['Morris Threads Created', m.morrisThreadsCreated]);
        tiles.push(['Algorithm Aux Space', 'O(1)']);
      }

      statsTabEl.innerHTML =
        '<div class="ttv-small-text" style="margin-top:0;"><strong>Measured Counts</strong> (vs Theoretical Time <code>' + meta.time + '</code>, Aux Space <code>' + meta.space + '</code>)</div>' +
        '<div class="ttv-stats-grid">' +
        tiles.map(function (t) {
          return '<div class="ttv-stat-tile"><span>' + TTV.escapeHtml(t[0]) + '</span><strong>' + TTV.escapeHtml(t[1]) + '</strong></div>';
        }).join('') +
        '</div>';
    }

    function renderAllMainPanels(step, idx, total) {
      var meta = TTV.getAlgoMeta(currentAlgoId);
      var analysis = TTV.TreeEngine.analyzeTree(treeMgr.root);
      var stepsArr = animCtrl.steps;
      var lastStep = stepsArr.length ? stepsArr[stepsArr.length - 1] : null;
      var expectedCount = lastStep ? lastStep.output.length : analysis.totalNodes;

      renderer.setSelectedNode(treeMgr.selectedNodeId);
      renderer.render(treeMgr.root, step, { preserveView: idx >= 0 });

      timelineSlider.max = Math.max(0, total - 1);
      timelineSlider.value = idx;
      stepCounterEl.textContent = 'Step ' + (idx + 1) + ' / ' + total;
      stepMsgEl.innerHTML = step
        ? ('<strong>[' + TTV.escapeHtml(step.phase.toUpperCase()) + ']</strong> ' + TTV.escapeHtml(step.message))
        : 'Ready. Click <strong>Play</strong> or <strong>Next</strong> to trace <strong>' + TTV.escapeHtml(meta.name) + '</strong>.';

      renderOutputPanel(step, stepsArr, analysis);
      TTV.RecursionStackViz.render(recTabEl, step, meta);
      TTV.StackQueueViz.renderAuxStructure(dsTabEl, step, meta);
      TTV.StackQueueViz.renderMemoryPanel(memTabEl, treeMgr.root, step);
      codeViewEl.innerHTML = TTV.CCode.renderCodeHTML(meta.cKey, step ? step.cLine : null);
      renderAnalytics(step, analysis, meta, expectedCount);
    }

    function rebuildTraversalSteps() {
      var steps = TTV.TraversalEngine.generateSteps(treeMgr.root, currentAlgoId);
      updateAlgoMeta();
      animCtrl.loadSteps(steps, false);

      // Auto-select appropriate inspector tab when switching algorithm
      var meta = TTV.getAlgoMeta(currentAlgoId);
      if (meta.auxType === 'stack' || meta.auxType === 'two-stack' || meta.auxType === 'queue' || meta.auxType === 'queue-stack') {
        activateInspectorTab('ds');
      } else if (meta.auxType === 'recursion') {
        activateInspectorTab('rec');
      } else if (meta.auxType === 'morris') {
        activateInspectorTab('mem');
      }
    }

    function activateInspectorTab(tabKey) {
      var btns = document.querySelectorAll('.ttv-tab-btn');
      var panes = document.querySelectorAll('.ttv-tab-pane');
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('is-active', btns[i].getAttribute('data-tab') === tabKey);
      }
      for (var j = 0; j < panes.length; j++) {
        panes[j].classList.toggle('is-active', panes[j].id === 'tab-' + tabKey);
      }
    }

    /* ---------------------------------------------------------------------
     * Event Listeners: Tree Changes, Builder, Playback, Export
     * --------------------------------------------------------------------- */
    TTV.events.on('tree:changed', function () {
      showTreeError('');
      var arr = TTV.TreeEngine.toLevelOrderArray(treeMgr.root);
      levelInput.value = arr.map(function (v) { return v === null ? 'null' : v; }).join(', ');
      updateSelectedBadge();
      updateHistoryUI();
      rebuildTraversalSteps();
      if (compStudio && activeView === 'comparison') compStudio.refresh();
      if (morrisStudio && activeView === 'morris') morrisStudio.refresh();
    });

    algoSelect.addEventListener('change', function () {
      currentAlgoId = this.value;
      rebuildTraversalSteps();
    });

    exampleSelect.addEventListener('change', function () {
      animCtrl.pause();
      treeMgr.loadExample(this.value);
    });

    document.getElementById('ttv-level-build').addEventListener('click', function () {
      animCtrl.pause();
      var res = TTV.TreeEngine.parseLevelOrderInput(levelInput.value);
      if (!res.ok) { showTreeError(res.error); return; }
      treeMgr.setTree(res.root, 'Built tree from level-order input');
    });

    var genBtns = document.querySelectorAll('[data-gen]');
    for (var g = 0; g < genBtns.length; g++) {
      genBtns[g].addEventListener('click', function () {
        animCtrl.pause();
        var kind = this.getAttribute('data-gen');
        var cnt = Math.max(1, Math.min(25, parseInt(genCountInput.value, 10) || 9));
        var newRoot = null;
        if (kind === 'random') newRoot = TTV.TreeEngine.generateRandomTree(cnt);
        else if (kind === 'balanced') newRoot = TTV.TreeEngine.generateBalancedTree(cnt);
        else if (kind === 'bst') newRoot = TTV.TreeEngine.generateBST(cnt);
        else if (kind === 'complete') newRoot = TTV.TreeEngine.generateCompleteTree(cnt);
        else if (kind === 'perfect') newRoot = TTV.TreeEngine.generatePerfectTree(Math.min(3, Math.floor(Math.log2(cnt))));
        else if (kind === 'left-skewed') newRoot = TTV.TreeEngine.generateSkewedTree(Math.min(10, cnt), 'left');
        else if (kind === 'right-skewed') newRoot = TTV.TreeEngine.generateSkewedTree(Math.min(10, cnt), 'right');
        treeMgr.setTree(newRoot, 'Generated ' + kind + ' tree');
      });
    }

    document.getElementById('ttv-clear-tree').addEventListener('click', function () {
      animCtrl.pause();
      if (treeMgr.root && !confirm('Clear the entire binary tree?')) return;
      treeMgr.setTree(null, 'Cleared tree');
    });

    function insertNodeSide(side) {
      if (treeMgr.locked) { showTreeError('Pause traversal playback before modifying the tree.'); return; }
      var val = parseInt(nodeValInput.value, 10);
      if (isNaN(val)) { showTreeError('Enter a valid integer value.'); return; }
      var res = treeMgr.insertChild(treeMgr.selectedNodeId, side, val);
      if (!res.ok) showTreeError(res.error);
    }

    document.getElementById('ttv-ins-left').addEventListener('click', function () { insertNodeSide('left'); });
    document.getElementById('ttv-ins-right').addEventListener('click', function () { insertNodeSide('right'); });

    document.getElementById('ttv-edit-node').addEventListener('click', function () {
      if (treeMgr.locked) { showTreeError('Pause traversal playback before editing.'); return; }
      var val = parseInt(nodeValInput.value, 10);
      if (isNaN(val)) { showTreeError('Enter a valid integer value.'); return; }
      var res = treeMgr.editNodeValue(treeMgr.selectedNodeId, val);
      if (!res.ok) showTreeError(res.error);
    });

    document.getElementById('ttv-del-node').addEventListener('click', function () {
      if (treeMgr.locked) { showTreeError('Pause traversal playback before deleting.'); return; }
      var node = TTV.TreeEngine.findNodeById(treeMgr.root, treeMgr.selectedNodeId);
      if (!node) { showTreeError('Select a node first.'); return; }
      if (!confirm('Delete node "' + node.value + '" and its entire subtree?')) return;
      var res = treeMgr.removeSubtree(node.id);
      if (!res.ok) showTreeError(res.error);
    });

    document.getElementById('ttv-undo-btn').addEventListener('click', function () { animCtrl.pause(); treeMgr.undo(); });
    document.getElementById('ttv-redo-btn').addEventListener('click', function () { animCtrl.pause(); treeMgr.redo(); });

    // Playback buttons
    playBtn.addEventListener('click', function () { animCtrl.togglePlay(); });
    prevBtn.addEventListener('click', function () { animCtrl.prevStep(); });
    nextBtn.addEventListener('click', function () { animCtrl.nextStep(); });
    restartBtn.addEventListener('click', function () { animCtrl.restart(); });
    finishBtn.addEventListener('click', function () { animCtrl.finish(); });
    resetBtn.addEventListener('click', function () { animCtrl.reset(); });
    speedSelect.addEventListener('change', function () { animCtrl.setSpeed(this.value); });
    timelineSlider.addEventListener('input', function () { animCtrl.seek(parseInt(this.value, 10)); });

    // Canvas controls & display toggles
    document.getElementById('ttv-zoom-in').addEventListener('click', function () { renderer.zoomIn(); });
    document.getElementById('ttv-zoom-out').addEventListener('click', function () { renderer.zoomOut(); });
    document.getElementById('ttv-fit-view').addEventListener('click', function () { renderer.fitToScreen(); });
    document.getElementById('ttv-reset-view').addEventListener('click', function () { renderer.resetView(); });
    document.getElementById('ttv-fullscreen-btn').addEventListener('click', function () {
      var card = document.getElementById('ttv-main-canvas-card');
      if (!document.fullscreenElement && card.requestFullscreen) card.requestFullscreen();
      else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
    });

    function syncDisplayToggles() {
      renderer.setDisplayOptions({
        showVisitNumbers: document.getElementById('ttv-opt-nums').checked,
        showTraversalPath: document.getElementById('ttv-opt-path').checked,
        showVisitedEdges: document.getElementById('ttv-opt-edges').checked,
        showCompletedNodes: document.getElementById('ttv-opt-done').checked,
        showPendingNodes: document.getElementById('ttv-opt-pend').checked
      });
    }
    ['ttv-opt-nums', 'ttv-opt-path', 'ttv-opt-edges', 'ttv-opt-done', 'ttv-opt-pend'].forEach(function (id) {
      document.getElementById(id).addEventListener('change', syncDisplayToggles);
    });

    // Inspector tabs
    var tabBtns = document.querySelectorAll('.ttv-tab-btn');
    for (var t = 0; t < tabBtns.length; t++) {
      tabBtns[t].addEventListener('click', function () {
        activateInspectorTab(this.getAttribute('data-tab'));
      });
    }

    // Copy & Download helpers
    function triggerDownload(filename, text, mime) {
      var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    function copyText(text, btnEl) {
      var orig = btnEl.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          btnEl.textContent = 'Copied!';
          setTimeout(function () { btnEl.textContent = orig; }, 1200);
        });
      }
    }

    document.getElementById('ttv-copy-output').addEventListener('click', function () {
      var st = animCtrl.getCurrentStep();
      var vals = st ? st.output : (animCtrl.steps.length ? animCtrl.steps[animCtrl.steps.length - 1].output : []);
      copyText(vals.map(function (o) { return o.value; }).join(', '), this);
    });

    document.getElementById('ttv-copy-code').addEventListener('click', function () {
      var meta = TTV.getAlgoMeta(currentAlgoId);
      var program = TTV.CCode.buildCompleteCProgram(meta.cKey, treeMgr.root);
      copyText(program, this);
    });

    document.getElementById('ttv-download-c').addEventListener('click', function () {
      var meta = TTV.getAlgoMeta(currentAlgoId);
      var program = TTV.CCode.buildCompleteCProgram(meta.cKey, treeMgr.root);
      triggerDownload(currentAlgoId + '.c', program, 'text/x-csrc;charset=utf-8');
    });

    document.getElementById('ttv-export-json').addEventListener('click', function () {
      var json = TTV.TreeEngine.exportToJSON(treeMgr.root);
      triggerDownload('binary-tree.json', json, 'application/json;charset=utf-8');
    });

    document.getElementById('ttv-export-svg').addEventListener('click', function () {
      var svgStr = renderer.exportSVGString();
      if (svgStr) triggerDownload('tree-traversal.svg', svgStr, 'image/svg+xml;charset=utf-8');
    });

    document.getElementById('ttv-export-png').addEventListener('click', function () {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      renderer.exportPNG('tree-traversal.png', isDark ? '#0f172a' : '#ffffff');
    });

    // JSON Import Modal
    var importModal = document.getElementById('ttv-import-modal');
    var importTextarea = document.getElementById('ttv-import-textarea');
    var importErr = document.getElementById('ttv-import-err');
    var importFile = document.getElementById('ttv-import-file');

    document.getElementById('ttv-import-json-btn').addEventListener('click', function () {
      importErr.style.display = 'none';
      importTextarea.value = TTV.TreeEngine.exportToJSON(treeMgr.root);
      importModal.style.display = 'flex';
    });
    document.getElementById('ttv-import-close').addEventListener('click', function () { importModal.style.display = 'none'; });
    document.getElementById('ttv-import-browse').addEventListener('click', function () { importFile.click(); });
    importFile.addEventListener('change', function () {
      var file = this.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) { importTextarea.value = ev.target.result; };
      reader.readAsText(file);
    });
    document.getElementById('ttv-import-confirm').addEventListener('click', function () {
      var res = TTV.TreeEngine.importFromJSON(importTextarea.value);
      if (!res.ok) {
        importErr.textContent = res.error;
        importErr.style.display = 'block';
        return;
      }
      importModal.style.display = 'none';
      treeMgr.setTree(res.root, 'Imported tree from JSON');
    });

    // Help Modal
    var helpModal = document.getElementById('ttv-help-modal');
    document.getElementById('ttv-help-btn').addEventListener('click', function () { helpModal.style.display = 'flex'; });
    document.getElementById('ttv-help-close').addEventListener('click', function () { helpModal.style.display = 'none'; });

    // Theme & 2D/3D Toggles
    document.getElementById('ttv-toggle-theme').addEventListener('click', function () {
      var html = document.documentElement;
      var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      this.innerHTML = next === 'dark' ? '&#9790; Dark' : '&#9788; Light';
    });

    document.getElementById('ttv-toggle-3d').addEventListener('click', function () {
      mode3D = !mode3D;
      this.textContent = '3D: ' + (mode3D ? 'ON' : 'OFF');
      renderer.setMode3D(mode3D);
      if (compStudio && activeView === 'comparison') compStudio.refresh();
      if (morrisStudio && activeView === 'morris') morrisStudio.refresh();
      if (exprStudio && activeView === 'expression') exprStudio.refresh();
      if (reconStudio && activeView === 'reconstruction') reconStudio.refresh();
    });

    /* ---------------------------------------------------------------------
     * Top-Level Navigation Views
     * --------------------------------------------------------------------- */
    function switchView(viewName) {
      activeView = viewName;
      animCtrl.pause();
      if (compStudio) compStudio.stopAll();
      if (presMode) presMode.stop();

      var navBtns = document.querySelectorAll('.ttv-nav-btn');
      for (var i = 0; i < navBtns.length; i++) {
        navBtns[i].classList.toggle('is-active', navBtns[i].getAttribute('data-view') === viewName);
      }
      var views = document.querySelectorAll('.ttv-view');
      for (var j = 0; j < views.length; j++) {
        views[j].classList.toggle('is-active', views[j].id === 'view-' + viewName);
      }

      if (viewName === 'visualizer') {
        renderer.fitToScreen();
      } else if (viewName === 'comparison') {
        if (!compStudio) {
          compStudio = new TTV.ComparisonStudio('#view-comparison', function () { return treeMgr.root; }, function () { return mode3D; });
        } else {
          compStudio.refresh();
        }
      } else if (viewName === 'morris') {
        if (!morrisStudio) {
          morrisStudio = new TTV.MorrisStudio('#view-morris', function () { return treeMgr.root; }, function () { return mode3D; });
        } else {
          morrisStudio.refresh();
        }
      } else if (viewName === 'expression') {
        if (!exprStudio) {
          exprStudio = new TTV.ExpressionTree.ExpressionStudio('#view-expression', function () { return mode3D; });
        } else {
          exprStudio.refresh();
        }
      } else if (viewName === 'reconstruction') {
        if (!reconStudio) {
          reconStudio = new TTV.Reconstruction.ReconstructionStudio('#view-reconstruction', function () { return mode3D; }, function (newRoot) {
            treeMgr.setTree(newRoot, 'Loaded reconstructed tree');
            switchView('visualizer');
          });
        } else {
          reconStudio.refresh();
        }
      } else if (viewName === 'learn') {
        if (!learnMode) learnMode = new TTV.Modes.LearnComplexityMode('#view-learn');
      } else if (viewName === 'challenge') {
        if (!challengeArena) challengeArena = new TTV.Modes.ChallengeArena('#view-challenge', function () { return mode3D; });
      } else if (viewName === 'presentation') {
        if (!presMode) {
          presMode = new TTV.Modes.PresentationMode('#view-presentation', function () { return mode3D; }, function () {
            switchView('visualizer');
          });
        } else {
          presMode.loadCurrentSlide();
        }
      }
    }

    var navButtons = document.querySelectorAll('.ttv-nav-btn');
    for (var nb = 0; nb < navButtons.length; nb++) {
      navButtons[nb].addEventListener('click', function () {
        switchView(this.getAttribute('data-view'));
      });
    }

    /* ---------------------------------------------------------------------
     * Keyboard Shortcuts
     * --------------------------------------------------------------------- */
    document.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        animCtrl.pause();
        treeMgr.undo();
        return;
      }
      if (e.ctrlKey && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        animCtrl.pause();
        treeMgr.redo();
        return;
      }

      if (activeView === 'presentation' && presMode) {
        if (e.key === 'ArrowRight') { e.preventDefault(); presMode.goSlide(presMode.slideIdx + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); presMode.goSlide(presMode.slideIdx - 1); }
        else if (e.key === 'Escape') { presMode.stop(); switchView('visualizer'); }
        return;
      }

      if (activeView !== 'visualizer') return;

      if (e.code === 'Space') { e.preventDefault(); animCtrl.togglePlay(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); animCtrl.nextStep(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); animCtrl.prevStep(); }
      else if (e.key === 'r' || e.key === 'R') { animCtrl.reset(); }
      else if (e.key === 'f' || e.key === 'F') { document.getElementById('ttv-fullscreen-btn').click(); }
    });

    // Initial Boot
    populateAlgorithmSelect();
    populateExampleSelect();
    updateSelectedBadge();
    updateHistoryUI();
    rebuildTraversalSteps();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }

})(typeof window !== 'undefined' ? window : globalThis);
