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

interface SpherePalette {
  light: string;
  base: string;
  dark: string;
  stroke: string;
  text: string;
}

const ATOM_PALETTES: Record<ElementType, SpherePalette> = {
  C: { light: '#64748b', base: '#334155', dark: '#0f172a', stroke: '#475569', text: '#ffffff' },
  H: { light: '#ffffff', base: '#e2e8f0', dark: '#94a3b8', stroke: '#64748b', text: '#1e293b' },
  CH3: { light: '#14b8a6', base: '#0f766e', dark: '#064e3b', stroke: '#0d9488', text: '#ffffff' },
  OH: { light: '#f87171', base: '#dc2626', dark: '#7f1d1d', stroke: '#b91c1c', text: '#ffffff' },
  Cl: { light: '#4ade80', base: '#16a34a', dark: '#14532d', stroke: '#15803d', text: '#ffffff' },
};

const FRONT_CARBON_PALETTE: SpherePalette = {
  light: '#22d3ee',
  base: '#0d7490',
  dark: '#084c61',
  stroke: '#0e7490',
  text: '#ffffff',
};

const REAR_CARBON_PALETTE: SpherePalette = {
  light: '#fbbf24',
  base: '#d97706',
  dark: '#92400e',
  stroke: '#b45309',
  text: '#ffffff',
};

function atomLabel(atom: Atom3D): string {
  if (atom.element === 'C' && atom.ringIndex !== undefined) return `C${atom.ringIndex + 1}`;
  if (atom.element === 'CH3') return 'CH₃';
  return atom.element;
}

function drawShadedSphere(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  palette: SpherePalette,
  label: string,
  fontSize: number,
) {
  const grad = context.createRadialGradient(
    x - radius * 0.34,
    y - radius * 0.34,
    radius * 0.1,
    x,
    y,
    radius,
  );
  grad.addColorStop(0, palette.light);
  grad.addColorStop(0.55, palette.base);
  grad.addColorStop(1, palette.dark);

  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fillStyle = grad;
  context.fill();
  context.strokeStyle = palette.stroke;
  context.lineWidth = 1.4;
  context.stroke();

  // 스페큘러 하이라이트
  context.beginPath();
  context.arc(x - radius * 0.3, y - radius * 0.3, Math.max(1.5, radius * 0.2), 0, Math.PI * 2);
  context.fillStyle = 'rgba(255, 255, 255, 0.35)';
  context.fill();

  context.fillStyle = palette.text;
  context.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(label, x, y + 0.5);
}

export default function Molecule3DCanvas({ atoms, bonds, selectedBond, className = '' }: Molecule3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLElement | null>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const [rotation, setRotation] = useState({ x: -0.32, y: 0.48 });
  const [isDragging, setIsDragging] = useState(false);
  const [zoom, setZoom] = useState(58);
  const dimensions = useCanvasDimensions(containerRef);

  const resetView = () => {
    setRotation({ x: -0.32, y: 0.48 });
    setZoom(58);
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

    // 순백 캔버스 배경
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, dimensions.width, dimensions.height);

    const cosX = Math.cos(rotation.x);
    const sinX = Math.sin(rotation.x);
    const cosY = Math.cos(rotation.y);
    const sinY = Math.sin(rotation.y);
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2 - 4;
    const cameraDepth = 12;

    const projected: ProjectedAtom[] = atoms.map((atom) => {
      const x1 = atom.x * cosY - atom.z * sinY;
      const z1 = atom.x * sinY + atom.z * cosY;
      const y1 = atom.y;
      const x2 = x1;
      const y2 = y1 * cosX - z1 * sinX;
      const z2 = y1 * sinX + z1 * cosX;
      const perspective = cameraDepth / (cameraDepth + z2);
      const baseRadius = atom.element === 'C' ? 17.5 : atom.element === 'H' ? 10 : 19.5;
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
      const avgDepth = (from.depth + to.depth) / 2;
      const highlighted =
        selectedBond &&
        from.atom.element === 'C' &&
        to.atom.element === 'C' &&
        ((from.atom.ringIndex === selectedBond.from && to.atom.ringIndex === selectedBond.to) ||
          (from.atom.ringIndex === selectedBond.to && to.atom.ringIndex === selectedBond.from));

      drawItems.push({
        depth: avgDepth,
        draw: () => {
          context.beginPath();
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
          context.lineCap = 'round';
          if (highlighted) {
            context.strokeStyle = '#d97706';
            context.lineWidth = 9.5;
            context.stroke();
            context.beginPath();
            context.moveTo(from.x, from.y);
            context.lineTo(to.x, to.y);
            context.strokeStyle = '#fef3c7';
            context.lineWidth = 3.2;
            context.stroke();
          } else {
            const depthShade = avgDepth < 0 ? 1 : 0.72;
            context.strokeStyle =
              bond.type === 'ring'
                ? `rgba(71, 85, 105, ${0.88 * depthShade})`
                : `rgba(148, 163, 184, ${0.9 * depthShade})`;
            context.lineWidth = bond.type === 'ring' ? 5.8 : 3.2;
            context.stroke();
          }
        },
      });
    });

    projected.forEach((item) => {
      drawItems.push({
        depth: item.depth,
        draw: () => {
          const isFrontC = selectedBond && item.atom.element === 'C' && item.atom.ringIndex === selectedBond.from;
          const isRearC = selectedBond && item.atom.element === 'C' && item.atom.ringIndex === selectedBond.to;
          const palette = isFrontC
            ? FRONT_CARBON_PALETTE
            : isRearC
              ? REAR_CARBON_PALETTE
              : ATOM_PALETTES[item.atom.element];
          const fontSize = item.atom.element === 'C' ? 10.5 : item.atom.element === 'H' ? 8.5 : 9.5;
          drawShadedSphere(context, item.x, item.y, item.radius, palette, atomLabel(item.atom), fontSize);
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
    <figure
      ref={containerRef}
      className={`studio-card relative overflow-hidden ${className}`}
      id="3d-molecule-container"
    >
      <figcaption className="absolute left-3 top-2.5 z-10 flex items-center gap-2 rounded-md border border-[#d4dce6] bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#0a586e]">
        <span>3D 배좌 모식도</span>
        {selectedBond && (
          <span className="tabular-num text-[11px] font-bold text-[#4b5563]">
            · C{selectedBond.from + 1}→C{selectedBond.to + 1}
          </span>
        )}
      </figcaption>
      <button
        type="button"
        onClick={resetView}
        className="absolute right-3 top-2.5 z-10 rounded-md border border-[#d4dce6] bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#374151] hover:border-[#0d7490] hover:text-[#0a586e] focus:outline-none focus:ring-2 focus:ring-[#0d7490]"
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
        className="block h-full w-full cursor-grab focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#0d7490] active:cursor-grabbing"
        id="canvas-3d-molecule"
      />
      <div className="absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-md border border-[#d4dce6] bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#4b5563]">
        <span className="inline-flex items-center gap-1">
          <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#0d7490]" aria-hidden="true" />앞 탄소(틸)
        </span>
        <span className="inline-flex items-center gap-1">
          <i className="inline-block h-2.5 w-2.5 rounded-full bg-[#d97706]" aria-hidden="true" />뒤 탄소(앰버)
        </span>
        <span>· 드래그/방향키 회전 · 휠/＋/－ 확대 · Home 초기화</span>
      </div>
    </figure>
  );
}
