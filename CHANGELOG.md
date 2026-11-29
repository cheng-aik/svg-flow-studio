# Changelog

All notable changes to **SVG Flow Studio** are documented in this file.

## [1.0.0] - 2026-11-29

### Added
- Strict JSON schema validator (`validateGraphSchema`) verifying node coordinates and edge referential integrity on import.
- Viewport bounding-box auto-centering (`computeFitViewTransform`) and toolbar **Fit View** trigger.
- Kahn topological sort and layered left-to-right DAG auto-layout (`computeAutoLayoutNodes`).
- Live SVG viewport minimap overlay and global keyboard shortcuts (`Ctrl+Z`, `Ctrl+Y`, `Delete`, `Escape`).

### Fixed
- Guarded empty-graph bounding-box division in `computeFitViewTransform`.
- Ignored global `Delete`/`Backspace` hotkeys when inspector text inputs hold active focus.
- Anchored wheel zoom focal point to cursor world coordinates (`zoomAroundScreenPoint`).

## [0.4.0] - 2026-11-18

### Added
- Interactive input/output port wiring with DFS cycle detection (`wouldCreateCycle`).
- Standalone `.svg` vector serializer and `.json` topology exporter.
- Core affine SVG viewport engine, 16px grid snapping, and parametric cubic Bezier edge routing.
