import React from 'react';
import { FlowNode, NodeCategory, Point2D } from '../types/graph';
import { getPortAnchorPoint } from '../utils/geometry';

const CATEGORY_COLORS: Record<NodeCategory, { accent: string; badgeBg: string; label: string }> = {
  trigger: { accent: '#10b981', badgeBg: 'rgba(16, 185, 129, 0.14)', label: 'SOURCE' },
  transform: { accent: '#6366f1', badgeBg: 'rgba(99, 102, 241, 0.14)', label: 'TRANSFORM' },
  condition: { accent: '#f59e0b', badgeBg: 'rgba(245, 158, 11, 0.14)', label: 'ROUTER' },
  sink: { accent: '#ec4899', badgeBg: 'rgba(236, 72, 153, 0.14)', label: 'SINK' },
};

interface NodeCardProps {
  node: FlowNode;
  selected: boolean;
  onStartDrag: (nodeId: string, e: React.PointerEvent) => void;
  onStartConnect: (nodeId: string, portId: string, anchor: Point2D, e: React.PointerEvent) => void;
  onCompleteConnect: (targetNodeId: string, targetPortId: string) => void;
}

export const NodeCard: React.FC<NodeCardProps> = ({
  node,
  selected,
  onStartDrag,
  onStartConnect,
  onCompleteConnect,
}) => {
  const theme = CATEGORY_COLORS[node.category];

  return (
    <g
      transform={`translate(${node.position.x}, ${node.position.y})`}
      onPointerDown={(e) => onStartDrag(node.id, e)}
      className="cursor-grab active:cursor-grabbing"
    >
      {/* Card shadow / selection ring */}
      <rect
        x={-2}
        y={-2}
        width={node.width + 4}
        height={node.height + 4}
        rx={12}
        fill="none"
        stroke={selected ? '#38bdf8' : 'transparent'}
        strokeWidth={2}
      />

      {/* Main Node Surface */}
      <rect
        x={0}
        y={0}
        width={node.width}
        height={node.height}
        rx={10}
        fill="#0f172a"
        stroke={selected ? '#38bdf8' : '#1e293b'}
        strokeWidth={1.5}
      />

      {/* Top Category Accent Strip */}
      <path
        d={`M 10 0 H ${node.width - 10} A 10 10 0 0 1 ${node.width} 10 V 14 H 0 V 10 A 10 10 0 0 1 10 0 Z`}
        fill={theme.accent}
        fillOpacity={0.85}
      />

      {/* Title & Category Badge */}
      <text
        x={14}
        y={32}
        fill="#f8fafc"
        fontSize={13}
        fontWeight={600}
      >
        {node.title}
      </text>

      {node.subtitle && (
        <text
          x={14}
          y={48}
          fill="#94a3b8"
          fontSize={10.5}
          fontFamily="monospace"
        >
          {node.subtitle}
        </text>
      )}

      {/* Divider */}
      <line
        x1={10}
        y1={56}
        x2={node.width - 10}
        y2={56}
        stroke="#1e293b"
        strokeWidth={1}
      />

      {/* Input Ports (Left Side) */}
      {node.inputs.map((port, idx) => {
        const localY = 58 + idx * 28;
        return (
          <g
            key={port.id}
            transform={`translate(0, ${localY})`}
            onPointerUp={(e) => {
              e.stopPropagation();
              onCompleteConnect(node.id, port.id);
            }}
          >
            <circle
              cx={0}
              cy={0}
              r={6}
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth={2}
              className="cursor-crosshair hover:scale-125 transition-transform"
            />
            <text x={12} y={4} fill="#cbd5e1" fontSize={11}>
              {port.label}
            </text>
          </g>
        );
      })}

      {/* Output Ports (Right Side) */}
      {node.outputs.map((port, idx) => {
        const localY = 58 + idx * 28;
        return (
          <g
            key={port.id}
            transform={`translate(${node.width}, ${localY})`}
            onPointerDown={(e) => {
              e.stopPropagation();
              const anchor = getPortAnchorPoint(node, port.id, 'output');
              onStartConnect(node.id, port.id, anchor, e);
            }}
          >
            <circle
              cx={0}
              cy={0}
              r={6}
              fill="#6366f1"
              stroke="#e0e7ff"
              strokeWidth={2}
              className="cursor-crosshair hover:scale-125 transition-transform"
            />
            <text x={-12} y={4} textAnchor="end" fill="#cbd5e1" fontSize={11}>
              {port.label}
            </text>
          </g>
        );
      })}
    </g>
  );
};
