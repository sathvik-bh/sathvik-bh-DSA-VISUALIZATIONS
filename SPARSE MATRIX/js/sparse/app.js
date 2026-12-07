import { initThemeToggle } from '../theme.js';
import {
  generateAlgorithmSteps,
  cloneMatrix,
  createZeroMatrix,
  computeSimpleTransposeStats,
  computeFastTransposeStats,
  matrixToTriplet,
} from './algorithms.js';
import { PRESET_LIBRARY, generateRandomSparseMatrix } from './presets.js';
import { getCodeSpec, highlightCLine } from './c-code.js';
import { calculateMemoryStats } from './memory.js';
import { EDUCATION_SECTIONS } from './education.js';
import {
  render3DMatrix,
  renderTripletTable,
  renderCsrView,
  renderCscView,
  renderLinkedListView,
  renderFastTransposeAux,
  renderMemoryComparisonBars,
} from './renderers.js';
import { DemoModeController } from './demo-mode.js';

initThemeToggle();

const OPERATIONS = [
  { id: 'intro', label: 'Introduction' },
  { id: 'dense-vs-sparse', label: 'Dense vs Sparse' },
  { id: 'triplet', label: 'Triplet (3-Tuple)' },
  { id: 'dense-to-sparse', label: 'Dense → Sparse' },
  { id: 'sparse-to-dense', label: 'Sparse → Dense' },
  { id: 'csr', label: 'CSR' },
  { id: 'csc', label: 'CSC' },
  { id: 'linked-list', label: 'Linked List' },
  { id: 'simple-transpose', label: 'Simple Transpose' },
  { id: 'fast-transpose', label: 'Fast Transpose' },
  { id: 'add', label: 'Addition (A + B)', dual: true },
  { id: 'subtract', label: 'Subtraction (A − B)', dual: true },
  { id: 'multiply', label: 'Multiply (A × B)', dual: true },
];

const state = {
  op: 'triplet',
  matrixA: cloneMatrix(PRESET_LIBRARY[0].matrixA),
  matrixB: cloneMatrix(PRESET_LIBRARY[0].matrixB),
  zeroPctA: 75,
  zeroPctB: 75,
  intBytes: 4,
  steps: [],
  currentStep: 0,
  isPlaying: false,
  speedMs: 750,
  timer: null,
  codeTab: 'c', // 'c' | 'pseudo'
  eduTab: 'overview',
  history: [],
  validationError: null,
};

// DOM References
const el = {
  opPills: document.getElementById('opPills'),
  validationBanner: document.getElementById('validationBanner'),
  validationMsg: document.getElementById('validationMsg'),
  editorBCard: document.getElementById('editorBCard'),
  presetSelect: document.getElementById('presetSelect'),
  // Matrix A editor
  rowsA: document.getElementById('rowsA'),
  colsA: document.getElementById('colsA'),
  zeroSliderA: document.getElementById('zeroSliderA'),
  zeroPctLabelA: document.getElementById('zeroPctLabelA'),
  gridA: document.getElementById('editableGridA'),
  // Matrix B editor
  rowsB: document.getElementById('rowsB'),
  colsB: document.getElementById('colsB'),
  zeroSliderB: document.getElementById('zeroSliderB'),
  zeroPctLabelB: document.getElementById('zeroPctLabelB'),
  gridB: document.getElementById('editableGridB'),
  // Playback
  btnPlayPause: document.getElementById('btnPlayPause'),
  btnPrev: document.getElementById('btnPrev'),
  btnNext: document.getElementById('btnNext'),
  btnRestart: document.getElementById('btnRestart'),
  btnFullscreen: document.getElementById('btnFullscreen'),
  speedSlider: document.getElementById('speedSlider'),
  speedLabel: document.getElementById('speedLabel'),
  stepBadge: document.getElementById('stepBadge'),
  progressFill: document.getElementById('progressFill'),
  timelineScrubber: document.getElementById('timelineScrubber'),
  // Stage
  vizStage: document.getElementById('vizStage'),
  stepPhaseTag: document.getElementById('stepPhaseTag'),
  stepNnzCounter: document.getElementById('stepNnzCounter'),
  stepTitle: document.getElementById('stepTitle'),
  stepDesc: document.getElementById('stepDesc'),
  vizPanelsRow: document.getElementById('vizPanelsRow'),
  transposeCompareSlot: document.getElementById('transposeCompareSlot'),
  // Code panel
  codeTitle: document.getElementById('codeTitle'),
  codeViewer: document.getElementById('codeViewer'),
  btnCopyCode: document.getElementById('btnCopyCode'),
  timeCompVal: document.getElementById('timeCompVal'),
  spaceCompVal: document.getElementById('spaceCompVal'),
  varsList: document.getElementById('varsList'),
  // Memory dashboard
  intBytesSelect: document.getElementById('intBytesSelect'),
  memMetricsGrid: document.getElementById('memMetricsGrid'),
  memBarsContainer: document.getElementById('memBarsContainer'),
  memAssumptionNote: document.getElementById('memAssumptionNote'),
  // History & Edu
  historyList: document.getElementById('historyList'),
  eduContent: document.getElementById('eduContent'),
  // Demo overlay
  demoOverlay: document.getElementById('demoOverlay'),
};

