import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Atom3D, Bond3D, ElementType } from '../types';
import { useCanvasDimensions } from '../hooks/useCanvasDimensions';

interface Molecule3DCanvasProps {
  atoms: Atom3D[];
  bonds: Bond3D[];
  selectedBond: { from: number; to: number } | null;
  className?: string;
}

interface ProjectedAtom {
  atom: Atom3D;
  x: number;
  y: number;
  depth: number;
  radius: number;
}

const atomColors: Record<ElementType, { fill: string; stroke: string; text: string }> = {
  C: { fill: '#1e293b', stroke: '#38bdf8', text: '#ffffff' },
  H: { fill: '#e2e8f0', stroke: '#64748b', text: '#334155' },
  CH3: { fill: '#0f766e', stroke: '#2dd4bf', text: '#ffffff' },
  OH: { fill: '#b91c1c', stroke: '#f87171', text: '#ffffff' },
  Cl: { fill: '#15803d', stroke: '#4ade80', text: '#ffffff' },
};

function atomLabel(atom: Atom3D): string {
  if (atom.element === 'C' && atom.ringIndex !== undefined) return `C${atom.ringIndex + 1}`;
  if (atom.element === 'CH3') return 'CH₃';
  return atom.element;
}

export default function Molecule3DCanvas({ atoms, bonds, selectedBond, className = '' }: Molecule3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLElement | null>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const [rotation, setRotation] = useState({ x: -0.3, y: 0.5 });
  const [isDragging, setIsDragging] = useState(false);
  const [zoom, setZoom] = useState(54);
  const dimensions = useCanvasDimensions(containerRef);

  const resetView = () => {
    setRotation({ x: -0.3, y: 0.5 });
    setZoom(54);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const deviceScale = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(dimensions.width * deviceScale);
    canvas.height = Math.round(dimensions.height * deviceScale);
    canvas.style.width = `${dimensions.width}px`;
    canvas.style.height = `${dimensions.height}px`;
  }, [dimensions]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const deviceScale = Math.max(1, window.devicePixelRatio || 1);
    context.setTransform(deviceScale, 0, 0, deviceScale, 0, 0);
    context.clearRect(0, 0, dimensions.width, dimensions.height);

    const cosX = Math.cos(rotation.x);
    const sinX = Math.sin(rotation.x);
    const cosY = Math.cos(rotation.y);
    const sinY = Math.sin(rotation.y);
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;
    const cameraDepth = 12;

    const projected: ProjectedAtom[] = atoms.map((atom) => {
      const x1 = atom.x * cosY - atom.z * sinY;
      const z1 = atom.x * sinY + atom.z * cosY;
      const y1 = atom.y;
      const x2 = x1;
      const y2 = y1 * cosX - z1 * sinX;
      const z2 = y1 * sinX + z1 * cosX;
      const perspective = cameraDepth / (cameraDepth + z2);
      const baseRadius = atom.element === 'C' ? 17 : atom.element === 'H' ? 9 : 20;
      return {
        atom,
        x: x2 * perspective * zoom + centerX,
        y: -y2 * perspective * zoom + centerY,
        depth: z2,
        radius: baseRadius * perspective,
      };
    });
    const byId = new Map(projected.map((item) => [item.atom.id, item]));

    const drawItems: { depth: number; draw: () => void }[] = [];
    bonds.forEach((bond) => {
      const from = byId.get(bond.fromId);
      const to = byId.get(bond.toId);
      if (!from || !to) return;
      const highlighted =
        selectedBond &&
        from.atom.element === 'C' &&
        to.atom.element === 'C' &&
        ((from.atom.ringIndex === selectedBond.from && to.atom.ringIndex === selectedBond.to) ||
          (from.atom.ringIndex === selectedBond.to && to.atom.ringIndex === selectedBond.from));
      drawItems.push({
        depth: (from.depth + to.depth) / 2,
        draw: () => {
          context.beginPath();
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
          context.lineCap = 'round';
          context.strokeStyle = highlighted ? '#f59e0b' : bond.type === 'ring' ? '#64748b' : '#94a3b8';
          context.lineWidth = highlighted ? 9 : bond.type === 'ring' ? 6 : 3;
          context.stroke();
          if (highlighted) {
            context.beginPath();
            context.moveTo(from.x, from.y);
            context.lineTo(to.x, to.y);
            context.strokeStyle = '#fef3c7';
            context.lineWidth = 3;
            context.stroke();
          }
        },
      });
    });

    projected.forEach((item) => {
      drawItems.push({
        depth: item.depth,
        draw: () => {
          const selected = selectedBond && item.atom.element === 'C' && (item.atom.ringIndex === selectedBond.from || item.atom.ringIndex === selectedBond.to);
          const colors = selected ? { fill: '#92400e', stroke: '#fbbf24', text: '#ffffff' } : atomColors[item.atom.element];
          context.beginPath();
          context.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
          context.fillStyle = colors.fill;
          context.fill();
          context.strokeStyle = colors.stroke;
          context.lineWidth = 1.5;
          context.stroke();
          context.fillStyle = colors.text;
          context.font = `600 ${item.atom.element === 'C' ? 11 : 9}px system-ui, sans-serif`;
          context.textAlign = 'center';
          context.textBaseline = 'middle';
          context.fillText(atomLabel(item.atom), item.x, item.y);
        },
      });
    });

    drawItems.sort((a, b) => b.depth - a.depth).forEach((item) => item.draw());
  }, [atoms, bonds, dimensions, rotation, selectedBond, zoom]);

  const handleKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const rotationStep = 0.12;
    if (event.key === 'ArrowLeft') setRotation((value) => ({ ...value, y: value.y - rotationStep }));
    else if (event.key === 'ArrowRight') setRotation((value) => ({ ...value, y: value.y + rotationStep }));
    else if (event.key === 'ArrowUp') setRotation((value) => ({ ...value, x: value.x - rotationStep }));
    else if (event.key === 'ArrowDown') setRotation((value) => ({ ...value, x: value.x + rotationStep }));
    else if (event.key === '+' || event.key === '=') setZoom((value) => Math.min(110, value + 8));
    else if (event.key === '-' || event.key === '_') setZoom((value) => Math.max(35, value - 8));
    else if (event.key === 'Home') resetView();
    else return;
    event.preventDefault();
  };

  const axisLabel = selectedBond ? `C${selectedBond.from + 1}에서 C${selectedBond.to + 1}` : '선택 없음';
  const ariaLabel = `탄소 고리 3차원 모식도. 강조된 뉴만 투영축은 ${axisLabel}. 마우스 드래그 또는 방향키로 회전하고 휠이나 더하기·빼기 키로 확대할 수 있습니다.`;

  return (
    <figure ref={containerRef} className={`soft-surface relative overflow-hidden rounded-lg border ${className}`} id="3d-molecule-container">
      <figcaption className="absolute left-3 top-3 z-10 text-xs font-bold text-cyan-300">3D 배좌 모식도</figcaption>
      <button
        type="button"
        onClick={resetView}
        className="absolute right-3 top-3 z-10 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500"
        id="btn-reset-3d-cam"
      >
        보기 초기화
      </button>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onMouseDown={(event) => {
          setIsDragging(true);
          dragStart.current = { x: event.clientX, y: event.clientY };
        }}
        onMouseMove={(event) => {
          if (!isDragging) return;
          const dx = event.clientX - dragStart.current.x;
          const dy = event.clientY - dragStart.current.y;
          setRotation((value) => ({ x: value.x - dy * 0.01, y: value.y + dx * 0.01 }));
          dragStart.current = { x: event.clientX, y: event.clientY };
        }}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
        onWheel={(event) => {
          event.preventDefault();
          setZoom((value) => Math.min(110, Math.max(35, value - event.deltaY * 0.1)));
        }}
        className="block h-full w-full cursor-grab focus:outline-none focus:ring-2 focus:ring-inset focus:ring-cyan-500 active:cursor-grabbing"
        id="canvas-3d-molecule"
      />
      <div className="absolute bottom-3 left-3 right-3 rounded border border-slate-800 bg-slate-900/90 px-2 py-1.5 text-center text-[11px] text-slate-400">
        드래그/방향키: 회전 · 휠/＋/－: 확대 · Home: 초기화 · 주황색 결합: 뉴만 시선축
      </div>
    </figure>
  );
}