/**
 * recursion-stack.js
 * Renders the live Call Stack Panel showing active function frames,
 * node values, arguments, execution stage, return status, and depth.
 */
(function (global) {
    'use strict';

    var NS = global.BSTVisualizer = global.BSTVisualizer || {};

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function RecursionStackPanel(containerEl) {
        this.container = containerEl;
    }

    RecursionStackPanel.prototype.render = function (snapshot) {
        if (!this.container) return;
        if (!snapshot) {
            this.container.innerHTML = '<div class="bst-empty-panel">Run or step a recursive traversal to inspect live stack frames.</div>';
            return;
        }

        var frames = snapshot.recursionStack || [];
        var metrics = snapshot.metrics || {};

        if (snapshot.auxType && snapshot.auxType !== 'none') {
            this.container.innerHTML =
                '<div class="bst-empty-panel">' +
                '<strong>Iterative / Non-Recursive Mode</strong><br>' +
                'This algorithm uses zero OS call-stack recursion frames. Inspect the Stack / Queue Laboratory panel.' +
                '</div>';
            return;
        }

        if (frames.length === 0) {
            this.container.innerHTML =
                '<div class="bst-stack-summary">' +
                '<span>Call Depth: <strong>0</strong></span>' +
                '<span>Total Calls: <strong>' + (metrics.functionCalls || 0) + '</strong></span>' +
                '<span>NULL Base Calls: <strong>' + (metrics.nullCalls || 0) + '</strong></span>' +
                '</div>' +
                '<div class="bst-empty-panel">Call stack is empty (traversal idle or returned from root).</div>';
            return;
        }

        // Render top-of-stack at top visually
        var html = [
            '<div class="bst-stack-summary">',
            '<span>Depth: <strong>' + frames.length + '</strong></span>',
            '<span>Max Depth: <strong>' + (metrics.maxRecursionDepth || frames.length) + '</strong></span>',
            '<span>Calls: <strong>' + (metrics.functionCalls || 0) + '</strong> (NULL: ' + (metrics.nullCalls || 0) + ')</span>',
            '</div>',
            '<div class="bst-frames-list">'
        ];

        for (var i = frames.length - 1; i >= 0; i--) {
            var f = frames[i];
            var isTop = i === frames.length - 1;
            var isNull = f.nodeVal === 'NULL';
            var cls = 'bst-stack-frame' + (isTop ? ' is-top' : '') + (isNull ? ' is-null' : '');
            html.push(
                '<div class="' + cls + '">' +
                '<div class="bst-frame-head">' +
                '<span class="bst-frame-fn">' + escapeHtml(f.fnName) + '(' + escapeHtml(f.argsStr) + ')</span>' +
                '<span class="bst-frame-depth">D' + f.depth + (isTop ? ' · TOP' : '') + '</span>' +
                '</div>' +
                '<div class="bst-frame-meta">' +
                '<span class="bst-frame-stage">' + escapeHtml(f.stage) + '</span>' +
                '<span class="bst-frame-ptr">ptr: <code>' + escapeHtml(f.nodeAddr) + '</code></span>' +
                '<span class="bst-frame-status status-' + escapeHtml(f.returnStatus.toLowerCase()) + '">' + escapeHtml(f.returnStatus) + '</span>' +
                '</div>' +
                '</div>'
            );
        }

        html.push('</div>');
        this.container.innerHTML = html.join('');
    };

    NS.RecursionStackPanel = RecursionStackPanel;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = RecursionStackPanel;
    }
})(typeof window !== 'undefined' ? window : globalThis);
