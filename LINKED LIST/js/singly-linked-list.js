/**
 * Singly Linked List (SLL) Engine — Actual pointer-level algorithm execution & trace generator.
 * Node structure: { data, next }
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || require('./linked-list-engine.js');
  const { BaseLinkedList, Utils, LIMITS } = LLV;

  class SinglyLinkedList extends BaseLinkedList {
    constructor(initialValues = [10, 20, 30]) {
      super('SLL');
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
        pseudocode: 'Node* newNode = malloc(sizeof(Node)); newNode->data = val;',
        explanation: `Allocated memory at ${newNode.address} via malloc() and assigned data = ${val}.`,
        vars: { newNode: newNode.address, data: val, head: this.memory.getAddress(this.headId) }
      });

      const oldHeadId = this.headId;
      newNode.nextId = oldHeadId;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id, ...(oldHeadId ? { oldHead: oldHeadId } : {}) },
        highlights: { [newNode.id]: 'temp' },
        edgeHighlights: oldHeadId ? [{ fromId: newNode.id, toId: oldHeadId, kind: 'temp', state: 'new' }] : [],
        extraNodes: [newNode],
        cCodeOp: 'insertBegin',
        cLine: 5,
        pseudocode: 'newNode->next = head;',
        explanation: oldHeadId
          ? `Set newNode->next to current HEAD (${this.memory.getAddress(oldHeadId)}).`
          : 'List was empty, so newNode->next = NULL.',
        vars: { 'newNode->next': this.memory.getAddress(oldHeadId) }
      });

      this.headId = newNode.id;
      this.metrics.pointerUpdates += 1;
      if (!this.tailId) {
        this.tailId = newNode.id;
        this.metrics.pointerUpdates += 1;
      }

      this._recordStep({
        phase: 'complete',
        pointers: {},
        highlights: { [newNode.id]: 'inserted' },
        cCodeOp: 'insertBegin',
        cLine: 7,
        pseudocode: 'head = newNode; (if empty, tail = newNode)',
        explanation: `Updated HEAD to ${newNode.address} (${val}). Insertion at beginning completed in O(1) time.`,
        vars: { head: newNode.address, tail: this.memory.getAddress(this.tailId) }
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

      this._beginTrace(`Insert at End (${val})`);
      const newNode = this._allocNode(val);

      this._recordStep({
        phase: 'in_progress',
        pointers: { newNode: newNode.id },
        highlights: { [newNode.id]: 'temp' },
        extraNodes: [newNode],
        cCodeOp: 'insertEnd',
        cLine: 2,
        pseudocode: 'Node* newNode = createNode(val); newNode->next = NULL;',
        explanation: `Allocated new node at ${newNode.address} with data = ${val} and next = NULL.`
      });

      if (!this.headId) {
        this.headId = newNode.id;
        this.tailId = newNode.id;
        this.metrics.pointerUpdates += 2;
        this._recordStep({
          phase: 'complete',
          highlights: { [newNode.id]: 'inserted' },
          cCodeOp: 'insertEnd',
          cLine: 5,
          pseudocode: 'head = newNode; tail = newNode;',
          explanation: `List was empty. Both HEAD and TAIL now point to ${newNode.address} (${val}).`
        });
        return this._endTrace({ ok: true, value: val });
      }

      // Traverse to tail (demonstrating standard SLL head-only traversal vs O(1) tail)
      let currId = this.headId;
      let pos = 1;
      while (currId !== null) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId, newNode: newNode.id },
          highlights: { [currId]: 'examined', [newNode.id]: 'temp' },
          extraNodes: [newNode],
          cCodeOp: 'insertEnd',
          cLine: 9,
          pseudocode: 'while (curr->next != NULL) curr = curr->next;',
          explanation: curr.nextId
            ? `Traversing from HEAD: position ${pos} (${curr.address}) has next != NULL, advancing.`
            : `Located last node at position ${pos} (${curr.address}) where curr->next == NULL.`,
          vars: { pos, curr: curr.address }
        });
        if (!curr.nextId) break;
        currId = curr.nextId;
        pos += 1;
      }

      const lastNode = this.nodes.get(currId);
      lastNode.nextId = newNode.id;
      this.tailId = newNode.id;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        edgeHighlights: [{ fromId: lastNode.id, toId: newNode.id, kind: 'next', state: 'new' }],
        cCodeOp: 'insertEnd',
        cLine: 11,
        pseudocode: 'curr->next = newNode; tail = newNode;',
        explanation: `Connected ${lastNode.address}->next to ${newNode.address} and updated TAIL.`,
        vars: { tail: newNode.address }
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
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'examined' },
          cCodeOp: 'insertPos',
          cLine: 6,
          pseudocode: 'for (i = 1; i < pos - 1; i++) curr = curr->next;',
          explanation: `Traversing to predecessor at position ${pos - 1}: currently at pos ${i} (${curr.data}).`
        });
        currId = curr.nextId;
      }

      const pred = this.nodes.get(currId);
      const succId = pred.nextId;
      this.metrics.visited += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { prev: pred.id, next: succId },
        highlights: { [pred.id]: 'compared', ...(succId ? { [succId]: 'compared' } : {}) },
        cCodeOp: 'insertPos',
        cLine: 8,
        pseudocode: 'predecessor located; prepare newNode',
        explanation: `Found insertion gap between pos ${pos - 1} (${pred.data}) and pos ${pos} (${this.nodes.get(succId).data}).`
      });

      const newNode = this._allocNode(val);
      newNode.nextId = succId;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { prev: pred.id, newNode: newNode.id, next: succId },
        highlights: { [newNode.id]: 'temp', [pred.id]: 'compared' },
        edgeHighlights: [{ fromId: newNode.id, toId: succId, kind: 'temp', state: 'new' }],
        extraNodes: [newNode],
        cCodeOp: 'insertPos',
        cLine: 10,
        pseudocode: 'newNode->next = curr->next;',
        explanation: `Allocated ${newNode.address} (${val}) and linked newNode->next to ${this.memory.getAddress(succId)}.`
      });

      pred.nextId = newNode.id;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'complete',
        highlights: { [newNode.id]: 'inserted' },
        edgeHighlights: [
          { fromId: pred.id, toId: newNode.id, kind: 'next', state: 'new' },
          { fromId: newNode.id, toId: succId, kind: 'next', state: 'new' }
        ],
        cCodeOp: 'insertPos',
        cLine: 11,
        pseudocode: 'curr->next = newNode;',
        explanation: `Redirected ${pred.address}->next to ${newNode.address}. Node ${val} is now at position ${pos}.`
      });

      return this._endTrace({ ok: true, value: val, positions: [pos] });
    }

    insertBeforeValue(rawVal, rawTarget) {
      if (this.isEmpty()) return { ok: false, error: 'Cannot insert before: list is empty.', steps: [] };
      const tRes = Utils.parseInteger(rawTarget);
      if (!tRes.ok) return { ok: false, error: tRes.error, steps: [] };
      const ids = this.getOrderedIds();
      const idx = ids.findIndex((id) => this.nodes.get(id).data === tRes.value);
      if (idx === -1) return { ok: false, error: `Target value ${tRes.value} not found in list.`, steps: [] };
      return this.insertAtPosition(rawVal, idx + 1);
    }

    insertAfterValue(rawVal, rawTarget) {
      if (this.isEmpty()) return { ok: false, error: 'Cannot insert after: list is empty.', steps: [] };
      const tRes = Utils.parseInteger(rawTarget);
      if (!tRes.ok) return { ok: false, error: tRes.error, steps: [] };
      const ids = this.getOrderedIds();
      const idx = ids.findIndex((id) => this.nodes.get(id).data === tRes.value);
      if (idx === -1) return { ok: false, error: `Target value ${tRes.value} not found in list.`, steps: [] };
      return this.insertAtPosition(rawVal, idx + 2);
    }

    deleteFromBeginning() {
      if (this.isEmpty()) return { ok: false, error: 'Cannot delete: list is already empty.', steps: [] };
      this._beginTrace('Delete from Beginning');

      const targetId = this.headId;
      const target = this.nodes.get(targetId);
      const nextId = target.nextId;

      this._recordStep({
        phase: 'in_progress',
        pointers: { temp: targetId },
        highlights: { [targetId]: 'deleted' },
        cCodeOp: 'deleteBegin',
        cLine: 4,
        pseudocode: 'Node* temp = head;',
        explanation: `Marked HEAD node (${target.address}, data=${target.data}) for deletion in red.`
      });

      this.headId = nextId;
      if (!nextId) this.tailId = null;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { temp: targetId },
        highlights: { [targetId]: 'deleted' },
        extraNodes: [target],
        cCodeOp: 'deleteBegin',
        cLine: 5,
        pseudocode: 'head = head->next;',
        explanation: `Advanced HEAD to ${this.memory.getAddress(nextId)}. Calling free(${target.address}) next.`
      });

      const deletedVal = target.data;
      this._freeNode(targetId);

      this._recordStep({
        phase: 'complete',
        highlights: this.headId ? { [this.headId]: 'found' } : {},
        cCodeOp: 'deleteBegin',
        cLine: 7,
        pseudocode: 'free(temp);',
        explanation: `Freed ${target.address} (${deletedVal}). ${this.headId ? `New HEAD is ${this.memory.getAddress(this.headId)}.` : 'List is now empty.'}`
      });

      return this._endTrace({ ok: true, value: deletedVal });
    }

    deleteFromEnd() {
      if (this.isEmpty()) return { ok: false, error: 'Cannot delete: list is already empty.', steps: [] };
      if (this.headId === this.tailId) return this.deleteFromBeginning();

      this._beginTrace('Delete from End');
      let currId = this.headId;
      let pos = 1;

      while (currId !== null) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        const nextNode = curr.nextId ? this.nodes.get(curr.nextId) : null;
        const isPenultimate = Boolean(nextNode && nextNode.nextId === null);

        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId, ...(isPenultimate ? { temp: nextNode.id } : {}) },
          highlights: { [currId]: 'examined', ...(isPenultimate ? { [nextNode.id]: 'deleted' } : {}) },
          cCodeOp: 'deleteEnd',
          cLine: 7,
          pseudocode: 'while (curr->next->next != NULL) curr = curr->next;',
          explanation: isPenultimate
            ? `Found penultimate node at position ${pos} (${curr.address}). Target TAIL is ${nextNode.address} (${nextNode.data}).`
            : `SLL has no prev pointer; traversing from HEAD (pos ${pos}) to find node before TAIL.`
        });

        if (isPenultimate) break;
        currId = curr.nextId;
        pos += 1;
      }

      const penult = this.nodes.get(currId);
      const targetId = penult.nextId;
      const target = this.nodes.get(targetId);

      penult.nextId = null;
      this.tailId = penult.id;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'in_progress',
        pointers: { curr: penult.id, temp: targetId },
        highlights: { [penult.id]: 'compared', [targetId]: 'deleted' },
        extraNodes: [target],
        cCodeOp: 'deleteEnd',
        cLine: 9,
        pseudocode: 'curr->next = NULL; tail = curr;',
        explanation: `Detached ${target.address} by setting ${penult.address}->next = NULL and updating TAIL.`
      });

      const deletedVal = target.data;
      this._freeNode(targetId);

      this._recordStep({
        phase: 'complete',
        highlights: { [penult.id]: 'found' },
        cCodeOp: 'deleteEnd',
        cLine: 10,
        pseudocode: 'free(temp);',
        explanation: `Deallocated ${target.address} (${deletedVal}). Note: SLL tail deletion takes O(n) due to lack of prev pointer.`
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
      let prevId = this.headId;
      for (let i = 1; i < pos - 1; i++) {
        const prev = this.nodes.get(prevId);
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { prev: prevId },
          highlights: { [prevId]: 'examined' },
          cCodeOp: 'deletePos',
          cLine: 6,
          pseudocode: 'for (i = 1; i < pos - 1; i++) prev = prev->next;',
          explanation: `Traversing to predecessor (pos ${pos - 1}): currently at pos ${i} (${prev.data}).`
        });
        prevId = prev.nextId;
      }

      const prev = this.nodes.get(prevId);
      const targetId = prev.nextId;
      const target = this.nodes.get(targetId);
      const afterId = target.nextId;
      this.metrics.visited += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { prev: prevId, temp: targetId, next: afterId },
        highlights: { [prevId]: 'compared', [targetId]: 'deleted', ...(afterId ? { [afterId]: 'compared' } : {}) },
        cCodeOp: 'deletePos',
        cLine: 8,
        pseudocode: 'temp = prev->next;',
        explanation: `Located target at pos ${pos} (${target.address}, data=${target.data}) between ${prev.address} and ${this.memory.getAddress(afterId)}.`
      });

      prev.nextId = afterId;
      this.metrics.pointerUpdates += 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { prev: prevId, temp: targetId },
        highlights: { [targetId]: 'deleted', [prevId]: 'inserted' },
        edgeHighlights: afterId ? [{ fromId: prevId, toId: afterId, kind: 'next', state: 'new' }] : [],
        extraNodes: [target],
        cCodeOp: 'deletePos',
        cLine: 9,
        pseudocode: 'prev->next = temp->next;',
        explanation: `Bypassed ${target.address}: redirected ${prev.address}->next to ${this.memory.getAddress(afterId)}.`
      });

      const deletedVal = target.data;
      this._freeNode(targetId);

      this._recordStep({
        phase: 'complete',
        cCodeOp: 'deletePos',
        cLine: 10,
        pseudocode: 'free(temp);',
        explanation: `Freed ${target.address} (${deletedVal}). Remaining nodes shifted logically in 1-based positions.`
      });

      return this._endTrace({ ok: true, value: deletedVal });
    }

    deleteByValue(rawVal, deleteAll = false) {
      const vRes = Utils.parseInteger(rawVal);
      if (!vRes.ok) return { ok: false, error: vRes.error, steps: [] };
      const val = vRes.value;
      if (this.isEmpty()) return { ok: false, error: 'Cannot delete by value: list is empty.', steps: [] };

      this._beginTrace(`Delete by Value (${val}${deleteAll ? ', all' : ', first'})`);
      let deletedCount = 0;
      let currId = this.headId;
      let prevId = null;

      while (currId !== null) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        this.metrics.comparisons += 1;

        if (curr.data === val) {
          this._recordStep({
            phase: 'in_progress',
            pointers: { ...(prevId ? { prev: prevId } : {}), curr: currId },
            highlights: { [currId]: 'deleted' },
            cCodeOp: 'deleteVal',
            cLine: 6,
            expression: `curr->data (${curr.data}) == ${val}`,
            explanation: `Found matching node at ${curr.address} (data=${val}). Preparing pointer bypass & free().`
          });

          const nextId = curr.nextId;
          if (currId === this.headId) {
            this.headId = nextId;
          } else if (prevId) {
            this.nodes.get(prevId).nextId = nextId;
          }
          if (currId === this.tailId) {
            this.tailId = prevId;
          }
          this.metrics.pointerUpdates += 1;
          this._freeNode(currId);
          deletedCount += 1;

          this._recordStep({
            phase: deleteAll && nextId ? 'in_progress' : 'complete',
            pointers: { ...(prevId ? { prev: prevId } : {}), ...(nextId ? { next: nextId } : {}) },
            cCodeOp: 'deleteVal',
            cLine: 10,
            explanation: `Deleted node ${curr.address} (${val}) and called free(). Total deleted: ${deletedCount}.`
          });

          if (!deleteAll) break;
          currId = nextId;
        } else {
          this._recordStep({
            phase: 'in_progress',
            pointers: { ...(prevId ? { prev: prevId } : {}), curr: currId },
            highlights: { [currId]: 'examined' },
            expression: `curr->data (${curr.data}) != ${val}`,
            explanation: `Node ${curr.address} (${curr.data}) does not match ${val}; advancing prev & curr.`
          });
          prevId = currId;
          currId = curr.nextId;
        }
      }

      if (deletedCount === 0) {
        this._recordStep({
          phase: 'complete',
          explanation: `Value ${val} was not found in the list. No nodes deleted.`
        });
        return this._endTrace({ ok: false, error: `Value ${val} not found in list.`, found: false });
      }

      if (deleteAll) {
        this._recordStep({
          phase: 'complete',
          explanation: `Finished deleting all occurrences of ${val} (${deletedCount} node(s) freed).`
        });
      }

      return this._endTrace({ ok: true, found: true, value: deletedCount });
    }

    reverseIterative() {
      this._beginTrace('Reverse SLL (Iterative 3-Pointer)');
      if (this.isEmpty() || this.headId === this.tailId) {
        this._recordStep({
          phase: 'complete',
          cCodeOp: 'reverseIter',
          cLine: 2,
          explanation: this.isEmpty() ? 'Empty list requires no reversal.' : 'Single-node list is unchanged when reversed.'
        });
        return this._endTrace({ ok: true });
      }

      const originalHeadId = this.headId;
      let prevId = null;
      let currId = this.headId;
      let nextId = null;

      this._recordStep({
        phase: 'in_progress',
        pointers: { prev: null, curr: currId, next: null },
        highlights: { [currId]: 'examined' },
        cCodeOp: 'reverseIter',
        cLine: 3,
        pseudocode: 'Node *prev = NULL, *curr = head, *next = NULL;',
        explanation: 'Initialize prev = NULL, curr = HEAD, next = NULL.',
        vars: { prev: 'NULL', curr: this.memory.getAddress(currId), next: 'NULL' }
      });

      while (currId !== null) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;

        // 1. Store next
        nextId = curr.nextId;
        this._recordStep({
          phase: 'in_progress',
          pointers: { prev: prevId, curr: currId, next: nextId },
          highlights: {
            ...(prevId ? { [prevId]: 'sorted' } : {}),
            [currId]: 'examined',
            ...(nextId ? { [nextId]: 'temp' } : {})
          },
          cCodeOp: 'reverseIter',
          cLine: 5,
          pseudocode: 'next = curr->next;',
          explanation: `Step 1: Save curr->next (${this.memory.getAddress(nextId)}) into next so the remaining list is not lost.`,
          vars: { prev: this.memory.getAddress(prevId), curr: curr.address, next: this.memory.getAddress(nextId) }
        });

        // 2. Reverse curr->next
        curr.nextId = prevId;
        this.metrics.pointerUpdates += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { prev: prevId, curr: currId, next: nextId },
          highlights: { [currId]: 'inserted', ...(prevId ? { [prevId]: 'sorted' } : {}), ...(nextId ? { [nextId]: 'temp' } : {}) },
          edgeHighlights: prevId ? [{ fromId: currId, toId: prevId, kind: 'next', state: 'new' }] : [],
          cCodeOp: 'reverseIter',
          cLine: 6,
          pseudocode: 'curr->next = prev;',
          explanation: `Step 2: Flip ${curr.address}->next to point backward to ${this.memory.getAddress(prevId)}.`,
          vars: { 'curr->next': this.memory.getAddress(prevId) }
        });

        // 3. Advance prev and curr
        prevId = currId;
        currId = nextId;
        this._recordStep({
          phase: 'in_progress',
          pointers: { prev: prevId, curr: currId, next: nextId },
          highlights: { [prevId]: 'sorted', ...(currId ? { [currId]: 'examined' } : {}) },
          cCodeOp: 'reverseIter',
          cLine: 8,
          pseudocode: 'prev = curr; curr = next;',
          explanation: `Step 3 & 4: Move prev to ${this.memory.getAddress(prevId)} and curr to ${this.memory.getAddress(currId)}.`,
          vars: { prev: this.memory.getAddress(prevId), curr: this.memory.getAddress(currId) }
        });
      }

      this.headId = prevId;
      this.tailId = originalHeadId;
      this.metrics.pointerUpdates += 2;

      this._recordStep({
        phase: 'complete',
        pointers: { prev: prevId },
        highlights: { [this.headId]: 'found' },
        cCodeOp: 'reverseIter',
        cLine: 10,
        pseudocode: 'tail = oldHead; head = prev;',
        explanation: `Loop finished (curr == NULL). Updated HEAD to ${this.memory.getAddress(this.headId)} and TAIL to ${this.memory.getAddress(this.tailId)}.`,
        vars: { head: this.memory.getAddress(this.headId), tail: this.memory.getAddress(this.tailId) }
      });

      return this._endTrace({ ok: true });
    }

    reverseRecursive() {
      this._beginTrace('Reverse SLL (Recursive)');
      if (this.isEmpty() || this.headId === this.tailId) {
        this._recordStep({
          phase: 'complete',
          cCodeOp: 'reverseRec',
          cLine: 2,
          explanation: 'Base case: empty or single-node list is already reversed.'
        });
        return this._endTrace({ ok: true });
      }

      const stack = [];
      const oldHead = this.headId;

      const recurse = (nodeId, depth) => {
        const node = this.nodes.get(nodeId);
        this.metrics.visited += 1;
        stack.push({
          fn: 'reverseRec',
          nodeId,
          nodeVal: node.data,
          args: `head=${node.address} (${node.data})`,
          locals: `next=${this.memory.getAddress(node.nextId)}`,
          returnVal: 'pending',
          depth
        });

        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: nodeId },
          highlights: { [nodeId]: 'examined' },
          recursionStack: stack,
          cCodeOp: 'reverseRec',
          cLine: 2,
          pseudocode: 'if (head == NULL || head->next == NULL) return head;',
          explanation: `Call reverseRec(${node.address}, val=${node.data}) at recursion depth ${depth}.`
        });

        if (node.nextId === null) {
          stack[stack.length - 1].returnVal = node.address;
          this._recordStep({
            phase: 'in_progress',
            pointers: { curr: nodeId },
            highlights: { [nodeId]: 'found' },
            recursionStack: stack,
            cCodeOp: 'reverseRec',
            cLine: 2,
            explanation: `Base case reached at TAIL ${node.address} (${node.data}). Returning it as new HEAD.`
          });
          stack.pop();
          return nodeId;
        }

        const newHeadId = recurse(node.nextId, depth + 1);
        const nextNode = this.nodes.get(node.nextId);
        nextNode.nextId = nodeId;
        node.nextId = null;
        this.metrics.pointerUpdates += 2;

        stack[stack.length - 1].returnVal = this.memory.getAddress(newHeadId);
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: nodeId, next: nextNode.id },
          highlights: { [nodeId]: 'inserted', [nextNode.id]: 'sorted' },
          edgeHighlights: [{ fromId: nextNode.id, toId: nodeId, kind: 'next', state: 'new' }],
          recursionStack: stack,
          cCodeOp: 'reverseRec',
          cLine: 5,
          pseudocode: 'head->next->next = head; head->next = NULL;',
          explanation: `Unwinding depth ${depth}: set ${nextNode.address}->next = ${node.address} and ${node.address}->next = NULL.`
        });

        stack.pop();
        return newHeadId;
      };

      const newHeadId = recurse(this.headId, 1);
      this.headId = newHeadId;
      this.tailId = oldHead;

      this._recordStep({
        phase: 'complete',
        highlights: { [this.headId]: 'found' },
        recursionStack: [],
        cCodeOp: 'reverseRec',
        cLine: 7,
        explanation: `Recursive reversal complete. HEAD = ${this.memory.getAddress(this.headId)}, TAIL = ${this.memory.getAddress(this.tailId)}.`
      });

      return this._endTrace({ ok: true });
    }
  }

  LLV.SinglyLinkedList = SinglyLinkedList;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SinglyLinkedList;
  }
})(typeof window !== 'undefined' ? window : globalThis);
