/**
 * linked-lists.js
 * Pure pointer-based implementations of all four Linked List types
 * plus deterministic step-snapshot generation for playback animation.
 *
 * No DOM dependencies.
 */

'use strict';

(function (global) {
  let _nextNodeId = 1;
  let _nextAddrOffset = 0x100;

  function allocateAddress() {
    const addr = '0x' + _nextAddrOffset.toString(16).toUpperCase();
    _nextAddrOffset += 4;
    return addr;
  }

  class ListNode {
    constructor(data) {
      this.id = _nextNodeId++;
      this.addr = allocateAddress();
      this.data = data;
      this.next = null;
      this.prev = null;
    }
  }

  /**
   * Shared base utilities for walking & snapshotting real pointer graphs.
   */
  class BaseLinkedList {
    constructor(type, isDoubly, isCircular) {
      this.type = type;
      this.isDoubly = isDoubly;
      this.isCircular = isCircular;
      this.head = null;
      this.tail = null;
      this.size = 0;
    }

    isEmpty() {
      return this.size === 0;
    }

    /**
     * Walks actual node pointers safely (guards against loops via visited Set).
     */
    toNodeArray() {
      const result = [];
      const seen = new Set();
      let curr = this.head;
      while (curr && !seen.has(curr.id) && result.length <= this.size + 2) {
        seen.add(curr.id);
        result.push(curr);
        curr = curr.next;
      }
      return result;
    }

    toArray() {
      return this.toNodeArray().map((n) => n.data);
    }

    getNodeAt(pos) {
      if (pos < 0 || pos >= this.size) return null;
      let curr = this.head;
      for (let i = 0; i < pos; i++) {
        curr = curr.next;
      }
      return curr;
    }

    /**
     * Verifies structural and pointer invariants for the current list type.
     */
    verifyInvariants() {
      if (this.size === 0) {
        if (this.head !== null || this.tail !== null) {
          throw new Error('Invariant failed: empty list must have head=null and tail=null');
        }
        return true;
      }
      if (!this.head || !this.tail) {
        throw new Error('Invariant failed: non-empty list missing head or tail');
      }

      const nodes = this.toNodeArray();
      if (nodes.length !== this.size) {
        throw new Error(`Invariant failed: traversed ${nodes.length} nodes, expected ${this.size}`);
      }
      if (nodes[0] !== this.head) {
        throw new Error('Invariant failed: first node is not head');
      }
      if (nodes[nodes.length - 1] !== this.tail) {
        throw new Error('Invariant failed: last node is not tail');
      }

      for (let i = 0; i < nodes.length; i++) {
        const curr = nodes[i];
        const expectedNext = i < nodes.length - 1 ? nodes[i + 1] : (this.isCircular ? this.head : null);
        if (curr.next !== expectedNext) {
          throw new Error(`Invariant failed: node ${curr.addr} next pointer mismatch`);
        }
        if (this.isDoubly) {
          const expectedPrev = i > 0 ? nodes[i - 1] : (this.isCircular ? this.tail : null);
          if (curr.prev !== expectedPrev) {
            throw new Error(`Invariant failed: node ${curr.addr} prev pointer mismatch`);
          }
        }
      }
      return true;
    }

    /**
     * Serializes a node into an immutable plain object for UI snapshots.
     */
    static serializeNode(node, overrides = {}) {
      if (!node) return null;
      const nextNode = overrides.next !== undefined ? overrides.next : node.next;
      const prevNode = overrides.prev !== undefined ? overrides.prev : node.prev;
      return {
        id: node.id,
        addr: node.addr,
        data: node.data,
        nextId: nextNode ? nextNode.id : null,
        nextAddr: nextNode ? nextNode.addr : null,
        prevId: prevNode ? prevNode.id : null,
        prevAddr: prevNode ? prevNode.addr : null,
      };
    }

    /**
     * Captures a full visual snapshot of the current list state.
     * Supports optional per-node pointer overrides (used during intermediate rewiring steps).
     */
    snapshot(opts = {}) {
      const order = opts.nodeOrder || this.toNodeArray();
      const pointerOverrides = opts.pointerOverrides || new Map();

      const nodes = order.map((node) =>
        BaseLinkedList.serializeNode(node, pointerOverrides.get(node.id) || {})
      );

      const headNode = opts.headOverride !== undefined ? opts.headOverride : this.head;
      const tailNode = opts.tailOverride !== undefined ? opts.tailOverride : this.tail;

      return {
        type: this.type,
        isDoubly: this.isDoubly,
        isCircular: this.isCircular,
        size: opts.sizeOverride !== undefined ? opts.sizeOverride : order.length,
        headId: headNode ? headNode.id : null,
        headAddr: headNode ? headNode.addr : null,
        headData: headNode ? headNode.data : null,
        tailId: tailNode ? tailNode.id : null,
        tailAddr: tailNode ? tailNode.addr : null,
        tailData: tailNode ? tailNode.data : null,
        nodes,
        floatingNode: opts.floatingNode || null,
        activeIds: opts.activeIds || [],
        visitedIds: opts.visitedIds || [],
        foundId: opts.foundId || null,
        deletingId: opts.deletingId || null,
        freshId: opts.freshId || null,
        changedPointers: opts.changedPointers || [],
        codeHighlights: opts.codeHighlights || [],
        explanation: opts.explanation || null,
      };
    }

    /**
     * Deep-clones the current list's data & structure (preserving node IDs/addresses when requested
     * or recreating cleanly for Reset).
     */
    cloneState() {
      return this.toNodeArray().map((n) => ({ id: n.id, addr: n.addr, data: n.data }));
    }

    restoreFromState(savedNodes) {
      this.head = null;
      this.tail = null;
      this.size = 0;
      let prevNode = null;
      for (const item of savedNodes) {
        const node = new ListNode(item.data);
        node.id = item.id;
        node.addr = item.addr;
        if (!this.head) {
          this.head = node;
        } else {
          prevNode.next = node;
          if (this.isDoubly) node.prev = prevNode;
        }
        prevNode = node;
        this.tail = node;
        this.size++;
      }
      if (this.isCircular && this.size > 0) {
        this.tail.next = this.head;
        if (this.isDoubly) this.head.prev = this.tail;
      }
      this.verifyInvariants();
    }

    clear() {
      const hadNodes = this.size > 0;
      const beforeNodes = this.toNodeArray();
      const steps = [];

      if (!hadNodes) {
        steps.push(
          this.snapshot({
            codeHighlights: [0, 1],
            explanation: {
              operation: 'Clear List',
              affectedNode: 'None (List is already empty)',
              pointerChanges: ['HEAD = NULL', 'TAIL = NULL'],
              reason: 'There are no allocated nodes to free.',
              beginnerReason: 'The list is already empty! Think of an empty train track with no train cars on it.',
              result: 'List remains empty (length 0).',
            },
          })
        );
        return { steps, summary: 'List is already empty' };
      }

      steps.push(
        this.snapshot({
          deletingId: beforeNodes[0].id,
          activeIds: beforeNodes.map((n) => n.id),
          codeHighlights: [1, 2, 3, 4],
          explanation: {
            operation: 'Clear List',
            affectedNode: `All ${this.size} node(s)`,
            pointerChanges: ['Walk from HEAD freeing each node', 'HEAD = NULL', 'TAIL = NULL'],
            reason: 'In C, every dynamically allocated node must be freed with free() before resetting HEAD and TAIL to NULL to prevent memory leaks.',
            beginnerReason: 'We remove every node one by one and clean up its memory, leaving both HEAD and TAIL pointing to nothing (NULL).',
            result: 'Preparing to free all nodes...',
          },
        })
      );

      this.head = null;
      this.tail = null;
      this.size = 0;
      this.verifyInvariants();

      steps.push(
        this.snapshot({
          codeHighlights: [6, 7],
          explanation: {
            operation: 'Clear List',
            affectedNode: `${beforeNodes.length} node(s) freed`,
            pointerChanges: ['HEAD ← NULL', 'TAIL ← NULL'],
            reason: 'Setting HEAD and TAIL to NULL guarantees no dangling pointers remain after freeing memory.',
            beginnerReason: 'All nodes are gone and the list is completely empty again!',
            result: 'List cleared (length = 0).',
          },
        })
      );

      return { steps, summary: `Cleared ${beforeNodes.length} node(s)` };
    }

    // ---------------------------------------------------------
    // Core Operations (generate steps + perform real mutation)
    // ---------------------------------------------------------

    insertAtBeginning(value) {
      const steps = [];
      const newNode = new ListNode(value);
      const oldHead = this.head;
      const oldTail = this.tail;

      // Step 1: Allocate new node
      steps.push(
        this.snapshot({
          floatingNode: BaseLinkedList.serializeNode(newNode),
          codeHighlights: [0, 1],
          explanation: {
            operation: 'Insert at Beginning',
            affectedNode: `New node (${value}) at ${newNode.addr}`,
            pointerChanges: [`malloc() → ${newNode.addr}`, `newNode->data = ${value}`],
            reason: 'First, allocate memory for the new node and store its data before touching existing list pointers.',
            beginnerReason: `We create a brand-new box holding ${value} before hooking it up to the front of the list.`,
            result: `Created standalone node ${newNode.addr} (${value}).`,
          },
        })
      );

      if (this.size === 0) {
        // Empty list insertion
        this.head = newNode;
        this.tail = newNode;
        if (this.isCircular) {
          newNode.next = newNode;
          if (this.isDoubly) newNode.prev = newNode;
        }
        this.size = 1;
        this.verifyInvariants();

        const ptrChanges = [`HEAD = ${newNode.addr}`, `TAIL = ${newNode.addr}`];
        if (this.isCircular) {
          ptrChanges.push(`newNode->next = ${newNode.addr} (points to itself)`);
          if (this.isDoubly) ptrChanges.push(`newNode->prev = ${newNode.addr} (points to itself)`);
        } else {
          ptrChanges.push('newNode->next = NULL');
          if (this.isDoubly) ptrChanges.push('newNode->prev = NULL');
        }

        steps.push(
          this.snapshot({
            freshId: newNode.id,
            activeIds: [newNode.id],
            changedPointers: [
              { fromId: null, toId: newNode.id, kind: 'head', label: 'HEAD' },
              { fromId: null, toId: newNode.id, kind: 'tail', label: 'TAIL' },
              ...(this.isCircular ? [{ fromId: newNode.id, toId: newNode.id, kind: 'next', label: 'self-next' }] : []),
              ...(this.isCircular && this.isDoubly ? [{ fromId: newNode.id, toId: newNode.id, kind: 'prev', label: 'self-prev' }] : []),
            ],
            codeHighlights: this.isCircular ? [2, 3, 4, 5] : [2, 3, 4],
            explanation: {
              operation: 'Insert at Beginning (Empty List)',
              affectedNode: `${newNode.addr} (${value})`,
              pointerChanges: ptrChanges,
              reason: this.isCircular
                ? 'In a circular list with 1 node, the single node is both HEAD and TAIL, and its pointers loop back to itself instead of NULL.'
                : 'When inserting into an empty list, the single new node becomes both HEAD and TAIL.',
              beginnerReason: this.isCircular
                ? `Since the list was empty, ${value} becomes both the start (HEAD) and end (TAIL), and loops right back to itself!`
                : `Since the list was empty, ${value} becomes both the first node (HEAD) and the last node (TAIL).`,
              result: `Inserted ${value} at beginning. Length is now 1.`,
            },
          })
        );
        return { steps, summary: `Inserted ${value} at beginning (empty list)` };
      }

      // Non-empty list: Step 2 - point newNode->next to oldHead (and newNode->prev)
      const step2Float = BaseLinkedList.serializeNode(newNode, {
        next: oldHead,
        prev: this.isDoubly && this.isCircular ? oldTail : null,
      });

      const step2Ptrs = [`newNode->next = HEAD (${oldHead.addr})`];
      if (this.isDoubly) {
        step2Ptrs.push(
          this.isCircular
            ? `newNode->prev = TAIL (${oldTail.addr})`
            : 'newNode->prev = NULL'
        );
      }

      steps.push(
        this.snapshot({
          floatingNode: step2Float,
          activeIds: [oldHead.id],
          changedPointers: [{ fromId: newNode.id, toId: oldHead.id, kind: 'next', label: 'new->next' }],
          codeHighlights: this.isDoubly ? [2, 3] : [2],
          explanation: {
            operation: 'Insert at Beginning',
            affectedNode: `New node ${newNode.addr} → old HEAD ${oldHead.addr}`,
            pointerChanges: step2Ptrs,
            reason: 'We MUST connect newNode->next to the current HEAD BEFORE moving HEAD, otherwise we would lose access to the rest of the list.',
            beginnerReason: `Before making ${value} the new leader, it grabs onto the old leader (${oldHead.data}) so the rest of the chain doesn't drift away!`,
            result: `newNode->next now points to ${oldHead.addr} (${oldHead.data}).`,
          },
        })
      );

      // Step 3 (if Doubly): update oldHead->prev = newNode
      if (this.isDoubly) {
        const overrides = new Map();
        overrides.set(oldHead.id, { prev: newNode });
        steps.push(
          this.snapshot({
            floatingNode: step2Float,
            pointerOverrides: overrides,
            activeIds: [oldHead.id],
            changedPointers: [{ fromId: oldHead.id, toId: newNode.id, kind: 'prev', label: 'head->prev' }],
            codeHighlights: [4],
            explanation: {
              operation: 'Insert at Beginning',
              affectedNode: `Old HEAD ${oldHead.addr} (${oldHead.data})`,
              pointerChanges: [`oldHead->prev = newNode (${newNode.addr})`],
              reason: 'In a doubly linked list, every forward next link must have a matching backward prev link.',
              beginnerReason: `Since it's a two-way (Doubly) list, ${oldHead.data} also needs to point backward to the new node ${value}.`,
              result: `${oldHead.addr}->prev now points back to ${newNode.addr}.`,
            },
          })
        );
      }

      // Apply actual pointer updates
      newNode.next = oldHead;
      if (this.isDoubly) {
        newNode.prev = this.isCircular ? oldTail : null;
        oldHead.prev = newNode;
      }
      this.head = newNode;
      if (this.isCircular) {
        this.tail.next = this.head;
      }
      this.size++;
      this.verifyInvariants();

      // Step 4: Move HEAD (and update circular tail->next if circular)
      const finalChanges = [
        { fromId: null, toId: newNode.id, kind: 'head', label: 'HEAD' },
        { fromId: newNode.id, toId: oldHead.id, kind: 'next', label: 'next' },
      ];
      const finalPtrTexts = [`HEAD = ${newNode.addr}`];
      if (this.isDoubly) finalChanges.push({ fromId: oldHead.id, toId: newNode.id, kind: 'prev', label: 'prev' });
      if (this.isCircular) {
        finalPtrTexts.push(`TAIL->next = HEAD (${newNode.addr})`);
        finalChanges.push({ fromId: this.tail.id, toId: this.head.id, kind: 'next', label: 'circular' });
        if (this.isDoubly) {
          finalChanges.push({ fromId: this.head.id, toId: this.tail.id, kind: 'prev', label: 'circular' });
        }
      }

      steps.push(
        this.snapshot({
          freshId: newNode.id,
          activeIds: [newNode.id],
          changedPointers: finalChanges,
          codeHighlights: this.isCircular ? [4, 5, 6] : [3, 4],
          explanation: {
            operation: 'Insert at Beginning',
            affectedNode: `${newNode.addr} (${value}) is now HEAD`,
            pointerChanges: finalPtrTexts,
            reason: this.isCircular
              ? 'Updating HEAD makes newNode the first node, and updating TAIL->next keeps the circular loop closed.'
              : 'Updating HEAD makes newNode the official entry point of the linked list.',
            beginnerReason: this.isCircular
              ? `Now HEAD moves to ${value}, and the last node (${this.tail.data}) updates its loop arrow to point to ${value}!`
              : `Now HEAD moves to ${value}. The new node is officially at the front of the list!`,
            result: `Inserted ${value} at index 0. Length is now ${this.size}.`,
          },
        })
      );

      return { steps, summary: `Inserted ${value} at beginning (HEAD = ${newNode.addr})` };
    }

    insertAtEnd(value) {
      if (this.size === 0) {
        return this.insertAtBeginning(value);
      }

      const steps = [];
      const newNode = new ListNode(value);
      const oldTail = this.tail;
      const head = this.head;

      // Step 1: Allocate new node
      steps.push(
        this.snapshot({
          floatingNode: BaseLinkedList.serializeNode(newNode),
          codeHighlights: [0, 1],
          explanation: {
            operation: 'Insert at End',
            affectedNode: `New node (${value}) at ${newNode.addr}`,
            pointerChanges: [`malloc() → ${newNode.addr}`, `newNode->data = ${value}`],
            reason: 'Allocate a new node in memory before attaching it after TAIL.',
            beginnerReason: `We create a new box holding ${value} that will be attached to the very end of the list.`,
            result: `Created standalone node ${newNode.addr} (${value}).`,
          },
        })
      );

      // Step 2: Set newNode->next (NULL or HEAD) and newNode->prev (TAIL)
      const step2Float = BaseLinkedList.serializeNode(newNode, {
        next: this.isCircular ? head : null,
        prev: this.isDoubly ? oldTail : null,
      });

      const ptrList = [
        this.isCircular
          ? `newNode->next = HEAD (${head.addr})`
          : 'newNode->next = NULL',
      ];
      if (this.isDoubly) ptrList.push(`newNode->prev = TAIL (${oldTail.addr})`);

      steps.push(
        this.snapshot({
          floatingNode: step2Float,
          activeIds: [oldTail.id],
          changedPointers: this.isCircular
            ? [{ fromId: newNode.id, toId: head.id, kind: 'next', label: 'circular' }]
            : [],
          codeHighlights: [2, 3],
          explanation: {
            operation: 'Insert at End',
            affectedNode: `New node ${newNode.addr} & TAIL ${oldTail.addr}`,
            pointerChanges: ptrList,
            reason: this.isCircular
              ? 'Because this is a circular list, the new last node must point forward to HEAD rather than NULL.'
              : 'The new last node must terminate with next = NULL.',
            beginnerReason: this.isCircular
              ? `Because ${value} will be the new last node in a circle, its next arrow points back to HEAD (${head.data}).`
              : `Because ${value} will be the last node, its next arrow points to NULL (nothing after it).`,
            result: `Configured outgoing pointers of ${newNode.addr}.`,
          },
        })
      );

      // Apply real mutation
      newNode.next = this.isCircular ? head : null;
      if (this.isDoubly) newNode.prev = oldTail;
      oldTail.next = newNode;
      this.tail = newNode;
      if (this.isCircular && this.isDoubly) {
        head.prev = this.tail;
      }
      this.size++;
      this.verifyInvariants();

      // Step 3: Link oldTail->next = newNode and move TAIL
      const finalChanges = [
        { fromId: oldTail.id, toId: newNode.id, kind: 'next', label: 'tail->next' },
        { fromId: null, toId: newNode.id, kind: 'tail', label: 'TAIL' },
      ];
      const finalPtrs = [`oldTail->next = ${newNode.addr}`, `TAIL = ${newNode.addr}`];
      if (this.isDoubly) {
        finalChanges.push({ fromId: newNode.id, toId: oldTail.id, kind: 'prev', label: 'prev' });
      }
      if (this.isCircular) {
        finalChanges.push({ fromId: newNode.id, toId: head.id, kind: 'next', label: 'circular' });
        if (this.isDoubly) {
          finalPtrs.push(`HEAD->prev = ${newNode.addr}`);
          finalChanges.push({ fromId: head.id, toId: newNode.id, kind: 'prev', label: 'circular' });
        }
      }

      steps.push(
        this.snapshot({
          freshId: newNode.id,
          activeIds: [newNode.id],
          changedPointers: finalChanges,
          codeHighlights: [4, 5, 6],
          explanation: {
            operation: 'Insert at End',
            affectedNode: `Old TAIL ${oldTail.addr} → New TAIL ${newNode.addr}`,
            pointerChanges: finalPtrs,
            reason: 'Connecting oldTail->next attaches the new node, and advancing TAIL keeps end-insertions O(1).',
            beginnerReason: `The old end node (${oldTail.data}) grabs onto ${value}, and the TAIL badge moves to ${value}.`,
            result: `Inserted ${value} at end (index ${this.size - 1}). Length is now ${this.size}.`,
          },
        })
      );

      return { steps, summary: `Inserted ${value} at end (index ${this.size - 1})` };
    }

    insertAtPosition(value, pos) {
      if (!Number.isInteger(pos) || pos < 0 || pos > this.size) {
        throw new Error(`Invalid position ${pos}. Valid range: 0 to ${this.size}.`);
      }
      if (pos === 0) return this.insertAtBeginning(value);
      if (pos === this.size) return this.insertAtEnd(value);

      const steps = [];
      const newNode = new ListNode(value);

      // Step 1: Allocate new node
      steps.push(
        this.snapshot({
          floatingNode: BaseLinkedList.serializeNode(newNode),
          codeHighlights: [0, 1],
          explanation: {
            operation: `Insert at Position ${pos}`,
            affectedNode: `New node (${value}) at ${newNode.addr}`,
            pointerChanges: [`malloc() → ${newNode.addr}`],
            reason: `Allocate the new node first, then walk from HEAD to position ${pos - 1}.`,
            beginnerReason: `First we create the new box with ${value}. Next, we'll walk to spot #${pos - 1} to slip it in!`,
            result: `Allocated ${newNode.addr}.`,
          },
        })
      );

      // Step 2..pos: Walk to node at index pos - 1
      let temp = this.head;
      const visited = [];
      for (let i = 0; i < pos; i++) {
        steps.push(
          this.snapshot({
            floatingNode: BaseLinkedList.serializeNode(newNode),
            activeIds: [temp.id],
            visitedIds: [...visited],
            codeHighlights: [3, 4],
            explanation: {
              operation: `Insert at Position ${pos}`,
              affectedNode: `Walking: index ${i} (${temp.data} @ ${temp.addr})`,
              pointerChanges: i < pos - 1 ? [`temp = temp->next`] : [`Found predecessor at index ${i}`],
              reason: `Linked lists lack random access, so we must traverse from HEAD to reach position ${pos - 1}.`,
              beginnerReason: i < pos - 1
                ? `Stepping through node #${i} (${temp.data}) on our way to position ${pos - 1}...`
                : `Reached position ${pos - 1} (${temp.data})! We'll insert ${value} right after this node.`,
              result: `Cursor at index ${i}.`,
            },
          })
        );
        visited.push(temp.id);
        if (i < pos - 1) temp = temp.next;
      }

      const after = temp.next;

      // Step: Connect newNode->next = after (and newNode->prev = temp)
      const floatLinked = BaseLinkedList.serializeNode(newNode, {
        next: after,
        prev: this.isDoubly ? temp : null,
      });

      const stepPtrs = [`newNode->next = temp->next (${after.addr})`];
      if (this.isDoubly) stepPtrs.push(`newNode->prev = temp (${temp.addr})`);

      steps.push(
        this.snapshot({
          floatingNode: floatLinked,
          activeIds: [temp.id, after.id],
          changedPointers: [{ fromId: newNode.id, toId: after.id, kind: 'next', label: 'new->next' }],
          codeHighlights: [5],
          explanation: {
            operation: `Insert at Position ${pos}`,
            affectedNode: `New node ${newNode.addr} → ${after.addr}`,
            pointerChanges: stepPtrs,
            reason: 'Point newNode->next to the successor BEFORE overwriting temp->next so the tail half of the list is never lost.',
            beginnerReason: `${value} holds onto ${after.data} first so the rest of the list doesn't get disconnected when we break the link!`,
            result: `Linked newNode->next to ${after.addr}.`,
          },
        })
      );

      // Apply real pointer mutation
      newNode.next = after;
      if (this.isDoubly) {
        newNode.prev = temp;
        after.prev = newNode;
      }
      temp.next = newNode;
      this.size++;
      this.verifyInvariants();

      const donePtrs = [`temp->next = newNode (${newNode.addr})`];
      const doneChanges = [
        { fromId: temp.id, toId: newNode.id, kind: 'next', label: 'next' },
        { fromId: newNode.id, toId: after.id, kind: 'next', label: 'next' },
      ];
      if (this.isDoubly) {
        donePtrs.push(`after->prev = newNode (${newNode.addr})`);
        doneChanges.push(
          { fromId: newNode.id, toId: temp.id, kind: 'prev', label: 'prev' },
          { fromId: after.id, toId: newNode.id, kind: 'prev', label: 'prev' }
        );
      }

      steps.push(
        this.snapshot({
          freshId: newNode.id,
          activeIds: [newNode.id],
          changedPointers: doneChanges,
          codeHighlights: this.isDoubly ? [6, 7] : [6],
          explanation: {
            operation: `Insert at Position ${pos}`,
            affectedNode: `${temp.addr} → ${newNode.addr} → ${after.addr}`,
            pointerChanges: donePtrs,
            reason: 'Updating temp->next (and after->prev in doubly lists) splices the new node cleanly into the chain.',
            beginnerReason: `Now ${temp.data} points to ${value}, and ${value} points to ${after.data}. It fits right in at position ${pos}!`,
            result: `Inserted ${value} at position ${pos}. Length is now ${this.size}.`,
          },
        })
      );

      return { steps, summary: `Inserted ${value} at position ${pos}` };
    }

    deleteAtBeginning() {
      if (this.size === 0) {
        throw new Error('The list is empty. Nothing to delete.');
      }

      const steps = [];
      const del = this.head;

      // Step 1: Mark HEAD for deletion
      steps.push(
        this.snapshot({
          deletingId: del.id,
          activeIds: [del.id],
          codeHighlights: [0, 1],
          explanation: {
            operation: 'Delete from Beginning',
            affectedNode: `HEAD ${del.addr} (${del.data})`,
            pointerChanges: [`temp = HEAD (${del.addr})`],
            reason: 'Save a temporary pointer to HEAD before advancing HEAD so we can safely free its memory.',
            beginnerReason: `We mark the first node (${del.data}) for removal while keeping track of it so we don't lose the rest of the list.`,
            result: `Targeted ${del.addr} (${del.data}) for deletion.`,
          },
        })
      );

      if (this.size === 1) {
        this.head = null;
        this.tail = null;
        this.size = 0;
        this.verifyInvariants();

        steps.push(
          this.snapshot({
            codeHighlights: [2, 3, 4],
            explanation: {
              operation: 'Delete from Beginning (Single Node)',
              affectedNode: `Freed ${del.addr} (${del.data})`,
              pointerChanges: ['HEAD = NULL', 'TAIL = NULL', `free(${del.addr})`],
              reason: 'Deleting the only node leaves the list empty, so both HEAD and TAIL must be set to NULL.',
              beginnerReason: `That was the only node in the list, so after removing ${del.data}, both HEAD and TAIL become NULL.`,
              result: `Deleted ${del.data}. List is now empty.`,
            },
          })
        );
        return { steps, value: del.data, summary: `Deleted ${del.data} from beginning (list now empty)` };
      }

      const newHead = del.next;
      this.head = newHead;
      if (this.isDoubly) {
        newHead.prev = this.isCircular ? this.tail : null;
      }
      if (this.isCircular) {
        this.tail.next = newHead;
      }
      this.size--;
      this.verifyInvariants();

      const ptrUpdates = [`HEAD = ${newHead.addr}`, `free(${del.addr})`];
      const changed = [{ fromId: null, toId: newHead.id, kind: 'head', label: 'HEAD' }];
      if (this.isCircular) {
        ptrUpdates.push(`TAIL->next = ${newHead.addr}`);
        changed.push({ fromId: this.tail.id, toId: newHead.id, kind: 'next', label: 'circular' });
      }
      if (this.isDoubly) {
        ptrUpdates.push(this.isCircular ? `newHead->prev = TAIL (${this.tail.addr})` : 'newHead->prev = NULL');
        if (this.isCircular) changed.push({ fromId: newHead.id, toId: this.tail.id, kind: 'prev', label: 'circular' });
      }

      steps.push(
        this.snapshot({
          activeIds: [newHead.id],
          changedPointers: changed,
          codeHighlights: this.isCircular ? [2, 3, 4, 5] : [2, 3],
          explanation: {
            operation: 'Delete from Beginning',
            affectedNode: `Freed ${del.addr} (${del.data}), new HEAD is ${newHead.addr} (${newHead.data})`,
            pointerChanges: ptrUpdates,
            reason: this.isCircular
              ? 'Advancing HEAD and reconnecting TAIL->next maintains the closed circle after freeing the old HEAD.'
              : 'Advancing HEAD to the second node (and clearing its prev in doubly lists) removes the old first node cleanly.',
            beginnerReason: `HEAD moves forward to ${newHead.data}, and the old first node (${del.data}) is deleted!`,
            result: `Deleted ${del.data}. New HEAD is ${newHead.data}. Length is ${this.size}.`,
          },
        })
      );

      return { steps, value: del.data, summary: `Deleted ${del.data} from beginning` };
    }

    deleteAtEnd() {
      if (this.size === 0) {
        throw new Error('The list is empty. Nothing to delete.');
      }
      if (this.size === 1) {
        return this.deleteAtBeginning();
      }

      const steps = [];
      const del = this.tail;
      let newTail;

      if (this.isDoubly) {
        // O(1) directly via tail->prev!
        newTail = del.prev;
        steps.push(
          this.snapshot({
            deletingId: del.id,
            activeIds: [newTail.id],
            codeHighlights: [1, 2],
            explanation: {
              operation: 'Delete from End',
              affectedNode: `TAIL ${del.addr} (${del.data}) & prev ${newTail.addr} (${newTail.data})`,
              pointerChanges: [`prevNode = TAIL->prev (${newTail.addr})`],
              reason: 'Doubly linked lists have a prev pointer on TAIL, allowing O(1) access to the second-last node without walking from HEAD!',
              beginnerReason: `Because this list has backward (PREV) arrows, TAIL (${del.data}) knows who is right before it (${newTail.data}) instantly!`,
              result: `Found predecessor ${newTail.addr} in O(1).`,
            },
          })
        );
      } else {
        // O(n) walk from head to find second-to-last node
        let temp = this.head;
        const visited = [];
        for (let i = 0; i < this.size - 1; i++) {
          steps.push(
            this.snapshot({
              activeIds: [temp.id],
              visitedIds: [...visited],
              deletingId: i === this.size - 2 ? del.id : null,
              codeHighlights: [2, 3],
              explanation: {
                operation: 'Delete from End',
                affectedNode: `Walking: index ${i} (${temp.data} @ ${temp.addr})`,
                pointerChanges: i < this.size - 2 ? ['temp = temp->next'] : [`Found second-last node ${temp.addr}`],
                reason: 'Singly linked lists lack prev pointers, so we must traverse from HEAD to locate the node just before TAIL (O(n)).',
                beginnerReason: i < this.size - 2
                  ? `Walking past ${temp.data} to find the node right before the end...`
                  : `Found ${temp.data}, the node right before ${del.data}!`,
                result: `Cursor at index ${i}.`,
              },
            })
          );
          visited.push(temp.id);
          if (i < this.size - 2) temp = temp.next;
        }
        newTail = temp;
      }

      // Apply real mutation
      this.tail = newTail;
      newTail.next = this.isCircular ? this.head : null;
      if (this.isCircular && this.isDoubly) {
        this.head.prev = newTail;
      }
      this.size--;
      this.verifyInvariants();

      const ptrs = [
        `TAIL = ${newTail.addr}`,
        this.isCircular ? `TAIL->next = HEAD (${this.head.addr})` : 'TAIL->next = NULL',
        `free(${del.addr})`,
      ];
      const changed = [{ fromId: null, toId: newTail.id, kind: 'tail', label: 'TAIL' }];
      if (this.isCircular) {
        changed.push({ fromId: newTail.id, toId: this.head.id, kind: 'next', label: 'circular' });
        if (this.isDoubly) {
          ptrs.push(`HEAD->prev = ${newTail.addr}`);
          changed.push({ fromId: this.head.id, toId: newTail.id, kind: 'prev', label: 'circular' });
        }
      }

      steps.push(
        this.snapshot({
          activeIds: [newTail.id],
          changedPointers: changed,
          codeHighlights: [4, 5, 6],
          explanation: {
            operation: 'Delete from End',
            affectedNode: `Freed ${del.addr} (${del.data}), new TAIL is ${newTail.addr} (${newTail.data})`,
            pointerChanges: ptrs,
            reason: this.isCircular
              ? 'Updating TAIL and closing TAIL->next = HEAD keeps the circular structure valid after freeing the old tail.'
              : 'Setting the new TAIL->next to NULL terminates the list cleanly without dangling pointers.',
            beginnerReason: `${newTail.data} becomes the new end (TAIL) of the list, and ${del.data} is freed from memory!`,
            result: `Deleted ${del.data} from end. Length is ${this.size}.`,
          },
        })
      );

      return { steps, value: del.data, summary: `Deleted ${del.data} from end` };
    }

    deleteAtPosition(pos) {
      if (this.size === 0) {
        throw new Error('The list is empty. Nothing to delete.');
      }
      if (!Number.isInteger(pos) || pos < 0 || pos >= this.size) {
        throw new Error(`Invalid position ${pos}. Valid range: 0 to ${this.size - 1}.`);
      }
      if (pos === 0) return this.deleteAtBeginning();
      if (pos === this.size - 1) return this.deleteAtEnd();

      const steps = [];
      let temp = this.head;
      const visited = [];
      for (let i = 0; i < pos; i++) {
        steps.push(
          this.snapshot({
            activeIds: [temp.id],
            visitedIds: [...visited],
            codeHighlights: [2, 3],
            explanation: {
              operation: `Delete at Position ${pos}`,
              affectedNode: `Walking: index ${i} (${temp.data} @ ${temp.addr})`,
              pointerChanges: i < pos - 1 ? ['temp = temp->next'] : [`Reached predecessor at index ${i}`],
              reason: `Traverse from HEAD to position ${pos - 1} to obtain the node right before the deletion target.`,
              beginnerReason: i < pos - 1
                ? `Stepping past ${temp.data} on our way to position ${pos}...`
                : `Stopped at ${temp.data} (index ${i}), right before the node we want to remove!`,
              result: `Cursor at index ${i}.`,
            },
          })
        );
        visited.push(temp.id);
        if (i < pos - 1) temp = temp.next;
      }

      const del = temp.next;
      const after = del.next;

      // Highlight node to delete
      steps.push(
        this.snapshot({
          deletingId: del.id,
          activeIds: [temp.id, after.id],
          codeHighlights: [4],
          explanation: {
            operation: `Delete at Position ${pos}`,
            affectedNode: `Target ${del.addr} (${del.data}) between ${temp.addr} and ${after.addr}`,
            pointerChanges: [`del = temp->next (${del.addr})`],
            reason: 'Hold a reference to the target node so we can rewire its neighbors around it before calling free(del).',
            beginnerReason: `We marked ${del.data} in red. Next, ${temp.data} will skip right over it to connect to ${after.data}.`,
            result: `Ready to bypass ${del.addr}.`,
          },
        })
      );

      // Apply mutation
      temp.next = after;
      if (this.isDoubly) after.prev = temp;
      this.size--;
      this.verifyInvariants();

      const ptrs = [`temp->next = del->next (${after.addr})`];
      const changed = [{ fromId: temp.id, toId: after.id, kind: 'next', label: 'bypass' }];
      if (this.isDoubly) {
        ptrs.push(`after->prev = temp (${temp.addr})`);
        changed.push({ fromId: after.id, toId: temp.id, kind: 'prev', label: 'bypass' });
      }
      ptrs.push(`free(${del.addr})`);

      steps.push(
        this.snapshot({
          activeIds: [temp.id, after.id],
          changedPointers: changed,
          codeHighlights: this.isDoubly ? [5, 6, 7] : [5, 6],
          explanation: {
            operation: `Delete at Position ${pos}`,
            affectedNode: `Bypassed & freed ${del.addr} (${del.data})`,
            pointerChanges: ptrs,
            reason: 'Routing temp->next directly to after (and after->prev to temp) splices out the deleted node.',
            beginnerReason: `${temp.data} now points straight to ${after.data}, skipping ${del.data} completely!`,
            result: `Deleted ${del.data} from position ${pos}. Length is ${this.size}.`,
          },
        })
      );

      return { steps, value: del.data, summary: `Deleted ${del.data} at position ${pos}` };
    }

    deleteByValue(value) {
      if (this.size === 0) {
        throw new Error('The list is empty. Nothing to delete.');
      }

      const steps = [];
      let curr = this.head;
      const visited = [];
      let foundIndex = -1;

      for (let i = 0; i < this.size; i++) {
        const isMatch = curr.data === value;
        steps.push(
          this.snapshot({
            activeIds: isMatch ? [] : [curr.id],
            deletingId: isMatch ? curr.id : null,
            visitedIds: [...visited],
            codeHighlights: isMatch ? [3, 4] : [1, 2],
            explanation: {
              operation: `Delete by Value (${value})`,
              affectedNode: `Checking index ${i}: ${curr.addr} (${curr.data})`,
              pointerChanges: isMatch ? [`Match found at index ${i}`] : ['curr = curr->next'],
              reason: isMatch
                ? `Found first occurrence of ${value} at index ${i}. Now rewire pointers to remove it.`
                : `${curr.data} ≠ ${value}; advance pointer to inspect the next node.`,
              beginnerReason: isMatch
                ? `Found ${value} at position ${i}! Let's remove this first matching node.`
                : `${curr.data} doesn't match ${value}, so we move on to the next node.`,
              result: isMatch ? `Matched ${value} at index ${i}.` : `Checked index ${i}.`,
            },
          })
        );
        if (isMatch) {
          foundIndex = i;
          break;
        }
        visited.push(curr.id);
        curr = curr.next;
      }

      if (foundIndex === -1) {
        steps.push(
          this.snapshot({
            visitedIds: visited,
            codeHighlights: [7, 8],
            explanation: {
              operation: `Delete by Value (${value})`,
              affectedNode: 'None (Not found)',
              pointerChanges: ['No pointers modified'],
              reason: `Traversed all ${this.size} node(s) without finding ${value}; circular/linear bounds prevent infinite loops.`,
              beginnerReason: `We checked every single node in the list, and ${value} wasn't there. Nothing was changed!`,
              result: `Value ${value} not found.`,
            },
          })
        );
        return { steps, found: false, summary: `Value ${value} not found` };
      }

      // Perform actual deletion via deleteAtPosition and append its rewiring final steps
      const delRes = this.deleteAtPosition(foundIndex);
      // Merge only the rewiring/final step(s) from delRes (avoid repeating walk)
      const tailSteps = delRes.steps.slice(-1);
      tailSteps.forEach((s) => {
        if (s.explanation) {
          s.explanation.operation = `Delete by Value (${value})`;
        }
        s.codeHighlights = this.isDoubly ? [4, 5, 6] : (this.isCircular ? [5, 6, 7] : [6, 7]);
        steps.push(s);
      });

      return { steps, found: true, index: foundIndex, summary: `Deleted first occurrence of ${value} (index ${foundIndex})` };
    }

    search(value) {
      if (this.size === 0) {
        throw new Error('The list is empty. Nothing to search.');
      }

      const steps = [];
      let curr = this.head;
      const visited = [];

      for (let i = 0; i < this.size; i++) {
        const isMatch = curr.data === value;
        steps.push(
          this.snapshot({
            activeIds: isMatch ? [] : [curr.id],
            foundId: isMatch ? curr.id : null,
            visitedIds: [...visited],
            codeHighlights: isMatch ? [3] : [2, 4, 5],
            explanation: {
              operation: `Search for ${value}`,
              affectedNode: `Index ${i}: ${curr.addr} (${curr.data})`,
              pointerChanges: isMatch
                ? [`Match: ${curr.data} == ${value}`]
                : [`curr = curr->next`],
              reason: isMatch
                ? `Target value ${value} matches node at index ${i} (${curr.addr}). Search stops and returns ${i}.`
                : `Value ${curr.data} != ${value}; follow next pointer to index ${i + 1}.`,
              beginnerReason: isMatch
                ? `Found ${value} at position ${i}! Search stops right here.`
                : `Checked ${curr.data} at position ${i} — not ${value}. Moving to the next box!`,
              result: isMatch ? `Found ${value} at index ${i}!` : `Checking index ${i}...`,
            },
          })
        );
        if (isMatch) {
          return { steps, found: true, index: i, node: curr, summary: `Found ${value} at index ${i}` };
        }
        visited.push(curr.id);
        curr = curr.next;
      }

      steps.push(
        this.snapshot({
          visitedIds: visited,
          codeHighlights: [7],
          explanation: {
            operation: `Search for ${value}`,
            affectedNode: 'All nodes checked',
            pointerChanges: [this.isCircular ? 'Returned to HEAD — stop loop' : 'Reached NULL — stop loop'],
            reason: this.isCircular
              ? 'In a circular list, returning to HEAD tells us every node has been inspected so we terminate and return -1.'
              : 'Reaching NULL marks the end of the list; returning -1 indicates the value is absent.',
            beginnerReason: this.isCircular
              ? `We looped all the way back to HEAD without seeing ${value}, so we stop! (No infinite loop!)`
              : `We reached NULL at the end and never saw ${value}. It's not in the list.`,
            result: `${value} not found (returned -1).`,
          },
        })
      );

      return { steps, found: false, index: -1, summary: `${value} not found` };
    }

    traverse(direction = 'forward') {
      if (this.size === 0) {
        throw new Error('The list is empty. Nothing to traverse.');
      }
      if (direction === 'backward' && !this.isDoubly) {
        throw new Error('Backward traversal requires PREV pointers (Doubly or Circular Doubly list).');
      }

      const steps = [];
      const visited = [];
      const order = [];
      let curr = direction === 'backward' ? this.tail : this.head;

      for (let stepIdx = 0; stepIdx < this.size; stepIdx++) {
        const listIndex = direction === 'backward' ? this.size - 1 - stepIdx : stepIdx;
        order.push(curr.data);
        const nextHop = direction === 'backward' ? curr.prev : curr.next;

        steps.push(
          this.snapshot({
            activeIds: [curr.id],
            visitedIds: [...visited],
            changedPointers: nextHop
              ? [{
                  fromId: curr.id,
                  toId: nextHop.id,
                  kind: direction === 'backward' ? 'prev' : 'next',
                  label: direction === 'backward' ? 'prev' : 'next',
                }]
              : [],
            codeHighlights: [2, 3, 4],
            explanation: {
              operation: direction === 'backward' ? 'Traverse Backward' : 'Traverse Forward',
              affectedNode: `Index ${listIndex}: ${curr.addr} (${curr.data})`,
              pointerChanges: [
                direction === 'backward'
                  ? `curr = curr->prev (${nextHop ? nextHop.addr : 'NULL'})`
                  : `curr = curr->next (${nextHop ? nextHop.addr : 'NULL'})`,
              ],
              reason: direction === 'backward'
                ? 'Following prev pointers from TAIL visits every node in reverse order.'
                : this.isCircular
                  ? 'Following next pointers from HEAD; we stop once curr returns to HEAD.'
                  : 'Following next pointers from HEAD until curr becomes NULL.',
              beginnerReason: direction === 'backward'
                ? `Visiting ${curr.data} and stepping backward along the PREV arrow!`
                : `Visiting ${curr.data} and stepping forward along the NEXT arrow!`,
              result: `Visited so far: ${order.join(direction === 'backward' ? ' ← ' : ' → ')}`,
            },
          })
        );

        visited.push(curr.id);
        curr = nextHop;
      }

      const terminator = this.isCircular
        ? (direction === 'backward' ? `TAIL (${this.tail.addr})` : `HEAD (${this.head.addr})`)
        : 'NULL';

      steps.push(
        this.snapshot({
          visitedIds: visited,
          codeHighlights: [5],
          explanation: {
            operation: direction === 'backward' ? 'Traverse Backward' : 'Traverse Forward',
            affectedNode: `Visited all ${this.size} node(s)`,
            pointerChanges: [`Stopped at ${terminator}`],
            reason: this.isCircular
              ? `Stopping when the pointer returns to ${direction === 'backward' ? 'TAIL' : 'HEAD'} prevents infinite loops.`
              : 'Encountering NULL marks the end of traversal.',
            beginnerReason: this.isCircular
              ? `We visited every node and arrived back at the start (${terminator}), so we know we're done!`
              : `We reached NULL — every node has been visited!`,
            result: `Traversal complete: ${order.join(' → ')} → ${this.isCircular ? (direction === 'backward' ? 'TAIL' : 'HEAD') : 'NULL'}`,
          },
        })
      );

      return { steps, values: order, summary: `Traversed (${direction}): ${order.join(' → ')}` };
    }

    reverse() {
      if (this.size === 0) {
        throw new Error('The list is empty. Nothing to reverse.');
      }

      const steps = [];
      const original = this.toNodeArray();

      if (this.size === 1) {
        steps.push(
          this.snapshot({
            activeIds: [this.head.id],
            codeHighlights: [0, 1],
            explanation: {
              operation: 'Reverse List',
              affectedNode: `Single node ${this.head.addr} (${this.head.data})`,
              pointerChanges: ['No pointer changes needed'],
              reason: 'A single-node list has only one element, so reversing it produces the identical list.',
              beginnerReason: `There's only one node (${this.head.data}), so flipping it leaves it exactly the same!`,
              result: `List unchanged (${this.head.data}).`,
            },
          })
        );
        return { steps, summary: 'Single-node list is already reversed' };
      }

      // Build progressive pointer-reversal frames using actual node objects
      // We display nodes in their original horizontal order while flipping their arrows step-by-step,
      // then redraw in the final reversed order!
      const overrides = new Map();
      let prev = this.isCircular ? this.tail : null;
      let curr = this.head;

      for (let i = 0; i < this.size; i++) {
        const next = curr.next;
        const currOverride = { next: prev };
        if (this.isDoubly) {
          currOverride.prev = next;
        }
        overrides.set(curr.id, currOverride);

        const changed = [
          { fromId: curr.id, toId: prev ? prev.id : null, kind: 'next', label: 'flip next' },
        ];
        const ptrTexts = [
          `curr(${curr.data})->next = ${prev ? prev.addr + ' (' + prev.data + ')' : 'NULL'}`,
        ];
        if (this.isDoubly) {
          changed.push({ fromId: curr.id, toId: next ? next.id : null, kind: 'prev', label: 'flip prev' });
          ptrTexts.push(`curr(${curr.data})->prev = ${next ? next.addr + ' (' + next.data + ')' : 'NULL'}`);
        }

        steps.push(
          this.snapshot({
            nodeOrder: original,
            pointerOverrides: new Map(overrides),
            activeIds: [curr.id],
            visitedIds: original.slice(0, i).map((n) => n.id),
            changedPointers: changed,
            codeHighlights: this.isDoubly ? [2, 3, 4] : [2, 3, 4, 5],
            explanation: {
              operation: 'Reverse List',
              affectedNode: `Rewiring node ${curr.addr} (${curr.data})`,
              pointerChanges: ptrTexts,
              reason: 'Save next before flipping curr->next to point to prev; this reverses the link direction one node at a time.',
              beginnerReason: `Flipping ${curr.data}'s arrow to point backward to ${prev ? prev.data : 'NULL'} instead of forward!`,
              result: `Flipped ${i + 1} of ${this.size} node(s).`,
            },
          })
        );

        prev = curr;
        curr = next;
      }

      // Apply actual in-place reversal on the real data structure
      let rPrev = this.isCircular ? this.tail : null;
      let rCurr = this.head;
      for (let i = 0; i < this.size; i++) {
        const rNext = rCurr.next;
        rCurr.next = rPrev;
        if (this.isDoubly) {
          rCurr.prev = rNext;
        }
        rPrev = rCurr;
        rCurr = rNext;
      }
      const oldHead = this.head;
      this.head = this.tail;
      this.tail = oldHead;
      this.verifyInvariants();

      const finalPtrs = [
        `HEAD = ${this.head.addr} (${this.head.data})`,
        `TAIL = ${this.tail.addr} (${this.tail.data})`,
      ];
      if (this.isCircular) {
        finalPtrs.push(`TAIL->next = HEAD (${this.head.addr})`);
        if (this.isDoubly) finalPtrs.push(`HEAD->prev = TAIL (${this.tail.addr})`);
      }

      steps.push(
        this.snapshot({
          activeIds: [this.head.id, this.tail.id],
          changedPointers: [
            { fromId: null, toId: this.head.id, kind: 'head', label: 'HEAD' },
            { fromId: null, toId: this.tail.id, kind: 'tail', label: 'TAIL' },
          ],
          codeHighlights: [6, 7],
          explanation: {
            operation: 'Reverse List',
            affectedNode: `New HEAD: ${this.head.addr}, New TAIL: ${this.tail.addr}`,
            pointerChanges: finalPtrs,
            reason: 'Once every node link is reversed, swapping HEAD and TAIL completes the reversal in O(n) time and O(1) extra space.',
            beginnerReason: `All arrows are flipped! Now ${this.head.data} is the new HEAD and ${this.tail.data} is the new TAIL.`,
            result: `Reversed: ${this.toArray().join(' → ')}`,
          },
        })
      );

      return { steps, summary: `Reversed list: ${this.toArray().join(' → ')}` };
    }
  }

  class SinglyLinkedList extends BaseLinkedList {
    constructor() { super('singly', false, false); }
  }

  class DoublyLinkedList extends BaseLinkedList {
    constructor() { super('doubly', true, false); }
  }

  class CircularSinglyLinkedList extends BaseLinkedList {
    constructor() { super('circular-singly', false, true); }
  }

  class CircularDoublyLinkedList extends BaseLinkedList {
    constructor() { super('circular-doubly', true, true); }
  }

  function createLinkedList(type) {
    switch (type) {
      case 'singly': return new SinglyLinkedList();
      case 'doubly': return new DoublyLinkedList();
      case 'circular-singly': return new CircularSinglyLinkedList();
      case 'circular-doubly': return new CircularDoublyLinkedList();
      default: throw new Error(`Unknown list type: ${type}`);
    }
  }

  global.LinkedListCore = {
    ListNode,
    SinglyLinkedList,
    DoublyLinkedList,
    CircularSinglyLinkedList,
    CircularDoublyLinkedList,
    createLinkedList,
  };
})(window);
