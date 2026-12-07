/**
 * Shared DOM Renderers for 3D Matrix Grids, Triplet Tables, CSR/CSC Arrays,
 * Linked Lists, Fast Transpose Auxiliary Arrays, and Memory Comparison Bars.
 */

export function render3DMatrix(container, matrix, cellStates = {}, title = 'Matrix', emptyMsg = 'No matrix data') {
  if (!container) return;
  if (!matrix || matrix.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted);margin:0;">${emptyMsg}</p>`;
    return;
  }

  const rows = matrix.length;
  const cols = matrix[0].length;

  const colHeaders = Array.from({ length: cols }, (_, c) => `<span class="idx-label">c${c}</span>`).join('');
  const rowHtml = matrix
    .map((row, r) => {
      const cells = row
        .map((val, c) => {
          const key = `${r},${c}`;
          const overrideState = cellStates[key];
          let stateClass = val === 0 ? 'state-zero' : 'state-nonzero';
          if (overrideState) {
            stateClass = `state-${overrideState}`;
          }
          return `
            <div class="matrix-cell-3d viz-cell ${stateClass}" title="Row ${r}, Col ${c}, Value = ${val}">
              <span>${val}</span>
              <span class="viz-cell-coord">(${r},${c})</span>
            </div>
          `;
        })
        .join('');

      return `
        <div class="matrix-row-wrap">
          <span class="idx-label">r${r}</span>
          <div class="viz-matrix-grid" style="grid-template-columns: repeat(${cols}, minmax(48px, auto));">
            ${cells}
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="viz-subpanel-header">
      <span>${title}</span>
      <span class="pill">${rows} × ${cols} (0-based)</span>
    </div>
    <div class="matrix-3d-stage matrix-with-indices">
      <div class="col-index-row" style="grid-template-columns: repeat(${cols}, minmax(48px, auto));">
        ${colHeaders}
      </div>
      ${rowHtml}
    </div>
  `;
}

export function renderTripletTable(container, triplet, activeIdx = null, title = 'Triplet (3-Tuple)', nnzBadge = null) {
  if (!container) return;
  if (!triplet || triplet.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted);margin:0;">No triplet entries yet.</p>`;
    return;
  }

  const rowsHtml = triplet
    .map((entry, idx) => {
      const classes = [];
      if (idx === 0 || entry.isHeader) classes.push('is-header');
      if (activeIdx === idx) classes.push('is-active');
      const roleNote = idx === 0 ? 'Header' : `#${idx}`;
      return `
        <tr class="${classes.join(' ')}" title="${idx === 0 ? 'Row 0 stores [Total Rows, Total Cols, Non-Zero Count]' : `Entry ${idx}: row=${entry.row}, col=${entry.col}, val=${entry.val}`}">
          <td>${roleNote}</td>
          <td>${entry.row}</td>
          <td>${entry.col}</td>
          <td>${entry.val}</td>
        </tr>
      `;
    })
    .join('');

  const badgeText = nnzBadge !== null ? `nnz = ${nnzBadge}` : `nnz = ${triplet[0].val}`;

  container.innerHTML = `
    <div class="viz-subpanel-header">
      <span>${title}</span>
      <span class="pill">${badgeText}</span>
    </div>
    <table class="triplet-table" aria-label="${title}">
      <thead>
        <tr>
          <th>Idx</th>
          <th>Row</th>
          <th>Col</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
  `;
}

function renderArrayStrip(label, arr, activeIdx = null, activeClass = 'is-active') {
  if (!arr || arr.length === 0) {
    return `
      <div>
        <div class="array-strip-label">${label} [empty]</div>
        <div class="array-strip"><span class="linked-null">[] (0 elements)</span></div>
      </div>
    `;
  }
  const slots = arr
    .map((val, idx) => {
      const cls = idx === activeIdx ? activeClass : '';
      return `
        <div class="array-slot ${cls}">
          <span class="array-slot-idx">[${idx}]</span>
          <span class="array-slot-val">${val === null ? '—' : val}</span>
        </div>
      `;
    })
    .join('');

  return `
    <div>
      <div class="array-strip-label">${label} (len = ${arr.length})</div>
      <div class="array-strip">${slots}</div>
    </div>
  `;
}

export function renderCsrView(container, csr) {
  if (!container || !csr) return;
  container.innerHTML = `
    <div class="viz-subpanel-header">
      <span>Compressed Sparse Row (CSR)</span>
      <span class="pill">values + colIndex + rowPtr</span>
    </div>
    <div class="array-strip-group">
      ${renderArrayStrip('values[]', csr.values, csr.activeValIdx, 'is-transfer')}
      ${renderArrayStrip('colIndex[]', csr.colIndex, csr.activeValIdx, 'is-transfer')}
      ${renderArrayStrip('rowPtr[]', csr.rowPtr, csr.activePtrIdx, 'is-active')}
    </div>
  `;
}

