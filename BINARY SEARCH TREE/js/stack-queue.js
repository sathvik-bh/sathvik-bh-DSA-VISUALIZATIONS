/**
 * stack-queue.js
 * Animated Stack and FIFO Queue Laboratory panels for iterative and BFS traversals.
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

    function StackQueuePanel(containerEl) {
        this.container = containerEl;
    }

    StackQueuePanel.prototype._renderStackBox = function (title, items, opTarget, stackOp) {
        var html = [
            '<div class="bst-ds-box">',
            '<div class="bst-ds-header">',
            '<span class="bst-ds-title">' + escapeHtml(title) + '</span>',
            '<span class="bst-ds-size">Size: <strong>' + items.length + '</strong></span>',
            '</div>'
        ];

        if (stackOp && stackOp.target === opTarget) {
            html.push(
                '<div class="bst-ds-op-badge op-' + escapeHtml(stackOp.type) + '">' +
                escapeHtml(stackOp.type.toUpperCase()) + ' (' + escapeHtml(stackOp.value) + ')' +
                '</div>'
            );
        }

        if (items.length === 0) {
            html.push('<div class="bst-ds-empty">[ Empty Stack ]</div>');
        } else {
            html.push('<div class="bst-stack-cells">');
            for (var i = items.length - 1; i >= 0; i--) {
                var isTop = i === items.length - 1;
                html.push(
                    '<div class="bst-ds-cell bst-stack-cell' + (isTop ? ' is-top' : '') + '">' +
                    '<span class="bst-cell-val">' + escapeHtml(items[i].value) + '</span>' +
                    (isTop ? '<span class="bst-ptr-tag">TOP</span>' : '<span class="bst-idx-tag">[' + i + ']</span>') +
                    '</div>'
                );
            }
            html.push('</div>');
        }
        html.push('</div>');
        return html.join('');
    };

    StackQueuePanel.prototype._renderQueueBox = function (title, items, stackOp, currentLevel) {
        var html = [
            '<div class="bst-ds-box">',
            '<div class="bst-ds-header">',
            '<span class="bst-ds-title">' + escapeHtml(title) + '</span>',
            '<span class="bst-ds-size">Size: <strong>' + items.length + '</strong>' +
                (currentLevel !== null && currentLevel !== undefined ? ' · Level <strong>' + currentLevel + '</strong>' : '') +
            '</span>',
            '</div>'
        ];

        if (stackOp && stackOp.target === 'queue') {
            html.push(
                '<div class="bst-ds-op-badge op-' + escapeHtml(stackOp.type) + '">' +
                escapeHtml(stackOp.type.toUpperCase()) + ' (' + escapeHtml(stackOp.value) + ')' +
                '</div>'
            );
        }

        if (items.length === 0) {
            html.push('<div class="bst-ds-empty">[ Empty Queue ]</div>');
        } else {
            html.push('<div class="bst-queue-cells">');
            for (var i = 0; i < items.length; i++) {
                var isFront = i === 0;
                var isRear = i === items.length - 1;
                var tag = isFront && isRear ? 'F/R' : (isFront ? 'FRONT' : (isRear ? 'REAR' : ''));
                html.push(
                    '<div class="bst-ds-cell bst-queue-cell' + (isFront ? ' is-front' : '') + (isRear ? ' is-rear' : '') + '">' +
                    (tag ? '<span class="bst-ptr-tag">' + tag + '</span>' : '') +
                    '<span class="bst-cell-val">' + escapeHtml(items[i].value) + '</span>' +
                    (items[i].level !== undefined ? '<span class="bst-lvl-tag">L' + items[i].level + '</span>' : '') +
                    '</div>'
                );
            }
            html.push('</div>');
        }
        html.push('</div>');
        return html.join('');
    };

    StackQueuePanel.prototype.render = function (snapshot) {
        if (!this.container) return;
        if (!snapshot) {
            this.container.innerHTML = '<div class="bst-empty-panel">Select an iterative, queue-based, or Morris traversal to inspect auxiliary data structures.</div>';
            return;
        }

        var aux = snapshot.auxType || 'none';
        var m = snapshot.metrics || {};

        if (aux === 'none') {
            this.container.innerHTML =
                '<div class="bst-empty-panel">' +
                '<strong>Recursive Traversal Active</strong><br>' +
                'Uses the implicit call stack (see Recursion Stack panel) rather than an explicit Stack/Queue.' +
                '</div>';
            return;
        }

        if (aux === 'morris') {
            var threads = snapshot.morrisThreads || [];
            this.container.innerHTML =
                '<div class="bst-ds-metrics">' +
                '<span>Aux Space: <strong>O(1)</strong></span>' +
                '<span>Active Threads: <strong>' + threads.length + '</strong></span>' +
                '<span>Created / Removed: <strong>' + (m.threadsCreated || 0) + ' / ' + (m.threadsRemoved || 0) + '</strong></span>' +
                '</div>' +
                '<div class="bst-empty-panel">' +
                'Morris Traversal uses <strong>zero Stack</strong> and <strong>zero Queue</strong> — temporary predecessor right pointers serve as return links.' +
                '</div>';
            return;
        }

        var parts = [];

        if (aux === 'stack') {
            parts.push(
                '<div class="bst-ds-metrics">' +
                '<span>Pushes: <strong>' + (m.stackPushes || 0) + '</strong></span>' +
                '<span>Pops: <strong>' + (m.stackPops || 0) + '</strong></span>' +
                '<span>Peak Size: <strong>' + (m.maxStackSize || 0) + '</strong></span>' +
                '</div>'
            );
            parts.push(this._renderStackBox('Explicit Stack', snapshot.stack || [], 'stack', snapshot.stackOp));
        } else if (aux === 'two-stack') {
            parts.push(
                '<div class="bst-ds-metrics">' +
                '<span>Total Pushes: <strong>' + (m.stackPushes || 0) + '</strong></span>' +
                '<span>Total Pops: <strong>' + (m.stackPops || 0) + '</strong></span>' +
                '<span>Peak Combined: <strong>' + (m.maxStackSize || 0) + '</strong></span>' +
                '</div>'
            );
            parts.push('<div class="bst-two-stack-grid">');
            parts.push(this._renderStackBox('Stack 1 (Work)', snapshot.stack || [], 'stack', snapshot.stackOp));
            parts.push(this._renderStackBox('Stack 2 (Output)', snapshot.stack2 || [], 'stack2', snapshot.stackOp));
            parts.push('</div>');
        } else if (aux === 'queue') {
            parts.push(
                '<div class="bst-ds-metrics">' +
                '<span>Enqueues: <strong>' + (m.queueEnqueues || 0) + '</strong></span>' +
                '<span>Dequeues: <strong>' + (m.queueDequeues || 0) + '</strong></span>' +
                '<span>Peak Size: <strong>' + (m.maxQueueSize || 0) + '</strong></span>' +
                '</div>'
            );
            parts.push(this._renderQueueBox('FIFO Queue', snapshot.queue || [], snapshot.stackOp, snapshot.currentLevel));
        } else if (aux === 'queue-stack') {
            parts.push(
                '<div class="bst-ds-metrics">' +
                '<span>Enq/Deq: <strong>' + (m.queueEnqueues || 0) + '/' + (m.queueDequeues || 0) + '</strong></span>' +
                '<span>Push/Pop: <strong>' + (m.stackPushes || 0) + '/' + (m.stackPops || 0) + '</strong></span>' +
                '<span>Max Q / S: <strong>' + (m.maxQueueSize || 0) + ' / ' + (m.maxStackSize || 0) + '</strong></span>' +
                '</div>'
            );
            parts.push('<div class="bst-two-stack-grid">');
            parts.push(this._renderQueueBox('BFS Queue', snapshot.queue || [], snapshot.stackOp, snapshot.currentLevel));
            parts.push(this._renderStackBox('Reversal Stack', snapshot.stack || [], 'stack', snapshot.stackOp));
            parts.push('</div>');
        }

        this.container.innerHTML = parts.join('');
    };

    NS.StackQueuePanel = StackQueuePanel;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = StackQueuePanel;
    }
})(typeof window !== 'undefined' ? window : globalThis);
