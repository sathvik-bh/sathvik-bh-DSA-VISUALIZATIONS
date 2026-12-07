/**
 * Fast & Slow Pointer Laboratory + Floyd's Tortoise and Hare Cycle Detection Studio
 * Runs in an isolated diagnostic Singly Linked List workspace so accidental cycles never corrupt main lists.
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};

  /**
   * Diagnostic SLL wrapper supporting intentional accidental cycles for Floyd's algorithm.
   */
  class FloydDiagnosticEngine {
    constructor(values = [10, 20, 30, 40, 50, 60], entryPos = 3) {
      this.list = new LLV.SinglyLinkedList(values);
      this.cycleEntryId = null;
      if (entryPos >= 1 && entryPos <= values.length) {
        this.createCycleAt(entryPos);
      }
    }

    createCycleAt(pos1Based) {
      const ids = this.list.getOrderedIds();
      if (ids.length === 0) return { ok: false, error: 'Cannot create cycle on an empty list.' };
      if (pos1Based < 1 || pos1Based > ids.length) {
        return { ok: false, error: `Cycle entry position must be between 1 and ${ids.length}.` };
      }
      const tailNode = this.list.nodes.get(ids[ids.length - 1]);
      const targetId = ids[pos1Based - 1];
      tailNode.nextId = targetId;
      this.cycleEntryId = targetId;
      return { ok: true, entryId: targetId, entryPos: pos1Based };
    }

    removeCycleDirect() {
      if (!this.list.headId) return;
      const seen = new Set();
      let currId = this.list.headId;
      let prevId = null;
      while (currId !== null && !seen.has(currId)) {
        seen.add(currId);
        prevId = currId;
        currId = this.list.nodes.get(currId).nextId;
      }
      if (currId !== null && prevId !== null) {
        // Find node whose next points to entry
        const entryId = currId;
        let ptr = entryId;
        while (this.list.nodes.get(ptr).nextId !== entryId) {
          ptr = this.list.nodes.get(ptr).nextId;
        }
        this.list.nodes.get(ptr).nextId = null;
        this.list.tailId = ptr;
      }
      this.cycleEntryId = null;
    }

    _buildSnapshot(cfg) {
      const ordered = [];
      const seen = new Set();
      let c = this.list.headId;
      while (c !== null && !seen.has(c) && this.list.nodes.has(c)) {
        seen.add(c);
        ordered.push({ ...this.list.nodes.get(c), pos: ordered.length + 1, detached: false });
        c = this.list.nodes.get(c).nextId;
      }
      this.list.memory.syncFromNodeMap(this.list.nodes, 'SLL');
      return {
        stepIndex: cfg.stepIndex || 0,
        operation: cfg.operation || 'Floyd Cycle Detection',
        phase: cfg.phase || 'in_progress',
        listType: 'SLL',
        headId: this.list.headId,
        tailId: this.list.tailId,
        nodes: ordered,
        detachedNodes: [],
        pointers: cfg.pointers || {},
        highlights: cfg.highlights || {},
        edgeHighlights: [],
        accidentalCycleToId: this.cycleEntryId,
        memoryBlocks: this.list.memory.snapshotBlocks(),
        recursionStack: [],
        cCodeOp: 'floydCycle',
        cLine: cfg.cLine || 1,
        pseudocode: cfg.pseudocode || '',
        vars: cfg.vars || {},
        explanation: cfg.explanation || '',
        expression: cfg.expression || '',
        metrics: cfg.metrics || { visited: 0, comparisons: 0, pointerUpdates: 0 },
        validation: { valid: !this.cycleEntryId, inProgress: cfg.phase === 'in_progress', errors: this.cycleEntryId ? ['Accidental cycle present in SLL'] : [] }
      };
    }

    runFloydAlgorithm(removeAfterDetect = false) {
      const steps = [];
      const metrics = { visited: 0, comparisons: 0, pointerUpdates: 0 };

      if (!this.list.headId) {
        steps.push(this._buildSnapshot({
          stepIndex: 0, phase: 'complete', cLine: 2,
          explanation: 'List is empty; no cycle exists.'
        }));
        return { ok: true, hasCycle: false, entryPos: null, cycleLength: 0, steps };
      }

      let slowId = this.list.headId;
      let fastId = this.list.headId;
      let meetingId = null;

      steps.push(this._buildSnapshot({
        stepIndex: steps.length,
        pointers: { slow: slowId, fast: fastId },
        highlights: { [slowId]: 'slow' },
        cLine: 2,
        pseudocode: 'slow = head; fast = head;',
        explanation: 'Phase 1: Initialize Tortoise (slow, Cyan, +1 step) and Hare (fast, Orange, +2 steps) at HEAD.',
        metrics: { ...metrics }
      }));

      let guard = 0;
      while (fastId !== null && this.list.nodes.get(fastId).nextId !== null && guard < 120) {
        guard += 1;
        slowId = this.list.nodes.get(slowId).nextId;
        const fastStep1 = this.list.nodes.get(fastId).nextId;
        fastId = fastStep1 ? this.list.nodes.get(fastStep1).nextId : null;
        metrics.visited += 3;
        metrics.comparisons += 1;

        const met = slowId !== null && slowId === fastId;
        const hl = {};
        if (fastId) hl[fastId] = 'fast';
        if (slowId) hl[slowId] = met ? 'found' : 'slow';

        steps.push(this._buildSnapshot({
          stepIndex: steps.length,
          pointers: { slow: slowId, fast: fastId },
          highlights: hl,
          cLine: met ? 6 : 4,
          pseudocode: 'slow = slow->next; fast = fast->next->next;',
          expression: met ? `slow (${this.list.memory.getAddress(slowId)}) == fast` : `slow != fast`,
          explanation: met
            ? `Meeting point found at ${this.list.memory.getAddress(slowId)} (data=${this.list.nodes.get(slowId).data})! Because relative speed is 2 - 1 = 1 node/step, fast must catch slow inside any cycle.`
            : `slow -> ${this.list.memory.getAddress(slowId)} (${this.list.nodes.get(slowId).data}), fast -> ${fastId ? `${this.list.memory.getAddress(fastId)} (${this.list.nodes.get(fastId).data})` : 'NULL'}.`,
          metrics: { ...metrics }
        }));

        if (met) {
          meetingId = slowId;
          break;
        }
      }

      if (!meetingId) {
        steps.push(this._buildSnapshot({
          stepIndex: steps.length,
          phase: 'complete',
          pointers: { slow: slowId },
          cLine: 15,
          explanation: 'fast reached NULL. No cycle detected in this Singly Linked List!',
          metrics: { ...metrics }
        }));
        return { ok: true, hasCycle: false, entryPos: null, cycleLength: 0, steps };
      }

      // Phase 2: Measure cycle length
      let len = 1;
      let probeId = this.list.nodes.get(meetingId).nextId;
      while (probeId !== meetingId && len < 100) {
        probeId = this.list.nodes.get(probeId).nextId;
        len += 1;
        metrics.visited += 1;
      }

      // Phase 3: Reset slow to HEAD and move both 1 step at a time
      slowId = this.list.headId;
      steps.push(this._buildSnapshot({
        stepIndex: steps.length,
        pointers: { slow: slowId, fast: fastId },
        highlights: { [slowId]: 'slow', [fastId]: 'fast' },
        cLine: 7,
        pseudocode: 'slow = head; // keep fast at meeting point',
        explanation: `Phase 2: Cycle length = ${len}. Reset slow to HEAD while keeping fast at meeting point (${this.list.memory.getAddress(fastId)}). Mathematical proof: L1 = k*C - L2, so moving both +1 step meets at cycle entry!`,
        vars: { cycleLength: len },
        metrics: { ...metrics }
      }));

      while (slowId !== fastId) {
        slowId = this.list.nodes.get(slowId).nextId;
        fastId = this.list.nodes.get(fastId).nextId;
        metrics.visited += 2;
        metrics.comparisons += 1;
        const foundEntry = slowId === fastId;
        steps.push(this._buildSnapshot({
          stepIndex: steps.length,
          pointers: { slow: slowId, fast: fastId },
          highlights: foundEntry ? { [slowId]: 'found' } : { [slowId]: 'slow', [fastId]: 'fast' },
          cLine: foundEntry ? 11 : 9,
          pseudocode: 'slow = slow->next; fast = fast->next;',
          explanation: foundEntry
            ? `Cycle entry located at ${this.list.memory.getAddress(slowId)} (data=${this.list.nodes.get(slowId).data})! Cycle length = ${len}.`
            : `Both advance 1 step: slow=${this.list.nodes.get(slowId).data}, fast=${this.list.nodes.get(fastId).data}.`,
          vars: { cycleLength: len },
          metrics: { ...metrics }
        }));
      }

      const orderedIds = this.list.getOrderedIds();
      const entryPos = orderedIds.indexOf(slowId) + 1;

      if (removeAfterDetect) {
        let prevCycleId = slowId;
        while (this.list.nodes.get(prevCycleId).nextId !== slowId) {
          prevCycleId = this.list.nodes.get(prevCycleId).nextId;
        }
        this.list.nodes.get(prevCycleId).nextId = null;
        this.list.tailId = prevCycleId;
        this.cycleEntryId = null;
        metrics.pointerUpdates += 1;

        steps.push(this._buildSnapshot({
          stepIndex: steps.length,
          phase: 'complete',
          pointers: { curr: prevCycleId },
          highlights: { [prevCycleId]: 'inserted' },
          cLine: 11,
          pseudocode: 'lastInCycle->next = NULL;',
          explanation: `Cycle removed! Set ${this.list.memory.getAddress(prevCycleId)}->next = NULL. List is now a valid acyclic SLL.`,
          vars: { cycleLength: len, entryPos },
          metrics: { ...metrics }
        }));
      } else {
        steps[steps.length - 1].phase = 'complete';
      }

      return {
        ok: true,
        hasCycle: true,
        meetingId,
        entryId: slowId,
        entryPos,
        cycleLength: len,
        steps
      };
    }
  }

  class FastSlowLab {
    constructor(opts) {
      this.stageEl = opts.stageEl;
      this.controlsEl = opts.controlsEl;
      this.codeEl = opts.codeEl;
      this.statusEl = opts.statusEl;

      this.renderer = new LLV.ListRenderer(this.stageEl, { mode3D: true });
      this.codeViz = new LLV.CCode.CCodeVisualizer(this.codeEl);
      this.anim = new LLV.AnimationController(
        (snap) => this._onSnap(snap),
        (state) => this._onState(state)
      );
      this.floyd = new FloydDiagnosticEngine([10, 20, 30, 40, 50, 60], 3);
      this.linearList = new LLV.SinglyLinkedList([10, 20, 30, 40, 50, 60]);
      this._initUI();
      this._showFloydIdle();
    }

    _initUI() {
      this.controlsEl.innerHTML = `
        <div class="llv-studio-toolbar">
          <div class="llv-field-group">
            <label>Nodes (comma-separated)</label>
            <input id="llv-fs-values" class="llv-input" value="10, 20, 30, 40, 50, 60" />
          </div>
          <div class="llv-field-group">
            <label>Cycle Entry Pos (0 = none)</label>
            <input id="llv-fs-cycle-pos" class="llv-input llv-input-sm" type="number" min="0" max="30" value="3" />
          </div>
          <div class="llv-field-group">
            <label>Nth from End (n)</label>
            <input id="llv-fs-nth" class="llv-input llv-input-sm" type="number" min="1" max="30" value="2" />
          </div>
          <div class="llv-btn-row">
            <button type="button" id="llv-fs-apply-cycle" class="llv-btn llv-btn-secondary">Apply List / Cycle</button>
            <button type="button" id="llv-fs-detect" class="llv-btn llv-btn-primary">Run Floyd's Detect</button>
            <button type="button" id="llv-fs-remove-cycle" class="llv-btn llv-btn-danger">Detect & Remove Cycle</button>
          </div>
        </div>
        <div class="llv-btn-row llv-mt-sm">
          <button type="button" id="llv-fs-mid2" class="llv-btn llv-btn-secondary llv-btn-xs">Find Middle (2nd for Even)</button>
          <button type="button" id="llv-fs-mid1" class="llv-btn llv-btn-secondary llv-btn-xs">Find Middle (1st for Even)</button>
          <button type="button" id="llv-fs-run-nth" class="llv-btn llv-btn-secondary llv-btn-xs">Find Nth from End</button>
          <button type="button" id="llv-fs-pal" class="llv-btn llv-btn-secondary llv-btn-xs">Palindrome Check (Acyclic)</button>
        </div>
        <div class="llv-playback-bar">
          <button type="button" id="llv-fs-prev" class="llv-btn llv-btn-xs">⏮ Prev</button>
          <button type="button" id="llv-fs-play" class="llv-btn llv-btn-xs">▶ Play</button>
          <button type="button" id="llv-fs-next" class="llv-btn llv-btn-xs">Next ⏭</button>
          <button type="button" id="llv-fs-restart" class="llv-btn llv-btn-xs">↺ Restart</button>
          <button type="button" id="llv-fs-finish" class="llv-btn llv-btn-xs">⏭ Finish</button>
          <span id="llv-fs-step-counter" class="llv-step-pill">Step 0 / 0</span>
        </div>
        <div class="llv-compare-callout">
          <strong>Circular List vs Accidental Cycle:</strong>
          <span>A Circular Linked List intentionally connects <code>TAIL->next = HEAD</code>. An accidental cycle in a normal SLL links the tail back to an arbitrary interior node, breaking <code>NULL</code>-terminated loops.</span>
        </div>
      `;

      const getVals = () => LLV.Utils.parseValueList(this.controlsEl.querySelector('#llv-fs-values').value);
      const getCyclePos = () => Number(this.controlsEl.querySelector('#llv-fs-cycle-pos').value || 0);

      this.controlsEl.querySelector('#llv-fs-apply-cycle').addEventListener('click', () => {
        const res = getVals();
        if (!res.ok) { this.statusEl.textContent = res.error; return; }
        const cPos = getCyclePos();
        if (cPos < 0 || cPos > res.values.length) {
          this.statusEl.textContent = `Cycle entry position must be 0 (acyclic) or 1..${res.values.length}.`;
          return;
        }
        this.floyd = new FloydDiagnosticEngine(res.values, cPos);
        this.linearList = new LLV.SinglyLinkedList(res.values);
        this._showFloydIdle();
      });

      this.controlsEl.querySelector('#llv-fs-detect').addEventListener('click', () => {
        const res = getVals();
        if (!res.ok) { this.statusEl.textContent = res.error; return; }
        const cPos = getCyclePos();
        if (cPos < 0 || cPos > res.values.length) {
          this.statusEl.textContent = `Cycle entry position must be 0 or 1..${res.values.length}.`;
          return;
        }
        this.floyd = new FloydDiagnosticEngine(res.values, cPos);
        const trace = this.floyd.runFloydAlgorithm(false);
        this.anim.loadTrace(trace.steps, true);
      });

      this.controlsEl.querySelector('#llv-fs-remove-cycle').addEventListener('click', () => {
        const res = getVals();
        if (!res.ok) { this.statusEl.textContent = res.error; return; }
        const cPos = getCyclePos();
        this.floyd = new FloydDiagnosticEngine(res.values, cPos);
        const trace = this.floyd.runFloydAlgorithm(true);
        this.anim.loadTrace(trace.steps, true);
      });

      this.controlsEl.querySelector('#llv-fs-mid2').addEventListener('click', () => this._runLinear('mid2'));
      this.controlsEl.querySelector('#llv-fs-mid1').addEventListener('click', () => this._runLinear('mid1'));
      this.controlsEl.querySelector('#llv-fs-run-nth').addEventListener('click', () => this._runLinear('nth'));
      this.controlsEl.querySelector('#llv-fs-pal').addEventListener('click', () => this._runLinear('pal'));

      this.controlsEl.querySelector('#llv-fs-prev').addEventListener('click', () => this.anim.prevStep());
      this.controlsEl.querySelector('#llv-fs-play').addEventListener('click', () => this.anim.togglePlay());
      this.controlsEl.querySelector('#llv-fs-next').addEventListener('click', () => this.anim.nextStep());
      this.controlsEl.querySelector('#llv-fs-restart').addEventListener('click', () => this.anim.restart());
      this.controlsEl.querySelector('#llv-fs-finish').addEventListener('click', () => this.anim.finish());
    }

    _runLinear(mode) {
      const res = LLV.Utils.parseValueList(this.controlsEl.querySelector('#llv-fs-values').value);
      if (!res.ok) { this.statusEl.textContent = res.error; return; }
      this.linearList = new LLV.SinglyLinkedList(res.values);
      let out;
      if (mode === 'mid2') out = this.linearList.findMiddleNode(true);
      else if (mode === 'mid1') out = this.linearList.findMiddleNode(false);
      else if (mode === 'nth') out = this.linearList.findNthFromEnd(this.controlsEl.querySelector('#llv-fs-nth').value);
      else out = this.linearList.checkPalindrome();

      if (!out.ok && out.error) { this.statusEl.textContent = out.error; return; }
      if (out.steps && out.steps.length) this.anim.loadTrace(out.steps, true);
    }

    _showFloydIdle() {
      const snap = this.floyd._buildSnapshot({
        stepIndex: 0,
        phase: 'complete',
        cLine: 1,
        explanation: this.floyd.cycleEntryId
          ? `Diagnostic SLL loaded with an intentional cycle pointing back to ${this.floyd.list.memory.getAddress(this.floyd.cycleEntryId)}. Click "Run Floyd's Detect".`
          : 'Acyclic SLL loaded. Set Cycle Entry Pos > 0 to create a cycle or run Fast/Slow pointer algorithms.'
      });
      this.anim.showIdleSnapshot(snap);
    }

    _onSnap(snap) {
      this.renderer.render(snap);
      this.codeViz.render(snap, 'SLL');
      this.statusEl.textContent = snap.explanation || '';
    }

    _onState(state) {
      const c = this.controlsEl.querySelector('#llv-fs-step-counter');
      const p = this.controlsEl.querySelector('#llv-fs-play');
      if (c) c.textContent = `Step ${state.currentStep} / ${state.totalSteps}`;
      if (p) p.textContent = state.playing ? '⏸ Pause' : '▶ Play';
    }
  }

  LLV.FloydDiagnosticEngine = FloydDiagnosticEngine;
  LLV.FastSlowLab = FastSlowLab;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { FloydDiagnosticEngine, FastSlowLab };
  }
})(typeof window !== 'undefined' ? window : globalThis);
