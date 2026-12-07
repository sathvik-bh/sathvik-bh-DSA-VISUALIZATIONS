/**
 * morris-studio.js
 * Dedicated Morris Traversal Studio (Morris Inorder & Morris Preorder).
 * Highlights temporary threaded links, O(1) auxiliary space, and verifies
 * full restoration of the original tree structure.
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  function MorrisStudio(container, getTreeFn, getMode3DFn) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    this.getTree = getTreeFn;
    this.getMode3D = getMode3DFn;
    this.mode = 'morris-inorder';
    this.ctrl = null;
    this.renderer = null;
    this._mount();
  }

  MorrisStudio.prototype._mount = function () {
    if (!this.container) return;
    var self = this;

    this.container.innerHTML = [
      '<div class="ttv-studio-bar">',
      '  <div class="ttv-btn-group">',
      '    <label>Variant:</label>',
      '    <select id="ttv-morris-variant" class="ttv-select">',
      '      <option value="morris-inorder">Morris Inorder Traversal (O(1) Space)</option>',
      '      <option value="morris-preorder">Morris Preorder Traversal (O(1) Space)</option>',
      '    </select>',
      '    <button class="ttv-btn ttv-btn-primary" id="ttv-morris-play">&#9654; Play</button>',
      '    <button class="ttv-btn" id="ttv-morris-prev">&#9664; Prev</button>',
      '    <button class="ttv-btn" id="ttv-morris-next">Next &#9654;</button>',
      '    <button class="ttv-btn" id="ttv-morris-restart">&#8634; Restart</button>',
      '    <button class="ttv-btn" id="ttv-morris-finish">&#9197; Finish</button>',
      '  </div>',
      '  <div class="ttv-speed-group">',
      '    <label>Speed:</label>',
      '    <select id="ttv-morris-speed" class="ttv-select">',
      '      <option value="0.5">0.5x</option><option value="1" selected>1x</option>',
      '      <option value="1.5">1.5x</option><option value="2">2x</option>',
      '    </select>',
      '  </div>',
      '</div>',
      '<div class="ttv-morris-grid">',
      '  <div class="ttv-morris-canvas-card">',
      '    <div class="ttv-morris-legend">',
      '      <span><i class="ttv-dot solid"></i> Solid Line = Real Tree Edge</span>',
      '      <span><i class="ttv-dot dashed-purple"></i> Dashed Purple Arrow = Temporary Morris Thread</span>',
      '    </div>',
      '    <div id="ttv-morris-canvas" class="ttv-morris-canvas"></div>',
      '    <div class="ttv-step-banner" id="ttv-morris-msg">Press Play or Next to trace Morris Traversal.</div>',
      '    <div class="ttv-morris-out" id="ttv-morris-out"></div>',
      '  </div>',
      '  <div class="ttv-morris-side">',
      '    <div class="ttv-card-box">',
      '      <h4>Thread &amp; Pointer Inspector</h4>',
      '      <div id="ttv-morris-ptr"></div>',
      '      <div id="ttv-morris-verify" class="ttv-verify-box"></div>',
      '    </div>',
      '    <div class="ttv-card-box">',
      '      <h4>Why O(1) Auxiliary Space?</h4>',
      '      <p class="ttv-small-text">Morris Traversal eliminates both recursion and explicit stacks by temporarily pointing each node\'s inorder predecessor\'s <code>right</code> pointer back to the node itself. Once revisited, the thread is removed (<code>pred-&gt;right = NULL</code>), restoring the exact tree.</p>',
      '      <p class="ttv-small-text"><strong>Space Convention:</strong> The underlying Morris algorithm uses <strong>O(1)</strong> auxiliary space. The step snapshots and output array stored by this UI visualizer are strictly for interactive playback and are excluded from algorithmic auxiliary space.</p>',
      '    </div>',
      '    <div class="ttv-card-box">',
      '      <h4>Synchronized C Code</h4>',
      '      <div id="ttv-morris-code" class="ttv-code-box"></div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    this.renderer = new TTV.TreeRenderer(this.container.querySelector('#ttv-morris-canvas'), {
      mode3D: this.getMode3D(), nodeRadius: 24, levelGap: 84, minXGap: 66
    });

    this.ctrl = new TTV.AnimationController({
      onStep: function (step, idx, total) { self._onStep(step, idx, total); },
      onStateChange: function (st) {
        var playBtn = self.container.querySelector('#ttv-morris-play');
        if (playBtn) playBtn.innerHTML = st.playing ? '&#10074;&#10074; Pause' : '&#9654; Play';
      }
    });

    this.container.querySelector('#ttv-morris-variant').addEventListener('change', function () {
      self.mode = this.value;
      self.refresh();
    });
    this.container.querySelector('#ttv-morris-play').addEventListener('click', function () { self.ctrl.togglePlay(); });
    this.container.querySelector('#ttv-morris-prev').addEventListener('click', function () { self.ctrl.prevStep(); });
    this.container.querySelector('#ttv-morris-next').addEventListener('click', function () { self.ctrl.nextStep(); });
    this.container.querySelector('#ttv-morris-restart').addEventListener('click', function () { self.ctrl.restart(); });
    this.container.querySelector('#ttv-morris-finish').addEventListener('click', function () { self.ctrl.finish(); });
    this.container.querySelector('#ttv-morris-speed').addEventListener('change', function () { self.ctrl.setSpeed(this.value); });

    this.refresh();
  };

  /**
   * Execute destructive-then-restoring Morris traversal on an isolated clone
   * to verify mathematically that the tree structure is 100% restored.
   */
  MorrisStudio.prototype._verifyRestoration = function (root, isPreorder) {
    var beforeJSON = TTV.TreeEngine.exportToJSON(root);
    var clone = TTV.TreeEngine.cloneTree(root);
    var curr = clone;
    var guard = 0;
    var maxSteps = 5000;
    while (curr !== null && guard++ < maxSteps) {
      if (curr.left === null) {
        curr = curr.right;
      } else {
        var pred = curr.left;
        while (pred.right !== null && pred.right !== curr && guard++ < maxSteps) {
          pred = pred.right;
        }
        if (pred.right === null) {
          pred.right = curr;
          curr = curr.left;
        } else {
          pred.right = null;
          curr = curr.right;
        }
      }
    }
    var afterJSON = TTV.TreeEngine.exportToJSON(clone);
    return { restored: beforeJSON === afterJSON, isPreorder: isPreorder };
  };

  MorrisStudio.prototype.refresh = function () {
    if (!this.ctrl) return;
    var root = this.getTree();
    this.renderer.setMode3D(this.getMode3D());
    var steps = TTV.TraversalEngine.generateSteps(root, this.mode);
    this.ctrl.loadSteps(steps, false);

    var check = this._verifyRestoration(root, this.mode === 'morris-preorder');
    var verEl = this.container.querySelector('#ttv-morris-verify');
    if (verEl) {
      verEl.innerHTML = check.restored
        ? '<span class="ttv-badge-ok">&#10004; Tree Restoration Verified</span> Original tree pointers match 100% after traversal.'
        : '<span class="ttv-badge-err">&#10008; Tree mismatch</span>';
    }
  };

  MorrisStudio.prototype._onStep = function (step, idx, total) {
    var root = this.getTree();
    this.renderer.render(root, step, { preserveView: idx >= 0 });

    var msgEl = this.container.querySelector('#ttv-morris-msg');
    var outEl = this.container.querySelector('#ttv-morris-out');
    var ptrEl = this.container.querySelector('#ttv-morris-ptr');
    var codeEl = this.container.querySelector('#ttv-morris-code');

    if (msgEl) {
      msgEl.textContent = step ? ('[Step ' + (idx + 1) + '/' + total + '] ' + step.message) : 'Ready. Press Play or Next Step to animate Morris threading.';
    }

    if (outEl) {
      var vals = step ? step.output.map(function (o) { return '<span class="ttv-chip">' + TTV.escapeHtml(o.value) + '</span>'; }).join('') : '<span class="ttv-muted">Empty</span>';
      outEl.innerHTML = '<strong>Output:</strong> ' + vals;
    }

    if (ptrEl) {
      if (!step) {
        ptrEl.innerHTML = '<div class="ttv-muted">No active threads.</div>';
      } else {
        var threads = step.morrisThreads || [];
        var tLines = threads.map(function (th) {
          var f = TTV.TreeEngine.findNodeById(root, th.fromId);
          var t = TTV.TreeEngine.findNodeById(root, th.toId);
          return '<li><code>' + (f ? f.value : '?') + '-&gt;right</code> &rarr; <code>' + (t ? t.value : '?') + '</code></li>';
        });
        ptrEl.innerHTML =
          '<div><strong>Active Threads:</strong> ' + threads.length + ' | <strong>Total Created:</strong> ' + step.metrics.morrisThreadsCreated + '</div>' +
          (step.pointerState ? '<div class="ttv-small-text"><strong>Action:</strong> ' + TTV.escapeHtml(step.pointerState.action) + '</div>' : '') +
          (tLines.length ? '<ul class="ttv-thread-list">' + tLines.join('') + '</ul>' : '<div class="ttv-small-text">Zero active threads right now.</div>');
      }
    }

    if (codeEl) {
      var cKey = this.mode === 'morris-preorder' ? 'morris_preorder' : 'morris_inorder';
      codeEl.innerHTML = TTV.CCode.renderCodeHTML(cKey, step ? step.cLine : null);
    }
  };

  TTV.MorrisStudio = MorrisStudio;

})(typeof window !== 'undefined' ? window : globalThis);
