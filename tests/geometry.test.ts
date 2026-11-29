import { describe, expect, it } from 'vitest';
import {
  computeCubicBezierPath,
  computeFitViewTransform,
  screenToWorld,
  snapToGrid,
  zoomAroundScreenPoint,
} from '../src/utils/geometry';
import { computeAutoLayoutNodes } from '../src/utils/autoLayout';
import { validateGraphSchema } from '../src/utils/exporter';
import { INITIAL_GRAPH, wouldCreateCycle } from '../src/store/graphState';

describe('SVG Viewport & Bezier Geometry Math', () => {
  it('converts screen coordinates to world coordinates accurately under zoom and pan', () => {
    const viewport = { x: 120, y: -40, zoom: 2 };
    const world = screenToWorld({ x: 320, y: 160 }, viewport);
    expect(world).toEqual({ x: 100, y: 100 });
  });

  it('preserves world focal point under cursor during zoomAroundScreenPoint', () => {
    const initialViewport = { x: 50, y: 80, zoom: 1 };
    const cursor = { x: 400, y: 300 };
    const worldUnderCursorBefore = screenToWorld(cursor, initialViewport);

    const nextViewport = zoomAroundScreenPoint(initialViewport, cursor, 1.5);
    const worldUnderCursorAfter = screenToWorld(cursor, nextViewport);

    expect(worldUnderCursorAfter.x).toBeCloseTo(worldUnderCursorBefore.x, 2);
    expect(worldUnderCursorAfter.y).toBeCloseTo(worldUnderCursorBefore.y, 2);
  });

  it('snaps coordinates to 16px grid intervals when enabled', () => {
    expect(snapToGrid({ x: 39, y: 101 }, 16, true)).toEqual({ x: 32, y: 96 });
    expect(snapToGrid({ x: 39, y: 101 }, 16, false)).toEqual({ x: 39, y: 101 });
  });

  it('computes valid cubic Bezier path and midpoint for horizontal node ports', () => {
    const { path, labelPosition } = computeCubicBezierPath(
      { x: 100, y: 100 },
      { x: 300, y: 200 }
    );
    expect(path).toMatch(/^M 100 100 C \d+(\.\d+)? 100, \d+(\.\d+)? 200, 300 200$/);
    expect(labelPosition).toEqual({ x: 200, y: 150 });
  });

  it('detects direct and transitive cycles in DAG topology', () => {
    const { edges } = INITIAL_GRAPH;
    // Existing chain: node-webhook -> node-parser -> node-router -> node-sink
    expect(wouldCreateCycle(edges, 'node-sink', 'node-webhook')).toBe(true);
    expect(wouldCreateCycle(edges, 'node-router', 'node-parser')).toBe(true);
    expect(wouldCreateCycle(edges, 'node-webhook', 'node-sink')).toBe(false);
  });

  it('assigns monotonically increasing X columns across topological DAG levels', () => {
    const arranged = computeAutoLayoutNodes(INITIAL_GRAPH.nodes, INITIAL_GRAPH.edges);
    const byId = new Map(arranged.map((n) => [n.id, n]));

    expect(byId.get('node-webhook')!.position.x).toBeLessThan(
      byId.get('node-parser')!.position.x
    );
    expect(byId.get('node-parser')!.position.x).toBeLessThan(
      byId.get('node-router')!.position.x
    );
    expect(byId.get('node-router')!.position.x).toBeLessThan(
      byId.get('node-sink')!.position.x
    );
  });

  it('computes centered fit-view viewport transform and handles empty node arrays safely', () => {
    expect(computeFitViewTransform([], 960, 640)).toEqual({ x: 40, y: 40, zoom: 1 });

    const fit = computeFitViewTransform(INITIAL_GRAPH.nodes, 1280, 720, 64);
    expect(fit.zoom).toBeGreaterThanOrEqual(0.25);
    expect(fit.zoom).toBeLessThanOrEqual(1.25);
    expect(Number.isFinite(fit.x)).toBe(true);
    expect(Number.isFinite(fit.y)).toBe(true);
  });

  it('validates imported DAG JSON schemas and rejects dangling edge references', () => {
    const validRes = validateGraphSchema(INITIAL_GRAPH);
    expect(validRes.valid).toBe(true);

    const brokenRes = validateGraphSchema({
      nodes: INITIAL_GRAPH.nodes,
      edges: [
        {
          id: 'bad-edge',
          sourceNodeId: 'node-webhook',
          sourcePortId: 'out-payload',
          targetNodeId: 'non-existent-node',
          targetPortId: 'in-raw',
        },
      ],
    });
    expect(brokenRes.valid).toBe(false);
    expect(brokenRes.error).toContain('unknown node');
  });
});
