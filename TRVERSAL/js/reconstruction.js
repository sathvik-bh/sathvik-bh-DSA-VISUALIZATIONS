/**
 * reconstruction.js
 * Binary Tree Reconstruction Laboratory:
 * - Supports (Inorder + Preorder) and (Inorder + Postorder)
 * - Validates input length, integer values, distinctness, and structural consistency
 * - Emits rich step snapshots showing array partitions, recursion stack frames, and incremental tree growth
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  function parseSequence(text) {
    var trimmed = String(text || '').trim();
    if (!trimmed) return { ok: true, values: [] };
    var parts = trimmed.split(/[\s,]+/);
    var values = [];
    var seen = {};
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      if (!p) continue;
      if (!/^-?\d+$/.test(p)) {
        return { ok: false, error: 'Invalid token "' + p + '". Enter comma-separated integers.' };
      }
      var num = parseInt(p, 10);
      if (seen[num]) {
        return { ok: false, error: 'Duplicate value "' + num + '" detected. Unique values are required for unambiguous reconstruction.' };
      }
      seen[num] = true;
      values.push(num);
    }
    return { ok: true, values: values };
  }

  function validateSequencePair(inorder, other, label) {
    if (inorder.length !== other.length) {
      return { ok: false, error: 'Inorder length (' + inorder.length + ') does not match ' + label + ' length (' + other.length + ').' };
    }
    if (inorder.length === 0) {
      return { ok: false, error: 'Sequences cannot be empty.' };
    }
    var setA = {};
    for (var i = 0; i < inorder.length; i++) setA[inorder[i]] = true;
    for (var j = 0; j < other.length; j++) {
      if (!setA[other[j]]) {
        return { ok: false, error: label + ' contains "' + other[j] + '" which is missing from Inorder.' };
      }
    }
    return { ok: true };
  }

  /**
   * Reconstruct tree and emit step-by-step snapshots.
   * mode: 'inorder-preorder' | 'inorder-postorder'
   */
  function reconstructWithSteps(inorder, secondSeq, mode) {
    var label = mode === 'inorder-postorder' ? 'Postorder' : 'Preorder';
    var vCheck = validateSequencePair(inorder, secondSeq, label);
    if (!vCheck.ok) return vCheck;

    var steps = [];
    var recFrames = [];
    var seqCounter = 1;
    var idxCursor = (mode === 'inorder-postorder') ? secondSeq.length - 1 : 0;

    function cloneSubtree(n) {
      return TTV.TreeEngine.cloneTree(n);
    }

    // Mutable skeleton built top-down; snapshots clone rootRef.root cleanly
    var rootHolder = { root: null };

    function pushSnap(opts) {
      opts = opts || {};
      steps.push({
        index: steps.length,
        treeSnapshot: cloneSubtree(rootHolder.root),
        currentNodeId: opts.currentNodeId || null,
        inRange: opts.inRange || [0, inorder.length - 1],
        inRootIdx: opts.inRootIdx !== undefined ? opts.inRootIdx : -1,
        otherIdx: opts.otherIdx !== undefined ? opts.otherIdx : -1,
        leftRange: opts.leftRange || null,
        rightRange: opts.rightRange || null,
        message: opts.message || '',
        frames: TTV.clone(recFrames)
      });
    }

    function build(inS, inE, depth, attachFn) {
      if (inS > inE) return null;

      var rootVal = (mode === 'inorder-postorder') ? secondSeq[idxCursor--] : secondSeq[idxCursor++];
      var usedOtherIdx = (mode === 'inorder-postorder') ? (idxCursor + 1) : (idxCursor - 1);

      var mid = -1;
      for (var k = inS; k <= inE; k++) {
        if (inorder[k] === rootVal) {
          mid = k;
          break;
        }
      }
      if (mid === -1) {
        throw new Error('Incompatible sequences: root value "' + rootVal + '" does not fall inside Inorder range [' + inorder.slice(inS, inE + 1).join(', ') + '].');
      }

      var node = {
        id: 'rc' + (seqCounter++),
        value: rootVal,
        addr: TTV.formatSimAddress(seqCounter),
        left: null,
        right: null
      };
      attachFn(node);

      var frame = {
        depth: depth,
        rootVal: rootVal,
        inRange: '[' + inS + '..' + inE + ']',
        stage: 'Split around root ' + rootVal + ' at Inorder[' + mid + ']'
      };
      recFrames.push(frame);

      var leftRange = (inS <= mid - 1) ? [inS, mid - 1] : null;
      var rightRange = (mid + 1 <= inE) ? [mid + 1, inE] : null;

      pushSnap({
        currentNodeId: node.id,
        inRange: [inS, inE],
        inRootIdx: mid,
        otherIdx: usedOtherIdx,
        leftRange: leftRange,
        rightRange: rightRange,
        message: 'Select root ' + rootVal + ' from ' + label + '[' + usedOtherIdx + '], locate at Inorder[' + mid + ']. Left = [' + (leftRange ? inorder.slice(leftRange[0], leftRange[1] + 1).join(',') : 'empty') + '], Right = [' + (rightRange ? inorder.slice(rightRange[0], rightRange[1] + 1).join(',') : 'empty') + '].'
      });

      if (mode === 'inorder-postorder') {
        // Postorder reversed consumes Right subtree before Left subtree!
        frame.stage = 'Building RIGHT subtree of ' + rootVal;
        node.right = build(mid + 1, inE, depth + 1, function (child) { node.right = child; });
        frame.stage = 'Building LEFT subtree of ' + rootVal;
        node.left = build(inS, mid - 1, depth + 1, function (child) { node.left = child; });
      } else {
        frame.stage = 'Building LEFT subtree of ' + rootVal;
        node.left = build(inS, mid - 1, depth + 1, function (child) { node.left = child; });
        frame.stage = 'Building RIGHT subtree of ' + rootVal;
        node.right = build(mid + 1, inE, depth + 1, function (child) { node.right = child; });
      }

      recFrames.pop();
      return node;
    }

    try {
      build(0, inorder.length - 1, 1, function (n) { rootHolder.root = n; });
      pushSnap({
        currentNodeId: rootHolder.root ? rootHolder.root.id : null,
        inRange: [0, inorder.length - 1],
        message: 'Tree Reconstruction complete! All ' + inorder.length + ' nodes placed.'
      });
      return { ok: true, root: rootHolder.root, steps: steps };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  /**
   * UI Studio Component
   */
  function ReconstructionStudio(container, getMode3DFn, onApplyTreeFn) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.getMode3D = getMode3DFn;
    this.onApplyTree = onApplyTreeFn || function () {};
    this.mode = 'inorder-preorder';
    this.inorderSeq = [4, 2, 5, 1, 6, 3, 7];
    this.otherSeq = [1, 2, 4, 5, 3, 6, 7];
    this.steps = [];
    this.idx = 0;
    this.reconstructedRoot = null;
    this.playing = false;
    this._timer = null;
    this._mount();
  }

  ReconstructionStudio.prototype._mount = function () {
    if (!this.container) return;
    var self = this;

    this.container.innerHTML = [
      '<div class="ttv-studio-bar">',
      '  <div class="ttv-recon-inputs">',
      '    <select id="ttv-recon-mode" class="ttv-select">',
      '      <option value="inorder-preorder">Inorder + Preorder</option>',
      '      <option value="inorder-postorder">Inorder + Postorder</option>',
      '    </select>',
      '    <label>Inorder: <input id="ttv-recon-in" class="ttv-input" value="4, 2, 5, 1, 6, 3, 7"></label>',
      '    <label><span id="ttv-recon-other-lbl">Preorder</span>: <input id="ttv-recon-other" class="ttv-input" value="1, 2, 4, 5, 3, 6, 7"></label>',
      '    <button class="ttv-btn ttv-btn-primary" id="ttv-recon-run">Reconstruct</button>',
      '    <button class="ttv-btn" id="ttv-recon-apply">Load into Main Visualizer</button>',
      '  </div>',
      '</div>',
      '<div id="ttv-recon-err" class="ttv-error-banner" style="display:none;"></div>',
      '<div class="ttv-recon-grid">',
      '  <div class="ttv-recon-main">',
      '    <div class="ttv-comp-toolbar">',
      '      <div class="ttv-btn-group">',
      '        <button class="ttv-btn ttv-btn-primary" id="ttv-recon-play">&#9654; Play</button>',
      '        <button class="ttv-btn" id="ttv-recon-prev">&#9664; Prev</button>',
      '        <button class="ttv-btn" id="ttv-recon-next">Next &#9654;</button>',
      '        <button class="ttv-btn" id="ttv-recon-finish">&#9197; Finish</button>',
      '      </div>',
      '      <span class="ttv-hint-pill">Distinct values required for unique reconstruction</span>',
      '    </div>',
      '    <div class="ttv-array-strip" id="ttv-recon-arrays"></div>',
      '    <div id="ttv-recon-canvas" class="ttv-recon-canvas"></div>',
      '    <div id="ttv-recon-msg" class="ttv-step-banner"></div>',
      '  </div>',
      '  <div class="ttv-recon-side">',
      '    <div class="ttv-card-box">',
      '      <h4>Reconstruction Call Stack</h4>',
      '      <div id="ttv-recon-stack"></div>',
      '    </div>',
      '    <div class="ttv-card-box">',
      '      <h4>Why Not Preorder + Postorder Alone?</h4>',
      '      <p class="ttv-small-text">Preorder + Postorder cannot uniquely reconstruct every general binary tree because when a node has only one child, both traversals cannot distinguish whether that child is a <strong>left child</strong> or a <strong>right child</strong> (e.g., <code>1->L:2</code> and <code>1->R:2</code> both yield Pre=[1,2] and Post=[2,1]). Only Full Binary Trees are unique with Pre+Post.</p>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    this.renderer = new TTV.TreeRenderer(this.container.querySelector('#ttv-recon-canvas'), {
      mode3D: this.getMode3D(), nodeRadius: 24, levelGap: 82, minXGap: 62
    });

    this.container.querySelector('#ttv-recon-mode').addEventListener('change', function () {
      self.mode = this.value;
      var lbl = self.container.querySelector('#ttv-recon-other-lbl');
      var otherIn = self.container.querySelector('#ttv-recon-other');
      if (self.mode === 'inorder-postorder') {
        lbl.textContent = 'Postorder';
        otherIn.value = '4, 5, 2, 6, 7, 3, 1';
      } else {
        lbl.textContent = 'Preorder';
        otherIn.value = '1, 2, 4, 5, 3, 6, 7';
      }
      self.runReconstruction();
    });

    this.container.querySelector('#ttv-recon-run').addEventListener('click', function () { self.runReconstruction(); });
    this.container.querySelector('#ttv-recon-apply').addEventListener('click', function () {
      if (self.reconstructedRoot) {
        self.onApplyTree(self.reconstructedRoot);
      }
    });
    this.container.querySelector('#ttv-recon-play').addEventListener('click', function () { self.togglePlay(); });
    this.container.querySelector('#ttv-recon-prev').addEventListener('click', function () {
      self.pause();
      if (self.idx > 0) { self.idx--; self._renderStep(); }
    });
    this.container.querySelector('#ttv-recon-next').addEventListener('click', function () {
      self.pause();
      if (self.idx < self.steps.length - 1) { self.idx++; self._renderStep(); }
    });
    this.container.querySelector('#ttv-recon-finish').addEventListener('click', function () {
      self.pause();
      self.idx = Math.max(0, self.steps.length - 1);
      self._renderStep();
    });

    this.runReconstruction();
  };

  ReconstructionStudio.prototype.pause = function () {
    this.playing = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    var btn = this.container.querySelector('#ttv-recon-play');
    if (btn) btn.innerHTML = '&#9654; Play';
  };

  ReconstructionStudio.prototype.togglePlay = function () {
    var self = this;
    if (this.playing) { this.pause(); return; }
    if (this.idx >= this.steps.length - 1) this.idx = 0;
    this.playing = true;
    this.container.querySelector('#ttv-recon-play').innerHTML = '&#10074;&#10074; Pause';
    this._timer = setInterval(function () {
      if (self.idx < self.steps.length - 1) {
        self.idx++;
        self._renderStep();
      } else {
        self.pause();
      }
    }, 950);
  };

  ReconstructionStudio.prototype.runReconstruction = function () {
    this.pause();
    var errEl = this.container.querySelector('#ttv-recon-err');
    var inParsed = parseSequence(this.container.querySelector('#ttv-recon-in').value);
    if (!inParsed.ok) { errEl.textContent = inParsed.error; errEl.style.display = 'block'; return; }

    var otherParsed = parseSequence(this.container.querySelector('#ttv-recon-other').value);
    if (!otherParsed.ok) { errEl.textContent = otherParsed.error; errEl.style.display = 'block'; return; }

    var res = reconstructWithSteps(inParsed.values, otherParsed.values, this.mode);
    if (!res.ok) { errEl.textContent = res.error; errEl.style.display = 'block'; return; }

    errEl.style.display = 'none';
    this.inorderSeq = inParsed.values;
    this.otherSeq = otherParsed.values;
    this.steps = res.steps;
    this.reconstructedRoot = res.root;
    this.idx = 0;
    this.renderer.setMode3D(this.getMode3D());
    this._renderStep();
  };

  ReconstructionStudio.prototype._renderStep = function () {
    if (!this.steps.length) return;
    var st = this.steps[this.idx];
    var synthStep = st.currentNodeId ? {
      currentNodeId: st.currentNodeId,
      visitedIds: [],
      visitedOrderMap: {},
      recStackIds: [],
      auxQueue: [],
      auxStack: []
    } : null;

    this.renderer.render(st.treeSnapshot, synthStep, { preserveView: false });

    // Array highlight boxes
    var inBoxes = this.inorderSeq.map(function (v, i) {
      var cls = 'ttv-arr-cell';
      if (i === st.inRootIdx) cls += ' is-root';
      else if (st.leftRange && i >= st.leftRange[0] && i <= st.leftRange[1]) cls += ' is-left';
      else if (st.rightRange && i >= st.rightRange[0] && i <= st.rightRange[1]) cls += ' is-right';
      else if (i < st.inRange[0] || i > st.inRange[1]) cls += ' is-dim';
      return '<span class="' + cls + '">' + v + '</span>';
    }).join('');

    var otherLabel = this.mode === 'inorder-postorder' ? 'Postorder' : 'Preorder';
    var otherBoxes = this.otherSeq.map(function (v, i) {
      var cls = 'ttv-arr-cell' + (i === st.otherIdx ? ' is-root' : '');
      return '<span class="' + cls + '">' + v + '</span>';
    }).join('');

    this.container.querySelector('#ttv-recon-arrays').innerHTML =
      '<div class="ttv-arr-row"><strong>Inorder:</strong> ' + inBoxes + '</div>' +
      '<div class="ttv-arr-row"><strong>' + otherLabel + ':</strong> ' + otherBoxes + '</div>' +
      '<div class="ttv-arr-legend">' +
      '<span><i class="ttv-swatch root"></i> Root</span>' +
      '<span><i class="ttv-swatch left"></i> Left Subtree</span>' +
      '<span><i class="ttv-swatch right"></i> Right Subtree</span>' +
      '</div>';

    this.container.querySelector('#ttv-recon-msg').textContent =
      '[Step ' + (this.idx + 1) + '/' + this.steps.length + '] ' + st.message;

    var stackEl = this.container.querySelector('#ttv-recon-stack');
    if (!st.frames.length) {
      stackEl.innerHTML = '<div class="ttv-small-text">All recursive construction calls completed.</div>';
    } else {
      stackEl.innerHTML = st.frames.slice().reverse().map(function (f, i) {
        return '<div class="ttv-rec-frame' + (i === 0 ? ' is-top' : '') + '">' +
          '<div class="ttv-rec-frame-top"><span>build(' + TTV.escapeHtml(f.inRange) + ')</span><span>Root ' + f.rootVal + '</span></div>' +
          '<div class="ttv-rec-meta">' + TTV.escapeHtml(f.stage) + '</div>' +
          '</div>';
      }).join('');
    }
  };

  ReconstructionStudio.prototype.refresh = function () {
    if (this.renderer) {
      this.renderer.setMode3D(this.getMode3D());
      this._renderStep();
    }
  };

  TTV.Reconstruction = {
    parseSequence: parseSequence,
    validateSequencePair: validateSequencePair,
    reconstructWithSteps: reconstructWithSteps,
    ReconstructionStudio: ReconstructionStudio
  };

})(typeof window !== 'undefined' ? window : globalThis);
