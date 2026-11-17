import { FlowEdge, FlowGraphSnapshot, FlowNode } from '../types/graph';

export const INITIAL_GRAPH: FlowGraphSnapshot = {
  nodes: [
    {
      id: 'node-webhook',
      title: 'Webhook Ingest',
      subtitle: 'POST /v1/events/telemetry',
      category: 'trigger',
      position: { x: 100, y: 180 },
      width: 220,
      height: 112,
      inputs: [],
      outputs: [
        { id: 'out-payload', label: 'Payload', direction: 'output', dataType: 'json' },
      ],
      metadata: {
        rateLimit: 2500,
        authMode: 'HMAC-SHA256',
      },
    },
    {
      id: 'node-parser',
      title: 'Schema Validator',
      subtitle: 'Zod AST Strict Mode',
      category: 'transform',
      position: { x: 420, y: 140 },
      width: 220,
      height: 128,
      inputs: [
        { id: 'in-raw', label: 'Raw JSON', direction: 'input', dataType: 'json' },
      ],
      outputs: [
        { id: 'out-valid', label: 'Valid Record', direction: 'output', dataType: 'json' },
        { id: 'out-err', label: 'Rejected', direction: 'output', dataType: 'json' },
      ],
      metadata: {
        strictNullChecks: true,
        schemaVersion: '2.4.0',
      },
    },
    {
      id: 'node-router',
      title: 'Anomaly Filter',
      subtitle: 'Latency > 250ms || Error',
      category: 'condition',
      position: { x: 740, y: 100 },
      width: 230,
      height: 128,
      inputs: [
        { id: 'in-event', label: 'Event', direction: 'input', dataType: 'json' },
      ],
      outputs: [
        { id: 'out-alert', label: 'Alert Stream', direction: 'output', dataType: 'stream' },
        { id: 'out-normal', label: 'Archive', direction: 'output', dataType: 'stream' },
      ],
      metadata: {
        thresholdMs: 250,
        windowSec: 60,
      },
    },
    {
      id: 'node-sink',
      title: 'ClickHouse Sink',
      subtitle: 'telemetry_events_v2',
      category: 'sink',
      position: { x: 1080, y: 160 },
      width: 220,
      height: 112,
      inputs: [
        { id: 'in-batch', label: 'Batch Stream', direction: 'input', dataType: 'stream' },
      ],
      outputs: [],
      metadata: {
        batchSize: 5000,
        compression: 'ZSTD',
      },
    },
  ],
  edges: [
    {
      id: 'edge-1',
      sourceNodeId: 'node-webhook',
      sourcePortId: 'out-payload',
      targetNodeId: 'node-parser',
      targetPortId: 'in-raw',
      label: '2.4k msg/s',
      animated: true,
    },
    {
      id: 'edge-2',
      sourceNodeId: 'node-parser',
      sourcePortId: 'out-valid',
      targetNodeId: 'node-router',
      targetPortId: 'in-event',
      label: '99.4% pass',
      animated: true,
    },
    {
      id: 'edge-3',
      sourceNodeId: 'node-router',
      sourcePortId: 'out-alert',
      targetNodeId: 'node-sink',
      targetPortId: 'in-batch',
      label: 'filtered',
      animated: false,
    },
  ],
};

export interface GraphHistoryState {
  past: FlowGraphSnapshot[];
  present: FlowGraphSnapshot;
  future: FlowGraphSnapshot[];
}

export function cloneSnapshot(snapshot: FlowGraphSnapshot): FlowGraphSnapshot {
  return {
    nodes: snapshot.nodes.map((node) => ({
      ...node,
      position: { ...node.position },
      inputs: node.inputs.map((p) => ({ ...p })),
      outputs: node.outputs.map((p) => ({ ...p })),
      metadata: node.metadata ? { ...node.metadata } : undefined,
    })),
    edges: snapshot.edges.map((edge) => ({ ...edge })),
  };
}

export function pushSnapshot(
  history: GraphHistoryState,
  next: FlowGraphSnapshot,
  maxDepth = 40
): GraphHistoryState {
  const updatedPast = [...history.past, cloneSnapshot(history.present)].slice(-maxDepth);
  return {
    past: updatedPast,
    present: cloneSnapshot(next),
    future: [],
  };
}

export function undoSnapshot(history: GraphHistoryState): GraphHistoryState {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  const remainingPast = history.past.slice(0, -1);
  return {
    past: remainingPast,
    present: cloneSnapshot(previous),
    future: [cloneSnapshot(history.present), ...history.future],
  };
}

export function redoSnapshot(history: GraphHistoryState): GraphHistoryState {
  if (history.future.length === 0) return history;
  const [next, ...remainingFuture] = history.future;
  return {
    past: [...history.past, cloneSnapshot(history.present)],
    present: cloneSnapshot(next),
    future: remainingFuture,
  };
}

export function wouldCreateCycle(
  edges: FlowEdge[],
  sourceNodeId: string,
  targetNodeId: string
): boolean {
  if (sourceNodeId === targetNodeId) return true;
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    const list = adjacency.get(edge.sourceNodeId) ?? [];
    list.push(edge.targetNodeId);
    adjacency.set(edge.sourceNodeId, list);
  }

  const visited = new Set<string>();
  const stack = [targetNodeId];

  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === sourceNodeId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    const neighbors = adjacency.get(current) ?? [];
    for (const next of neighbors) {
      stack.push(next);
    }
  }
  return false;
}
