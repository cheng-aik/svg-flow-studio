import { FlowNode, Point2D, ViewportTransform } from '../types/graph';

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2.5;

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(zoom.toFixed(4))));
}

/**
 * Converts a screen-space pointer point (relative to the SVG container)
 * into world-space SVG coordinates taking pan and zoom into account.
 */
export function screenToWorld(
  screenPoint: Point2D,
  viewport: ViewportTransform
): Point2D {
  return {
    x: (screenPoint.x - viewport.x) / viewport.zoom,
    y: (screenPoint.y - viewport.y) / viewport.zoom,
  };
}

/**
 * Computes an updated ViewportTransform that zooms around a specific screen-space
 * focal point (such as the cursor position) so the world point under the cursor
 * remains stationary after scaling.
 */
export function zoomAroundScreenPoint(
  viewport: ViewportTransform,
  screenAnchor: Point2D,
  nextZoomRaw: number
): ViewportTransform {
  const nextZoom = clampZoom(nextZoomRaw);
  const worldBefore = screenToWorld(screenAnchor, viewport);

  return {
    zoom: nextZoom,
    x: Number((screenAnchor.x - worldBefore.x * nextZoom).toFixed(2)),
    y: Number((screenAnchor.y - worldBefore.y * nextZoom).toFixed(2)),
  };
}

/**
 * Snaps a 2D coordinate to the nearest grid interval when grid snapping is enabled.
 */
export function snapToGrid(point: Point2D, gridSize = 16, enabled = true): Point2D {
  if (!enabled || gridSize <= 1) return point;
  return {
    x: Math.round(point.x / gridSize) * gridSize,
    y: Math.round(point.y / gridSize) * gridSize,
  };
}

/**
 * Computes a smooth horizontal cubic Bezier SVG path string `M ... C ...`
 * and its geometric midpoint for edge badge placement.
 */
export function computeCubicBezierPath(
  source: Point2D,
  target: Point2D,
  curvature = 0.45
): { path: string; labelPosition: Point2D } {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const horizontalOffset = Math.max(Math.abs(dx) * curvature, 64);

  const cp1x = source.x + horizontalOffset;
  const cp1y = source.y;
  const cp2x = target.x - horizontalOffset;
  const cp2y = target.y;

  // Evaluate cubic Bezier at t = 0.5
  const midX = 0.125 * source.x + 0.375 * cp1x + 0.375 * cp2x + 0.125 * target.x;
  const midY = 0.125 * source.y + 0.375 * cp1y + 0.375 * cp2y + 0.125 * target.y;

  return {
    path: `M ${source.x} ${source.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${target.x} ${target.y}`,
    labelPosition: {
      x: Math.round(midX * 10) / 10,
      y: Math.round((midY - (Math.abs(dy) < 20 ? 10 : 0)) * 10) / 10,
    },
  };
}

/**
 * Computes the exact world-space anchor coordinate for a given node port.
 */
export function getPortAnchorPoint(
  node: FlowNode,
  portId: string,
  direction: 'input' | 'output'
): Point2D {
  const list = direction === 'input' ? node.inputs : node.outputs;
  const index = Math.max(
    0,
    list.findIndex((p) => p.id === portId)
  );
  const headerOffset = 58;
  const portSpacing = 28;
  const y = node.position.y + headerOffset + index * portSpacing;
  const x = direction === 'input' ? node.position.x : node.position.x + node.width;

  return { x, y };
}

/**
 * Computes a ViewportTransform that centers and fits all nodes within the given
 * container dimensions with configurable padding.
 */
export function computeFitViewTransform(
  nodes: FlowNode[],
  containerWidth: number,
  containerHeight: number,
  padding = 64
): ViewportTransform {
  if (nodes.length === 0) {
    return { x: 40, y: 40, zoom: 1 };
  }

  const minX = Math.min(...nodes.map((n) => n.position.x));
  const minY = Math.min(...nodes.map((n) => n.position.y));
  const maxX = Math.max(...nodes.map((n) => n.position.x + n.width));
  const maxY = Math.max(...nodes.map((n) => n.position.y + n.height));

  const graphWidth = Math.max(1, maxX - minX);
  const graphHeight = Math.max(1, maxY - minY);

  const zoomX = (containerWidth - padding * 2) / graphWidth;
  const zoomY = (containerHeight - padding * 2) / graphHeight;
  const zoom = clampZoom(Math.min(zoomX, zoomY, 1.25));

  const centerX = minX + graphWidth / 2;
  const centerY = minY + graphHeight / 2;

  return {
    zoom,
    x: Number((containerWidth / 2 - centerX * zoom).toFixed(2)),
    y: Number((containerHeight / 2 - centerY * zoom).toFixed(2)),
  };
}

