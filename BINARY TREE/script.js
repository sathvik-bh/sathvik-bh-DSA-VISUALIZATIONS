/**
 * Binary Tree Studio — Main Application Coordinator
 * Connects all 15 Binary Tree types, interactive canvas (2D / 3D-Style / WebGL 3D),
 * step-by-step playback, live C code, simulated memory, analytics, comparisons,
 * tree reconstruction, educational modal, and 12-slide classroom presentation mode.
 */

import {
  TREE_TYPES,
  TREE_TYPE_GROUPS,
  OP_CATALOG,
} from './js/tree-types.js';
import {
  SimulatedAllocator,
  buildFromLevelOrder,
  cloneTree,
  compareTrees,
  computeAnalytics,
  escapeHtml,
  findAncestors,
  findDescendants,
  findInorderPredecessor,
  findInorderSuccessor,
  findLCA,
  findNodeById,
  findNodeByValue,
  findNodeDepth,
  findParentNode,
  findSiblingNode,
  generateRandomValuesForType,
  getAllNodesBFS,
  getBalanceFactor,
  isBalancedBinaryTree,
  isCompleteBinaryTree,
  isFullBinaryTree,
  isPerfectBinaryTree,
  isSymmetricBinaryTree,
  isValidBST,
  mirrorTree,
  realLeft,
  realRight,
  serializeToLevelOrder,
  structuralDeleteSteps,
  structuralInsertSteps,
  updateHeights,
  validateRedBlackTree,
  validateTreeInvariant,
} from './js/tree-core.js';
import { computeAllTraversals, generateTraversalSteps } from './js/algorithms/traversals.js';
import {
  avlDeleteSteps,
  avlInsertSteps,
  bstDeleteSteps,
  bstInsertSteps,
  bstSearchSteps,
  rbtDeleteSteps,
  rbtInsertSteps,
} from './js/algorithms/bst-avl-rbt.js';
import {
  buildTreeFromHeapArray,
  extractHeapArrayFromTree,
  heapBuildSteps,
  heapExtractRootSteps,
  heapInsertSteps,
  heapSortSteps,
} from './js/algorithms/heap.js';
import {
  buildExpressionTreeSteps,
  evaluateExpressionSteps,
  extractExpressionVariables,
  getExpressionNotations,
} from './js/algorithms/expression.js';
import { applyThreading, threadedInorderSteps } from './js/algorithms/threaded.js';
import {
  parseTokenList,
  reconstructFromInPostSteps,
  reconstructFromInPreSteps,
  reconstructFromLevelOrderSteps,
} from './js/algorithms/reconstruction.js';
import { C_SNIPPETS, C_STRUCTS, getStructKeyForTreeType, resolveSnippetKey } from './js/c-code-data.js';
import { renderComparisonBarChartSVG, runSequenceComparison } from './js/comparison.js';
import { renderEducationHTML } from './js/education.js';
import { PRESENTATION_SLIDES } from './js/presentation.js';
import { StepAnimationController } from './js/animation.js';
import { TreeCanvasVisualizer } from './js/visualizer-canvas.js';
import { TreeWebGL3DVisualizer } from './js/visualizer-3d.js';

const $ = (id) => document.getElementById(id);

const state = {
  treeType: 'bst',
  root: null,
  heapArray: [],
  allocator: new SimulatedAllocator(),
  selectedNodeId: null,
  viewMode: '3d-style', // '2d' | '3d-style' | 'webgl'
  showStats: true,
  showNil: false,
  threadedMode: 'double',
  bstDelStrategy: 'successor',
  generalSide: 'left',
  exprNotation: 'infix',
  exprText: '(3 + 5) * (10 - 2)',
  exprVars: { a: 4, b: 3, c: 2, x: 5, y: 7 },
  savedCompareTree: null,
  activeSnippetKey: 'bst_insert',
  runtimeStats: { comparisons: 0, rotations: 0, visitedCount: 0 },
  undoStack: [],
  redoStack: [],
  history: [],
  presIndex: 0,
  presAutoTimer: null,
};

const svgCanvas = new TreeCanvasVisualizer($('tree-svg-host'), {
  onSelectNode: (id) => handleSelectNode(id),
  onHoverNode: (id, evt) => handleHoverNode(id, evt),
});
const webglCanvas = new TreeWebGL3DVisualizer($('tree-webgl-host'));
const presCanvas = new TreeCanvasVisualizer($('pres-canvas-host'));

const animCtrl = new StepAnimationController({
  onStep: (step, idx, total) => applyStepFrame(step, idx, total),
  onStateChange: (info) => updatePlaybackUI(info),
  onComplete: () => {
    setNarrationBadge('DONE', 'success');
  },
});

const presAnimCtrl = new StepAnimationController({
  onStep: (step, idx, total) => {
    presCanvas.render({
      tree: step.tree,
      treeType: PRESENTATION_SLIDES[state.presIndex]?.treeType || 'bst',
      highlights: step.highlights,
      activeEdge: step.activeEdge,
      comparisonExpr: step.comparisonExpr || '',
      fit: idx === 0,
    });
    $('pres-step-status').textContent = `Step ${idx + 1}/${total} — ${step.message || ''}`;
  },
  onStateChange: (info) => {
    $('pres-step-play').textContent = info.isPlaying ? '⏸ Pause' : '▶ Play Steps';
  },
  onComplete: () => {
    if ($('pres-auto-advance').checked && !$('presentation-overlay').classList.contains('hidden')) {
      clearTimeout(state.presAutoTimer);
      state.presAutoTimer = setTimeout(() => {
        if (state.presIndex < PRESENTATION_SLIDES.length - 1) {
          loadPresentationSlide(state.presIndex + 1);
        }
      }, 1800);
    }
  },
});

/* ============================================================================
 * Initialization & Theme
 * ========================================================================== */

function init() {
  populateTreeTypeDropdown();
  initTheme();
  bindEvents();

  const params = new URLSearchParams(window.location.search);
  const qType = params.get('type');
  if (qType && TREE_TYPES[qType]) state.treeType = qType;

  switchTreeType(state.treeType, { recordUndo: false });
  renderCodePanel('bst_insert', '', {});
  renderHistory();

  if (params.get('demo') === '1') {
    openPresentationMode();
  }
}

function initTheme() {
  const saved = localStorage.getItem('dsa_bt_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  $('theme-icon').textContent = saved === 'light' ? '🌙' : '☀';
}

function toggleTheme() {
  const curr = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = curr === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('dsa_bt_theme', next);
  $('theme-icon').textContent = next === 'light' ? '🌙' : '☀';
  renderCurrentTree();
}

function populateTreeTypeDropdown() {
  const sel = $('select-tree-type');
  sel.innerHTML = TREE_TYPE_GROUPS.map(
    (g) => `
    <optgroup label="${escapeHtml(g.label)}">
      ${g.types.map((id) => `<option value="${id}">${escapeHtml(TREE_TYPES[id].name)}</option>`).join('')}
    </optgroup>
  `
  ).join('');
  sel.value = state.treeType;
}

/* ============================================================================
 * Snapshot / Undo / Redo / History
 * ========================================================================== */

function pushUndoSnapshot(label) {
  state.undoStack.push({
    treeType: state.treeType,
    root: cloneTree(state.root),
    heapArray: [...state.heapArray],
    alloc: state.allocator.snapshot(),
    label,
  });
  if (state.undoStack.length > 35) state.undoStack.shift();
  state.redoStack = [];
  updateUndoRedoButtons();
}

function undo() {
  if (animCtrl.isPlaying) return warnPlaying();
  if (!state.undoStack.length) return;
  state.redoStack.push({
    treeType: state.treeType,
    root: cloneTree(state.root),
    heapArray: [...state.heapArray],
    alloc: state.allocator.snapshot(),
    label: 'Redo',
  });
  const snap = state.undoStack.pop();
  state.treeType = snap.treeType;
  state.root = snap.root;
  state.heapArray = snap.heapArray;
  state.allocator.restore(snap.alloc);
  animCtrl.clear();
  syncUIForType();
  renderCurrentTree({ fit: true });
  setNarration(`Undid: ${snap.label}`, 'UNDO', 'normal');
  addHistory(`Undo (${snap.label})`);
  updateUndoRedoButtons();
}

function redo() {
  if (animCtrl.isPlaying) return warnPlaying();
  if (!state.redoStack.length) return;
  state.undoStack.push({
    treeType: state.treeType,
    root: cloneTree(state.root),
    heapArray: [...state.heapArray],
    alloc: state.allocator.snapshot(),
    label: 'Undo',
  });
  const snap = state.redoStack.pop();
  state.treeType = snap.treeType;
  state.root = snap.root;
  state.heapArray = snap.heapArray;
  state.allocator.restore(snap.alloc);
  animCtrl.clear();
  syncUIForType();
  renderCurrentTree({ fit: true });
  setNarration('Redid previous tree mutation.', 'REDO', 'normal');
  addHistory('Redo');
  updateUndoRedoButtons();
}

function updateUndoRedoButtons() {
  $('btn-undo').disabled = state.undoStack.length === 0 || animCtrl.isPlaying;
  $('btn-redo').disabled = state.redoStack.length === 0 || animCtrl.isPlaying;
}

function addHistory(text) {
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  state.history.unshift({ time, type: TREE_TYPES[state.treeType].shortName, text });
  if (state.history.length > 40) state.history.pop();
  renderHistory();
}

function renderHistory() {
  const ul = $('history-list');
  if (!state.history.length) {
    ul.innerHTML = '<li class="history-item muted">No operations recorded yet.</li>';
    return;
  }
  ul.innerHTML = state.history
    .map((h) => `<li class="history-item"><strong>[${escapeHtml(h.type)}]</strong> ${escapeHtml(h.text)} <span class="muted" style="float:right">${h.time}</span></li>`)
    .join('');
}

/* ============================================================================
 * Switching Tree Types & Presets
 * ========================================================================== */

function switchTreeType(typeId, { recordUndo = true } = {}) {
  if (animCtrl.isPlaying) return warnPlaying();
  if (recordUndo && state.root) pushUndoSnapshot(`Switch to ${TREE_TYPES[typeId].shortName}`);
  state.treeType = typeId;
  state.selectedNodeId = null;
  state.runtimeStats = { comparisons: 0, rotations: 0, visitedCount: 0 };
  animCtrl.clear();

  $('select-tree-type').value = typeId;
  document.querySelectorAll('.qtype-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.type === typeId);
  });

  syncUIForType();
  loadPresetByIndex(0, { silentHistory: true });
  setNarration(`Switched to ${TREE_TYPES[typeId].name}. ${TREE_TYPES[typeId].duplicatePolicy.short}.`, TREE_TYPES[typeId].shortName.toUpperCase(), 'normal');
  addHistory(`Switched to ${TREE_TYPES[typeId].name}`);
}

