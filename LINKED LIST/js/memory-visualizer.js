/**
 * Simulated Heap Memory & Recursion Stack Visualizer
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  class MemoryVisualizer {
    constructor(memoryEl, stackEl) {
      this.memoryEl = memoryEl;
      this.stackEl = stackEl;
    }

    render(snapshot) {
      if (this.memoryEl) this._renderMemory(snapshot);
      if (this.stackEl) this._renderRecursionStack(snapshot);
    }

    _renderMemory(snapshot) {
      if (!snapshot) {
        this.memoryEl.innerHTML = '<div class="llv-muted-note">No memory state loaded.</div>';
        return;
      }

      const blocks = snapshot.memoryBlocks || [];
      const hasPrev = snapshot.listType === 'DLL' || snapshot.listType === 'CDLL';
      const pointers = snapshot.pointers || {};

      // Map active pointer labels to node IDs
      const ptrLabelsById = new Map();
      const addPtr = (id, lbl) => {
        if (!id) return;
        if (!ptrLabelsById.has(id)) ptrLabelsById.set(id, []);
        ptrLabelsById.get(id).push(lbl);
      };
      addPtr(snapshot.headId, 'HEAD');
      addPtr(snapshot.tailId, 'TAIL');
      for (const [k, v] of Object.entries(pointers)) {
        if (v) addPtr(v, k);
      }

      const recentBlocks = blocks.slice(-18).reverse();

      const cardsHtml = recentBlocks.map((b) => {
        const isFreed = b.status === 'FREED';
        const tags = ptrLabelsById.get(b.id) || [];
        return `
          <div class="llv-mem-block ${isFreed ? 'is-freed' : 'is-alloc'}">
            <div class="llv-mem-top">
              <span class="llv-mem-addr">${escapeHtml(b.address)}</span>
              <span class="llv-mem-status ${isFreed ? 'badge-freed' : 'badge-alloc'}">${isFreed ? 'FREED (free())' : 'ALLOCATED'}</span>
            </div>
            <div class="llv-mem-grid">
              <div><span class="llv-mem-k">data</span><strong>${escapeHtml(b.data)}</strong></div>
              ${hasPrev ? `<div><span class="llv-mem-k">prev</span><code>${escapeHtml(b.prevAddr || 'NULL')}</code></div>` : ''}
              <div><span class="llv-mem-k">next</span><code>${escapeHtml(b.nextAddr || 'NULL')}</code></div>
              <div><span class="llv-mem-k">size</span><span>${b.sizeBytes}B</span></div>
            </div>
            ${tags.length ? `<div class="llv-mem-ptrs">${tags.map((t) => `<span class="llv-ptr-chip">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
          </div>
        `;
      }).join('');

      this.memoryEl.innerHTML = `
        <div class="llv-mem-disclaimer">
          <strong>Simulated 64-bit Heap:</strong> Non-contiguous hex addresses illustrate dynamic <code>malloc()</code> / <code>free()</code> blocks (not actual JS memory).
        </div>
        <div class="llv-mem-head-row">
          <span>HEAD = <code>${escapeHtml(this._addrOf(blocks, snapshot.headId))}</code></span>
          <span>TAIL = <code>${escapeHtml(this._addrOf(blocks, snapshot.tailId))}</code></span>
        </div>
        <div class="llv-mem-grid-list">
          ${cardsHtml || '<div class="llv-muted-note">Heap is empty (0 allocations).</div>'}
        </div>
      `;
    }

    _addrOf(blocks, id) {
      if (!id) return 'NULL';
      const found = blocks.find((b) => b.id === id);
      return found ? found.address : 'NULL';
    }

    _renderRecursionStack(snapshot) {
      const frames = (snapshot && snapshot.recursionStack) || [];
      if (frames.length === 0) {
        this.stackEl.innerHTML = `
          <div class="llv-muted-note">
            Recursion stack is currently empty. Run <strong>Recursive Reversal</strong> or <strong>Merge Sort</strong> to inspect live stack frames.
          </div>
        `;
        return;
      }

      const items = [...frames].reverse().map((f, idx) => `
        <div class="llv-stack-frame ${idx === 0 ? 'is-top' : ''}">
          <div class="llv-stack-title">
            <span>${escapeHtml(f.fn)}(${escapeHtml(f.args)})</span>
            <span class="llv-badge-sm">Depth ${f.depth}</span>
          </div>
          <div class="llv-stack-meta">
            <span>Locals: <code>${escapeHtml(f.locals || '-')}</code></span>
            <span>Return: <code>${escapeHtml(f.returnVal || 'pending')}</code></span>
          </div>
        </div>
      `).join('');

      this.stackEl.innerHTML = `<div class="llv-stack-list">${items}</div>`;
    }
  }

  LLV.MemoryVisualizer = MemoryVisualizer;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MemoryVisualizer;
  }
})(typeof window !== 'undefined' ? window : globalThis);
