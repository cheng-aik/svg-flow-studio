import React from 'react';
import { FlowNode, ViewportTransform } from '../types/graph';

interface MinimapProps {
  nodes: FlowNode[];
  viewport: ViewportTransform;
  selectedNodeId: string | null;
}

const WORLD_W = 1600;
const WORLD_H = 1000;
const MAP_W = 176;
const MAP_H = 110;

export const Minimap: React.FC<MinimapProps> = ({ nodes, viewport, selectedNodeId }) => {
  const scaleX = MAP_W / WORLD_W;
  const scaleY = MAP_H / WORLD_H;

  // Approximate visible viewport rectangle in world coordinates
  const viewWorldX = -viewport.x / viewport.zoom;
  const viewWorldY = -viewport.y / viewport.zoom;
  const viewWorldW = 960 / viewport.zoom;
  const viewWorldH = 640 / viewport.zoom;

  return (
    <div className="absolute bottom-4 right-4 rounded-lg border border-slate-800 bg-slate-900/90 backdrop-blur p-1.5 shadow-xl pointer-events-none">
      <div className="text-[10px] font-mono text-slate-400 px-1 pb-1 flex justify-between">
        <span>MINIMAP</span>
        <span>{Math.round(viewport.zoom * 100)}%</span>
      </div>
      <svg width={MAP_W} height={MAP_H} className="bg-slate-950 rounded border border-slate-800/80">
        {nodes.map((n) => (
          <rect
            key={n.id}
            x={Math.max(0, n.position.x * scaleX)}
            y={Math.max(0, n.position.y * scaleY)}
            width={Math.max(6, n.width * scaleX)}
            height={Math.max(4, n.height * scaleY)}
            rx={2}
            fill={n.id === selectedNodeId ? '#38bdf8' : '#6366f1'}
            fillOpacity={0.85}
          />
        ))}
        <rect
          x={viewWorldX * scaleX}
          y={viewWorldY * scaleY}
          width={viewWorldW * scaleX}
          height={viewWorldH * scaleY}
          fill="rgba(56, 189, 248, 0.08)"
          stroke="#38bdf8"
          strokeWidth={1}
          strokeDasharray="2 2"
        />
      </svg>
    </div>
  );
};
