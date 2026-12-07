/**
 * Linked List Visualizer — Core Engine, Memory Simulator, Snapshot Tracer & Validator
 * Namespaced under window.LLV (also CommonJS-compatible for automated Node.js testing).
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || (global.LLV = {});

  const LIMITS = {
    MAX_NODES: 30,
    MIN_VAL: -99999,
    MAX_VAL: 99999,
    MAX_RANDOM_COUNT: 20
  };

  const LIST_TYPES = {
    SLL: 'SLL',
    DLL: 'DLL',
    CSLL: 'CSLL',
    CDLL: 'CDLL'
  };

  const LIST_META = {
    SLL: {
      code: 'SLL',
      name: 'Singly Linked List',
      shortName: 'Singly',
      hasPrev: false,
      isCircular: false,
      nodeBytes64: 16,
      structFields: '| DATA | NEXT |',
      definition: 'A linear dynamic data structure where each node stores a data payload and a single pointer (next) to the succeeding node; the final node points to NULL.',
      structure: 'struct Node { int data; struct Node *next; };',
      pointerRelationships: 'HEAD points to the first node. Each node->next points forward to the next node. TAIL->next is always NULL.',
      supportedOps: [
        'Insert at Beginning / End / Position / Before / After',
        'Delete from Beginning / End / Position / By Value',
        'Linear Search, Forward Traversal, Reversal (Iterative & Recursive)',
        'Bubble / Insertion / Merge Sort, Remove Duplicates, Middle Node'
      ],
      advantages: [
        'Dynamic size with O(1) insertion/deletion at HEAD',
        'Lower memory per node than Doubly Linked List (1 pointer per node)',
        'Simple pointer updates during single-direction mutations'
      ],
      disadvantages: [
        'No backward traversal; cannot move directly to predecessor',
        'Deleting the TAIL requires O(n) traversal to find the penultimate node',
        'O(n) random access (no direct indexing like arrays)'
      ],
      memoryReq: '16 bytes/node (illustrative 64-bit C: 4B int + 4B padding + 8B next pointer).',
      complexitySummary: 'Access O(n) | Search O(n) | Insert Head O(1) | Insert Tail O(1 w/ TAIL) | Delete Tail O(n) | Space O(n)',
      applications: [
        'Implementing Stacks & Queues with dynamic capacity',
        'Adjacency lists for sparse graphs',
        'Chaining in hash tables for collision resolution',
        'Polynomial arithmetic term chains'
      ]
    },
    DLL: {
      code: 'DLL',
      name: 'Doubly Linked List',
      shortName: 'Doubly',
      hasPrev: true,
      isCircular: false,
      nodeBytes64: 24,
      structFields: '| PREV | DATA | NEXT |',
      definition: 'A bidirectional linear linked list where every node maintains both a previous pointer (prev) and a next pointer (next).',
      structure: 'struct Node { int data; struct Node *prev; struct Node *next; };',
      pointerRelationships: 'HEAD->prev is NULL and TAIL->next is NULL. For every adjacent pair (u, v), u->next == v and v->prev == u.',
      supportedOps: [
        'Bidirectional Forward & Backward Traversal and Search',
        'O(1) Insert/Delete at both HEAD and TAIL',
        'Insert Before/After any given node in O(1)',
        'Reversal by swapping prev and next pointers'
      ],
      advantages: [
        'Supports traversal in both forward and backward directions',
        'O(1) deletion from TAIL when a TAIL pointer is maintained',
        'Easy deletion or insertion before a known node without predecessor search'
      ],
      disadvantages: [
        'Extra memory overhead for the prev pointer (24 bytes vs 16 bytes/node)',
        'More pointer reassignments required during every insert and delete',
        'Higher risk of inconsistent prev/next links if updates are incomplete'
      ],
      memoryReq: '24 bytes/node (illustrative 64-bit C: 8B prev + 4B int + 4B padding + 8B next).',
      complexitySummary: 'Access O(n) | Search O(n) | Insert Head/Tail O(1) | Delete Head/Tail O(1) | Space O(n)',
      applications: [
        'Browser Back & Forward navigation history',
        'Undo / Redo chains in text and graphic editors',
        'LRU Cache eviction queue (combined with a Hash Map)',
        'Music playlist previous/next track navigation'
      ]
    },
    CSLL: {
      code: 'CSLL',
      name: 'Circular Singly Linked List',
      shortName: 'Circular Singly',
      hasPrev: false,
      isCircular: true,
      nodeBytes64: 16,
      structFields: '| DATA | NEXT | ↺',
      definition: 'A singly linked list whose final node (TAIL) points back to HEAD instead of NULL, forming a closed single-direction ring.',
      structure: 'struct Node { int data; struct Node *next; }; // Circularity via TAIL->next = HEAD',
      pointerRelationships: 'In a non-empty list, TAIL->next == HEAD. In a single-node list, node->next == node (self-loop). Traversal stops upon returning to the start node.',
      supportedOps: [
        'Insert at Beginning / End / Position',
        'Delete from Beginning / End / Position / By Value',
        'Circular Traversal (terminates on returning to HEAD), Rotation, Reversal'
      ],
      advantages: [
        'Any node can reach every other node in the ring',
        'Natural fit for cyclic turn-taking without resetting to HEAD manually',
        'With a TAIL pointer, both HEAD (tail->next) and TAIL are accessible in O(1)'
      ],
      disadvantages: [
        'Requires do-while / start-node sentinel checks to prevent infinite loops',
        'Tail deletion still requires O(n) traversal to locate the node before TAIL',
        'No backward navigation'
      ],
      memoryReq: '16 bytes/node (same struct as SLL; circularity is purely pointer topology).',
      complexitySummary: 'Access O(n) | Search O(n) | Insert Head/Tail O(1 w/ TAIL) | Delete Head O(1) | Delete Tail O(n)',
      applications: [
        'Operating System Round-Robin CPU scheduling queues',
        'Multiplayer turn-based game token passing',
        'Repeat-all media loops',
        'Circular buffers for streaming data'
      ]
    },
    CDLL: {
      code: 'CDLL',
      name: 'Circular Doubly Linked List',
      shortName: 'Circular Doubly',
      hasPrev: true,
      isCircular: true,
      nodeBytes64: 24,
      structFields: '↺ | PREV | DATA | NEXT | ↺',
      definition: 'A bidirectional closed ring where TAIL->next points to HEAD and HEAD->prev points to TAIL, enabling continuous traversal in either direction.',
      structure: 'struct Node { int data; struct Node *prev; struct Node *next; }; // Circular links on HEAD & TAIL',
      pointerRelationships: 'TAIL->next == HEAD and HEAD->prev == TAIL. In a 1-node list, node->next == node and node->prev == node. Every forward link mirrors its backward link.',
      supportedOps: [
        'Continuous Forward & Backward Circular Traversal',
        'O(1) Insert and Delete at both HEAD and TAIL',
        'Rotation (forward/backward), Reversal, Search, Sort'
      ],
      advantages: [
        'Continuous cyclic navigation in both forward and backward directions',
        'O(1) insertion and deletion at both HEAD and TAIL without traversal',
        'Symmetrical edge cases once empty/single-node cases are handled'
      ],
      disadvantages: [
        'Highest pointer maintenance complexity (up to 4 pointer updates per mutation)',
        'Requires 2 pointers per node (24 bytes/node on 64-bit)',
        'Loop termination must compare against the starting node rather than NULL'
      ],
      memoryReq: '24 bytes/node (same struct as DLL; circularity is determined by HEAD/TAIL links).',
      complexitySummary: 'Access O(n) | Search O(n) | Insert Head/Tail O(1) | Delete Head/Tail O(1) | Space O(n)',
      applications: [
        'Alt+Tab / workspace window switchers (cycle forward & backward)',
        'Carousel sliders and image galleries with wrap-around',
        'Fibonacci Heap node sibling lists',
        'Continuous bidirectional playlist / audio scrubbers'
      ]
    }
  };

  /**
   * Simulates a 64-bit heap allocator with non-contiguous addresses.
   */
  class MemoryManager {
    constructor(baseAddress = 0x1000) {
      this.baseAddress = baseAddress;
      this.nextOffset = 0;
      this.seq = 0;
      this.nodeCounter = 0;
      this.blocks = new Map(); // id -> block
      this.allocCount = 0;
      this.freeCount = 0;
      this._strides = [0x38, 0x48, 0x50, 0x40, 0x68, 0x30, 0x58];
    }

    reset() {
      this.nextOffset = 0;
      this.seq = 0;
      this.nodeCounter = 0;
      this.blocks.clear();
      this.allocCount = 0;
      this.freeCount = 0;
    }

    clone() {
      const copy = new MemoryManager(this.baseAddress);
      copy.nextOffset = this.nextOffset;
      copy.seq = this.seq;
      copy.nodeCounter = this.nodeCounter;
      copy.allocCount = this.allocCount;
      copy.freeCount = this.freeCount;
      for (const [k, b] of this.blocks.entries()) {
        copy.blocks.set(k, { ...b });
      }
      return copy;
    }

    _formatHex(num) {
      return '0x' + num.toString(16).toUpperCase().padStart(4, '0');
    }

    malloc(data, listType) {
      this.nodeCounter += 1;
      this.seq += 1;
      this.allocCount += 1;
      const id = 'n_' + this.nodeCounter;
      const stride = this._strides[(this.nodeCounter - 1) % this._strides.length];
      const addrNum = this.baseAddress + this.nextOffset;
      this.nextOffset += stride;
      const address = this._formatHex(addrNum);
      const block = {
        id,
        address,
        addrNum,
        data,
        prevAddr: listType === 'DLL' || listType === 'CDLL' ? 'NULL' : null,
        nextAddr: 'NULL',
        status: 'ALLOCATED',
        listType,
        allocSeq: this.seq,
        freeSeq: null,
        sizeBytes: (LIST_META[listType] || LIST_META.SLL).nodeBytes64
      };
      this.blocks.set(id, block);
      return { id, address, block };
    }

    updatePointers(id, nextAddr, prevAddr) {
      const b = this.blocks.get(id);
      if (!b) return;
      if (nextAddr !== undefined) b.nextAddr = nextAddr || 'NULL';
      if (prevAddr !== undefined) b.prevAddr = prevAddr || 'NULL';
    }

    updateData(id, data) {
      const b = this.blocks.get(id);
      if (b) b.data = data;
    }

    free(id) {
      const b = this.blocks.get(id);
      if (!b || b.status === 'FREED') return false;
      this.seq += 1;
      this.freeCount += 1;
      b.status = 'FREED';
      b.freeSeq = this.seq;
      return true;
    }

    isAllocated(id) {
      const b = this.blocks.get(id);
      return Boolean(b && b.status === 'ALLOCATED');
    }

    getAddress(id) {
      if (!id) return 'NULL';
      const b = this.blocks.get(id);
      return b ? b.address : 'NULL';
    }

    syncFromNodeMap(nodeMap, listType) {
      const hasPrev = listType === 'DLL' || listType === 'CDLL';
      for (const node of nodeMap.values()) {
        const b = this.blocks.get(node.id);
        if (b && b.status === 'ALLOCATED') {
          b.data = node.data;
          b.nextAddr = node.nextId ? this.getAddress(node.nextId) : 'NULL';
          b.prevAddr = hasPrev ? (node.prevId ? this.getAddress(node.prevId) : 'NULL') : null;
        }
      }
    }

    snapshotBlocks() {
      return Array.from(this.blocks.values()).map((b) => ({ ...b }));
    }

    getStats() {
      let active = 0;
      let freed = 0;
      let estimatedBytes = 0;
      for (const b of this.blocks.values()) {
        if (b.status === 'ALLOCATED') {
          active += 1;
          estimatedBytes += b.sizeBytes;
        } else {
          freed += 1;
        }
      }
      return {
        activeBlocks: active,
        freedBlocks: freed,
        allocCount: this.allocCount,
        freeCount: this.freeCount,
        estimatedBytes
      };
    }
  }

  /**
   * Structural & Memory Safety Validator for all four linked list types.
   */
  const Validator = {
    validate(listType, nodeMap, headId, tailId, memoryManager, options = {}) {
      const checks = [];
      const errors = [];
      const allowCycle = Boolean(options.allowAccidentalCycle);
      const isCircular = listType === 'CSLL' || listType === 'CDLL';
      const hasPrev = listType === 'DLL' || listType === 'CDLL';

      // Gather all allocated nodes in nodeMap
      const activeIds = new Set();
      for (const [id, node] of nodeMap.entries()) {
        if (!memoryManager || memoryManager.isAllocated(id)) {
          activeIds.add(id);
        } else {
          errors.push(`Node ${id} (${node.address}) exists in structure while marked FREED.`);
        }
      }

      // Check dangling pointers to freed memory
      if (headId && memoryManager && !memoryManager.isAllocated(headId)) {
        errors.push(`HEAD points to freed memory (${headId}).`);
      }
      if (tailId && memoryManager && !memoryManager.isAllocated(tailId)) {
        errors.push(`TAIL points to freed memory (${tailId}).`);
      }
      for (const id of activeIds) {
        const n = nodeMap.get(id);
        if (n.nextId !== null && !nodeMap.has(n.nextId)) {
          errors.push(`Node ${n.address}->next points to missing/freed node ${n.nextId}.`);
        }
        if (n.nextId !== null && memoryManager && !memoryManager.isAllocated(n.nextId)) {
          errors.push(`Node ${n.address}->next is a dangling pointer to freed block ${n.nextId}.`);
        }
        if (hasPrev && n.prevId !== null && !nodeMap.has(n.prevId)) {
          errors.push(`Node ${n.address}->prev points to missing/freed node ${n.prevId}.`);
        }
        if (hasPrev && n.prevId !== null && memoryManager && !memoryManager.isAllocated(n.prevId)) {
          errors.push(`Node ${n.address}->prev is a dangling pointer to freed block ${n.prevId}.`);
        }
      }
      checks.push({ label: 'No dangling pointers to freed memory', passed: errors.length === 0 });

      // Empty list case
      if (activeIds.size === 0) {
        if (headId !== null || tailId !== null) {
          errors.push('Empty list must have HEAD = NULL and TAIL = NULL.');
        }
        checks.push({ label: 'HEAD and TAIL are NULL when empty', passed: headId === null && tailId === null });
        return { valid: errors.length === 0, errors, checks, cycleDetected: false, orderedIds: [] };
      }

      if (!headId || !nodeMap.has(headId)) {
        errors.push('Non-empty list has invalid HEAD pointer.');
        return { valid: false, errors, checks, cycleDetected: false, orderedIds: [] };
      }

      // Traverse safely
      const orderedIds = [];
      const seen = new Set();
      let currId = headId;
      let cycleDetected = false;
      let cycleTargetId = null;

      while (currId !== null) {
        if (seen.has(currId)) {
          cycleDetected = true;
          cycleTargetId = currId;
          break;
        }
        seen.add(currId);
        orderedIds.push(currId);
        const node = nodeMap.get(currId);
        if (!node) break;
        currId = node.nextId;
        if (orderedIds.length > activeIds.size + 2) {
          cycleDetected = true;
          break;
        }
      }

      const lastId = orderedIds[orderedIds.length - 1] || null;
      const allReachable = orderedIds.length === activeIds.size;
      if (!allReachable) {
        errors.push(`Only ${orderedIds.length} of ${activeIds.size} allocated nodes are reachable from HEAD.`);
      }
      checks.push({ label: 'All allocated nodes reachable from HEAD', passed: allReachable });

      if (tailId !== lastId && !allowCycle) {
        errors.push(`TAIL (${tailId}) does not match last reachable node (${lastId}).`);
      }
      if (!allowCycle) {
        checks.push({ label: 'HEAD and TAIL pointers match endpoints', passed: tailId === lastId });
      }

      if (!isCircular) {
        if (cycleDetected && !allowCycle) {
          errors.push(`Unexpected cycle detected back to ${cycleTargetId}.`);
        }
        checks.push({ label: 'No unintended cycles', passed: !cycleDetected || allowCycle });
        const tailNode = lastId ? nodeMap.get(lastId) : null;
        if (!cycleDetected && tailNode && tailNode.nextId !== null) {
          errors.push('TAIL->next must be NULL.');
        }
        checks.push({ label: 'TAIL->next points to NULL', passed: !cycleDetected && Boolean(tailNode && tailNode.nextId === null) });
      } else {
        const tailNode = lastId ? nodeMap.get(lastId) : null;
        const loopsToHead = Boolean(cycleDetected && cycleTargetId === headId && orderedIds.length === activeIds.size);
        if (!loopsToHead) {
          errors.push('Circular list must loop TAIL->next directly back to HEAD after visiting every node once.');
        }
        checks.push({ label: 'TAIL->next points to HEAD (single full ring)', passed: loopsToHead });
        if (tailNode && tailNode.nextId !== headId) {
          errors.push('TAIL->next does not point to HEAD.');
        }
      }

      if (hasPrev) {
        let prevValid = true;
        const headNode = nodeMap.get(headId);
        const tailNode = lastId ? nodeMap.get(lastId) : null;
        if (!isCircular) {
          if (headNode && headNode.prevId !== null) {
            prevValid = false;
            errors.push('DLL HEAD->prev must be NULL.');
          }
          checks.push({ label: 'HEAD->prev is NULL', passed: Boolean(headNode && headNode.prevId === null) });
        } else {
          const headPrevOk = Boolean(headNode && tailNode && headNode.prevId === tailNode.id);
          if (!headPrevOk) {
            prevValid = false;
            errors.push('CDLL HEAD->prev must point to TAIL.');
          }
          checks.push({ label: 'HEAD->prev points to TAIL', passed: headPrevOk });
        }

        for (let i = 0; i < orderedIds.length; i++) {
          const u = nodeMap.get(orderedIds[i]);
          if (u.nextId) {
            const v = nodeMap.get(u.nextId);
            if (!v || v.prevId !== u.id) {
              prevValid = false;
              errors.push(`Forward/backward mismatch between ${u.address} and ${u.nextId}.`);
            }
          }
          if (u.prevId) {
            const p = nodeMap.get(u.prevId);
            if (!p || p.nextId !== u.id) {
              prevValid = false;
              errors.push(`Backward/forward mismatch between ${u.address} and ${u.prevId}.`);
            }
          }
        }
        checks.push({ label: 'Forward and backward links are symmetric', passed: prevValid });
      }

      return {
        valid: errors.length === 0,
        errors,
        checks,
        cycleDetected,
        cycleTargetId,
        orderedIds
      };
    }
  };

  /**
   * Input & Validation utilities.
   */
  const Utils = {
    parseInteger(val) {
      if (typeof val === 'number') {
        if (!Number.isInteger(val)) return { ok: false, error: 'Value must be an integer.' };
        if (val < LIMITS.MIN_VAL || val > LIMITS.MAX_VAL) {
          return { ok: false, error: `Value must be between ${LIMITS.MIN_VAL} and ${LIMITS.MAX_VAL}.` };
        }
        return { ok: true, value: val };
      }
      const trimmed = String(val === undefined || val === null ? '' : val).trim();
      if (!/^-?\d+$/.test(trimmed)) {
        return { ok: false, error: `"${trimmed}" is not a valid integer.` };
      }
      const num = Number(trimmed);
      if (!Number.isSafeInteger(num) || num < LIMITS.MIN_VAL || num > LIMITS.MAX_VAL) {
        return { ok: false, error: `Integer must be between ${LIMITS.MIN_VAL} and ${LIMITS.MAX_VAL}.` };
      }
      return { ok: true, value: num };
    },

    parseValueList(input) {
      const str = String(input === undefined || input === null ? '' : input).trim();
      if (!str) return { ok: true, values: [] };
      const parts = str.split(/[\s,;]+/).filter(Boolean);
      if (parts.length > LIMITS.MAX_NODES) {
        return { ok: false, error: `Maximum ${LIMITS.MAX_NODES} nodes allowed to keep animations smooth.` };
      }
      const values = [];
      for (const p of parts) {
        const res = Utils.parseInteger(p);
        if (!res.ok) return { ok: false, error: res.error };
        values.push(res.value);
      }
      return { ok: true, values };
    },

    parsePosition(pos, maxAllowed, minAllowed = 1) {
      const res = Utils.parseInteger(pos);
      if (!res.ok) return { ok: false, error: 'Position must be an integer.' };
      if (res.value < minAllowed || res.value > maxAllowed) {
        return {
          ok: false,
          error: maxAllowed < minAllowed
            ? 'Operation cannot target a position in an empty list.'
            : `Position ${res.value} is out of bounds (valid range: ${minAllowed} to ${maxAllowed}).`
        };
      }
      return { ok: true, value: res.value };
    },

    generateRandomValues(count = 6, min = -20, max = 99) {
      const c = Math.max(0, Math.min(LIMITS.MAX_RANDOM_COUNT, Math.floor(count)));
      const lo = Math.min(min, max);
      const hi = Math.max(min, max);
      const arr = [];
      for (let i = 0; i < c; i++) {
        arr.push(Math.floor(Math.random() * (hi - lo + 1)) + lo);
      }
      return arr;
    },

    getExamples() {
      return {
        empty: { label: 'Empty List', values: [] },
        single: { label: 'Single-Node List', values: [42] },
        multiple: { label: 'Standard 5-Node List', values: [10, 20, 30, 40, 50] },
        sorted: { label: 'Sorted List', values: [-5, 0, 12, 24, 38, 65] },
        reverseSorted: { label: 'Reverse-Sorted List', values: [90, 72, 55, 31, 14, 3] },
        duplicates: { label: 'List with Duplicates', values: [15, 25, 15, 40, 25, 15] },
        palindrome: { label: 'Palindrome List', values: [10, 25, 40, 25, 10] },
        circularDemo: { label: 'Circular Ring Demo', values: [100, 200, 300, 400] }
      };
    },

    validateImportedJson(rawText) {
      let data;
      try {
        data = typeof rawText === 'string' ? JSON.parse(rawText) : rawText;
      } catch (e) {
        return { ok: false, error: 'Invalid JSON syntax: ' + e.message };
      }
      if (!data || typeof data !== 'object') {
        return { ok: false, error: 'JSON root must be an object.' };
      }
      const type = data.listType && LIST_TYPES[data.listType] ? data.listType : null;
      if (!Array.isArray(data.values)) {
        return { ok: false, error: 'JSON must include a "values" array of integers.' };
      }
      if (data.values.length > LIMITS.MAX_NODES) {
        return { ok: false, error: `Imported list exceeds maximum size of ${LIMITS.MAX_NODES} nodes.` };
      }
      const values = [];
      for (const v of data.values) {
        const res = Utils.parseInteger(v);
        if (!res.ok) return { ok: false, error: 'Invalid node value in JSON: ' + res.error };
        values.push(res.value);
      }
      return { ok: true, listType: type, values };
    }
  };

  /**
   * Base Linked List class providing node storage, memory tracking, snapshot tracing,
   * and shared utilities so SLL/DLL/CSLL/CDLL never duplicate common logic.
   */
  class BaseLinkedList {
    constructor(type) {
      this.type = type;
      this.hasPrev = type === 'DLL' || type === 'CDLL';
      this.isCircular = type === 'CSLL' || type === 'CDLL';
      this.memory = new MemoryManager(0x1000);
      this.nodes = new Map(); // id -> { id, data, address, nextId, prevId }
      this.headId = null;
      this.tailId = null;
      this.metrics = {
        visited: 0,
        comparisons: 0,
        pointerUpdates: 0
      };
      this._trace = [];
      this._currentOp = 'Idle';
    }

    resetMetrics() {
      this.metrics = { visited: 0, comparisons: 0, pointerUpdates: 0 };
    }

    /**
     * Returns ordered node IDs safely (cycle-protected).
     */
    getOrderedIds() {
      if (!this.headId) return [];
      const ids = [];
      const seen = new Set();
      let curr = this.headId;
      while (curr !== null && !seen.has(curr)) {
        seen.add(curr);
        ids.push(curr);
        const node = this.nodes.get(curr);
        if (!node) break;
        curr = node.nextId;
        if (ids.length > this.nodes.size + 5) break;
      }
      return ids;
    }

    toArray() {
      return this.getOrderedIds().map((id) => this.nodes.get(id).data);
    }

    size() {
      return this.getOrderedIds().length;
    }

    isEmpty() {
      return this.headId === null;
    }

    getNodeByPosition(pos1Based) {
      const ids = this.getOrderedIds();
      if (pos1Based < 1 || pos1Based > ids.length) return null;
      return this.nodes.get(ids[pos1Based - 1]) || null;
    }

    validate(options = {}) {
      return Validator.validate(this.type, this.nodes, this.headId, this.tailId, this.memory, options);
    }

    /**
     * Deeply clones current structural state for Undo/Redo or isolated experiments.
     */
    exportState() {
      const clonedNodes = [];
      for (const id of this.getOrderedIds()) {
        const n = this.nodes.get(id);
        clonedNodes.push({ ...n });
      }
      return {
        type: this.type,
        headId: this.headId,
        tailId: this.tailId,
        nodes: clonedNodes,
        values: clonedNodes.map((n) => n.data),
        memory: this.memory.clone()
      };
    }

    importState(state) {
      this.nodes.clear();
      this.memory = state.memory ? state.memory.clone() : new MemoryManager(0x1000);
      this.headId = state.headId;
      this.tailId = state.tailId;
      for (const n of state.nodes) {
        this.nodes.set(n.id, { ...n });
      }
      this.memory.syncFromNodeMap(this.nodes, this.type);
    }

    /**
     * Creates a fresh list silently from an array of integers (used by examples, reset, tests).
     */
    buildFromArray(values) {
      this.nodes.clear();
      this.memory.reset();
      this.headId = null;
      this.tailId = null;
      this.resetMetrics();

      if (!Array.isArray(values) || values.length === 0) return [];
      const created = [];
      for (const val of values) {
        const { id, address } = this.memory.malloc(val, this.type);
        const node = { id, data: val, address, nextId: null, prevId: null };
        this.nodes.set(id, node);
        created.push(node);
      }

      this.headId = created[0].id;
      this.tailId = created[created.length - 1].id;
      for (let i = 0; i < created.length; i++) {
        const curr = created[i];
        const next = created[i + 1] || null;
        const prev = created[i - 1] || null;
        curr.nextId = next ? next.id : (this.isCircular ? this.headId : null);
        if (this.hasPrev) {
          curr.prevId = prev ? prev.id : (this.isCircular ? this.tailId : null);
        }
      }
      this.memory.syncFromNodeMap(this.nodes, this.type);
      return created;
    }

    _beginTrace(opName) {
      this._trace = [];
      this._currentOp = opName;
      this.resetMetrics();
    }

    /**
     * Captures a full, self-contained animation snapshot from the live list state.
     */
    _recordStep(cfg = {}) {
      this.memory.syncFromNodeMap(this.nodes, this.type);

      // Build ordered reachable list + any detached nodes (e.g. newly malloc'd or just unlinked)
      const orderedIds = [];
      const seen = new Set();
      let curr = this.headId;
      while (curr !== null && !seen.has(curr) && this.nodes.has(curr)) {
        seen.add(curr);
        orderedIds.push(curr);
        curr = this.nodes.get(curr).nextId;
        if (orderedIds.length > this.nodes.size + 4) break;
      }

      // Include extra/detached nodes if specified or allocated in nodeMap
      const detachedIds = [];
      for (const id of this.nodes.keys()) {
        if (!seen.has(id)) detachedIds.push(id);
      }
      if (Array.isArray(cfg.extraNodes)) {
        for (const extra of cfg.extraNodes) {
          if (extra && !seen.has(extra.id) && !detachedIds.includes(extra.id)) {
            detachedIds.push(extra.id);
          }
        }
      }

      const orderedNodes = orderedIds.map((id, idx) => {
        const n = this.nodes.get(id);
        return {
          ...n,
          pos: idx + 1,
          detached: false
        };
      });

      const detachedNodes = detachedIds.map((id) => {
        const n = this.nodes.get(id) || (cfg.extraNodes || []).find((e) => e.id === id);
        return {
          ...n,
          pos: null,
          detached: true
        };
      });

      const memStats = this.memory.getStats();
      const inProgress = cfg.phase === 'in_progress';
      const validation = inProgress
        ? { valid: true, inProgress: true, errors: [], checks: [] }
        : { ...this.validate(cfg.validateOptions || {}), inProgress: false };

      const snapshot = {
        stepIndex: this._trace.length,
        operation: this._currentOp,
        phase: cfg.phase || 'in_progress',
        listType: this.type,
        headId: this.headId,
        tailId: this.tailId,
        nodes: orderedNodes,
        detachedNodes,
        pointers: { ...(cfg.pointers || {}) },
        highlights: { ...(cfg.highlights || {}) },
        edgeHighlights: Array.isArray(cfg.edgeHighlights) ? cfg.edgeHighlights.map((e) => ({ ...e })) : [],
        memoryBlocks: this.memory.snapshotBlocks(),
        recursionStack: Array.isArray(cfg.recursionStack) ? cfg.recursionStack.map((f) => ({ ...f })) : [],
        cCodeOp: cfg.cCodeOp || null,
        cLine: cfg.cLine || null,
        pseudocode: cfg.pseudocode || '',
        vars: cfg.vars ? { ...cfg.vars } : {},
        explanation: cfg.explanation || '',
        expression: cfg.expression || '',
        output: Array.isArray(cfg.output) ? [...cfg.output] : [],
        metrics: {
          visited: this.metrics.visited,
          comparisons: this.metrics.comparisons,
          pointerUpdates: this.metrics.pointerUpdates,
          allocations: memStats.allocCount,
          deallocations: memStats.freeCount,
          activeBlocks: memStats.activeBlocks,
          estimatedBytes: memStats.estimatedBytes
        },
        validation,
        subListLabel: cfg.subListLabel || null
      };

      this._trace.push(snapshot);
      return snapshot;
    }

    _endTrace(result = {}) {
      return {
        ok: result.ok !== false,
        error: result.error || null,
        found: result.found !== undefined ? result.found : null,
        positions: result.positions || [],
        output: result.output || this.toArray(),
        value: result.value !== undefined ? result.value : null,
        steps: this._trace,
        finalValues: this.toArray(),
        validation: this.validate(result.validateOptions || {})
      };
    }

    _allocNode(value) {
      const { id, address } = this.memory.malloc(value, this.type);
      const node = { id, data: value, address, nextId: null, prevId: null };
      this.nodes.set(id, node);
      return node;
    }

    _freeNode(id) {
      this.nodes.delete(id);
      this.memory.free(id);
    }

    // --- Shared Search, Traversal, Min/Max, Update, Clear ---
    searchByValue(target) {
      const parsed = Utils.parseInteger(target);
      if (!parsed.ok) return { ok: false, error: parsed.error, steps: [] };
      const val = parsed.value;

      this._beginTrace(`Search Value (${val})`);
      const cCodeOp = 'search';

      if (this.isEmpty()) {
        this._recordStep({
          phase: 'complete',
          cCodeOp,
          cLine: 3,
          pseudocode: 'if head == NULL -> return NOT FOUND',
          explanation: `List is empty (HEAD == NULL). Value ${val} cannot exist in the list.`,
          vars: { target: val, head: 'NULL' }
        });
        return this._endTrace({ ok: true, found: false, positions: [] });
      }

      const matches = [];
      let currId = this.headId;
      let pos = 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { curr: currId },
        highlights: { [currId]: 'examined' },
        cCodeOp,
        cLine: 4,
        pseudocode: 'curr = head; pos = 1;',
        explanation: `Start linear search from HEAD (${this.memory.getAddress(currId)}) at position 1.`,
        vars: { target: val, curr: this.memory.getAddress(currId), pos }
      });

      while (currId !== null) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        this.metrics.comparisons += 1;
        const isMatch = curr.data === val;
        if (isMatch) matches.push(pos);

        const hl = {};
        for (const mPos of matches) {
          const mNode = this.getNodeByPosition(mPos);
          if (mNode) hl[mNode.id] = 'found';
        }
        if (!isMatch) hl[currId] = 'examined';

        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId },
          highlights: hl,
          cCodeOp,
          cLine: isMatch ? 7 : 6,
          pseudocode: isMatch ? 'match found! record position' : 'if curr->data != target -> advance curr',
          expression: `curr->data (${curr.data}) ${isMatch ? '==' : '!='} target (${val})`,
          explanation: isMatch
            ? `Match found at position ${pos} (${curr.address}) with value ${curr.data}.`
            : `Node at position ${pos} has data ${curr.data} != ${val}. Moving to curr->next.`,
          vars: { target: val, curr: curr.address, pos, matches: matches.join(', ') || 'none' },
          output: [...matches]
        });

        const nextId = curr.nextId;
        if (this.isCircular) {
          if (nextId === this.headId) {
            this._recordStep({
              phase: 'complete',
              pointers: { curr: currId },
              highlights: hl,
              cCodeOp,
              cLine: 11,
              pseudocode: 'while (curr != head) terminates',
              explanation: `curr->next points back to HEAD (${this.memory.getAddress(this.headId)}). Completed one full circular pass; ${matches.length ? `found at position(s): ${matches.join(', ')}.` : `value ${val} not found.`}`,
              vars: { target: val, matches: matches.join(', ') || 'none' },
              output: [...matches]
            });
            break;
          }
        } else if (nextId === null) {
          this._recordStep({
            phase: 'complete',
            pointers: {},
            highlights: hl,
            cCodeOp,
            cLine: 10,
            pseudocode: 'curr == NULL -> traversal terminated',
            explanation: `Reached NULL after TAIL. ${matches.length ? `Search complete: found ${val} at position(s) ${matches.join(', ')}.` : `Value ${val} was not found in the list.`}`,
            vars: { target: val, curr: 'NULL', matches: matches.join(', ') || 'none' },
            output: [...matches]
          });
          break;
        }

        currId = nextId;
        pos += 1;
      }

      return this._endTrace({ ok: true, found: matches.length > 0, positions: matches });
    }

    searchByPosition(position) {
      const total = this.size();
      if (total === 0) {
        return { ok: false, error: 'Cannot search by position: list is empty.', steps: [] };
      }
      const pRes = Utils.parsePosition(position, total, 1);
      if (!pRes.ok) return { ok: false, error: pRes.error, steps: [] };
      const targetPos = pRes.value;

      this._beginTrace(`Search Position (${targetPos})`);
      let currId = this.headId;
      for (let i = 1; i <= targetPos; i++) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        this.metrics.comparisons += 1;
        const reached = i === targetPos;
        this._recordStep({
          phase: reached ? 'complete' : 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: reached ? 'found' : 'examined' },
          cCodeOp: 'searchPos',
          cLine: reached ? 7 : 5,
          pseudocode: reached ? 'return curr->data' : 'curr = curr->next; i++;',
          expression: `step ${i} ${reached ? '==' : '<'} target position ${targetPos}`,
          explanation: reached
            ? `Reached 1-based position ${targetPos} (${curr.address}) with value ${curr.data}. Unlike arrays (O(1)), accessing position ${targetPos} required traversing ${i} node(s).`
            : `Visiting position ${i} (${curr.address}, data=${curr.data}), advancing to next node...`,
          vars: { targetPos, i, curr: curr.address, value: curr.data }
        });
        currId = curr.nextId;
      }
      const foundNode = this.getNodeByPosition(targetPos);
      return this._endTrace({ ok: true, found: true, positions: [targetPos], value: foundNode.data });
    }

    traverseForward() {
      this._beginTrace('Forward Traversal');
      const output = [];
      if (this.isEmpty()) {
        this._recordStep({
          phase: 'complete',
          cCodeOp: 'display',
          cLine: 3,
          pseudocode: 'if head == NULL -> print Empty',
          explanation: 'List is empty (HEAD == NULL). Nothing to traverse.'
        });
        return this._endTrace({ ok: true, output: [] });
      }

      let currId = this.headId;
      let pos = 1;
      while (currId !== null) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        output.push(curr.data);
        const isLast = this.isCircular ? curr.nextId === this.headId : curr.nextId === null;

        this._recordStep({
          phase: isLast ? 'complete' : 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'slow' },
          cCodeOp: 'display',
          cLine: isLast ? 8 : 6,
          pseudocode: this.isCircular ? 'do { print(curr->data); curr = curr->next; } while (curr != head);' : 'while (curr != NULL) { print(curr->data); curr = curr->next; }',
          explanation: isLast
            ? `Visited node ${pos} (${curr.data}). ${this.isCircular ? 'curr->next equals HEAD — stopping circular traversal to avoid infinite loop.' : 'curr->next is NULL — forward traversal complete.'}`
            : `Visited node ${pos} (${curr.address}) -> appended ${curr.data}. Following next pointer.`,
          vars: { pos, curr: curr.address, data: curr.data },
          output
        });

        if (isLast) break;
        currId = curr.nextId;
        pos += 1;
      }
      return this._endTrace({ ok: true, output });
    }

    findMinMax(mode = 'min') {
      const isMin = mode === 'min';
      this._beginTrace(isMin ? 'Find Minimum' : 'Find Maximum');
      if (this.isEmpty()) {
        this._recordStep({
          phase: 'complete',
          explanation: `List is empty; cannot compute ${isMin ? 'minimum' : 'maximum'}.`
        });
        return this._endTrace({ ok: false, error: 'List is empty.' });
      }

      let currId = this.headId;
      let bestNode = this.nodes.get(currId);
      let bestPos = 1;
      let pos = 1;

      while (currId !== null) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        if (pos > 1) {
          this.metrics.comparisons += 1;
          if ((isMin && curr.data < bestNode.data) || (!isMin && curr.data > bestNode.data)) {
            bestNode = curr;
            bestPos = pos;
          }
        }
        const isLast = this.isCircular ? curr.nextId === this.headId : curr.nextId === null;
        this._recordStep({
          phase: isLast ? 'complete' : 'in_progress',
          pointers: { curr: currId, temp: bestNode.id },
          highlights: { [currId]: 'examined', [bestNode.id]: 'found' },
          expression: `${curr.data} vs current ${mode}=${bestNode.data}`,
          explanation: isLast
            ? `${isMin ? 'Minimum' : 'Maximum'} value is ${bestNode.data} at position ${bestPos} (${bestNode.address}).`
            : `Checking position ${pos} (${curr.data}); current ${mode} is ${bestNode.data}.`,
          vars: { pos, curr: curr.data, [mode]: bestNode.data }
        });
        if (isLast) break;
        currId = curr.nextId;
        pos += 1;
      }

      return this._endTrace({ ok: true, value: bestNode.data, positions: [bestPos] });
    }

    updateAtPosition(position, newValRaw) {
      const total = this.size();
      if (total === 0) return { ok: false, error: 'Cannot update: list is empty.', steps: [] };
      const pRes = Utils.parsePosition(position, total, 1);
      if (!pRes.ok) return { ok: false, error: pRes.error, steps: [] };
      const vRes = Utils.parseInteger(newValRaw);
      if (!vRes.ok) return { ok: false, error: vRes.error, steps: [] };

      const targetPos = pRes.value;
      const newVal = vRes.value;
      this._beginTrace(`Update Position ${targetPos} -> ${newVal}`);

      let currId = this.headId;
      for (let i = 1; i < targetPos; i++) {
        const curr = this.nodes.get(currId);
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId },
          highlights: { [currId]: 'examined' },
          explanation: `Traversing to position ${targetPos}: currently at position ${i} (${curr.data}).`
        });
        currId = curr.nextId;
      }

      const target = this.nodes.get(currId);
      const oldVal = target.data;
      this.metrics.visited += 1;
      target.data = newVal;
      this.memory.updateData(target.id, newVal);

      this._recordStep({
        phase: 'complete',
        pointers: { curr: target.id },
        highlights: { [target.id]: 'inserted' },
        explanation: `Updated node at position ${targetPos} (${target.address}) from ${oldVal} to ${newVal}.`,
        vars: { pos: targetPos, oldVal, newVal, addr: target.address }
      });

      return this._endTrace({ ok: true, value: newVal });
    }

    findMiddleNode(preferSecondForEven = true) {
      this._beginTrace('Find Middle Node (Fast & Slow)');
      if (this.isEmpty()) {
        this._recordStep({ phase: 'complete', explanation: 'List is empty; no middle node exists.' });
        return this._endTrace({ ok: false, error: 'List is empty.' });
      }
      if (this.isCircular) {
        return { ok: false, error: 'Use linear SLL/DLL for standard NULL-terminated middle detection.', steps: [] };
      }

      let slowId = this.headId;
      let fastId = this.headId;
      let slowPos = 1;
      let fastPos = 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { slow: slowId, fast: fastId },
        highlights: { [slowId]: 'slow' },
        cCodeOp: 'findMiddle',
        cLine: 3,
        pseudocode: 'slow = head; fast = head;',
        explanation: `Initialize both slow (Cyan) and fast (Orange) at HEAD (${this.memory.getAddress(slowId)}). Convention for even length: ${preferSecondForEven ? 'second middle (while fast != NULL && fast->next != NULL)' : 'first middle (while fast->next != NULL && fast->next->next != NULL)'}.`,
        vars: { slowPos, fastPos }
      });

      while (true) {
        const fastNode = this.nodes.get(fastId);
        const canContinue = preferSecondForEven
          ? Boolean(fastNode && fastNode.nextId !== null)
          : Boolean(fastNode && fastNode.nextId !== null && this.nodes.get(fastNode.nextId).nextId !== null);

        if (!canContinue) break;

        const nextFast1 = fastNode.nextId;
        const nextFast2 = nextFast1 ? this.nodes.get(nextFast1).nextId : null;
        slowId = this.nodes.get(slowId).nextId;
        fastId = nextFast2;
        slowPos += 1;
        fastPos += nextFast2 ? 2 : 1;
        this.metrics.visited += 2;
        this.metrics.comparisons += 1;

        const hl = {};
        if (fastId) hl[fastId] = 'fast';
        hl[slowId] = 'slow';

        this._recordStep({
          phase: 'in_progress',
          pointers: { slow: slowId, fast: fastId },
          highlights: hl,
          cCodeOp: 'findMiddle',
          cLine: 5,
          pseudocode: 'slow = slow->next; fast = fast->next->next;',
          explanation: `slow moves 1 step to pos ${slowPos} (${this.nodes.get(slowId).data}); fast moves 2 steps to ${fastId ? `pos ${fastPos} (${this.nodes.get(fastId).data})` : 'NULL'}.`,
          vars: { slowPos, slowVal: this.nodes.get(slowId).data, fast: fastId ? this.nodes.get(fastId).address : 'NULL' }
        });

        if (fastId === null) break;
      }

      const midNode = this.nodes.get(slowId);
      this._recordStep({
        phase: 'complete',
        pointers: { slow: slowId, fast: fastId },
        highlights: { [slowId]: 'found' },
        cCodeOp: 'findMiddle',
        cLine: 8,
        pseudocode: 'return slow;',
        explanation: `Middle node found at position ${slowPos} (${midNode.address}) with value ${midNode.data}.`,
        vars: { middlePos: slowPos, middleVal: midNode.data }
      });

      return this._endTrace({ ok: true, value: midNode.data, positions: [slowPos] });
    }

    findNthFromEnd(nRaw) {
      if (this.isCircular) {
        return { ok: false, error: 'Nth from end is defined for linear NULL-terminated lists (SLL/DLL).', steps: [] };
      }
      const total = this.size();
      if (total === 0) return { ok: false, error: 'List is empty.', steps: [] };
      const pRes = Utils.parsePosition(nRaw, total, 1);
      if (!pRes.ok) return { ok: false, error: pRes.error, steps: [] };
      const n = pRes.value;

      this._beginTrace(`Find ${n}th Node from End`);
      let slowId = this.headId;
      let fastId = this.headId;
      let slowPos = 1;
      let fastPos = 1;

      this._recordStep({
        phase: 'in_progress',
        pointers: { slow: slowId, fast: fastId },
        highlights: { [slowId]: 'slow' },
        cCodeOp: 'nthFromEnd',
        cLine: 3,
        pseudocode: 'slow = head; fast = head;',
        explanation: `Initialize slow and fast at HEAD. First advance fast by n=${n} steps to create an n-node gap.`
      });

      for (let i = 0; i < n; i++) {
        this.metrics.visited += 1;
        fastId = fastId ? this.nodes.get(fastId).nextId : null;
        fastPos += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { slow: slowId, fast: fastId },
          highlights: { [slowId]: 'slow', ...(fastId ? { [fastId]: 'fast' } : {}) },
          cCodeOp: 'nthFromEnd',
          cLine: 5,
          pseudocode: `for (i = 0; i < ${n}; i++) fast = fast->next;`,
          explanation: `Lead step ${i + 1}/${n}: fast is now at ${fastId ? `position ${fastPos} (${this.nodes.get(fastId).data})` : 'NULL'}.`
        });
      }

      while (fastId !== null) {
        this.metrics.visited += 2;
        slowId = this.nodes.get(slowId).nextId;
        fastId = this.nodes.get(fastId).nextId;
        slowPos += 1;
        fastPos += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { slow: slowId, fast: fastId },
          highlights: { [slowId]: 'slow', ...(fastId ? { [fastId]: 'fast' } : {}) },
          cCodeOp: 'nthFromEnd',
          cLine: 8,
          pseudocode: 'while (fast != NULL) { slow = slow->next; fast = fast->next; }',
          explanation: `Advancing both in lockstep: slow -> pos ${slowPos} (${this.nodes.get(slowId).data}), fast -> ${fastId ? `pos ${fastPos}` : 'NULL'}.`
        });
      }

      const target = this.nodes.get(slowId);
      this._recordStep({
        phase: 'complete',
        pointers: { slow: slowId },
        highlights: { [slowId]: 'found' },
        cCodeOp: 'nthFromEnd',
        cLine: 11,
        pseudocode: 'return slow;',
        explanation: `fast reached NULL, so slow points to the ${n}th node from the end: position ${slowPos} (${target.address}), value ${target.data}.`,
        vars: { n, pos: slowPos, value: target.data }
      });

      return this._endTrace({ ok: true, value: target.data, positions: [slowPos] });
    }

    destroyList() {
      this._beginTrace('Destroy Linked List (free all)');
      if (this.isEmpty()) {
        this._recordStep({ phase: 'complete', explanation: 'List is already empty.' });
        return this._endTrace({ ok: true });
      }

      // Break circular link first if circular
      if (this.isCircular && this.tailId && this.nodes.has(this.tailId)) {
        this.nodes.get(this.tailId).nextId = null;
        if (this.hasPrev && this.headId && this.nodes.has(this.headId)) {
          this.nodes.get(this.headId).prevId = null;
        }
        this.metrics.pointerUpdates += 1;
      }

      let currId = this.headId;
      while (currId !== null && this.nodes.has(currId)) {
        const curr = this.nodes.get(currId);
        const nextId = curr.nextId;
        this.metrics.visited += 1;
        this._recordStep({
          phase: 'in_progress',
          pointers: { curr: currId, next: nextId },
          highlights: { [currId]: 'deleted' },
          cCodeOp: 'destroy',
          cLine: 5,
          pseudocode: 'next = curr->next; free(curr); curr = next;',
          explanation: `Saving next (${this.memory.getAddress(nextId)}), then calling free(${curr.address}) for value ${curr.data}.`
        });
        this.headId = nextId;
        this._freeNode(currId);
        this.metrics.pointerUpdates += 1;
        currId = nextId;
      }
      this.headId = null;
      this.tailId = null;

      this._recordStep({
        phase: 'complete',
        cCodeOp: 'destroy',
        cLine: 8,
        pseudocode: 'head = NULL; tail = NULL;',
        explanation: 'All nodes have been freed via free(). HEAD and TAIL are now NULL.'
      });

      return this._endTrace({ ok: true });
    }
  }

  LLV.LIMITS = LIMITS;
  LLV.LIST_TYPES = LIST_TYPES;
  LLV.LIST_META = LIST_META;
  LLV.MemoryManager = MemoryManager;
  LLV.Validator = Validator;
  LLV.Utils = Utils;
  LLV.BaseLinkedList = BaseLinkedList;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LLV;
  }
})(typeof window !== 'undefined' ? window : globalThis);
