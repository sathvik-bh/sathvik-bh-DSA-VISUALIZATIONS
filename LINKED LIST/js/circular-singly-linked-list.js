/**
 * Circular Singly Linked List (CSLL) Engine
 * TAIL->next points back to HEAD; single-node points to itself (node->next == node).
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || require('./linked-list-engine.js');
  const { BaseLinkedList, Utils, LIMITS } = LLV;

  class CircularSinglyLinkedList extends BaseLinkedList {
    constructor(initialValues = [10, 20, 30, 40]) {
      super('CSLL');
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

      this._beginTrace(`CSLL Insert at Beginning (${val})`);
      const newNode = this._allocNode(val);

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id },
        highlights: { [newNode.id]: 'temp' },
        extraNodes: [newNode],
        cCodeOp: 'insertBegin',
        cLine: 2,
        explanation: `Allocated node ${newNode.address} (${val}).`
      });

      if (!this.headId) {
        newNode.nextId = newNode.id;
        this.headId = newNode.id;
        this.tailId = newNode.id;
        this.metrics.pointerUpdates += 3;
        this._recordStep({
          phase: 'complete',
          highlights: { [newNode.id]: 'inserted' },
          edgeHighlights: [{ fromId: newNode.id, toId: newNode.id, kind: 'circular', state: 'new' }],
          cCodeOp: 'insertBegin',
          cLine: 6,
          pseudocode: 'newNode->next = newNode; head = tail = newNode;',
          explanation: `Single-node circular list created: ${newNode.address}->next points to itself.`
        });
        return this._endTrace({ ok: true, value: val });
      }

      const oldHeadId = this.headId;
      const tail = this.nodes.get(this.tailId);
      newNode.nextId = oldHeadId;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id, tail: tail.id },
        highlights: { [newNode.id]: 'temp', [tail.id]: 'compared' },
        edgeHighlights: [{ fromId: newNode.id, toId: oldHeadId, kind: 'temp', state: 'new' }],
        extraNodes: [newNode],
        cCodeOp: 'insertBegin',
        cLine: 9,
        pseudocode: 'newNode->next = head;',
        explanation: `Linked newNode->next to old HEAD (${this.memory.getAddress(oldHeadId)}).`
      });

      tail.nextId = newNode.id;
      this.headId = newNode.id;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        edgeHighlights: [{ fromId: tail.id, toId: newNode.id, kind: 'circular', state: 'new' }],
        cCodeOp: 'insertBegin',
        cLine: 11,
        pseudocode: 'tail->next = newNode; head = newNode;',
        explanation: `Redirected TAIL->next (${tail.address}) to ${newNode.address} and updated HEAD.`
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

      this._beginTrace(`CSLL Insert at End (${val})`);
      const newNode = this._allocNode(val);
      const oldTail = this.nodes.get(this.tailId);

      newNode.nextId = this.headId;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id, tail: oldTail.id },
        highlights: { [newNode.id]: 'temp', [oldTail.id]: 'compared' },
        edgeHighlights: [{ fromId: newNode.id, toId: this.headId, kind: 'circular', state: 'new' }],
        extraNodes: [newNode],
        cCodeOp: 'insertEnd',
        cLine: 6,
        pseudocode: 'newNode->next = head;',
        explanation: `Allocated ${newNode.address} (${val}) and pointed newNode->next back to HEAD (${this.memory.getAddress(this.headId)}).`
      });

      oldTail.nextId = newNode.id;
      this.tailId = newNode.id;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        edgeHighlights: [{ fromId: newNode.id, toId: this.headId, kind: 'circular', state: 'new' }],
        cCodeOp: 'insertEnd',
        cLine: 8,
        pseudocode: 'tail->next = newNode; tail = newNode;',
        explanation: `Connected ${oldTail.address}->next to ${newNode.address} and updated TAIL. Circular ring preserved.`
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

      this._beginTrace(`CSLL Insert ${val} at Position ${pos}`);
      let currId = this.headId;
      for (let i = 1; i < pos - 1; i++) {
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'examined' },
          cCodeOp: 'insertPos',
          cLine: 6,
          explanation: `Traversing circular list to position ${pos - 1}: at pos ${i}.`
        });
        currId = this.nodes.get(currId).nextId;
      }

      const pred = this.nodes.get(currId);
      const succId = pred.nextId;
      const newNode = this._allocNode(val);
      newNode.nextId = succId;
      pred.nextId = newNode.id;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        cCodeOp: 'insertPos',
        cLine: 10,
        explanation: `Inserted ${newNode.address} (${val}) after ${pred.address} at position ${pos}.`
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
      this._beginTrace('CSLL Delete from Beginning');
      const target = this.nodes.get(this.headId);

      this._recordStep({
        phase: 'in_progress',
        pointers: { temp: target.id },
        highlights: { [target.id]: 'deleted' },
        cCodeOp: 'deleteBegin',
        cLine: 4,
        explanation: `Marked HEAD (${target.address}, data=${target.data}) for removal.`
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
          explanation: `Freed sole node ${target.address} (${val}). List is now empty.`
        });
        return this._endTrace({ ok: true, value: val });
      }

      const newHeadId = target.nextId;
      const tail = this.nodes.get(this.tailId);
      tail.nextId = newHeadId;
      this.headId = newHeadId;
      this.metrics.pointerUpdates += 2;
      const val = target.data;
      this._freeNode(target.id);

      this._recordStep({
        phase: 'complete',
        highlights: { [newHeadId]: 'found' },
        edgeHighlights: [{ fromId: tail.id, toId: newHeadId, kind: 'circular', state: 'new' }],
        cCodeOp: 'deleteBegin',
        cLine: 11,
        pseudocode: 'head = head->next; tail->next = head; free(temp);',
        explanation: `Updated HEAD to ${this.memory.getAddress(newHeadId)}, redirected TAIL->next to new HEAD, and freed ${target.address} (${val}).`
      });

      return this._endTrace({ ok: true, value: val });
    }

    deleteFromEnd() {
      if (this.isEmpty()) return { ok: false, error: 'Cannot delete: list is empty.', steps: [] };
      if (this.headId === this.tailId) return this.deleteFromBeginning();

      this._beginTrace('CSLL Delete from End');
      let currId = this.headId;
      let pos = 1;
      while (true) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        const isPenultimate = curr.nextId === this.tailId;
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId, ...(isPenultimate ? { temp: this.tailId } : {}) },
          highlights: { [currId]: 'examined', ...(isPenultimate ? { [this.tailId]: 'deleted' } : {}) },
          cCodeOp: 'deleteEnd',
          cLine: 7,
          pseudocode: 'while (curr->next != tail) curr = curr->next;',
          explanation: isPenultimate
            ? `Found penultimate node at pos ${pos} (${curr.address}). Target TAIL is ${this.memory.getAddress(this.tailId)}.`
            : `Traversing ring from HEAD (pos ${pos}) to locate node before TAIL.`
        });
        if (isPenultimate) break;
        currId = curr.nextId;
        pos += 1;
      }

      const penult = this.nodes.get(currId);
      const target = this.nodes.get(this.tailId);
      penult.nextId = this.headId;
      this.tailId = penult.id;
      this.metrics.pointerUpdates += 2;
      const val = target.data;
      this._freeNode(target.id);

      this._recordStep({
        phase: 'complete',
        highlights: { [penult.id]: 'found' },
        edgeHighlights: [{ fromId: penult.id, toId: this.headId, kind: 'circular', state: 'new' }],
        cCodeOp: 'deleteEnd',
        cLine: 10,
        pseudocode: 'curr->next = head; tail = curr; free(temp);',
        explanation: `Redirected ${penult.address}->next back to HEAD, updated TAIL, and freed ${target.address} (${val}).`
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

      this._beginTrace(`CSLL Delete at Position ${pos}`);
      let prevId = this.headId;
      for (let i = 1; i < pos - 1; i++) {
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { prev: prevId },
          highlights: { [prevId]: 'examined' },
          explanation: `Traversing to predecessor (pos ${pos - 1}): at pos ${i}.`
        });
        prevId = this.nodes.get(prevId).nextId;
      }

      const prev = this.nodes.get(prevId);
      const target = this.nodes.get(prev.nextId);
      const afterId = target.nextId;
      prev.nextId = afterId;
      this.metrics.pointerUpdates += 1;
      const val = target.data;
      this._freeNode(target.id);

      this._recordStep({
        phase: 'complete',
        cCodeOp: 'deletePos',
        cLine: 9,
        explanation: `Bypassed ${target.address} (${val}) and called free(). Ring remains intact.`
      });

      return this._endTrace({ ok: true, value: val });
    }

    deleteByValue(rawVal, deleteAll = false) {
      const vRes = Utils.parseInteger(rawVal);
      if (!vRes.ok) return { ok: false, error: vRes.error, steps: [] };
      const val = vRes.value;
      if (this.isEmpty()) return { ok: false, error: 'Cannot delete: list is empty.', steps: [] };

      this._beginTrace(`CSLL Delete by Value (${val}${deleteAll ? ', all' : ''})`);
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
            explanation: `Found ${val} at ${node.address}. Removing from circular list.`
          });

          if (this.headId === this.tailId) {
            this.headId = null;
            this.tailId = null;
          } else if (id === this.headId) {
            this.headId = node.nextId;
            this.nodes.get(this.tailId).nextId = this.headId;
          } else {
            // Find predecessor in ring
            let predId = this.headId;
            while (this.nodes.get(predId).nextId !== id) {
              predId = this.nodes.get(predId).nextId;
            }
            this.nodes.get(predId).nextId = node.nextId;
            if (id === this.tailId) this.tailId = predId;
          }

          this.metrics.pointerUpdates += 1;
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
            explanation: `${node.data} != ${val}; advancing around ring.`
          });
        }
      }

      if (deletedCount === 0) {
        this._recordStep({ phase: 'complete', explanation: `Value ${val} not found in circular list.` });
        return this._endTrace({ ok: false, error: `Value ${val} not found.`, found: false });
      }
      if (deleteAll) {
        this._recordStep({ phase: 'complete', explanation: `Removed all ${deletedCount} occurrence(s) of ${val}.` });
      }
      return this._endTrace({ ok: true, found: true, value: deletedCount });
    }

    reverseIterative() {
      this._beginTrace('Reverse CSLL (Preserve Circular Ring)');
      if (this.isEmpty() || this.headId === this.tailId) {
        this._recordStep({
          phase: 'complete',
          cCodeOp: 'reverseIter',
          cLine: 2,
          explanation: 'Empty or single-node circular list is unchanged after reversal.'
        });
        return this._endTrace({ ok: true });
      }

      const oldHeadId = this.headId;
      let prevId = this.tailId;
      let currId = this.headId;

      this._recordStep({
        phase: 'in_progress',
        pointers: { prev: prevId, curr: currId },
        highlights: { [currId]: 'examined', [prevId]: 'sorted' },
        cCodeOp: 'reverseIter',
        cLine: 4,
        pseudocode: 'prev = tail; curr = head; do { ... } while (curr != head);',
        explanation: 'Initialize prev = TAIL and curr = HEAD so the reversed old HEAD naturally links to old TAIL.'
      });

      do {
        const curr = this.nodes.get(currId);
        const nextId = curr.nextId;
        this.metrics.visited += 1;
        curr.nextId = prevId;
        this.metrics.pointerUpdates += 1;

        this._recordStep({
          phase: 'in_progress',
          pointers: { prev: prevId, curr: currId, next: nextId },
          highlights: { [currId]: 'inserted', [prevId]: 'sorted' },
          edgeHighlights: [{ fromId: currId, toId: prevId, kind: 'next', state: 'new' }],
          cCodeOp: 'reverseIter',
          cLine: 7,
          pseudocode: 'next = curr->next; curr->next = prev; prev = curr; curr = next;',
          explanation: `Reversed ${curr.address}->next to point to ${this.memory.getAddress(prevId)}.`
        });

        prevId = currId;
        currId = nextId;
      } while (currId !== oldHeadId);

      this.headId = prevId;
      this.tailId = oldHeadId;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'complete',
        highlights: { [this.headId]: 'found' },
        edgeHighlights: [{ fromId: this.tailId, toId: this.headId, kind: 'circular', state: 'new' }],
        cCodeOp: 'reverseIter',
        cLine: 11,
        explanation: `Completed full ring pass back to old HEAD. Swapped HEAD (${this.memory.getAddress(this.headId)}) and TAIL (${this.memory.getAddress(this.tailId)}).`
      });

      return this._endTrace({ ok: true });
    }

    rotate(steps = 1) {
      const n = this.size();
      if (n <= 1) {
        this._beginTrace(`Rotate CSLL (${steps})`);
        this._recordStep({ phase: 'complete', explanation: 'Rotation leaves empty or single-node circular list unchanged.' });
        return this._endTrace({ ok: true });
      }

      const k = ((steps % n) + n) % n;
      this._beginTrace(`Rotate CSLL by ${steps} step(s)`);
      if (k === 0) {
        this._recordStep({ phase: 'complete', explanation: `Rotating by multiple of length (${n}) returns to original order.` });
        return this._endTrace({ ok: true });
      }

      for (let i = 0; i < k; i++) {
        this.tailId = this.headId;
        this.headId = this.nodes.get(this.headId).nextId;
        this.metrics.visited += 1;
        this.metrics.pointerUpdates += 2;
        this._recordStep({
          phase: i === k - 1 ? 'complete' : 'in_progress',
          highlights: { [this.headId]: 'found' },
          cCodeOp: 'rotate',
          cLine: 5,
          pseudocode: 'tail = head; head = head->next;',
          explanation: `Rotation step ${i + 1}/${k}: shifted HEAD to ${this.memory.getAddress(this.headId)} and TAIL to ${this.memory.getAddress(this.tailId)} in O(1) without moving node data!`
        });
      }

      return this._endTrace({ ok: true });
    }
  }

  LLV.CircularSinglyLinkedList = CircularSinglyLinkedList;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CircularSinglyLinkedList;
  }
})(typeof window !== 'undefined' ? window : globalThis);
