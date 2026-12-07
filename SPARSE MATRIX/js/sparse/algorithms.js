/**
 * Sparse Matrix Algorithms Engine
 * Every operation executes the actual DSA algorithm and emits complete,
 * immutable state snapshots so Next Step and Previous Step restore exact states.
 */

export function cloneMatrix(mat) {
  return mat.map((row) => [...row]);
}

export function createZeroMatrix(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

export function matrixToTriplet(matrix) {
  const rows = matrix.length;
  const cols = rows > 0 ? matrix[0].length : 0;
  const entries = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (matrix[r][c] !== 0) {
        entries.push({ row: r, col: c, val: matrix[r][c] });
      }
    }
  }
  return [{ row: rows, col: cols, val: entries.length, isHeader: true }, ...entries];
}

export function tripletToDense(triplet) {
  if (!triplet || triplet.length === 0) return [];
  const { row: rows, col: cols } = triplet[0];
  const mat = createZeroMatrix(rows, cols);
  for (let i = 1; i < triplet.length; i++) {
    const { row, col, val } = triplet[i];
    if (row >= 0 && row < rows && col >= 0 && col < cols) {
      mat[row][col] = val;
    }
  }
  return mat;
}

export function computeSimpleTransposeStats(triplet) {
  const cols = triplet[0].col;
  const nnz = triplet[0].val;
  // Standard Simple Transpose visits every element for every column: cols * nnz comparisons
  return {
    comparisons: nnz === 0 ? 0 : cols * nnz,
    writes: nnz,
    complexity: `O(cols × nnz) = O(${cols} × ${nnz})`,
  };
}

export function computeFastTransposeStats(triplet) {
  const cols = triplet[0].col;
  const nnz = triplet[0].val;
  // Pass 1: init cols + count nnz; Pass 2: prefix sum cols; Pass 3: place nnz
  return {
    operations: nnz === 0 ? 0 : cols + nnz + cols + nnz,
    writes: nnz,
    complexity: `O(cols + nnz) = O(${cols} + ${nnz})`,
  };
}

function cloneTriplet(t) {
  return t.map((item) => ({ ...item }));
}

function makeKey(r, c) {
  return `${r},${c}`;
}

export function validateMatrixInput(matrix, label = 'Matrix') {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    return { valid: false, error: `${label} cannot be empty.` };
  }
  const cols = matrix[0].length;
  if (cols === 0) {
    return { valid: false, error: `${label} must have at least 1 column.` };
  }
  for (let r = 0; r < matrix.length; r++) {
    if (!Array.isArray(matrix[r]) || matrix[r].length !== cols) {
      return { valid: false, error: `${label} has inconsistent row lengths at row ${r}.` };
    }
    for (let c = 0; c < cols; c++) {
      const v = matrix[r][c];
      if (typeof v !== 'number' || !Number.isFinite(v) || Number.isNaN(v)) {
        return { valid: false, error: `${label}[${r}][${c}] contains an invalid number.` };
      }
    }
  }
  return { valid: true };
}

export function validateOperation(op, matrixA, matrixB = null) {
  const valA = validateMatrixInput(matrixA, 'Matrix A');
  if (!valA.valid) return valA;

  const rA = matrixA.length;
  const cA = matrixA[0].length;

  if (op === 'add' || op === 'subtract') {
    const valB = validateMatrixInput(matrixB, 'Matrix B');
    if (!valB.valid) return valB;
    const rB = matrixB.length;
    const cB = matrixB[0].length;
    if (rA !== rB || cA !== cB) {
      return {
        valid: false,
        error: `Dimension mismatch for ${op === 'add' ? 'Addition (A + B)' : 'Subtraction (A − B)'}: Matrix A is ${rA}×${cA}, while Matrix B is ${rB}×${cB}. Both matrices must have identical dimensions.`,
      };
    }
  }

  if (op === 'multiply') {
    const valB = validateMatrixInput(matrixB, 'Matrix B');
    if (!valB.valid) return valB;
    const rB = matrixB.length;
    const cB = matrixB[0].length;
    if (cA !== rB) {
      return {
        valid: false,
        error: `Dimension mismatch for Multiplication (A × B): Columns of Matrix A (${cA}) must equal Rows of Matrix B (${rB}). Currently A is ${rA}×${cA} and B is ${rB}×${cB}.`,
      };
    }
  }

  return { valid: true };
}

/**
 * 1. Introduction / Dense vs Sparse Inspection
 */
function buildIntroSteps(matrixA, isComparison = false) {
  const rows = matrixA.length;
  const cols = matrixA[0].length;
  const total = rows * cols;
  const steps = [];
  const doneMap = {};
  let zeroCount = 0;
  let nnzCount = 0;

  const tripletPreview = [{ row: rows, col: cols, val: 0, isHeader: true }];

  steps.push({
    stepIndex: 0,
    phase: 'INIT',
    title: isComparison ? 'Dense vs Sparse Storage Model' : 'Inspecting Matrix Sparsity',
    explanation: isComparison
      ? `Dense representation allocates all ${rows} × ${cols} = ${total} cells contiguously in memory, even when most values are 0. Let's scan which cells actually carry data.`
      : `A sparse matrix has a majority of zero elements. We will scan this ${rows}×${cols} (${total}-cell) matrix to count zeros vs non-zeros.`,
    codeLine: 1,
    pseudoLine: 1,
    cellStatesA: {},
    tripletResult: cloneTriplet(tripletPreview),
    nnzCounter: 0,
    aux: { zeroCount: 0, nnzCount: 0, total },
  });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = matrixA[r][c];
      const key = makeKey(r, c);
      if (val === 0) {
        zeroCount++;
        steps.push({
          stepIndex: steps.length,
          phase: 'SKIP',
          title: `Zero at (${r}, ${c})`,
          explanation: `Cell (${r}, ${c}) = 0. In dense storage this still occupies memory, whereas sparse formats omit zeros completely. Zeros counted: ${zeroCount}.`,
          codeLine: 5,
          pseudoLine: 4,
          cellStatesA: { ...doneMap, [key]: 'active' },
          tripletResult: cloneTriplet(tripletPreview),
          nnzCounter: nnzCount,
          aux: { zeroCount, nnzCount, total },
        });
      } else {
        nnzCount++;
        tripletPreview[0].val = nnzCount;
        tripletPreview.push({ row: r, col: c, val });
        steps.push({
          stepIndex: steps.length,
          phase: 'NONZERO',
          title: `Non-Zero at (${r}, ${c}) = ${val}`,
          explanation: `Cell (${r}, ${c}) = ${val} is non-zero! Sparse storage only needs to record (${r}, ${c}, ${val}). Non-zeros so far: ${nnzCount}.`,
          codeLine: 6,
          pseudoLine: 5,
          cellStatesA: { ...doneMap, [key]: 'transfer' },
          tripletResult: cloneTriplet(tripletPreview),
          activeTripletResIdx: tripletPreview.length - 1,
          nnzCounter: nnzCount,
          aux: { zeroCount, nnzCount, total },
        });
        doneMap[key] = 'done';
      }
    }
  }

  const sparsityPct = total > 0 ? ((zeroCount / total) * 100).toFixed(1) : '0.0';
  const isSparse = zeroCount > total / 2;

  steps.push({
    stepIndex: steps.length,
    phase: 'DONE',
    title: isSparse ? 'Matrix Classified as Sparse' : 'Matrix Classified as Dense',
    explanation: `Scan complete: ${zeroCount}/${total} zeros (${sparsityPct}% sparsity) and ${nnzCount} non-zero elements. ${
      isSparse
        ? 'Since zeros exceed 50%, this qualifies as a sparse matrix.'
        : 'Since non-zeros are 50% or more, dense storage is generally more compact than triplet overhead.'
    }`,
    codeLine: 9,
    pseudoLine: 7,
    cellStatesA: { ...doneMap },
    tripletResult: cloneTriplet(tripletPreview),
    nnzCounter: nnzCount,
    aux: { zeroCount, nnzCount, total, sparsityPct },
  });

  return steps;
}