export function renderCscView(container, csc) {
  if (!container || !csc) return;
  container.innerHTML = `
    <div class="viz-subpanel-header">
      <span>Compressed Sparse Column (CSC)</span>
      <span class="pill">values + rowIndex + colPtr</span>
    </div>
    <div class="array-strip-group">
      ${renderArrayStrip('values[]', csc.values, csc.activeValIdx, 'is-transfer')}
      ${renderArrayStrip('rowIndex[]', csc.rowIndex, csc.activeValIdx, 'is-transfer')}
      ${renderArrayStrip('colPtr[]', csc.colPtr, csc.activePtrIdx, 'is-active')}
    </div>
  `;
}

export function renderLinkedListView(container, linkedList) {
  if (!container || !linkedList) return;
  const rowsHtml = linkedList.rows
    .map((nodes, r) => {
      const nodesHtml = nodes
        .map((n) => {
          return `
            <span class="linked-arrow">→</span>
            <div class="linked-node ${n.highlight ? 'is-highlight' : ''}" title="Node(row=${n.row}, col=${n.col}, val=${n.val})">
              <span>r:${n.row}</span>
              <span>c:${n.col}</span>
              <span><strong>${n.val}</strong></span>
            </div>
          `;
        })
        .join('');

      return `
        <div class="linked-row">
          <span class="linked-head">head[${r}]</span>
          ${nodesHtml}
          <span class="linked-arrow">→</span>
          <span class="linked-null">NULL</span>
        </div>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="viz-subpanel-header">
      <span>Row-Linked List Nodes</span>
      <span class="pill">Node(row, col, val, next*)</span>
    </div>
    <div class="linked-rows-container">
      ${rowsHtml}
    </div>
  `;
}

export function renderFastTransposeAux(container, aux) {
  if (!container || !aux) return;
  container.innerHTML = `
    <div class="viz-subpanel-header">
      <span>Fast Transpose Auxiliary Arrays</span>
      <span class="pill">O(cols + nnz)</span>
    </div>
    <div class="array-strip-group">
      ${renderArrayStrip('rowTerms[] (Column Frequency)', aux.rowTerms, aux.activeTermIdx, 'is-active')}
      ${renderArrayStrip('startingPos[] (Direct Write Index)', aux.startingPos, aux.activePosIdx, 'is-transfer')}
    </div>
  `;
}

export function renderMemoryComparisonBars(container, stats) {
  if (!container || !stats) return;

  const maxBytes = Math.max(
    stats.denseBytes,
    stats.triplet.bytes,
    stats.csr.bytes,
    stats.csc.bytes,
    stats.linkedList.bytes,
    1
  );

  const items = [
    { label: `Dense 2D Array (${stats.rows}×${stats.cols} × ${stats.intBytes}B)`, bytes: stats.denseBytes, isDense: true },
    { label: `Triplet / 3-Tuple ((${stats.nnz}+1) × 3 × ${stats.intBytes}B)`, ...stats.triplet },
    { label: `CSR (2·${stats.nnz} + ${stats.rows + 1}) × ${stats.intBytes}B`, ...stats.csr },
    { label: `CSC (2·${stats.nnz} + ${stats.cols + 1}) × ${stats.intBytes}B`, ...stats.csc },
    { label: `Linked List (${stats.rows}·${stats.ptrBytes}B + ${stats.nnz}·(${3 * stats.intBytes + stats.ptrBytes}B))`, ...stats.linkedList },
  ];

  container.innerHTML = items
    .map((item) => {
      const widthPct = Math.max(4, Math.round((item.bytes / maxBytes) * 100));
      let rightMeta = `${item.bytes} B (baseline)`;
      let barClass = 'dense';

      if (!item.isDense) {
        const sign = item.savedBytes >= 0 ? 'Saved' : 'Overhead';
        const absBytes = Math.abs(item.savedBytes);
        const pctStr = item.savedPct.toFixed(1);
        const cls = item.isSaving ? 'savings-pos' : 'savings-neg';
        barClass = item.isSaving ? 'saving' : 'overhead';
        rightMeta = `<span class="${cls}">${item.bytes} B (${sign}: ${item.savedBytes >= 0 ? '+' : '−'}${absBytes} B / ${pctStr}%)</span>`;
      }

      return `
        <div class="mem-bar-row">
          <div class="mem-bar-top">
            <span>${item.label}</span>
            <span>${rightMeta}</span>
          </div>
          <div class="mem-bar-track">
            <div class="mem-bar-fill ${barClass}" style="width: ${widthPct}%"></div>
          </div>
        </div>
      `;
    })
    .join('');
}