function syncUIForType() {
  const meta = TREE_TYPES[state.treeType];
  $('type-heading').textContent = meta.name;
  $('type-badge').textContent = meta.badge;
  $('type-definition').textContent = meta.definition;
  $('dup-policy-badge').innerHTML = `<strong>Duplicate Policy:</strong> ${escapeHtml(meta.duplicatePolicy.short)} — <span class="muted">${escapeHtml(meta.duplicatePolicy.detail)}</span>`;

  $('type-details-body').innerHTML = `
    <div><strong>Structural Properties:</strong><ul>${meta.properties.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul></div>
    <div><strong>Advantages:</strong><ul>${meta.advantages.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul></div>
    <div><strong>Disadvantages:</strong><ul>${meta.disadvantages.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul></div>
    <div><strong>Applications:</strong><ul>${meta.applications.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul></div>
    <div><strong>Complexity:</strong> Search <code>${escapeHtml(meta.complexities.search)}</code> | Insert <code>${escapeHtml(meta.complexities.insert)}</code> | Delete <code>${escapeHtml(meta.complexities.delete)}</code> | Space <code>${escapeHtml(meta.complexities.space)}</code><br><small class="muted">${escapeHtml(meta.complexities.note)}</small></div>
  `;

  // Presets dropdown
  $('select-preset').innerHTML = meta.presets.map((p, idx) => `<option value="${idx}">${escapeHtml(p.label)}</option>`).join('');

  // Operations buttons (show only supported operations)
  const supported = new Set(meta.supportedOps);
  const opsGrid = $('ops-grid');
  const queryOps = [
    'findMin', 'findMax', 'successor', 'predecessor',
    'height', 'countTotal', 'countLeaves', 'countInternal',
    'countEdges', 'diameter', 'mirror',
    'isBalanced', 'isSymmetric', 'isFull', 'isComplete',
    'isPerfect', 'validateBST',
    'peekRoot', 'extractRoot', 'buildHeap', 'heapSort',
  ];
  opsGrid.innerHTML = queryOps
    .filter((k) => supported.has(k))
    .map((k) => {
      const item = OP_CATALOG.find((o) => o.key === k);
      return `<button type="button" class="op-action-btn" data-op="${k}">${escapeHtml(item ? item.label : k)}</button>`;
    })
    .join('');

  opsGrid.querySelectorAll('.op-action-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleOpButton(btn.dataset.op));
  });

  // Unsupported reasons
  const unsupEntries = Object.entries(meta.unsupportedReasons || {});
  const wrap = $('unsupported-ops-wrap');
  if (unsupEntries.length) {
    wrap.classList.remove('hidden');
    $('unsupported-ops-list').innerHTML = unsupEntries
      .map(([k, reason]) => {
        const item = OP_CATALOG.find((o) => o.key === k);
        return `<li><strong>${escapeHtml(item ? item.label : k)}:</strong> ${escapeHtml(reason)}</li>`;
      })
      .join('');
  } else {
    wrap.classList.add('hidden');
  }

  // Toggle main Insert/Delete/Search buttons based on type
  $('btn-insert-one').disabled = !supported.has('insert');
  $('btn-delete-one').disabled = !supported.has('delete');
  $('btn-search-one').disabled = !supported.has('search');
  $('btn-lca').disabled = !supported.has('lca');

  // Heap array bar visibility
  $('heap-array-bar').classList.toggle('hidden', state.treeType !== 'min-heap' && state.treeType !== 'max-heap');

  renderTypeSpecialCard();
  renderSelectedNodeUI();
}

function renderTypeSpecialCard() {
  const card = $('type-special-card');
  const t = state.treeType;

  if (t === 'general') {
    const sel = findNodeById(state.root, state.selectedNodeId);
    card.classList.remove('hidden');
    card.innerHTML = `
      <h3 class="section-label">General Binary Tree Placement</h3>
      <p class="panel-summary">Click any node to select it as Parent, or leave unselected for level-order insertion.</p>
      <div class="input-row">
        <span class="pill-tag">Parent: ${sel ? escapeHtml(sel.data) : 'Auto (BFS)'}</span>
        <select id="sel-general-side">
          <option value="left" ${state.generalSide === 'left' ? 'selected' : ''}>Insert as LEFT Child</option>
          <option value="right" ${state.generalSide === 'right' ? 'selected' : ''}>Insert as RIGHT Child</option>
        </select>
      </div>
    `;
    $('sel-general-side').addEventListener('change', (e) => { state.generalSide = e.target.value; });
    return;
  }

  if (t === 'bst') {
    card.classList.remove('hidden');
    card.innerHTML = `
      <h3 class="section-label">BST Deletion Case-3 Strategy</h3>
      <select id="sel-bst-del">
        <option value="successor" ${state.bstDelStrategy === 'successor' ? 'selected' : ''}>Replace with Inorder Successor (Min of Right)</option>
        <option value="predecessor" ${state.bstDelStrategy === 'predecessor' ? 'selected' : ''}>Replace with Inorder Predecessor (Max of Left)</option>
      </select>
    `;
    $('sel-bst-del').addEventListener('change', (e) => { state.bstDelStrategy = e.target.value; });
    return;
  }

  if (t === 'avl') {
    card.classList.remove('hidden');
    card.innerHTML = `
      <h3 class="section-label">AVL Rotation Case Demos</h3>
      <div class="btn-row-4">
        <button type="button" data-avldemo="ll">LL Demo</button>
        <button type="button" data-avldemo="rr">RR Demo</button>
        <button type="button" data-avldemo="lr">LR Demo</button>
        <button type="button" data-avldemo="rl">RL Demo</button>
      </div>
    `;
    card.querySelectorAll('[data-avldemo]').forEach((b) => {
      b.addEventListener('click', () => runAVLDemo(b.dataset.avldemo));
    });
    return;
  }

  if (t === 'rbt') {
    const rbCheck = validateRedBlackTree(state.root);
    card.classList.remove('hidden');
    card.innerHTML = `
      <div class="panel-header">
        <h3 class="section-label">Red-Black Properties</h3>
        <label class="mini-switch">
          <input id="chk-show-nil" type="checkbox" ${state.showNil ? 'checked' : ''} />
          <span>Show NIL</span>
        </label>
      </div>
      <div id="rb-checklist-host" class="rb-checklist">
        ${renderRBChecklistHTML(rbCheck)}
      </div>
    `;
    $('chk-show-nil').addEventListener('change', (e) => {
      state.showNil = e.target.checked;
      svgCanvas.setShowNil(state.showNil);
    });
    return;
  }

  if (t === 'threaded') {
    card.classList.remove('hidden');
    card.innerHTML = `
      <h3 class="section-label">Threaded Binary Tree Mode</h3>
      <select id="sel-threaded-mode">
        <option value="double" ${state.threadedMode === 'double' ? 'selected' : ''}>Double-Threaded (Left Pred + Right Succ)</option>
        <option value="right" ${state.threadedMode === 'right' ? 'selected' : ''}>Right-Threaded (Inorder Successor)</option>
        <option value="left" ${state.threadedMode === 'left' ? 'selected' : ''}>Left-Threaded (Inorder Predecessor)</option>
      </select>
      <button id="btn-threaded-walk" type="button" class="btn-primary">▶ Stackless Threaded Inorder</button>
    `;
    $('sel-threaded-mode').addEventListener('change', (e) => {
      state.threadedMode = e.target.value;
      if (state.root) {
        applyThreading(state.root, state.threadedMode);
        renderCurrentTree();
      }
    });
    $('btn-threaded-walk').addEventListener('click', runThreadedInorder);
    return;
  }

  if (t === 'expression') {
    const notations = state.root ? getExpressionNotations(state.root) : { infix: '', prefix: '', postfix: '' };
    const vars = state.root ? extractExpressionVariables(state.root) : [];
    card.classList.remove('hidden');
    card.innerHTML = `
      <h3 class="section-label">Expression Tree Builder &amp; Evaluator</h3>
      <select id="sel-expr-notation">
        <option value="infix" ${state.exprNotation === 'infix' ? 'selected' : ''}>Infix Notation (e.g. (3 + 5) * 2)</option>
        <option value="postfix" ${state.exprNotation === 'postfix' ? 'selected' : ''}>Postfix Notation (e.g. 3 5 + 2 *)</option>
        <option value="prefix" ${state.exprNotation === 'prefix' ? 'selected' : ''}>Prefix Notation (e.g. * + 3 5 2)</option>
      </select>
      <div class="inline-go">
        <input id="input-expr-str" type="text" value="${escapeHtml(state.exprText)}" placeholder="Enter math expression..." />
        <button id="btn-expr-build" type="button" class="btn-primary">Build</button>
      </div>
      ${
        vars.length
          ? `<div class="field"><span>Variable Bindings</span><div class="input-row">${vars
              .map(
                (v) =>
                  `<label class="field"><span>${escapeHtml(v)} =</span><input class="expr-var-input" data-var="${escapeHtml(v)}" type="number" step="any" value="${state.exprVars[v] ?? 2}" /></label>`
              )
              .join('')}</div></div>`
          : ''
      }
      <button id="btn-expr-eval" type="button">⚡ Evaluate Bottom-Up</button>
      <div class="selected-info mono" style="font-size:11px;">
        <div><strong>Infix:</strong> ${escapeHtml(notations.infix || '—')}</div>
        <div><strong>Prefix:</strong> ${escapeHtml(notations.prefix || '—')}</div>
        <div><strong>Postfix:</strong> ${escapeHtml(notations.postfix || '—')}</div>
      </div>
    `;
    $('sel-expr-notation').addEventListener('change', (e) => { state.exprNotation = e.target.value; });
    $('btn-expr-build').addEventListener('click', () => {
      state.exprText = $('input-expr-str').value;
      buildExpressionInteractive(state.exprText, state.exprNotation, true);
    });
    card.querySelectorAll('.expr-var-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        state.exprVars[inp.dataset.var] = Number(inp.value);
      });
    });
    $('btn-expr-eval').addEventListener('click', runExpressionEval);
    return;
  }

  if (t === 'perfect') {
    card.classList.remove('hidden');
    card.innerHTML = `
      <h3 class="section-label">Perfect Binary Tree Level Controls</h3>
      <p class="panel-summary">Perfect trees have n = 2^(h+1) - 1 nodes. Expand or trim an entire level at once:</p>
      <div class="btn-row-2">
        <button id="btn-perfect-expand" type="button" class="btn-primary">+ Add Full Level</button>
        <button id="btn-perfect-trim" type="button" class="btn-danger">− Trim Bottom Level</button>
      </div>
    `;
    $('btn-perfect-expand').addEventListener('click', expandPerfectLevel);
    $('btn-perfect-trim').addEventListener('click', trimPerfectLevel);
    return;
  }

  card.classList.add('hidden');
}

function renderRBChecklistHTML(rbCheck) {
  return rbCheck.props
    .map(
      (p) => `
    <div class="rb-prop-row ${p.ok ? 'rb-prop-ok' : 'rb-prop-fail'}" title="${escapeHtml(p.detail)}">
      <span>${p.ok ? '✓' : '✕'}</span>
      <span>${escapeHtml(p.label)}</span>
    </div>
  `
    )
    .join('');
}

/* ============================================================================
 * Tree Population & Presets
 * ========================================================================== */

function buildTreeQuietlyForType(type, values) {
  state.allocator.reset();
  let root = null;
  let heapArr = [];

  if (type === 'bst') {
    for (const v of values) {
      const r = bstInsertSteps(root, v, state.allocator);
      if (!r.error) root = r.root;
    }
  } else if (type === 'avl') {
    for (const v of values) {
      const r = avlInsertSteps(root, v, state.allocator);
      if (!r.error) root = r.root;
    }
  } else if (type === 'rbt') {
    for (const v of values) {
      const r = rbtInsertSteps(root, v, state.allocator);
      if (!r.error) root = r.root;
    }
  } else if (type === 'threaded') {
    for (const v of values) {
      const r = bstInsertSteps(root, v, state.allocator);
      if (!r.error) root = r.root;
    }
    if (root) applyThreading(root, state.threadedMode);
  } else if (type === 'min-heap' || type === 'max-heap') {
    for (const v of values) {
      const r = heapInsertSteps(heapArr, v, type, state.allocator);
      heapArr = r.array;
      root = r.root;
    }
  } else {
    for (const v of values) {
      const r = structuralInsertSteps(root, v, type, state.allocator);
      if (!r.error) root = r.root;
    }
  }
  return { root, heapArr };
}

