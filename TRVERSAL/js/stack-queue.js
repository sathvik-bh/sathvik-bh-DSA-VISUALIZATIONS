/**
 * stack-queue.js
 * Explicit Stack, Two-Stack, Queue, and Simulated Memory & Pointer visualizers.
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  /**
   * Render explicit stack / queue visualization into a target container.
   */
  function renderAuxStructure(container, step, algoMeta) {
    if (!container) return;

    if (!step) {
      container.innerHTML =
        '<div class="ttv-empty-panel">' +
        'Press <strong>Play</strong> or <strong>Next Step</strong> to inspect live ' +
        (algoMeta && algoMeta.auxType === 'queue' ? 'Queue' : 'Stack / Auxiliary') + ' operations.' +
        '</div>';
      return;
    }

    var auxType = algoMeta ? algoMeta.auxType : 'none';
    var html = [];

    // Explicit Stack (or Stack 1 + Stack 2)
    if (auxType === 'stack' || auxType === 'two-stack' || auxType === 'queue-stack' || (step.auxStack && step.auxStack.length > 0)) {
      var s1 = step.auxStack || [];
      var s2 = step.auxStack2 || [];
      html.push('<div class="ttv-ds-block">');
      html.push(
        '<div class="ttv-ds-head">' +
        '<span>' + (auxType === 'two-stack' ? 'Stack 1 (Processing)' : 'Explicit Stack (LIFO)') + '</span>' +
        '<span class="ttv-ds-badges">' +
        'Size: <strong>' + s1.length + '</strong> | Peak: <strong>' + step.metrics.peakStack + '</strong>' +
        '</span></div>'
      );
      html.push('<div class="ttv-stack-tray">');
      if (s1.length === 0) {
        html.push('<div class="ttv-ds-empty">Stack is empty</div>');
      } else {
        for (var i = s1.length - 1; i >= 0; i--) {
          var isTop = (i === s1.length - 1);
          html.push(
            '<div class="ttv-ds-item is-stack' + (isTop ? ' is-top' : '') + '">' +
            (isTop ? '<span class="ttv-ptr-tag">TOP</span>' : '') +
            '<span class="ttv-ds-val">' + TTV.escapeHtml(s1[i].value) + '</span>' +
            (s1[i].note ? '<span class="ttv-ds-note">' + TTV.escapeHtml(s1[i].note) + '</span>' : '') +
            '</div>'
          );
        }
      }
      html.push('</div></div>');

      if (auxType === 'two-stack' || s2.length > 0) {
        html.push('<div class="ttv-ds-block">');
        html.push(
          '<div class="ttv-ds-head">' +
          '<span>Stack 2 (Output Reversal)</span>' +
          '<span class="ttv-ds-badges">Size: <strong>' + s2.length + '</strong></span></div>'
        );
        html.push('<div class="ttv-stack-tray">');
        if (s2.length === 0) {
          html.push('<div class="ttv-ds-empty">Stack 2 is empty</div>');
        } else {
          for (var j = s2.length - 1; j >= 0; j--) {
            var isTop2 = (j === s2.length - 1);
            html.push(
              '<div class="ttv-ds-item is-stack2' + (isTop2 ? ' is-top' : '') + '">' +
              (isTop2 ? '<span class="ttv-ptr-tag">TOP</span>' : '') +
              '<span class="ttv-ds-val">' + TTV.escapeHtml(s2[j].value) + '</span>' +
              '</div>'
            );
          }
        }
        html.push('</div></div>');
      }

      html.push(
        '<div class="ttv-ds-counters">Pushes: <strong>' + step.metrics.pushes +
        '</strong> &bull; Pops: <strong>' + step.metrics.pops + '</strong></div>'
      );
    }

    // Queue Visualization
    if (auxType === 'queue' || auxType === 'queue-stack' || (step.auxQueue && step.auxQueue.length > 0)) {
      var q = step.auxQueue || [];
      html.push('<div class="ttv-ds-block">');
      html.push(
        '<div class="ttv-ds-head">' +
        '<span>FIFO Queue</span>' +
        '<span class="ttv-ds-badges">' +
        'Size: <strong>' + q.length + '</strong> | Peak: <strong>' + step.metrics.peakQueue + '</strong>' +
        (step.metrics.currentLevel !== undefined ? ' | Level: <strong>' + step.metrics.currentLevel + '</strong>' : '') +
        '</span></div>'
      );
      html.push('<div class="ttv-queue-tray">');
      if (q.length === 0) {
        html.push('<div class="ttv-ds-empty">Queue is empty</div>');
      } else {
        for (var k = 0; k < q.length; k++) {
          var isFront = (k === 0);
          var isRear = (k === q.length - 1);
          html.push(
            '<div class="ttv-ds-item is-queue' + (isFront ? ' is-front' : '') + (isRear ? ' is-rear' : '') + '">' +
            (isFront ? '<span class="ttv-ptr-tag">FRONT</span>' : '') +
            '<span class="ttv-ds-val">' + TTV.escapeHtml(q[k].value) + '</span>' +
            (q[k].level !== undefined ? '<span class="ttv-ds-note">L' + q[k].level + '</span>' : '') +
            (isRear ? '<span class="ttv-ptr-tag rear">REAR</span>' : '') +
            '</div>'
          );
        }
      }
      html.push('</div></div>');
      html.push(
        '<div class="ttv-ds-counters">Enqueues: <strong>' + step.metrics.enqueues +
        '</strong> &bull; Dequeues: <strong>' + step.metrics.dequeues + '</strong></div>'
      );
    }

    if (auxType === 'recursion') {
      html.push(
        '<div class="ttv-info-note">This algorithm uses the <strong>Implicit Call Stack</strong>. Switch to the <em>Recursion Stack</em> tab to inspect live activation frames, or try the Iterative variant to inspect an explicit Stack.</div>'
      );
    } else if (auxType === 'morris') {
      var threads = step.morrisThreads || [];
      html.push(
        '<div class="ttv-ds-block">' +
        '<div class="ttv-ds-head"><span>Morris O(1) Threaded Pointers</span><span>Active Threads: <strong>' + threads.length + '</strong></span></div>' +
        '<div class="ttv-info-note">No stack or queue is used! Temporary right-child threads (dashed purple arrows) are created and removed so the tree is completely restored.</div>' +
        '</div>'
      );
    } else if (auxType === 'none' && html.length === 0) {
      html.push('<div class="ttv-info-note">Boundary traversal walks the left edge, leaves, and right edge directly.</div>');
    }

    container.innerHTML = html.join('');
  }

  /**
   * Render simulated memory & pointer table for all nodes in the tree.
   */
  function renderMemoryPanel(container, root, step) {
    if (!container) return;
    if (!root) {
      container.innerHTML = '<div class="ttv-empty-panel">Tree is empty (<code>root = NULL</code>).</div>';
      return;
    }

    var all = TTV.TreeEngine.collectNodes(root);
    var activeThreads = {};
    if (step && step.morrisThreads) {
      for (var t = 0; t < step.morrisThreads.length; t++) {
        activeThreads[step.morrisThreads[t].fromId] = step.morrisThreads[t].toId;
      }
    }

    var idToNode = {};
    for (var i = 0; i < all.length; i++) idToNode[all[i].node.id] = all[i].node;

    var ptrBanner = '';
    if (step && step.pointerState) {
      var ps = step.pointerState;
      var currNode = ps.currId ? idToNode[ps.currId] : null;
      var predNode = ps.predId ? idToNode[ps.predId] : null;
      ptrBanner =
        '<div class="ttv-ptr-banner">' +
        '<div><strong>Pointer Action:</strong> ' + TTV.escapeHtml(ps.action || '-') + '</div>' +
        '<div class="ttv-ptr-chips">' +
        '<span><code>curr</code> = ' + (currNode ? (currNode.value + ' (' + currNode.addr + ')') : 'NULL') + '</span>' +
        (ps.predId ? ' <span><code>pred</code> = ' + (predNode ? (predNode.value + ' (' + predNode.addr + ')') : 'NULL') + '</span>' : '') +
        '</div></div>';
    }

    var rows = [];
    for (var j = 0; j < all.length; j++) {
      var n = all[j].node;
      var isCurr = step && step.currentNodeId === n.id;
      var threadToId = activeThreads[n.id];
      var rightAddr = threadToId && idToNode[threadToId]
        ? ('<span class="ttv-mem-thread">' + idToNode[threadToId].addr + ' (Thread&rarr;' + idToNode[threadToId].value + ')</span>')
        : (n.right ? n.right.addr + ' (' + n.right.value + ')' : '<span class="ttv-mem-null">NULL</span>');

      rows.push(
        '<tr class="' + (isCurr ? 'is-active-row' : '') + '">' +
        '<td><code>' + n.addr + '</code></td>' +
        '<td><strong>' + TTV.escapeHtml(n.value) + '</strong></td>' +
        '<td>' + (n.left ? '<code>' + n.left.addr + '</code> (' + n.left.value + ')' : '<span class="ttv-mem-null">NULL</span>') + '</td>' +
        '<td>' + rightAddr + '</td>' +
        '</tr>'
      );
    }

    container.innerHTML =
      '<div class="ttv-mem-disclaimer">Simulated Heap Addresses (ordinary traversals never alter tree pointers; Morris threads are temporary and restored).</div>' +
      ptrBanner +
      '<div class="ttv-table-wrap"><table class="ttv-mem-table">' +
      '<thead><tr><th>Sim Address</th><th>Data</th><th>*left</th><th>*right</th></tr></thead>' +
      '<tbody>' + rows.join('') + '</tbody></table></div>';
  }

  TTV.StackQueueViz = {
    renderAuxStructure: renderAuxStructure,
    renderMemoryPanel: renderMemoryPanel
  };

})(typeof window !== 'undefined' ? window : globalThis);