const demoController = new DemoModeController(el.demoOverlay, () => {
  // Resume studio cleanly if needed
});

function isDualOp(opId) {
  return opId === 'add' || opId === 'subtract' || opId === 'multiply';
}

function addHistoryEntry(action, detail) {
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  state.history.unshift({ time, action, detail });
  if (state.history.length > 25) state.history.pop();
  renderHistory();
}

function stopPlayback() {
  state.isPlaying = false;
  if (state.timer) {
    clearInterval(state.timer);
    state.timer = null;
  }
  updatePlaybackControls();
}

function startPlayback() {
  if (!state.steps.length) return;
  if (state.currentStep >= state.steps.length - 1) {
    state.currentStep = 0;
  }
  state.isPlaying = true;
  updatePlaybackControls();
  state.timer = setInterval(() => {
    if (state.currentStep < state.steps.length - 1) {
      state.currentStep++;
      renderVisualizationStep();
      updatePlaybackControls();
    } else {
      stopPlayback();
    }
  }, state.speedMs);
}

function recomputeAlgorithm(recordHistory = false) {
  stopPlayback();
  const res = generateAlgorithmSteps(state.op, state.matrixA, state.matrixB);
  if (!res.valid) {
    state.validationError = res.error;
    state.steps = [];
    state.currentStep = 0;
  } else {
    state.validationError = null;
    state.steps = res.steps;
    state.currentStep = 0;
    if (recordHistory) {
      const opMeta = OPERATIONS.find((o) => o.id === state.op);
      addHistoryEntry(opMeta ? opMeta.label : state.op, `${state.steps.length} steps generated`);
    }
  }
  renderAll();
}

function resizeMatrix(targetKey, newRows, newCols) {
  const prev = targetKey === 'A' ? state.matrixA : state.matrixB;
  const next = createZeroMatrix(newRows, newCols);
  for (let r = 0; r < Math.min(prev.length, newRows); r++) {
    for (let c = 0; c < Math.min(prev[0].length, newCols); c++) {
      next[r][c] = prev[r][c];
    }
  }
  if (targetKey === 'A') state.matrixA = next;
  else state.matrixB = next;
  addHistoryEntry(`Resize Matrix ${targetKey}`, `${newRows}×${newCols}`);
  recomputeAlgorithm();
}

function renderOperationPills() {
  el.opPills.innerHTML = OPERATIONS.map(
    (op) =>
      `<button type="button" class="op-pill ${op.id === state.op ? 'active' : ''}" data-op="${op.id}">${op.label}</button>`
  ).join('');

  el.opPills.querySelectorAll('[data-op]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.op = btn.dataset.op;
      el.editorBCard.hidden = !isDualOp(state.op);
      recomputeAlgorithm(true);
    });
  });

  el.editorBCard.hidden = !isDualOp(state.op);
}

