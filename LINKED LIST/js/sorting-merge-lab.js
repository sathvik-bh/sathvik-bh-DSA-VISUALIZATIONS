/**
 * Linked List Sorting Studio + Merge & Concatenation Studio
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};

  class SortingStudio {
    constructor(opts) {
      this.stageEl = opts.stageEl;
      this.controlsEl = opts.controlsEl;
      this.stackEl = opts.stackEl;
      this.codeEl = opts.codeEl;
      this.statusEl = opts.statusEl;

      this.list = new LLV.SinglyLinkedList([42, 15, 30, 8, 25, 19]);
      this.renderer = new LLV.ListRenderer(this.stageEl, { mode3D: true });
      this.codeViz = new LLV.CCode.CCodeVisualizer(this.codeEl);
      this.anim = new LLV.AnimationController(
        (snap) => this._onSnap(snap),
        (state) => this._onState(state)
      );
      this._initUI();
      this._showIdle();
    }

    _initUI() {
      this.controlsEl.innerHTML = `
        <div class="llv-studio-toolbar">
          <div class="llv-field-group">
            <label>Values</label>
            <input id="llv-sort-values" class="llv-input" value="42, 15, 30, 8, 25, 19" />
          </div>
          <div class="llv-field-group">
            <label>Sorting Algorithm</label>
            <select id="llv-sort-algo" class="llv-input">
              <option value="bubble">Bubble Sort (Data Swapping — O(n²), O(1) space)</option>
              <option value="insertion">Insertion Sort (Pointer Relinking — O(n²), O(1) space)</option>
              <option value="merge">Merge Sort (Split & Merge — O(n log n), O(log n) stack)</option>
            </select>
          </div>
          <div class="llv-btn-row">
            <button type="button" id="llv-sort-load" class="llv-btn llv-btn-secondary">Load List</button>
            <button type="button" id="llv-sort-rand" class="llv-btn llv-btn-secondary">Randomize</button>
            <button type="button" id="llv-sort-run" class="llv-btn llv-btn-primary">Run Sort</button>
          </div>
        </div>
        <div class="llv-playback-bar">
          <button type="button" id="llv-sort-prev" class="llv-btn llv-btn-xs">⏮ Prev</button>
          <button type="button" id="llv-sort-play" class="llv-btn llv-btn-xs">▶ Play</button>
          <button type="button" id="llv-sort-next" class="llv-btn llv-btn-xs">Next ⏭</button>
          <button type="button" id="llv-sort-restart" class="llv-btn llv-btn-xs">↺ Restart</button>
          <button type="button" id="llv-sort-finish" class="llv-btn llv-btn-xs">⏭ Finish</button>
          <span id="llv-sort-step-counter" class="llv-step-pill">Step 0 / 0</span>
          <span id="llv-sort-metrics" class="llv-step-pill">Comparisons: 0 | Ptr Updates: 0</span>
        </div>
        <div class="llv-compare-callout">
          <strong>Why Merge Sort Excels on Linked Lists:</strong>
          <span>Unlike Quicksort (which relies on O(1) random indexing), Merge Sort splits in O(n) via slow/fast pointers and merges in-place by relinking <code>next</code> pointers in O(n log n) time without needing an O(n) auxiliary array!</span>
        </div>
      `;

      const valInput = this.controlsEl.querySelector('#llv-sort-values');
      const algoSel = this.controlsEl.querySelector('#llv-sort-algo');

      this.controlsEl.querySelector('#llv-sort-load').addEventListener('click', () => {
        const parsed = LLV.Utils.parseValueList(valInput.value);
        if (!parsed.ok) { this.statusEl.textContent = parsed.error; return; }
        this.list = new LLV.SinglyLinkedList(parsed.values);
        this._showIdle();
      });

      this.controlsEl.querySelector('#llv-sort-rand').addEventListener('click', () => {
        const vals = LLV.Utils.generateRandomValues(6, 1, 95);
        valInput.value = vals.join(', ');
        this.list = new LLV.SinglyLinkedList(vals);
        this._showIdle();
      });

      this.controlsEl.querySelector('#llv-sort-run').addEventListener('click', () => {
        const parsed = LLV.Utils.parseValueList(valInput.value);
        if (!parsed.ok) { this.statusEl.textContent = parsed.error; return; }
        this.list = new LLV.SinglyLinkedList(parsed.values);
        const algo = algoSel.value;
        const res = algo === 'bubble' ? this.list.sortBubble()
          : algo === 'insertion' ? this.list.sortInsertion()
          : this.list.sortMerge();
        if (res.steps && res.steps.length) this.anim.loadTrace(res.steps, true);
      });

      this.controlsEl.querySelector('#llv-sort-prev').addEventListener('click', () => this.anim.prevStep());
      this.controlsEl.querySelector('#llv-sort-play').addEventListener('click', () => this.anim.togglePlay());
      this.controlsEl.querySelector('#llv-sort-next').addEventListener('click', () => this.anim.nextStep());
      this.controlsEl.querySelector('#llv-sort-restart').addEventListener('click', () => this.anim.restart());
      this.controlsEl.querySelector('#llv-sort-finish').addEventListener('click', () => this.anim.finish());
    }

    _showIdle() {
      this.list._beginTrace('Ready to Sort');
      const snap = this.list._recordStep({
        phase: 'complete',
        cCodeOp: 'mergeSort',
        cLine: 1,
        explanation: `Loaded [${this.list.toArray().join(', ')}]. Select Bubble Sort (data swap), Insertion Sort (relink), or Merge Sort.`
      });
      this.anim.showIdleSnapshot(snap);
    }

    _onSnap(snap) {
      this.renderer.render(snap);
      this.codeViz.render(snap, 'SLL');
      this.statusEl.textContent = snap.explanation || '';
      const met = this.controlsEl.querySelector('#llv-sort-metrics');
      if (met && snap.metrics) {
        met.textContent = `Visited: ${snap.metrics.visited} | Comparisons: ${snap.metrics.comparisons} | Ptr Updates: ${snap.metrics.pointerUpdates}`;
      }
      if (this.stackEl) {
        new LLV.MemoryVisualizer(null, this.stackEl).render(snap);
      }
    }

    _onState(state) {
      const c = this.controlsEl.querySelector('#llv-sort-step-counter');
      const p = this.controlsEl.querySelector('#llv-sort-play');
      if (c) c.textContent = `Step ${state.currentStep} / ${state.totalSteps}`;
      if (p) p.textContent = state.playing ? '⏸ Pause' : '▶ Play';
    }
  }

  /**
   * Merge & Concatenation Studio: Two Lists A & B with Concatenation, Sorted Merge,
   * Split, Alternating Merge, Sorted Intersection, and Sorted Union.
   */
  class MergeLabEngine {
    static runOperation(valsA, valsB, op, destructive = false) {
      const aList = new LLV.SinglyLinkedList(valsA);
      const bList = new LLV.SinglyLinkedList(valsB);
      const result = new LLV.SinglyLinkedList([]);
      const steps = [];
      let comparisons = 0;
      let pointerUpdates = 0;

      const record = (explanation, hl = {}, cLine = 4) => {
        result._beginTrace(`Merge Lab: ${op}`);
        const snap = result._recordStep({
          phase: 'in_progress',
          highlights: hl,
          cCodeOp: 'mergeSort',
          cLine,
          explanation,
          vars: { op, mode: destructive ? 'Destructive Relink' : 'New Result List', comparisons, pointerUpdates }
        });
        snap.metrics.comparisons = comparisons;
        snap.metrics.pointerUpdates = pointerUpdates;
        steps.push(snap);
      };

      const appendVal = (val, srcLabel) => {
        const node = result._allocNode(val);
        if (!result.headId) {
          result.headId = node.id;
          result.tailId = node.id;
        } else {
          result.nodes.get(result.tailId).nextId = node.id;
          result.tailId = node.id;
        }
        pointerUpdates += 1;
        record(`Appended ${val} from ${srcLabel} to Result list.`, { [node.id]: 'inserted' }, 8);
      };

      if (op === 'concat') {
        for (const v of valsA) appendVal(v, 'List A');
        for (const v of valsB) appendVal(v, 'List B');
        record(`Concatenation complete: [${result.toArray().join(', ')}]. ${destructive ? '(Destructive mode: List A tail->next points to List B head; original A is modified).' : '(Non-destructive: A and B preserved).'}`);
      } else if (op === 'sortedMerge') {
        const sa = [...valsA].sort((x, y) => x - y);
        const sb = [...valsB].sort((x, y) => x - y);
        let i = 0, j = 0;
        while (i < sa.length && j < sb.length) {
          comparisons += 1;
          if (sa[i] <= sb[j]) {
            appendVal(sa[i], `A (${sa[i]} <= ${sb[j]})`);
            i += 1;
          } else {
            appendVal(sb[j], `B (${sb[j]} < ${sa[i]})`);
            j += 1;
          }
        }
        while (i < sa.length) { appendVal(sa[i++], 'remaining A'); }
        while (j < sb.length) { appendVal(sb[j++], 'remaining B'); }
      } else if (op === 'alternating') {
        const maxLen = Math.max(valsA.length, valsB.length);
        for (let k = 0; k < maxLen; k++) {
          if (k < valsA.length) appendVal(valsA[k], 'List A');
          if (k < valsB.length) appendVal(valsB[k], 'List B');
        }
      } else if (op === 'split') {
        const mid = Math.ceil(valsA.length / 2);
        const first = valsA.slice(0, mid);
        const second = valsA.slice(mid);
        for (const v of first) appendVal(v, 'Left Half of A');
        record(`Split List A at midpoint ${mid}: Left = [${first.join(', ')}], Right = [${second.join(', ')}].`);
        return {
          ok: true,
          steps,
          leftValues: first,
          rightValues: second,
          finalValues: first
        };
      } else if (op === 'intersection') {
        const sa = [...valsA].sort((x, y) => x - y);
        const sb = [...valsB].sort((x, y) => x - y);
        let i = 0, j = 0, lastAdded = null;
        while (i < sa.length && j < sb.length) {
          comparisons += 1;
          if (sa[i] === sb[j]) {
            if (sa[i] !== lastAdded) {
              appendVal(sa[i], 'A ∩ B');
              lastAdded = sa[i];
            }
            i += 1; j += 1;
          } else if (sa[i] < sb[j]) {
            i += 1;
          } else {
            j += 1;
          }
        }
      } else if (op === 'union') {
        const sa = [...valsA].sort((x, y) => x - y);
        const sb = [...valsB].sort((x, y) => x - y);
        const pushUnique = (v, src) => {
          const arr = result.toArray();
          if (arr.length === 0 || arr[arr.length - 1] !== v) appendVal(v, src);
        };
        let i = 0, j = 0;
        while (i < sa.length && j < sb.length) {
          comparisons += 1;
          if (sa[i] < sb[j]) pushUnique(sa[i++], 'List A');
          else if (sb[j] < sa[i]) pushUnique(sb[j++], 'List B');
          else { pushUnique(sa[i], 'A ∪ B'); i += 1; j += 1; }
        }
        while (i < sa.length) pushUnique(sa[i++], 'List A');
        while (j < sb.length) pushUnique(sb[j++], 'List B');
      }

      if (steps.length === 0) {
        record('Result list is empty.');
      }
      steps[steps.length - 1].phase = 'complete';
      return { ok: true, steps, finalValues: result.toArray(), aList, bList };
    }
  }

  class MergeStudio {
    constructor(opts) {
      this.controlsEl = opts.controlsEl;
      this.stageAEl = opts.stageAEl;
      this.stageBEl = opts.stageBEl;
      this.stageResEl = opts.stageResEl;
      this.statusEl = opts.statusEl;

      this.rendA = new LLV.ListRenderer(this.stageAEl, { compact: true, mode3D: true });
      this.rendB = new LLV.ListRenderer(this.stageBEl, { compact: true, mode3D: true });
      this.rendRes = new LLV.ListRenderer(this.stageResEl, { mode3D: true });
      this.anim = new LLV.AnimationController(
        (snap) => this._onSnap(snap),
        (state) => this._onState(state)
      );
      this._initUI();
      this._renderInputs();
    }

    _initUI() {
      this.controlsEl.innerHTML = `
        <div class="llv-studio-toolbar">
          <div class="llv-field-group">
            <label>Linked List A</label>
            <input id="llv-mg-a" class="llv-input" value="10, 30, 50, 70" />
          </div>
          <div class="llv-field-group">
            <label>Linked List B</label>
            <input id="llv-mg-b" class="llv-input" value="20, 30, 40, 60" />
          </div>
          <div class="llv-field-group">
            <label>Operation</label>
            <select id="llv-mg-op" class="llv-input">
              <option value="sortedMerge">Merge Two Sorted Lists</option>
              <option value="concat">Concatenate (A + B)</option>
              <option value="alternating">Alternating Merge</option>
              <option value="split">Split List A into Halves</option>
              <option value="intersection">Intersection of Sorted Lists</option>
              <option value="union">Union of Sorted Lists</option>
            </select>
          </div>
          <div class="llv-field-group">
            <label>Memory Mode</label>
            <select id="llv-mg-mode" class="llv-input">
              <option value="copy">Create New Result List (Preserve A & B)</option>
              <option value="relink">Relink Existing Nodes (Destructive to A & B)</option>
            </select>
          </div>
          <div class="llv-btn-row">
            <button type="button" id="llv-mg-run" class="llv-btn llv-btn-primary">Execute & Animate</button>
          </div>
        </div>
        <div class="llv-playback-bar">
          <button type="button" id="llv-mg-prev" class="llv-btn llv-btn-xs">⏮ Prev</button>
          <button type="button" id="llv-mg-play" class="llv-btn llv-btn-xs">▶ Play</button>
          <button type="button" id="llv-mg-next" class="llv-btn llv-btn-xs">Next ⏭</button>
          <button type="button" id="llv-mg-finish" class="llv-btn llv-btn-xs">⏭ Finish</button>
          <span id="llv-mg-counter" class="llv-step-pill">Step 0 / 0</span>
        </div>
      `;

      this.controlsEl.querySelector('#llv-mg-run').addEventListener('click', () => this.run());
      this.controlsEl.querySelector('#llv-mg-prev').addEventListener('click', () => this.anim.prevStep());
      this.controlsEl.querySelector('#llv-mg-play').addEventListener('click', () => this.anim.togglePlay());
      this.controlsEl.querySelector('#llv-mg-next').addEventListener('click', () => this.anim.nextStep());
      this.controlsEl.querySelector('#llv-mg-finish').addEventListener('click', () => this.anim.finish());
    }

    _renderInputs() {
      const aRes = LLV.Utils.parseValueList(this.controlsEl.querySelector('#llv-mg-a').value);
      const bRes = LLV.Utils.parseValueList(this.controlsEl.querySelector('#llv-mg-b').value);
      if (!aRes.ok || !bRes.ok) return null;
      const listA = new LLV.SinglyLinkedList(aRes.values);
      const listB = new LLV.SinglyLinkedList(bRes.values);
      listA._beginTrace('List A');
      this.rendA.render(listA._recordStep({ phase: 'complete' }));
      listB._beginTrace('List B');
      this.rendB.render(listB._recordStep({ phase: 'complete' }));
      return { a: aRes.values, b: bRes.values };
    }

    run() {
      const aRes = LLV.Utils.parseValueList(this.controlsEl.querySelector('#llv-mg-a').value);
      const bRes = LLV.Utils.parseValueList(this.controlsEl.querySelector('#llv-mg-b').value);
      if (!aRes.ok || !bRes.ok) {
        this.statusEl.textContent = (!aRes.ok ? aRes.error : bRes.error);
        return;
      }
      this._renderInputs();
      const op = this.controlsEl.querySelector('#llv-mg-op').value;
      const destructive = this.controlsEl.querySelector('#llv-mg-mode').value === 'relink';
      const out = MergeLabEngine.runOperation(aRes.values, bRes.values, op, destructive);
      this.anim.loadTrace(out.steps, true);
    }

    _onSnap(snap) {
      this.rendRes.render(snap);
      this.statusEl.textContent = snap.explanation || '';
    }

    _onState(state) {
      const c = this.controlsEl.querySelector('#llv-mg-counter');
      const p = this.controlsEl.querySelector('#llv-mg-play');
      if (c) c.textContent = `Step ${state.currentStep} / ${state.totalSteps}`;
      if (p) p.textContent = state.playing ? '⏸ Pause' : '▶ Play';
    }
  }

  LLV.SortingStudio = SortingStudio;
  LLV.MergeLabEngine = MergeLabEngine;
  LLV.MergeStudio = MergeStudio;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SortingStudio, MergeLabEngine, MergeStudio };
  }
})(typeof window !== 'undefined' ? window : globalThis);
