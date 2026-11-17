import React from 'react';
import { FlowEdge, FlowNode, Point2D } from '../types/graph';
import { computeCubicBezierPath, getPortAnchorPoint } from '../utils/geometry';

interface EdgeLayerProps {
  nodes: FlowNode[];
  edges: FlowEdge[];
  selectedEdgeId: string | null;
  onSelectEdge: (edgeId: string) => void;
  pendingPath?: { start: Point2D; end: Point2D } | null;
}

export const EdgeLayer: React.FC<EdgeLayerProps> = ({
  nodes,
  edges,
  selectedEdgeId,
  onSelectEdge,
  pendingPath,
}) => {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <g className="edges-layer">
      <defs>
        <marker
          id="edge-arrow"
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#6366f1" />
        </marker>
        <marker
          id="edge-arrow-selected"
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#38bdf8" />
        </marker>
      </defs>

      {edges.map((edge) => {
        const sourceNode = nodeMap.get(edge.sourceNodeId);
        const targetNode = nodeMap.get(edge.targetNodeId);
        if (!sourceNode || !targetNode) return null;

        const sourcePt = getPortAnchorPoint(sourceNode, edge.sourcePortId, 'output');
        const targetPt = getPortAnchorPoint(targetNode, edge.targetPortId, 'input');
        const { path, labelPosition } = computeCubicBezierPath(sourcePt, targetPt);
        const isSelected = edge.id === selectedEdgeId;

        return (
          <g
            key={edge.id}
            onClick={(e) => {
              e.stopPropagation();
              onSelectEdge(edge.id);
            }}
            className="cursor-pointer group"
          >
            {/* Wide invisible hit target for easy clicking */}
            <path d={path} fill="none" stroke="transparent" strokeWidth={14} />

            {/* Outer glow when selected */}
            {isSelected && (
              <path
                d={path}
                fill="none"
                stroke="rgba(56, 189, 248, 0.28)"
                strokeWidth={7}
                strokeLinecap="round"
              />
            )}

            {/* Main Bezier curve */}
            <path
              d={path}
              fill="none"
              stroke={isSelected ? '#38bdf8' : '#6366f1'}
              strokeWidth={isSelected ? 2.6 : 2}
              strokeDasharray={edge.animated ? '6 4' : undefined}
              markerEnd={isSelected ? 'url(#edge-arrow-selected)' : 'url(#edge-arrow)'}
              className="transition-colors duration-150 group-hover:stroke-sky-400"
            />

            {edge.label && (
              <g transform={`translate(${labelPosition.x}, ${labelPosition.y})`}>
                <rect
                  x={-38}
                  y={-11}
                  width={76}
                  height={20}
                  rx={5}
                  fill="#0f172a"
                  stroke={isSelected ? '#38bdf8' : '#334155'}
                  strokeWidth={1}
                />
                <text
                  x={0}
                  y={3}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize={10}
                  fontFamily="monospace"
                >
                  {edge.label}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {pendingPath && (
        <path
          d={computeCubicBezierPath(pendingPath.start, pendingPath.end).path}
          fill="none"
          stroke="#38bdf8"
          strokeWidth={2}
          strokeDasharray="5 5"
          className="pointer-events-none"
        />
      )}
    </g>
  );
};