/**
 * 2. Triplet Representation / Dense -> Sparse Conversion
 */
function buildTripletSteps(matrixA) {
  const rows = matrixA.length;
  const cols = matrixA[0].length;
  const steps = [];
  const doneMap = {};
  const triplet = [{ row: rows, col: cols, val: 0, isHeader: true }];
  let k = 1;

  steps.push({
    stepIndex: 0,
    phase: 'INIT',
    title: 'Initialize Triplet Header Row',
    explanation: `Create triplet row 0 with dimensions [${rows}, ${cols}, 0] using 0-based indexing. Non-zero counter k starts at 1.`,
    codeLine: 2,
    pseudoLine: 1,
    cellStatesA: {},
    tripletResult: cloneTriplet(triplet),
    activeTripletResIdx: 0,
    nnzCounter: 0,
  });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = matrixA[r][c];
      const key = makeKey(r, c);

      steps.push({
        stepIndex: steps.length,
        phase: 'SCAN',
        title: `Inspect Cell (${r}, ${c})`,
        explanation: `Scanning row ${r}, column ${c}: value is ${val}. Checking if matrix[${r}][${c}] != 0.`,
        codeLine: 6,
        pseudoLine: 4,
        cellStatesA: { ...doneMap, [key]: 'active' },
        tripletResult: cloneTriplet(triplet),
        nnzCounter: k - 1,
      });

      if (val === 0) {
        steps.push({
          stepIndex: steps.length,
          phase: 'SKIP',
          title: `Skip Zero at (${r}, ${c})`,
          explanation: `matrix[${r}][${c}] == 0, so we skip it without writing to the triplet table.`,
          codeLine: 6,
          pseudoLine: 4,
          cellStatesA: { ...doneMap, [key]: 'active' },
          tripletResult: cloneTriplet(triplet),
          nnzCounter: k - 1,
        });
      } else {
        triplet.push({ row: r, col: c, val });
        triplet[0].val = k;
        steps.push({
          stepIndex: steps.length,
          phase: 'TRANSFER',
          title: `Transfer (${r}, ${c}, ${val}) → Triplet[${k}]`,
          explanation: `Non-zero value ${val} found! Extracting (row=${r}, col=${c}, val=${val}) into Triplet[${k}] and updating header non-zero count to ${k}.`,
          codeLine: 8,
          pseudoLine: 6,
          cellStatesA: { ...doneMap, [key]: 'transfer' },
          tripletResult: cloneTriplet(triplet),
          activeTripletResIdx: k,
          nnzCounter: k,
        });
        doneMap[key] = 'done';
        k++;
      }
    }
  }

  steps.push({
    stepIndex: steps.length,
    phase: 'DONE',
    title: 'Triplet Representation Complete',
    explanation: `Conversion finished! ${k - 1} non-zero entries stored in ${triplet.length} triplet rows (header + ${k - 1} data rows).`,
    codeLine: 13,
    pseudoLine: 9,
    cellStatesA: { ...doneMap },
    tripletResult: cloneTriplet(triplet),
    activeTripletResIdx: 0,
    nnzCounter: k - 1,
  });

  return steps;
}

/**
 * 3. Sparse (Triplet) -> Dense Matrix Conversion
 */
function buildSparseToDenseSteps(matrixA) {
  const triplet = matrixToTriplet(matrixA);
  const rows = triplet[0].row;
  const cols = triplet[0].col;
  const nnz = triplet[0].val;
  const dense = createZeroMatrix(rows, cols);
  const steps = [];
  const doneResult = {};

  steps.push({
    stepIndex: 0,
    phase: 'INIT',
    title: 'Read Header & Zero-Initialize Dense Matrix',
    explanation: `Read header [${rows}, ${cols}, ${nnz}] from Triplet[0]. Allocate a ${rows}×${cols} dense matrix filled with 0s.`,
    codeLine: 2,
    pseudoLine: 1,
    tripletA: cloneTriplet(triplet),
    activeTripletAIdx: 0,
    resultMatrix: cloneMatrix(dense),
    cellStatesResult: {},
    nnzCounter: 0,
  });

  for (let i = 1; i <= nnz; i++) {
    const { row, col, val } = triplet[i];
    const key = makeKey(row, col);

    steps.push({
      stepIndex: steps.length,
      phase: 'READ',
      title: `Read Triplet[${i}] = (${row}, ${col}, ${val})`,
      explanation: `Fetching tuple ${i} of ${nnz}: row = ${row}, col = ${col}, value = ${val}.`,
      codeLine: 7,
      pseudoLine: 4,
      tripletA: cloneTriplet(triplet),
      activeTripletAIdx: i,
      resultMatrix: cloneMatrix(dense),
      cellStatesResult: { ...doneResult, [key]: 'active' },
      nnzCounter: i - 1,
    });

    dense[row][col] = val;
    steps.push({
      stepIndex: steps.length,
      phase: 'PLACE',
      title: `Assign dense[${row}][${col}] = ${val}`,
      explanation: `Placing ${val} at row ${row}, column ${col} in the dense matrix.`,
      codeLine: 8,
      pseudoLine: 5,
      tripletA: cloneTriplet(triplet),
      activeTripletAIdx: i,
      resultMatrix: cloneMatrix(dense),
      cellStatesResult: { ...doneResult, [key]: 'transfer' },
      nnzCounter: i,
    });
    doneResult[key] = 'done';
  }

  steps.push({
    stepIndex: steps.length,
    phase: 'DONE',
    title: 'Dense Matrix Reconstructed',
    explanation: `All ${nnz} non-zero values placed into the ${rows}×${cols} dense matrix; remaining entries stay 0.`,
    codeLine: 10,
    pseudoLine: 7,
    tripletA: cloneTriplet(triplet),
    resultMatrix: cloneMatrix(dense),
    cellStatesResult: { ...doneResult },
    nnzCounter: nnz,
  });

  return steps;
}

/**
 * 4. Compressed Sparse Row (CSR)
 */
