/**
 * Reversal Studio — Dedicated Interactive Studio for SLL (Iterative & Recursive),
 * DLL (prev/next swap), CSLL, and CDLL Reversal.
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};

  class ReversalStudio {
    constructor(opts) {
      this.stageEl = opts.stageEl;
      this.controlsEl = opts.controlsEl;
      this.stackEl = opts.stackEl;
      this.codeEl = opts.codeEl;
      this.statusEl = opts.statusEl;

      this.listType = 'SLL';
      this.mode = 'iterative'; // 'iterative' | 'recursive' (for SLL)
      this.list = LLV.createList('SLL', [10, 20, 30, 40, 50]);
      this.renderer = new LLV.ListRenderer(this.stageEl, { mode3D: true });
      this.codeViz = new LLV.CCode.CCodeVisualizer(this.codeEl);
      this.anim = new LLV.AnimationController(
        (snap) => this._onSnapshot(snap),
        (state) => this._updatePlaybackUI(state)
      );
      this._initUI();
      this._showIdle();
    }

    _initUI() {
      this.controlsEl.innerHTML = `
        <div class="llv-studio-toolbar">
          <div class="llv-field-group">
            <label>List Type</label>
            <select id="llv-rev-type" class="llv-input">
              <option value="SLL">Singly Linked List (SLL)</option>
              <option value="DLL">Doubly Linked List (DLL)</option>
              <option value="CSLL">Circular Singly (CSLL)</option>
              <option value="CDLL">Circular Doubly (CDLL)</option>
            </select>
          </div>
          <div class="llv-field-group">
            <label>Algorithm</label>
            <select id="llv-rev-algo" class="llv-input">
              <option value="iterative">Iterative (Pointer Reassignment)</option>
              <option value="recursive">Recursive (SLL Call Stack)</option>
            </select>
          </div>
          <div class="llv-field-group">
            <label>Values (comma-separated)</label>
            <input id="llv-rev-values" class="llv-input" value="10, 20, 30, 40, 50" />
          </div>
          <div class="llv-btn-row">
            <button type="button" id="llv-rev-load" class="llv-btn llv-btn-secondary">Load List</button>
            <button type="button" id="llv-rev-run" class="llv-btn llv-btn-primary">Run Reversal</button>
          </div>
        </div>
        <div class="llv-playback-bar">
          <button type="button" id="llv-rev-prev" class="llv-btn llv-btn-xs">⏮ Prev</button>
          <button type="button" id="llv-rev-play" class="llv-btn llv-btn-xs">▶ Play</button>
          <button type="button" id="llv-rev-next" class="llv-btn llv-btn-xs">Next ⏭</button>
          <button type="button" id="llv-rev-restart" class="llv-btn llv-btn-xs">↺ Restart</button>
          <button type="button" id="llv-rev-finish" class="llv-btn llv-btn-xs">⏭ Finish</button>
          <select id="llv-rev-speed" class="llv-input llv-input-xs">
            <option value="0.5">0.5x</option>
            <option value="1" selected>1x</option>
            <option value="1.5">1.5x</option>
            <option value="2">2x</option>
          </select>
          <span id="llv-rev-step-counter" class="llv-step-pill">Step 0 / 0</span>
        </div>
        <div class="llv-compare-callout">
          <strong>Iterative vs Recursive Reversal:</strong>
          <span>Iterative uses <code>O(1)</code> auxiliary space with <code>prev / curr / next</code> pointers. Recursive SLL uses <code>O(n)</code> call stack space and rewires <code>head->next->next = head</code> while unwinding.</span>
        </div>
      `;

      const typeSel = this.controlsEl.querySelector('#llv-rev-type');
      const algoSel = this.controlsEl.querySelector('#llv-rev-algo');
      const valInput = this.controlsEl.querySelector('#llv-rev-values');

      typeSel.addEventListener('change', () => {
        this.listType = typeSel.value;
        const recOpt = algoSel.querySelector('option[value="recursive"]');
        if (recOpt) recOpt.disabled = this.listType !== 'SLL';
        if (this.listType !== 'SLL') algoSel.value = 'iterative';
        this.loadFromInput();
      });

      this.controlsEl.querySelector('#llv-rev-load').addEventListener('click', () => this.loadFromInput());
      this.controlsEl.querySelector('#llv-rev-run').addEventListener('click', () => this.runReversal());
      this.controlsEl.querySelector('#llv-rev-prev').addEventListener('click', () => this.anim.prevStep());
      this.controlsEl.querySelector('#llv-rev-play').addEventListener('click', () => this.anim.togglePlay());
      this.controlsEl.querySelector('#llv-rev-next').addEventListener('click', () => this.anim.nextStep());
      this.controlsEl.querySelector('#llv-rev-restart').addEventListener('click', () => this.anim.restart());
      this.controlsEl.querySelector('#llv-rev-finish').addEventListener('click', () => this.anim.finish());
      this.controlsEl.querySelector('#llv-rev-speed').addEventListener('change', (e) => this.anim.setSpeed(e.target.value));
      this._valInput = valInput;
      this._algoSel = algoSel;
    }

    loadFromInput() {
      this.anim.pause();
      const parsed = LLV.Utils.parseValueList(this._valInput.value);
      if (!parsed.ok) {
        this.statusEl.textContent = parsed.error;
        return;
      }
      this.list = LLV.createList(this.listType, parsed.values);
      this._showIdle();
    }

    runReversal() {
      this.anim.pause();
      const parsed = LLV.Utils.parseValueList(this._valInput.value);
      if (!parsed.ok) {
        this.statusEl.textContent = parsed.error;
        return;
      }
      this.list = LLV.createList(this.listType, parsed.values);
      const useRec = this.listType === 'SLL' && this._algoSel.value === 'recursive';
      const res = useRec ? this.list.reverseRecursive() : this.list.reverseIterative();
      if (res.steps && res.steps.length) {
        this.anim.loadTrace(res.steps, true);
      }
    }

    _showIdle() {
      this.list._beginTrace('Ready for Reversal');
      const snap = this.list._recordStep({
        phase: 'complete',
        cCodeOp: 'reverseIter',
        cLine: 1,
        explanation: `Loaded ${this.listType} [${this.list.toArray().join(', ')}]. Click "Run Reversal" to animate pointer rewiring.`
      });
      this.anim.showIdleSnapshot(snap);
    }

    _onSnapshot(snap) {
      this.renderer.render(snap);
      this.codeViz.render(snap, this.listType);
      this.statusEl.textContent = snap.explanation || '';
      if (this.stackEl) {
        const memViz = new LLV.MemoryVisualizer(null, this.stackEl);
        memViz.render(snap);
      }
    }

    _updatePlaybackUI(state) {
      const counter = this.controlsEl.querySelector('#llv-rev-step-counter');
      const playBtn = this.controlsEl.querySelector('#llv-rev-play');
      if (counter) counter.textContent = `Step ${state.currentStep} / ${state.totalSteps}`;
      if (playBtn) playBtn.textContent = state.playing ? '⏸ Pause' : '▶ Play';
    }
  }

  LLV.ReversalStudio = ReversalStudio;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReversalStudio;
  }
})(typeof window !== 'undefined' ? window : globalThis);
