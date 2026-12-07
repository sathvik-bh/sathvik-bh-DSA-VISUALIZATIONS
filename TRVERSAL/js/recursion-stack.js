/**
 * recursion-stack.js
 * Live Recursive Call Stack Frame Visualizer synchronized with tree animation & C code.
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  function renderRecursionStack(container, step, algoMeta) {
    if (!container) return;

    if (!step) {
      container.innerHTML =
        '<div class="ttv-empty-panel">' +
        'Start playback to watch live recursive activation records (entering, visiting, NULL base cases, and returning).' +
        '</div>';
      return;
    }

    if (algoMeta && algoMeta.auxType !== 'recursion') {
      container.innerHTML =
        '<div class="ttv-info-note">' +
        '<strong>' + TTV.escapeHtml(algoMeta.name) + '</strong> does not use recursive call stack frames. ' +
        'Switch to a recursive DFS traversal or check the <strong>Stack / Queue</strong> tab.' +
        '</div>';
      return;
    }

    var frames = step.recursionFrames || [];
    var header =
      '<div class="ttv-ds-head">' +
      '<span>Call Stack Frames (Top = Active)</span>' +
      '<span>Depth: <strong>' + frames.length + '</strong> | Peak: <strong>' + step.metrics.maxRecDepth + '</strong></span>' +
      '</div>' +
      '<div class="ttv-ds-counters">' +
      'Calls: <strong>' + step.metrics.calls + '</strong> &bull; NULL Base Cases: <strong>' + step.metrics.nullCalls + '</strong>' +
      '</div>';

    if (frames.length === 0) {
      container.innerHTML = header + '<div class="ttv-ds-empty">Call stack is empty (traversal finished or idle).</div>';
      return;
    }

    var cards = [];
    for (var i = frames.length - 1; i >= 0; i--) {
      var f = frames[i];
      var isTop = (i === frames.length - 1);
      var isNull = f.nodeVal === 'NULL';
      cards.push(
        '<div class="ttv-rec-frame' + (isTop ? ' is-top' : '') + (isNull ? ' is-null' : '') + '">' +
        '<div class="ttv-rec-frame-top">' +
        '<span class="ttv-rec-fn">' + TTV.escapeHtml(f.fn) + '(' + TTV.escapeHtml(f.nodeVal) + ')</span>' +
        '<span class="ttv-rec-depth">Depth ' + f.depth + '</span>' +
        '</div>' +
        '<div class="ttv-rec-meta"><span><strong>Args:</strong> <code>' + TTV.escapeHtml(f.args) + '</code></span></div>' +
        '<div class="ttv-rec-meta"><span><strong>Stage:</strong> ' + TTV.escapeHtml(f.stage) + '</span></div>' +
        '<div class="ttv-rec-meta"><span><strong>Locals:</strong> <code>' + TTV.escapeHtml(f.localVars) + '</code></span> ' +
        '<span class="ttv-rec-ret">' + TTV.escapeHtml(f.returnStatus) + '</span></div>' +
        '</div>'
      );
    }

    container.innerHTML = header + '<div class="ttv-rec-list">' + cards.join('') + '</div>';
  }

  TTV.RecursionStackViz = {
    render: renderRecursionStack
  };

})(typeof window !== 'undefined' ? window : globalThis);