function loadPresetByIndex(idx = 0, { silentHistory = false } = {}) {
  const meta = TREE_TYPES[state.treeType];
  const preset = meta.presets[idx] || meta.presets[0];
  if (!preset) return;

  state.allocator.reset();
  state.heapArray = [];
  state.selectedNodeId = null;
  animCtrl.clear();

  if (state.treeType === 'expression') {
    state.exprText = preset.expr;
    state.exprNotation = preset.notation;
    const res = buildExpressionTreeSteps(preset.expr, preset.notation, state.allocator);
    state.root = res.root;
    renderTypeSpecialCard();
    renderCurrentTree({ fit: true });
    if (!silentHistory) addHistory(`Loaded preset "${preset.label}"`);
    return;
  }

  if (preset.levelOrder) {
    state.root = buildFromLevelOrder(preset.levelOrder, state.allocator);
  } else if (preset.chain) {
    let r = null;
    let tail = null;
    for (let i = 0; i < preset.chain.length; i++) {
      const item = preset.chain[i];
      const node = buildFromLevelOrder([item.v], state.allocator);
      if (!r) { r = node; tail = node; }
      else {
        if (preset.chain[i - 1].dir === 'L') tail.left = node;
        else tail.right = node;
        tail = node;
      }
    }
    updateHeights(r);
    state.root = r;
  } else if (preset.values) {
    const built = buildTreeQuietlyForType(state.treeType, preset.values);
    state.root = built.root;
    state.heapArray = built.heapArr;
  }

  renderTypeSpecialCard();
  renderCurrentTree({ fit: true });
  if (!silentHistory) addHistory(`Loaded preset "${preset.label}"`);
}

/* ============================================================================
 * Interactive Mutations & Operations
 * ========================================================================== */

function readIntInput(el) {
  const raw = String(el.value || '').trim();
  if (!raw) return { error: 'Please enter an integer value.' };
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || Math.abs(n) > 9999) {
    return { error: 'Enter a valid integer between -9999 and 9999.' };
  }
  return { value: n };
}

function warnPlaying() {
  setNarration('Pause or finish the active animation before modifying the tree.', 'LOCKED', 'error');
}

function handleInsertOne() {
  if (animCtrl.isPlaying) return warnPlaying();
  const parsed = readIntInput($('input-value'));
  if (parsed.error) return setNarration(parsed.error, 'INVALID', 'error');
  const v = parsed.value;

  pushUndoSnapshot(`Insert ${v}`);
  let res;
  const t = state.treeType;

  if (t === 'bst') {
    res = bstInsertSteps(state.root, v, state.allocator);
    state.activeSnippetKey = 'bst_insert';
  } else if (t === 'avl') {
    res = avlInsertSteps(state.root, v, state.allocator);
    state.activeSnippetKey = 'avl_insert';
  } else if (t === 'rbt') {
    res = rbtInsertSteps(state.root, v, state.allocator);
    state.activeSnippetKey = 'rbt_insert';
  } else if (t === 'threaded') {
    res = bstInsertSteps(state.root, v, state.allocator);
    if (!res.error) {
      applyThreading(res.root, state.threadedMode);
      res.steps.forEach((s) => applyThreading(s.tree, state.threadedMode));
    }
    state.activeSnippetKey = 'bst_insert';
  } else if (t === 'min-heap' || t === 'max-heap') {
    res = heapInsertSteps(state.heapArray, v, t, state.allocator);
    if (!res.error) state.heapArray = res.array;
    state.activeSnippetKey = 'heap_insert';
  } else if (t === 'full') {
    const pairParsed = readIntInput($('input-value-b'));
    const pairVal = pairParsed.error ? v + 1 : pairParsed.value;
    res = structuralInsertSteps(state.root, v, t, state.allocator, { pairValue: pairVal });
    state.activeSnippetKey = 'struct_insert';
  } else {
    res = structuralInsertSteps(state.root, v, t, state.allocator, {
      parentId: state.selectedNodeId,
      side: state.generalSide,
    });
    state.activeSnippetKey = 'struct_insert';
  }

  if (res.error) {
    state.undoStack.pop();
    updateUndoRedoButtons();
    return setNarration(res.error, 'REJECTED', 'error');
  }

  state.root = res.root;
  state.runtimeStats.comparisons += res.comparisons || 0;
  state.runtimeStats.rotations += res.rotations || 0;
  addHistory(`Inserted ${v}`);
  animCtrl.load(res.steps, { autoPlay: true });
}

function handleDeleteOne(overrideVal = null) {
  if (animCtrl.isPlaying) return warnPlaying();
  let v = overrideVal;
  if (v === null) {
    const parsed = readIntInput($('input-value'));
    if (parsed.error) return setNarration(parsed.error, 'INVALID', 'error');
    v = parsed.value;
  }

  pushUndoSnapshot(`Delete ${v}`);
  let res;
  const t = state.treeType;

  if (t === 'bst') {
    res = bstDeleteSteps(state.root, v, state.allocator, state.bstDelStrategy);
    state.activeSnippetKey = 'bst_delete';
  } else if (t === 'avl') {
    res = avlDeleteSteps(state.root, v, state.allocator);
    state.activeSnippetKey = 'avl_delete';
  } else if (t === 'rbt') {
    res = rbtDeleteSteps(state.root, v, state.allocator);
    state.activeSnippetKey = 'rbt_delete';
  } else if (t === 'threaded') {
    res = bstDeleteSteps(state.root, v, state.allocator, 'successor');
    if (!res.error) {
      if (res.root) applyThreading(res.root, state.threadedMode);
      res.steps.forEach((s) => { if (s.tree) applyThreading(s.tree, state.threadedMode); });
    }
    state.activeSnippetKey = 'bst_delete';
  } else {
    res = structuralDeleteSteps(state.root, v, t, state.allocator);
    state.activeSnippetKey = 'struct_delete';
  }

  if (res.error) {
    state.undoStack.pop();
    updateUndoRedoButtons();
    return setNarration(res.error, 'NOT FOUND', 'error');
  }

  state.root = res.root;
  if (state.selectedNodeId && !findNodeById(state.root, state.selectedNodeId)) {
    state.selectedNodeId = null;
  }
  state.runtimeStats.comparisons += res.comparisons || 0;
  state.runtimeStats.rotations += res.rotations || 0;
  addHistory(`Deleted ${v}`);
  animCtrl.load(res.steps, { autoPlay: true });
}

function handleSearchOne() {
  if (animCtrl.isPlaying) return warnPlaying();
  const parsed = readIntInput($('input-value'));
  if (parsed.error) return setNarration(parsed.error, 'INVALID', 'error');
  const v = parsed.value;

  if (['bst', 'avl', 'rbt', 'threaded'].includes(state.treeType)) {
    const res = bstSearchSteps(state.root, v);
    state.activeSnippetKey = 'bst_search';
    state.runtimeStats.comparisons = res.comparisons;
    addHistory(`Search ${v} (${res.found ? 'Found' : 'Not found'}, ${res.comparisons} cmp)`);
    animCtrl.load(res.steps, { autoPlay: true });
    return;
  }

  // BFS search for unordered binary trees & heaps
  if (!state.root) return setNarration('Tree is empty.', 'EMPTY', 'error');
  const steps = [];
  const q = [state.root];
  const visited = [];
  let comparisons = 0;
  let found = null;

  while (q.length) {
    const curr = q.shift();
    comparisons++;
    const hl = {};
    visited.forEach((id) => { hl[id] = 'visited'; });
    hl[curr.id] = curr.data === v ? 'found' : 'active';
    steps.push({
      tree: cloneTree(state.root),
      highlights: hl,
      message: `BFS Comparison #${comparisons}: checking ${curr.data} ${curr.data === v ? '== ' + v + ' (FOUND!)' : '!= ' + v}.`,
      codeLine: curr.data === v ? 'found' : 'visit',
      variables: { key: v, curr: curr.data, comparisons },
      comparisons,
      rotations: 0,
    });
    if (curr.data === v) {
      found = curr;
      break;
    }
    visited.push(curr.id);
    if (realLeft(curr)) q.push(realLeft(curr));
    if (realRight(curr)) q.push(realRight(curr));
  }
  if (!found) {
    const hl = {};
    visited.forEach((id) => { hl[id] = 'visited'; });
    steps.push({
      tree: cloneTree(state.root),
      highlights: hl,
      message: `Value ${v} not found after scanning ${comparisons} nodes.`,
      codeLine: 'not_found',
      comparisons,
      rotations: 0,
    });
  }
  state.activeSnippetKey = 'level_order';
  state.runtimeStats.comparisons = comparisons;
  addHistory(`BFS Search ${v} (${found ? 'Found' : 'Not found'})`);
  animCtrl.load(steps, { autoPlay: true });
}

function handleInsertBatch() {
  if (animCtrl.isPlaying) return warnPlaying();
  const parsed = parseTokenList($('input-batch').value, false);
  if (parsed.error) return setNarration(parsed.error, 'INVALID', 'error');
  if (!parsed.values.length) return setNarration('Enter comma or space-separated integers.', 'EMPTY', 'error');

  if (state.treeType === 'perfect') {
    const valid = [1, 3, 7, 15, 31];
    if (!valid.includes(parsed.values.length)) {
      return setNarration(`Perfect Binary Tree requires 1, 3, 7, 15, or 31 values (received ${parsed.values.length}).`, 'INVARIANT', 'error');
    }
  }
  if (state.treeType === 'full' && parsed.values.length % 2 === 0) {
    return setNarration(`Full Binary Tree requires an odd number of nodes (received ${parsed.values.length}).`, 'INVARIANT', 'error');
  }

  pushUndoSnapshot('Batch Insert');
  const built = buildTreeQuietlyForType(state.treeType, parsed.values.slice(0, 31));
  state.root = built.root;
  state.heapArray = built.heapArr;
  animCtrl.clear();
  renderCurrentTree({ fit: true });
  setNarration(`Built ${TREE_TYPES[state.treeType].shortName} from [${parsed.values.slice(0, 31).join(', ')}].`, 'BUILT', 'success');
  addHistory(`Batch built ${parsed.values.length} nodes`);
}

function handleBuildLevelOrder() {
  if (animCtrl.isPlaying) return warnPlaying();
  const parsed = parseTokenList($('input-levelorder').value, true);
  if (parsed.error) return setNarration(parsed.error, 'INVALID', 'error');
  if (!parsed.values.length) return setNarration('Enter level-order tokens (e.g. 10, 5, 15, null, 7).', 'EMPTY', 'error');

  const tmpAlloc = new SimulatedAllocator();
  const candidate = buildFromLevelOrder(parsed.values, tmpAlloc);
  const check = validateTreeInvariant(candidate, state.treeType);
  if (!check.valid) {
    return setNarration(`Level-order input violates ${TREE_TYPES[state.treeType].shortName}: ${check.message}. Switch to General Binary Tree or adjust input.`, 'INVARIANT', 'error');
  }

  pushUndoSnapshot('Level-Order Load');
  state.allocator = tmpAlloc;
  state.root = candidate;
  if (state.treeType === 'threaded' && state.root) applyThreading(state.root, state.threadedMode);
  if (state.treeType === 'min-heap' || state.treeType === 'max-heap') state.heapArray = extractHeapArrayFromTree(state.root);
  animCtrl.clear();
  renderCurrentTree({ fit: true });
  setNarration(`Constructed ${TREE_TYPES[state.treeType].shortName} from level-order input.`, 'LOADED', 'success');
  addHistory('Constructed from level-order');
}

function handleGenerateRandom() {
  if (animCtrl.isPlaying) return warnPlaying();
  if (state.treeType === 'expression') {
    const samples = ['(3 + 5) * (10 - 2)', '(8 + 4) / (6 - 4)', 'a * b + c ^ 2', '15 - 3 * (2 + 1)'];
    const pick = samples[Math.floor(Math.random() * samples.length)];
    state.exprText = pick;
    state.exprNotation = 'infix';
    buildExpressionInteractive(pick, 'infix', false);
    return;
  }
  const count = Number($('input-random-count').value) || 7;
  const vals = generateRandomValuesForType(state.treeType, count);
  pushUndoSnapshot('Generate Random');
  const built = buildTreeQuietlyForType(state.treeType, vals);
  state.root = built.root;
  state.heapArray = built.heapArr;
  animCtrl.clear();
  renderCurrentTree({ fit: true });
  setNarration(`Generated random ${TREE_TYPES[state.treeType].shortName} with ${vals.length} nodes.`, 'RANDOM', 'success');
  addHistory(`Generated random (${vals.length} nodes)`);
}