function renderEditableMatrix(targetKey, matrix, container, rowsSel, colsSel) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  rowsSel.value = String(rows);
  colsSel.value = String(cols);

  container.style.gridTemplateColumns = `repeat(${cols}, 52px)`;
  container.innerHTML = '';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = matrix[r][c];
      const input = document.createElement('input');
      input.type = 'number';
      input.step = '1';
      input.className = `editable-cell-input ${val !== 0 ? 'is-nonzero' : ''}`;
      input.value = String(val);
      input.setAttribute('aria-label', `Matrix ${targetKey} row ${r} column ${c}`);
      input.title = `Matrix ${targetKey}[${r}][${c}]`;

      input.addEventListener('change', () => {
        const raw = input.value.trim();
        const parsed = Number(raw);
        if (raw === '' || !Number.isFinite(parsed) || !Number.isInteger(parsed)) {
          input.classList.add('is-invalid');
          state.validationError = `Invalid integer at Matrix ${targetKey}[${r}][${c}]. Please enter a whole number.`;
          renderValidationBanner();
          return;
        }
        input.classList.remove('is-invalid');
        matrix[r][c] = parsed;
        input.classList.toggle('is-nonzero', parsed !== 0);
        recomputeAlgorithm();
      });

      container.appendChild(input);
    }
  }
}

function renderValidationBanner() {
  if (state.validationError) {
    el.validationBanner.hidden = false;
    el.validationMsg.textContent = state.validationError;
  } else {
    el.validationBanner.hidden = true;
    el.validationMsg.textContent = '';
  }
}

function updatePlaybackControls() {
  const total = state.steps.length;
  const idx = state.currentStep;

  el.btnPlayPause.textContent = state.isPlaying ? '⏸ Pause' : '▶ Play';
  el.btnPlayPause.disabled = total <= 1 || Boolean(state.validationError);
  el.btnPrev.disabled = idx <= 0 || total === 0;
  el.btnNext.disabled = idx >= total - 1 || total === 0;
  el.btnRestart.disabled = total === 0;

  el.stepBadge.textContent = total > 0 ? `Step ${idx + 1} / ${total}` : 'Step 0 / 0';
  const pct = total > 1 ? Math.round((idx / (total - 1)) * 100) : total === 1 ? 100 : 0;
  el.progressFill.style.width = `${pct}%`;

  el.timelineScrubber.max = String(Math.max(0, total - 1));
  el.timelineScrubber.value = String(idx);
  el.timelineScrubber.disabled = total <= 1;
}

