# SVG Flow Studio

![CI Verification](https://github.com/cheng-aik/svg-flow-studio/actions/workflows/ci.yml/badge.svg)

An interactive **SVG Node-Graph & DAG Workflow Editor** built with **React 18**, **TypeScript**, and raw **SVG 2D Matrix Transforms**. Designed for building, inspecting, and validating data-pipeline topologies without external canvas dependencies.

## Key Engineering Highlights

- **Zero-Dependency SVG Viewport Engine**: Custom affine coordinate transformation (`screenToWorld` & cursor-anchored `zoomAroundScreenPoint`) supporting infinite pan, smooth wheel zoom (`25%` – `250%`), and dynamic `<pattern>` dot-grid alignment.
- **Parametric Cubic Bezier Edge Routing**: Real-time calculation of horizontal control points ($C_1, C_2$) and $t = 0.5$ analytical midpoints for interactive metric badges and directional markers.
- **DAG Cycle Prevention & Command History**: Depth-first reachability checks prevent cyclic connections during live port wiring, paired with an immutable snapshot Undo/Redo stack (`Ctrl+Z` / `Ctrl+Y`).
- **Deterministic Export & Verification**: Exports both standalone, bounding-box cropped `.svg` vector diagrams and structured JSON graph schemas.

## Architecture

```
src/
├── components/
│   ├── EdgeLayer.tsx       # Cubic Bezier <path> renderer, hit-targets & markers
│   ├── GridBackground.tsx  # Zoom-adaptive SVG <pattern> background grid
│   ├── InspectorPanel.tsx  # Live coordinate, port & metadata property editor
│   └── NodeCard.tsx        # Draggable SVG node surface & input/output port anchors
├── store/
│   └── graphState.ts       # Immutable Undo/Redo reducer & DFS cycle detector
├── types/
│   └── graph.ts            # Strict TypeScript interfaces for DAG nodes, ports & edges
└── utils/
    ├── exporter.ts         # Standalone SVG & JSON schema serializer
    └── geometry.ts         # Affine screen-to-world math, grid snapping & Bezier solver
```

## Getting Started

```bash
npm install
npm run dev
```

## Running Verification Tests

Unit tests validate coordinate transformations, cursor-focal zoom invariants, cubic Bezier midpoint math, and DAG cycle detection:

```bash
npm test
```