function expandPerfectLevel() {
  if (animCtrl.isPlaying) return warnPlaying();
  const currCount = getAllNodesBFS(state.root).length;
  const target = currCount === 0 ? 1 : currCount * 2 + 1;
  if (target > 31) return setNarration('Max display limit (31 nodes) reached for Perfect Binary Tree.', 'LIMIT', 'error');
  pushUndoSnapshot('Expand Perfect Level');
  const vals = generateRandomValuesForType('perfect', target);
  const built = buildTreeQuietlyForType('perfect', vals);
  state.root = built.root;
  renderCurrentTree({ fit: true });
  setNarration(`Expanded Perfect Binary Tree to ${target} nodes (h=${Math.log2(target + 1) - 1}).`, 'EXPANDED', 'success');
}

function trimPerfectLevel() {
  if (animCtrl.isPlaying) return warnPlaying();
  const currCount = getAllNodesBFS(state.root).length;
  if (currCount <= 1) {
    pushUndoSnapshot('Clear Perfect');
    state.root = null;
    state.allocator.reset();
    renderCurrentTree();
    return;
  }
  const target = Math.floor((currCount - 1) / 2);
  pushUndoSnapshot('Trim Perfect Level');
  const existing = getAllNodesBFS(state.root).slice(0, target).map((n) => n.data);
  const built = buildTreeQuietlyForType('perfect', existing);
  state.root = built.root;
  renderCurrentTree({ fit: true });
  setNarration(`Trimmed bottom level -> ${target} nodes remaining.`, 'TRIMMED', 'normal');
}

function runAVLDemo(kind) {
  if (animCtrl.isPlaying) return warnPlaying();
  const setups = {
    ll: { seed: [30, 20], ins: 10, label: 'LL Rotation (Right-Rotate at 30)' },
    rr: { seed: [10, 20], ins: 30, label: 'RR Rotation (Left-Rotate at 10)' },
    lr: { seed: [30, 10], ins: 20, label: 'LR Rotation (Left-Rotate 10, Right-Rotate 30)' },
    rl: { seed: [10, 30], ins: 20, label: 'RL Rotation (Right-Rotate 30, Left-Rotate 10)' },
  };
  const cfg = setups[kind];
  if (!cfg) return;
  pushUndoSnapshot(`AVL ${kind.toUpperCase()} Demo`);
  const built = buildTreeQuietlyForType('avl', cfg.seed);
  state.root = built.root;
  const res = avlInsertSteps(state.root, cfg.ins, state.allocator);
  state.root = res.root;
  state.activeSnippetKey = 'avl_insert';
  state.runtimeStats.rotations += res.rotations;
  addHistory(`AVL ${cfg.label}`);
  animCtrl.load(res.steps, { autoPlay: true });
}

function runThreadedInorder() {
  if (animCtrl.isPlaying) return warnPlaying();
  const res = threadedInorderSteps(state.root, state.threadedMode);
  if (res.error) return setNarration(res.error, 'ERROR', 'error');
  state.activeSnippetKey = 'threaded_inorder';
  addHistory(`Stackless Threaded Inorder (${state.threadedMode})`);
  animCtrl.load(res.steps, { autoPlay: true });
}

function buildExpressionInteractive(expr, notation, animate = true) {
  if (animCtrl.isPlaying) return warnPlaying();
  pushUndoSnapshot('Build Expression Tree');
  const tmpAlloc = new SimulatedAllocator();
  const res = buildExpressionTreeSteps(expr, notation, tmpAlloc);
  if (res.error) {
    state.undoStack.pop();
    return setNarration(res.error, 'SYNTAX ERROR', 'error');
  }
  state.allocator = tmpAlloc;
  state.root = res.root;
  state.activeSnippetKey = 'expr_build';
  renderTypeSpecialCard();
  addHistory(`Built Expression Tree: ${expr}`);
  if (animate) animCtrl.load(res.steps, { autoPlay: true });
  else renderCurrentTree({ fit: true });
}

function runExpressionEval() {
  if (animCtrl.isPlaying) return warnPlaying();
  const res = evaluateExpressionSteps(state.root, state.exprVars);
  if (res.error) {
    if (res.steps && res.steps.length) animCtrl.load(res.steps, { autoPlay: true });
    return setNarration(res.error, 'EVAL ERROR', 'error');
  }
  state.root = res.root;
  state.activeSnippetKey = 'expr_eval';
  addHistory(`Evaluated Expression = ${res.result}`);
  animCtrl.load(res.steps, { autoPlay: true });
}

function handleTraversal(kind) {
  if (animCtrl.isPlaying) return warnPlaying();
  const mode = $('chk-iterative-dfs').checked ? 'iterative' : 'recursive';
  const res = generateTraversalSteps(state.root, kind, mode);
  if (res.error) return setNarration(res.error, 'EMPTY', 'error');

  if (mode === 'iterative' && ['inorder', 'preorder', 'postorder'].includes(kind)) {
    state.activeSnippetKey = `${kind}_iter`;
  } else {
    state.activeSnippetKey = resolveSnippetKey(state.treeType, kind);
  }
  state.runtimeStats.visitedCount = res.output.length;
  addHistory(`${kind.toUpperCase()} (${mode}): [${res.output.join(', ')}]`);
  animCtrl.load(res.steps, { autoPlay: true });
}

function handleOpButton(op) {
  if (animCtrl.isPlaying) return warnPlaying();
  if (!state.root && !['isBalanced', 'isFull', 'isComplete', 'isPerfect', 'isSymmetric', 'validateBST', 'height', 'countTotal', 'countLeaves', 'countInternal', 'countEdges', 'buildHeap'].includes(op)) {
    return setNarration('Tree is empty.', 'EMPTY', 'error');
  }
  const stats = computeAnalytics(state.root, state.treeType, state.runtimeStats);

  switch (op) {
    case 'findMin': {
      const nodes = getAllNodesBFS(state.root).filter((n) => typeof n.data === 'number');
      if (!nodes.length) return setNarration('No numeric values in tree.', 'N/A', 'error');
      const minNode = nodes.reduce((a, b) => (b.data < a.data ? b : a), nodes[0]);
      svgCanvas.render({ tree: state.root, treeType: state.treeType, highlights: { [minNode.id]: 'found' } });
      return setNarration(`Minimum value = ${minNode.data} (${minNode.addr}).`, 'MIN', 'success');
    }
    case 'findMax': {
      const nodes = getAllNodesBFS(state.root).filter((n) => typeof n.data === 'number');
      if (!nodes.length) return setNarration('No numeric values in tree.', 'N/A', 'error');
      const maxNode = nodes.reduce((a, b) => (b.data > a.data ? b : a), nodes[0]);
      svgCanvas.render({ tree: state.root, treeType: state.treeType, highlights: { [maxNode.id]: 'found' } });
      return setNarration(`Maximum value = ${maxNode.data} (${maxNode.addr}).`, 'MAX', 'success');
    }
    case 'successor':
    case 'predecessor': {
      const p = readIntInput($('input-value'));
      if (p.error) return setNarration(p.error, 'INPUT', 'error');
      const target = findNodeByValue(state.root, p.value);
      if (!target) return setNarration(`Node ${p.value} not found in tree.`, 'NOT FOUND', 'error');
      const resNode = op === 'successor' ? findInorderSuccessor(state.root, p.value) : findInorderPredecessor(state.root, p.value);
      if (!resNode) return setNarration(`Node ${p.value} has no Inorder ${op}.`, 'NULL', 'normal');
      svgCanvas.render({ tree: state.root, treeType: state.treeType, highlights: { [target.id]: 'active', [resNode.id]: 'found' } });
      return setNarration(`Inorder ${op} of ${p.value} is ${resNode.data}.`, op.toUpperCase(), 'success');
    }
    case 'height':
      return setNarration(`Tree Height = ${stats.height} (empty = -1, single node = 0; ${stats.levels} levels).`, 'HEIGHT', 'success');
    case 'countTotal':
      return setNarration(`Total Nodes = ${stats.totalNodes}.`, 'COUNT', 'success');
    case 'countLeaves':
      return setNarration(`Leaf Nodes (degree 0) = ${stats.leafNodes}.`, 'LEAVES', 'success');
    case 'countInternal':
      return setNarration(`Internal Nodes (degree >= 1) = ${stats.internalNodes}.`, 'INTERNAL', 'success');
    case 'countEdges':
      return setNarration(`Total Edges = ${stats.totalEdges} (always n - 1 for non-empty tree).`, 'EDGES', 'success');
    case 'diameter':
      return setNarration(`Tree Diameter = ${stats.diameter} edges (longest path between any two nodes).`, 'DIAMETER', 'success');
    case 'mirror': {
      pushUndoSnapshot('Mirror Tree');
      state.root = mirrorTree(state.root);
      renderCurrentTree({ fit: true });
      addHistory('Mirrored / inverted binary tree');
      return setNarration('Mirrored / inverted tree (swapped every node’s left & right pointers).', 'MIRRORED', 'success');
    }
    case 'isBalanced':
      return setNarration(`Height-Balanced (|BF| <= 1): ${isBalancedBinaryTree(state.root) ? 'YES ✓' : 'NO ✕'}`, 'CHECK', isBalancedBinaryTree(state.root) ? 'success' : 'error');
    case 'isSymmetric':
      return setNarration(`Symmetric (Mirror of itself): ${isSymmetricBinaryTree(state.root) ? 'YES ✓' : 'NO ✕'}`, 'CHECK', isSymmetricBinaryTree(state.root) ? 'success' : 'error');
    case 'isFull':
      return setNarration(`Full Binary Tree (0 or 2 children): ${isFullBinaryTree(state.root) ? 'YES ✓' : 'NO ✕'}`, 'CHECK', isFullBinaryTree(state.root) ? 'success' : 'error');
    case 'isComplete':
      return setNarration(`Complete Binary Tree (left-packed): ${isCompleteBinaryTree(state.root) ? 'YES ✓' : 'NO ✕'}`, 'CHECK', isCompleteBinaryTree(state.root) ? 'success' : 'error');
    case 'isPerfect':
      return setNarration(`Perfect Binary Tree (n = 2^(h+1)-1): ${isPerfectBinaryTree(state.root) ? 'YES ✓' : 'NO ✕'}`, 'CHECK', isPerfectBinaryTree(state.root) ? 'success' : 'error');
    case 'validateBST':
      return setNarration(`Valid BST (left < root < right): ${isValidBST(state.root) ? 'YES ✓' : 'NO ✕'}`, 'BST CHECK', isValidBST(state.root) ? 'success' : 'error');
    case 'peekRoot':
      return setNarration(state.heapArray.length ? `Root (${state.treeType === 'min-heap' ? 'Min' : 'Max'}) = ${state.heapArray[0]} at index 0 (O(1)).` : 'Heap is empty.', 'PEEK', 'success');
    case 'extractRoot': {
      pushUndoSnapshot('Extract Heap Root');
      const res = heapExtractRootSteps(state.heapArray, state.treeType, state.allocator);
      if (res.error) { state.undoStack.pop(); return setNarration(res.error, 'EMPTY', 'error'); }
      state.heapArray = res.array;
      state.root = res.root;
      state.activeSnippetKey = 'heap_extract';
      state.runtimeStats.comparisons += res.comparisons;
      addHistory(`Extracted root ${res.extracted}`);
      animCtrl.load(res.steps, { autoPlay: true });
      return;
    }
    case 'buildHeap': {
      const parsed = parseTokenList($('input-batch').value || '42, 18, 7, 29, 3, 55, 12, 24', false);
      if (parsed.error || !parsed.values.length) return setNarration('Enter comma-separated integers in Multiple Values field to Build Heap.', 'INPUT', 'error');
      pushUndoSnapshot('Bottom-Up Build Heap');
      const res = heapBuildSteps(parsed.values.slice(0, 31), state.treeType, state.allocator);
      state.heapArray = res.array;
      state.root = res.root;
      state.activeSnippetKey = 'heap_build';
      state.runtimeStats.comparisons += res.comparisons;
      addHistory(`Bottom-Up Build Heap (${res.array.length} items)`);
      animCtrl.load(res.steps, { autoPlay: true });
      return;
    }
    case 'heapSort': {
      if (!state.heapArray.length) return setNarration('Heap is empty.', 'EMPTY', 'error');
      const res = heapSortSteps(state.heapArray, state.treeType, state.allocator);
      state.activeSnippetKey = 'heap_sort';
      state.runtimeStats.comparisons += res.comparisons;
      addHistory(`Heap Sort -> [${res.sorted.join(', ')}]`);
      animCtrl.load(res.steps, { autoPlay: true });
      return;
    }
    default:
      break;
  }
}

