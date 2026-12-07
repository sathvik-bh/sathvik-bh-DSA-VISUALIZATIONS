/**
 * Shared Linked List Algorithms: Bubble Sort (Data Swap), Insertion Sort (Pointer Relinking),
 * Merge Sort (Split + Merge + Recursion Stack), Remove Duplicates, Palindrome Check, and Factory.
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || require('./linked-list-engine.js');
  const { BaseLinkedList } = LLV;

  LLV.createList = function createList(type, initialValues = []) {
    switch (type) {
      case 'SLL': return new LLV.SinglyLinkedList(initialValues);
      case 'DLL': return new LLV.DoublyLinkedList(initialValues);
      case 'CSLL': return new LLV.CircularSinglyLinkedList(initialValues);
      case 'CDLL': return new LLV.CircularDoublyLinkedList(initialValues);
      default: return new LLV.SinglyLinkedList(initialValues);
    }
  };

  /**
   * Helper to re-synchronize prev pointers & circular tail/head links after linear pointer manipulation.
   */
  function finalizeTopology(list) {
    if (!list.headId) {
      list.tailId = null;
      return;
    }
    const ordered = [];
    const seen = new Set();
    let currId = list.headId;
    while (currId !== null && !seen.has(currId) && list.nodes.has(currId)) {
      seen.add(currId);
      ordered.push(list.nodes.get(currId));
      currId = list.nodes.get(currId).nextId;
    }
    if (ordered.length === 0) {
      list.headId = null;
      list.tailId = null;
      return;
    }
    list.headId = ordered[0].id;
    list.tailId = ordered[ordered.length - 1].id;
    for (let i = 0; i < ordered.length; i++) {
      const n = ordered[i];
      n.nextId = i + 1 < ordered.length ? ordered[i + 1].id : (list.isCircular ? list.headId : null);
      if (list.hasPrev) {
        n.prevId = i > 0 ? ordered[i - 1].id : (list.isCircular ? list.tailId : null);
      }
    }
  }

  /**
   * Helper to temporarily linearize a circular list before recursive split/merge.
   */
  function breakCircularIfNeeded(list) {
    if (list.isCircular && list.tailId && list.nodes.has(list.tailId)) {
      list.nodes.get(list.tailId).nextId = null;
      if (list.hasPrev && list.headId && list.nodes.has(list.headId)) {
        list.nodes.get(list.headId).prevId = null;
      }
    }
  }

  Object.assign(BaseLinkedList.prototype, {
    /**
     * Bubble Sort using DATA SWAPPING (O(n^2) time, O(1) space).
     */
    sortBubble() {
      this._beginTrace('Bubble Sort (Data Swapping)');
      const ids = this.getOrderedIds();
      const n = ids.length;
      if (n <= 1) {
        this._recordStep({
          phase: 'complete',
          cCodeOp: 'bubbleSort',
          cLine: 2,
          explanation: 'List has 0 or 1 node; already sorted.'
        });
        return this._endTrace({ ok: true, swaps: 0 });
      }

      let swaps = 0;
      for (let pass = 0; pass < n - 1; pass++) {
        let swappedInPass = false;
        let currId = this.headId;
        for (let j = 0; j < n - 1 - pass; j++) {
          const curr = this.nodes.get(currId);
          const next = this.nodes.get(curr.nextId);
          this.metrics.visited += 2;
          this.metrics.comparisons += 1;

          const needSwap = curr.data > next.data;
          const hl = { [curr.id]: 'compared', [next.id]: 'compared' };
          // Mark sorted suffix
          const currentOrder = this.getOrderedIds();
          for (let s = n - pass; s < n; s++) {
            hl[currentOrder[s]] = 'sorted';
          }

          this._recordStep({
            phase: 'in_progress',
            pointers: { curr: curr.id, next: next.id },
            highlights: hl,
            cCodeOp: 'bubbleSort',
            cLine: 6,
            pseudocode: 'if (curr->data > curr->next->data) swap(curr->data, curr->next->data);',
            expression: `${curr.data} > ${next.data} -> ${needSwap ? 'SWAP DATA' : 'OK'}`,
            explanation: needSwap
              ? `Pass ${pass + 1}: ${curr.data} > ${next.data}. Swapping node data payloads (addresses stay unchanged).`
              : `Pass ${pass + 1}: ${curr.data} <= ${next.data}. Order is valid; advancing.`,
            vars: { pass: pass + 1, swaps, comparisons: this.metrics.comparisons }
          });

          if (needSwap) {
            const tmp = curr.data;
            curr.data = next.data;
            next.data = tmp;
            this.memory.updateData(curr.id, curr.data);
            this.memory.updateData(next.id, next.data);
            swaps += 1;
            swappedInPass = true;

            this._recordStep({
              phase: 'in_progress',
              pointers: { curr: curr.id, next: next.id },
              highlights: { ...hl, [curr.id]: 'inserted', [next.id]: 'inserted' },
              cCodeOp: 'bubbleSort',
              cLine: 8,
              explanation: `Swapped data -> ${curr.address} now holds ${curr.data}, ${next.address} holds ${next.data}.`,
              vars: { pass: pass + 1, swaps, comparisons: this.metrics.comparisons }
            });
          }

          currId = next.id;
        }
        if (!swappedInPass) break;
      }

      const finalHl = {};
      for (const id of this.getOrderedIds()) finalHl[id] = 'sorted';
      this._recordStep({
        phase: 'complete',
        highlights: finalHl,
        cCodeOp: 'bubbleSort',
        cLine: 13,
        explanation: `Bubble Sort finished with ${this.metrics.comparisons} comparison(s), ${swaps} data swap(s), and 0 pointer relinks.`
      });

      return this._endTrace({ ok: true, swaps });
    },

    /**
     * Insertion Sort using ACTUAL POINTER RELINKING (O(n^2) time, O(1) space).
     */
    sortInsertion() {
      this._beginTrace('Insertion Sort (Pointer Relinking)');
      const n = this.size();
      if (n <= 1) {
        this._recordStep({
          phase: 'complete',
          cCodeOp: 'insertionSort',
          cLine: 2,
          explanation: 'List has 0 or 1 node; already sorted.'
        });
        return this._endTrace({ ok: true });
      }

      breakCircularIfNeeded(this);

      let sortedHeadId = null;
      let currId = this.headId;

      while (currId !== null) {
        const curr = this.nodes.get(currId);
        const nextUnsortedId = curr.nextId;
        this.metrics.visited += 1;

        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId, next: nextUnsortedId, ...(sortedHeadId ? { sorted: sortedHeadId } : {}) },
          highlights: { [currId]: 'examined' },
          cCodeOp: 'insertionSort',
          cLine: 5,
          pseudocode: 'next = curr->next; insert curr into sorted sublist by relinking pointers;',
          explanation: `Extracting node ${curr.address} (${curr.data}) to relink into sorted prefix.`
        });

        if (sortedHeadId === null || this.nodes.get(sortedHeadId).data >= curr.data) {
          if (sortedHeadId !== null) this.metrics.comparisons += 1;
          curr.nextId = sortedHeadId;
          sortedHeadId = currId;
          this.metrics.pointerUpdates += 1;
        } else {
          this.metrics.comparisons += 1;
          let searchId = sortedHeadId;
          while (this.nodes.get(searchId).nextId !== null &&
                 this.nodes.get(this.nodes.get(searchId).nextId).data < curr.data) {
            this.metrics.comparisons += 1;
            this.metrics.visited += 1;
            searchId = this.nodes.get(searchId).nextId;
          }
          const searchNode = this.nodes.get(searchId);
          curr.nextId = searchNode.nextId;
          searchNode.nextId = currId;
          this.metrics.pointerUpdates += 2;
        }

        // Temporarily attach remaining unsorted tail to sortedHead so renderer displays full connected state safely
        let tailSorted = sortedHeadId;
        while (this.nodes.get(tailSorted).nextId !== null) {
          tailSorted = this.nodes.get(tailSorted).nextId;
        }
        this.nodes.get(tailSorted).nextId = nextUnsortedId;
        this.headId = sortedHeadId;

        const hl = {};
        let scan = sortedHeadId;
        while (scan !== nextUnsortedId && scan !== null) {
          hl[scan] = 'sorted';
          scan = this.nodes.get(scan).nextId;
        }
        hl[currId] = 'inserted';

        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId, ...(nextUnsortedId ? { next: nextUnsortedId } : {}) },
          highlights: hl,
          cCodeOp: 'insertionSort',
          cLine: 11,
          explanation: `Relinked ${curr.address} (${curr.data}) into sorted position via pointer reassignment.`
        });

        // Detach unsorted portion before next iteration
        this.nodes.get(tailSorted).nextId = null;
        currId = nextUnsortedId;
      }

      this.headId = sortedHeadId;
      finalizeTopology(this);

      const finalHl = {};
      for (const id of this.getOrderedIds()) finalHl[id] = 'sorted';
      this._recordStep({
        phase: 'complete',
        highlights: finalHl,
        cCodeOp: 'insertionSort',
        cLine: 15,
        explanation: `Insertion Sort complete via pointer relinking (${this.metrics.pointerUpdates} pointer updates, ${this.metrics.comparisons} comparisons).`
      });

      return this._endTrace({ ok: true });
    },

    /**
     * Top-Down Merge Sort with slow/fast split, recursive merge, and recursion stack tracking.
     * Time: O(n log n), Auxiliary Stack Space: O(log n).
     */
    sortMerge() {
      this._beginTrace('Merge Sort (Split & Merge, O(n log n))');
      const n = this.size();
      if (n <= 1) {
        this._recordStep({
          phase: 'complete',
          cCodeOp: 'mergeSort',
          cLine: 2,
          explanation: 'List has 0 or 1 node; already sorted.'
        });
        return this._endTrace({ ok: true });
      }

      breakCircularIfNeeded(this);
      const stack = [];

      const getSubValues = (hId) => {
        const vals = [];
        let c = hId;
        while (c !== null) {
          vals.push(this.nodes.get(c).data);
          c = this.nodes.get(c).nextId;
        }
        return vals;
      };

      const splitList = (hId) => {
        let slow = hId;
        let fast = this.nodes.get(hId).nextId;
        while (fast !== null && this.nodes.get(fast).nextId !== null) {
          slow = this.nodes.get(slow).nextId;
          fast = this.nodes.get(this.nodes.get(fast).nextId).nextId;
          this.metrics.visited += 2;
        }
        const rightHead = this.nodes.get(slow).nextId;
        this.nodes.get(slow).nextId = null;
        this.metrics.pointerUpdates += 1;
        return { left: hId, right: rightHead, midId: slow };
      };

      const mergeTwo = (aId, bId) => {
        const dummy = { nextId: null };
        let tail = dummy;
        while (aId !== null && bId !== null) {
          const a = this.nodes.get(aId);
          const b = this.nodes.get(bId);
          this.metrics.comparisons += 1;
          this.metrics.visited += 2;
          if (a.data <= b.data) {
            tail.nextId = aId;
            aId = a.nextId;
          } else {
            tail.nextId = bId;
            bId = b.nextId;
          }
          tail = this.nodes.get(tail.nextId);
          this.metrics.pointerUpdates += 1;
        }
        tail.nextId = aId !== null ? aId : bId;
        this.metrics.pointerUpdates += 1;
        return dummy.nextId;
      };

      const mergeSortRec = (hId, depth) => {
        if (hId === null || this.nodes.get(hId).nextId === null) {
          return hId;
        }
        const subVals = getSubValues(hId);
        stack.push({
          fn: 'mergeSort',
          nodeId: hId,
          nodeVal: this.nodes.get(hId).data,
          args: `[${subVals.join(', ')}]`,
          locals: `len=${subVals.length}`,
          returnVal: 'sorting...',
          depth
        });

        const { left, right, midId } = splitList(hId);
        const leftVals = getSubValues(left);
        const rightVals = getSubValues(right);

        // Temporarily link left->right while recording split snapshot so full list stays visible
        let tempTail = left;
        while (this.nodes.get(tempTail).nextId !== null) tempTail = this.nodes.get(tempTail).nextId;
        this.nodes.get(tempTail).nextId = right;
        this.headId = left;

        this._recordStep({
          phase: 'in_progress',
          pointers: { slow: midId, right },
          highlights: { [midId]: 'slow', [right]: 'fast' },
          recursionStack: stack,
          cCodeOp: 'mergeSort',
          cLine: 5,
          pseudocode: 'mid = getMiddle(head); right = mid->next; mid->next = NULL;',
          explanation: `Depth ${depth}: Split [${subVals.join(', ')}] into Left [${leftVals.join(', ')}] and Right [${rightVals.join(', ')}].`
        });

        // Restore split boundary before recursing
        this.nodes.get(midId).nextId = null;

        const sortedLeft = mergeSortRec(left, depth + 1);
        const sortedRight = mergeSortRec(right, depth + 1);
        const merged = mergeTwo(sortedLeft, sortedRight);

        this.headId = merged;
        const mergedVals = getSubValues(merged);
        stack[stack.length - 1].returnVal = `[${mergedVals.join(', ')}]`;

        const hl = {};
        let c = merged;
        while (c !== null) {
          hl[c] = 'sorted';
          c = this.nodes.get(c).nextId;
        }

        this._recordStep({
          phase: 'in_progress',
          pointers: { head: merged },
          highlights: hl,
          recursionStack: stack,
          cCodeOp: 'mergeSort',
          cLine: 9,
          pseudocode: 'return sortedMerge(left, right);',
          explanation: `Depth ${depth}: Merged sorted halves into [${mergedVals.join(', ')}].`
        });

        stack.pop();
        return merged;
      };

      const finalHead = mergeSortRec(this.headId, 1);
      this.headId = finalHead;
      finalizeTopology(this);

      const finalHl = {};
      for (const id of this.getOrderedIds()) finalHl[id] = 'sorted';
      this._recordStep({
        phase: 'complete',
        highlights: finalHl,
        recursionStack: [],
        cCodeOp: 'mergeSort',
        cLine: 11,
        explanation: `Merge Sort complete! ${this.metrics.comparisons} comparisons, ${this.metrics.pointerUpdates} pointer updates.`
      });

      return this._endTrace({ ok: true });
    },

    /**
     * Remove duplicate values (keeps first occurrence, frees duplicates). Works on any list type.
     */
    removeDuplicates() {
      this._beginTrace('Remove Duplicate Values');
      if (this.size() <= 1) {
        this._recordStep({ phase: 'complete', explanation: '0 or 1 node: no duplicates possible.' });
        return this._endTrace({ ok: true, value: 0 });
      }

      const seenValues = new Set();
      let removed = 0;
      const ordered = this.getOrderedIds();

      for (const id of ordered) {
        if (!this.nodes.has(id)) continue;
        const node = this.nodes.get(id);
        this.metrics.visited += 1;
        this.metrics.comparisons += 1;

        if (seenValues.has(node.data)) {
          this._recordStep({
            phase: 'in_progress',
            pointers: { curr: id },
            highlights: { [id]: 'deleted' },
            expression: `${node.data} already in seen set`,
            explanation: `Duplicate value ${node.data} at ${node.address} detected. Unlinking and calling free().`
          });

          // Remove node id safely from current chain
          const currentIds = this.getOrderedIds();
          const idx = currentIds.indexOf(id);
          const prevId = idx > 0 ? currentIds[idx - 1] : null;
          const nextId = idx + 1 < currentIds.length ? currentIds[idx + 1] : null;

          if (prevId) {
            this.nodes.get(prevId).nextId = nextId;
          } else {
            this.headId = nextId;
          }
          if (this.hasPrev && nextId) {
            this.nodes.get(nextId).prevId = prevId;
          }
          this.metrics.pointerUpdates += 1;
          this._freeNode(id);
          finalizeTopology(this);
          removed += 1;
        } else {
          seenValues.add(node.data);
          this._recordStep({
            phase: 'in_progress',
            pointers: { curr: id },
            highlights: { [id]: 'found' },
            explanation: `Value ${node.data} at ${node.address} is unique so far; keeping node.`
          });
        }
      }

      finalizeTopology(this);
      this._recordStep({
        phase: 'complete',
        explanation: removed > 0
          ? `Removed ${removed} duplicate node(s) and freed their memory.`
          : 'No duplicate values found.'
      });

      return this._endTrace({ ok: true, value: removed });
    },

    /**
     * Checks if linear list (SLL/DLL) is a palindrome by reversing the 2nd half, comparing, and restoring!
     */
    checkPalindrome() {
      if (this.isCircular) {
        return { ok: false, error: 'Palindrome check runs on linear SLL or DLL.', steps: [] };
      }
      this._beginTrace('Palindrome Check (Fast/Slow + Restore)');
      const n = this.size();
      if (n <= 1) {
        this._recordStep({
          phase: 'complete',
          highlights: this.headId ? { [this.headId]: 'found' } : {},
          cCodeOp: 'isPalindrome',
          cLine: 2,
          explanation: `List of length ${n} is trivially a palindrome.`
        });
        return this._endTrace({ ok: true, found: true });
      }

      // Step 1: Find middle using slow & fast
      let slowId = this.headId;
      let fastId = this.headId;
      while (fastId !== null && this.nodes.get(fastId).nextId !== null &&
             this.nodes.get(this.nodes.get(fastId).nextId).nextId !== null) {
        slowId = this.nodes.get(slowId).nextId;
        fastId = this.nodes.get(this.nodes.get(fastId).nextId).nextId;
        this.metrics.visited += 2;
      }

      const firstHalfEnd = this.nodes.get(slowId);
      const secondHalfHeadId = firstHalfEnd.nextId;

      this._recordStep({
        phase: 'in_progress',
        pointers: { slow: slowId, temp: secondHalfHeadId },
        highlights: { [slowId]: 'slow', [secondHalfHeadId]: 'temp' },
        cCodeOp: 'isPalindrome',
        cLine: 5,
        pseudocode: 'find middle (slow); secondHalf = slow->next;',
        explanation: `Middle located at ${firstHalfEnd.address} (${firstHalfEnd.data}). Reversing second half starting at ${this.memory.getAddress(secondHalfHeadId)}.`
      });

      const reverseSublist = (startId) => {
        let prev = null;
        let curr = startId;
        while (curr !== null) {
          const node = this.nodes.get(curr);
          const nxt = node.nextId;
          node.nextId = prev;
          this.metrics.pointerUpdates += 1;
          prev = curr;
          curr = nxt;
        }
        return prev;
      };

      const revHeadId = reverseSublist(secondHalfHeadId);
      firstHalfEnd.nextId = revHeadId;
      if (this.hasPrev) finalizeTopology(this);

      this._recordStep({
        phase: 'in_progress',
        pointers: { slow: this.headId, fast: revHeadId },
        highlights: { [this.headId]: 'slow', [revHeadId]: 'fast' },
        cCodeOp: 'isPalindrome',
        cLine: 8,
        explanation: `Temporarily reversed second half. Comparing front half against reversed second half.`
      });

      let p1 = this.headId;
      let p2 = revHeadId;
      let isPal = true;
      while (p2 !== null) {
        const n1 = this.nodes.get(p1);
        const n2 = this.nodes.get(p2);
        this.metrics.visited += 2;
        this.metrics.comparisons += 1;
        const eq = n1.data === n2.data;
        if (!eq) isPal = false;

        this._recordStep({
          phase: 'in_progress',
          pointers: { p1, p2 },
          highlights: { [p1]: eq ? 'found' : 'deleted', [p2]: eq ? 'found' : 'deleted' },
          expression: `${n1.data} ${eq ? '==' : '!='} ${n2.data}`,
          explanation: eq
            ? `Matched ${n1.data} == ${n2.data}. Advancing both pointers.`
            : `Mismatch ${n1.data} != ${n2.data}. List is NOT a palindrome.`
        });

        if (!eq) break;
        p1 = n1.nextId;
        p2 = n2.nextId;
      }

      // Restore second half so original list is preserved!
      const restoredSecondHead = reverseSublist(revHeadId);
      firstHalfEnd.nextId = restoredSecondHead;
      finalizeTopology(this);

      this._recordStep({
        phase: 'complete',
        highlights: {},
        cCodeOp: 'isPalindrome',
        cLine: 14,
        pseudocode: 'reverseSecondHalf(revHead); // restore original list!',
        explanation: `Restored original list order. Result: ${isPal ? 'PALINDROME (true)' : 'NOT A PALINDROME (false)'}.`
      });

      return this._endTrace({ ok: true, found: isPal });
    }
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LLV;
  }
})(typeof window !== 'undefined' ? window : globalThis);
