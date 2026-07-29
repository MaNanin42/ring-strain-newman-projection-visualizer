import { useEffect, useMemo, useRef } from 'react';
import { getNewmanProjectionData, NewmanBondOption, ProjectedNeighbor } from '../geometry';
import { Atom3D, Bond3D } from '../types';
import { useCanvasDimensions } from '../hooks/useCanvasDimensions';

interface NewmanProjectionCanvasProps {
  atoms: Atom3D[];
  bonds: Bond3D[];
  selectedBond: NewmanBondOption;
  className?: string;
}

function atomStyle(atom: Atom3D): { label: string; fill: string; stroke: string; text: string } {
  if (atom.element === 'C' && atom.ringIndex !== undefined) return { label: `C${atom.ringIndex + 1}`, fill: '#0f172a', stroke: '#38bdf8', text: '#e0f2fe' };
  if (atom.element === 'CH3') return { label: 'CH₃', fill: '#115e59', stroke: '#2dd4bf', text: '#ffffff' };
  if (atom.element === 'OH') return { label: 'OH', fill: '#7f1d1d', stroke: '#f87171', text: '#ffffff' };
  if (atom.element === 'Cl') return { label: 'Cl', fill: '#14532d', stroke: '#4ade80', text: '#ffffff' };
  return { label: 'H', fill: '#1e293b', stroke: '#64748b', text: '#e2e8f0' };
}

export default function NewmanProjectionCanvas({ atoms, bonds, selectedBond, className = '' }: NewmanProjectionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLElement | null>(null);
  const dimensions = useCanvasDimensions(containerRef);
  const projection = useMemo(() => getNewmanProjectionData(atoms, bonds, selectedBond), [atoms, bonds, selectedBond]);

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

    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2 + 4;
    const rearRadius = 36;
    const bondRadius = Math.min(dimensions.width, dimensions.height) * 0.29;
    const visualOffset = projection.classification === '겹침' ? (7 * Math.PI) / 180 : 0;

    const drawLabel = (neighbor: ProjectedNeighbor, x: number, y: number) => {
      const style = atomStyle(neighbor.atom);
      const radius = style.label.length >= 3 ? 15 : 12;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = style.fill;
      context.fill();
      context.strokeStyle = style.stroke;
      context.lineWidth = 1.5;
      context.stroke();
      context.fillStyle = style.text;
      context.font = '600 11px system-ui, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(style.label, x, y);
    };

    projection.rear.forEach((neighbor) => {
      const angle = neighbor.angle + visualOffset;
      const startX = centerX + rearRadius * Math.cos(angle);
      const startY = centerY - rearRadius * Math.sin(angle);
      const endX = centerX + bondRadius * Math.cos(angle);
      const endY = centerY - bondRadius * Math.sin(angle);
      context.beginPath();
      context.moveTo(startX, startY);
      context.lineTo(endX, endY);
      context.strokeStyle = '#64748b';
      context.lineWidth = neighbor.atom.isSubstituent ? 4 : 7;
      context.lineCap = 'round';
      context.stroke();
      drawLabel(neighbor, endX, endY);
    });

    context.beginPath();
    context.arc(centerX, centerY, rearRadius, 0, Math.PI * 2);
    context.fillStyle = '#0f172a';
    context.fill();
    context.strokeStyle = '#38bdf8';
    context.lineWidth = 4;
    context.stroke();

    projection.front.forEach((neighbor) => {
      const endX = centerX + bondRadius * Math.cos(neighbor.angle);
      const endY = centerY - bondRadius * Math.sin(neighbor.angle);
      context.beginPath();
      context.moveTo(centerX, centerY);
      context.lineTo(endX, endY);
      context.strokeStyle = neighbor.atom.isSubstituent ? '#cbd5e1' : '#38bdf8';
      context.lineWidth = neighbor.atom.isSubstituent ? 4 : 7;
      context.lineCap = 'round';
      context.stroke();
      drawLabel(neighbor, endX, endY);
    });

    context.beginPath();
    context.arc(centerX, centerY, 6, 0, Math.PI * 2);
    context.fillStyle = '#e0f2fe';
    context.fill();
    context.strokeStyle = '#0891b2';
    context.lineWidth = 2;
    context.stroke();

    context.font = '600 11px system-ui, sans-serif';
    context.textAlign = 'center';
    context.fillStyle = '#e2e8f0';
    context.fillText(`C${selectedBond.from + 1} 앞`, centerX, centerY - 13);
    context.fillStyle = '#94a3b8';
    context.fillText(`C${selectedBond.to + 1} 뒤`, centerX, centerY + rearRadius + 17);
  }, [dimensions, projection, selectedBond]);

  const badgeClass =
    projection.classification === '겹침'
      ? 'border-rose-700 bg-rose-950/70 text-rose-200'
      : projection.classification === '엇갈림'
        ? 'border-emerald-700 bg-emerald-950/70 text-emerald-200'
        : 'border-amber-700 bg-amber-950/70 text-amber-200';
  const ariaLabel = `${selectedBond.label} 뉴만 투영도. 가장 가까운 결합쌍 ${projection.referencePair}, 절대 이면각 ${projection.minimumDihedral}도, ${projection.classification} 형태.`;

  return (
    <figure ref={containerRef} className={`soft-surface relative overflow-hidden rounded-lg border ${className}`} id="newman-projection-container">
      <figcaption className="absolute left-3 top-3 z-10 text-xs font-bold text-cyan-300">뉴만 투영도 · {selectedBond.label}</figcaption>
      <div className={`absolute right-3 top-3 z-10 rounded border px-2 py-1 text-[11px] font-semibold ${badgeClass}`}>
        {projection.classification} · {projection.minimumDihedral}°
      </div>
      <canvas ref={canvasRef} role="img" aria-label={ariaLabel} className="block h-full w-full" id="canvas-newman" />
      <div className="absolute bottom-3 left-3 right-3 rounded border border-slate-800 bg-slate-900/90 px-2 py-1.5 text-center text-[11px] text-slate-300">
        판정 기준 결합쌍: <strong className="text-cyan-300">{projection.referencePair}</strong>
        {projection.classification === '겹침' && <span className="text-slate-500"> · 뒤 결합은 식별을 위해 7° 벌려 그림</span>}
      </div>
    </figure>
  );
}