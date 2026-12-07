/**
 * Curated Sample Matrix Library & Random Sparse Matrix Generator
 */

export const PRESET_LIBRARY = [
  {
    id: 'demo-sparse',
    name: 'Classic 4×5 Sparse Demo',
    description: 'Balanced 4×5 matrix (75% zeros) ideal for Triplet, CSR, CSC & Transpose.',
    matrixA: [
      [0, 0, 9, 0, 0],
      [5, 0, 0, -3, 0],
      [0, 0, 0, 0, 8],
      [0, 7, 0, 0, 0],
    ],
    matrixB: [
      [0, 2, 0, 0, 0],
      [-5, 0, 0, 6, 0],
      [0, 0, 4, 0, -8],
      [0, 7, 0, 0, 1],
    ],
  },
  {
    id: 'identity-4',
    name: '4×4 Identity Matrix',
    description: 'Diagonal 1s (75% sparse). Shows clean diagonal triplet & symmetric transpose.',
    matrixA: [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
    matrixB: [
      [2, 0, 0, 0],
      [0, -1, 0, 0],
      [0, 0, 3, 0],
      [0, 0, 0, 5],
    ],
  },
  {
    id: 'tridiagonal-5',
    name: '5×5 Tridiagonal (PDE / Physics)',
    description: 'Common in finite-element & scientific computing (68% sparse).',
    matrixA: [
      [4, -1, 0, 0, 0],
      [-1, 4, -1, 0, 0],
      [0, -1, 4, -1, 0],
      [0, 0, -1, 4, -1],
      [0, 0, 0, -1, 4],
    ],
    matrixB: [
      [1, 1, 0, 0, 0],
      [1, 1, 1, 0, 0],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 1, 1],
      [0, 0, 0, 1, 1],
    ],
  },
  {
    id: 'multiply-pair',
    name: 'Multiplication Compatible (3×4 & 4×3)',
    description: 'Rectangular A (3×4) and B (4×3) for A × B dot-product demonstration.',
    matrixA: [
      [0, 3, 0, 0],
      [4, 0, 0, -2],
      [0, 0, 5, 0],
    ],
    matrixB: [
      [0, 2, 0],
      [5, 0, 0],
      [0, -1, 3],
      [4, 0, 0],
    ],
  },
  {
    id: 'cancellation-pair',
    name: 'Negative & Cancellation Pair',
    description: 'Tests negative values and A + B zero cancellations omitted from Triplet.',
    matrixA: [
      [0, 6, 0, -4],
      [0, 0, 9, 0],
      [-2, 0, 0, 5],
    ],
    matrixB: [
      [0, -6, 0, 4],
      [3, 0, -9, 0],
      [2, 0, 0, -5],
    ],
  },
  {
    id: 'all-zero',
    name: 'All-Zero Matrix (4×4)',
    description: 'Edge case: 100% sparse, nnz = 0 across all representations.',
    matrixA: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    matrixB: [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
  },
  {
    id: 'fully-dense',
    name: 'Fully Populated Matrix (4×4)',
    description: 'Edge case: 0% sparse — demonstrates negative memory savings in Triplet/CSR.',
    matrixA: [
      [2, 4, -1, 7],
      [5, 3, 8, 6],
      [-3, 9, 1, 2],
      [4, -2, 6, 8],
    ],
    matrixB: [
      [1, 0, 2, 0],
      [0, 1, 0, 2],
      [2, 0, 1, 0],
      [0, 2, 0, 1],
    ],
  },
  {
    id: 'single-row',
    name: 'Single Row Vector (1×6)',
    description: 'Edge case: 1×6 row vector with sparse non-zeros.',
    matrixA: [[0, 12, 0, -4, 0, 9]],
    matrixB: [[3, 0, 0, 4, 0, -1]],
  },
  {
    id: 'single-col',
    name: 'Single Column Vector (5×1)',
    description: 'Edge case: 5×1 column vector.',
    matrixA: [[0], [8], [0], [-5], [0]],
    matrixB: [[4], [0], [2], [5], [0]],
  },
];

export function generateRandomSparseMatrix(rows, cols, zeroPercent = 75, allowNegative = true) {
  const mat = [];
  const total = rows * cols;
  const targetZeros = Math.round((zeroPercent / 100) * total);
  const flat = Array(total).fill(0);

  const nonZeroCount = Math.max(0, total - targetZeros);
  const indices = Array.from({ length: total }, (_, i) => i);
  // Fisher-Yates shuffle
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  for (let k = 0; k < nonZeroCount; k++) {
    let val = Math.floor(Math.random() * 19) - 9; // -9..9
    if (!allowNegative || val === 0) {
      val = Math.floor(Math.random() * 9) + 1;
    }
    flat[indices[k]] = val;
  }

  for (let r = 0; r < rows; r++) {
    mat.push(flat.slice(r * cols, (r + 1) * cols));
  }
  return mat;
}
