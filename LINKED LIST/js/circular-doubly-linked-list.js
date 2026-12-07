/**
 * Circular Doubly Linked List (CDLL) Engine
 * TAIL->next == HEAD and HEAD->prev == TAIL; single-node points to itself in both directions.
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || require('./linked-list-engine.js');
  const { BaseLinkedList, Utils, LIMITS } = LLV;

  class CircularDoublyLinkedList extends BaseLinkedList {
    constructor(initialValues = [10, 20, 30, 40]) {
      super('CDLL');
      if (Array.isArray(initialValues) && initialValues.length > 0) {
        this.buildFromArray(initialValues);
      }
    }

    insertAtBeginning(rawVal) {
      if (this.size() >= LIMITS.MAX_NODES) {
        return { ok: false, error: `Maximum node limit (${LIMITS.MAX_NODES}) reached.`, steps: [] };
      }
      const vRes = Utils.parseInteger(rawVal);
      if (!vRes.ok) return { ok: false, error: vRes.error, steps: [] };
      const val = vRes.value;

      this._beginTrace(`CDLL Insert at Beginning (${val})`);
      const newNode = this._allocNode(val);

      if (!this.headId) {
        newNode.nextId = newNode.id;
        newNode.prevId = newNode.id;
        this.headId = newNode.id;
        this.tailId = newNode.id;
        this.metrics.pointerUpdates += 4;
        this._recordStep({
          phase: 'complete',
          highlights: { [newNode.id]: 'inserted' },
          edgeHighlights: [{ fromId: newNode.id, toId: newNode.id, kind: 'circular', state: 'new' }],
          cCodeOp: 'insertBegin',
          cLine: 5,
          explanation: `Empty CDLL: ${newNode.address}->next and ->prev both point to itself. HEAD = TAIL = ${newNode.address}.`
        });
        return this._endTrace({ ok: true, value: val });
      }

      const oldHead = this.nodes.get(this.headId);
      const tail = this.nodes.get(this.tailId);

      newNode.nextId = oldHead.id;
      newNode.prevId = tail.id;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id, oldHead: oldHead.id, tail: tail.id },
        highlights: { [newNode.id]: 'temp', [oldHead.id]: 'compared', [tail.id]: 'compared' },
        extraNodes: [newNode],
        cCodeOp: 'insertBegin',
        cLine: 8,
        pseudocode: 'newNode->next = head; newNode->prev = tail;',
        explanation: `Allocated ${newNode.address} (${val}): set newNode->next = HEAD and newNode->prev = TAIL.`
      });

      oldHead.prevId = newNode.id;
      tail.nextId = newNode.id;
      this.headId = newNode.id;
      this.metrics.pointerUpdates += 3;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        edgeHighlights: [
          { fromId: tail.id, toId: newNode.id, kind: 'circular', state: 'new' },
          { fromId: newNode.id, toId: tail.id, kind: 'prev', state: 'new' }
        ],
        cCodeOp: 'insertBegin',
        cLine: 11,
        pseudocode: 'head->prev = newNode; tail->next = newNode; head = newNode;',
        explanation: `Updated old HEAD->prev, TAIL->next, and HEAD to ${newNode.address}. Circular symmetry verified.`
      });

      return this._endTrace({ ok: true, value: val });
    }

    insertAtEnd(rawVal) {
      if (this.size() >= LIMITS.MAX_NODES) {
        return { ok: false, error: `Maximum node limit (${LIMITS.MAX_NODES}) reached.`, steps: [] };
      }
      const vRes = Utils.parseInteger(rawVal);
      if (!vRes.ok) return { ok: false, error: vRes.error, steps: [] };
      const val = vRes.value;
      if (!this.headId) return this.insertAtBeginning(val);

      this._beginTrace(`CDLL Insert at End (${val})`);
      const newNode = this._allocNode(val);
      const head = this.nodes.get(this.headId);
      const oldTail = this.nodes.get(this.tailId);

      newNode.nextId = head.id;
      newNode.prevId = oldTail.id;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id, tail: oldTail.id },
        highlights: { [newNode.id]: 'temp', [oldTail.id]: 'compared' },
        extraNodes: [newNode],
        cCodeOp: 'insertEnd',
        cLine: 7,
        pseudocode: 'newNode->next = head; newNode->prev = tail;',
        explanation: `Allocated ${newNode.address} (${val}) with next -> HEAD and prev -> old TAIL (${oldTail.address}).`
      });

      oldTail.nextId = newNode.id;
      head.prevId = newNode.id;
      this.tailId = newNode.id;
      this.metrics.pointerUpdates += 3;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        edgeHighlights: [
          { fromId: newNode.id, toId: head.id, kind: 'circular', state: 'new' },
          { fromId: head.id, toId: newNode.id, kind: 'prev', state: 'new' }
        ],
        cCodeOp: 'insertEnd',
        cLine: 10,
        pseudocode: 'tail->next = newNode; head->prev = newNode; tail = newNode;',
        explanation: `Linked old TAIL->next and HEAD->prev to ${newNode.address}, then updated TAIL in O(1).`
      });

      return this._endTrace({ ok: true, value: val });
    }

    insertAtPosition(rawVal, rawPos) {
      const total = this.size();
      if (total >= LIMITS.MAX_NODES) {
        return { ok: false, error: `Maximum node limit (${LIMITS.MAX_NODES}) reached.`, steps: [] };
      }
      const vRes = Utils.parseInteger(rawVal);
      if (!vRes.ok) return { ok: false, error: vRes.error, steps: [] };
      const pRes = Utils.parsePosition(rawPos, total + 1, 1);
      if (!pRes.ok) return { ok: false, error: pRes.error, steps: [] };

      const val = vRes.value;
      const pos = pRes.value;
      if (pos === 1) return this.insertAtBeginning(val);
      if (pos === total + 1) return this.insertAtEnd(val);

      this._beginTrace(`CDLL Insert ${val} at Position ${pos}`);
      let currId = this.headId;
      for (let i = 1; i < pos - 1; i++) {
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'examined' },
          explanation: `Traversing to predecessor (pos ${pos - 1}): at pos ${i}.`
        });
        currId = this.nodes.get(currId).nextId;
      }

      const pred = this.nodes.get(currId);
      const succ = this.nodes.get(pred.nextId);
      const newNode = this._allocNode(val);

      newNode.nextId = succ.id;
      newNode.prevId = pred.id;
      succ.prevId = newNode.id;
      pred.nextId = newNode.id;
      this.metrics.pointerUpdates += 4;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        cCodeOp: 'insertPos',
        cLine: 10,
        explanation: `Inserted ${newNode.address} (${val}) between ${pred.address} and ${succ.address} at position ${pos}.`
      });

      return this._endTrace({ ok: true, value: val, positions: [pos] });
    }

    insertBeforeValue(rawVal, rawTarget) {
      if (this.isEmpty()) return { ok: false, error: 'Cannot insert before: list is empty.', steps: [] };
      const tRes = Utils.parseInteger(rawTarget);
      if (!tRes.ok) return { ok: false, error: tRes.error, steps: [] };
      const ids = this.getOrderedIds();
      const idx = ids.findIndex((id) => this.nodes.get(id).data === tRes.value);
      if (idx === -1) return { ok: false, error: `Target value ${tRes.value} not found.`, steps: [] };
      return this.insertAtPosition(rawVal, idx + 1);
    }

    insertAfterValue(rawVal, rawTarget) {
      if (this.isEmpty()) return { ok: false, error: 'Cannot insert after: list is empty.', steps: [] };
      const tRes = Utils.parseInteger(rawTarget);
      if (!tRes.ok) return { ok: false, error: tRes.error, steps: [] };
      const ids = this.getOrderedIds();
      const idx = ids.findIndex((id) => this.nodes.get(id).data === tRes.value);
      if (idx === -1) return { ok: false, error: `Target value ${tRes.value} not found.`, steps: [] };
      return this.insertAtPosition(rawVal, idx + 2);
    }

    deleteFromBeginning() {
      if (this.isEmpty()) return { ok: false, error: 'Cannot delete: list is empty.', steps: [] };
      this._beginTrace('CDLL Delete from Beginning');
      const target = this.nodes.get(this.headId);

      this._recordStep({
        phase: 'in_progress',
        pointers: { temp: target.id },
        highlights: { [target.id]: 'deleted' },
        cCodeOp: 'deleteBegin',
        cLine: 4,
        explanation: `Marked HEAD (${target.address}, data=${target.data}) for deletion.`
      });

      if (this.headId === this.tailId) {
        this.headId = null;
        this.tailId = null;
        this.metrics.pointerUpdates += 2;
        const val = target.data;
        this._freeNode(target.id);
        this._recordStep({
          phase: 'complete',
          cCodeOp: 'deleteBegin',
          cLine: 7,
          explanation: `Freed sole node ${target.address} (${val}). CDLL is now empty.`
        });
        return this._endTrace({ ok: true, value: val });
      }

      const newHead = this.nodes.get(target.nextId);
      const tail = this.nodes.get(this.tailId);
      newHead.prevId = tail.id;
      tail.nextId = newHead.id;
      this.headId = newHead.id;
      this.metrics.pointerUpdates += 3;
      const val = target.data;
      this._freeNode(target.id);

      this._recordStep({
        phase: 'complete',
        highlights: { [newHead.id]: 'found' },
        cCodeOp: 'deleteBegin',
        cLine: 11,
        pseudocode: 'head = head->next; head->prev = tail; tail->next = head; free(temp);',
        explanation: `Linked new HEAD (${newHead.address}) <-> TAIL (${tail.address}) and freed ${target.address} (${val}).`
      });

      return this._endTrace({ ok: true, value: val });
    }

    deleteFromEnd() {
      if (this.isEmpty()) return { ok: false, error: 'Cannot delete: list is empty.', steps: [] };
      if (this.headId === this.tailId) return this.deleteFromBeginning();

      this._beginTrace('CDLL Delete from End (O(1))');
      const target = this.nodes.get(this.tailId);
      const newTail = this.nodes.get(target.prevId);
      const head = this.nodes.get(this.headId);

      this._recordStep({
        phase: 'in_progress',
        pointers: { temp: target.id, prev: newTail.id },
        highlights: { [target.id]: 'deleted', [newTail.id]: 'compared' },
        cCodeOp: 'deleteEnd',
        cLine: 5,
        explanation: `Using TAIL->prev (${newTail.address}) in O(1). Preparing to unlink ${target.address} (${target.data}).`
      });

      newTail.nextId = head.id;
      head.prevId = newTail.id;
      this.tailId = newTail.id;
      this.metrics.pointerUpdates += 3;
      const val = target.data;
      this._freeNode(target.id);

      this._recordStep({
        phase: 'complete',
        highlights: { [newTail.id]: 'found' },
        cCodeOp: 'deleteEnd',
        cLine: 9,
        pseudocode: 'tail = tail->prev; tail->next = head; head->prev = tail; free(temp);',
        explanation: `Updated TAIL to ${newTail.address}, reconnected circular links, and freed ${target.address} (${val}).`
      });

      return this._endTrace({ ok: true, value: val });
    }

    deleteAtPosition(rawPos) {
      const total = this.size();
      if (total === 0) return { ok: false, error: 'Cannot delete: list is empty.', steps: [] };
      const pRes = Utils.parsePosition(rawPos, total, 1);
      if (!pRes.ok) return { ok: false, error: pRes.error, steps: [] };
      const pos = pRes.value;
      if (pos === 1) return this.deleteFromBeginning();
      if (pos === total) return this.deleteFromEnd();

      this._beginTrace(`CDLL Delete at Position ${pos}`);
      let currId = this.headId;
      for (let i = 1; i < pos; i++) {
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'examined' },
          explanation: `Traversing to position ${pos}: at pos ${i}.`
        });
        currId = this.nodes.get(currId).nextId;
      }

      const target = this.nodes.get(currId);
      const prev = this.nodes.get(target.prevId);
      const next = this.nodes.get(target.nextId);
      prev.nextId = next.id;
      next.prevId = prev.id;
      this.metrics.pointerUpdates += 2;
      const val = target.data;
      this._freeNode(target.id);

      this._recordStep({
        phase: 'complete',
        cCodeOp: 'deletePos',
        cLine: 9,
        explanation: `Relinked ${prev.address} <-> ${next.address} and freed ${target.address} (${val}).`
      });

      return this._endTrace({ ok: true, value: val });
    }

    deleteByValue(rawVal, deleteAll = false) {
      const vRes = Utils.parseInteger(rawVal);
      if (!vRes.ok) return { ok: false, error: vRes.error, steps: [] };
      const val = vRes.value;
      if (this.isEmpty()) return { ok: false, error: 'Cannot delete: list is empty.', steps: [] };

      this._beginTrace(`CDLL Delete by Value (${val}${deleteAll ? ', all' : ''})`);
      let deletedCount = 0;
      const initialIds = this.getOrderedIds();

      for (const id of initialIds) {
        if (!this.nodes.has(id)) continue;
        const node = this.nodes.get(id);
        this.metrics.visited += 1;
        this.metrics.comparisons += 1;

        if (node.data === val) {
          this._recordStep({
            phase: 'in_progress',
            pointers: { curr: id },
            highlights: { [id]: 'deleted' },
            expression: `curr->data (${node.data}) == ${val}`,
            explanation: `Found ${val} at ${node.address}. Updating circular prev/next pointers.`
          });

          if (this.headId === this.tailId) {
            this.headId = null;
            this.tailId = null;
          } else {
            const prev = this.nodes.get(node.prevId);
            const next = this.nodes.get(node.nextId);
            prev.nextId = next.id;
            next.prevId = prev.id;
            if (id === this.headId) this.headId = next.id;
            if (id === this.tailId) this.tailId = prev.id;
          }

          this.metrics.pointerUpdates += 2;
          this._freeNode(id);
          deletedCount += 1;

          this._recordStep({
            phase: deleteAll ? 'in_progress' : 'complete',
            explanation: `Freed ${node.address} (${val}).`
          });

          if (!deleteAll) break;
        } else {
          this._recordStep({
            phase: 'in_progress',
            pointers: { curr: id },
            highlights: { [id]: 'examined' },
            expression: `curr->data (${node.data}) != ${val}`,
            explanation: `${node.data} != ${val}; continuing around CDLL.`
          });
        }
      }

      if (deletedCount === 0) {
        this._recordStep({ phase: 'complete', explanation: `Value ${val} not found.` });
        return this._endTrace({ ok: false, error: `Value ${val} not found.`, found: false });
      }
      if (deleteAll) {
        this._recordStep({ phase: 'complete', explanation: `Deleted all ${deletedCount} occurrence(s) of ${val}.` });
      }
      return this._endTrace({ ok: true, found: true, value: deletedCount });
    }

    traverseBackward() {
      this._beginTrace('CDLL Backward Circular Traversal');
      const output = [];
      if (this.isEmpty()) {
        this._recordStep({ phase: 'complete', explanation: 'CDLL is empty.' });
        return this._endTrace({ ok: true, output: [] });
      }

      let currId = this.tailId;
      let pos = this.size();
      while (true) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        output.push(curr.data);
        const isLast = curr.prevId === this.tailId;

        this._recordStep({
          phase: isLast ? 'complete' : 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'slow' },
          cCodeOp: 'displayBack',
          cLine: isLast ? 7 : 5,
          pseudocode: 'curr = tail; do { print(curr->data); curr = curr->prev; } while (curr != tail);',
          explanation: isLast
            ? `Visited pos ${pos} (${curr.data}). curr->prev equals TAIL — one full backward ring pass completed.`
            : `Visited pos ${pos} (${curr.address}, data=${curr.data}). Stepping backward via prev.`,
          output
        });

        if (isLast) break;
        currId = curr.prevId;
        pos -= 1;
      }
      return this._endTrace({ ok: true, output });
    }

    searchBackward(rawTarget) {
      const vRes = Utils.parseInteger(rawTarget);
      if (!vRes.ok) return { ok: false, error: vRes.error, steps: [] };
      const val = vRes.value;
      this._beginTrace(`CDLL Backward Search (${val})`);
      if (this.isEmpty()) {
        this._recordStep({ phase: 'complete', explanation: 'CDLL is empty.' });
        return this._endTrace({ ok: true, found: false, positions: [] });
      }

      const matches = [];
      let currId = this.tailId;
      let pos = this.size();
      while (true) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        this.metrics.comparisons += 1;
        const hit = curr.data === val;
        if (hit) matches.push(pos);
        const isLast = curr.prevId === this.tailId;

        this._recordStep({
          phase: isLast ? 'complete' : 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: hit ? 'found' : 'examined' },
          expression: `curr->data (${curr.data}) ${hit ? '==' : '!='} ${val}`,
          explanation: hit
            ? `Matched ${val} at position ${pos} (${curr.address}).`
            : `${curr.data} != ${val}; stepping backward via prev.`,
          output: [...matches]
        });

        if (isLast) break;
        currId = curr.prevId;
        pos -= 1;
      }
      return this._endTrace({ ok: true, found: matches.length > 0, positions: matches });
    }

    reverseIterative() {
      this._beginTrace('Reverse CDLL (Swap prev & next around ring)');
      if (this.isEmpty() || this.headId === this.tailId) {
        this._recordStep({ phase: 'complete', explanation: 'Empty or single-node CDLL is unchanged.' });
        return this._endTrace({ ok: true });
      }

      const oldHead = this.headId;
      const oldTail = this.tailId;
      let currId = this.headId;

      do {
        const curr = this.nodes.get(currId);
        const origNext = curr.nextId;
        this.metrics.visited += 1;

        const tmp = curr.prevId;
        curr.prevId = curr.nextId;
        curr.nextId = tmp;
        this.metrics.pointerUpdates += 2;

        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'inserted' },
          cCodeOp: 'reverseIter',
          cLine: 6,
          explanation: `Swapped prev & next on ${curr.address} (${curr.data}).`
        });

        currId = origNext;
      } while (currId !== oldHead);

      this.headId = oldTail;
      this.tailId = oldHead;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'complete',
        highlights: { [this.headId]: 'found' },
        cCodeOp: 'reverseIter',
        cLine: 10,
        explanation: `Swapped HEAD and TAIL. CDLL reversed with TAIL->next == HEAD and HEAD->prev == TAIL.`
      });

      return this._endTrace({ ok: true });
    }

    rotate(steps = 1) {
      const n = this.size();
      if (n <= 1) {
        this._beginTrace(`Rotate CDLL (${steps})`);
        this._recordStep({ phase: 'complete', explanation: 'Empty or single-node CDLL unchanged.' });
        return this._endTrace({ ok: true });
      }

      const forward = steps >= 0;
      const count = Math.abs(steps) % n;
      this._beginTrace(`Rotate CDLL ${forward ? 'Forward' : 'Backward'} (${Math.abs(steps)})`);
      if (count === 0) {
        this._recordStep({ phase: 'complete', explanation: 'Rotation is a full cycle; order unchanged.' });
        return this._endTrace({ ok: true });
      }

      for (let i = 0; i < count; i++) {
        if (forward) {
          this.tailId = this.headId;
          this.headId = this.nodes.get(this.headId).nextId;
        } else {
          this.headId = this.tailId;
          this.tailId = this.nodes.get(this.tailId).prevId;
        }
        this.metrics.visited += 1;
        this.metrics.pointerUpdates += 2;
        this._recordStep({
          phase: i === count - 1 ? 'complete' : 'in_progress',
          highlights: { [this.headId]: 'found' },
          cCodeOp: 'rotate',
          cLine: 5,
          explanation: `Step ${i + 1}/${count}: O(1) pointer rotation via ${forward ? 'HEAD->next' : 'TAIL->prev'}. New HEAD=${this.memory.getAddress(this.headId)}.`
        });
      }

      return this._endTrace({ ok: true });
    }
  }

  LLV.CircularDoublyLinkedList = CircularDoublyLinkedList;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CircularDoublyLinkedList;
  }
})(typeof window !== 'undefined' ? window : globalThis);
