export type NodeCategory = 'trigger' | 'transform' | 'condition' | 'sink';

export type PortDirection = 'input' | 'output';

export interface NodePort {
  id: string;
  label: string;
  direction: PortDirection;
  dataType: 'json' | 'stream' | 'boolean' | 'any';
}

export interface Point2D {
  x: number;
  y: number;
}

export interface FlowNode {
  id: string;
  title: string;
  subtitle?: string;
  category: NodeCategory;
  position: Point2D;
  width: number;
  height: number;
  inputs: NodePort[];
  outputs: NodePort[];
  metadata?: Record<string, string | number | boolean>;
}

export interface FlowEdge {
  id: string;
  sourceNodeId: string;
  sourcePortId: string;
  targetNodeId: string;
  targetPortId: string;
  label?: string;
  animated?: boolean;
}

export interface ViewportTransform {
  x: number;
  y: number;
  zoom: number;
}

export interface FlowGraphSnapshot {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface PendingConnection {
  sourceNodeId: string;
  sourcePortId: string;
  startPoint: Point2D;
  currentPoint: Point2D;
}
