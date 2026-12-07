/**
 * Four-Way Linked List Comparison Studio + Array vs Linked List Laboratory
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};

  const COMPLEXITY_BY_OP = {
    insertBegin: { SLL: 'O(1)', DLL: 'O(1)', CSLL: 'O(1) w/ TAIL', CDLL: 'O(1)' },
    insertEnd:   { SLL: 'O(n) / O(1) w/ TAIL', DLL: 'O(1)', CSLL: 'O(1) w/ TAIL', CDLL: 'O(1)' },
    insertPos:   { SLL: 'O(n)', DLL: 'O(n)', CSLL: 'O(n)', CDLL: 'O(n)' },
    deleteBegin: { SLL: 'O(1)', DLL: 'O(1)', CSLL: 'O(1) w/ TAIL', CDLL: 'O(1)' },
    deleteEnd:   { SLL: 'O(n)', DLL: 'O(1)', CSLL: 'O(n)', CDLL: 'O(1)' },
    deletePos:   { SLL: 'O(n)', DLL: 'O(n)', CSLL: 'O(n)', CDLL: 'O(n)' },
    search:      { SLL: 'O(n)', DLL: 'O(n)', CSLL: 'O(n)', CDLL: 'O(n)' },
    traverse:    { SLL: 'O(n)', DLL: 'O(n)', CSLL: 'O(n)', CDLL: 'O(n)' },
    reverse:     { SLL: 'O(n)', DLL: 'O(n)', CSLL: 'O(n)', CDLL: 'O(n)' }
  };

  class FourWayComparisonStudio {
    constructor(opts) {
      this.controlsEl = opts.controlsEl;
      this.gridEl = opts.gridEl;
      this.types = ['SLL', 'DLL', 'CSLL', 'CDLL'];
      this.lists = {};
      this.renderers = {};
      this.anims = {};
      this.currentOp = 'insertBegin';
      this.playing = false;
      this._timer = null;
      this.speed = 1;

      this._initUI();
      this._resetLists([10, 20, 30, 40, 50]);
    }

    _initUI() {
      this.controlsEl.innerHTML = `
        <div class="llv-studio-toolbar">
          <div class="llv-field-group">
            <label>Initial Values</label>
            <input id="llv-cmp-init" class="llv-input" value="10, 20, 30, 40, 50" />
          </div>
          <div class="llv-field-group">
            <label>Operation</label>
            <select id="llv-cmp-op" class="llv-input">
              <option value="insertBegin">Insert at Beginning</option>
              <option value="insertEnd">Insert at End</option>
              <option value="insertPos">Insert at Position (1-based)</option>
              <option value="deleteBegin">Delete from Beginning</option>
              <option value="deleteEnd">Delete from End</option>
              <option value="deletePos">Delete at Position (1-based)</option>
              <option value="search">Search by Value</option>
              <option value="traverse">Forward Traversal</option>
              <option value="reverse">Reverse Linked List</option>
            </select>
          </div>
          <div class="llv-field-group">
            <label>Value</label>
            <input id="llv-cmp-val" class="llv-input llv-input-sm" type="number" value="99" />
          </div>
          <div class="llv-field-group">
            <label>Position</label>
            <input id="llv-cmp-pos" class="llv-input llv-input-sm" type="number" min="1" value="3" />
          </div>
          <div class="llv-btn-row">
            <button type="button" id="llv-cmp-reset-lists" class="llv-btn llv-btn-secondary">Reset [10..50]</button>
            <button type="button" id="llv-cmp-run" class="llv-btn llv-btn-primary">Execute Across All 4</button>
            <button type="button" id="llv-cmp-fullscreen" class="llv-btn llv-btn-secondary">⛶ Fullscreen</button>
          </div>
        </div>
        <div class="llv-playback-bar">
          <button type="button" id="llv-cmp-prev" class="llv-btn llv-btn-xs">⏮ Previous Step</button>
          <button type="button" id="llv-cmp-play" class="llv-btn llv-btn-xs">▶ Play All</button>
          <button type="button" id="llv-cmp-pause" class="llv-btn llv-btn-xs">⏸ Pause All</button>
          <button type="button" id="llv-cmp-next" class="llv-btn llv-btn-xs">Next Step ⏭</button>
          <button type="button" id="llv-cmp-restart" class="llv-btn llv-btn-xs">↺ Restart All</button>
          <select id="llv-cmp-speed" class="llv-input llv-input-xs">
            <option value="0.5">0.5x</option>
            <option value="1" selected>1x</option>
            <option value="1.5">1.5x</option>
            <option value="2">2x</option>
          </select>
          <span class="llv-muted-note">Each panel advances using its own true algorithm trace (independent step counts).</span>
        </div>
      `;

      this.gridEl.innerHTML = this.types.map((t) => {
        const meta = LLV.LIST_META[t];
        return `
          <section class="llv-cmp-card" data-cmp-panel="${t}">
            <header class="llv-cmp-card-head">
              <div>
                <strong>${meta.name} (${t})</strong>
                <span class="llv-badge-sm">${meta.structFields}</span>
              </div>
              <span class="llv-step-pill" id="llv-cmp-step-${t}">Step 0 / 0</span>
            </header>
            <div class="llv-cmp-stage" id="llv-cmp-stage-${t}"></div>
            <div class="llv-cmp-meta" id="llv-cmp-meta-${t}"></div>
          </section>
        `;
      }).join('');

      for (const t of this.types) {
        const stage = this.gridEl.querySelector(`#llv-cmp-stage-${t}`);
        this.renderers[t] = new LLV.ListRenderer(stage, { compact: true, mode3D: true });
        this.anims[t] = new LLV.AnimationController(
          (snap) => this._renderPanelSnapshot(t, snap),
          (state) => {
            const el = this.gridEl.querySelector(`#llv-cmp-step-${t}`);
            if (el) el.textContent = `Step ${state.currentStep} / ${state.totalSteps}`;
          }
        );
      }

      this.controlsEl.querySelector('#llv-cmp-reset-lists').addEventListener('click', () => {
        const res = LLV.Utils.parseValueList(this.controlsEl.querySelector('#llv-cmp-init').value);
        if (!res.ok) return;
        this._resetLists(res.values);
      });
      this.controlsEl.querySelector('#llv-cmp-run').addEventListener('click', () => this.executeAll());
      this.controlsEl.querySelector('#llv-cmp-play').addEventListener('click', () => this.playAll());
      this.controlsEl.querySelector('#llv-cmp-pause').addEventListener('click', () => this.pauseAll());
      this.controlsEl.querySelector('#llv-cmp-next').addEventListener('click', () => this.stepAll(1));
      this.controlsEl.querySelector('#llv-cmp-prev').addEventListener('click', () => this.stepAll(-1));
      this.controlsEl.querySelector('#llv-cmp-restart').addEventListener('click', () => {
        this.pauseAll();
        for (const t of this.types) this.anims[t].restart();
      });
      this.controlsEl.querySelector('#llv-cmp-speed').addEventListener('change', (e) => {
        this.speed = Number(e.target.value) || 1;
        for (const t of this.types) this.anims[t].setSpeed(this.speed);
      });
      this.controlsEl.querySelector('#llv-cmp-fullscreen').addEventListener('click', () => {
        const host = this.gridEl.closest('.llv-view-section') || this.gridEl;
        if (!document.fullscreenElement) host.requestFullscreen && host.requestFullscreen();
        else document.exitFullscreen && document.exitFullscreen();
      });
    }

    _resetLists(values) {
      this.pauseAll();
      for (const t of this.types) {
        this.lists[t] = LLV.createList(t, values);
        this.lists[t]._beginTrace('Ready');
        const snap = this.lists[t]._recordStep({ phase: 'complete', explanation: `Initialized ${t} with [${values.join(', ')}].` });
        this.anims[t].showIdleSnapshot(snap);
      }
    }

    executeAll() {
      this.pauseAll();
      const op = this.controlsEl.querySelector('#llv-cmp-op').value;
      const val = this.controlsEl.querySelector('#llv-cmp-val').value;
      const pos = this.controlsEl.querySelector('#llv-cmp-pos').value;
      this.currentOp = op;

      for (const t of this.types) {
        const list = this.lists[t];
        let res;
        if (op === 'insertBegin') res = list.insertAtBeginning(val);
        else if (op === 'insertEnd') res = list.insertAtEnd(val);
        else if (op === 'insertPos') res = list.insertAtPosition(val, pos);
        else if (op === 'deleteBegin') res = list.deleteFromBeginning();
        else if (op === 'deleteEnd') res = list.deleteFromEnd();
        else if (op === 'deletePos') res = list.deleteAtPosition(pos);
        else if (op === 'search') res = list.searchByValue(val);
        else if (op === 'traverse') res = list.traverseForward();
        else if (op === 'reverse') res = list.reverseIterative();

        if (res && res.steps && res.steps.length) {
          this.anims[t].loadTrace(res.steps, false);
        } else if (res && res.error) {
          list._beginTrace(op);
          const snap = list._recordStep({ phase: 'complete', explanation: res.error });
          this.anims[t].showIdleSnapshot(snap);
        }
      }
      this.playAll();
    }

    playAll() {
      this.playing = true;
      for (const t of this.types) this.anims[t].play();
    }

    pauseAll() {
      this.playing = false;
      for (const t of this.types) this.anims[t].pause();
    }

    stepAll(dir) {
      this.pauseAll();
      for (const t of this.types) {
        if (dir > 0) this.anims[t].nextStep();
        else this.anims[t].prevStep();
      }
    }

    _renderPanelSnapshot(type, snap) {
      this.renderers[type].render(snap);
      this.renderers[type].fitToScreen();
      const metaEl = this.gridEl.querySelector(`#llv-cmp-meta-${type}`);
      if (!metaEl || !snap) return;

      const meta = LLV.LIST_META[type];
      const ptrs = Object.keys(snap.pointers || {});
      const comp = (COMPLEXITY_BY_OP[this.currentOp] && COMPLEXITY_BY_OP[this.currentOp][type]) || 'O(n)';
      const headAddr = snap.headId ? ((snap.memoryBlocks.find((b) => b.id === snap.headId) || {}).address || 'NULL') : 'NULL';
      const tailAddr = snap.tailId ? ((snap.memoryBlocks.find((b) => b.id === snap.tailId) || {}).address || 'NULL') : 'NULL';

      metaEl.innerHTML = `
        <div class="llv-cmp-explain">${snap.explanation || ''}</div>
        <div class="llv-cmp-stats">
          <span>HEAD: <code>${headAddr}</code></span>
          <span>TAIL: <code>${tailAddr}</code></span>
          <span>Active Ptrs: <code>${ptrs.join(', ') || 'none'}</code></span>
          <span>Ptr Updates: <strong>${snap.metrics.pointerUpdates}</strong></span>
          <span>Visited: <strong>${snap.metrics.visited}</strong></span>
          <span>Comparisons: <strong>${snap.metrics.comparisons}</strong></span>
          <span>Est. Mem: <strong>${snap.metrics.estimatedBytes || snap.nodes.length * meta.nodeBytes64}B</strong></span>
          <span>Complexity: <strong>${comp}</strong></span>
        </div>
      `;
    }
  }

  /**
   * Array vs Linked List Laboratory
   */
  class ArrayVsLinkedListLab {
    constructor(opts) {
      this.controlsEl = opts.controlsEl;
      this.visualEl = opts.visualEl;
      this.statusEl = opts.statusEl;
      this.values = [10, 20, 30, 40, 50];
      this.list = new LLV.SinglyLinkedList(this.values);
      this._initUI();
      this._renderState({ explanation: 'Compare contiguous Array indexing/shifting against Linked List pointer traversal/relinking.' });
    }

    _initUI() {
      this.controlsEl.innerHTML = `
        <div class="llv-studio-toolbar">
          <div class="llv-field-group">
            <label>Values</label>
            <input id="llv-av-vals" class="llv-input" value="10, 20, 30, 40, 50" />
          </div>
          <div class="llv-field-group">
            <label>Value</label>
            <input id="llv-av-val" class="llv-input llv-input-sm" type="number" value="25" />
          </div>
          <div class="llv-field-group">
            <label>Position (1-based)</label>
            <input id="llv-av-pos" class="llv-input llv-input-sm" type="number" min="1" value="1" />
          </div>
          <div class="llv-btn-row">
            <button type="button" id="llv-av-load" class="llv-btn llv-btn-secondary">Reset Both</button>
            <button type="button" id="llv-av-access" class="llv-btn llv-btn-secondary">Access Position</button>
            <button type="button" id="llv-av-ins-beg" class="llv-btn llv-btn-primary">Insert at Beginning</button>
            <button type="button" id="llv-av-ins-pos" class="llv-btn llv-btn-primary">Insert at Position</button>
            <button type="button" id="llv-av-del-pos" class="llv-btn llv-btn-danger">Delete at Position</button>
            <button type="button" id="llv-av-search" class="llv-btn llv-btn-secondary">Search Value</button>
          </div>
        </div>
      `;

      const getVal = () => LLV.Utils.parseInteger(this.controlsEl.querySelector('#llv-av-val').value);
      const getPos = () => Number(this.controlsEl.querySelector('#llv-av-pos').value || 1);

      this.controlsEl.querySelector('#llv-av-load').addEventListener('click', () => {
        const res = LLV.Utils.parseValueList(this.controlsEl.querySelector('#llv-av-vals').value);
        if (!res.ok) { this.statusEl.textContent = res.error; return; }
        this.values = [...res.values];
        this.list = new LLV.SinglyLinkedList(this.values);
        this._renderState({ explanation: 'Reset Array and Singly Linked List to identical values.' });
      });

      this.controlsEl.querySelector('#llv-av-access').addEventListener('click', () => {
        const pos = getPos();
        if (pos < 1 || pos > this.values.length) {
          this.statusEl.textContent = `Position must be between 1 and ${this.values.length}.`;
          return;
        }
        const val = this.values[pos - 1];
        this._renderState({
          activeArrIdx: pos - 1,
          activeListPos: pos,
          arrOps: 1,
          listOps: pos,
          explanation: `Access pos ${pos} (value=${val}): Array computes base + ${pos - 1} * 4B in 1 direct step O(1). Linked List must follow ${pos} node(s) from HEAD O(n).`
        });
      });

      this.controlsEl.querySelector('#llv-av-ins-beg').addEventListener('click', () => this._insertAt(1, getVal()));
      this.controlsEl.querySelector('#llv-av-ins-pos').addEventListener('click', () => this._insertAt(getPos(), getVal()));
      this.controlsEl.querySelector('#llv-av-del-pos').addEventListener('click', () => this._deleteAt(getPos()));
      this.controlsEl.querySelector('#llv-av-search').addEventListener('click', () => {
        const vRes = getVal();
        if (!vRes.ok) { this.statusEl.textContent = vRes.error; return; }
        const idx = this.values.indexOf(vRes.value);
        const steps = idx === -1 ? this.values.length : idx + 1;
        this._renderState({
          activeArrIdx: idx,
          activeListPos: idx === -1 ? -1 : idx + 1,
          arrOps: steps,
          listOps: steps,
          explanation: `Linear search for ${vRes.value}: both unsorted Array and Linked List inspect ${steps} element(s) — O(n), though Arrays benefit from contiguous CPU cache lines.`
        });
      });
    }

    _insertAt(pos, vRes) {
      if (!vRes.ok) { this.statusEl.textContent = vRes.error; return; }
      if (pos < 1 || pos > this.values.length + 1) {
        this.statusEl.textContent = `Position must be between 1 and ${this.values.length + 1}.`;
        return;
      }
      const shifts = this.values.length - (pos - 1);
      this.values.splice(pos - 1, 0, vRes.value);
      this.list.insertAtPosition(vRes.value, pos);
      const listTraversals = pos === 1 ? 0 : pos - 1;
      this._renderState({
        activeArrIdx: pos - 1,
        activeListPos: pos,
        arrOps: shifts + 1,
        listOps: listTraversals + 2,
        explanation: `Insert ${vRes.value} at pos ${pos}: Array shifted ${shifts} element(s) right (O(n)). Linked List traversed ${listTraversals} node(s) and updated 2 pointers (O(1) once predecessor is known!).`
      });
    }

    _deleteAt(pos) {
      if (this.values.length === 0) { this.statusEl.textContent = 'Structures are empty.'; return; }
      if (pos < 1 || pos > this.values.length) {
        this.statusEl.textContent = `Position must be between 1 and ${this.values.length}.`;
        return;
      }
      const shifts = this.values.length - pos;
      const removed = this.values.splice(pos - 1, 1)[0];
      this.list.deleteAtPosition(pos);
      const listTraversals = pos === 1 ? 0 : pos - 1;
      this._renderState({
        arrOps: shifts,
        listOps: listTraversals + 1,
        explanation: `Delete ${removed} at pos ${pos}: Array shifted ${shifts} element(s) left. Linked List traversed ${listTraversals} node(s) and relinked 1 pointer + free().`
      });
    }

    _renderState(info) {
      if (this.statusEl) this.statusEl.textContent = info.explanation || '';
      const arrMem = this.values.length * 4;
      const listMem = this.values.length * 16;

      const arrCells = this.values.map((v, i) => `
        <div class="llv-arr-cell ${info.activeArrIdx === i ? 'is-active' : ''}">
          <div class="llv-arr-idx">[${i}]</div>
          <div class="llv-arr-val">${v}</div>
          <div class="llv-arr-addr">0x${(0x5000 + i * 4).toString(16).toUpperCase()}</div>
        </div>
      `).join('');

      const listNodes = this.list.getOrderedIds().map((id, i) => {
        const n = this.list.nodes.get(id);
        return `
          <div class="llv-mini-node ${info.activeListPos === i + 1 ? 'is-active' : ''}">
            <span>#${i + 1}: <strong>${n.data}</strong></span>
            <small>${n.address}</small>
          </div>
          ${i + 1 < this.list.size() ? '<span class="llv-poly-arrow">→</span>' : '<span class="llv-poly-arrow">→</span><span class="llv-null-chip">NULL</span>'}
        `;
      }).join('');

      this.visualEl.innerHTML = `
        <div class="llv-av-grid">
          <div class="llv-av-card">
            <div class="llv-av-head">
              <strong>Contiguous Array (int arr[])</strong>
              <span class="llv-badge-sm">Est. Memory: ${arrMem}B (4B × ${this.values.length})</span>
            </div>
            <div class="llv-arr-row">${arrCells || '<span class="llv-muted-note">Empty Array</span>'}</div>
            <ul class="llv-av-notes">
              <li>Random access <code>arr[i]</code>: <strong>O(1)</strong> (contiguous addresses +4B stride).</li>
              <li>Insert/Delete at middle or start: <strong>O(n)</strong> due to shifting elements.</li>
              <li>Excellent CPU spatial cache locality; zero per-element pointer overhead.</li>
              ${info.arrOps !== undefined ? `<li>Actual Array Operations this step: <strong>${info.arrOps}</strong></li>` : ''}
            </ul>
          </div>
          <div class="llv-av-card">
            <div class="llv-av-head">
              <strong>Singly Linked List (Heap Nodes)</strong>
              <span class="llv-badge-sm">Est. Memory: ${listMem}B (16B × ${this.values.length})</span>
            </div>
            <div class="llv-poly-chain">${listNodes || '<span class="llv-null-chip">HEAD = NULL</span>'}</div>
            <ul class="llv-av-notes">
              <li>Positional access: <strong>O(n)</strong> sequential pointer chasing from HEAD.</li>
              <li>Insert/Delete with known predecessor: <strong>O(1)</strong> pointer relinking (no shifting).</li>
              <li>Non-contiguous heap allocation (+8B pointer overhead per node on 64-bit).</li>
              ${info.listOps !== undefined ? `<li>Actual Linked List Operations this step: <strong>${info.listOps}</strong></li>` : ''}
            </ul>
          </div>
        </div>
      `;
    }
  }

  LLV.FourWayComparisonStudio = FourWayComparisonStudio;
  LLV.ArrayVsLinkedListLab = ArrayVsLinkedListLab;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { FourWayComparisonStudio, ArrayVsLinkedListLab };
  }
})(typeof window !== 'undefined' ? window : globalThis);
