/**
 * Presentation / Demo Mode Controller
 * Projector-friendly guided walkthrough for college-level DSA evaluations.
 */
import { generateAlgorithmSteps } from './algorithms.js';
import { calculateMemoryStats } from './memory.js';
import {
  render3DMatrix,
  renderTripletTable,
  renderFastTransposeAux,
  renderMemoryComparisonBars,
} from './renderers.js';

const DEMO_MATRIX_A = [
  [0, 0, 9, 0, 0],
  [5, 0, 0, -3, 0],
  [0, 0, 0, 0, 8],
  [0, 7, 0, 0, 0],
];

const DEMO_MATRIX_B = [
  [0, 2, 0, 0, 0],
  [-5, 0, 0, 6, 0],
  [0, 0, 4, 0, -8],
  [0, 7, 0, 0, 1],
];

const DEMO_STAGES = [
  {
    id: 'intro',
    label: '1. Why Sparse?',
    op: 'intro',
    headline: 'What Is a Sparse Matrix & Why Compress It?',
    summary:
      'In this 4×5 matrix (20 total cells), 16 elements are 0 (80% sparsity) and only 4 are non-zero. Storing zeros wastes RAM and CPU cycles.',
  },
  {
    id: 'triplet',
    label: '2. Triplet Conversion',
    op: 'triplet',
    headline: '3-Tuple (Triplet) Representation',
    summary:
      'Row 0 records metadata [rows, cols, nnz]. Each non-zero element is extracted as (row, col, value) using 0-based indexing.',
  },
  {
    id: 'fast-transpose',
    label: '3. Fast Transpose',
    op: 'fast-transpose',
    headline: 'Fast Transpose: O(cols + nnz) Direct Placement',
    summary:
      'Instead of scanning every column O(cols × nnz) times, Fast Transpose counts column frequencies (rowTerms) and prefix sums (startingPos) to place elements in a single pass.',
  },
  {
    id: 'add',
    label: '4. Sparse Addition',
    op: 'add',
    headline: 'Sparse Matrix Addition (A + B) via 2-Pointer Merge',
    summary:
      'Merges Triplet A and Triplet B in O(nnzA + nnzB). Notice how (1,0): 5 + (-5) = 0 cancels out and is automatically omitted!',
  },
  {
    id: 'memory',
    label: '5. Memory Savings',
    op: 'memory',
    headline: 'Memory Efficiency & Storage Trade-off',
    summary:
      'Compare Dense vs Triplet, CSR, CSC, and Linked List bytes (assuming sizeof(int) = 4 bytes). Larger sparse matrices yield massive savings.',
  },
];

export class DemoModeController {
  constructor(overlayEl, onExitCallback) {
    this.overlay = overlayEl;
    this.onExit = onExitCallback;
    this.stageIdx = 0;
    this.steps = [];
    this.stepIdx = 0;
    this.timer = null;
    this.isPlaying = false;
  }

  open() {
    this.overlay.hidden = false;
    this.loadStage(0);
  }

  close() {
    this.stopAutoPlay();
    if (document.fullscreenElement === this.overlay) {
      document.exitFullscreen().catch(() => {});
    }
    this.overlay.hidden = true;
    if (this.onExit) this.onExit();
  }

  toggleFullscreen() {
    if (document.fullscreenElement === this.overlay) {
      document.exitFullscreen().catch(() => {});
    } else if (this.overlay.requestFullscreen) {
      this.overlay.requestFullscreen().catch(() => {});
    }
  }

  loadStage(idx) {
    this.stopAutoPlay();
    this.stageIdx = Math.max(0, Math.min(DEMO_STAGES.length - 1, idx));
    const stage = DEMO_STAGES[this.stageIdx];

    if (stage.op === 'memory') {
      this.steps = [];
      this.stepIdx = 0;
    } else {
      const res = generateAlgorithmSteps(stage.op, DEMO_MATRIX_A, DEMO_MATRIX_B);
      this.steps = res.steps || [];
      this.stepIdx = 0;
    }
    this.render();
  }

  nextStep() {
    if (this.steps.length === 0) return;
    if (this.stepIdx < this.steps.length - 1) {
      this.stepIdx++;
      this.render();
    } else {
      this.stopAutoPlay();
    }
  }

  prevStep() {
    if (this.steps.length === 0) return;
    if (this.stepIdx > 0) {
      this.stepIdx--;
      this.render();
    }
  }

  togglePlay() {
    if (this.steps.length === 0) return;
    if (this.isPlaying) {
      this.stopAutoPlay();
    } else {
      if (this.stepIdx >= this.steps.length - 1) this.stepIdx = 0;
      this.isPlaying = true;
      this.renderControls();
      this.timer = setInterval(() => {
        if (this.stepIdx < this.steps.length - 1) {
          this.stepIdx++;
          this.render();
        } else {
          this.stopAutoPlay();
        }
      }, 950);
    }
  }

  stopAutoPlay() {
    this.isPlaying = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.renderControls();
  }

  renderControls() {
    const playBtn = this.overlay.querySelector('[data-demo-play]');
    if (playBtn) {
      playBtn.textContent = this.isPlaying ? '⏸ Pause' : '▶ Play Step-by-Step';
    }
    const prevStageBtn = this.overlay.querySelector('[data-demo-prev-stage]');
    const nextStageBtn = this.overlay.querySelector('[data-demo-next-stage]');
    if (prevStageBtn) prevStageBtn.disabled = this.stageIdx === 0;
    if (nextStageBtn) nextStageBtn.disabled = this.stageIdx === DEMO_STAGES.length - 1;
  }