function renderVisualizationStep() {
  const step = state.steps[state.currentStep];
  el.vizPanelsRow.innerHTML = '';
  el.transposeCompareSlot.innerHTML = '';

  if (!step) {
    el.stepPhaseTag.textContent = state.validationError ? 'ERROR' : 'EMPTY';
    el.stepNnzCounter.textContent = 'Non-Zeros: 0';
    el.stepTitle.textContent = state.validationError ? 'Invalid Operation Inputs' : 'Ready to Visualize';
    el.stepDesc.textContent = state.validationError || 'Edit a matrix or choose a preset above to run the algorithm.';
    renderCodePanel(null);
    return;
  }

  el.stepPhaseTag.textContent = step.phase;
  el.stepNnzCounter.textContent = `Non-Zeros: ${step.nnzCounter}`;
  el.stepTitle.textContent = step.title;
  el.stepDesc.textContent = step.explanation;

  const makePanel = () => {
    const div = document.createElement('div');
    div.className = 'viz-subpanel';
    return div;
  };

  if (state.op === 'intro' || state.op === 'dense-vs-sparse' || state.op === 'triplet' || state.op === 'dense-to-sparse') {
    const pLeft = makePanel();
    render3DMatrix(pLeft, state.matrixA, step.cellStatesA, 'Original Dense Matrix A');
    const pRight = makePanel();
    renderTripletTable(pRight, step.tripletResult, step.activeTripletResIdx, 'Triplet Representation (0-based)', step.nnzCounter);
    el.vizPanelsRow.append(pLeft, pRight);
  } else if (state.op === 'sparse-to-dense') {
    const pLeft = makePanel();
    renderTripletTable(pLeft, step.tripletA, step.activeTripletAIdx, 'Input Triplet Table');
    const pRight = makePanel();
    render3DMatrix(pRight, step.resultMatrix, step.cellStatesResult, 'Reconstructed Dense Matrix');
    el.vizPanelsRow.append(pLeft, pRight);
  } else if (state.op === 'csr') {
    const pLeft = makePanel();
    render3DMatrix(pLeft, state.matrixA, step.cellStatesA, 'Original Matrix A');
    const pRight = makePanel();
    renderCsrView(pRight, step.csr);
    el.vizPanelsRow.append(pLeft, pRight);
  } else if (state.op === 'csc') {
    const pLeft = makePanel();
    render3DMatrix(pLeft, state.matrixA, step.cellStatesA, 'Original Matrix A');
    const pRight = makePanel();
    renderCscView(pRight, step.csc);
    el.vizPanelsRow.append(pLeft, pRight);
  } else if (state.op === 'linked-list') {
    const pLeft = makePanel();
    render3DMatrix(pLeft, state.matrixA, step.cellStatesA, 'Original Matrix A');
    const pRight = makePanel();
    renderLinkedListView(pRight, step.linkedList);
    el.vizPanelsRow.append(pLeft, pRight);
  } else if (state.op === 'simple-transpose' || state.op === 'fast-transpose') {
    const pMatA = makePanel();
    render3DMatrix(pMatA, state.matrixA, step.cellStatesA, 'Matrix A');
    const pTripA = makePanel();
    renderTripletTable(pTripA, step.tripletA, step.activeTripletAIdx, 'Input Triplet A');
    el.vizPanelsRow.append(pMatA, pTripA);

    if (state.op === 'fast-transpose' && step.aux) {
      const pAux = makePanel();
      renderFastTransposeAux(pAux, step.aux);
      el.vizPanelsRow.append(pAux);
    }

    const pResMat = makePanel();
    render3DMatrix(pResMat, step.resultMatrix, step.cellStatesResult, 'Transposed Matrix B (Aᵀ)');
    const pResTrip = makePanel();
    renderTripletTable(pResTrip, step.tripletResult, step.activeTripletResIdx, 'Transposed Triplet B', step.nnzCounter);
    el.vizPanelsRow.append(pResMat, pResTrip);

    // Side-by-side comparison of Simple Transpose vs Fast Transpose
    const tA = matrixToTriplet(state.matrixA);
    const sStats = computeSimpleTransposeStats(tA);
    const fStats = computeFastTransposeStats(tA);
    el.transposeCompareSlot.innerHTML = `
      <div class="transpose-compare-card">
        <div class="compare-col">
          <h4>Simple Transpose</h4>
          <p>Complexity: ${sStats.complexity}</p>
          <p>Column Scans: ${sStats.comparisons} checks</p>
        </div>
        <div class="compare-col">
          <h4>Fast Transpose</h4>
          <p>Complexity: ${fStats.complexity}</p>
          <p>Linear Operations: ${fStats.operations} ops</p>
        </div>
        <div class="compare-col">
          <h4>Current Step Metric</h4>
          <p>${state.op === 'fast-transpose' ? `Fast ops so far: ${step.aux?.fastOps ?? 0}` : `Comparisons so far: ${step.aux?.simpleOps ?? 0}`}</p>
          <p>Method: ${state.op === 'fast-transpose' ? 'Frequency + Prefix Sum' : 'Nested Col × NNZ Scan'}</p>
        </div>
      </div>
    `;
  } else if (isDualOp(state.op)) {
    const pA = makePanel();
    render3DMatrix(pA, state.matrixA, step.cellStatesA, 'Matrix A');
    const pB = makePanel();
    render3DMatrix(pB, state.matrixB, step.cellStatesB, 'Matrix B');
    const pRes = makePanel();
    render3DMatrix(pRes, step.resultMatrix, step.cellStatesResult, 'Result Matrix C');
    const pTripRes = makePanel();
    renderTripletTable(pTripRes, step.tripletResult, step.activeTripletResIdx, 'Result Sparse Triplet C', step.nnzCounter);
    el.vizPanelsRow.append(pA, pB, pRes, pTripRes);

    if (step.aux && step.aux.compareExpr) {
      el.transposeCompareSlot.innerHTML = `
        <div class="transpose-compare-card">
          <div class="compare-col">
            <h4>Active Calculation</h4>
            <p>${step.aux.compareExpr}</p>
          </div>
        </div>
      `;
    }
  }

  renderCodePanel(step);
}