function buildCsrSteps(matrixA) {
  const rows = matrixA.length;
  const cols = matrixA[0].length;
  const steps = [];
  const doneMap = {};
  const values = [];
  const colIndex = [];
  const rowPtr = Array(rows + 1).fill(null);
  rowPtr[0] = 0;

  steps.push({
    stepIndex: 0,
    phase: 'INIT',
    title: 'Initialize CSR Arrays',
    explanation: `Initialize empty values[] and colIndex[] arrays, and set rowPtr[0] = 0 (size ${rows + 1} for ${rows} rows).`,
    codeLine: 2,
    pseudoLine: 1,
    cellStatesA: {},
    csr: { values: [...values], colIndex: [...colIndex], rowPtr: [...rowPtr], activeValIdx: null, activePtrIdx: 0 },
    nnzCounter: 0,
  });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = matrixA[r][c];
      const key = makeKey(r, c);

      steps.push({
        stepIndex: steps.length,
        phase: 'SCAN',
        title: `Scan Row ${r}, Col ${c}`,
        explanation: `Checking matrix[${r}][${c}] = ${val} in row-major order.`,
        codeLine: 5,
        pseudoLine: 3,
        cellStatesA: { ...doneMap, [key]: 'active' },
        csr: { values: [...values], colIndex: [...colIndex], rowPtr: [...rowPtr], activeValIdx: null, activePtrIdx: null },
        nnzCounter: values.length,
      });

      if (val !== 0) {
        values.push(val);
        colIndex.push(c);
        const idx = values.length - 1;
        steps.push({
          stepIndex: steps.length,
          phase: 'TRANSFER',
          title: `Append val=${val}, col=${c} at index ${idx}`,
          explanation: `Non-zero ${val} at (${r}, ${c}): push ${val} to values[${idx}] and ${c} to colIndex[${idx}].`,
          codeLine: 7,
          pseudoLine: 5,
          cellStatesA: { ...doneMap, [key]: 'transfer' },
          csr: { values: [...values], colIndex: [...colIndex], rowPtr: [...rowPtr], activeValIdx: idx, activePtrIdx: null },
          nnzCounter: values.length,
        });
        doneMap[key] = 'done';
      }
    }

    rowPtr[r + 1] = values.length;
    steps.push({
      stepIndex: steps.length,
      phase: 'ROWPTR',
      title: `Close Row ${r}: rowPtr[${r + 1}] = ${values.length}`,
      explanation: `Finished row ${r}. Record cumulative non-zero count: rowPtr[${r + 1}] = ${values.length}. Row ${r} occupies indices [${rowPtr[r]} .. ${rowPtr[r + 1] - 1}].`,
      codeLine: 11,
      pseudoLine: 7,
      cellStatesA: { ...doneMap },
      csr: { values: [...values], colIndex: [...colIndex], rowPtr: [...rowPtr], activeValIdx: null, activePtrIdx: r + 1 },
      nnzCounter: values.length,
    });
  }

  steps.push({
    stepIndex: steps.length,
    phase: 'DONE',
    title: 'CSR Conversion Complete',
    explanation: `CSR built with ${values.length} non-zeros! values[${values.length}], colIndex[${colIndex.length}], and rowPtr[${rowPtr.length}] = [${rowPtr.join(', ')}].`,
    codeLine: 13,
    pseudoLine: 8,
    cellStatesA: { ...doneMap },
    csr: { values: [...values], colIndex: [...colIndex], rowPtr: [...rowPtr], activeValIdx: null, activePtrIdx: null },
    nnzCounter: values.length,
  });

  return steps;
}

/**
 * 5. Compressed Sparse Column (CSC)
 */
function buildCscSteps(matrixA) {
  const rows = matrixA.length;
  const cols = matrixA[0].length;
  const steps = [];
  const doneMap = {};
  const values = [];
  const rowIndex = [];
  const colPtr = Array(cols + 1).fill(null);
  colPtr[0] = 0;

  steps.push({
    stepIndex: 0,
    phase: 'INIT',
    title: 'Initialize CSC Arrays',
    explanation: `Initialize empty values[] and rowIndex[] arrays, and set colPtr[0] = 0 (size ${cols + 1} for ${cols} columns).`,
    codeLine: 2,
    pseudoLine: 1,
    cellStatesA: {},
    csc: { values: [...values], rowIndex: [...rowIndex], colPtr: [...colPtr], activeValIdx: null, activePtrIdx: 0 },
    nnzCounter: 0,
  });

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const val = matrixA[r][c];
      const key = makeKey(r, c);

      steps.push({
        stepIndex: steps.length,
        phase: 'SCAN',
        title: `Scan Col ${c}, Row ${r}`,
        explanation: `Checking matrix[${r}][${c}] = ${val} in column-major order.`,
        codeLine: 5,
        pseudoLine: 3,
        cellStatesA: { ...doneMap, [key]: 'active' },
        csc: { values: [...values], rowIndex: [...rowIndex], colPtr: [...colPtr], activeValIdx: null, activePtrIdx: null },
        nnzCounter: values.length,
      });

      if (val !== 0) {
        values.push(val);
        rowIndex.push(r);
        const idx = values.length - 1;
        steps.push({
          stepIndex: steps.length,
          phase: 'TRANSFER',
          title: `Append val=${val}, row=${r} at index ${idx}`,
          explanation: `Non-zero ${val} at (${r}, ${c}): push ${val} to values[${idx}] and ${r} to rowIndex[${idx}].`,
          codeLine: 7,
          pseudoLine: 5,
          cellStatesA: { ...doneMap, [key]: 'transfer' },
          csc: { values: [...values], rowIndex: [...rowIndex], colPtr: [...colPtr], activeValIdx: idx, activePtrIdx: null },
          nnzCounter: values.length,
        });
        doneMap[key] = 'done';
      }
    }

    colPtr[c + 1] = values.length;
    steps.push({
      stepIndex: steps.length,
      phase: 'COLPTR',
      title: `Close Column ${c}: colPtr[${c + 1}] = ${values.length}`,
      explanation: `Finished column ${c}. Set colPtr[${c + 1}] = ${values.length}. Column ${c} occupies indices [${colPtr[c]} .. ${colPtr[c + 1] - 1}].`,
      codeLine: 11,
      pseudoLine: 7,
      cellStatesA: { ...doneMap },
      csc: { values: [...values], rowIndex: [...rowIndex], colPtr: [...colPtr], activeValIdx: null, activePtrIdx: c + 1 },
      nnzCounter: values.length,
    });
  }

  steps.push({
    stepIndex: steps.length,
    phase: 'DONE',
    title: 'CSC Conversion Complete',
    explanation: `CSC built with ${values.length} non-zeros! values[${values.length}], rowIndex[${rowIndex.length}], colPtr[${colPtr.length}] = [${colPtr.join(', ')}].`,
    codeLine: 13,
    pseudoLine: 8,
    cellStatesA: { ...doneMap },
    csc: { values: [...values], rowIndex: [...rowIndex], colPtr: [...colPtr], activeValIdx: null, activePtrIdx: null },
    nnzCounter: values.length,
  });

  return steps;
}

/**
 * 6. Linked List Representation (Row-Linked Nodes)
 */