  render() {
    const stage = DEMO_STAGES[this.stageIdx];
    const pillsEl = this.overlay.querySelector('[data-demo-pills]');
    if (pillsEl) {
      pillsEl.innerHTML = DEMO_STAGES.map(
        (s, i) =>
          `<button type="button" class="demo-stage-pill ${i === this.stageIdx ? 'active' : ''}" data-demo-stage="${i}">${s.label}</button>`
      ).join('');
      pillsEl.querySelectorAll('[data-demo-stage]').forEach((btn) => {
        btn.addEventListener('click', () => this.loadStage(Number(btn.dataset.demoStage)));
      });
    }

    const headlineEl = this.overlay.querySelector('[data-demo-headline]');
    const summaryEl = this.overlay.querySelector('[data-demo-summary]');
    const stepTextEl = this.overlay.querySelector('[data-demo-step-text]');
    const stepBadgeEl = this.overlay.querySelector('[data-demo-step-badge]');
    const leftVizEl = this.overlay.querySelector('[data-demo-left]');
    const rightVizEl = this.overlay.querySelector('[data-demo-right]');

    if (headlineEl) headlineEl.textContent = stage.headline;
    if (summaryEl) summaryEl.textContent = stage.summary;

    if (stage.op === 'memory') {
      // Showcase a larger 8x10 sparse sample alongside current 4x5 to clearly demonstrate savings
      const demoLarge = Array.from({ length: 8 }, (_, r) =>
        Array.from({ length: 10 }, (__, c) => ((r * 3 + c * 5) % 13 === 0 ? r + c + 1 : 0))
      );
      const statsSmall = calculateMemoryStats(DEMO_MATRIX_A, 4, 8);
      const statsLarge = calculateMemoryStats(demoLarge, 4, 8);

      if (stepBadgeEl) stepBadgeEl.textContent = 'Memory Dashboard';
      if (stepTextEl) {
        stepTextEl.textContent =
          `On our 4×5 matrix (16 zeros, 4 non-zeros): Dense = ${statsSmall.denseBytes} B vs Triplet = ${statsSmall.triplet.bytes} B (+${statsSmall.triplet.savedBytes} B saved). On an 8×10 sparse matrix (${statsLarge.sparsityPct.toFixed(1)}% sparse, ${statsLarge.nnz} non-zeros): Dense = ${statsLarge.denseBytes} B vs CSR = ${statsLarge.csr.bytes} B (${statsLarge.csr.savedPct.toFixed(1)}% saved!).`;
      }

      leftVizEl.innerHTML = `<div class="viz-subpanel" id="demoMemSmall"></div>`;
      rightVizEl.innerHTML = `<div class="viz-subpanel" id="demoMemLarge"></div>`;
      renderMemoryComparisonBars(leftVizEl.querySelector('#demoMemSmall'), statsSmall);
      renderMemoryComparisonBars(rightVizEl.querySelector('#demoMemLarge'), statsLarge);
      this.renderControls();
      return;
    }

    const step = this.steps[this.stepIdx];
    if (!step) return;

    if (stepBadgeEl) stepBadgeEl.textContent = `Step ${this.stepIdx + 1} / ${this.steps.length}`;
    if (stepTextEl) stepTextEl.textContent = `${step.title}: ${step.explanation}`;

    leftVizEl.innerHTML = '';
    rightVizEl.innerHTML = '';

    if (stage.op === 'add') {
      const panelA = document.createElement('div');
      panelA.className = 'viz-subpanel';
      const panelB = document.createElement('div');
      panelB.className = 'viz-subpanel';
      render3DMatrix(panelA, DEMO_MATRIX_A, step.cellStatesA, 'Matrix A');
      render3DMatrix(panelB, DEMO_MATRIX_B, step.cellStatesB, 'Matrix B');
      leftVizEl.append(panelA, panelB);

      const panelRes = document.createElement('div');
      panelRes.className = 'viz-subpanel';
      render3DMatrix(panelRes, step.resultMatrix, step.cellStatesResult, 'Result (A + B)');
      const panelTrip = document.createElement('div');
      panelTrip.className = 'viz-subpanel';
      renderTripletTable(panelTrip, step.tripletResult, step.activeTripletResIdx, 'Result Triplet', step.nnzCounter);
      rightVizEl.append(panelRes, panelTrip);
    } else if (stage.op === 'fast-transpose') {
      const panelA = document.createElement('div');
      panelA.className = 'viz-subpanel';
      render3DMatrix(panelA, DEMO_MATRIX_A, step.cellStatesA, 'Original Matrix A');
      const panelAux = document.createElement('div');
      panelAux.className = 'viz-subpanel';
      renderFastTransposeAux(panelAux, step.aux);
      leftVizEl.append(panelA, panelAux);

      const panelRes = document.createElement('div');
      panelRes.className = 'viz-subpanel';
      render3DMatrix(panelRes, step.resultMatrix, step.cellStatesResult, 'Transposed Matrix Aᵀ');
      const panelTrip = document.createElement('div');
      panelTrip.className = 'viz-subpanel';
      renderTripletTable(panelTrip, step.tripletResult, step.activeTripletResIdx, 'Transposed Triplet B', step.nnzCounter);
      rightVizEl.append(panelRes, panelTrip);
    } else {
      const panelA = document.createElement('div');
      panelA.className = 'viz-subpanel';
      render3DMatrix(panelA, DEMO_MATRIX_A, step.cellStatesA, 'Original Matrix A');
      leftVizEl.append(panelA);

      const panelTrip = document.createElement('div');
      panelTrip.className = 'viz-subpanel';
      renderTripletTable(panelTrip, step.tripletResult, step.activeTripletResIdx, 'Triplet Table', step.nnzCounter);
      rightVizEl.append(panelTrip);
    }

    this.renderControls();
  }
}
