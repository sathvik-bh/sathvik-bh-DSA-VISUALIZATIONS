/**
 * Educational Panel Data for Sparse Matrix Visualizer
 */

export const EDUCATION_SECTIONS = {
  overview: {
    definition:
      'A Sparse Matrix is a matrix in which the majority of elements are zero (typically more than 50%–70% zeros). Storing all zero values in a standard 2D array wastes RAM, cache bandwidth, and CPU cycles.',
    whyUsed: [
      'Dramatically reduces RAM footprint by storing only non-zero entries and their coordinates.',
      'Accelerates arithmetic (transpose, addition, multiplication) by skipping zero multiplications and additions.',
      'Enables massive real-world matrices (millions × millions, e.g., web graphs or user-item tables) that could never fit as dense arrays.',
    ],
    advantages: [
      'Lower memory usage when sparsity is high (often 10×–1000× smaller in real datasets).',
      'Faster algorithms: operations scale with non-zero count (nnz) rather than R × C.',
      'Better cache efficiency when using CSR/CSC contiguous arrays.',
    ],
    disadvantages: [
      'Overhead for small or low-sparsity matrices: storing row/col indices can use MORE bytes than dense storage (negative savings when nnz > (R×C)/3 − 1 for Triplet).',
      'Random element lookup matrix[r][c] is slower (O(log nnz) or O(row length)) compared to O(1) in a dense 2D array.',
      'Inserting a new non-zero element into static Triplet or CSR arrays requires shifting elements; Linked List handles dynamic inserts better at the cost of pointer memory.',
    ],
  },

  representations: [
    {
      name: 'Dense 2D Array',
      structure: 'int mat[R][C]',
      lookup: 'O(1)',
      space: 'R × C × sizeof(int)',
      bestFor: 'Low sparsity (< 50% zeros) or frequent random writes',
    },
    {
      name: 'Triplet (3-Tuple / COO)',
      structure: 'Array of (row, col, val) with header [R, C, nnz]',
      lookup: 'O(nnz) or O(log nnz)',
      space: '3 × (nnz + 1) × sizeof(int)',
      bestFor: 'Simple construction, textbook transpose, matrix I/O',
    },
    {
      name: 'Compressed Sparse Row (CSR)',
      structure: 'values[nnz], colIndex[nnz], rowPtr[R + 1]',
      lookup: 'O(log row_nnz)',
      space: '(2·nnz + R + 1) × sizeof(int)',
      bestFor: 'Fast row slicing & sparse matrix-vector multiplication (SpMV)',
    },
    {
      name: 'Compressed Sparse Column (CSC)',
      structure: 'values[nnz], rowIndex[nnz], colPtr[C + 1]',
      lookup: 'O(log col_nnz)',
      space: '(2·nnz + C + 1) × sizeof(int)',
      bestFor: 'Fast column slicing & solving linear systems (SciPy/MATLAB)',
    },
    {
      name: 'Linked List (Row-Linked)',
      structure: 'head[R] → Node(row, col, val, next*)',
      lookup: 'O(row_nnz)',
      space: 'R·ptr + nnz·(3·int + ptr)',
      bestFor: 'Frequent dynamic insertions & deletions',
    },
  ],

  applications: [
    {
      domain: 'Artificial Intelligence & Machine Learning',
      summary:
        'Feature matrices from one-hot encoding, pruned neural network weights, and gradient updates have 90%+ zeros, stored in CSR/COO inside PyTorch and TensorFlow.',
    },
    {
      domain: 'Graph Algorithms',
      summary:
        'Social networks, road maps, and citation graphs have billions of nodes where each node connects to only a handful of neighbors — represented as sparse adjacency matrices (CSR).',
    },
    {
      domain: 'Recommendation Systems',
      summary:
        'User-item rating matrices (Netflix, Amazon, Spotify) are 99%+ empty because each user interacts with a tiny fraction of the total catalog.',
    },
    {
      domain: 'Scientific Computing & Engineering',
      summary:
        'Finite Element Analysis (FEA), structural mechanics, and PDE solvers produce banded or tridiagonal sparse matrices solved via iterative sparse linear algebra.',
    },
    {
      domain: 'Search Engines',
      summary:
        'Web link matrices for PageRank and inverted term-document matrices index billions of pages where each page links to or contains very few terms.',
    },
    {
      domain: 'Natural Language Processing (NLP)',
      summary:
        'Bag-of-Words and TF-IDF matrices span vocabularies of 100,000+ words while each document uses only a few hundred unique tokens.',
    },
    {
      domain: 'Computer Vision',
      summary:
        '3D point clouds, LiDAR voxel grids, image segmentation masks, and Laplacian matting matrices are overwhelmingly empty space and rely on sparse convolutions.',
    },
  ],

  complexities: [
    { op: 'Dense → Triplet Conversion', time: 'O(R × C)', space: 'O(nnz)', note: 'Single row-major scan' },
    { op: 'Triplet → Dense Reconstruction', time: 'O(R × C + nnz)', space: 'O(R × C)', note: 'Zero-fill + scatter nnz' },
    { op: 'CSR / CSC Build', time: 'O(R × C)', space: 'O(2·nnz + R/C)', note: 'Or O(nnz) from sorted Triplet' },
    { op: 'Simple Transpose', time: 'O(C × nnz)', space: 'O(nnz)', note: 'Scans entire triplet per column' },
    { op: 'Fast Transpose', time: 'O(C + nnz)', space: 'O(C + nnz)', note: 'Frequency count + prefix sum' },
    { op: 'Sparse Addition / Subtraction', time: 'O(nnzA + nnzB)', space: 'O(nnzA + nnzB)', note: '2-pointer sorted merge' },
    { op: 'Sparse Multiplication (A × B)', time: 'O(R_A·nnzB + C_B·nnzA) worst', space: 'O(nnzB + nnzC)', note: 'Matches A.col == B.row pairs' },
  ],
};
