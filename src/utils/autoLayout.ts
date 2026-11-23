import { FlowEdge, FlowNode } from '../types/graph';
import { snapToGrid } from './geometry';

/**
 * Computes topological depth levels (Kahn's layered DAG assignment) and returns
 * a new array of FlowNodes arranged neatly in left-to-right columns.
 */
export function computeAutoLayoutNodes(
  nodes: FlowNode[],
  edges: FlowEdge[],
  options: {
    startX?: number;
    startY?: number;
    columnGap?: number;
    rowGap?: number;
    gridSize?: number;
  } = {}
): FlowNode[] {
  const {
    startX = 96,
    startY = 128,
    columnGap = 320,
    rowGap = 160,
    gridSize = 16,
  } = options;

  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const node of nodes) {
    inDegree.set(node.id, 0);
    adj.set(node.id, []);
  }

  for (const edge of edges) {
    if (!adj.has(edge.sourceNodeId) || !inDegree.has(edge.targetNodeId)) continue;
    adj.get(edge.sourceNodeId)!.push(edge.targetNodeId);
    inDegree.set(edge.targetNodeId, (inDegree.get(edge.targetNodeId) ?? 0) + 1);
  }

  const levelMap = new Map<string, number>();
  const queue: string[] = [];

  for (const [nodeId, deg] of inDegree.entries()) {
    if (deg === 0) {
      queue.push(nodeId);
      levelMap.set(nodeId, 0);
    }
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const currLevel = levelMap.get(curr) ?? 0;
    for (const neighbor of adj.get(curr) ?? []) {
      const nextLevel = Math.max(levelMap.get(neighbor) ?? 0, currLevel + 1);
      levelMap.set(neighbor, nextLevel);
      const nextDeg = (inDegree.get(neighbor) ?? 1) - 1;
      inDegree.set(neighbor, nextDeg);
      if (nextDeg === 0) {
        queue.push(neighbor);
      }
    }
  }

  // Group nodes by their computed topological column
  const columns = new Map<number, FlowNode[]>();
  for (const node of nodes) {
    const col = levelMap.get(node.id) ?? 0;
    const list = columns.get(col) ?? [];
    list.push(node);
    columns.set(col, list);
  }

  const positioned = new Map<string, { x: number; y: number }>();
  for (const [colIdx, colNodes] of columns.entries()) {
    colNodes.forEach((node, rowIdx) => {
      const raw = {
        x: startX + colIdx * columnGap,
        y: startY + rowIdx * rowGap,
      };
      positioned.set(node.id, snapToGrid(raw, gridSize, true));
    });
  }

  return nodes.map((node) => ({
    ...node,
    position: positioned.get(node.id) ?? { ...node.position },
  }));
}
