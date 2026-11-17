import React from 'react';
import { ViewportTransform } from '../types/graph';

interface GridBackgroundProps {
  viewport: ViewportTransform;
  gridSize?: number;
}

export const GridBackground: React.FC<GridBackgroundProps> = ({
  viewport,
  gridSize = 24,
}) => {
  const scaledGrid = gridSize * viewport.zoom;
  const offsetX = ((viewport.x % scaledGrid) + scaledGrid) % scaledGrid;
  const offsetY = ((viewport.y % scaledGrid) + scaledGrid) % scaledGrid;

  return (
    <>
      <defs>
        <pattern
          id="flow-minor-grid"
          width={scaledGrid}
          height={scaledGrid}
          patternUnits="userSpaceOnUse"
          x={offsetX}
          y={offsetY}
        >
          <circle
            cx={scaledGrid / 2}
            cy={scaledGrid / 2}
            r={Math.max(0.8, 1.2 * Math.min(1.2, viewport.zoom))}
            fill="rgba(148, 163, 184, 0.22)"
          />
        </pattern>
      </defs>
      <rect
        x="0"
        y="0"
        width="100%"
        height="100%"
        fill="url(#flow-minor-grid)"
        className="pointer-events-auto"
      />
    </>
  );
};