function renderCodePanel(step) {
  const spec = getCodeSpec(state.op);
  el.codeTitle.textContent = spec.title;
  el.timeCompVal.textContent = spec.timeComplexity;
  el.spaceCompVal.textContent = spec.spaceComplexity;

  el.varsList.innerHTML = spec.variables
    .map((v) => `<div class="var-item"><code>${v.name}</code><span>${v.desc}</span></div>`)
    .join('');

  const lines = state.codeTab === 'c' ? spec.cCode : spec.pseudocode;
  const activeLine = step ? (state.codeTab === 'c' ? step.codeLine : step.pseudoLine) : null;

  el.codeViewer.innerHTML = lines
    .map((line, idx) => {
      const ln = idx + 1;
      const isActive = ln === activeLine;
      const rendered = state.codeTab === 'c' ? highlightCLine(line) : escapeHtml(line);
      return `<div class="code-line ${isActive ? 'is-active' : ''}" data-ln="${ln}"><span class="code-ln">${ln}</span><span>${rendered}</span></div>`;
    })
    .join('');

  const activeEl = el.codeViewer.querySelector('.code-line.is-active');
  if (activeEl) {
    activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderMemoryDashboard() {
  const stats = calculateMemoryStats(state.matrixA, state.intBytes, 8);
  el.memAssumptionNote.textContent = `Assumed sizes: sizeof(int) = ${stats.intBytes} bytes, sizeof(pointer) = ${stats.ptrBytes} bytes.`;

  const tripletNet = stats.triplet.savedBytes;
  const tripletCls = tripletNet >= 0 ? 'savings-pos' : 'savings-neg';

  el.memMetricsGrid.innerHTML = `
    <div class="metric-tile"><span class="metric-tile-label">Dimensions</span><span class="metric-tile-val">${stats.rows} × ${stats.cols}</span></div>
    <div class="metric-tile"><span class="metric-tile-label">Total Elements</span><span class="metric-tile-val">${stats.totalElements}</span></div>
    <div class="metric-tile"><span class="metric-tile-label">Zero Elements</span><span class="metric-tile-val">${stats.zeroCount}</span></div>
    <div class="metric-tile"><span class="metric-tile-label">Non-Zero (nnz)</span><span class="metric-tile-val">${stats.nnz}</span></div>
    <div class="metric-tile"><span class="metric-tile-label">Sparsity %</span><span class="metric-tile-val">${stats.sparsityPct.toFixed(1)}%</span></div>
    <div class="metric-tile"><span class="metric-tile-label">Dense Storage</span><span class="metric-tile-val">${stats.denseBytes} B</span></div>
    <div class="metric-tile"><span class="metric-tile-label">Triplet Storage</span><span class="metric-tile-val">${stats.triplet.bytes} B</span></div>
    <div class="metric-tile"><span class="metric-tile-label">CSR / CSC</span><span class="metric-tile-val">${stats.csr.bytes} / ${stats.csc.bytes} B</span></div>
    <div class="metric-tile">
      <span class="metric-tile-label">Triplet Net Savings</span>
      <span class="metric-tile-val ${tripletCls}">${tripletNet >= 0 ? '+' : '−'}${Math.abs(tripletNet)} B (${stats.triplet.savedPct.toFixed(1)}%)</span>
    </div>
  `;

  renderMemoryComparisonBars(el.memBarsContainer, stats);
}

function renderHistory() {
  if (!state.history.length) {
    el.historyList.innerHTML = `<p style="color:var(--text-muted);font-size:0.84rem;">No operations recorded yet.</p>`;
    return;
  }
  el.historyList.innerHTML = state.history
    .map(
      (h) => `
      <div class="history-item">
        <span><strong>${escapeHtml(h.action)}</strong> — ${escapeHtml(h.detail)}</span>
        <span style="color:var(--text-muted);font-family:var(--font-mono);">${h.time}</span>
      </div>
    `
    )
    .join('');
}

function renderEducationPanel() {
  const tab = state.eduTab;
  if (tab === 'overview') {
    const o = EDUCATION_SECTIONS.overview;
    el.eduContent.innerHTML = `
      <p><strong>Definition:</strong> ${o.definition}</p>
      <div class="viz-panels-row">
        <div class="app-tile">
          <h4>Why Sparse Matrices Are Used</h4>
          <ul>${o.whyUsed.map((x) => `<li>${x}</li>`).join('')}</ul>
        </div>
        <div class="app-tile">
          <h4>Advantages</h4>
          <ul>${o.advantages.map((x) => `<li>${x}</li>`).join('')}</ul>
        </div>
        <div class="app-tile">
          <h4>Disadvantages &amp; Trade-offs</h4>
          <ul>${o.disadvantages.map((x) => `<li>${x}</li>`).join('')}</ul>
        </div>
      </div>
    `;
  } else if (tab === 'formats') {
    el.eduContent.innerHTML = `
      <div style="overflow-x:auto;">
        <table class="edu-table">
          <thead><tr><th>Format</th><th>Data Structure</th><th>Lookup</th><th>Space Formula</th><th>Best Use Case</th></tr></thead>
          <tbody>
            ${EDUCATION_SECTIONS.representations
              .map(
                (r) =>
                  `<tr><td><strong>${r.name}</strong></td><td><code>${r.structure}</code></td><td>${r.lookup}</td><td><code>${r.space}</code></td><td>${r.bestFor}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  } else if (tab === 'applications') {
    el.eduContent.innerHTML = `
      <div class="apps-grid">
        ${EDUCATION_SECTIONS.applications
          .map((a) => `<div class="app-tile"><h4>${a.domain}</h4><p>${a.summary}</p></div>`)
          .join('')}
      </div>
    `;
  } else if (tab === 'complexity') {
    el.eduContent.innerHTML = `
      <div style="overflow-x:auto;">
        <table class="edu-table">
          <thead><tr><th>Algorithm / Operation</th><th>Time Complexity</th><th>Space Complexity</th><th>Notes</th></tr></thead>
          <tbody>
            ${EDUCATION_SECTIONS.complexities
              .map(
                (c) =>
                  `<tr><td><strong>${c.op}</strong></td><td><code>${c.time}</code></td><td><code>${c.space}</code></td><td>${c.note}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }
}

function renderAll() {
  renderOperationPills();
  renderEditableMatrix('A', state.matrixA, el.gridA, el.rowsA, el.colsA);
  renderEditableMatrix('B', state.matrixB, el.gridB, el.rowsB, el.colsB);
  renderValidationBanner();
  updatePlaybackControls();
  renderVisualizationStep();
  renderMemoryDashboard();
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function bindEvents() {
  // Presets dropdown
  el.presetSelect.innerHTML = PRESET_LIBRARY.map(
    (p) => `<option value="${p.id}">${p.name}</option>`
  ).join('');
  el.presetSelect.addEventListener('change', () => {
    const preset = PRESET_LIBRARY.find((p) => p.id === el.presetSelect.value);
    if (!preset) return;
    state.matrixA = cloneMatrix(preset.matrixA);
    state.matrixB = cloneMatrix(preset.matrixB);
    addHistoryEntry('Loaded Preset', preset.name);
    recomputeAlgorithm();
  });

  // Matrix A controls
  el.rowsA.addEventListener('change', () => resizeMatrix('A', Number(el.rowsA.value), state.matrixA[0].length));
  el.colsA.addEventListener('change', () => resizeMatrix('A', state.matrixA.length, Number(el.colsA.value)));
  el.zeroSliderA.addEventListener('input', () => {
    state.zeroPctA = Number(el.zeroSliderA.value);
    el.zeroPctLabelA.textContent = `${state.zeroPctA}%`;
  });
  document.getElementById('btnRandomA').addEventListener('click', () => {
    state.matrixA = generateRandomSparseMatrix(state.matrixA.length, state.matrixA[0].length, state.zeroPctA);
    addHistoryEntry('Random Matrix A', `${state.matrixA.length}×${state.matrixA[0].length} (${state.zeroPctA}% zeros)`);
    recomputeAlgorithm();
  });
  document.getElementById('btnClearA').addEventListener('click', () => {
    state.matrixA = createZeroMatrix(state.matrixA.length, state.matrixA[0].length);
    addHistoryEntry('Cleared Matrix A', `${state.matrixA.length}×${state.matrixA[0].length}`);
    recomputeAlgorithm();
  });

  // Matrix B controls
  el.rowsB.addEventListener('change', () => resizeMatrix('B', Number(el.rowsB.value), state.matrixB[0].length));
  el.colsB.addEventListener('change', () => resizeMatrix('B', state.matrixB.length, Number(el.colsB.value)));
  el.zeroSliderB.addEventListener('input', () => {
    state.zeroPctB = Number(el.zeroSliderB.value);
    el.zeroPctLabelB.textContent = `${state.zeroPctB}%`;
  });
  document.getElementById('btnRandomB').addEventListener('click', () => {
    state.matrixB = generateRandomSparseMatrix(state.matrixB.length, state.matrixB[0].length, state.zeroPctB);
    addHistoryEntry('Random Matrix B', `${state.matrixB.length}×${state.matrixB[0].length} (${state.zeroPctB}% zeros)`);
    recomputeAlgorithm();
  });
  document.getElementById('btnClearB').addEventListener('click', () => {
    state.matrixB = createZeroMatrix(state.matrixB.length, state.matrixB[0].length);
    addHistoryEntry('Cleared Matrix B', `${state.matrixB.length}×${state.matrixB[0].length}`);
    recomputeAlgorithm();
  });

  // Export CSV / JSON
  document.getElementById('btnExportJson').addEventListener('click', () => {
    const payload = {
      operation: state.op,
      matrixA: state.matrixA,
      tripletA: matrixToTriplet(state.matrixA),
      ...(isDualOp(state.op) ? { matrixB: state.matrixB, tripletB: matrixToTriplet(state.matrixB) } : {}),
    };
    downloadFile('sparse-matrix.json', JSON.stringify(payload, null, 2), 'application/json');
    addHistoryEntry('Exported JSON', `${state.matrixA.length}×${state.matrixA[0].length}`);
  });
  document.getElementById('btnExportCsv').addEventListener('click', () => {
    const csv = state.matrixA.map((row) => row.join(',')).join('\n');
    downloadFile('sparse-matrix-A.csv', csv, 'text/csv');
    addHistoryEntry('Exported CSV', 'Matrix A');
  });

  // Playback buttons
  el.btnPlayPause.addEventListener('click', () => {
    if (state.isPlaying) stopPlayback();
    else startPlayback();
  });
  el.btnNext.addEventListener('click', () => {
    stopPlayback();
    if (state.currentStep < state.steps.length - 1) {
      state.currentStep++;
      renderVisualizationStep();
      updatePlaybackControls();
    }
  });
  el.btnPrev.addEventListener('click', () => {
    stopPlayback();
    if (state.currentStep > 0) {
      state.currentStep--;
      renderVisualizationStep();
      updatePlaybackControls();
    }
  });
  el.btnRestart.addEventListener('click', () => {
    stopPlayback();
    state.currentStep = 0;
    renderVisualizationStep();
    updatePlaybackControls();
  });
  el.timelineScrubber.addEventListener('input', () => {
    stopPlayback();
    state.currentStep = Number(el.timelineScrubber.value);
    renderVisualizationStep();
    updatePlaybackControls();
  });
  el.speedSlider.addEventListener('input', () => {
    state.speedMs = Number(el.speedSlider.value);
    el.speedLabel.textContent = `${state.speedMs} ms`;
    if (state.isPlaying) {
      stopPlayback();
      startPlayback();
    }
  });

  el.btnFullscreen.addEventListener('click', () => {
    if (document.fullscreenElement === el.vizStage) {
      document.exitFullscreen().catch(() => {});
    } else if (el.vizStage.requestFullscreen) {
      el.vizStage.requestFullscreen().catch(() => {});
    }
  });

  // Code tabs & Copy
  document.querySelectorAll('[data-code-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.codeTab = btn.dataset.codeTab;
      document.querySelectorAll('[data-code-tab]').forEach((b) => b.classList.toggle('active', b === btn));
      renderCodePanel(state.steps[state.currentStep] || null);
    });
  });

  el.btnCopyCode.addEventListener('click', async () => {
    const spec = getCodeSpec(state.op);
    const text = (state.codeTab === 'c' ? spec.cCode : spec.pseudocode).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      el.btnCopyCode.textContent = '✓ Copied';
      setTimeout(() => (el.btnCopyCode.textContent = 'Copy Code'), 1500);
    } catch {
      el.btnCopyCode.textContent = 'Copy failed';
    }
  });

  // Memory int size
  el.intBytesSelect.addEventListener('change', () => {
    state.intBytes = Number(el.intBytesSelect.value);
    renderMemoryDashboard();
  });

  // Educational tabs
  document.querySelectorAll('[data-edu-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.eduTab = btn.dataset.eduTab;
      document.querySelectorAll('[data-edu-tab]').forEach((b) => b.classList.toggle('active', b === btn));
      renderEducationPanel();
    });
  });

  // Demo mode triggers
  document.getElementById('btnLaunchDemo').addEventListener('click', () => {
    stopPlayback();
    demoController.open();
  });
  document.querySelector('[data-demo-close]').addEventListener('click', () => demoController.close());
  document.querySelector('[data-demo-fullscreen]').addEventListener('click', () => demoController.toggleFullscreen());
  document.querySelector('[data-demo-play]').addEventListener('click', () => demoController.togglePlay());
  document.querySelector('[data-demo-prev-step]').addEventListener('click', () => {
    demoController.stopAutoPlay();
    demoController.prevStep();
  });
  document.querySelector('[data-demo-next-step]').addEventListener('click', () => {
    demoController.stopAutoPlay();
    demoController.nextStep();
  });
  document.querySelector('[data-demo-prev-stage]').addEventListener('click', () => demoController.loadStage(demoController.stageIdx - 1));
  document.querySelector('[data-demo-next-stage]').addEventListener('click', () => demoController.loadStage(demoController.stageIdx + 1));

  // Keyboard shortcuts for animation controls
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (!el.demoOverlay.hidden) {
      if (e.key === 'Escape') demoController.close();
      else if (e.key === 'ArrowRight') { demoController.stopAutoPlay(); demoController.nextStep(); }
      else if (e.key === 'ArrowLeft') { demoController.stopAutoPlay(); demoController.prevStep(); }
      else if (e.key === ' ') { e.preventDefault(); demoController.togglePlay(); }
      return;
    }

    if (e.key === ' ') {
      e.preventDefault();
      if (state.isPlaying) stopPlayback();
      else startPlayback();
    } else if (e.key === 'ArrowRight') {
      stopPlayback();
      if (state.currentStep < state.steps.length - 1) {
        state.currentStep++;
        renderVisualizationStep();
        updatePlaybackControls();
      }
    } else if (e.key === 'ArrowLeft') {
      stopPlayback();
      if (state.currentStep > 0) {
        state.currentStep--;
        renderVisualizationStep();
        updatePlaybackControls();
      }
    } else if (e.key.toLowerCase() === 'r') {
      stopPlayback();
      state.currentStep = 0;
      renderVisualizationStep();
      updatePlaybackControls();
    } else if (e.key.toLowerCase() === 'f') {
      el.btnFullscreen.click();
    }
  });
}

function initFromQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const op = params.get('op');
  if (op && OPERATIONS.some((o) => o.id === op)) {
    state.op = op;
    if (op === 'multiply') {
      const mulPreset = PRESET_LIBRARY.find((p) => p.id === 'multiply-pair');
      if (mulPreset) {
        state.matrixA = cloneMatrix(mulPreset.matrixA);
        state.matrixB = cloneMatrix(mulPreset.matrixB);
        el.presetSelect.value = 'multiply-pair';
      }
    }
  }
  recomputeAlgorithm(true);
  renderEducationPanel();
  if (params.get('demo') === '1') {
    demoController.open();
  }
}

bindEvents();
initFromQueryParams();