function buildLinkedListSteps(matrixA) {
  const rows = matrixA.length;
  const cols = matrixA[0].length;
  const steps = [];
  const doneMap = {};
  const listRows = Array.from({ length: rows }, () => []);
  let nnz = 0;

  const cloneRows = (highlightR = null, highlightIdx = null) =>
    listRows.map((arr, rIdx) =>
      arr.map((n, nIdx) => ({
        ...n,
        highlight: rIdx === highlightR && nIdx === highlightIdx,
      }))
    );

  steps.push({
    stepIndex: 0,
    phase: 'INIT',
    title: 'Initialize Row Head Pointers',
    explanation: `Allocate an array of ${rows} head pointers (head[0..${rows - 1}]), each initialized to NULL.`,
    codeLine: 4,
    pseudoLine: 1,
    cellStatesA: {},
    linkedList: { rows: cloneRows(), activeRow: null, activeNodeIdx: null },
    nnzCounter: 0,
  });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = matrixA[r][c];
      const key = makeKey(r, c);

      steps.push({
        stepIndex: steps.length,
        phase: 'SCAN',
        title: `Inspect (${r}, ${c}) = ${val}`,
        explanation: `Scanning matrix[${r}][${c}]. ${val === 0 ? 'Zero value — no node allocated.' : 'Non-zero value — allocate a new Node.'}`,
        codeLine: 7,
        pseudoLine: 3,
        cellStatesA: { ...doneMap, [key]: 'active' },
        linkedList: { rows: cloneRows(), activeRow: r, activeNodeIdx: null },
        nnzCounter: nnz,
      });

      if (val !== 0) {
        listRows[r].push({ row: r, col: c, val });
        nnz++;
        const nodeIdx = listRows[r].length - 1;
        steps.push({
          stepIndex: steps.length,
          phase: 'LINK',
          title: `Allocate & Link Node (col=${c}, val=${val}) in Row ${r}`,
          explanation: `Created Node(row=${r}, col=${c}, val=${val}, next=NULL) and linked it at the end of head[${r}] list.`,
          codeLine: 10,
          pseudoLine: 5,
          cellStatesA: { ...doneMap, [key]: 'transfer' },
          linkedList: { rows: cloneRows(r, nodeIdx), activeRow: r, activeNodeIdx: nodeIdx },
          nnzCounter: nnz,
        });
        doneMap[key] = 'done';
      }
    }
  }

  steps.push({
    stepIndex: steps.length,
    phase: 'DONE',
    title: 'Linked List Representation Complete',
    explanation: `All ${nnz} non-zero nodes allocated dynamically across ${rows} row lists. Empty rows point directly to NULL.`,
    codeLine: 15,
    pseudoLine: 7,
    cellStatesA: { ...doneMap },
    linkedList: { rows: cloneRows(), activeRow: null, activeNodeIdx: null },
    nnzCounter: nnz,
  });

  return steps;
}

/**
 * 7. Simple Transpose
 */
function buildSimpleTransposeSteps(matrixA) {
  const tripletA = matrixToTriplet(matrixA);
  const rows = tripletA[0].row;
  const cols = tripletA[0].col;
  const nnz = tripletA[0].val;
  const resultTriplet = [{ row: cols, col: rows, val: nnz, isHeader: true }];
  const resDense = createZeroMatrix(cols, rows);
  const steps = [];
  const doneA = {};
  const doneRes = {};
  let comparisons = 0;

  const fastStats = computeFastTransposeStats(tripletA);

  steps.push({
    stepIndex: 0,
    phase: 'INIT',
    title: 'Initialize Simple Transpose Result Header',
    explanation: `Swap dimensions in header: input (${rows}×${cols}, nnz=${nnz}) → output (${cols}×${rows}, nnz=${nnz}). Simple Transpose scans all ${nnz} entries for each column 0..${cols - 1}.`,
    codeLine: 2,
    pseudoLine: 1,
    cellStatesA: {},
    cellStatesResult: {},
    tripletA: cloneTriplet(tripletA),
    tripletResult: cloneTriplet(resultTriplet),
    activeTripletAIdx: 0,
    activeTripletResIdx: 0,
    resultMatrix: cloneMatrix(resDense),
    nnzCounter: 0,
    aux: { simpleOps: 0, fastOps: fastStats.operations, currentCol: null },
  });

  if (nnz > 0) {
    for (let col = 0; col < cols; col++) {
      steps.push({
        stepIndex: steps.length,
        phase: 'COL_SCAN',
        title: `Outer Loop: Search for Column ${col}`,
        explanation: `Looking for all triplet entries in A whose column equals ${col} so they become row ${col} in sorted order.`,
        codeLine: 7,
        pseudoLine: 4,
        cellStatesA: { ...doneA },
        cellStatesResult: { ...doneRes },
        tripletA: cloneTriplet(tripletA),
        tripletResult: cloneTriplet(resultTriplet),
        resultMatrix: cloneMatrix(resDense),
        nnzCounter: resultTriplet.length - 1,
        aux: { simpleOps: comparisons, fastOps: fastStats.operations, currentCol: col },
      });

      for (let j = 1; j <= nnz; j++) {
        const entry = tripletA[j];
        comparisons++;
        const aKey = makeKey(entry.row, entry.col);

        if (entry.col === col) {
          const newEntry = { row: entry.col, col: entry.row, val: entry.val };
          resultTriplet.push(newEntry);
          resDense[newEntry.row][newEntry.col] = newEntry.val;
          const rKey = makeKey(newEntry.row, newEntry.col);

          steps.push({
            stepIndex: steps.length,
            phase: 'SWAP',
            title: `Match! (${entry.row}, ${entry.col}, ${entry.val}) → (${newEntry.row}, ${newEntry.col}, ${newEntry.val})`,
            explanation: `A[${j}].col == ${col} matches! Swap indices (${entry.row}, ${entry.col}) → (${newEntry.row}, ${newEntry.col}) and place at B[${resultTriplet.length - 1}].`,
            codeLine: 10,
            pseudoLine: 6,
            cellStatesA: { ...doneA, [aKey]: 'transfer' },
            cellStatesResult: { ...doneRes, [rKey]: 'transfer' },
            tripletA: cloneTriplet(tripletA),
            tripletResult: cloneTriplet(resultTriplet),
            activeTripletAIdx: j,
            activeTripletResIdx: resultTriplet.length - 1,
            resultMatrix: cloneMatrix(resDense),
            nnzCounter: resultTriplet.length - 1,
            aux: { simpleOps: comparisons, fastOps: fastStats.operations, currentCol: col },
          });

          doneA[aKey] = 'done';
          doneRes[rKey] = 'done';
        } else {
          steps.push({
            stepIndex: steps.length,
            phase: 'CHECK',
            title: `Check A[${j}]: col ${entry.col} ≠ ${col}`,
            explanation: `Comparing A[${j}] at (${entry.row}, ${entry.col}): column ${entry.col} ≠ ${col}, continue scanning.`,
            codeLine: 9,
            pseudoLine: 5,
            cellStatesA: { ...doneA, [aKey]: doneA[aKey] || 'active' },
            cellStatesResult: { ...doneRes },
            tripletA: cloneTriplet(tripletA),
            tripletResult: cloneTriplet(resultTriplet),
            activeTripletAIdx: j,
            resultMatrix: cloneMatrix(resDense),
            nnzCounter: resultTriplet.length - 1,
            aux: { simpleOps: comparisons, fastOps: fastStats.operations, currentCol: col },
          });
        }
      }
    }
  }

  steps.push({
    stepIndex: steps.length,
    phase: 'DONE',
    title: 'Simple Transpose Complete',
    explanation: `Transposed ${nnz} non-zero entries into ${cols}×${rows} matrix using ${comparisons} column comparisons (O(cols × nnz)).`,
    codeLine: 16,
    pseudoLine: 9,
    cellStatesA: { ...doneA },
    cellStatesResult: { ...doneRes },
    tripletA: cloneTriplet(tripletA),
    tripletResult: cloneTriplet(resultTriplet),
    resultMatrix: cloneMatrix(resDense),
    nnzCounter: nnz,
    aux: { simpleOps: comparisons, fastOps: fastStats.operations, currentCol: null },
  });

  return steps;
}

