import { initThemeToggle } from './theme.js';

initThemeToggle();

const SAMPLE_GRID = [
  [0, 0, 9, 0],
  [5, 0, 0, 0],
  [0, 0, 0, -3],
  [0, 7, 0, 0],
];

const NON_ZEROS = [
  { r: 0, c: 2, v: 9 },
  { r: 1, c: 0, v: 5 },
  { r: 2, c: 3, v: -3 },
  { r: 3, c: 1, v: 7 },
];

function initHeroPreview() {
  const gridEl = document.getElementById('heroMatrixGrid');
  const tripletEl = document.getElementById('heroTripletList');
  const captionEl = document.getElementById('heroPreviewCaption');
  if (!gridEl || !tripletEl || !captionEl) return;

  let scanIdx = 0;
  const totalCells = 16;

  function render() {
    const curR = Math.floor(scanIdx / 4);
    const curC = scanIdx % 4;
    const curVal = SAMPLE_GRID[curR][curC];

    gridEl.innerHTML = '';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = SAMPLE_GRID[r][c];
        const cell = document.createElement('div');
        let stateClass = val === 0 ? 'state-zero' : 'state-nonzero';

        const cellPos = r * 4 + c;
        if (cellPos === scanIdx) {
          stateClass = val !== 0 ? 'state-transfer' : 'state-active';
        } else if (cellPos < scanIdx && val !== 0) {
          stateClass = 'state-done';
        }

        cell.className = `matrix-cell-3d preview-cell ${stateClass}`;
        cell.textContent = String(val);
        gridEl.appendChild(cell);
      }
    }

    const foundSoFar = NON_ZEROS.filter((item) => item.r * 4 + item.c <= scanIdx);
    const rowsHtml = [
      `<div class="preview-triplet-row is-header"><span>4</span><span>4</span><span>${foundSoFar.length}</span></div>`,
      ...foundSoFar.map((item, idx) => {
        const isJustFound = item.r === curR && item.c === curC;
        return `<div class="preview-triplet-row ${isJustFound ? 'is-highlight' : ''}"><span>${item.r}</span><span>${item.c}</span><span>${item.v}</span></div>`;
      }),
    ].join('');
    tripletEl.innerHTML = rowsHtml;

    if (curVal !== 0) {
      captionEl.textContent = `Scanning (${curR}, ${curC}) = ${curVal} → non-zero! Transferring tuple (${curR}, ${curC}, ${curVal}) into Triplet table.`;
    } else {
      captionEl.textContent = `Scanning (${curR}, ${curC}) = 0 → skipping zero element to save memory.`;
    }

    scanIdx = (scanIdx + 1) % totalCells;
  }

  render();
  setInterval(render, 1200);
}

initHeroPreview();