function handleLCA() {
  if (animCtrl.isPlaying) return warnPlaying();
  if (!state.root) return setNarration('Tree is empty.', 'EMPTY', 'error');
  const pA = readIntInput($('input-value'));
  const pB = readIntInput($('input-value-b'));
  if (pA.error || pB.error) return setNarration('Enter valid integers in Node Value and 2nd Value fields for LCA.', 'INPUT', 'error');

  const nA = findNodeByValue(state.root, pA.value);
  const nB = findNodeByValue(state.root, pB.value);
  if (!nA || !nB) return setNarration(`Both ${pA.value} and ${pB.value} must exist in the tree to find LCA.`, 'NOT FOUND', 'error');

  const lca = findLCA(state.root, nA.id, nB.id);
  svgCanvas.render({
    tree: state.root,
    treeType: state.treeType,
    highlights: { [nA.id]: 'active', [nB.id]: 'active', [lca.id]: 'found' },
  });
  setNarration(`Lowest Common Ancestor of (${pA.value}, ${pB.value}) is ${lca.data} (${lca.addr}).`, 'LCA', 'success');
  addHistory(`LCA(${pA.value}, ${pB.value}) = ${lca.data}`);
}

/* ============================================================================
 * Selected Node Inspector & Value Editing (Invariant-Safe)
 * ========================================================================== */

function handleSelectNode(id) {
  state.selectedNodeId = state.selectedNodeId === id ? null : id;
  svgCanvas.setSelectedId(state.selectedNodeId);
  if (state.treeType === 'general') renderTypeSpecialCard();
  renderSelectedNodeUI();
}

function handleHoverNode(id, evt) {
  const tip = $('node-tooltip');
  if (!id || !evt) {
    tip.classList.add('hidden');
    return;
  }
  const n = findNodeById(state.root, id);
  if (!n) return;
  const depth = findNodeDepth(state.root, id);
  const parent = findParentNode(state.root, id);
  const stageRect = $('canvas-stage').getBoundingClientRect();
  tip.style.left = `${Math.min(stageRect.width - 235, evt.clientX - stageRect.left + 14)}px`;
  tip.style.top = `${Math.max(8, evt.clientY - stageRect.top - 10)}px`;
  tip.innerHTML = `
    <strong>Node: ${escapeHtml(n.data)}</strong> <span class="mono muted">(${n.addr})</span><br>
    Depth: ${depth} | Height: ${n.height ?? 0}${state.treeType === 'avl' ? ` | BF: ${getBalanceFactor(n)}` : ''}<br>
    Parent: ${parent ? escapeHtml(parent.data) : 'NULL (Root)'}<br>
    Left: ${realLeft(n) ? escapeHtml(realLeft(n).data) : n.lthread ? `Thread→${n.left?.data}` : 'NULL'} |
    Right: ${realRight(n) ? escapeHtml(realRight(n).data) : n.rthread ? `Thread→${n.right?.data}` : 'NULL'}
  `;
  tip.classList.remove('hidden');
}

function renderSelectedNodeUI() {
  const badge = $('selected-node-badge');
  const info = $('selected-node-info');
  const actions = $('selected-node-actions');
  const node = findNodeById(state.root, state.selectedNodeId);

  if (!node) {
    badge.textContent = 'None (Click Node)';
    info.textContent = 'Click any node in the canvas to inspect, edit its value, or query parent/sibling/ancestors.';
    actions.classList.add('hidden');
    return;
  }

  const depth = findNodeDepth(state.root, node.id);
  const parent = findParentNode(state.root, node.id);
  const sib = findSiblingNode(state.root, node.id);

  badge.textContent = `Node ${node.data}`;
  info.innerHTML = `Addr: <code>${node.addr}</code> | Depth: <strong>${depth}</strong> | Height: <strong>${node.height ?? 0}</strong><br>Parent: <strong>${parent ? parent.data : 'NULL'}</strong> | Sibling: <strong>${sib ? sib.data : 'NULL'}</strong>`;
  $('input-edit-node').value = node.data;
  actions.classList.remove('hidden');
}

function handleEditSelectedNode() {
  if (animCtrl.isPlaying) return warnPlaying();
  const node = findNodeById(state.root, state.selectedNodeId);
  if (!node) return;
  const raw = $('input-edit-node').value.trim();

  if (state.treeType === 'expression') {
    return setNarration('Edit Expression Trees via the Expression Builder so operator arity stays valid.', 'INFO', 'error');
  }

  const newVal = Number(raw);
  if (!raw || !Number.isSafeInteger(newVal) || Math.abs(newVal) > 9999) {
    return setNarration('Enter an integer between -9999 and 9999.', 'INVALID', 'error');
  }
  if (newVal === node.data) return;

  const oldVal = node.data;
  pushUndoSnapshot(`Edit ${oldVal} -> ${newVal}`);

  if (['bst', 'avl', 'rbt', 'threaded'].includes(state.treeType)) {
    if (findNodeByValue(state.root, newVal)) {
      state.undoStack.pop();
      return setNarration(`Duplicate key ${newVal} rejected: ordered trees require unique keys.`, 'DUPLICATE', 'error');
    }
    // Delete oldVal and insert newVal cleanly to preserve BST/AVL/RBT/Threaded invariants!
    const delFn = state.treeType === 'avl' ? avlDeleteSteps : state.treeType === 'rbt' ? rbtDeleteSteps : bstDeleteSteps;
    const insFn = state.treeType === 'avl' ? avlInsertSteps : state.treeType === 'rbt' ? rbtInsertSteps : bstInsertSteps;
    const dRes = delFn(state.root, oldVal, state.allocator);
    const iRes = insFn(dRes.root, newVal, state.allocator);
    state.root = iRes.root;
    if (state.treeType === 'threaded' && state.root) applyThreading(state.root, state.threadedMode);
    state.selectedNodeId = null;
    renderCurrentTree({ fit: true });
    setNarration(`Updated ${oldVal} -> ${newVal} and re-placed node to preserve ${TREE_TYPES[state.treeType].shortName} invariants.`, 'UPDATED', 'success');
    addHistory(`Edited ${oldVal} -> ${newVal}`);
    return;
  }

  if (state.treeType === 'min-heap' || state.treeType === 'max-heap') {
    const idx = state.heapArray.indexOf(oldVal);
    if (idx !== -1) {
      state.heapArray[idx] = newVal;
      const res = heapBuildSteps(state.heapArray, state.treeType, state.allocator);
      state.heapArray = res.array;
      state.root = res.root;
      state.selectedNodeId = null;
      animCtrl.load(res.steps, { autoPlay: true });
      addHistory(`Updated heap value ${oldVal} -> ${newVal} & re-heapified`);
      return;
    }
  }

  // Structural trees: safe in-place edit
  node.data = newVal;
  renderCurrentTree();
  renderSelectedNodeUI();
  setNarration(`Updated node value ${oldVal} -> ${newVal}.`, 'UPDATED', 'success');
  addHistory(`Updated node ${oldVal} -> ${newVal}`);
}

function handleSelectedNodeQuery(q) {
  const node = findNodeById(state.root, state.selectedNodeId);
  if (!node) return;

  if (q === 'deleteSelected') {
    if (state.treeType === 'min-heap' || state.treeType === 'max-heap' || state.treeType === 'expression' || state.treeType === 'perfect') {
      return setNarration(`Direct arbitrary deletion is disabled for ${TREE_TYPES[state.treeType].shortName}.`, 'INFO', 'error');
    }
    return handleDeleteOne(node.data);
  }
  if (q === 'nodeDepth') {
    return setNarration(`Depth of node ${node.data} = ${findNodeDepth(state.root, node.id)} (edges from root).`, 'DEPTH', 'success');
  }
  if (q === 'findParent') {
    const p = findParentNode(state.root, node.id);
    if (p) svgCanvas.render({ tree: state.root, treeType: state.treeType, highlights: { [node.id]: 'active', [p.id]: 'found' } });
    return setNarration(p ? `Parent of ${node.data} is ${p.data} (${p.addr}).` : `${node.data} is the ROOT (no parent).`, 'PARENT', 'success');
  }
  if (q === 'findSibling') {
    const s = findSiblingNode(state.root, node.id);
    if (s) svgCanvas.render({ tree: state.root, treeType: state.treeType, highlights: { [node.id]: 'active', [s.id]: 'found' } });
    return setNarration(s ? `Sibling of ${node.data} is ${s.data} (${s.addr}).` : `Node ${node.data} has no sibling.`, 'SIBLING', 'success');
  }
  if (q === 'findAncestors') {
    const anc = findAncestors(state.root, node.id);
    const hl = { [node.id]: 'active' };
    anc.forEach((a) => { hl[a.id] = 'visited'; });
    svgCanvas.render({ tree: state.root, treeType: state.treeType, highlights: hl });
    return setNarration(`Ancestors of ${node.data}: ${anc.length ? anc.map((a) => a.data).join(' → ') : 'None (Root)'}.`, 'ANCESTORS', 'success');
  }
  if (q === 'findDescendants') {
    const desc = findDescendants(state.root, node.id);
    const hl = { [node.id]: 'active' };
    desc.forEach((d) => { hl[d.id] = 'visited'; });
    svgCanvas.render({ tree: state.root, treeType: state.treeType, highlights: hl });
    return setNarration(`Descendants of ${node.data} (${desc.length}): ${desc.length ? desc.map((d) => d.data).join(', ') : 'None (Leaf)'}.`, 'DESCENDANTS', 'success');
  }
}

/* ============================================================================
 * Rendering Frame, Code, Memory, Analytics, Heap Array
 * ========================================================================== */

function renderCurrentTree({ fit = false } = {}) {
  const step = {
    tree: state.root,
    highlights: {},
    heapState: (state.treeType === 'min-heap' || state.treeType === 'max-heap')
      ? { array: state.heapArray, highlights: {} }
      : null,
    rbStatus: state.treeType === 'rbt' ? validateRedBlackTree(state.root) : null,
    freedBlocks: state.allocator.freed,
  };
  renderFrameVisuals(step, fit);
}

function applyStepFrame(step, idx, total) {
  setNarration(step.message || 'Step executed.', `STEP ${idx + 1}/${total}`, 'normal');
  renderFrameVisuals(step, false);
  renderCodePanel(state.activeSnippetKey, step.codeLine || '', step.variables || {});
}

