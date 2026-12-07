/**
 * Tidy Non-Overlapping Binary Tree Layout Engine:
 * Computes collision-free (x, y) coordinates for every node (and optional NIL leaves for RBT),
 * guaranteeing strict left/right visual separation and readable spacing even on large or skewed trees.
 */

import { realLeft, realRight } from './tree-core.js';

export function computeTreeLayout(root, options = {}) {
  const {
    xSpacing = 78,
    ySpacing = 98,
    paddingX = 70,
    paddingY = 64,
    showNil = false,
  } = options;

  if (!root) {
    return {
      nodes: [],
      edges: [],
      nilNodes: [],
      nilEdges: [],
      bounds: { minX: 0, maxX: 400, minY: 0, maxY: 260, width: 400, height: 260 },
    };
  }

  let slot = 0;
  const nodes = [];
  const edges = [];
  const nilNodes = [];
  const nilEdges = [];
  const coordById = new Map();

  function assign(node, depth, parentCoord = null, side = null) {
    if (!node) {
      if (showNil && parentCoord) {
        const nx = paddingX + slot * xSpacing;
        const ny = paddingY + depth * ySpacing;
        slot++;
        const nilId = `nil_${parentCoord.node.id}_${side}`;
        const nilEntry = { id: nilId, x: nx, y: ny, depth, side, parentId: parentCoord.node.id };
        nilNodes.push(nilEntry);
        nilEdges.push({ from: parentCoord, to: nilEntry, side });
      }
      return null;
    }

    const leftChild = realLeft(node);
    const rightChild = realRight(node);

    // Reserve inorder spacing: if single right child (no left), advance a half-slot or reserve NIL slot
    const leftRes = assign(leftChild, depth + 1, null, 'L');
    if (!leftChild && rightChild && !showNil) {
      slot += 0.65;
    }

    const mySlot = slot;
    slot += 1;
    const entry = {
      id: node.id,
      node,
      x: paddingX + mySlot * xSpacing,
      y: paddingY + depth * ySpacing,
      depth,
    };
    nodes.push(entry);
    coordById.set(node.id, entry);

    if (!rightChild && leftChild && !showNil) {
      slot += 0.65;
    }

    const rightRes = assign(rightChild, depth + 1, null, 'R');

    // Attach NIL leaves cleanly if showNil is enabled
    if (showNil) {
      if (!leftChild) {
        const nilLeft = {
          id: `nil_${node.id}_L`,
          x: entry.x - xSpacing * 0.44,
          y: entry.y + ySpacing * 0.72,
          depth: depth + 1,
          side: 'L',
        };
        nilNodes.push(nilLeft);
        nilEdges.push({ from: entry, to: nilLeft, side: 'L' });
      }
      if (!rightChild) {
        const nilRight = {
          id: `nil_${node.id}_R`,
          x: entry.x + xSpacing * 0.44,
          y: entry.y + ySpacing * 0.72,
          depth: depth + 1,
          side: 'R',
        };
        nilNodes.push(nilRight);
        nilEdges.push({ from: entry, to: nilRight, side: 'R' });
      }
    }

    if (leftRes) {
      edges.push({ from: entry, to: leftRes, side: 'L' });
    }
    if (rightRes) {
      edges.push({ from: entry, to: rightRes, side: 'R' });
    }

    return entry;
  }

  assign(root, 0);

  // Pull parent toward midpoint of its children only when safe (keeps single-child parents sloped cleanly!)
  // Actually inorder slot assignment already keeps parents between left and right subtrees without collisions.

  const allPts = [...nodes, ...nilNodes];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const p of allPts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  minX -= paddingX;
  maxX += paddingX;
  minY -= paddingY;
  maxY += paddingY + 26;

  return {
    nodes,
    edges,
    nilNodes,
    nilEdges,
    coordById,
    bounds: {
      minX,
      maxX,
      minY,
      maxY,
      width: Math.max(420, maxX - minX),
      height: Math.max(300, maxY - minY),
    },
  };
}
