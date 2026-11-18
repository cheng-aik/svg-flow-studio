import React from 'react';
import { FlowEdge, FlowNode, NodeCategory } from '../types/graph';

interface InspectorPanelProps {
  selectedNode: FlowNode | null;
  selectedEdge: FlowEdge | null;
  onUpdateNode: (nodeId: string, patch: Partial<FlowNode>) => void;
  onUpdateEdge: (edgeId: string, patch: Partial<FlowEdge>) => void;
  onDeleteSelected: () => void;
  totalNodes: number;
  totalEdges: number;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  selectedNode,
  selectedEdge,
  onUpdateNode,
  onUpdateEdge,
  onDeleteSelected,
  totalNodes,
  totalEdges,
}) => {
  return (
    <aside className="w-80 border-l border-slate-800 bg-slate-900/90 backdrop-blur-md p-4 flex flex-col justify-between text-xs">
      <div className="space-y-4">
        <div className="border-b border-slate-800 pb-3">
          <h2 className="text-sm font-semibold text-slate-100">Inspector & Telemetry</h2>
          <p className="text-slate-400 mt-0.5">
            DAG Topology: {totalNodes} nodes · {totalEdges} edges
          </p>
        </div>

        {selectedNode ? (
          <div className="space-y-3">
            <div>
              <label className="block text-slate-400 mb-1">Node ID</label>
              <div className="font-mono bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-300">
                {selectedNode.id}
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Title</label>
              <input
                type="text"
                value={selectedNode.title}
                onChange={(e) => onUpdateNode(selectedNode.id, { title: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Subtitle / Expression</label>
              <input
                type="text"
                value={selectedNode.subtitle ?? ''}
                onChange={(e) => onUpdateNode(selectedNode.id, { subtitle: e.target.value })}
                className="w-full font-mono bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Category</label>
              <select
                value={selectedNode.category}
                onChange={(e) =>
                  onUpdateNode(selectedNode.id, {
                    category: e.target.value as NodeCategory,
                  })
                }
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100"
              >
                <option value="trigger">Source / Trigger</option>
                <option value="transform">Transform / Parser</option>
                <option value="condition">Condition / Router</option>
                <option value="sink">Storage Sink</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-400 mb-1">X Coord (px)</label>
                <input
                  type="number"
                  value={Math.round(selectedNode.position.x)}
                  onChange={(e) =>
                    onUpdateNode(selectedNode.id, {
                      position: {
                        ...selectedNode.position,
                        x: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full font-mono bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Y Coord (px)</label>
                <input
                  type="number"
                  value={Math.round(selectedNode.position.y)}
                  onChange={(e) =>
                    onUpdateNode(selectedNode.id, {
                      position: {
                        ...selectedNode.position,
                        y: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full font-mono bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200"
                />
              </div>
            </div>

            <button
              onClick={onDeleteSelected}
              className="w-full mt-2 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-800/60 rounded py-1.5 font-medium transition-colors"
            >
              Delete Node
            </button>
          </div>
        ) : selectedEdge ? (
          <div className="space-y-3">
            <div>
              <label className="block text-slate-400 mb-1">Edge ID</label>
              <div className="font-mono bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-300">
                {selectedEdge.id}
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Edge Metric / Label</label>
              <input
                type="text"
                value={selectedEdge.label ?? ''}
                onChange={(e) => onUpdateEdge(selectedEdge.id, { label: e.target.value })}
                className="w-full font-mono bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100"
              />
            </div>

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={Boolean(selectedEdge.animated)}
                onChange={(e) =>
                  onUpdateEdge(selectedEdge.id, { animated: e.target.checked })
                }
              />
              Animated Stream Dash
            </label>

            <button
              onClick={onDeleteSelected}
              className="w-full mt-2 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-800/60 rounded py-1.5 font-medium transition-colors"
            >
              Remove Connection
            </button>
          </div>
        ) : (
          <div className="text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-lg p-3 leading-relaxed">
            Select any SVG node or cubic Bezier edge on the canvas to inspect coordinates,
            edit labels, or verify port bindings. Drag from any right-hand output port to a
            left-hand input port to wire a new edge.
          </div>
        )}
      </div>

      <div className="border-t border-slate-800 pt-3 text-[11px] text-slate-400 space-y-1">
        <div className="flex justify-between">
          <span>Pan Canvas</span>
          <span className="font-mono text-slate-300">Drag Empty Space</span>
        </div>
        <div className="flex justify-between">
          <span>Zoom Viewport</span>
          <span className="font-mono text-slate-300">Mouse Wheel</span>
        </div>
        <div className="flex justify-between">
          <span>Undo / Redo</span>
          <span className="font-mono text-slate-300">Ctrl+Z / Ctrl+Y</span>
        </div>
      </div>
    </aside>
  );
};