function renderFrameVisuals(step, fit) {
  const tree = step.tree;
  svgCanvas.setSelectedId(state.selectedNodeId);
  svgCanvas.setShowStats(state.showStats);
  svgCanvas.setShowNil(state.showNil);

  if (state.viewMode === 'webgl') {
    webglCanvas.render({ tree, treeType: state.treeType, highlights: step.highlights || {} });
  } else {
    svgCanvas.render({
      tree,
      treeType: state.treeType,
      highlights: step.highlights || {},
      activeEdge: step.activeEdge || null,
      comparisonExpr: step.comparisonExpr || '',
      fit,
    });
  }

  // Invariant pill
  const inv = validateTreeInvariant(tree, state.treeType);
  const invEl = $('invariant-pill');
  invEl.textContent = inv.valid ? `✓ ${inv.message}` : `⚠ ${inv.message}`;
  invEl.classList.toggle('invalid', !inv.valid);

  // RBT live property checklist update
  if (state.treeType === 'rbt' && $('rb-checklist-host')) {
    const rbCheck = step.rbStatus || validateRedBlackTree(tree);
    $('rb-checklist-host').innerHTML = renderRBChecklistHTML(rbCheck);
  }

  // Heap synchronized 0-based array
  if (state.treeType === 'min-heap' || state.treeType === 'max-heap') {
    const hs = step.heapState || { array: state.heapArray, highlights: {} };
    $('heap-formula-badge').textContent = hs.activeFormula || 'Parent: (i-1)/2 | Left: 2i+1 | Right: 2i+2';
    const boundary = hs.sortedBoundary;
    $('heap-array-cells').innerHTML = hs.array.length
      ? hs.array
          .map((val, idx) => {
            const hl = hs.highlights?.[idx];
            const isSorted = boundary !== null && boundary !== undefined && idx >= boundary;
            const cls = hl ? `hc-${hl}` : isSorted ? 'hc-sorted' : '';
            return `<div class="heap-cell ${cls}" title="Index ${idx} | Parent: ${idx === 0 ? 'None' : Math.floor((idx - 1) / 2)} | Left: ${2 * idx + 1} | Right: ${2 * idx + 2}"><span class="hc-val">${val}</span><span class="hc-idx">[${idx}]</span></div>`;
          })
          .join('')
      : '<span class="muted">Empty heap array []</span>';
  }

  // Auxiliary Traversal Sequence + Stack/Queue strip
  const auxStrip = $('aux-strip');
  if (step.traversalOutput || step.auxStructure) {
    auxStrip.classList.remove('hidden');
    $('aux-dir-label').textContent = step.direction ? `Traversal (${step.direction})` : 'Traversal Output';
    $('traversal-sequence').innerHTML = (step.traversalOutput || [])
      .map((v) => `<span class="aux-chip">${escapeHtml(v)}</span>`)
      .join('') || '<span class="muted">—</span>';

    $('aux-struct-label').textContent = step.auxStructure?.label || 'Auxiliary Structure';
    $('aux-struct-items').innerHTML = (step.auxStructure?.items || [])
      .map((item) => `<span class="aux-chip">${escapeHtml(item)}</span>`)
      .join('') || '<span class="muted">Empty</span>';
  } else {
    auxStrip.classList.add('hidden');
  }

  // Analytics & Memory panels
  renderAnalyticsPanel(tree, step);
  renderMemoryPanel(tree, step);
}

function renderAnalyticsPanel(tree, step) {
  const a = computeAnalytics(tree, state.treeType, {
    comparisons: step.comparisons ?? state.runtimeStats.comparisons,
    rotations: step.rotations ?? state.runtimeStats.rotations,
    visitedCount: step.traversalOutput ? step.traversalOutput.length : state.runtimeStats.visitedCount,
  });

  const tiles = [
    ['Total Nodes', a.totalNodes],
    ['Total Edges', a.totalEdges],
    ['Tree Height', a.height],
    ['Max Depth', a.maxDepth],
    ['Leaf Nodes', a.leafNodes],
    ['Internal Nodes', a.internalNodes],
    ['Levels', a.levels],
    ['Root Value', a.rootValue],
    ['Minimum Value', a.minValue],
    ['Maximum Value', a.maxValue],
    ['Tree Diameter', `${a.diameter} edges`],
    ['Balance Status', a.balanceStatus],
    ['Comparisons', a.comparisons],
    ['Rotations', a.rotations],
    ['Visited Nodes', a.visitedCount],
    ['Est. Memory', `${a.estimatedBytes} B (${a.nodeBytes}B/node)`],
  ];

  $('analytics-grid').innerHTML = tiles
    .map(
      ([lbl, val]) => `
    <div class="stat-tile">
      <span class="stat-tile-label">${escapeHtml(lbl)}</span>
      <span class="stat-tile-val">${escapeHtml(String(val))}</span>
    </div>
  `
    )
    .join('');
}

function renderMemoryPanel(tree, step) {
  const nodes = getAllNodesBFS(tree);
  const events = new Map((step.memoryEvents || []).map((e) => [e.addr, e.type]));
  const freed = step.freedBlocks || state.allocator.freed || [];
  const rootAddr = tree ? tree.addr : 'NULL';

  const rows = nodes
    .map((n) => {
      const ev = events.get(n.addr);
      const badgeCls = ev === 'alloc' ? 'mem-alloc' : ev === 'write' ? 'mem-write' : 'mem-ok';
      const status = ev === 'alloc' ? 'malloc()' : ev === 'write' ? 'UPDATED' : 'ALLOCATED';
      const lAddr = n.left ? `${n.left.addr}${n.lthread ? ' (T)' : ''}` : 'NULL';
      const rAddr = n.right ? `${n.right.addr}${n.rthread ? ' (T)' : ''}` : 'NULL';
      return `
        <tr>
          <td class="mono">${escapeHtml(n.addr)}</td>
          <td><span class="mem-badge ${badgeCls}">${status}</span></td>
          <td class="mono"><strong>${escapeHtml(n.data)}</strong></td>
          <td class="mono">${escapeHtml(lAddr)}</td>
          <td class="mono">${escapeHtml(rAddr)}</td>
        </tr>
      `;
    })
    .join('');

  const freedHtml = freed.length
    ? freed
        .map(
          (f) =>
            `<span class="freed-chip mono">${escapeHtml(f.addr)} (data: ${escapeHtml(f.data)}) <strong>free()</strong></span>`
        )
        .join('')
    : '<span class="muted">No nodes freed yet.</span>';

  $('memory-panel-host').innerHTML = `
    <div style="margin-bottom:8px; display:flex; gap:8px; flex-wrap:wrap;">
      <span class="pill-tag mono">ROOT*: ${escapeHtml(rootAddr)}</span>
      <span class="pill-tag mono">Blocks: ${nodes.length}</span>
    </div>
    <div class="mem-table-wrap">
      <table class="mem-table">
        <thead>
          <tr><th>Addr (Sim)</th><th>Status</th><th>data</th><th>left*</th><th>right*</th></tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="5" class="muted">Heap empty (ROOT == NULL)</td></tr>'}</tbody>
      </table>
    </div>
    <div style="margin-top:10px;">
      <strong style="font-size:11.5px;">Recently Freed Blocks:</strong>
      <div class="freed-list">${freedHtml}</div>
    </div>
  `;
}

function renderCodePanel(snippetKey, activeTag, vars = {}) {
  const snip = C_SNIPPETS[snippetKey] || C_SNIPPETS.bst_insert;
  $('code-title').textContent = snip.title;
  $('code-time-badge').textContent = `Time: ${snip.time}`;
  $('code-space-badge').textContent = `Aux Space: ${snip.space}`;

  const varEntries = Object.entries(vars);
  $('live-vars-strip').innerHTML = varEntries.length
    ? varEntries.map(([k, v]) => `<span class="var-chip">${escapeHtml(k)} = ${escapeHtml(String(v))}</span>`).join('')
    : '<span class="muted" style="font-size:11px;">Run an operation to trace live variables.</span>';

  const prismAvailable = typeof window.Prism !== 'undefined' && window.Prism.languages.c;
  $('c-code-lines').innerHTML = snip.lines
    .map((ln, idx) => {
      const tags = ln.tag ? ln.tag.split(',') : [];
      const isAct = activeTag && tags.includes(activeTag);
      const highlighted = prismAvailable
        ? window.Prism.highlight(ln.text, window.Prism.languages.c, 'c')
        : escapeHtml(ln.text);
      return `<div class="c-line ${isAct ? 'active-line' : ''}"><span class="c-ln">${idx + 1}</span><span>${highlighted}</span></div>`;
    })
    .join('');

  const structText = C_STRUCTS[getStructKeyForTreeType(state.treeType)];
  const structEl = $('c-struct-code').querySelector('code');
  structEl.innerHTML = prismAvailable
    ? window.Prism.highlight(structText, window.Prism.languages.c, 'c')
    : escapeHtml(structText);

  $('pseudocode-list').innerHTML = snip.pseudocode.map((line) => `<li>${escapeHtml(line)}</li>`).join('');
}

function updatePlaybackUI(info) {
  $('btn-step-play').textContent = info.isPlaying ? '⏸ Pause' : '▶ Play';
  $('btn-step-prev').disabled = !info.hasSteps || info.index <= 0;
  $('btn-step-next').disabled = !info.hasSteps || info.index >= info.total - 1;
  $('btn-step-restart').disabled = !info.hasSteps;
  $('btn-step-end').disabled = !info.hasSteps;

  const slider = $('step-slider');
  slider.max = Math.max(0, info.total - 1);
  slider.value = info.index;
  $('step-counter').textContent = info.hasSteps ? `Step ${info.index + 1} / ${info.total}` : 'Step 0 / 0';
  updateUndoRedoButtons();
}

function setNarration(text, badge = 'INFO', tone = 'normal') {
  $('narration-text').textContent = text;
  setNarrationBadge(badge, tone);
}

function setNarrationBadge(badge, tone = 'normal') {
  const b = $('narration-badge');
  b.textContent = badge;
  b.classList.remove('is-error', 'is-success');
  if (tone === 'error') b.classList.add('is-error');
  if (tone === 'success') b.classList.add('is-success');
}

/* ============================================================================
 * Modals: Learn DSA, Comparison (BST vs AVL + 5 Structures), Reconstruction, Traversal Compare
 * ========================================================================== */

function openModal(title, html) {
  $('modal-title').textContent = title;
  $('modal-body').innerHTML = html;
  $('modal-backdrop').classList.remove('hidden');
}

function closeModal() {
  $('modal-backdrop').classList.add('hidden');
}

function openLearnModal() {
  openModal('Binary Tree Complete Study Guide (Learn DSA)', renderEducationHTML());
  document.querySelectorAll('.edu-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.edu-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.edu-pane').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      document.querySelector(`[data-edu-pane="${tab.dataset.edu}"]`).classList.add('active');
    });
  });
}

