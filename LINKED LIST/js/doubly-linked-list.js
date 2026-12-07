/**
 * Doubly Linked List (DLL) Engine — Bidirectional pointer-level execution & traces.
 * Node structure: { prev, data, next }
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || require('./linked-list-engine.js');
  const { BaseLinkedList, Utils, LIMITS } = LLV;

  class DoublyLinkedList extends BaseLinkedList {
    constructor(initialValues = [10, 20, 30]) {
      super('DLL');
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

      this._beginTrace(`Insert at Beginning (${val})`);
      const newNode = this._allocNode(val);

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id },
        highlights: { [newNode.id]: 'temp' },
        extraNodes: [newNode],
        cCodeOp: 'insertBegin',
        cLine: 2,
        pseudocode: 'newNode->prev = NULL; newNode->next = NULL;',
        explanation: `Allocated DLL node ${newNode.address} (${val}) with prev=NULL, next=NULL.`
      });

      if (!this.headId) {
        this.headId = newNode.id;
        this.tailId = newNode.id;
        this.metrics.pointerUpdates += 2;
        this._recordStep({
          phase: 'complete',
          highlights: { [newNode.id]: 'inserted' },
          cCodeOp: 'insertBegin',
          cLine: 5,
          explanation: `List was empty. HEAD and TAIL both point to ${newNode.address} (${val}).`
        });
        return this._endTrace({ ok: true, value: val });
      }

      const oldHead = this.nodes.get(this.headId);
      newNode.nextId = oldHead.id;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id, oldHead: oldHead.id },
        highlights: { [newNode.id]: 'temp', [oldHead.id]: 'compared' },
        edgeHighlights: [{ fromId: newNode.id, toId: oldHead.id, kind: 'temp', state: 'new' }],
        extraNodes: [newNode],
        cCodeOp: 'insertBegin',
        cLine: 7,
        pseudocode: 'newNode->next = head;',
        explanation: `Linked newNode->next to current HEAD (${oldHead.address}).`
      });

      oldHead.prevId = newNode.id;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id, oldHead: oldHead.id },
        highlights: { [newNode.id]: 'temp', [oldHead.id]: 'compared' },
        edgeHighlights: [
          { fromId: newNode.id, toId: oldHead.id, kind: 'next', state: 'new' },
          { fromId: oldHead.id, toId: newNode.id, kind: 'prev', state: 'new' }
        ],
        extraNodes: [newNode],
        cCodeOp: 'insertBegin',
        cLine: 8,
        pseudocode: 'head->prev = newNode;',
        explanation: `Updated ${oldHead.address}->prev to point back to ${newNode.address}.`
      });

      this.headId = newNode.id;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        cCodeOp: 'insertBegin',
        cLine: 9,
        pseudocode: 'head = newNode;',
        explanation: `Updated HEAD to ${newNode.address} (${val}). Bidirectional links verified.`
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

      this._beginTrace(`Insert at End (${val})`);
      const newNode = this._allocNode(val);
      const oldTail = this.nodes.get(this.tailId);

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id, tail: oldTail.id },
        highlights: { [newNode.id]: 'temp', [oldTail.id]: 'compared' },
        extraNodes: [newNode],
        cCodeOp: 'insertEnd',
        cLine: 3,
        pseudocode: 'newNode = createNode(val);',
        explanation: `Allocated ${newNode.address} (${val}). Using maintained TAIL pointer (${oldTail.address}) for O(1) append.`
      });

      oldTail.nextId = newNode.id;
      newNode.prevId = oldTail.id;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id, tail: oldTail.id },
        highlights: { [newNode.id]: 'temp', [oldTail.id]: 'compared' },
        edgeHighlights: [
          { fromId: oldTail.id, toId: newNode.id, kind: 'next', state: 'new' },
          { fromId: newNode.id, toId: oldTail.id, kind: 'prev', state: 'new' }
        ],
        extraNodes: [newNode],
        cCodeOp: 'insertEnd',
        cLine: 7,
        pseudocode: 'tail->next = newNode; newNode->prev = tail;',
        explanation: `Set ${oldTail.address}->next = ${newNode.address} and ${newNode.address}->prev = ${oldTail.address}.`
      });

      this.tailId = newNode.id;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        cCodeOp: 'insertEnd',
        cLine: 8,
        pseudocode: 'tail = newNode;',
        explanation: `Updated TAIL to ${newNode.address} (${val}).`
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

      this._beginTrace(`Insert ${val} at Position ${pos}`);
      let currId = this.headId;
      for (let i = 1; i < pos - 1; i++) {
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'examined' },
          cCodeOp: 'insertPos',
          cLine: 5,
          explanation: `Traversing to predecessor (pos ${pos - 1}): visiting pos ${i}.`
        });
        currId = this.nodes.get(currId).nextId;
      }

      const pred = this.nodes.get(currId);
      const succ = this.nodes.get(pred.nextId);
      this.metrics.visited += 1;

      const newNode = this._allocNode(val);
      newNode.nextId = succ.id;
      newNode.prevId = pred.id;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'in_progress',
        pointers: { prev: pred.id, newNode: newNode.id, next: succ.id },
        highlights: { [newNode.id]: 'temp', [pred.id]: 'compared', [succ.id]: 'compared' },
        edgeHighlights: [
          { fromId: newNode.id, toId: succ.id, kind: 'next', state: 'new' },
          { fromId: newNode.id, toId: pred.id, kind: 'prev', state: 'new' }
        ],
        extraNodes: [newNode],
        cCodeOp: 'insertPos',
        cLine: 8,
        pseudocode: 'newNode->next = pred->next; newNode->prev = pred;',
        explanation: `Allocated ${newNode.address} (${val}) and set its prev -> ${pred.address} and next -> ${succ.address}.`
      });

      succ.prevId = newNode.id;
      pred.nextId = newNode.id;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        cCodeOp: 'insertPos',
        cLine: 10,
        pseudocode: 'succ->prev = newNode; pred->next = newNode;',
        explanation: `Updated ${succ.address}->prev and ${pred.address}->next to point to ${newNode.address}.`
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
      this._beginTrace('Delete from Beginning');
      const target = this.nodes.get(this.headId);

      this._recordStep({
        phase: 'in_progress',
        pointers: { temp: target.id },
        highlights: { [target.id]: 'deleted' },
        cCodeOp: 'deleteBegin',
        cLine: 4,
        explanation: `Marked HEAD (${target.address}, data=${target.data}) for deletion.`
      });

      const nextId = target.nextId;
      this.headId = nextId;
      this.metrics.pointerUpdates += 1;
      if (nextId) {
        this.nodes.get(nextId).prevId = null;
        this.metrics.pointerUpdates += 1;
      } else {
        this.tailId = null;
      }

      const deletedVal = target.data;
      this._freeNode(target.id);

      this._recordStep({
        phase: 'complete',
        highlights: this.headId ? { [this.headId]: 'found' } : {},
        cCodeOp: 'deleteBegin',
        cLine: 8,
        pseudocode: 'head = head->next; if (head) head->prev = NULL; free(temp);',
        explanation: `Freed ${target.address} (${deletedVal}). ${this.headId ? `New HEAD->prev set to NULL.` : 'List is now empty.'}`
      });

      return this._endTrace({ ok: true, value: deletedVal });
    }

    deleteFromEnd() {
      if (this.isEmpty()) return { ok: false, error: 'Cannot delete: list is empty.', steps: [] };
      if (this.headId === this.tailId) return this.deleteFromBeginning();

      this._beginTrace('Delete from End (O(1) via TAIL->prev)');
      const target = this.nodes.get(this.tailId);
      const prev = this.nodes.get(target.prevId);

      this._recordStep({
        phase: 'in_progress',
        pointers: { temp: target.id, prev: prev.id },
        highlights: { [target.id]: 'deleted', [prev.id]: 'compared' },
        cCodeOp: 'deleteEnd',
        cLine: 4,
        pseudocode: 'temp = tail; tail = tail->prev; tail->next = NULL;',
        explanation: `In DLL, TAIL->prev directly gives predecessor ${prev.address} in O(1) without traversing from HEAD!`
      });

      prev.nextId = null;
      this.tailId = prev.id;
      this.metrics.pointerUpdates += 2;
      const deletedVal = target.data;
      this._freeNode(target.id);

      this._recordStep({
        phase: 'complete',
        highlights: { [prev.id]: 'found' },
        cCodeOp: 'deleteEnd',
        cLine: 7,
        pseudocode: 'free(temp);',
        explanation: `Set ${prev.address}->next = NULL, updated TAIL, and freed ${target.address} (${deletedVal}).`
      });

      return this._endTrace({ ok: true, value: deletedVal });
    }

    deleteAtPosition(rawPos) {
      const total = this.size();
      if (total === 0) return { ok: false, error: 'Cannot delete: list is empty.', steps: [] };
      const pRes = Utils.parsePosition(rawPos, total, 1);
      if (!pRes.ok) return { ok: false, error: pRes.error, steps: [] };
      const pos = pRes.value;
      if (pos === 1) return this.deleteFromBeginning();
      if (pos === total) return this.deleteFromEnd();

      this._beginTrace(`Delete at Position ${pos}`);
      let currId = this.headId;
      for (let i = 1; i < pos; i++) {
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'examined' },
          cCodeOp: 'deletePos',
          cLine: 5,
          explanation: `Traversing to position ${pos}: currently at pos ${i}.`
        });
        currId = this.nodes.get(currId).nextId;
      }

      const target = this.nodes.get(currId);
      const prev = this.nodes.get(target.prevId);
      const next = this.nodes.get(target.nextId);
      this.metrics.visited += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { prev: prev.id, curr: target.id, next: next.id },
        highlights: { [prev.id]: 'compared', [target.id]: 'deleted', [next.id]: 'compared' },
        cCodeOp: 'deletePos',
        cLine: 7,
        explanation: `Relinking ${prev.address}->next = ${next.address} and ${next.address}->prev = ${prev.address}.`
      });

      prev.nextId = next.id;
      next.prevId = prev.id;
      this.metrics.pointerUpdates += 2;
      const deletedVal = target.data;
      this._freeNode(target.id);

      this._recordStep({
        phase: 'complete',
        cCodeOp: 'deletePos',
        cLine: 9,
        explanation: `Freed ${target.address} (${deletedVal}) and verified symmetric links.`
      });

      return this._endTrace({ ok: true, value: deletedVal });
    }

    deleteByValue(rawVal, deleteAll = false) {
      const vRes = Utils.parseInteger(rawVal);
      if (!vRes.ok) return { ok: false, error: vRes.error, steps: [] };
      const val = vRes.value;
      if (this.isEmpty()) return { ok: false, error: 'Cannot delete by value: list is empty.', steps: [] };

      this._beginTrace(`Delete by Value (${val}${deleteAll ? ', all' : ''})`);
      let currId = this.headId;
      let deletedCount = 0;

      while (currId !== null) {
        const curr = this.nodes.get(currId);
        const nextId = curr.nextId;
        this.metrics.visited += 1;
        this.metrics.comparisons += 1;

        if (curr.data === val) {
          this._recordStep({
            phase: 'in_progress',
            pointers: { curr: currId },
            highlights: { [currId]: 'deleted' },
            expression: `curr->data (${curr.data}) == ${val}`,
            explanation: `Found ${val} at ${curr.address}. Updating adjacent prev/next pointers.`
          });

          if (curr.prevId) this.nodes.get(curr.prevId).nextId = curr.nextId;
          else this.headId = curr.nextId;

          if (curr.nextId) this.nodes.get(curr.nextId).prevId = curr.prevId;
          else this.tailId = curr.prevId;

          this.metrics.pointerUpdates += 2;
          this._freeNode(currId);
          deletedCount += 1;

          this._recordStep({
            phase: deleteAll && nextId ? 'in_progress' : 'complete',
            explanation: `Freed ${curr.address} (${val}).`
          });

          if (!deleteAll) break;
        } else {
          this._recordStep({
            phase: 'in_progress',
            pointers: { curr: currId },
            highlights: { [currId]: 'examined' },
            expression: `curr->data (${curr.data}) != ${val}`,
            explanation: `${curr.data} != ${val}; moving forward.`
          });
        }
        currId = nextId;
      }

      if (deletedCount === 0) {
        this._recordStep({ phase: 'complete', explanation: `Value ${val} not found.` });
        return this._endTrace({ ok: false, error: `Value ${val} not found.`, found: false });
      }
      if (deleteAll) {
        this._recordStep({ phase: 'complete', explanation: `Removed all ${deletedCount} occurrence(s) of ${val}.` });
      }
      return this._endTrace({ ok: true, found: true, value: deletedCount });
    }

    traverseBackward() {
      this._beginTrace('Backward Traversal (from TAIL)');
      const output = [];
      if (this.isEmpty()) {
        this._recordStep({ phase: 'complete', explanation: 'List is empty.' });
        return this._endTrace({ ok: true, output: [] });
      }

      let currId = this.tailId;
      let pos = this.size();
      while (currId !== null) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        output.push(curr.data);
        const isDone = curr.prevId === null;
        this._recordStep({
          phase: isDone ? 'complete' : 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'slow' },
          cCodeOp: 'displayBack',
          cLine: isDone ? 7 : 5,
          pseudocode: 'curr = tail; while (curr != NULL) { print(curr->data); curr = curr->prev; }',
          explanation: isDone
            ? `Visited pos ${pos} (${curr.data}). curr->prev is NULL — backward traversal complete!`
            : `Visited pos ${pos} (${curr.address}, data=${curr.data}). Following prev pointer.`,
          output
        });
        currId = curr.prevId;
        pos -= 1;
      }
      return this._endTrace({ ok: true, output });
    }

    searchBackward(rawTarget) {
      const vRes = Utils.parseInteger(rawTarget);
      if (!vRes.ok) return { ok: false, error: vRes.error, steps: [] };
      const val = vRes.value;
      this._beginTrace(`Backward Search (${val})`);
      if (this.isEmpty()) {
        this._recordStep({ phase: 'complete', explanation: 'List is empty.' });
        return this._endTrace({ ok: true, found: false, positions: [] });
      }

      const matches = [];
      let currId = this.tailId;
      let pos = this.size();
      while (currId !== null) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        this.metrics.comparisons += 1;
        const hit = curr.data === val;
        if (hit) matches.push(pos);
        const done = curr.prevId === null;
        this._recordStep({
          phase: done ? 'complete' : 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: hit ? 'found' : 'examined' },
          expression: `curr->data (${curr.data}) ${hit ? '==' : '!='} ${val}`,
          explanation: hit
            ? `Match found during backward search at position ${pos} (${curr.address}).`
            : `${curr.data} != ${val}; moving to curr->prev.`,
          output: [...matches]
        });
        currId = curr.prevId;
        pos -= 1;
      }
      return this._endTrace({ ok: true, found: matches.length > 0, positions: matches });
    }

    reverseIterative() {
      this._beginTrace('Reverse DLL (Swap prev & next pointers)');
      if (this.isEmpty() || this.headId === this.tailId) {
        this._recordStep({ phase: 'complete', explanation: 'Empty or single-node DLL needs no reversal.' });
        return this._endTrace({ ok: true });
      }

      const oldHead = this.headId;
      const oldTail = this.tailId;
      let currId = this.headId;

      while (currId !== null) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        const originalNext = curr.nextId;

        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId, temp: curr.prevId },
          highlights: { [currId]: 'examined' },
          cCodeOp: 'reverseIter',
          cLine: 5,
          pseudocode: 'temp = curr->prev; curr->prev = curr->next; curr->next = temp;',
          explanation: `At ${curr.address} (${curr.data}): swapping prev (${this.memory.getAddress(curr.prevId)}) and next (${this.memory.getAddress(curr.nextId)}).`
        });

        const tmp = curr.prevId;
        curr.prevId = curr.nextId;
        curr.nextId = tmp;
        this.metrics.pointerUpdates += 2;

        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'inserted' },
          cCodeOp: 'reverseIter',
          cLine: 8,
          pseudocode: 'curr = curr->prev; // advance along original next',
          explanation: `Swapped links on ${curr.address}. Moving to original next via curr->prev (${this.memory.getAddress(originalNext)}).`
        });

        currId = originalNext;
      }

      this.headId = oldTail;
      this.tailId = oldHead;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'complete',
        highlights: { [this.headId]: 'found' },
        cCodeOp: 'reverseIter',
        cLine: 11,
        pseudocode: 'swap(head, tail);',
        explanation: `Swapped HEAD and TAIL. Reversed DLL: HEAD=${this.memory.getAddress(this.headId)}, TAIL=${this.memory.getAddress(this.tailId)}.`
      });

      return this._endTrace({ ok: true });
    }
  }

  LLV.DoublyLinkedList = DoublyLinkedList;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DoublyLinkedList;
  }
})(typeof window !== 'undefined' ? window : globalThis);
