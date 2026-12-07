/**
 * Memory Efficiency Calculator for Sparse Matrix Representations
 * Transparently states sizeof(int) and sizeof(pointer) assumptions and
 * honestly shows negative savings when compressed storage exceeds dense storage.
 */

export function calculateMemoryStats(matrix, intBytes = 4, ptrBytes = 8) {
  const rows = matrix.length;
  const cols = rows > 0 ? matrix[0].length : 0;
  const totalElements = rows * cols;
  let zeroCount = 0;
  let nnz = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (matrix[r][c] === 0) zeroCount++;
      else nnz++;
    }
  }

  const sparsityPct = totalElements > 0 ? (zeroCount / totalElements) * 100 : 0;

  // Dense: rows * cols * intBytes
  const denseBytes = totalElements * intBytes;

  // Triplet (3-Tuple): (nnz + 1) rows * 3 ints * intBytes
  const tripletBytes = (nnz + 1) * 3 * intBytes;

  // CSR: values[nnz] + colIndex[nnz] + rowPtr[rows + 1]
  const csrBytes = (nnz * 2 + (rows + 1)) * intBytes;

  // CSC: values[nnz] + rowIndex[nnz] + colPtr[cols + 1]
  const cscBytes = (nnz * 2 + (cols + 1)) * intBytes;

  // Linked List: head[rows] pointers + nnz nodes * (3 ints + next pointer)
  const linkedListBytes = rows * ptrBytes + nnz * (3 * intBytes + ptrBytes);

  const calcSavings = (compressedBytes) => {
    const savedBytes = denseBytes - compressedBytes;
    const savedPct = denseBytes > 0 ? (savedBytes / denseBytes) * 100 : 0;
    return {
      bytes: compressedBytes,
      savedBytes,
      savedPct,
      isSaving: savedBytes > 0,
    };
  };

  return {
    rows,
    cols,
    totalElements,
    zeroCount,
    nnz,
    sparsityPct,
    intBytes,
    ptrBytes,
    denseBytes,
    triplet: calcSavings(tripletBytes),
    csr: calcSavings(csrBytes),
    csc: calcSavings(cscBytes),
    linkedList: calcSavings(linkedListBytes),
  };
}