function openTraversalComparisonModal() {
  if (!state.root) return setNarration('Build a tree first to compare traversals.', 'EMPTY', 'error');
  const all = computeAllTraversals(state.root);
  const rows = [
    ['Inorder (L → Root → R)', all.inorder, 'Sorted order on BST; infix on Expression Tree'],
    ['Preorder (Root → L → R)', all.preorder, 'Tree cloning & prefix notation'],
    ['Postorder (L → R → Root)', all.postorder, 'Bottom-up evaluation & memory deallocation'],
    ['Level Order (BFS)', all.level, 'Breadth-first level-by-level scan'],
    ['Reverse Level Order', all.reverseLevel, 'Bottom-to-top, left-to-right per level'],
    ['Zigzag Level Order', all.zigzag, 'Alternating L→R and R→L levels'],
  ];
  openModal(
    'Traversal Order Comparison (Same Tree)',
    `
    <p>Comparing all 6 traversal algorithms executed on the exact current tree:</p>
    <div class="edu-table-wrap">
      <table class="edu-table">
        <thead><tr><th>Traversal</th><th>Output Sequence</th><th>Primary Use</th></tr></thead>
        <tbody>
          ${rows
            .map(
              ([name, seq, use]) =>
                `<tr><td><strong>${escapeHtml(name)}</strong></td><td class="mono">[${seq.map((x) => escapeHtml(x)).join(', ')}]</td><td>${escapeHtml(use)}</td></tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `
  );
}

function openComparisonModal() {
  openModal(
    'Algorithm Performance Comparison & Sorted BST vs AVL',
    `
    <div class="inline-go">
      <input id="cmp-seq-input" type="text" value="10, 20, 30, 40, 50, 60, 70" placeholder="Enter integer sequence..." />
      <button id="cmp-run-btn" type="button" class="btn-primary">Run Comparison</button>
      <button id="cmp-rand-btn" type="button">Random 12</button>
    </div>
    <p class="muted" style="margin:0;font-size:12px;">
      Measured counts below reflect actual operations executed on your input sequence, shown separately from theoretical asymptotic Big-O bounds.
    </p>
    <div class="cmp-dual-trees">
      <div class="cmp-tree-box">
        <strong id="cmp-bst-title">Ordinary BST (Skewed on sorted input)</strong>
        <div id="cmp-bst-host" style="flex:1;min-height:220px;"></div>
      </div>
      <div class="cmp-tree-box">
        <strong id="cmp-avl-title">AVL Tree (Self-Balanced O(log n))</strong>
        <div id="cmp-avl-host" style="flex:1;min-height:220px;"></div>
      </div>
    </div>
    <div id="cmp-charts-host" class="cmp-charts-grid"></div>
    <div id="cmp-table-host" class="edu-table-wrap"></div>
  `
  );

  const cmpBstCanvas = new TreeCanvasVisualizer($('cmp-bst-host'));
  const cmpAvlCanvas = new TreeCanvasVisualizer($('cmp-avl-host'));

  const executeCmp = () => {
    const parsed = parseTokenList($('cmp-seq-input').value, false);
    if (parsed.error || !parsed.values.length) return;
    const out = runSequenceComparison(parsed.values.slice(0, 31));
    const bstStats = out.results.find((r) => r.key === 'bst');
    const avlStats = out.results.find((r) => r.key === 'avl');

    $('cmp-bst-title').textContent = `Ordinary BST — Height: ${bstStats.height}, Comparisons: ${bstStats.comparisons}`;
    $('cmp-avl-title').textContent = `AVL Tree — Height: ${avlStats.height}, Comparisons: ${avlStats.comparisons}, Rotations: ${avlStats.rotations}`;

    cmpBstCanvas.render({ tree: out.trees.bst, treeType: 'bst', fit: true });
    cmpAvlCanvas.render({ tree: out.trees.avl, treeType: 'avl', fit: true });

    $('cmp-charts-host').innerHTML =
      renderComparisonBarChartSVG(out.results, 'height', 'Measured Resulting Tree Height', '#38bdf8') +
      renderComparisonBarChartSVG(out.results, 'comparisons', 'Measured Insertion Comparisons', '#a855f7') +
      renderComparisonBarChartSVG(out.results, 'rotations', 'Measured Rebalancing Rotations', '#f97316');

    $('cmp-table-host').innerHTML = `
      <table class="edu-table">
        <thead>
          <tr>
            <th>Structure</th>
            <th>Measured Height</th>
            <th>Measured Comp</th>
            <th>Measured Rot</th>
            <th>Search (Theo)</th>
            <th>Insert (Theo)</th>
            <th>Delete (Theo)</th>
            <th>Balance Rule</th>
            <th>Memory / Node</th>
          </tr>
        </thead>
        <tbody>
          ${out.results
            .map(
              (r) => `
            <tr>
              <td><strong>${escapeHtml(r.name)}</strong></td>
              <td class="mono"><strong>${r.height}</strong></td>
              <td class="mono">${r.comparisons}</td>
              <td class="mono">${r.rotations}</td>
              <td><code>${escapeHtml(r.searchTheo)}</code></td>
              <td><code>${escapeHtml(r.insertTheo)}</code></td>
              <td><code>${escapeHtml(r.deleteTheo)}</code></td>
              <td>${escapeHtml(r.balanceReq)}</td>
              <td>${escapeHtml(r.overhead)}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;
  };

  $('cmp-run-btn').addEventListener('click', executeCmp);
  $('cmp-rand-btn').addEventListener('click', () => {
    $('cmp-seq-input').value = generateRandomValuesForType('bst', 12).join(', ');
    executeCmp();
  });
  executeCmp();
}

function openReconstructionModal() {
  openModal(
    'Binary Tree Reconstruction Studio',
    `
    <div class="input-row">
      <label class="field">
        <span>Reconstruction Mode</span>
        <select id="rec-mode">
          <option value="in-pre">Inorder + Preorder</option>
          <option value="in-post">Inorder + Postorder</option>
          <option value="level">Level-Order (with null)</option>
        </select>
      </label>
      <label class="field">
        <span>Inorder Sequence (distinct integers)</span>
        <input id="rec-inorder" type="text" value="10, 20, 30, 40, 50, 60, 70" />
      </label>
    </div>
    <label class="field">
      <span id="rec-second-label">Preorder Sequence</span>
      <input id="rec-other" type="text" value="40, 20, 10, 30, 60, 50, 70" />
    </label>
    <div id="rec-error" class="muted" style="color:#f87171;"></div>
    <div class="btn-row-2">
      <button id="rec-run-btn" type="button" class="btn-primary">Animate Reconstruction in Studio</button>
      <button id="rec-ambiguity-btn" type="button">Why Preorder + Postorder Alone Fails?</button>
    </div>
    <div id="rec-ambiguity-box" class="analytics-note hidden">
      <strong>Why Preorder + Postorder Cannot Uniquely Reconstruct Every Binary Tree:</strong><br>
      When a node has only <strong>one child</strong>, Preorder (Root → Child) and Postorder (Child → Root) produce the exact same sequences whether that child is a <strong>LEFT</strong> child or a <strong>RIGHT</strong> child!<br>
      <em>Counterexample:</em> Preorder <code>[1, 2]</code> and Postorder <code>[2, 1]</code> match BOTH:<br>
      • Tree A: Root <code>1</code> with Left Child <code>2</code> (Right = NULL)<br>
      • Tree B: Root <code>1</code> with Right Child <code>2</code> (Left = NULL)<br>
      Only when the tree is guaranteed to be a <strong>Full Binary Tree</strong> (0 or 2 children) can Preorder + Postorder uniquely reconstruct it.
    </div>
  `
  );

  $('rec-mode').addEventListener('change', (e) => {
    const m = e.target.value;
    if (m === 'in-pre') {
      $('rec-second-label').textContent = 'Preorder Sequence';
      $('rec-inorder').disabled = false;
      $('rec-other').value = '40, 20, 10, 30, 60, 50, 70';
    } else if (m === 'in-post') {
      $('rec-second-label').textContent = 'Postorder Sequence';
      $('rec-inorder').disabled = false;
      $('rec-other').value = '10, 30, 20, 50, 70, 60, 40';
    } else {
      $('rec-second-label').textContent = 'Level-Order Sequence (use null for empty slots)';
      $('rec-inorder').disabled = true;
      $('rec-other').value = '40, 20, 60, 10, null, 50, 70';
    }
  });

  $('rec-ambiguity-btn').addEventListener('click', () => {
    $('rec-ambiguity-box').classList.toggle('hidden');
  });

  $('rec-run-btn').addEventListener('click', () => {
    const mode = $('rec-mode').value;
    const tmpAlloc = new SimulatedAllocator();
    let res;
    if (mode === 'level') {
      const p = parseTokenList($('rec-other').value, true);
      if (p.error) { $('rec-error').textContent = p.error; return; }
      res = reconstructFromLevelOrderSteps(p.values, tmpAlloc);
    } else {
      const pIn = parseTokenList($('rec-inorder').value, false);
      const pOt = parseTokenList($('rec-other').value, false);
      if (pIn.error || pOt.error) { $('rec-error').textContent = pIn.error || pOt.error; return; }
      res = mode === 'in-pre'
        ? reconstructFromInPreSteps(pIn.values, pOt.values, tmpAlloc)
        : reconstructFromInPostSteps(pIn.values, pOt.values, tmpAlloc);
    }

    if (res.error) {
      $('rec-error').textContent = res.error;
      return;
    }

    pushUndoSnapshot('Tree Reconstruction');
    state.treeType = 'general';
    state.allocator = tmpAlloc;
    state.root = res.root;
    state.activeSnippetKey = 'reconstruct';
    $('select-tree-type').value = 'general';
    syncUIForType();
    closeModal();
    addHistory(`Reconstructed tree (${mode})`);
    animCtrl.load(res.steps, { autoPlay: true });
  });
}

/* ============================================================================
 * Classroom Presentation Mode (12 Slides)
 * ========================================================================== */

function openPresentationMode() {
  $('presentation-overlay').classList.remove('hidden');
  loadPresentationSlide(0);
}

function closePresentationMode() {
  presAnimCtrl.clear();
  clearTimeout(state.presAutoTimer);
  $('presentation-overlay').classList.add('hidden');
}

function loadPresentationSlide(idx) {
  presAnimCtrl.clear();
  clearTimeout(state.presAutoTimer);
  state.presIndex = Math.max(0, Math.min(PRESENTATION_SLIDES.length - 1, idx));
  const slide = PRESENTATION_SLIDES[state.presIndex];

  $('pres-slide-title').textContent = slide.title;
  $('pres-slide-counter').textContent = `${state.presIndex + 1} / ${PRESENTATION_SLIDES.length}`;
  $('pres-notes').textContent = slide.speakerNotes;
  $('pres-prev-slide').disabled = state.presIndex === 0;
  $('pres-next-slide').disabled = state.presIndex === PRESENTATION_SLIDES.length - 1;

  const canvasHost = $('pres-canvas-host');
  const compareHost = $('pres-compare-host');

  if (slide.action === 'compareBSTvsAVL') {
    canvasHost.classList.add('hidden');
    compareHost.classList.remove('hidden');
    const cmp = runSequenceComparison(slide.values);
    compareHost.innerHTML = `
      <div class="cmp-tree-box"><strong>Ordinary BST (Height ${cmp.results[1].height})</strong><div id="pres-bst-box" style="flex:1;"></div></div>
      <div class="cmp-tree-box"><strong>AVL Tree (Height ${cmp.results[2].height})</strong><div id="pres-avl-box" style="flex:1;"></div></div>
    `;
    new TreeCanvasVisualizer($('pres-bst-box')).render({ tree: cmp.trees.bst, treeType: 'bst', fit: true });
    new TreeCanvasVisualizer($('pres-avl-box')).render({ tree: cmp.trees.avl, treeType: 'avl', fit: true });
    $('pres-step-status').textContent = 'Side-by-Side Comparison';
    return;
  }

  canvasHost.classList.remove('hidden');
  compareHost.classList.add('hidden');
  const tmpAlloc = new SimulatedAllocator();

  if (slide.action === 'loadValues') {
    let r = null;
    for (const v of slide.values) {
      if (slide.treeType === 'rbt') r = rbtInsertSteps(r, v, tmpAlloc).root;
      else if (slide.treeType === 'bst') r = bstInsertSteps(r, v, tmpAlloc).root;
      else r = structuralInsertSteps(r, v, slide.treeType, tmpAlloc).root;
    }
    presCanvas.render({ tree: r, treeType: slide.treeType, fit: true });
    $('pres-step-status').textContent = 'Static Showcase';
    if ($('pres-auto-advance').checked) {
      state.presAutoTimer = setTimeout(() => {
        if (state.presIndex < PRESENTATION_SLIDES.length - 1) loadPresentationSlide(state.presIndex + 1);
      }, 3200);
    }
    return;
  }

  let seedRoot = null;
  for (const v of slide.seedValues) {
    if (slide.treeType === 'avl') seedRoot = avlInsertSteps(seedRoot, v, tmpAlloc).root;
    else seedRoot = bstInsertSteps(seedRoot, v, tmpAlloc).root;
  }

  let res;
  if (slide.action === 'traversal') {
    res = generateTraversalSteps(seedRoot, slide.traversal, 'recursive');
  } else if (slide.op === 'insert' && slide.treeType === 'avl') {
    res = avlInsertSteps(seedRoot, slide.value, tmpAlloc);
  } else if (slide.op === 'insert') {
    res = bstInsertSteps(seedRoot, slide.value, tmpAlloc);
  } else if (slide.op === 'search') {
    res = bstSearchSteps(seedRoot, slide.value);
  } else if (slide.op === 'delete') {
    res = bstDeleteSteps(seedRoot, slide.value, tmpAlloc, 'successor');
  }

  if (res && res.steps.length) {
    presAnimCtrl.load(res.steps, { autoPlay: true });
  }
}

/* ============================================================================
 * Export / Import JSON & Compare Two Trees
 * ========================================================================== */

function exportJSON() {
  const payload = {
    module: 'DSA-Binary-Tree-Studio',
    treeType: state.treeType,
    levelOrder: serializeToLevelOrder(state.root),
    heapArray: state.heapArray,
    expression: state.treeType === 'expression' ? { text: state.exprText, notation: state.exprNotation } : null,
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `binary-tree-${state.treeType}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setNarration('Exported tree data as JSON.', 'EXPORTED', 'success');
}

function importJSONFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || !data.treeType || !TREE_TYPES[data.treeType]) {
        return setNarration('Invalid Binary Tree JSON file.', 'IMPORT ERROR', 'error');
      }
      pushUndoSnapshot('Import JSON');
      state.treeType = data.treeType;
      $('select-tree-type').value = data.treeType;
      syncUIForType();
      state.allocator.reset();
      if (data.treeType === 'expression' && data.expression) {
        buildExpressionInteractive(data.expression.text, data.expression.notation, false);
      } else {
        state.root = buildFromLevelOrder(data.levelOrder || [], state.allocator);
        state.heapArray = Array.isArray(data.heapArray) ? data.heapArray : extractHeapArrayFromTree(state.root);
        if (state.treeType === 'threaded' && state.root) applyThreading(state.root, state.threadedMode);
        renderCurrentTree({ fit: true });
      }
      setNarration(`Imported ${TREE_TYPES[data.treeType].shortName} from JSON.`, 'IMPORTED', 'success');
      addHistory('Imported tree from JSON');
    } catch {
      setNarration('Could not parse JSON file.', 'IMPORT ERROR', 'error');
    }
  };
  reader.readAsText(file);
}

