import { useEffect, useState, type RefObject } from 'react';

const MIN_CANVAS_SIZE = 280;
const DEFAULT_CANVAS_SIZE = 350;

export interface CanvasDimensions {
  width: number;
  height: number;
}

export function useCanvasDimensions(containerRef: RefObject<HTMLElement | null>): CanvasDimensions {
  const [dimensions, setDimensions] = useState<CanvasDimensions>({
    width: DEFAULT_CANVAS_SIZE,
    height: DEFAULT_CANVAS_SIZE,
  });

  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;

      const { width, height } = entry.contentRect;
      setDimensions({
        width: Math.max(width, MIN_CANVAS_SIZE),
        height: Math.max(height, MIN_CANVAS_SIZE),
      });
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, [containerRef]);

  return dimensions;
}
