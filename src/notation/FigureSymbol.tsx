import { getFigureStroke, getShapePaths } from './figurenotes';
import type { FigureShapeName } from './types';

interface FigureSymbolProps {
  shape: FigureShapeName;
  color: string;
  size?: number;
  className?: string;
  title?: string;
}

/** Renders one Figurenotes glyph (SVG paths from NoodiMeister geometry). */
export function FigureSymbol({
  shape,
  color,
  size = 64,
  className,
  title,
}: FigureSymbolProps) {
  const paths = getShapePaths(shape);
  const { stroke, strokeWidth } = getFigureStroke(color);

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={title}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {paths.map((d) => (
        <path
          key={d}
          d={d}
          fill={color}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
