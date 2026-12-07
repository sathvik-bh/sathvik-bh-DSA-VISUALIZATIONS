/**
 * Main Application Controller (window.LLV.App)
 * Coordinates the 4 independent linked list playgrounds, Undo/Redo, JSON Import/Export,
 * Analytics Dashboard, Keyboard Shortcuts, Theme Switching, and all Studio tabs.
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};

  class AppController {
    constructor() {
      this.activeTab = 'playground';
      this.activeType = 'SLL';
      this.lists = {
        SLL: LLV.createList('SLL', [10, 20, 30]),
        DLL: LLV.createList('DLL', [10, 20, 30]),
        CSLL: LLV.createList('CSLL', [10, 20, 30, 40]),
        CDLL: LLV.createList('CDLL', [10, 20, 30, 40])
      };
      this.undoStacks = { SLL: [], DLL: [], CSLL: [], CDLL: [] };
      this.redoStacks = { SLL: [], DLL: [], CSLL: [], CDLL: [] };
      this.historyLog = [];
      this.studios = {};
      this.showMemoryPanel = true;
      this.showStackPanel = true;
    }

    init() {
      this._cacheDom();
      this.renderer = new LLV.ListRenderer(this.dom.stage, {
        mode3D: true,
        showAddresses: true,
        showPointers: true,
        showPositions: true,
        layout: 'horizontal',
        onNodeClick: (node) => this._onNodeSelected(node)
      });
      this.memViz = new LLV.MemoryVisualizer(this.dom.memoryPanel, this.dom.stackPanel);
      this.codeViz = new LLV.CCode.CCodeVisualizer(this.dom.codePanel);
      this.anim = new LLV.AnimationController(
        (snap) => this._onSnapshot(snap),
        (state) => this._onAnimState(state)
      );

      this._bindNavigation();
      this._bindPlaygroundControls();
      this._bindThemeAndShortcuts();
      this._renderTypeInfo();
      this._renderDownloadableCList();
      this.switchListType('SLL');
    }

    _cacheDom() {
      const $ = (id) => document.getElementById(id);
      this.dom = {
        stage: $('llv-main-stage'),
        memoryPanel: $('llv-memory-panel'),
        stackPanel: $('llv-stack-panel'),
        codePanel: $('llv-code-panel'),
        analyticsPanel: $('llv-analytics-panel'),
        validationBadge: $('llv-validation-badge'),
        statusBanner: $('llv-status-banner'),
        expressionBanner: $('llv-expression-banner'),
        traversalOutput: $('llv-traversal-output'),
        historyList: $('llv-history-list'),
        typeInfoCard: $('llv-type-info-card'),
        cDownloads: $('llv-c-downloads'),
        toast: $('llv-toast'),
        scrubber: $('llv-timeline-scrubber'),
        stepCounter: $('llv-step-counter'),
        playBtn: $('llv-btn-play'),
        selectedNodeBar: $('llv-selected-node-bar'),
        layoutToggleBtn: $('llv-btn-layout-toggle'),
        legendBox: $('llv-legend-box')
      };
    }

    _toast(msg, isError = false) {
      if (!this.dom.toast) return;
      this.dom.toast.textContent = msg;
      this.dom.toast.className = `llv-toast is-visible ${isError ? 'is-error' : 'is-info'}`;
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => {
        this.dom.toast.classList.remove('is-visible');
      }, 3200);
    }

    _bindNavigation() {
      document.querySelectorAll('[data-nav-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tab = btn.getAttribute('data-nav-tab');
          this.switchTab(tab);
        });
      });

      document.querySelectorAll('[data-list-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.anim.isAnimating()) {
            this._toast('Pause or finish animation before switching list type.', true);
            return;
          }
          this.switchListType(btn.getAttribute('data-list-type'));
        });
      });
    }

    switchTab(tabId) {
      this.activeTab = tabId;
      document.querySelectorAll('[data-nav-tab]').forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-nav-tab') === tabId);
      });
      document.querySelectorAll('.llv-view-section').forEach((sec) => {
        sec.classList.toggle('is-active', sec.id === `llv-view-${tabId}`);
      });

      // Lazy-initialize studios when first opened
      if (tabId === 'reversal' && !this.studios.reversal) {
        this.studios.reversal = new LLV.ReversalStudio({
          stageEl: document.getElementById('llv-rev-stage'),
          controlsEl: document.getElementById('llv-rev-controls'),
          stackEl: document.getElementById('llv-rev-stack'),
          codeEl: document.getElementById('llv-rev-code'),
          statusEl: document.getElementById('llv-rev-status')
        });
      } else if (tabId === 'cycle' && !this.studios.cycle) {
        this.studios.cycle = new LLV.FastSlowLab({
          stageEl: document.getElementById('llv-fs-stage'),
          controlsEl: document.getElementById('llv-fs-controls'),
          codeEl: document.getElementById('llv-fs-code'),
          statusEl: document.getElementById('llv-fs-status')
        });
      } else if (tabId === 'sorting' && !this.studios.sorting) {
        this.studios.sorting = new LLV.SortingStudio({
          stageEl: document.getElementById('llv-sort-stage'),
          controlsEl: document.getElementById('llv-sort-controls'),
          stackEl: document.getElementById('llv-sort-stack'),
          codeEl: document.getElementById('llv-sort-code'),
          statusEl: document.getElementById('llv-sort-status')
        });
      } else if (tabId === 'merge' && !this.studios.merge) {
        this.studios.merge = new LLV.MergeStudio({
          controlsEl: document.getElementById('llv-mg-controls'),
          stageAEl: document.getElementById('llv-mg-stage-a'),
          stageBEl: document.getElementById('llv-mg-stage-b'),
          stageResEl: document.getElementById('llv-mg-stage-res'),
          statusEl: document.getElementById('llv-mg-status')
        });
      } else if (tabId === 'polynomial' && !this.studios.polynomial) {
        this.studios.polynomial = new LLV.PolynomialStudio({
          controlsEl: document.getElementById('llv-poly-controls'),
          visualEl: document.getElementById('llv-poly-visual'),
          codeEl: document.getElementById('llv-poly-code'),
          statusEl: document.getElementById('llv-poly-status')
        });
      } else if (tabId === 'comparison' && !this.studios.comparison) {
        this.studios.comparison = new LLV.FourWayComparisonStudio({
          controlsEl: document.getElementById('llv-cmp-controls'),
          gridEl: document.getElementById('llv-cmp-grid')
        });
      } else if (tabId === 'array-vs' && !this.studios.arrayVs) {
        this.studios.arrayVs = new LLV.ArrayVsLinkedListLab({
          controlsEl: document.getElementById('llv-av-controls'),
          visualEl: document.getElementById('llv-av-visual'),
          statusEl: document.getElementById('llv-av-status')
        });
      } else if (tabId === 'complexity' && !this.studios.complexity) {
        this.studios.complexity = new LLV.ComplexityDashboard(document.getElementById('llv-complexity-root'));
      } else if (tabId === 'learning' && !this.studios.learning) {
        this.studios.learning = new LLV.LearningHub(document.getElementById('llv-learning-root'));
      } else if (tabId === 'challenge' && !this.studios.challenge) {
        this.studios.challenge = new LLV.ChallengeArena(document.getElementById('llv-challenge-root'));
      } else if (tabId === 'presentation' && !this.studios.presentation) {
        this.studios.presentation = new LLV.PresentationMode(document.getElementById('llv-presentation-root'));
      }
    }

    getCurrentList() {
      return this.lists[this.activeType];
    }

    switchListType(type) {
      this.activeType = type;
      document.querySelectorAll('[data-list-type]').forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-list-type') === type);
      });

      // Show only valid operations for the selected list type
      const hasPrev = type === 'DLL' || type === 'CDLL';
      const isCircular = type === 'CSLL' || type === 'CDLL';
      const isSLL = type === 'SLL';
      document.querySelectorAll('[data-requires]').forEach((el) => {
        const req = el.getAttribute('data-requires');
        let visible = true;
        if (req === 'prev') visible = hasPrev;
        else if (req === 'circular') visible = isCircular;
        else if (req === 'linear') visible = !isCircular;
        else if (req === 'sll') visible = isSLL;
        el.style.display = visible ? '' : 'none';
      });

      if (this.dom.layoutToggleBtn) {
        this.dom.layoutToggleBtn.style.display = isCircular ? '' : 'none';
        if (!isCircular) this.renderer.setOption('layout', 'horizontal');
      }

      this._renderTypeInfo();
      const bulkEl = document.getElementById('llv-input-bulk');
      if (bulkEl) bulkEl.value = this.getCurrentList().toArray().join(', ');
      this._showCurrentIdleSnapshot(`Switched to ${LLV.LIST_META[type].name} (${type}). State preserved.`);
    }

    _pushUndoState(label) {
      const list = this.getCurrentList();
      this.undoStacks[this.activeType].push(list.exportState());
      if (this.undoStacks[this.activeType].length > 25) {
        this.undoStacks[this.activeType].shift();
      }
      this.redoStacks[this.activeType] = [];
      this._logHistory(label);
    }

    _logHistory(label) {
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      this.historyLog.unshift(`[${time}] (${this.activeType}) ${label}`);
      if (this.historyLog.length > 30) this.historyLog.pop();
      if (this.dom.historyList) {
        this.dom.historyList.innerHTML = this.historyLog.map((h) => `<li>${h}</li>`).join('');
      }
    }

    undo() {
      if (this.anim.isAnimating()) { this._toast('Pause animation before Undo.', true); return; }
      const stack = this.undoStacks[this.activeType];
      if (stack.length === 0) { this._toast('Nothing to undo.', true); return; }
      const list = this.getCurrentList();
      this.redoStacks[this.activeType].push(list.exportState());
      const prev = stack.pop();
      list.importState(prev);
      this._logHistory('Undo');
      this._showCurrentIdleSnapshot('Undid previous mutation.');
    }

    redo() {
      if (this.anim.isAnimating()) { this._toast('Pause animation before Redo.', true); return; }
      const stack = this.redoStacks[this.activeType];
      if (stack.length === 0) { this._toast('Nothing to redo.', true); return; }
      const list = this.getCurrentList();
      this.undoStacks[this.activeType].push(list.exportState());
      const next = stack.pop();
      list.importState(next);
      this._logHistory('Redo');
      this._showCurrentIdleSnapshot('Redid mutation.');
    }

    _runMutation(label, fn) {
      if (this.anim.isAnimating()) {
        this._toast('Mutation locked while animation is playing. Pause or Finish first.', true);
        return;
      }
      const list = this.getCurrentList();
      const backup = list.exportState();
      const res = fn(list);
      if (!res) return;
      if (!res.ok) {
        list.importState(backup);
        this._toast(res.error || 'Operation failed.', true);
        if (res.steps && res.steps.length) {
          this.anim.loadTrace(res.steps, true);
        }
        return;
      }
      this.undoStacks[this.activeType].push(backup);
      if (this.undoStacks[this.activeType].length > 25) this.undoStacks[this.activeType].shift();
      this.redoStacks[this.activeType] = [];
      this._logHistory(label);
      if (res.steps && res.steps.length) {
        this.anim.setInitialSnapshot(res.steps[0]);
        this.anim.loadTrace(res.steps, true);
      } else {
        this._showCurrentIdleSnapshot(label);
      }
    }

    _runReadOnly(label, fn) {
      if (this.anim.isAnimating()) {
        this._toast('Pause or finish current animation first.', true);
        return;
      }
      const list = this.getCurrentList();
      const res = fn(list);
      if (!res) return;
      if (!res.ok && res.error) {
        this._toast(res.error, true);
      }
      this._logHistory(label);
      if (res.steps && res.steps.length) {
        this.anim.setInitialSnapshot(res.steps[0]);
        this.anim.loadTrace(res.steps, true);
      }
    }

    _showCurrentIdleSnapshot(message) {
      const list = this.getCurrentList();
      list._beginTrace('Current State');
      const snap = list._recordStep({
        phase: 'complete',
        cCodeOp: 'display',
        cLine: 1,
        explanation: message || `Ready (${this.activeType}).`
      });
      this.anim.setInitialSnapshot(snap);
      this.anim.showIdleSnapshot(snap);
    }

    _onNodeSelected(node) {
      if (!this.dom.selectedNodeBar) return;
      this.dom.selectedNodeBar.innerHTML = `
        <span>Selected Node: <strong>#${node.pos || '?'}</strong> (${node.address})</span>
        <input id="llv-edit-node-val" type="number" class="llv-input llv-input-xs" value="${node.data}" />
        <button type="button" id="llv-apply-node-edit" class="llv-btn llv-btn-xs llv-btn-primary">Update Value</button>
      `;
      const btn = document.getElementById('llv-apply-node-edit');
      if (btn && node.pos) {
        btn.addEventListener('click', () => {
          const newVal = document.getElementById('llv-edit-node-val').value;
          this._runMutation(`Update #${node.pos} -> ${newVal}`, (l) => l.updateAtPosition(node.pos, newVal));
        });
      }
    }

    _onSnapshot(snap) {
      this.renderer.render(snap);
      this.memViz.render(snap);
      this.codeViz.render(snap, this.activeType);
      this._renderAnalytics(snap);

      if (this.dom.statusBanner) this.dom.statusBanner.textContent = snap.explanation || '';
      if (this.dom.expressionBanner) {
        this.dom.expressionBanner.textContent = snap.expression ? `Expression: ${snap.expression}` : '';
      }
      if (this.dom.traversalOutput) {
        const out = snap.output && snap.output.length
          ? snap.output.join(' → ')
          : snap.nodes.map((n) => n.data).join(' → ') || 'EMPTY';
        this.dom.traversalOutput.textContent = out;
      }

      if (this.dom.validationBadge) {
        const v = snap.validation || { valid: true };
        if (v.inProgress) {
          this.dom.validationBadge.textContent = '⏳ Pointer Reassignment In Progress';
          this.dom.validationBadge.className = 'llv-val-badge is-progress';
        } else if (v.valid) {
          this.dom.validationBadge.textContent = `✓ ${snap.listType} Structure Valid`;
          this.dom.validationBadge.className = 'llv-val-badge is-valid';
        } else {
          this.dom.validationBadge.textContent = `⚠ Invalid: ${(v.errors || []).join('; ')}`;
          this.dom.validationBadge.className = 'llv-val-badge is-invalid';
        }
      }
    }

    _onAnimState(state) {
      if (this.dom.stepCounter) {
        this.dom.stepCounter.textContent = `Step ${state.currentStep} / ${state.totalSteps}`;
      }
      if (this.dom.playBtn) {
        this.dom.playBtn.textContent = state.playing ? '⏸ Pause' : '▶ Play';
      }
      if (this.dom.scrubber) {
        this.dom.scrubber.max = Math.max(0, state.totalSteps - 1);
        this.dom.scrubber.value = Math.max(0, state.index);
      }
      // Disable mutation buttons during active playback
      document.querySelectorAll('.llv-mut-btn').forEach((b) => {
        b.disabled = state.playing;
      });
    }

    _renderAnalytics(snap) {
      if (!this.dom.analyticsPanel || !snap) return;
      const nodes = snap.nodes || [];
      const vals = nodes.map((n) => n.data);
      const minVal = vals.length ? Math.min(...vals) : '—';
      const maxVal = vals.length ? Math.max(...vals) : '—';
      const headNode = nodes.find((n) => n.id === snap.headId);
      const tailNode = nodes.find((n) => n.id === snap.tailId);
      const currId = snap.pointers.curr || snap.pointers.slow || snap.pointers.newNode || null;
      const currNode = nodes.find((n) => n.id === currId);
      const m = snap.metrics || {};
      const cycleStatus = snap.validation && snap.validation.cycleDetected
        ? (snap.listType === 'CSLL' || snap.listType === 'CDLL' ? 'Intended Ring' : 'Cycle Detected!')
        : 'Acyclic';

      const rows = [
        ['List Type', snap.listType],
        ['Total Nodes', nodes.length],
        ['HEAD Value', headNode ? `${headNode.data} (${headNode.address})` : 'NULL'],
        ['TAIL Value', tailNode ? `${tailNode.data} (${tailNode.address})` : 'NULL'],
        ['Current Node', currNode ? `${currNode.data} (${currNode.address})` : '—'],
        ['Current Pos', currNode ? `#${currNode.pos}` : '—'],
        ['Min / Max', `${minVal} / ${maxVal}`],
        ['Nodes Visited', m.visited || 0],
        ['Comparisons', m.comparisons || 0],
        ['Pointer Updates', m.pointerUpdates || 0],
        ['Alloc / Free', `${m.allocations || 0} / ${m.deallocations || 0}`],
        ['Active Blocks', m.activeBlocks !== undefined ? m.activeBlocks : nodes.length],
        ['Est. C Memory (64-bit)', `${m.estimatedBytes || 0} B`],
        ['Recursion Depth', (snap.recursionStack || []).length],
        ['Cycle Status', cycleStatus]
      ];

      this.dom.analyticsPanel.innerHTML = `
        <div class="llv-stat-grid">
          ${rows.map(([k, v]) => `<div class="llv-stat-item"><span>${k}</span><strong>${v}</strong></div>`).join('')}
        </div>
        <div class="llv-muted-note llv-mt-xs">
          Illustrative 64-bit C assumptions: <code>int</code>=4B, ptr=8B, SLL=16B/node, DLL=24B/node (compiler/ABI dependent; not JS memory).
        </div>
      `;
    }

    _renderTypeInfo() {
      if (!this.dom.typeInfoCard) return;
      const meta = LLV.LIST_META[this.activeType];
      this.dom.typeInfoCard.innerHTML = `
        <h4>${meta.name} (${meta.code}) — Structural Reference</h4>
        <p>${meta.definition}</p>
        <p><strong>C Node Structure:</strong> <code>${meta.structure}</code></p>
        <p><strong>Pointer Rules:</strong> ${meta.pointerRelationships}</p>
        <p><strong>Memory:</strong> ${meta.memoryReq}</p>
        <p><strong>Complexity:</strong> ${meta.complexitySummary}</p>
        <p><strong>Applications:</strong> ${meta.applications.join(' · ')}</p>
      `;
    }

    _renderDownloadableCList() {
      if (!this.dom.cDownloads) return;
      const files = Object.keys(LLV.CCode.DOWNLOADABLE_PROGRAMS);
      this.dom.cDownloads.innerHTML = files.map((f) => `
        <button type="button" class="llv-btn llv-btn-xs llv-btn-secondary" data-dl-c="${f}">⬇ ${f}</button>
      `).join('');
      this.dom.cDownloads.querySelectorAll('[data-dl-c]').forEach((btn) => {
        btn.addEventListener('click', () => LLV.CCode.downloadCProgram(btn.getAttribute('data-dl-c')));
      });
    }

    _bindPlaygroundControls() {
      const $ = (id) => document.getElementById(id);
      const valInput = $('llv-input-val');
      const posInput = $('llv-input-pos');
      const targetInput = $('llv-input-target');
      const bulkInput = $('llv-input-bulk');

      // Creation & Examples
      $('llv-btn-create-empty').addEventListener('click', () => {
        this._runMutation('Create Empty List', (l) => {
          l.buildFromArray([]);
          return { ok: true, steps: [] };
        });
      });

      $('llv-btn-create-bulk').addEventListener('click', () => {
        const res = LLV.Utils.parseValueList(bulkInput.value);
        if (!res.ok) { this._toast(res.error, true); return; }
        this._runMutation(`Load [${res.values.join(', ')}]`, (l) => {
          l.buildFromArray(res.values);
          return { ok: true, steps: [] };
        });
      });

      $('llv-btn-generate-rand').addEventListener('click', () => {
        const count = Number($('llv-rand-count').value || 6);
        const min = Number($('llv-rand-min').value || -20);
        const max = Number($('llv-rand-max').value || 99);
        const vals = LLV.Utils.generateRandomValues(count, min, max);
        bulkInput.value = vals.join(', ');
        this._runMutation(`Random List (${vals.length} nodes)`, (l) => {
          l.buildFromArray(vals);
          return { ok: true, steps: [] };
        });
      });

      $('llv-example-select').addEventListener('change', (e) => {
        const key = e.target.value;
        if (!key) return;
        const ex = LLV.Utils.getExamples()[key];
        if (!ex) return;
        bulkInput.value = ex.values.join(', ');
        this._runMutation(`Example: ${ex.label}`, (l) => {
          l.buildFromArray(ex.values);
          return { ok: true, steps: [] };
        });
      });

      $('llv-btn-clear').addEventListener('click', () => {
        this._runMutation('Clear / Destroy List', (l) => l.destroyList());
      });

      $('llv-btn-reset-list').addEventListener('click', () => {
        this._runMutation('Reset to Default [10, 20, 30]', (l) => {
          l.buildFromArray([10, 20, 30]);
          return { ok: true, steps: [] };
        });
      });

      // Operations
      $('llv-op-ins-beg').addEventListener('click', () => this._runMutation(`Insert Begin (${valInput.value})`, (l) => l.insertAtBeginning(valInput.value)));
      $('llv-op-ins-end').addEventListener('click', () => this._runMutation(`Insert End (${valInput.value})`, (l) => l.insertAtEnd(valInput.value)));
      $('llv-op-ins-pos').addEventListener('click', () => this._runMutation(`Insert ${valInput.value} @ #${posInput.value}`, (l) => l.insertAtPosition(valInput.value, posInput.value)));
      $('llv-op-ins-before').addEventListener('click', () => this._runMutation(`Insert ${valInput.value} Before ${targetInput.value}`, (l) => l.insertBeforeValue(valInput.value, targetInput.value)));
      $('llv-op-ins-after').addEventListener('click', () => this._runMutation(`Insert ${valInput.value} After ${targetInput.value}`, (l) => l.insertAfterValue(valInput.value, targetInput.value)));

      $('llv-op-del-beg').addEventListener('click', () => this._runMutation('Delete Beginning', (l) => l.deleteFromBeginning()));
      $('llv-op-del-end').addEventListener('click', () => this._runMutation('Delete End', (l) => l.deleteFromEnd()));
      $('llv-op-del-pos').addEventListener('click', () => this._runMutation(`Delete @ #${posInput.value}`, (l) => l.deleteAtPosition(posInput.value)));
      $('llv-op-del-val').addEventListener('click', () => {
        const delAll = $('llv-del-all-check').checked;
        this._runMutation(`Delete Value ${valInput.value}`, (l) => l.deleteByValue(valInput.value, delAll));
      });
      $('llv-op-update-pos').addEventListener('click', () => this._runMutation(`Update #${posInput.value} -> ${valInput.value}`, (l) => l.updateAtPosition(posInput.value, valInput.value)));

      $('llv-op-search-val').addEventListener('click', () => this._runReadOnly(`Search ${valInput.value}`, (l) => l.searchByValue(valInput.value)));
      $('llv-op-search-pos').addEventListener('click', () => this._runReadOnly(`Access #${posInput.value}`, (l) => l.searchByPosition(posInput.value)));
      $('llv-op-trav-fwd').addEventListener('click', () => this._runReadOnly('Traverse Forward', (l) => l.traverseForward()));
      $('llv-op-trav-bwd').addEventListener('click', () => this._runReadOnly('Traverse Backward', (l) => l.traverseBackward()));
      $('llv-op-search-bwd').addEventListener('click', () => this._runReadOnly(`Search Backward ${valInput.value}`, (l) => l.searchBackward(valInput.value)));
      $('llv-op-min').addEventListener('click', () => this._runReadOnly('Find Minimum', (l) => l.findMinMax('min')));
      $('llv-op-max').addEventListener('click', () => this._runReadOnly('Find Maximum', (l) => l.findMinMax('max')));
      $('llv-op-mid').addEventListener('click', () => this._runReadOnly('Find Middle Node', (l) => l.findMiddleNode(true)));
      $('llv-op-rev-iter').addEventListener('click', () => this._runMutation('Reverse Iterative', (l) => l.reverseIterative()));
      $('llv-op-rev-rec').addEventListener('click', () => this._runMutation('Reverse Recursive', (l) => l.reverseRecursive()));
      $('llv-op-rotate').addEventListener('click', () => this._runMutation('Rotate Ring (+1)', (l) => l.rotate(1)));
      $('llv-op-dedup').addEventListener('click', () => this._runMutation('Remove Duplicates', (l) => l.removeDuplicates()));
      $('llv-op-sort-merge').addEventListener('click', () => this._runMutation('Merge Sort', (l) => l.sortMerge()));

      // Copy traversal output
      $('llv-btn-copy-output').addEventListener('click', () => {
        const txt = this.dom.traversalOutput.textContent || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt);
          this._toast('Copied traversal output to clipboard.');
        }
      });

      // Undo / Redo
      $('llv-btn-undo').addEventListener('click', () => this.undo());
      $('llv-btn-redo').addEventListener('click', () => this.redo());

      // Animation controls
      $('llv-btn-prev').addEventListener('click', () => this.anim.prevStep());
      $('llv-btn-play').addEventListener('click', () => this.anim.togglePlay());
      $('llv-btn-next').addEventListener('click', () => this.anim.nextStep());
      $('llv-btn-restart').addEventListener('click', () => this.anim.restart());
      $('llv-btn-finish').addEventListener('click', () => this.anim.finish());
      $('llv-btn-anim-reset').addEventListener('click', () => this.anim.reset());
      $('llv-speed-select').addEventListener('change', (e) => this.anim.setSpeed(e.target.value));
      this.dom.scrubber.addEventListener('input', (e) => this.anim.jumpTo(e.target.value));

      // View & Canvas Controls
      $('llv-btn-zoom-in').addEventListener('click', () => this.renderer.zoomIn());
      $('llv-btn-zoom-out').addEventListener('click', () => this.renderer.zoomOut());
      $('llv-btn-fit').addEventListener('click', () => this.renderer.fitToScreen());
      $('llv-btn-reset-view').addEventListener('click', () => this.renderer.resetView());
      $('llv-btn-fullscreen').addEventListener('click', () => {
        const card = document.getElementById('llv-stage-card');
        if (!document.fullscreenElement) card.requestFullscreen && card.requestFullscreen();
        else document.exitFullscreen && document.exitFullscreen();
      });

      $('llv-toggle-3d').addEventListener('change', (e) => this.renderer.setOption('mode3D', e.target.checked));
      $('llv-toggle-addr').addEventListener('change', (e) => this.renderer.setOption('showAddresses', e.target.checked));
      $('llv-toggle-ptrs').addEventListener('change', (e) => this.renderer.setOption('showPointers', e.target.checked));
      $('llv-toggle-pos').addEventListener('change', (e) => this.renderer.setOption('showPositions', e.target.checked));
      $('llv-toggle-mem-panel').addEventListener('change', (e) => {
        this.dom.memoryPanel.closest('.llv-panel-card').style.display = e.target.checked ? '' : 'none';
      });
      $('llv-toggle-stack-panel').addEventListener('change', (e) => {
        this.dom.stackPanel.closest('.llv-panel-card').style.display = e.target.checked ? '' : 'none';
      });

      this.dom.layoutToggleBtn.addEventListener('click', () => {
        const nextLayout = this.renderer.options.layout === 'horizontal' ? 'circular' : 'horizontal';
        this.renderer.setOption('layout', nextLayout);
        this.dom.layoutToggleBtn.textContent = nextLayout === 'circular' ? 'Layout: Circular Ring' : 'Layout: Horizontal';
        this.renderer.fitToScreen();
      });

      // Exports & Imports
      $('llv-btn-export-svg').addEventListener('click', () => this.renderer.downloadSVG(`linked-list-${this.activeType.toLowerCase()}.svg`));
      $('llv-btn-export-png').addEventListener('click', () => this.renderer.downloadPNG(`linked-list-${this.activeType.toLowerCase()}.png`));
      $('llv-btn-export-json').addEventListener('click', () => {
        const payload = {
          listType: this.activeType,
          exportedAt: new Date().toISOString(),
          values: this.getCurrentList().toArray()
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `linked-list-${this.activeType.toLowerCase()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });

      const fileInput = $('llv-import-json-file');
      $('llv-btn-import-json').addEventListener('click', () => fileInput.click());
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const res = LLV.Utils.validateImportedJson(reader.result);
          if (!res.ok) {
            this._toast(res.error, true);
            return;
          }
          if (res.listType && res.listType !== this.activeType) {
            this.switchListType(res.listType);
          }
          this._runMutation(`Imported JSON (${res.values.length} nodes)`, (l) => {
            l.buildFromArray(res.values);
            return { ok: true, steps: [] };
          });
          this._toast('JSON imported and validated successfully.');
        };
        reader.readAsText(file);
        fileInput.value = '';
      });
    }

    _bindThemeAndShortcuts() {
      const themeBtn = document.getElementById('llv-btn-theme');
      if (themeBtn) {
        themeBtn.addEventListener('click', () => {
          const isDark = document.body.classList.toggle('llv-theme-dark');
          themeBtn.textContent = isDark ? '☀ Light Mode' : '🌙 Dark Mode';
        });
      }

      document.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) {
          return;
        }
        if (e.code === 'Space' && this.activeTab === 'playground') {
          e.preventDefault();
          this.anim.togglePlay();
        } else if (e.code === 'ArrowRight' && this.activeTab === 'playground') {
          this.anim.nextStep();
        } else if (e.code === 'ArrowLeft' && this.activeTab === 'playground') {
          this.anim.prevStep();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && this.activeTab === 'playground') {
          e.preventDefault();
          this.undo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && this.activeTab === 'playground') {
          e.preventDefault();
          this.redo();
        }
      });
    }
  }

  LLV.AppController = AppController;
  document.addEventListener('DOMContentLoaded', () => {
    const app = new AppController();
    LLV.app = app;
    app.init();
  });
})(typeof window !== 'undefined' ? window : globalThis);