/**
 * 8. Fast Transpose
 */
function buildFastTransposeSteps(matrixA) {
  const tripletA = matrixToTriplet(matrixA);
  const rows = tripletA[0].row;
  const cols = tripletA[0].col;
  const nnz = tripletA[0].val;

  const rowTerms = Array(cols).fill(0);
  const startingPos = Array(cols).fill(0);
  const resultTriplet = Array.from({ length: nnz + 1 }, () => ({ row: '-', col: '-', val: '-' }));
  resultTriplet[0] = { row: cols, col: rows, val: nnz, isHeader: true };

  const resDense = createZeroMatrix(cols, rows);
  const steps = [];
  const doneA = {};
  const doneRes = {};
  let fastOps = 0;

  const simpleStats = computeSimpleTransposeStats(tripletA);

  steps.push({
    stepIndex: 0,
    phase: 'INIT',
    title: 'Initialize Fast Transpose & Frequency Array',
    explanation: `Set output header [${cols}, ${rows}, ${nnz}]. Allocate rowTerms[${cols}] = 0 (column frequencies) and startingPos[${cols}] for O(cols + nnz) direct placement.`,
    codeLine: 4,
    pseudoLine: 1,
    cellStatesA: {},
    cellStatesResult: {},
    tripletA: cloneTriplet(tripletA),
    tripletResult: cloneTriplet(resultTriplet),
    activeTripletAIdx: 0,
    activeTripletResIdx: 0,
    resultMatrix: cloneMatrix(resDense),
    nnzCounter: 0,
    aux: {
      rowTerms: [...rowTerms],
      startingPos: [...startingPos],
      activeTermIdx: null,
      activePosIdx: null,
      simpleOps: simpleStats.comparisons,
      fastOps,
    },
  });

  if (nnz > 0) {
    // Pass 1: Count column frequencies
    for (let i = 1; i <= nnz; i++) {
      const entry = tripletA[i];
      rowTerms[entry.col]++;
      fastOps++;
      const aKey = makeKey(entry.row, entry.col);
      steps.push({
        stepIndex: steps.length,
        phase: 'COUNT',
        title: `Count Column ${entry.col} Frequency`,
        explanation: `Reading A[${i}] = (${entry.row}, ${entry.col}, ${entry.val}). Increment rowTerms[${entry.col}] → ${rowTerms[entry.col]}.`,
        codeLine: 8,
        pseudoLine: 4,
        cellStatesA: { [aKey]: 'active' },
        cellStatesResult: {},
        tripletA: cloneTriplet(tripletA),
        tripletResult: cloneTriplet(resultTriplet),
        activeTripletAIdx: i,
        resultMatrix: cloneMatrix(resDense),
        nnzCounter: 0,
        aux: {
          rowTerms: [...rowTerms],
          startingPos: [...startingPos],
          activeTermIdx: entry.col,
          activePosIdx: null,
          simpleOps: simpleStats.comparisons,
          fastOps,
        },
      });
    }

    // Pass 2: Compute starting positions (prefix sums)
    startingPos[0] = 1;
    fastOps++;
    steps.push({
      stepIndex: steps.length,
      phase: 'PREFIX',
      title: 'Set startingPos[0] = 1',
      explanation: `Triplet row 0 holds metadata, so column 0 elements start at index startingPos[0] = 1.`,
      codeLine: 9,
      pseudoLine: 5,
      cellStatesA: {},
      cellStatesResult: {},
      tripletA: cloneTriplet(tripletA),
      tripletResult: cloneTriplet(resultTriplet),
      resultMatrix: cloneMatrix(resDense),
      nnzCounter: 0,
      aux: {
        rowTerms: [...rowTerms],
        startingPos: [...startingPos],
        activeTermIdx: null,
        activePosIdx: 0,
        simpleOps: simpleStats.comparisons,
        fastOps,
      },
    });

    for (let i = 1; i < cols; i++) {
      startingPos[i] = startingPos[i - 1] + rowTerms[i - 1];
      fastOps++;
      steps.push({
        stepIndex: steps.length,
        phase: 'PREFIX',
        title: `Compute startingPos[${i}] = ${startingPos[i]}`,
        explanation: `startingPos[${i}] = startingPos[${i - 1}] (${startingPos[i - 1]}) + rowTerms[${i - 1}] (${rowTerms[i - 1]}) = ${startingPos[i]}.`,
        codeLine: 11,
        pseudoLine: 6,
        cellStatesA: {},
        cellStatesResult: {},
        tripletA: cloneTriplet(tripletA),
        tripletResult: cloneTriplet(resultTriplet),
        resultMatrix: cloneMatrix(resDense),
        nnzCounter: 0,
        aux: {
          rowTerms: [...rowTerms],
          startingPos: [...startingPos],
          activeTermIdx: i - 1,
          activePosIdx: i,
          simpleOps: simpleStats.comparisons,
          fastOps,
        },
      });
    }

    // Pass 3: Direct placement
    let placed = 0;
    for (let i = 1; i <= nnz; i++) {
      const entry = tripletA[i];
      const targetIdx = startingPos[entry.col];
      startingPos[entry.col]++;
      fastOps++;

      const newEntry = { row: entry.col, col: entry.row, val: entry.val };
      resultTriplet[targetIdx] = newEntry;
      resDense[newEntry.row][newEntry.col] = newEntry.val;
      placed++;

      const aKey = makeKey(entry.row, entry.col);
      const rKey = makeKey(newEntry.row, newEntry.col);

      steps.push({
        stepIndex: steps.length,
        phase: 'PLACE',
        title: `Direct Place A[${i}] → B[${targetIdx}]`,
        explanation: `A[${i}] has col ${entry.col}. startingPos[${entry.col}] gives B[${targetIdx}]! Write (${newEntry.row}, ${newEntry.col}, ${newEntry.val}) directly and increment startingPos[${entry.col}] to ${startingPos[entry.col]}.`,
        codeLine: 13,
        pseudoLine: 8,
        cellStatesA: { ...doneA, [aKey]: 'transfer' },
        cellStatesResult: { ...doneRes, [rKey]: 'transfer' },
        tripletA: cloneTriplet(tripletA),
        tripletResult: cloneTriplet(resultTriplet),
        activeTripletAIdx: i,
        activeTripletResIdx: targetIdx,
        resultMatrix: cloneMatrix(resDense),
        nnzCounter: placed,
        aux: {
          rowTerms: [...rowTerms],
          startingPos: [...startingPos],
          activeTermIdx: null,
          activePosIdx: entry.col,
          simpleOps: simpleStats.comparisons,
          fastOps,
        },
      });

      doneA[aKey] = 'done';
      doneRes[rKey] = 'done';
    }
  }

  steps.push({
    stepIndex: steps.length,
    phase: 'DONE',
    title: 'Fast Transpose Complete',
    explanation: `Completed in ${fastOps} linear operations (O(cols + nnz)) compared to ${simpleStats.comparisons} comparisons in Simple Transpose.`,
    codeLine: 19,
    pseudoLine: 10,
    cellStatesA: { ...doneA },
    cellStatesResult: { ...doneRes },
    tripletA: cloneTriplet(tripletA),
    tripletResult: cloneTriplet(resultTriplet),
    resultMatrix: cloneMatrix(resDense),
    nnzCounter: nnz,
    aux: {
      rowTerms: [...rowTerms],
      startingPos: [...startingPos],
      activeTermIdx: null,
      activePosIdx: null,
      simpleOps: simpleStats.comparisons,
      fastOps,
    },
  });

  return steps;
}

