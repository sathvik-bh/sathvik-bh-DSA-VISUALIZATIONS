/**
 * script.js
 * Renderer, SVG Pointer Arrow Engine, Step Playback Controller,
 * Interactive Pointer Inspector, Learning Mode, and UI Wiring.
 */

'use strict';

(function () {
  const { createLinkedList } = window.LinkedListCore;
  const { TYPE_META, C_SNIPPETS, STRUCTURAL_COMPARISON, COMPLEXITY_COMPARISON } = window.LinkedListDocs;

  const $ = (id) => document.getElementById(id);

  const AppState = {
    type: 'singly',
    list: createLinkedList('singly'),
    learningMode: false,
    selectedNodeId: null,
    currentOpKey: 'insHead',

    // Playback state
    steps: [],
    stepIndex: 0,
    isPlaying: false,
    playTimer: null,
    beforeSnapshotState: null, // list state prior to current operation (for Reset)
    pendingErrorToast: null,
  };

  function getStepDelay() {
    // Slider min=200 (Slow) to max=1500 (Fast) -> invert for ms delay
    const val = Number($('speed-slider').value);
    return Math.max(180, 1700 - val);
  }

  /* ============================================================
     TOAST & STATUS BANNER
  ============================================================ */
  let toastTimeout = null;
  function showToast(msg, kind = 'error') {
    const el = $('toast');
    el.textContent = msg;
    el.className = 'toast show' + (kind === 'ok' ? ' toast-ok' : kind === 'info' ? ' toast-info' : '');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.classList.remove('show');
    }, 3000);
  }

  function setBanner(msg, kind = 'info') {
    const el = $('status-banner');
    if (!msg) {
      el.className = 'status-banner hidden';
      el.textContent = '';
      return;
    }
    el.textContent = msg;
    el.className = `status-banner ${kind}`;
  }

  /* ============================================================
     LOG PANEL
  ============================================================ */
  function addLog(category, opLabel, text) {
    const li = document.createElement('li');
    li.className = `log-${category}`;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    li.innerHTML = `<span class="log-time">[${time}]</span><span class="log-type">${TYPE_META[AppState.type].shortLabel}</span><span><strong>${opLabel}:</strong> ${escapeHtml(text)}</span>`;
    $('op-log').prepend(li);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ============================================================
     C CODE & COMPLEXITY PANEL
  ============================================================ */
  function renderCodePanel(opKey, highlightLines = []) {
    const meta = TYPE_META[AppState.type];
    const snippet = (C_SNIPPETS[AppState.type] && C_SNIPPETS[AppState.type][opKey])
      || C_SNIPPETS[AppState.type].insHead;

    $('struct-preview').textContent = meta.structLines.join('\n');
    $('code-op-title').textContent = snippet.title;
    $('cx-best').textContent = snippet.bestTime;
    $('cx-worst').textContent = snippet.worstTime;
    $('cx-space').textContent = snippet.space;
    $('cx-note').textContent = snippet.note;

    const hlSet = new Set(highlightLines);
    const container = $('code-lines');
    container.innerHTML = snippet.lines
      .map((line, idx) => {
        const active = hlSet.has(idx) ? ' active-line' : '';
        return `<div class="code-line${active}"><span class="ln">${idx + 1}</span><span>${escapeHtml(line)}</span></div>`;
      })
      .join('');

    const firstActive = container.querySelector('.active-line');
    if (firstActive) {
      firstActive.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  /* ============================================================
     EXPLANATION PANEL
  ============================================================ */
  function renderExplanation(exp) {
    const badge = $('exp-mode-badge');
    const reasonEl = $('exp-reason');

    if (AppState.learningMode) {
      badge.textContent = '🎓 Beginner Learning Mode';
      badge.className = 'mode-chip beginner';
      $('exp-why-label').textContent = 'Beginner Walkthrough (Why Each Pointer Changes)';
      reasonEl.className = 'exp-reason beginner-style';
    } else {
      badge.textContent = 'Standard';
      badge.className = 'mode-chip';
      $('exp-why-label').textContent = 'Why It Happens';
      reasonEl.className = 'exp-reason';
    }

    if (!exp) {
      $('exp-op').textContent = 'Ready';
      $('exp-node').textContent = '—';
      $('exp-ptrs').innerHTML = '<span class="ptr-chip muted">Run any operation to see pointer updates</span>';
      reasonEl.textContent = AppState.learningMode
        ? 'Pick any operation on the left! In Learning Mode, each step pauses and explains in plain language why pointers move.'
        : 'Select an operation on the left. Use Prev / Next / Play to inspect every pointer update.';
      $('exp-result').textContent = '—';
      return;
    }

    $('exp-op').textContent = exp.operation || '—';
    $('exp-node').textContent = exp.affectedNode || '—';
    $('exp-ptrs').innerHTML = (exp.pointerChanges && exp.pointerChanges.length)
      ? exp.pointerChanges.map((p) => `<span class="ptr-chip">${escapeHtml(p)}</span>`).join('')
      : '<span class="ptr-chip muted">No pointer changes</span>';
    reasonEl.textContent = AppState.learningMode ? (exp.beginnerReason || exp.reason) : exp.reason;
    $('exp-result').textContent = exp.result || '—';
  }

  /* ============================================================
     INTERACTIVE POINTER INSPECTOR
  ============================================================ */
  function renderInspector(snapshot) {
    const isDoubly = snapshot.isDoubly;
    $('insp-prev-wrap').classList.toggle('hidden', !isDoubly);

    const allNodes = [...snapshot.nodes];
    if (snapshot.floatingNode) allNodes.push(snapshot.floatingNode);

    let target = allNodes.find((n) => n.id === AppState.selectedNodeId) || null;
    if (!target && snapshot.nodes.length > 0) {
      // Auto-select head or active node if previous selection no longer exists
      const activeFirst = snapshot.activeIds && snapshot.activeIds[0];
      target = allNodes.find((n) => n.id === activeFirst) || snapshot.nodes[0];
      AppState.selectedNodeId = target.id;
    }

    if (!target) {
      $('insp-role').textContent = 'List is empty — no node selected';
      $('insp-addr').textContent = '—';
      $('insp-pos').textContent = '—';
      $('insp-data').textContent = '—';
      $('insp-prev').textContent = '—';
      $('insp-next').textContent = '—';
      return;
    }

    const posIndex = snapshot.nodes.findIndex((n) => n.id === target.id);
    const isHead = target.id === snapshot.headId;
    const isTail = target.id === snapshot.tailId;
    const roles = [];
    if (posIndex === -1) roles.push('Newly Allocated (Unlinked)');
    if (isHead) roles.push('HEAD');
    if (isTail) roles.push('TAIL');
    if (roles.length === 0) roles.push('Interior Node');

    const findLabel = (id, addr) => {
      if (!id) return 'NULL';
      const found = allNodes.find((n) => n.id === id);
      return found ? `${addr} (val: ${found.data})` : addr;
    };

    $('insp-role').textContent = roles.join(' & ');
    $('insp-addr').textContent = `${target.addr} (#${target.id})`;
    $('insp-pos').textContent = posIndex >= 0 ? `Index ${posIndex}` : 'Floating';
    $('insp-data').textContent = String(target.data);
    $('insp-prev').textContent = findLabel(target.prevId, target.prevAddr);
    $('insp-next').textContent = findLabel(target.nextId, target.nextAddr);
  }

  /* ============================================================
     NODE & SVG ARROW RENDERER
  ============================================================ */
  function formatPtrCell(id, addr, snapshot) {
    if (!id) return 'NULL';
    if (id === snapshot.headId && snapshot.isCircular) return `${addr}`;
    return addr;
  }

  function buildNodeHtml(node, index, snapshot, isFloating = false) {
    const isDoubly = snapshot.isDoubly;
    const isHead = !isFloating && node.id === snapshot.headId;
    const isTail = !isFloating && node.id === snapshot.tailId;
    const isSelected = node.id === AppState.selectedNodeId;

    const classes = ['node-box'];
    if (isSelected) classes.push('selected');
    if (snapshot.deletingId === node.id) classes.push('state-deleting');
    else if (snapshot.foundId === node.id) classes.push('state-found');
    else if (snapshot.freshId === node.id) classes.push('state-fresh');
    else if (snapshot.activeIds && snapshot.activeIds.includes(node.id)) classes.push('state-active');
    else if (snapshot.visitedIds && snapshot.visitedIds.includes(node.id)) classes.push('state-visited');

    const badges = [];
    if (isHead) badges.push('<span class="ptr-badge badge-head">HEAD ▼</span>');
    if (isTail) badges.push('<span class="ptr-badge badge-tail">TAIL ▼</span>');

    const prevCell = isDoubly
      ? `<div class="cell cell-prev"><span class="cell-lbl">PREV</span><span class="cell-val">${formatPtrCell(node.prevId, node.prevAddr, snapshot)}</span></div>`
      : '';
    const dataCell = `<div class="cell cell-data"><span class="cell-lbl">DATA</span><span class="cell-val">${node.data}</span></div>`;
    const nextCell = `<div class="cell cell-next"><span class="cell-lbl">NEXT</span><span class="cell-val">${formatPtrCell(node.nextId, node.nextAddr, snapshot)}</span></div>`;

    const metaLine = isFloating ? `${node.addr} (new)` : `[${index}] ${node.addr}`;

    return `
      <div class="node-wrap" data-node-id="${node.id}">
        ${badges.length ? `<div class="ptr-badges">${badges.join('')}</div>` : ''}
        <div class="${classes.join(' ')}" data-select-id="${node.id}" title="Click to inspect node ${node.addr}">
          ${prevCell}${dataCell}${nextCell}
        </div>
        <div class="node-meta">${metaLine}</div>
      </div>
    `;
  }

  function renderSnapshot(snapshot) {
    // 1. Live Info Strip
    $('info-len').textContent = snapshot.size;
    $('info-head').textContent = snapshot.headId ? `${snapshot.headData} (${snapshot.headAddr})` : 'NULL';
    $('info-tail').textContent = snapshot.tailId ? `${snapshot.tailData} (${snapshot.tailAddr})` : 'NULL';
    $('info-empty').textContent = snapshot.size === 0 ? 'true' : 'false';
    $('info-circular').textContent = snapshot.isCircular ? 'Yes' : 'No';

    // 2. Floating Node Zone
    const floatZone = $('floating-zone');
    if (snapshot.floatingNode) {
      floatZone.classList.remove('hidden');
      floatZone.innerHTML = `<span class="floating-label">malloc() →</span>${buildNodeHtml(snapshot.floatingNode, -1, snapshot, true)}`;
    } else {
      floatZone.classList.add('hidden');
      floatZone.innerHTML = '';
    }

    // 3. Main Node Track
    const track = $('node-track');
    if (snapshot.nodes.length === 0) {
      track.innerHTML = `
        <div class="empty-state">
          <div class="empty-pointers">
            <span>HEAD → NULL</span>
            <span>TAIL → NULL</span>
          </div>
          <p>The list is empty. Insert a value from the left panel to begin.</p>
        </div>
      `;
      $('arrow-svg').innerHTML = '';
    } else {
      const parts = [];
      // Linear Doubly starts with NULL <- HEAD.prev
      if (snapshot.isDoubly && !snapshot.isCircular) {
        parts.push('<div class="null-box" id="head-null-box">NULL</div>');
      }
      snapshot.nodes.forEach((node, idx) => {
        parts.push(buildNodeHtml(node, idx, snapshot, false));
      });
      // Linear Singly & Doubly end with TAIL.next -> NULL
      if (!snapshot.isCircular) {
        parts.push('<div class="null-box" id="tail-null-box">NULL</div>');
      }
      track.innerHTML = parts.join('');
      requestAnimationFrame(() => drawSvgArrows(snapshot));
    }

    // 4. Inspector + Explanation + Code
    renderInspector(snapshot);
    renderExplanation(snapshot.explanation);
    renderCodePanel(AppState.currentOpKey, snapshot.codeHighlights || []);
  }

  /* ============================================================
     SVG POINTER ARROW DRAWING
  ============================================================ */
  function drawSvgArrows(snapshot) {
    const svg = $('arrow-svg');
    const track = $('node-track');
    if (!track || snapshot.nodes.length === 0) {
      if (svg) svg.innerHTML = '';
      return;
    }

    const w = Math.max(track.scrollWidth, track.clientWidth);
    const h = Math.max(track.scrollHeight, track.clientHeight);
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

    const trackRect = track.getBoundingClientRect();
    const boxMap = new Map();
    const indexMap = new Map();

    snapshot.nodes.forEach((n, idx) => {
      indexMap.set(n.id, idx);
      const boxEl = track.querySelector(`.node-box[data-select-id="${n.id}"]`);
      if (boxEl) {
        const r = boxEl.getBoundingClientRect();
        boxMap.set(n.id, {
          left: r.left - trackRect.left,
          right: r.right - trackRect.left,
          top: r.top - trackRect.top,
          bottom: r.bottom - trackRect.top,
          midX: (r.left + r.right) / 2 - trackRect.left,
          midY: (r.top + r.bottom) / 2 - trackRect.top,
        });
      }
    });

    const headNullEl = $('head-null-box');
    const tailNullEl = $('tail-null-box');
    const getRelRect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: r.left - trackRect.left,
        right: r.right - trackRect.left,
        midY: (r.top + r.bottom) / 2 - trackRect.top,
      };
    };
    const headNull = getRelRect(headNullEl);
    const tailNull = getRelRect(tailNullEl);

    const changedSet = new Set(
      (snapshot.changedPointers || []).map((c) => `${c.kind}:${c.fromId}->${c.toId}`)
    );

    const defs = `
      <defs>
        <marker id="mk-next" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,1 L7,4 L0,7 Z" fill="#ffb020" />
        </marker>
        <marker id="mk-next-hi" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto">
          <path d="M0,1 L7,4 L0,7 Z" fill="#fef08a" />
        </marker>
        <marker id="mk-prev" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,1 L7,4 L0,7 Z" fill="#38bdf8" />
        </marker>
        <marker id="mk-circ" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto">
          <path d="M0,1 L7,4 L0,7 Z" fill="#34d399" />
        </marker>
      </defs>
    `;

    const paths = [];
    const isDoubly = snapshot.isDoubly;
    const nCount = snapshot.nodes.length;
    const allBoxes = Array.from(boxMap.values());
    const maxBottom = allBoxes.reduce((m, b) => Math.max(m, b.bottom), 140);
    const minTop = allBoxes.reduce((m, b) => Math.min(m, b.top), 80);

    snapshot.nodes.forEach((node, i) => {
      const from = boxMap.get(node.id);
      if (!from) return;

      // 1. NEXT pointer arrow
      const yNext = from.midY - (isDoubly ? 8 : 0);
      const isNextHi = changedSet.has(`next:${node.id}->${node.nextId}`);
      const nextColor = isNextHi ? '#fef08a' : '#ffb020';
      const nextMarker = isNextHi ? 'url(#mk-next-hi)' : 'url(#mk-next)';
      const nextWidth = isNextHi ? 2.8 : 2;

      if (node.nextId === null) {
        if (i === nCount - 1 && tailNull) {
          paths.push(`<line x1="${from.right}" y1="${yNext}" x2="${tailNull.left - 4}" y2="${yNext}" stroke="${nextColor}" stroke-width="${nextWidth}" marker-end="${nextMarker}" />`);
        } else {
          // Intermediate reverse state: node 0's next points to NULL on left
          const x2 = Math.max(8, from.left - 36);
          paths.push(`<line x1="${from.left}" y1="${yNext}" x2="${x2 + 22}" y2="${yNext}" stroke="${nextColor}" stroke-width="${nextWidth}" marker-end="${nextMarker}" />`);
          paths.push(`<text x="${x2 - 2}" y="${yNext + 4}" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="10">NULL</text>`);
        }
      } else if (node.nextId === node.id) {
        // 1-node circular self loop for NEXT (below node)
        const x1 = from.right - 14;
        const x2 = from.left + 14;
        const cy = from.bottom + 42;
        paths.push(`<path d="M ${x1} ${from.bottom} C ${x1} ${cy}, ${x2} ${cy}, ${x2} ${from.bottom + 3}" fill="none" stroke="#34d399" stroke-width="2.4" marker-end="url(#mk-circ)" />`);
        paths.push(`<text x="${from.midX}" y="${cy + 4}" text-anchor="middle" fill="#34d399" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600">tail-&gt;next = head</text>`);
      } else {
        const to = boxMap.get(node.nextId);
        const toIdx = indexMap.get(node.nextId);
        if (to) {
          if (toIdx === i + 1) {
            paths.push(`<line x1="${from.right}" y1="${yNext}" x2="${to.left - 4}" y2="${yNext}" stroke="${nextColor}" stroke-width="${nextWidth}" marker-end="${nextMarker}" />`);
          } else if (toIdx === i - 1) {
            // Reversed link pointing left
            paths.push(`<line x1="${from.left}" y1="${yNext}" x2="${to.right + 4}" y2="${yNext}" stroke="${nextColor}" stroke-width="${nextWidth}" marker-end="${nextMarker}" />`);
          } else if (i === nCount - 1 && toIdx === 0) {
            // Circular TAIL->next = HEAD arc below track
            const x1 = from.right - 18;
            const x2 = to.left + 18;
            const arcY = maxBottom + 46;
            const midX = (x1 + x2) / 2;
            paths.push(`<path d="M ${x1} ${from.bottom} Q ${x1} ${arcY}, ${midX} ${arcY} T ${x2} ${to.bottom + 4}" fill="none" stroke="#34d399" stroke-width="2.4" stroke-dasharray="6 3" marker-end="url(#mk-circ)" />`);
            paths.push(`<rect x="${midX - 66}" y="${arcY - 11}" width="132" height="18" rx="6" fill="#0b0e16" stroke="rgba(52,211,153,0.45)" />`);
            paths.push(`<text x="${midX}" y="${arcY + 2}" text-anchor="middle" fill="#34d399" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600">TAIL-&gt;next = HEAD</text>`);
          } else {
            // Non-adjacent jump (e.g. reversal intermediate)
            const x1 = from.midX;
            const x2 = to.midX;
            const curveY = maxBottom + 32;
            paths.push(`<path d="M ${x1} ${from.bottom} Q ${(x1 + x2) / 2} ${curveY}, ${x2} ${to.bottom + 4}" fill="none" stroke="${nextColor}" stroke-width="${nextWidth}" marker-end="${nextMarker}" />`);
          }
        }
      }

      // 2. PREV pointer arrow (Doubly & Circular Doubly)
      if (isDoubly) {
        const yPrev = from.midY + 9;
        const isPrevHi = changedSet.has(`prev:${node.id}->${node.prevId}`);
        const prevColor = isPrevHi ? '#7dd3fc' : '#38bdf8';
        const prevWidth = isPrevHi ? 2.6 : 1.9;

        if (node.prevId === null) {
          if (i === 0 && headNull) {
            paths.push(`<line x1="${from.left}" y1="${yPrev}" x2="${headNull.right + 4}" y2="${yPrev}" stroke="${prevColor}" stroke-width="${prevWidth}" marker-end="url(#mk-prev)" />`);
          }
        } else if (node.prevId === node.id) {
          // 1-node circular self loop for PREV (above badges)
          const x1 = from.left + 14;
          const x2 = from.right - 14;
          const cy = Math.max(14, from.top - 54);
          paths.push(`<path d="M ${x1} ${from.top} C ${x1} ${cy}, ${x2} ${cy}, ${x2} ${from.top - 3}" fill="none" stroke="#38bdf8" stroke-width="2.2" marker-end="url(#mk-prev)" />`);
          paths.push(`<text x="${from.midX}" y="${cy - 3}" text-anchor="middle" fill="#38bdf8" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600">head-&gt;prev = tail</text>`);
        } else {
          const to = boxMap.get(node.prevId);
          const toIdx = indexMap.get(node.prevId);
          if (to) {
            if (toIdx === i - 1) {
              paths.push(`<line x1="${from.left}" y1="${yPrev}" x2="${to.right + 4}" y2="${yPrev}" stroke="${prevColor}" stroke-width="${prevWidth}" marker-end="url(#mk-prev)" />`);
            } else if (toIdx === i + 1) {
              // Flipped prev during reverse
              paths.push(`<line x1="${from.right}" y1="${yPrev}" x2="${to.left - 4}" y2="${yPrev}" stroke="${prevColor}" stroke-width="${prevWidth}" marker-end="url(#mk-prev)" />`);
            } else if (i === 0 && toIdx === nCount - 1) {
              // Circular HEAD->prev = TAIL arc above track
              const x1 = from.left + 18;
              const x2 = to.right - 18;
              const arcY = Math.max(22, minTop - 52);
              const midX = (x1 + x2) / 2;
              paths.push(`<path d="M ${x1} ${from.top} Q ${x1} ${arcY}, ${midX} ${arcY} T ${x2} ${to.top - 4}" fill="none" stroke="#38bdf8" stroke-width="2.3" stroke-dasharray="6 3" marker-end="url(#mk-prev)" />`);
              paths.push(`<rect x="${midX - 66}" y="${arcY - 11}" width="132" height="18" rx="6" fill="#0b0e16" stroke="rgba(56,189,248,0.45)" />`);
              paths.push(`<text x="${midX}" y="${arcY + 2}" text-anchor="middle" fill="#38bdf8" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600">HEAD-&gt;prev = TAIL</text>`);
            }
          }
        }
      }
    });

    svg.innerHTML = defs + paths.join('');
  }

  /* ============================================================
     PLAYBACK CONTROLLER (Play, Pause, Prev, Next, Reset)
  ============================================================ */
  function stopPlaying() {
    AppState.isPlaying = false;
    clearTimeout(AppState.playTimer);
    AppState.playTimer = null;
    updatePlaybackUI();
  }

  function updatePlaybackUI() {
    const total = AppState.steps.length;
    const idx = AppState.stepIndex;

    $('btn-prev').disabled = total === 0 || idx <= 0;
    $('btn-next').disabled = total === 0 || idx >= total - 1;
    $('btn-play').disabled = total <= 1;
    $('btn-reset').disabled = !AppState.beforeSnapshotState;

    if (total === 0) {
      $('step-indicator').textContent = 'Ready';
      $('btn-play').textContent = '▶ Play';
    } else {
      $('step-indicator').textContent = `Step ${idx + 1} / ${total}`;
      $('btn-play').textContent = AppState.isPlaying ? '⏸ Pause' : '▶ Play';
    }
  }

  function goToStep(index) {
    if (index < 0 || index >= AppState.steps.length) return;
    AppState.stepIndex = index;
    renderSnapshot(AppState.steps[index]);
    updatePlaybackUI();

    if (index === AppState.steps.length - 1 && AppState.pendingErrorToast) {
      showToast(AppState.pendingErrorToast, 'error');
      AppState.pendingErrorToast = null;
    }
  }

  function playNextTick() {
    if (!AppState.isPlaying) return;
    if (AppState.stepIndex >= AppState.steps.length - 1) {
      stopPlaying();
      return;
    }
    AppState.playTimer = setTimeout(() => {
      if (!AppState.isPlaying) return;
      goToStep(AppState.stepIndex + 1);
      playNextTick();
    }, getStepDelay());
  }

  function startPlaying() {
    if (AppState.steps.length <= 1) return;
    if (AppState.stepIndex >= AppState.steps.length - 1) {
      goToStep(0);
    }
    AppState.isPlaying = true;
    updatePlaybackUI();
    playNextTick();
  }

  function resetOperation() {
    stopPlaying();
    if (!AppState.beforeSnapshotState) return;
    AppState.list.restoreFromState(AppState.beforeSnapshotState);
    AppState.steps = [];
    AppState.stepIndex = 0;
    AppState.pendingErrorToast = null;
    const snap = AppState.list.snapshot({
      explanation: {
        operation: 'Operation Reset',
        affectedNode: 'Restored pre-operation list',
        pointerChanges: ['Reverted to state before last operation'],
        reason: 'Reset restores the exact node chain and pointers from before the last operation ran.',
        beginnerReason: 'We rewound the list back to how it looked right before the last action!',
        result: `Restored ${AppState.list.size} node(s).`,
      },
    });
    AppState.beforeSnapshotState = null;
    renderSnapshot(snap);
    updatePlaybackUI();
    setBanner('Reverted to the state prior to the last operation.', 'info');
  }

  /* ============================================================
     OPERATION DISPATCHER
  ============================================================ */
  function parseInputs() {
    const rawVal = $('val-input').value.trim();
    const rawPos = $('pos-input').value.trim();
    const val = rawVal === '' ? null : Number(rawVal);
    const pos = rawPos === '' ? null : Number(rawPos);
    return { rawVal, rawPos, val, pos };
  }

  function runOperation(opKey) {
    stopPlaying();
    setBanner(null);

    const { rawVal, rawPos, val, pos } = parseInputs();
    const list = AppState.list;

    try {
      if (['insHead', 'insTail', 'insPos', 'delVal', 'search'].includes(opKey)) {
        if (rawVal === '' || !Number.isFinite(val)) {
          throw new Error('Please enter a valid number in the Value field.');
        }
      }
      if (['insPos', 'delPos'].includes(opKey)) {
        if (rawPos === '' || !Number.isInteger(pos) || pos < 0) {
          throw new Error('Please enter a non-negative integer in the Position field.');
        }
      }

      AppState.beforeSnapshotState = list.cloneState();
      AppState.currentOpKey = opKey;
      AppState.pendingErrorToast = null;

      let res;
      let logCat = 'info';
      let opName = opKey;

      switch (opKey) {
        case 'insHead':
          res = list.insertAtBeginning(val);
          logCat = 'insert'; opName = 'Insert Beginning';
          break;
        case 'insTail':
          res = list.insertAtEnd(val);
          logCat = 'insert'; opName = 'Insert End';
          break;
        case 'insPos':
          res = list.insertAtPosition(val, pos);
          logCat = 'insert'; opName = `Insert @ ${pos}`;
          break;
        case 'delHead':
          res = list.deleteAtBeginning();
          logCat = 'delete'; opName = 'Delete Beginning';
          break;
        case 'delTail':
          res = list.deleteAtEnd();
          logCat = 'delete'; opName = 'Delete End';
          break;
        case 'delPos':
          res = list.deleteAtPosition(pos);
          logCat = 'delete'; opName = `Delete @ ${pos}`;
          break;
        case 'delVal':
          res = list.deleteByValue(val);
          logCat = 'delete'; opName = `Delete Value ${val}`;
          if (!res.found) AppState.pendingErrorToast = `Value ${val} was not found in the list.`;
          break;
        case 'search':
          res = list.search(val);
          logCat = 'info'; opName = `Search ${val}`;
          if (!res.found) AppState.pendingErrorToast = `Value ${val} was not found in the list.`;
          break;
        case 'traverseFwd':
          res = list.traverse('forward');
          logCat = 'info'; opName = 'Traverse Forward';
          break;
        case 'traverseBwd':
          res = list.traverse('backward');
          logCat = 'info'; opName = 'Traverse Backward';
          break;
        case 'reverse':
          res = list.reverse();
          logCat = 'warn'; opName = 'Reverse';
          break;
        case 'clear':
          res = list.clear();
          logCat = 'delete'; opName = 'Clear';
          break;
        default:
          throw new Error(`Unknown operation: ${opKey}`);
      }

      AppState.steps = res.steps;
      AppState.stepIndex = 0;
      addLog(logCat, opName, res.summary);
      goToStep(0);

      // In Learning Mode: start at step 0 paused (or auto-play gently if not learning mode)
      if (AppState.steps.length > 1) {
        if (AppState.learningMode) {
          setBanner('Learning Mode: Step 1 loaded. Use "Next Step" or "Play" to walk through pointer updates.', 'info');
        } else {
          startPlaying();
        }
      }
    } catch (err) {
      AppState.beforeSnapshotState = null;
      showToast(err.message, 'error');
      setBanner(err.message, 'error');
    }
  }

  /* ============================================================
     MODE SWITCHING & INITIALIZATION
  ============================================================ */
  function switchMode(newType) {
    stopPlaying();
    const values = AppState.list.toArray();
    AppState.type = newType;
    AppState.list = createLinkedList(newType);
    values.forEach((v) => AppState.list.insertAtEnd(v));

    AppState.steps = [];
    AppState.stepIndex = 0;
    AppState.beforeSnapshotState = null;
    AppState.selectedNodeId = AppState.list.head ? AppState.list.head.id : null;

    const meta = TYPE_META[newType];
    $('mode-tagline').textContent = meta.tagline;
    $('viz-title').textContent = meta.label;
    $('type-badge').textContent = `${meta.isCircular ? 'Circular' : 'Linear'} • ${meta.isDoubly ? '2-Way (PREV & NEXT)' : '1-Way (NEXT)'}`;

    // Update active tab styling
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const isAct = btn.dataset.type === newType;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });

    // Enable/disable Backward Traversal & legend items
    const bwdBtn = $('btn-traverse-bwd');
    bwdBtn.disabled = !meta.isDoubly;
    bwdBtn.title = meta.isDoubly
      ? 'Walk backward from TAIL to HEAD using PREV pointers'
      : 'Backward traversal is only available in Doubly & Circular Doubly lists';

    if (AppState.currentOpKey === 'traverseBwd' && !meta.isDoubly) {
      AppState.currentOpKey = 'traverseFwd';
    }

    $('leg-prev').classList.toggle('hidden', !meta.isDoubly);
    $('leg-circ').classList.toggle('hidden', !meta.isCircular);

    renderSnapshot(AppState.list.snapshot());
    updatePlaybackUI();
    setBanner(`Switched to ${meta.label}. Preserved ${values.length} node(s).`, 'info');
  }

  function loadSampleData() {
    stopPlaying();
    AppState.list = createLinkedList(AppState.type);
    [10, 20, 30].forEach((v) => AppState.list.insertAtEnd(v));
    AppState.steps = [];
    AppState.stepIndex = 0;
    AppState.beforeSnapshotState = null;
    AppState.selectedNodeId = AppState.list.head ? AppState.list.head.id : null;
    renderSnapshot(AppState.list.snapshot());
    updatePlaybackUI();
    addLog('info', 'Sample Data', 'Loaded [10, 20, 30]');
    showToast('Loaded sample list [10, 20, 30]', 'ok');
  }

  function populateComparisonTables() {
    $('struct-comp-body').innerHTML = STRUCTURAL_COMPARISON.map((row) => `
      <tr>
        <td>${escapeHtml(row.type)}</td>
        <td><code>${escapeHtml(row.fields)}</code></td>
        <td>${escapeHtml(row.direction)}</td>
        <td><code>${escapeHtml(row.tailNext)}</code></td>
        <td><code>${escapeHtml(row.headPrev)}</code></td>
        <td>${escapeHtml(row.memory)}</td>
        <td>${escapeHtml(row.bestUse)}</td>
      </tr>
    `).join('');

    const cxClass = (txt) => {
      if (txt === 'Not supported') return 'cx-na';
      if (txt.startsWith('O(1)') && !txt.includes('O(n)')) return 'cx-o1';
      return 'cx-on';
    };

    $('cx-comp-body').innerHTML = COMPLEXITY_COMPARISON.map((row) => `
      <tr>
        <td>${escapeHtml(row.op)}</td>
        <td class="${cxClass(row.singly)}">${escapeHtml(row.singly)}</td>
        <td class="${cxClass(row.doubly)}">${escapeHtml(row.doubly)}</td>
        <td class="${cxClass(row.circSingly)}">${escapeHtml(row.circSingly)}</td>
        <td class="${cxClass(row.circDoubly)}">${escapeHtml(row.circDoubly)}</td>
      </tr>
    `).join('');
  }

  /* ============================================================
     EVENT LISTENERS
  ============================================================ */
  function bindEvents() {
    // Mode switcher tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchMode(btn.dataset.type));
    });

    // Learning Mode toggle
    $('learning-toggle').addEventListener('click', () => {
      AppState.learningMode = !AppState.learningMode;
      $('learning-toggle').setAttribute('aria-pressed', String(AppState.learningMode));
      $('learning-state').textContent = AppState.learningMode ? 'ON' : 'OFF';
      $('learning-tip').classList.toggle('hidden', !AppState.learningMode);
      const currentSnap = AppState.steps[AppState.stepIndex] || AppState.list.snapshot();
      renderExplanation(currentSnap.explanation);
    });

    // Operation buttons
    document.addEventListener('click', (e) => {
      const opBtn = e.target.closest('[data-op]');
      if (opBtn && !opBtn.disabled) {
        runOperation(opBtn.dataset.op);
        return;
      }

      // Node selection for Pointer Inspector
      const nodeEl = e.target.closest('[data-select-id]');
      if (nodeEl) {
        AppState.selectedNodeId = Number(nodeEl.dataset.selectId);
        const snap = AppState.steps[AppState.stepIndex] || AppState.list.snapshot();
        renderSnapshot(snap);
      }
    });

    // Enter key on Value input inserts at end
    $('val-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runOperation('insTail');
    });

    // Playback buttons
    $('btn-prev').addEventListener('click', () => {
      stopPlaying();
      goToStep(AppState.stepIndex - 1);
    });

    $('btn-next').addEventListener('click', () => {
      stopPlaying();
      goToStep(AppState.stepIndex + 1);
    });

    $('btn-play').addEventListener('click', () => {
      if (AppState.isPlaying) stopPlaying();
      else startPlaying();
    });

    $('btn-reset').addEventListener('click', resetOperation);
    $('btn-sample').addEventListener('click', loadSampleData);
    $('btn-clear-log').addEventListener('click', () => {
      $('op-log').innerHTML = '';
    });

    // Redraw SVG arrows on resize
    window.addEventListener('resize', () => {
      const snap = AppState.steps[AppState.stepIndex] || AppState.list.snapshot();
      requestAnimationFrame(() => drawSvgArrows(snap));
    });
  }

  /* ============================================================
     BOOT
  ============================================================ */
  function init() {
    populateComparisonTables();
    bindEvents();
    [10, 20, 30].forEach((v) => AppState.list.insertAtEnd(v));
    AppState.selectedNodeId = AppState.list.head.id;
    switchMode('singly');
    setBanner(null);
    addLog('info', 'Initialized', 'Loaded Singly Linked List with [10, 20, 30]');
  }

  init();
})();