function handleCompareTwoTrees() {
  if (!state.savedCompareTree) {
    state.savedCompareTree = cloneTree(state.root);
    return setNarration('Saved current tree as Tree A! Modify or switch trees, then click "Compare 2 Trees" again to compare against Tree B.', 'SAVED A', 'success');
  }
  const same = compareTrees(state.savedCompareTree, state.root);
  const aLevel = serializeToLevelOrder(state.savedCompareTree);
  const bLevel = serializeToLevelOrder(state.root);
  openModal(
    'Compare Two Binary Trees',
    `
    <div class="narration-bar" style="margin-bottom:10px;">
      <span class="narration-badge ${same ? 'is-success' : 'is-error'}">${same ? 'IDENTICAL' : 'DIFFERENT'}</span>
      <span>${same ? 'Tree A and Tree B have the exact same structure and node values!' : 'Tree A and Tree B differ in structure or node values.'}</span>
    </div>
    <div class="cmp-dual-trees">
      <div class="cmp-tree-box"><strong>Saved Tree A [${aLevel.join(', ')}]</strong><div id="cmp2-a" style="flex:1;min-height:240px;"></div></div>
      <div class="cmp-tree-box"><strong>Current Tree B [${bLevel.join(', ')}]</strong><div id="cmp2-b" style="flex:1;min-height:240px;"></div></div>
    </div>
    <button id="btn-clear-saved-tree" type="button">Clear Saved Tree A (Start New Comparison)</button>
  `
  );
  new TreeCanvasVisualizer($('cmp2-a')).render({ tree: state.savedCompareTree, treeType: 'general', fit: true });
  new TreeCanvasVisualizer($('cmp2-b')).render({ tree: state.root, treeType: state.treeType, fit: true });
  $('btn-clear-saved-tree').addEventListener('click', () => {
    state.savedCompareTree = null;
    closeModal();
    setNarration('Cleared saved Tree A snapshot.', 'CLEARED', 'normal');
  });
}

/* ============================================================================
 * Event Wiring & Keyboard Shortcuts
 * ========================================================================== */

function bindEvents() {
  $('select-tree-type').addEventListener('change', (e) => switchTreeType(e.target.value));
  document.querySelectorAll('.qtype-pill').forEach((btn) => {
    btn.addEventListener('click', () => switchTreeType(btn.dataset.type));
  });

  $('btn-toggle-left').addEventListener('click', () => $('workspace-grid').classList.toggle('hide-left'));
  $('btn-toggle-right').addEventListener('click', () => $('workspace-grid').classList.toggle('hide-right'));
  $('btn-theme').addEventListener('click', toggleTheme);
  $('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  $('btn-insert-one').addEventListener('click', handleInsertOne);
  $('btn-delete-one').addEventListener('click', () => handleDeleteOne(null));
  $('btn-search-one').addEventListener('click', handleSearchOne);
  $('btn-lca').addEventListener('click', handleLCA);
  $('btn-insert-batch').addEventListener('click', handleInsertBatch);
  $('btn-build-levelorder').addEventListener('click', handleBuildLevelOrder);
  $('btn-random').addEventListener('click', handleGenerateRandom);
  $('select-preset').addEventListener('change', (e) => {
    if (animCtrl.isPlaying) return warnPlaying();
    pushUndoSnapshot('Load Preset');
    loadPresetByIndex(Number(e.target.value));
  });
  $('btn-reset-sample').addEventListener('click', () => {
    if (animCtrl.isPlaying) return warnPlaying();
    pushUndoSnapshot('Reset Sample');
    loadPresetByIndex(0);
    setNarration('Reset to default sample tree.', 'RESET', 'normal');
  });
  $('btn-clear-tree').addEventListener('click', () => {
    if (animCtrl.isPlaying) return warnPlaying();
    pushUndoSnapshot('Clear Tree');
    state.root = null;
    state.heapArray = [];
    state.selectedNodeId = null;
    state.allocator.reset();
    animCtrl.clear();
    renderCurrentTree();
    renderSelectedNodeUI();
    setNarration('Cleared entire tree.', 'CLEARED', 'normal');
    addHistory('Cleared tree');
  });

  $('btn-undo').addEventListener('click', undo);
  $('btn-redo').addEventListener('click', redo);
  $('btn-compare-two').addEventListener('click', handleCompareTwoTrees);

  $('btn-edit-node').addEventListener('click', handleEditSelectedNode);
  document.querySelectorAll('.sel-query-btn').forEach((b) => {
    b.addEventListener('click', () => handleSelectedNodeQuery(b.dataset.q));
  });

  document.querySelectorAll('.trav-btn').forEach((b) => {
    b.addEventListener('click', () => handleTraversal(b.dataset.trav));
  });
  $('btn-compare-traversals').addEventListener('click', openTraversalComparisonModal);

  // View modes & camera controls
  $('btn-zoom-in').addEventListener('click', () => svgCanvas.zoomIn());
  $('btn-zoom-out').addEventListener('click', () => svgCanvas.zoomOut());
  $('btn-fit').addEventListener('click', () => (state.viewMode === 'webgl' ? webglCanvas.fitToScreen() : svgCanvas.fitToScreen()));
  $('btn-reset-cam').addEventListener('click', () => (state.viewMode === 'webgl' ? webglCanvas.fitToScreen() : svgCanvas.resetCamera()));
  $('chk-show-stats').addEventListener('change', (e) => {
    state.showStats = e.target.checked;
    svgCanvas.setShowStats(state.showStats);
  });

  document.querySelectorAll('.view-mode-btn').forEach((b) => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.view-mode-btn').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      state.viewMode = b.dataset.mode;
      if (state.viewMode === 'webgl') {
        $('tree-svg-host').classList.add('hidden');
        $('tree-webgl-host').classList.remove('hidden');
        webglCanvas.setActive(true);
      } else {
        webglCanvas.setActive(false);
        $('tree-webgl-host').classList.add('hidden');
        $('tree-svg-host').classList.remove('hidden');
        svgCanvas.setRenderMode(state.viewMode);
      }
      renderCurrentTree({ fit: true });
    });
  });

  // Playback controls
  $('btn-step-play').addEventListener('click', () => (animCtrl.isPlaying ? animCtrl.pause() : animCtrl.play()));
  $('btn-step-prev').addEventListener('click', () => animCtrl.prev());
  $('btn-step-next').addEventListener('click', () => animCtrl.next());
  $('btn-step-restart').addEventListener('click', () => animCtrl.restart());
  $('btn-step-end').addEventListener('click', () => animCtrl.skipToEnd());
  $('step-slider').addEventListener('input', (e) => animCtrl.seek(e.target.value));
  $('select-speed').addEventListener('change', (e) => animCtrl.setSpeed(e.target.value));

  // Right tabs
  document.querySelectorAll('.rtab').forEach((t) => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.rtab').forEach((x) => x.classList.remove('active'));
      document.querySelectorAll('.rtab-pane').forEach((p) => p.classList.remove('active'));
      t.classList.add('active');
      document.querySelector(`[data-rpane="${t.dataset.rtab}"]`).classList.add('active');
    });
  });

  $('btn-copy-code').addEventListener('click', () => {
    const snip = C_SNIPPETS[state.activeSnippetKey] || C_SNIPPETS.bst_insert;
    const text = snip.lines.map((l) => l.text).join('\n');
    navigator.clipboard?.writeText(text);
    $('btn-copy-code').textContent = 'Copied ✓';
    setTimeout(() => { $('btn-copy-code').textContent = 'Copy C'; }, 1400);
  });

  $('btn-clear-history').addEventListener('click', () => {
    state.history = [];
    renderHistory();
  });

  // Export & Import
  $('btn-export-json').addEventListener('click', exportJSON);
  $('btn-import-json-trigger').addEventListener('click', () => $('input-import-file').click());
  $('input-import-file').addEventListener('change', (e) => {
    importJSONFile(e.target.files[0]);
    e.target.value = '';
  });
  $('btn-export-png').addEventListener('click', () => svgCanvas.exportPNG(`binary-tree-${state.treeType}.png`));
  $('btn-export-svg').addEventListener('click', () => svgCanvas.exportSVG(`binary-tree-${state.treeType}.svg`));

  // Modals & Presentation Mode
  $('btn-learn-modal').addEventListener('click', openLearnModal);
  $('btn-compare-modal').addEventListener('click', openComparisonModal);
  $('btn-reconstruct-modal').addEventListener('click', openReconstructionModal);
  $('modal-close').addEventListener('click', closeModal);
  $('modal-backdrop').addEventListener('click', (e) => {
    if (e.target === $('modal-backdrop')) closeModal();
  });

  $('btn-present-mode').addEventListener('click', openPresentationMode);
  $('pres-exit').addEventListener('click', closePresentationMode);
  $('pres-prev-slide').addEventListener('click', () => loadPresentationSlide(state.presIndex - 1));
  $('pres-next-slide').addEventListener('click', () => loadPresentationSlide(state.presIndex + 1));
  $('pres-step-prev').addEventListener('click', () => presAnimCtrl.prev());
  $('pres-step-play').addEventListener('click', () => (presAnimCtrl.isPlaying ? presAnimCtrl.pause() : presAnimCtrl.play()));
  $('pres-step-next').addEventListener('click', () => presAnimCtrl.next());

  // Keyboard shortcuts (ignore while typing in inputs)
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (animCtrl.hasSteps) animCtrl.isPlaying ? animCtrl.pause() : animCtrl.play();
    } else if (e.key === 'ArrowRight') {
      animCtrl.next();
    } else if (e.key === 'ArrowLeft') {
      animCtrl.prev();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
    } else if (e.key === '+' || e.key === '=') {
      svgCanvas.zoomIn();
    } else if (e.key === '-') {
      svgCanvas.zoomOut();
    } else if (e.key.toLowerCase() === 't') {
      toggleTheme();
    } else if (e.key.toLowerCase() === 'p') {
      if ($('presentation-overlay').classList.contains('hidden')) openPresentationMode();
      else closePresentationMode();
    } else if (e.key.toLowerCase() === 'f') {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    } else if (e.key === '[') {
      $('workspace-grid').classList.toggle('hide-left');
    } else if (e.key === ']') {
      $('workspace-grid').classList.toggle('hide-right');
    } else if (e.key === 'Escape') {
      closeModal();
      closePresentationMode();
    }
  });
}

init();