/**
 * 9 & 10. Sparse Matrix Addition / Subtraction (2-Pointer Merge on Triplets)
 */
function buildAddSubSteps(matrixA, matrixB, mode = 'add') {
  const isSub = mode === 'subtract';
  const signChar = isSub ? '−' : '+';
  const tA = matrixToTriplet(matrixA);
  const tB = matrixToTriplet(matrixB);
  const rows = tA[0].row;
  const cols = tA[0].col;
  const nnzA = tA[0].val;
  const nnzB = tB[0].val;

  const resultTriplet = [{ row: rows, col: cols, val: 0, isHeader: true }];
  const resDense = createZeroMatrix(rows, cols);
  const steps = [];
  const doneA = {};
  const doneB = {};
  const doneRes = {};

  steps.push({
    stepIndex: 0,
    phase: 'INIT',
    title: `Initialize Sparse ${isSub ? 'Subtraction (A − B)' : 'Addition (A + B)'}`,
    explanation: `Both Matrix A (${rows}×${cols}, nnz=${nnzA}) and Matrix B (${rows}×${cols}, nnz=${nnzB}) match dimensions. Use 2 pointers i=1, j=1 to merge their Triplet tables in row-major order.`,
    codeLine: 3,
    pseudoLine: 1,
    cellStatesA: {},
    cellStatesB: {},
    cellStatesResult: {},
    tripletA: cloneTriplet(tA),
    tripletB: cloneTriplet(tB),
    tripletResult: cloneTriplet(resultTriplet),
    activeTripletAIdx: 0,
    activeTripletBIdx: 0,
    resultMatrix: cloneMatrix(resDense),
    nnzCounter: 0,
    aux: { compareExpr: 'Initialize pointers i = 1, j = 1' },
  });

  let i = 1;
  let j = 1;

  while (i <= nnzA && j <= nnzB) {
    const a = tA[i];
    const b = tB[j];
    const keyA = makeKey(a.row, a.col);
    const keyB = makeKey(b.row, b.col);

    const posA = a.row * cols + a.col;
    const posB = b.row * cols + b.col;

    if (posA < posB) {
      resultTriplet.push({ row: a.row, col: a.col, val: a.val });
      resultTriplet[0].val = resultTriplet.length - 1;
      resDense[a.row][a.col] = a.val;
      steps.push({
        stepIndex: steps.length,
        phase: 'MERGE_A',
        title: `Take A[${i}] at (${a.row}, ${a.col}) = ${a.val}`,
        explanation: `Position (${a.row}, ${a.col}) precedes (${b.row}, ${b.col}). Copy A's value ${a.val} directly to result and advance i.`,
        codeLine: 8,
        pseudoLine: 4,
        cellStatesA: { ...doneA, [keyA]: 'transfer' },
        cellStatesB: { ...doneB, [keyB]: 'active' },
        cellStatesResult: { ...doneRes, [keyA]: 'transfer' },
        tripletA: cloneTriplet(tA),
        tripletB: cloneTriplet(tB),
        tripletResult: cloneTriplet(resultTriplet),
        activeTripletAIdx: i,
        activeTripletBIdx: j,
        activeTripletResIdx: resultTriplet.length - 1,
        resultMatrix: cloneMatrix(resDense),
        nnzCounter: resultTriplet.length - 1,
        aux: { compareExpr: `(${a.row},${a.col}) < (${b.row},${b.col}) → Result = ${a.val}` },
      });
      doneA[keyA] = 'done';
      doneRes[keyA] = 'done';
      i++;
    } else if (posB < posA) {
      const outVal = isSub ? -b.val : b.val;
      resultTriplet.push({ row: b.row, col: b.col, val: outVal });
      resultTriplet[0].val = resultTriplet.length - 1;
      resDense[b.row][b.col] = outVal;
      steps.push({
        stepIndex: steps.length,
        phase: 'MERGE_B',
        title: `Take B[${j}] at (${b.row}, ${b.col}) → ${outVal}`,
        explanation: `Position (${b.row}, ${b.col}) precedes (${a.row}, ${a.col}). ${
          isSub ? `Subtract from 0: 0 − (${b.val}) = ${outVal}.` : `Copy B's value ${b.val}.`
        } Advance j.`,
        codeLine: 11,
        pseudoLine: 6,
        cellStatesA: { ...doneA, [keyA]: 'active' },
        cellStatesB: { ...doneB, [keyB]: 'transfer' },
        cellStatesResult: { ...doneRes, [keyB]: 'transfer' },
        tripletA: cloneTriplet(tA),
        tripletB: cloneTriplet(tB),
        tripletResult: cloneTriplet(resultTriplet),
        activeTripletAIdx: i,
        activeTripletBIdx: j,
        activeTripletResIdx: resultTriplet.length - 1,
        resultMatrix: cloneMatrix(resDense),
        nnzCounter: resultTriplet.length - 1,
        aux: { compareExpr: `(${b.row},${b.col}) < (${a.row},${a.col}) → Result = ${outVal}` },
      });
      doneB[keyB] = 'done';
      doneRes[keyB] = 'done';
      j++;
    } else {
      const combined = isSub ? a.val - b.val : a.val + b.val;
      if (combined !== 0) {
        resultTriplet.push({ row: a.row, col: a.col, val: combined });
        resultTriplet[0].val = resultTriplet.length - 1;
        resDense[a.row][a.col] = combined;
        steps.push({
          stepIndex: steps.length,
          phase: 'COMBINE',
          title: `Match at (${a.row}, ${a.col}): ${a.val} ${signChar} ${b.val} = ${combined}`,
          explanation: `Matching coordinates (${a.row}, ${a.col})! Compute ${a.val} ${signChar} ${b.val} = ${combined}. Non-zero result stored at C[${resultTriplet.length - 1}].`,
          codeLine: 15,
          pseudoLine: 8,
          cellStatesA: { ...doneA, [keyA]: 'active' },
          cellStatesB: { ...doneB, [keyB]: 'active' },
          cellStatesResult: { ...doneRes, [keyA]: 'transfer' },
          tripletA: cloneTriplet(tA),
          tripletB: cloneTriplet(tB),
          tripletResult: cloneTriplet(resultTriplet),
          activeTripletAIdx: i,
          activeTripletBIdx: j,
          activeTripletResIdx: resultTriplet.length - 1,
          resultMatrix: cloneMatrix(resDense),
          nnzCounter: resultTriplet.length - 1,
          aux: { compareExpr: `(${a.row},${a.col}) == (${b.row},${b.col}) → ${a.val} ${signChar} ${b.val} = ${combined}` },
        });
        doneRes[keyA] = 'done';
      } else {
        steps.push({
          stepIndex: steps.length,
          phase: 'CANCEL',
          title: `Cancellation at (${a.row}, ${a.col}): ${a.val} ${signChar} ${b.val} = 0`,
          explanation: `Matching coordinates (${a.row}, ${a.col}), but ${a.val} ${signChar} ${b.val} = 0! Zero results are omitted from the sparse triplet table.`,
          codeLine: 15,
          pseudoLine: 9,
          cellStatesA: { ...doneA, [keyA]: 'active' },
          cellStatesB: { ...doneB, [keyB]: 'active' },
          cellStatesResult: { ...doneRes },
          tripletA: cloneTriplet(tA),
          tripletB: cloneTriplet(tB),
          tripletResult: cloneTriplet(resultTriplet),
          activeTripletAIdx: i,
          activeTripletBIdx: j,
          resultMatrix: cloneMatrix(resDense),
          nnzCounter: resultTriplet.length - 1,
          aux: { compareExpr: `(${a.row},${a.col}) == (${b.row},${b.col}) → ${a.val} ${signChar} ${b.val} = 0 (omitted)` },
        });
      }
      doneA[keyA] = 'done';
      doneB[keyB] = 'done';
      i++;
      j++;
    }
  }

  while (i <= nnzA) {
    const a = tA[i];
    const keyA = makeKey(a.row, a.col);
    resultTriplet.push({ row: a.row, col: a.col, val: a.val });
    resultTriplet[0].val = resultTriplet.length - 1;
    resDense[a.row][a.col] = a.val;
    steps.push({
      stepIndex: steps.length,
      phase: 'TAIL_A',
      title: `Copy Remaining A[${i}] = (${a.row}, ${a.col}, ${a.val})`,
      explanation: `Matrix B exhausted. Append remaining entry (${a.row}, ${a.col}, ${a.val}) from Matrix A.`,
      codeLine: 18,
      pseudoLine: 11,
      cellStatesA: { ...doneA, [keyA]: 'transfer' },
      cellStatesB: { ...doneB },
      cellStatesResult: { ...doneRes, [keyA]: 'transfer' },
      tripletA: cloneTriplet(tA),
      tripletB: cloneTriplet(tB),
      tripletResult: cloneTriplet(resultTriplet),
      activeTripletAIdx: i,
      activeTripletResIdx: resultTriplet.length - 1,
      resultMatrix: cloneMatrix(resDense),
      nnzCounter: resultTriplet.length - 1,
      aux: { compareExpr: `Remaining A[${i}] → ${a.val}` },
    });
    doneA[keyA] = 'done';
    doneRes[keyA] = 'done';
    i++;
  }

  while (j <= nnzB) {
    const b = tB[j];
    const keyB = makeKey(b.row, b.col);
    const outVal = isSub ? -b.val : b.val;
    resultTriplet.push({ row: b.row, col: b.col, val: outVal });
    resultTriplet[0].val = resultTriplet.length - 1;
    resDense[b.row][b.col] = outVal;
    steps.push({
      stepIndex: steps.length,
      phase: 'TAIL_B',
      title: `Copy Remaining B[${j}] = (${b.row}, ${b.col}) → ${outVal}`,
      explanation: `Matrix A exhausted. Append remaining entry from B (${isSub ? `negated: 0 − ${b.val} = ${outVal}` : b.val}).`,
      codeLine: isSub ? 20 : 19,
      pseudoLine: 12,
      cellStatesA: { ...doneA },
      cellStatesB: { ...doneB, [keyB]: 'transfer' },
      cellStatesResult: { ...doneRes, [keyB]: 'transfer' },
      tripletA: cloneTriplet(tA),
      tripletB: cloneTriplet(tB),
      tripletResult: cloneTriplet(resultTriplet),
      activeTripletBIdx: j,
      activeTripletResIdx: resultTriplet.length - 1,
      resultMatrix: cloneMatrix(resDense),
      nnzCounter: resultTriplet.length - 1,
      aux: { compareExpr: `Remaining B[${j}] → ${outVal}` },
    });
    doneB[keyB] = 'done';
    doneRes[keyB] = 'done';
    j++;
  }

  const finalNnz = resultTriplet.length - 1;
  steps.push({
    stepIndex: steps.length,
    phase: 'DONE',
    title: `Sparse ${isSub ? 'Subtraction' : 'Addition'} Complete`,
    explanation:
      finalNnz === 0
        ? `Result is an empty sparse matrix ([${rows}, ${cols}, 0]) because all elements cancelled out or were zero.`
        : `Completed with ${finalNnz} non-zero entries in the resultant ${rows}×${cols} sparse matrix.`,
    codeLine: isSub ? 22 : 20,
    pseudoLine: 13,
    cellStatesA: { ...doneA },
    cellStatesB: { ...doneB },
    cellStatesResult: { ...doneRes },
    tripletA: cloneTriplet(tA),
    tripletB: cloneTriplet(tB),
    tripletResult: cloneTriplet(resultTriplet),
    resultMatrix: cloneMatrix(resDense),
    nnzCounter: finalNnz,
    aux: { compareExpr: `Done! Result nnz = ${finalNnz}` },
  });

  return steps;
}

/**
 * 11. Sparse Matrix Multiplication (A × B)
 */
function buildMultiplySteps(matrixA, matrixB) {
  const rA = matrixA.length;
  const cA = matrixA[0].length;
  const rB = matrixB.length;
  const cB = matrixB[0].length;

  const tA = matrixToTriplet(matrixA);
  const tB = matrixToTriplet(matrixB);
  const resultTriplet = [{ row: rA, col: cB, val: 0, isHeader: true }];
  const resDense = createZeroMatrix(rA, cB);
  const steps = [];
  const doneRes = {};

  // Group non-zero entries of A by row and B by col for sparse dot products
  const rowsA = Array.from({ length: rA }, () => []);
  for (let i = 1; i < tA.length; i++) {
    rowsA[tA[i].row].push({ ...tA[i], tripletIdx: i });
  }
  const colsB = Array.from({ length: cB }, () => []);
  for (let j = 1; j < tB.length; j++) {
    colsB[tB[j].col].push({ ...tB[j], tripletIdx: j });
  }

  steps.push({
    stepIndex: 0,
    phase: 'INIT',
    title: 'Initialize Sparse Multiplication (A × B)',
    explanation: `Dimensions ${rA}×${cA} and ${rB}×${cB} are compatible (${cA} == ${rB}). Result will be ${rA}×${cB}. Only non-zero pairs where A.col == B.row are multiplied.`,
    codeLine: 4,
    pseudoLine: 1,
    cellStatesA: {},
    cellStatesB: {},
    cellStatesResult: {},
    tripletA: cloneTriplet(tA),
    tripletB: cloneTriplet(tB),
    tripletResult: cloneTriplet(resultTriplet),
    resultMatrix: cloneMatrix(resDense),
    nnzCounter: 0,
    aux: { compareExpr: `Output dimensions: ${rA} × ${cB}` },
  });

  for (let r = 0; r < rA; r++) {
    if (rowsA[r].length === 0) continue; // Skip completely empty sparse rows!

    for (let c = 0; c < cB; c++) {
      if (colsB[c].length === 0) continue; // Skip completely empty sparse columns!

      // Check overlapping k indices between row r of A and col c of B
      let p = 0;
      let q = 0;
      let sum = 0;
      let hadMatch = false;

      while (p < rowsA[r].length && q < colsB[c].length) {
        const elemA = rowsA[r][p];
        const elemB = colsB[c][q];
        const kA = elemA.col;
        const kB = elemB.row;

        if (kA === kB) {
          hadMatch = true;
          const prod = elemA.val * elemB.val;
          sum += prod;
          steps.push({
            stepIndex: steps.length,
            phase: 'MULTIPLY',
            title: `Match k=${kA} for Result (${r}, ${c})`,
            explanation: `A[${r}][${kA}] (${elemA.val}) × B[${kB}][${c}] (${elemB.val}) = ${prod}. Running sum for C[${r}][${c}] = ${sum}.`,
            codeLine: 15,
            pseudoLine: 7,
            cellStatesA: { [makeKey(r, kA)]: 'active' },
            cellStatesB: { [makeKey(kB, c)]: 'active' },
            cellStatesResult: { ...doneRes, [makeKey(r, c)]: 'active' },
            tripletA: cloneTriplet(tA),
            tripletB: cloneTriplet(tB),
            tripletResult: cloneTriplet(resultTriplet),
            activeTripletAIdx: elemA.tripletIdx,
            activeTripletBIdx: elemB.tripletIdx,
            resultMatrix: cloneMatrix(resDense),
            nnzCounter: resultTriplet.length - 1,
            aux: { compareExpr: `C[${r}][${c}] += ${elemA.val} × ${elemB.val} → sum = ${sum}` },
          });
          p++;
          q++;
        } else if (kA < kB) {
          p++;
        } else {
          q++;
        }
      }

      if (hadMatch) {
        const resKey = makeKey(r, c);
        if (sum !== 0) {
          resultTriplet.push({ row: r, col: c, val: sum });
          resultTriplet[0].val = resultTriplet.length - 1;
          resDense[r][c] = sum;
          steps.push({
            stepIndex: steps.length,
            phase: 'STORE',
            title: `Store C[${r}][${c}] = ${sum}`,
            explanation: `Dot product for (${r}, ${c}) finished with non-zero sum ${sum}. Append (${r}, ${c}, ${sum}) to result triplet.`,
            codeLine: 19,
            pseudoLine: 9,
            cellStatesA: {},
            cellStatesB: {},
            cellStatesResult: { ...doneRes, [resKey]: 'transfer' },
            tripletA: cloneTriplet(tA),
            tripletB: cloneTriplet(tB),
            tripletResult: cloneTriplet(resultTriplet),
            activeTripletResIdx: resultTriplet.length - 1,
            resultMatrix: cloneMatrix(resDense),
            nnzCounter: resultTriplet.length - 1,
            aux: { compareExpr: `Store (${r}, ${c}, ${sum})` },
          });
          doneRes[resKey] = 'done';
        } else {
          steps.push({
            stepIndex: steps.length,
            phase: 'CANCEL',
            title: `Zero Sum at C[${r}][${c}] = 0 (Omitted)`,
            explanation: `Dot product products cancelled to 0 at (${r}, ${c}). Omit zero entry from sparse triplet.`,
            codeLine: 19,
            pseudoLine: 10,
            cellStatesA: {},
            cellStatesB: {},
            cellStatesResult: { ...doneRes },
            tripletA: cloneTriplet(tA),
            tripletB: cloneTriplet(tB),
            tripletResult: cloneTriplet(resultTriplet),
            resultMatrix: cloneMatrix(resDense),
            nnzCounter: resultTriplet.length - 1,
            aux: { compareExpr: `C[${r}][${c}] = 0 (skipped)` },
          });
        }
      }
    }
  }

  const finalNnz = resultTriplet.length - 1;
  steps.push({
    stepIndex: steps.length,
    phase: 'DONE',
    title: 'Sparse Multiplication Complete',
    explanation:
      finalNnz === 0
        ? `Result is an empty ${rA}×${cB} sparse matrix ([${rA}, ${cB}, 0]).`
        : `Multiplication produced ${finalNnz} non-zero elements in ${rA}×${cB} result matrix.`,
    codeLine: 23,
    pseudoLine: 12,
    cellStatesA: {},
    cellStatesB: {},
    cellStatesResult: { ...doneRes },
    tripletA: cloneTriplet(tA),
    tripletB: cloneTriplet(tB),
    tripletResult: cloneTriplet(resultTriplet),
    resultMatrix: cloneMatrix(resDense),
    nnzCounter: finalNnz,
    aux: { compareExpr: `Done! Result nnz = ${finalNnz}` },
  });

  return steps;
}

/**
 * Unified Entry Point
 */
export function generateAlgorithmSteps(op, matrixA, matrixB = null) {
  const validation = validateOperation(op, matrixA, matrixB);
  if (!validation.valid) {
    return { valid: false, error: validation.error, steps: [] };
  }

  let steps = [];
  switch (op) {
    case 'intro':
      steps = buildIntroSteps(matrixA, false);
      break;
    case 'dense-vs-sparse':
      steps = buildIntroSteps(matrixA, true);
      break;
    case 'triplet':
    case 'dense-to-sparse':
      steps = buildTripletSteps(matrixA);
      break;
    case 'sparse-to-dense':
      steps = buildSparseToDenseSteps(matrixA);
      break;
    case 'csr':
      steps = buildCsrSteps(matrixA);
      break;
    case 'csc':
      steps = buildCscSteps(matrixA);
      break;
    case 'linked-list':
      steps = buildLinkedListSteps(matrixA);
      break;
    case 'simple-transpose':
      steps = buildSimpleTransposeSteps(matrixA);
      break;
    case 'fast-transpose':
      steps = buildFastTransposeSteps(matrixA);
      break;
    case 'add':
      steps = buildAddSubSteps(matrixA, matrixB, 'add');
      break;
    case 'subtract':
      steps = buildAddSubSteps(matrixA, matrixB, 'subtract');
      break;
    case 'multiply':
      steps = buildMultiplySteps(matrixA, matrixB);
      break;
    default:
      return { valid: false, error: `Unknown operation: ${op}`, steps: [] };
  }

  return { valid: true, error: null, steps };
}
