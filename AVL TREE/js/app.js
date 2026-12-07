/**
 * Main Application Controller
 * ---------------------------
 * Namespace: window.AVLApp.Main
 * Coordinates Playground, Undo/Redo, History, Memory/Stack/C-Code sync,
 * Exports (PNG, SVG, JSON, .C), Keyboard Shortcuts, and Mode Switching.
 */
(function (global) {
  'use strict';

  var AVLApp = global.AVLApp = global.AVLApp || {};

  function $(id) { return document.getElementById(id); }

  var state = {
    root: null,
    undoStack: [],
    redoStack: [],
    history: [],
    lastCounters: { visited: 0, comparisons: 0, primitiveRotations: 0, llCases: 0, rrCases: 0, lrCases: 0, rlCases: 0, recursionDepth: 0 },
    lastTraversal: [],
    selectedNodeVal: null,
    showPseudo: false,
    currentCFn: 'insertNode',
    theme: 'light',
    freedBlock: null
  };

  var mainCanvas = null;
  var mainAnimator = null;
  var studioCtrl = null;
  var labCtrl = null;
  var compareCtrl = null;
  var simulatorCtrl = null;
  var challengeCtrl = null;
  var presentationCtrl = null;

  function showToast(msg, type) {
    var el = $('toast-bar');
    el.textContent = msg;
    el.className = 'avl-toast show ' + (type || 'info');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      el.classList.remove('show');
    }, 4500);
  }

  function pushUndoSnapshot(label) {
    state.undoStack.push({
      root: AVLApp.Engine.cloneTree(state.root),
      counters: Object.assign({}, state.lastCounters),
      label: label
    });
    if (state.undoStack.length > 40) state.undoStack.shift();
    state.redoStack = [];
    updateUndoRedoButtons();
  }

  function addHistory(text) {
    var time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    state.history.unshift({ time: time, text: text });
    if (state.history.length > 50) state.history.pop();
    renderHistory();
  }

  function renderHistory() {
    var ul = $('operation-history-list');
    if (!ul) return;
    if (state.history.length === 0) {
      ul.innerHTML = '<li class="avl-history-item avl-muted">No operations recorded yet.</li>';
      return;
    }
    ul.innerHTML = state.history.map(function (h) {
      return '<li class="avl-history-item"><strong>[' + h.time + ']</strong> ' + h.text + '</li>';
    }).join('');
  }

  function updateUndoRedoButtons() {
    $('btn-undo').disabled = state.undoStack.length === 0 || mainAnimator.isActiveTrace();
    $('btn-redo').disabled = state.redoStack.length === 0 || mainAnimator.isActiveTrace();
  }

  function setMutationLocked(locked) {
    var ids = [
      'btn-insert', 'btn-delete', 'btn-bulk-insert', 'btn-random-tree',
      'btn-load-example', 'btn-clear-tree', 'btn-reset-demo', 'btn-import-json'
    ];
    ids.forEach(function (id) {
      var btn = $(id);
      if (btn) btn.disabled = !!locked;
    });
    updateUndoRedoButtons();
  }

  function renderAnalytics(tree, counters, allowTempImbalance) {
    var m = AVLApp.Engine.computeMetrics(tree, counters || state.lastCounters);
    var grid = $('analytics-grid');
    var tiles = [
      ['Root Value', m.rootValue !== null ? m.rootValue : 'NULL'],
      ['Total Nodes', m.totalNodes],
      ['Total Edges', m.totalEdges],
      ['Leaf Nodes', m.leafNodes],
      ['Internal Nodes', m.internalNodes],
      ['Tree Height', m.treeHeight],
      ['Max Depth', m.maxDepth],
      ['Levels', m.numLevels],
      ['Min Value', m.minValue !== null ? m.minValue : '—'],
      ['Max Value', m.maxValue !== null ? m.maxValue : '—'],
      ['Root BF', m.rootBF > 0 ? '+' + m.rootBF : m.rootBF],
      ['Unbalanced Nodes', m.unbalancedCount],
      ['AVL Valid', m.isValidAVL ? 'YES' : (allowTempImbalance ? 'REBALANCING' : 'NO')],
      ['Nodes Visited', m.visited],
      ['Comparisons', m.comparisons],
      ['Primitive Rotations', m.primitiveRotations],
      ['LL Cases', m.llCases],
      ['RR Cases', m.rrCases],
      ['LR Cases', m.lrCases],
      ['RL Cases', m.rlCases],
      ['Recursion Depth', m.recursionDepth],
      ['Est. C Memory', m.estimatedMemoryBytes + ' B']
    ];

    grid.innerHTML = tiles.map(function (t) {
      return '<div class="avl-stat-tile"><span>' + t[0] + '</span><strong>' + t[1] + '</strong></div>';
    }).join('');

    // Global balance status badge
    var badge = $('global-balance-badge');
    var badgeTxt = $('global-balance-text');
    if (m.isValidAVL) {
      badge.className = 'avl-status-pill valid';
      badgeTxt.textContent = 'AVL Valid | H:' + m.treeHeight + ' | Nodes:' + m.totalNodes;
    } else if (allowTempImbalance) {
      badge.className = 'avl-status-pill unbalanced';
      badgeTxt.textContent = 'Temporary Imbalance (' + m.unbalancedCount + ' node)';
    } else {
      badge.className = 'avl-status-pill unbalanced';
      badgeTxt.textContent = 'Invalid AVL (' + m.unbalancedCount + ' unbalanced)';
    }

    // Validation checklist inline
    $('validation-checklist-inline').innerHTML = m.validation.checklist.map(function (c) {
      return '<span class="avl-val-chip ' + (c.passed ? 'ok' : (allowTempImbalance ? 'ok' : 'err')) + '">' +
        (c.passed ? '✔ ' : '⚠ ') + c.label.split(' ')[0] + ' ' + c.label.split(' ')[1] + '</span>';
    }).join('');
  }

  function renderCCode(fnKey, activeLines, vars) {
    state.currentCFn = fnKey || state.currentCFn || 'insertNode';
    var sel = $('select-c-fn');
    if (sel && sel.value !== state.currentCFn && AVLApp.CCode.FUNCTIONS[state.currentCFn]) {
      sel.value = state.currentCFn;
    }

    var fnObj = AVLApp.CCode.FUNCTIONS[state.currentCFn] || AVLApp.CCode.FUNCTIONS.insertNode;
    $('c-code-container').innerHTML = AVLApp.CCode.renderCodeHTML(state.currentCFn, activeLines || []);
    $('c-complexity-note').textContent = fnObj.complexity;

    var varsBar = $('c-vars-tracker');
    if (vars && Object.keys(vars).length > 0) {
      varsBar.innerHTML = Object.keys(vars).map(function (k) {
        return '<span class="avl-var-pill">' + k + ' = ' + vars[k] + '</span>';
      }).join('');
    } else {
      varsBar.innerHTML = '<span class="avl-muted">Variables appear during algorithm execution.</span>';
    }

    var pseudoEl = $('pseudocode-container');
    pseudoEl.innerHTML = '<strong>Pseudocode (' + fnObj.title + ')</strong><ol>' +
      fnObj.pseudocode.map(function (p) { return '<li>' + p + '</li>'; }).join('') + '</ol>';
  }

  function renderRecursionStack(stackArr) {
    var list = $('recursion-stack-list');
    if (!list) return;
    if (!stackArr || stackArr.length === 0) {
      list.innerHTML = '<li class="avl-stack-frame avl-muted">Call stack empty (idle).</li>';
      return;
    }
    // Show top of stack first
    var rev = stackArr.slice().reverse();
    list.innerHTML = rev.map(function (f, idx) {
      return '<li class="avl-stack-frame' + (idx === 0 ? ' top' : '') + '">' +
        '<div><strong>' + f.fn + '</strong>(node=' + f.nodeVal + ', ' + f.args + ')</div>' +
        '<div class="avl-muted">Depth: ' + (stackArr.length - idx) + ' | Status: ' + f.retVal + '</div>' +
        '</li>';
    }).join('');
  }

  function renderMemoryPanel(tree, memEvent) {
    var banner = $('memory-event-banner');
    var grid = $('memory-blocks-grid');
    if (!grid) return;

    if (memEvent) {
      banner.textContent = '[' + memEvent.type.toUpperCase() + '] ' + memEvent.detail;
      state.freedBlock = memEvent.freedBlock || null;
    } else {
      banner.textContent = 'Simulated heap blocks (' + AVLApp.Engine.countNodes(tree) + ' active nodes × 24 bytes).';
      state.freedBlock = null;
    }

    var blocks = [];
    function collect(n) {
      if (!n) return;
      blocks.push(n);
      collect(n.left);
      collect(n.right);
    }
    collect(tree);

    if (blocks.length === 0 && !state.freedBlock) {
      grid.innerHTML = '<div class="avl-muted">No allocated nodes on heap (root = NULL).</div>';
      return;
    }

    var html = blocks.map(function (n) {
      var cls = '';
      if (memEvent && memEvent.nodeId === n.id) {
        cls = memEvent.type === 'alloc' ? ' alloc' : (memEvent.type === 'ptr' ? ' ptr' : '');
      }
      return '<div class="avl-mem-block' + cls + '">' +
        '<div class="avl-mem-addr">' + n.addr + '</div>' +
        '<div>data: <strong>' + n.data + '</strong></div>' +
        '<div>height: ' + n.height + '</div>' +
        '<div>left*: ' + (n.left ? n.left.addr : 'NULL') + '</div>' +
        '<div>right*: ' + (n.right ? n.right.addr : 'NULL') + '</div>' +
        '</div>';
    }).join('');

    if (state.freedBlock) {
      html += '<div class="avl-mem-block freed">' +
        '<div class="avl-mem-addr">' + state.freedBlock.addr + ' (FREED)</div>' +
        '<div>old data: ' + state.freedBlock.data + '</div>' +
        '<div>free() called</div>' +
        '</div>';
    }

    grid.innerHTML = html;
  }

  function renderTraversalContainers(frame) {
    var outEl = $('traversal-output-container');
    var qEl = $('levelorder-queue-container');
    if (frame && frame.traversalOutput) {
      state.lastTraversal = frame.traversalOutput.slice();
      outEl.innerHTML = frame.traversalOutput.length
        ? frame.traversalOutput.map(function (v) { return '<span class="avl-trav-chip">' + v + '</span>'; }).join('')
        : '<span class="avl-muted">Traversal output: []</span>';
    }
    if (frame && frame.queue) {
      qEl.style.display = 'block';
      qEl.textContent = 'FIFO Queue: [' + (frame.queue.length ? frame.queue.join(', ') : 'empty') + ']';
    } else {
      qEl.style.display = 'none';
    }
  }

  function applyAnimationFrame(frame, idx, total) {
    mainCanvas.render(frame.tree, frame.highlights, idx === 0);
    $('step-explanation-banner').innerHTML = '<strong>' + frame.title + '</strong><span>' + frame.explanation + '</span>';
    $('anim-scrubber').max = Math.max(0, total - 1);
    $('anim-scrubber').value = idx;
    var pct = total > 1 ? Math.round((idx / (total - 1)) * 100) : 100;
    $('anim-progress-text').textContent = 'Step ' + (idx + 1) + ' / ' + total + ' (' + pct + '%)';

    renderAnalytics(frame.tree, frame.counters, frame.allowTemporaryImbalance);
    if (frame.cLines) renderCCode(frame.cLines.fn, frame.cLines.lines, frame.cLines.vars);
    renderRecursionStack(frame.stack);
    renderMemoryPanel(frame.tree, frame.memoryEvent);
    renderTraversalContainers(frame);
  }

  function renderStaticTree(title, subtitle) {
    mainAnimator.clear();
    mainCanvas.render(state.root, state.selectedNodeVal !== null ? { selectedId: (AVLApp.Engine.findNodeByValue(state.root, state.selectedNodeVal) || {}).id } : {}, true);
    $('step-explanation-banner').innerHTML = '<strong>' + (title || 'AVL Workspace') + '</strong><span>' + (subtitle || 'Tree ready for operations.') + '</span>';
    $('anim-scrubber').max = 0;
    $('anim-scrubber').value = 0;
    $('anim-progress-text').textContent = 'Step 0 / 0 (0%)';
    renderAnalytics(state.root, state.lastCounters, false);
    renderRecursionStack([]);
    renderMemoryPanel(state.root, null);
  }

  function inspectNodeInSidebar(node) {
    state.selectedNodeVal = node.data;
    var E = AVLApp.Engine;
    var depth = E.getNodeDepth(state.root, node.data);
    var succ = E.inorderSuccessor(state.root, node.data);
    var pred = E.inorderPredecessor(state.root, node.data);
    var bfStr = node.bf > 0 ? '+' + node.bf : String(node.bf);
    $('selected-node-card').innerHTML = [
      '<strong>Node ' + node.data + '</strong> (' + node.addr + ')<br>',
      'Height (edges): <strong>' + node.height + '</strong> | Depth: <strong>' + depth + '</strong><br>',
      'Left Height: ' + node.lh + ' | Right Height: ' + node.rh + ' | BF: <strong>' + bfStr + '</strong><br>',
      'Inorder Predecessor: ' + (pred !== null ? pred : 'None') + ' | Successor: ' + (succ !== null ? succ : 'None')
    ].join('');
    if (!mainAnimator.isActiveTrace() && mainAnimator.frames.length === 0) {
      mainCanvas.render(state.root, { selectedId: node.id }, true);
    }
  }

  /* ==================== ACTION HANDLERS ==================== */
  function parseIntInput(el) {
    var raw = String(el.value).trim();
    if (!/^-?\d+$/.test(raw)) return null;
    var num = Number(raw);
    if (!Number.isSafeInteger(num)) return null;
    return num;
  }

  function handleInsert() {
    if (mainAnimator.isActiveTrace()) return showToast('Pause or finish current animation first.', 'error');
    var val = parseIntInput($('input-value'));
    if (val === null) return showToast('Please enter a valid integer (supports positive, negative, and zero).', 'error');

    var trace = AVLApp.Engine.insertWithTrace(state.root, val);
    if (trace.duplicate) {
      mainAnimator.load(trace.frames, true);
      showToast('Duplicate value ' + val + ' rejected to preserve strict BST ordering.', 'error');
      return;
    }
    pushUndoSnapshot('Insert ' + val);
    state.root = trace.finalRoot;
    state.lastCounters = trace.counters;
    addHistory('Inserted ' + val + ' (rotations: ' + trace.counters.primitiveRotations + ')');
    mainAnimator.load(trace.frames, true);
  }

  function handleDelete() {
    if (mainAnimator.isActiveTrace()) return showToast('Pause or finish current animation first.', 'error');
    var val = parseIntInput($('input-value'));
    if (val === null) return showToast('Please enter a valid integer to delete.', 'error');
    var strategy = $('select-del-strategy').value;

    var trace = AVLApp.Engine.deleteWithTrace(state.root, val, strategy);
    if (trace.notFound) {
      mainAnimator.load(trace.frames, true);
      showToast('Value ' + val + ' not found in the AVL tree.', 'error');
      return;
    }
    pushUndoSnapshot('Delete ' + val);
    state.root = trace.finalRoot;
    state.lastCounters = trace.counters;
    addHistory('Deleted ' + val + ' via ' + strategy + ' (rotations: ' + trace.counters.primitiveRotations + ')');
    mainAnimator.load(trace.frames, true);
  }

  function handleSearch() {
    if (mainAnimator.isActiveTrace()) return showToast('Pause or finish current animation first.', 'error');
    var val = parseIntInput($('input-value'));
    if (val === null) return showToast('Enter an integer value to search.', 'error');
    var mode = $('select-search-mode').value;
    var trace = AVLApp.Engine.searchWithTrace(state.root, val, mode);
    state.lastCounters.comparisons = trace.comparisons;
    addHistory('Search ' + val + ' (' + mode + '): ' + (trace.found ? 'Found' : 'Not found'));
    mainAnimator.load(trace.frames, true);
  }

  function handleBulkInsert() {
    if (mainAnimator.isActiveTrace()) return showToast('Pause or finish current animation first.', 'error');
    var raw = $('input-bulk').value.trim();
    if (!raw) return showToast('Enter comma-separated integers.', 'error');
    var parts = raw.split(/[\s,]+/).filter(Boolean);
    var values = [];
    for (var i = 0; i < parts.length; i++) {
      if (!/^-?\d+$/.test(parts[i])) {
        return showToast('Invalid token "' + parts[i] + '". Use integers separated by commas.', 'error');
      }
      values.push(Number(parts[i]));
    }
    pushUndoSnapshot('Bulk insert');
    var dupes = [];
    var stats = { comparisons: 0, primitiveRotations: 0, llCases: 0, rrCases: 0, lrCases: 0, rlCases: 0, visited: 0, recursionDepth: 0 };
    values.forEach(function (v) {
      var st = { comparisons: 0, primitiveRotations: 0, llCases: 0, rrCases: 0, lrCases: 0, rlCases: 0, duplicate: false };
      state.root = AVLApp.Engine.insertFast(state.root, v, st);
      if (st.duplicate) dupes.push(v);
      stats.comparisons += st.comparisons;
      stats.primitiveRotations += st.primitiveRotations;
      stats.llCases += st.llCases;
      stats.rrCases += st.rrCases;
      stats.lrCases += st.lrCases;
      stats.rlCases += st.rlCases;
    });
    state.lastCounters = stats;
    addHistory('Bulk inserted [' + values.join(', ') + ']' + (dupes.length ? ' (rejected duplicates: ' + dupes.join(', ') + ')' : ''));
    renderStaticTree('Bulk Build Complete', 'Inserted ' + (values.length - dupes.length) + ' unique keys.' + (dupes.length ? ' Duplicates skipped: ' + dupes.join(', ') : ''));
    if (dupes.length) showToast('Skipped duplicate values: ' + dupes.join(', '), 'info');
    else showToast('Built AVL tree with ' + values.length + ' values.', 'success');
  }

  function handleRandomTree() {
    if (mainAnimator.isActiveTrace()) return showToast('Pause or finish current animation first.', 'error');
    var count = Math.max(1, Math.min(31, Number($('rand-count').value) || 9));
    var min = Number($('rand-min').value);
    var max = Number($('rand-max').value);
    if (!Number.isInteger(min) || !Number.isInteger(max) || min >= max) {
      return showToast('Ensure Min < Max for random tree generation.', 'error');
    }
    if (max - min + 1 < count) {
      return showToast('Range [' + min + ', ' + max + '] is smaller than requested node count ' + count + '.', 'error');
    }
    var set = new Set();
    while (set.size < count) {
      set.add(Math.floor(Math.random() * (max - min + 1)) + min);
    }
    var arr = Array.from(set);
    pushUndoSnapshot('Random tree');
    var built = AVLApp.Engine.buildFromArray(arr);
    state.root = built.root;
    state.lastCounters = Object.assign({ visited: 0, recursionDepth: 0 }, built.stats);
    addHistory('Generated random AVL tree (' + count + ' nodes)');
    renderStaticTree('Random AVL Tree Generated', 'Keys: ' + arr.join(', '));
  }

  function handleLoadExample() {
    if (mainAnimator.isActiveTrace()) return showToast('Pause or finish current animation first.', 'error');
    var key = $('select-example').value;
    var ex = AVLApp.Engine.PREDEFINED_EXAMPLES[key];
    if (!ex) return;
    pushUndoSnapshot('Example: ' + ex.name);
    var built = AVLApp.Engine.buildFromArray(ex.initial);
    state.root = built.root;
    state.lastCounters = Object.assign({ visited: 0, recursionDepth: 0 }, built.stats);

    if (ex.pendingOp) {
      var trace = ex.pendingOp.type === 'insert'
        ? AVLApp.Engine.insertWithTrace(state.root, ex.pendingOp.value)
        : AVLApp.Engine.deleteWithTrace(state.root, ex.pendingOp.value, $('select-del-strategy').value);
      state.root = trace.finalRoot;
      state.lastCounters = trace.counters;
      addHistory('Example "' + ex.name + '" executed');
      mainAnimator.load(trace.frames, true);
      showToast(ex.description, 'info');
    } else {
      addHistory('Loaded "' + ex.name + '"');
      renderStaticTree(ex.name, ex.description);
    }
  }

  function handleUndo() {
    if (state.undoStack.length === 0 || mainAnimator.isActiveTrace()) return;
    state.redoStack.push({
      root: AVLApp.Engine.cloneTree(state.root),
      counters: Object.assign({}, state.lastCounters),
      label: 'Redo'
    });
    var prev = state.undoStack.pop();
    state.root = prev.root;
    state.lastCounters = prev.counters;
    updateUndoRedoButtons();
    addHistory('Undid: ' + prev.label);
    renderStaticTree('Undo Restored', 'Reverted before "' + prev.label + '".');
  }

  function handleRedo() {
    if (state.redoStack.length === 0 || mainAnimator.isActiveTrace()) return;
    state.undoStack.push({
      root: AVLApp.Engine.cloneTree(state.root),
      counters: Object.assign({}, state.lastCounters),
      label: 'Undo'
    });
    var next = state.redoStack.pop();
    state.root = next.root;
    state.lastCounters = next.counters;
    updateUndoRedoButtons();
    addHistory('Redid action');
    renderStaticTree('Redo Applied', 'Restored next tree state.');
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  function initTabs() {
    document.querySelectorAll('.avl-nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-tab');
        document.querySelectorAll('.avl-nav-btn').forEach(function (b) {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        document.querySelectorAll('.avl-tab-panel').forEach(function (p) { p.classList.remove('active'); });
        $('tab-' + target).classList.add('active');

        if (target === 'studio' && !studioCtrl) {
          studioCtrl = new AVLApp.RotationStudio.RotationStudioController($('rotation-studio-root'));
        } else if (target === 'lab') {
          if (!labCtrl) labCtrl = new AVLApp.Modes.BalanceLabMode($('balance-lab-root'), function () { return state.root; });
          else labCtrl.refresh();
        } else if (target === 'compare' && !compareCtrl) {
          compareCtrl = new AVLApp.Modes.ComparisonMode($('comparison-root'));
        } else if (target === 'simulator' && !simulatorCtrl) {
          simulatorCtrl = new AVLApp.Modes.RotationSimulatorMode($('simulator-root'));
        } else if (target === 'challenge' && !challengeCtrl) {
          challengeCtrl = new AVLApp.Modes.ChallengeArenaMode($('challenge-root'));
        } else if (target === 'learn') {
          AVLApp.Modes.renderLearningAndComplexity($('learning-fundamentals-root'), $('complexity-dashboard-root'));
        }
      });
    });

    document.querySelectorAll('.avl-side-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-sidetab');
        document.querySelectorAll('.avl-side-tab').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        document.querySelectorAll('.avl-side-pane').forEach(function (p) { p.classList.remove('active'); });
        $('sidetab-' + target).classList.add('active');
      });
    });
  }

  function init() {
    mainCanvas = new AVLApp.Renderer.TreeCanvas($('main-tree-canvas'), {
      mode3D: true,
      showLabels: true,
      onNodeClick: inspectNodeInSidebar
    });

    mainAnimator = new AVLApp.Animator.AnimationController({
      onFrame: applyAnimationFrame,
      onStateChange: function (st) {
        $('anim-play').textContent = st.playing ? '⏸ Pause' : '▶ Play';
        setMutationLocked(st.playing);
      },
      onComplete: function () {
        setMutationLocked(false);
        renderAnalytics(state.root, state.lastCounters, false);
      }
    });

    initTabs();

    // Primary Operations
    $('btn-insert').addEventListener('click', handleInsert);
    $('btn-delete').addEventListener('click', handleDelete);
    $('btn-search').addEventListener('click', handleSearch);
    $('btn-bulk-insert').addEventListener('click', handleBulkInsert);
    $('btn-random-tree').addEventListener('click', handleRandomTree);
    $('btn-load-example').addEventListener('click', handleLoadExample);
    $('btn-undo').addEventListener('click', handleUndo);
    $('btn-redo').addEventListener('click', handleRedo);

    $('btn-clear-tree').addEventListener('click', function () {
      if (mainAnimator.isActiveTrace()) return;
      pushUndoSnapshot('Clear tree');
      state.root = null;
      addHistory('Cleared tree');
      renderStaticTree('Tree Cleared', 'Root is now NULL (height = -1).');
    });

    $('btn-reset-demo').addEventListener('click', function () {
      if (mainAnimator.isActiveTrace()) mainAnimator.pause();
      pushUndoSnapshot('Reset default tree');
      var built = AVLApp.Engine.buildFromArray([40, 20, 60, 10, 30, 50, 70]);
      state.root = built.root;
      state.lastCounters = Object.assign({ visited: 0, recursionDepth: 0 }, built.stats);
      addHistory('Reset to balanced 7-node AVL tree');
      renderStaticTree('Balanced 7-Node AVL Tree', 'Heights and Balance Factors verified.');
    });

    // Canvas & Display Controls
    $('btn-zoom-in').addEventListener('click', function () { mainCanvas.zoomIn(); });
    $('btn-zoom-out').addEventListener('click', function () { mainCanvas.zoomOut(); });
    $('btn-fit').addEventListener('click', function () { mainCanvas.fitToScreen(); });
    $('btn-reset-view').addEventListener('click', function () { mainCanvas.resetView(); });
    $('btn-fullscreen').addEventListener('click', function () {
      var card = $('canvas-card');
      if (!document.fullscreenElement) {
        if (card.requestFullscreen) card.requestFullscreen().catch(function () {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    });

    $('toggle-3d').addEventListener('change', function (e) {
      mainCanvas.setMode3D(e.target.checked);
      if (studioCtrl) studioCtrl.setMode3D(e.target.checked);
    });
    $('toggle-labels').addEventListener('change', function (e) { mainCanvas.setShowLabels(e.target.checked); });
    $('toggle-memory-panel').addEventListener('change', function (e) {
      $('memory-panel-content').style.display = e.target.checked ? 'block' : 'none';
    });
    $('toggle-stack-panel').addEventListener('change', function (e) {
      $('recursion-stack-section').style.display = e.target.checked ? 'block' : 'none';
    });

    // Playback Controls
    $('anim-restart').addEventListener('click', function () { mainAnimator.restart(); });
    $('anim-prev').addEventListener('click', function () { mainAnimator.prevStep(); });
    $('anim-play').addEventListener('click', function () { mainAnimator.togglePlay(); });
    $('anim-next').addEventListener('click', function () { mainAnimator.nextStep(); });
    $('anim-finish').addEventListener('click', function () { mainAnimator.finish(); });
    $('anim-reset').addEventListener('click', function () {
      renderStaticTree('Visualization Reset', 'Animation cleared; displaying current AVL tree.');
    });
    $('anim-scrubber').addEventListener('input', function (e) { mainAnimator.seekTo(Number(e.target.value)); });
    $('anim-speed').addEventListener('change', function (e) {
      var sp = Number(e.target.value);
      mainAnimator.setSpeed(sp);
      mainCanvas.setAnimationSpeed(sp);
    });

    // Traversals
    document.querySelectorAll('[data-trav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (mainAnimator.isActiveTrace()) return;
        var order = btn.getAttribute('data-trav');
        var tr = AVLApp.Engine.traverseWithTrace(state.root, order);
        addHistory('Executed ' + order + ' traversal');
        mainAnimator.load(tr.frames, true);
      });
    });

    $('btn-trav-compare').addEventListener('click', function () {
      var E = AVLApp.Engine;
      var ino = E.inorder(state.root).join(', ');
      var pre = E.preorder(state.root).join(', ');
      var pos = E.postorder(state.root).join(', ');
      var lvl = E.levelorder(state.root).join(', ');
      $('traversal-output-container').innerHTML = [
        '<div class="avl-trav-compare-grid">',
        '<div><strong>Inorder (Sorted):</strong> [' + ino + ']</div>',
        '<div><strong>Preorder:</strong> [' + pre + ']</div>',
        '<div><strong>Postorder:</strong> [' + pos + ']</div>',
        '<div><strong>Level-Order:</strong> [' + lvl + ']</div>',
        '</div>'
      ].join('');
    });

    $('btn-copy-trav').addEventListener('click', function () {
      var txt = state.lastTraversal.length ? state.lastTraversal.join(', ') : AVLApp.Engine.inorder(state.root).join(', ');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { showToast('Copied traversal: [' + txt + ']', 'success'); });
      } else {
        showToast('Traversal: [' + txt + ']', 'info');
      }
    });

    // C Code Controls
    $('select-c-fn').addEventListener('change', function (e) { renderCCode(e.target.value, []); });
    $('btn-toggle-pseudo').addEventListener('click', function () {
      state.showPseudo = !state.showPseudo;
      $('pseudocode-container').style.display = state.showPseudo ? 'block' : 'none';
    });
    $('btn-copy-code').addEventListener('click', function () {
      var fnObj = AVLApp.CCode.FUNCTIONS[state.currentCFn] || AVLApp.CCode.FUNCTIONS.insertNode;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(fnObj.lines.join('\n')).then(function () {
          showToast('Copied ' + fnObj.title + ' C code!', 'success');
        });
      }
    });
    $('btn-download-full-c').addEventListener('click', function () {
      downloadFile('avl_tree.c', AVLApp.CCode.getCompleteCProgram(), 'text/x-c');
      showToast('Downloaded complete compilable avl_tree.c', 'success');
    });

    // Queries
    $('q-min').addEventListener('click', function () {
      var m = AVLApp.Engine.findMinNode(state.root);
      $('query-result-box').textContent = m ? 'Minimum element: ' + m.data + ' (height ' + m.height + ')' : 'Tree is empty.';
    });
    $('q-max').addEventListener('click', function () {
      var m = AVLApp.Engine.findMaxNode(state.root);
      $('query-result-box').textContent = m ? 'Maximum element: ' + m.data + ' (height ' + m.height + ')' : 'Tree is empty.';
    });
    $('q-validate').addEventListener('click', function () {
      var v = AVLApp.Engine.validateAVL(state.root);
      $('query-result-box').innerHTML = '<strong>AVL Validation: ' + (v.isValidAVL ? 'VALID ✔' : 'INVALID ✘') + '</strong><br>' +
        v.checklist.map(function (c) { return (c.passed ? '✔ ' : '✘ ') + c.label; }).join('<br>');
    });
    $('q-depth').addEventListener('click', function () {
      var k = parseIntInput($('q-val-a'));
      if (k === null) return;
      var d = AVLApp.Engine.getNodeDepth(state.root, k);
      $('query-result-box').textContent = d >= 0 ? 'Depth of ' + k + ' = ' + d + ' edges from root.' : k + ' not found.';
    });
    $('q-succ').addEventListener('click', function () {
      var k = parseIntInput($('q-val-a'));
      if (k === null) return;
      var s = AVLApp.Engine.inorderSuccessor(state.root, k);
      $('query-result-box').textContent = s !== null ? 'Inorder Successor of ' + k + ' = ' + s : 'No inorder successor for ' + k + '.';
    });
    $('q-pred').addEventListener('click', function () {
      var k = parseIntInput($('q-val-a'));
      if (k === null) return;
      var p = AVLApp.Engine.inorderPredecessor(state.root, k);
      $('query-result-box').textContent = p !== null ? 'Inorder Predecessor of ' + k + ' = ' + p : 'No inorder predecessor for ' + k + '.';
    });
    $('q-kth-small').addEventListener('click', function () {
      var k = Number($('q-k').value);
      var r = AVLApp.Engine.kthSmallest(state.root, k);
      $('query-result-box').textContent = r !== null ? k + 'th smallest element = ' + r : 'Invalid k or tree too small.';
    });
    $('q-kth-large').addEventListener('click', function () {
      var k = Number($('q-k').value);
      var r = AVLApp.Engine.kthLargest(state.root, k);
      $('query-result-box').textContent = r !== null ? k + 'th largest element = ' + r : 'Invalid k or tree too small.';
    });
    $('q-lca').addEventListener('click', function () {
      var a = parseIntInput($('q-lca-a'));
      var b = parseIntInput($('q-lca-b'));
      if (a === null || b === null) return;
      var lca = AVLApp.Engine.lowestCommonAncestor(state.root, a, b);
      $('query-result-box').textContent = lca !== null ? 'LCA(' + a + ', ' + b + ') = ' + lca : 'Both keys must exist in the tree.';
    });
    $('q-range').addEventListener('click', function () {
      var a = parseIntInput($('q-lca-a'));
      var b = parseIntInput($('q-lca-b'));
      if (a === null || b === null) return;
      var lo = Math.min(a, b), hi = Math.max(a, b);
      var res = AVLApp.Engine.rangeSearch(state.root, lo, hi);
      $('query-result-box').textContent = 'Range [' + lo + ', ' + hi + ']: [' + res.join(', ') + ']';
    });

    // Exports & JSON Modal
    $('btn-export-svg').addEventListener('click', function () {
      downloadFile('avl-tree.svg', mainCanvas.getExportSVGString(), 'image/svg+xml;charset=utf-8');
      showToast('Exported SVG diagram.', 'success');
    });
    $('btn-export-png').addEventListener('click', function () {
      mainCanvas.exportPNGDataURL(function (dataUrl) {
        var a = document.createElement('a');
        a.href = dataUrl;
        a.download = 'avl-tree.png';
        a.click();
        showToast('Exported PNG image.', 'success');
      });
    });

    function openJsonModal(populateExport) {
      $('json-modal-error').style.display = 'none';
      if (populateExport) {
        $('json-textarea').value = AVLApp.Engine.exportTreeJSON(state.root);
      }
      $('json-modal').classList.add('open');
    }
    $('btn-export-json').addEventListener('click', function () { openJsonModal(true); });
    $('btn-import-json').addEventListener('click', function () { openJsonModal(true); });
    $('json-modal-close').addEventListener('click', function () { $('json-modal').classList.remove('open'); });
    $('json-download-file').addEventListener('click', function () {
      downloadFile('avl-tree.json', AVLApp.Engine.exportTreeJSON(state.root), 'application/json');
    });
    $('json-choose-file').addEventListener('click', function () { $('file-import-json').click(); });
    $('file-import-json').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) { $('json-textarea').value = ev.target.result; };
      reader.readAsText(file);
    });
    $('json-apply-import').addEventListener('click', function () {
      var res = AVLApp.Engine.importTreeJSON($('json-textarea').value);
      var errBox = $('json-modal-error');
      if (!res.ok) {
        errBox.textContent = res.error;
        errBox.style.display = 'block';
        return;
      }
      pushUndoSnapshot('Import JSON');
      state.root = res.root;
      $('json-modal').classList.remove('open');
      addHistory('Imported validated AVL tree JSON');
      renderStaticTree('JSON Imported & Validated', 'All BST, height, and balance checks passed.');
      showToast('AVL Tree imported successfully!', 'success');
    });

    // Theme & Presentation Mode
    $('btn-theme-toggle').addEventListener('click', function () {
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', state.theme);
      $('btn-theme-toggle').textContent = state.theme === 'light' ? 'Dark Theme' : 'Light Theme';
    });

    $('btn-presentation').addEventListener('click', function () {
      if (!presentationCtrl) {
        presentationCtrl = new AVLApp.Modes.PresentationMode($('presentation-overlay'));
      }
      presentationCtrl.open();
    });

    // Keyboard Shortcuts
    global.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
        if (e.key === 'Enter' && e.target.id === 'input-value') handleInsert();
        return;
      }
      if ($('presentation-overlay').classList.contains('open')) {
        if (e.key === 'ArrowRight') presentationCtrl.go(presentationCtrl.slideIdx + 1);
        else if (e.key === 'ArrowLeft') presentationCtrl.go(presentationCtrl.slideIdx - 1);
        else if (e.key === 'Escape') presentationCtrl.close();
        return;
      }
      if (e.code === 'Space') { e.preventDefault(); mainAnimator.togglePlay(); }
      else if (e.key === 'ArrowRight') mainAnimator.nextStep();
      else if (e.key === 'ArrowLeft') mainAnimator.prevStep();
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); handleUndo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); handleRedo(); }
    });

    // Initialize default balanced 7-node tree
    var initial = AVLApp.Engine.buildFromArray([40, 20, 60, 10, 30, 50, 70]);
    state.root = initial.root;
    state.lastCounters = Object.assign({ visited: 0, recursionDepth: 0 }, initial.stats);
    renderCCode('insertNode', []);
    renderHistory();
    renderStaticTree('Balanced 7-Node AVL Tree', 'Try inserting 25, deleting 60, or loading any rotation example above.');
  }

  document.addEventListener('DOMContentLoaded', init);

  AVLApp.Main = {
    getState: function () { return state; }
  };
})(window);
