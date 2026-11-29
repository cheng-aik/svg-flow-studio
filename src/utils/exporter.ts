import { FlowGraphSnapshot } from '../types/graph';
import { computeCubicBezierPath, getPortAnchorPoint } from './geometry';

/**
 * Validates an untrusted JSON payload against the FlowGraphSnapshot schema
 * before importing it into the editor state.
 */
export function validateGraphSchema(payload: unknown): {
  valid: boolean;
  error?: string;
  snapshot?: FlowGraphSnapshot;
} {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Root payload must be a JSON object' };
  }

  const candidate = (payload as Record<string, unknown>).graph ?? payload;
  if (!candidate || typeof candidate !== 'object') {
    return { valid: false, error: 'Missing graph container object' };
  }

  const { nodes, edges } = candidate as Record<string, unknown>;
  if (!Array.isArray(nodes) || !Array.isArray(edges)) {
    return { valid: false, error: 'Graph must contain nodes[] and edges[] arrays' };
  }

  const nodeIds = new Set<string>();
  for (const n of nodes) {
    if (!n || typeof n !== 'object' || typeof (n as { id?: unknown }).id !== 'string') {
      return { valid: false, error: 'Every node must have a string id' };
    }
    const pos = (n as { position?: { x?: unknown; y?: unknown } }).position;
    if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number') {
      return { valid: false, error: `Node ${(n as { id: string }).id} has invalid position` };
    }
    nodeIds.add((n as { id: string }).id);
  }

  for (const e of edges) {
    if (!e || typeof e !== 'object') {
      return { valid: false, error: 'Malformed edge entry' };
    }
    const src = (e as { sourceNodeId?: unknown }).sourceNodeId;
    const dst = (e as { targetNodeId?: unknown }).targetNodeId;
    if (typeof src !== 'string' || typeof dst !== 'string') {
      return { valid: false, error: 'Edge requires string sourceNodeId and targetNodeId' };
    }
    if (!nodeIds.has(src) || !nodeIds.has(dst)) {
      return { valid: false, error: `Edge references unknown node (${src} -> ${dst})` };
    }
  }

  return { valid: true, snapshot: candidate as FlowGraphSnapshot };
}

export function serializeGraphToJson(snapshot: FlowGraphSnapshot): string {
  return JSON.stringify(
    {
      schemaVersion: '1.0.0',
      exportedAt: new Date().toISOString(),
      metrics: {
        nodeCount: snapshot.nodes.length,
        edgeCount: snapshot.edges.length,
      },
      graph: snapshot,
    },
    null,
    2
  );
}

/**
 * Generates a standalone, standards-compliant SVG string of the entire node graph
 * with computed bounding boxes and embedded cubic Bezier paths.
 */
export function exportStandaloneSvg(snapshot: FlowGraphSnapshot): string {
  const padding = 48;
  const xs = snapshot.nodes.flatMap((n) => [n.position.x, n.position.x + n.width]);
  const ys = snapshot.nodes.flatMap((n) => [n.position.y, n.position.y + n.height]);

  const minX = (xs.length ? Math.min(...xs) : 0) - padding;
  const minY = (ys.length ? Math.min(...ys) : 0) - padding;
  const maxX = (xs.length ? Math.max(...xs) : 800) + padding;
  const maxY = (ys.length ? Math.max(...ys) : 600) + padding;
  const width = Math.max(400, maxX - minX);
  const height = Math.max(300, maxY - minY);

  const nodeMap = new Map(snapshot.nodes.map((n) => [n.id, n]));

  const edgeElements = snapshot.edges
    .map((edge) => {
      const src = nodeMap.get(edge.sourceNodeId);
      const dst = nodeMap.get(edge.targetNodeId);
      if (!src || !dst) return '';
      const p1 = getPortAnchorPoint(src, edge.sourcePortId, 'output');
      const p2 = getPortAnchorPoint(dst, edge.targetPortId, 'input');
      const { path } = computeCubicBezierPath(p1, p2);
      return `  <path d="${path}" fill="none" stroke="#6366f1" stroke-width="2" />`;
    })
    .filter(Boolean)
    .join('\n');

  const nodeElements = snapshot.nodes
    .map(
      (n) =>
        `  <g transform="translate(${n.position.x}, ${n.position.y})">
    <rect width="${n.width}" height="${n.height}" rx="10" fill="#0f172a" stroke="#334155" stroke-width="1.5" />
    <text x="14" y="32" fill="#f8fafc" font-family="sans-serif" font-size="13" font-weight="600">${n.title}</text>
  </g>`
    )
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${width} ${height}" width="${width}" height="${height}">
  <rect x="${minX}" y="${minY}" width="${width}" height="${height}" fill="#020617" />
${edgeElements}
${nodeElements}
</svg>`;
}
