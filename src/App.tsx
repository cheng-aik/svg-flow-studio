import React, { useEffect, useRef, useState } from 'react';
import { EdgeLayer } from './components/EdgeLayer';
import { GridBackground } from './components/GridBackground';
import { InspectorPanel } from './components/InspectorPanel';
import { Minimap } from './components/Minimap';
import { NodeCard } from './components/NodeCard';
import {
  GraphHistoryState,
  INITIAL_GRAPH,
  pushSnapshot,
  redoSnapshot,
  undoSnapshot,
  wouldCreateCycle,
} from './store/graphState';
import { FlowEdge, FlowNode, PendingConnection, Point2D, ViewportTransform } from './types/graph';
import { computeAutoLayoutNodes } from './utils/autoLayout';
import { exportStandaloneSvg, serializeGraphToJson } from './utils/exporter';
import {
  computeFitViewTransform,
  screenToWorld,
  snapToGrid,
  zoomAroundScreenPoint,
} from './utils/geometry';

export default function App() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [history, setHistory] = useState<GraphHistoryState>({
    past: [],
    present: INITIAL_GRAPH,
    future: [],
  });
  const [viewport, setViewport] = useState<ViewportTransform>({ x: 40, y: 40, zoom: 1 });
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('node-parser');
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string>('DAG ready');

  const [draggingNode, setDraggingNode] = useState<{
    nodeId: string;
    offset: Point2D;
  } | null>(null);
  const [panning, setPanning] = useState<{ startClient: Point2D; startOrigin: Point2D } | null>(
    null
  );
  const [pendingConn, setPendingConn] = useState<PendingConnection | null>(null);

  const { nodes, edges } = history.present;

  const commitGraph = (nextNodes: FlowNode[], nextEdges: FlowEdge[]) => {
    setHistory((prev) => pushSnapshot(prev, { nodes: nextNodes, edges: nextEdges }));
  };

  const handleStartNodeDrag = (nodeId: string, e: React.PointerEvent) => {
    e.stopPropagation();
    setSelectedNodeId(nodeId);
    setSelectedEdgeId(null);
    const node = nodes.find((n) => n.id === nodeId);
    if (!node || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const worldPt = screenToWorld(
      { x: e.clientX - rect.left, y: e.clientY - rect.top },
      viewport
    );
    setDraggingNode({
      nodeId,
      offset: {
        x: worldPt.x - node.position.x,
        y: worldPt.y - node.position.y,
      },
    });
  };

  const handleStartConnect = (
    nodeId: string,
    portId: string,
    anchor: Point2D,
    e: React.PointerEvent
  ) => {
    e.stopPropagation();
    setPendingConn({
      sourceNodeId: nodeId,
      sourcePortId: portId,
      startPoint: anchor,
      currentPoint: anchor,
    });
  };

  const handleCompleteConnect = (targetNodeId: string, targetPortId: string) => {
    if (!pendingConn) return;
    if (wouldCreateCycle(edges, pendingConn.sourceNodeId, targetNodeId)) {
      setStatusNotice('Blocked connection: cycle detected in DAG');
      setPendingConn(null);
      return;
    }

    const exists = edges.some(
      (edge) =>
        edge.sourceNodeId === pendingConn.sourceNodeId &&
        edge.sourcePortId === pendingConn.sourcePortId &&
        edge.targetNodeId === targetNodeId &&
        edge.targetPortId === targetPortId
    );
    if (!exists) {
      const newEdge: FlowEdge = {
        id: `edge-${Date.now()}`,
        sourceNodeId: pendingConn.sourceNodeId,
        sourcePortId: pendingConn.sourcePortId,
        targetNodeId,
        targetPortId,
        label: 'stream',
        animated: true,
      };
      commitGraph(nodes, [...edges, newEdge]);
      setStatusNotice(`Connected ${pendingConn.sourceNodeId} -> ${targetNodeId}`);
    }
    setPendingConn(null);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setPanning({
      startClient: { x: e.clientX, y: e.clientY },
      startOrigin: { x: viewport.x, y: viewport.y },
    });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const worldPt = screenToWorld(
      { x: e.clientX - rect.left, y: e.clientY - rect.top },
      viewport
    );

    if (draggingNode) {
      const rawPos = {
        x: worldPt.x - draggingNode.offset.x,
        y: worldPt.y - draggingNode.offset.y,
      };
      const snapped = snapToGrid(rawPos, 16, snapEnabled);
      setHistory((prev) => ({
        ...prev,
        present: {
          ...prev.present,
          nodes: prev.present.nodes.map((n) =>
            n.id === draggingNode.nodeId ? { ...n, position: snapped } : n
          ),
        },
      }));
    } else if (pendingConn) {
      setPendingConn({
        ...pendingConn,
        currentPoint: worldPt,
      });
    } else if (panning) {
      setViewport((prev) => ({
        ...prev,
        x: panning.startOrigin.x + (e.clientX - panning.startClient.x),
        y: panning.startOrigin.y + (e.clientY - panning.startClient.y),
      }));
    }
  };

  const handleCanvasPointerUp = () => {
    setDraggingNode(null);
    setPendingConn(null);
    setPanning(null);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const cursorScreen: Point2D = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setViewport((prev) => zoomAroundScreenPoint(prev, cursorScreen, prev.zoom * factor));
  };

  const handleAddNode = () => {
    const id = `node-${nodes.length + 1}`;
    const newNode: FlowNode = {
      id,
      title: `Transform Stage ${nodes.length + 1}`,
      subtitle: 'map(record => normalize(record))',
      category: 'transform',
      position: snapToGrid({ x: 320, y: 280 }, 16, snapEnabled),
      width: 220,
      height: 112,
      inputs: [{ id: 'in-default', label: 'Input', direction: 'input', dataType: 'json' }],
      outputs: [{ id: 'out-default', label: 'Output', direction: 'output', dataType: 'json' }],
    };
    commitGraph([...nodes, newNode], edges);
    setSelectedNodeId(id);
  };

  const handleAutoLayout = () => {
    const arranged = computeAutoLayoutNodes(nodes, edges);
    commitGraph(arranged, edges);
    setStatusNotice('Applied topological DAG auto-layout');
  };

  const handleFitView = () => {
    const rect = svgRef.current?.getBoundingClientRect();
    const width = rect?.width ?? 960;
    const height = rect?.height ?? 640;
    setViewport(computeFitViewTransform(nodes, width, height));
    setStatusNotice('Centered viewport to graph bounds');
  };

  const handleExportSvg = () => {
    const svgContent = exportStandaloneSvg(history.present);
    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flow-topology.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const jsonContent = serializeGraphToJson(history.present);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flow-schema.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteSelected = () => {
    if (selectedNodeId) {
      commitGraph(
        nodes.filter((n) => n.id !== selectedNodeId),
        edges.filter(
          (e) => e.sourceNodeId !== selectedNodeId && e.targetNodeId !== selectedNodeId
        )
      );
      setSelectedNodeId(null);
    } else if (selectedEdgeId) {
      commitGraph(
        nodes,
        edges.filter((e) => e.id !== selectedEdgeId)
      );
      setSelectedEdgeId(null);
    }
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;
  const selectedEdge = edges.find((e) => e.id === selectedEdgeId) ?? null;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditableInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditableInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          setHistory((h) => redoSnapshot(h));
        } else {
          setHistory((h) => undoSnapshot(h));
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        setHistory((h) => redoSnapshot(h));
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelected();
      } else if (e.key === 'Escape') {
        setPendingConn(null);
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodeId, selectedEdgeId, nodes, edges]);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100">
      <header className="h-12 border-b border-slate-800 px-4 flex items-center justify-between bg-slate-900/80">
        <div className="flex items-center gap-3">
          <span className="font-semibold tracking-tight text-sm text-sky-400">
            SVG Flow Studio
          </span>
          <span className="text-xs text-slate-400 border-l border-slate-800 pl-3">
            {statusNotice}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={handleAddNode}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded font-medium transition-colors"
          >
            + Add Node
          </button>
          <button
            onClick={handleAutoLayout}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded transition-colors"
          >
            Auto-Layout
          </button>
          <button
            onClick={handleFitView}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded transition-colors"
          >
            Fit View
          </button>
          <button
            onClick={handleExportSvg}
            className="bg-slate-800 hover:bg-slate-700 text-sky-300 px-2.5 py-1.5 rounded transition-colors"
          >
            Export SVG
          </button>
          <button
            onClick={handleExportJson}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1.5 rounded transition-colors"
          >
            JSON
          </button>
          <button
            onClick={() => setHistory((h) => undoSnapshot(h))}
            disabled={history.past.length === 0}
            className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-2.5 py-1.5 rounded"
          >
            Undo
          </button>
          <button
            onClick={() => setHistory((h) => redoSnapshot(h))}
            disabled={history.future.length === 0}
            className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-2.5 py-1.5 rounded"
          >
            Redo
          </button>
          <label className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded cursor-pointer">
            <input
              type="checkbox"
              checked={snapEnabled}
              onChange={(e) => setSnapEnabled(e.target.checked)}
            />
            Snap 16px
          </label>
          <span className="font-mono text-slate-400 px-2">
            {Math.round(viewport.zoom * 100)}%
          </span>
        </div>
      </header>

      <main className="flex-1 flex relative overflow-hidden">
        <div className="flex-1 relative">
          <svg
            ref={svgRef}
            className="w-full h-full cursor-default"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onWheel={handleWheel}
          >
            <GridBackground viewport={viewport} />
            <g transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.zoom})`}>
              <EdgeLayer
                nodes={nodes}
                edges={edges}
                selectedEdgeId={selectedEdgeId}
                onSelectEdge={(id) => {
                  setSelectedEdgeId(id);
                  setSelectedNodeId(null);
                }}
                pendingPath={
                  pendingConn
                    ? { start: pendingConn.startPoint, end: pendingConn.currentPoint }
                    : null
                }
              />
              {nodes.map((node) => (
                <NodeCard
                  key={node.id}
                  node={node}
                  selected={node.id === selectedNodeId}
                  onStartDrag={handleStartNodeDrag}
                  onStartConnect={handleStartConnect}
                  onCompleteConnect={handleCompleteConnect}
                />
              ))}
            </g>
          </svg>
          <Minimap nodes={nodes} viewport={viewport} selectedNodeId={selectedNodeId} />
        </div>

        <InspectorPanel
          selectedNode={selectedNode}
          selectedEdge={selectedEdge}
          onUpdateNode={(nodeId, patch) =>
            commitGraph(
              nodes.map((n) => (n.id === nodeId ? { ...n, ...patch } : n)),
              edges
            )
          }
          onUpdateEdge={(edgeId, patch) =>
            commitGraph(
              nodes,
              edges.map((e) => (e.id === edgeId ? { ...e, ...patch } : e))
            )
          }
          onDeleteSelected={handleDeleteSelected}
          totalNodes={nodes.length}
          totalEdges={edges.length}
        />
      </main>
    </div>
  );
}
