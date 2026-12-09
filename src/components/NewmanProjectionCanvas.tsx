import { useEffect, useMemo, useRef } from 'react';
import { getNewmanProjectionData, NewmanBondOption, ProjectedNeighbor } from '../geometry';
import { Atom3D, Bond3D, ElementType } from '../types';
import { useCanvasDimensions } from '../hooks/useCanvasDimensions';

interface NewmanProjectionCanvasProps {
  atoms: Atom3D[];
  bonds: Bond3D[];
  selectedBond: NewmanBondOption;
  className?: string;
}

interface SphereStyle {
  label: string;
  light: string;
  base: string;
  dark: string;
  stroke: string;
  text: string;
}

const GROUP_STYLES: Record<ElementType, Omit<SphereStyle, 'label'>> = {
  C: { light: '#64748b', base: '#334155', dark: '#0f172a', stroke: '#475569', text: '#ffffff' },
  H: { light: '#ffffff', base: '#eef2f6', dark: '#cbd5e1', stroke: '#64748b', text: '#1e293b' },
  CH3: { light: '#14b8a6', base: '#0f766e', dark: '#064e3b', stroke: '#0d9488', text: '#ffffff' },
  OH: { light: '#f87171', base: '#dc2626', dark: '#7f1d1d', stroke: '#b91c1c', text: '#ffffff' },
  Cl: { light: '#4ade80', base: '#16a34a', dark: '#14532d', stroke: '#15803d', text: '#ffffff' },
};

function atomStyle(atom: Atom3D): SphereStyle {
  if (atom.element === 'C' && atom.ringIndex !== undefined) {
    return {
      label: `C${atom.ringIndex + 1}`,
      light: '#64748b',
      base: '#334155',
      dark: '#1e293b',
      stroke: '#475569',
      text: '#ffffff',
    };
  }
  const label = atom.element === 'CH3' ? 'CH₃' : atom.element;
  return { label, ...GROUP_STYLES[atom.element] };
}

function findClosestAnglePair(
  front: ProjectedNeighbor[],
  rear: ProjectedNeighbor[],
): { frontAngle: number; rearAngle: number } | null {
  let bestDiff = Infinity;
  let bestPair: { frontAngle: number; rearAngle: number } | null = null;
  front.forEach((f) => {
    rear.forEach((r) => {
      let diff = Math.abs(f.angle - r.angle);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < bestDiff) {
        bestDiff = diff;
        bestPair = { frontAngle: f.angle, rearAngle: r.angle };
      }
    });
  });
  return bestPair;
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

    // 순백 교과서형 캔버스 배경
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, dimensions.width, dimensions.height);

    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2 + 2;
    const rearRadius = 40;
    const bondRadius = Math.min(dimensions.width, dimensions.height) * 0.305;
    const visualOffset = projection.classification === '겹침' ? (7 * Math.PI) / 180 : 0;

    // 1. 최소 이면각 부채꼴 호(Dihedral Arc) 배경 렌더링 (각도 배지는 최상위 레이어에서 후순위 렌더링)
    let arcBadge: { x: number; y: number; text: string; stroke: string } | null = null;
    const closestPair = findClosestAnglePair(projection.front, projection.rear);
    if (closestPair) {
      const a1 = -closestPair.frontAngle;
      let a2 = -(closestPair.rearAngle + visualOffset);
      // shortest signed angle from a1 to a2
      let delta = a2 - a1;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      if (Math.abs(delta) < 0.09) {
        delta = delta >= 0 ? 0.11 : -0.11;
      }
      a2 = a1 + delta;

      const arcRadius = bondRadius * 0.58;
      const isEclipsed = projection.classification === '겹침';
      const isStaggered = projection.classification === '엇갈림';
      const sectorFill = isEclipsed
        ? 'rgba(225, 29, 72, 0.14)'
        : isStaggered
          ? 'rgba(21, 128, 61, 0.12)'
          : 'rgba(217, 119, 6, 0.14)';
      const arcStroke = isEclipsed ? '#be123c' : isStaggered ? '#15803d' : '#b45309';

      context.save();
      context.beginPath();
      context.moveTo(centerX, centerY);
      context.arc(centerX, centerY, arcRadius, a1, a2, delta < 0);
      context.closePath();
      context.fillStyle = sectorFill;
      context.fill();

      context.beginPath();
      context.arc(centerX, centerY, arcRadius, a1, a2, delta < 0);
      context.setLineDash([4, 3]);
      context.strokeStyle = arcStroke;
      context.lineWidth = 2;
      context.stroke();
      context.restore();

      const midAngle = a1 + delta / 2;
      const labelR = Math.max(rearRadius + 22, arcRadius + 14);
      arcBadge = {
        x: centerX + labelR * Math.cos(midAngle),
        y: centerY + labelR * Math.sin(midAngle),
        text: `${projection.minimumDihedral.toFixed(1)}°`,
        stroke: arcStroke,
      };
    }

    const drawAtomSphere = (neighbor: ProjectedNeighbor, x: number, y: number) => {
      const style = atomStyle(neighbor.atom);
      const radius = style.label.length >= 3 ? 16 : neighbor.atom.element === 'H' ? 12 : 14;
      const grad = context.createRadialGradient(x - radius * 0.32, y - radius * 0.32, 1.5, x, y, radius);
      grad.addColorStop(0, style.light);
      grad.addColorStop(0.58, style.base);
      grad.addColorStop(1, style.dark);

      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = grad;
      context.fill();
      context.strokeStyle = style.stroke;
      context.lineWidth = 1.5;
      context.stroke();

      context.fillStyle = style.text;
      context.font = '700 10.5px system-ui, -apple-system, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(style.label, x, y + 0.5);
    };

    // 2. 뒤 탄소 결합 (슬레이트)
    projection.rear.forEach((neighbor) => {
      const angle = neighbor.angle + visualOffset;
      const startX = centerX + rearRadius * Math.cos(angle);
      const startY = centerY - rearRadius * Math.sin(angle);
      const endX = centerX + bondRadius * Math.cos(angle);
      const endY = centerY - bondRadius * Math.sin(angle);
      context.beginPath();
      context.moveTo(startX, startY);
      context.lineTo(endX, endY);
      context.strokeStyle = neighbor.atom.isSubstituent ? '#94a3b8' : '#64748b';
      context.lineWidth = neighbor.atom.isSubstituent ? 4.2 : 7;
      context.lineCap = 'round';
      context.stroke();
      drawAtomSphere(neighbor, endX, endY);
    });

    // 3. 뒤 탄소 원 (순백 표면 + 앰버 테두리)
    context.beginPath();
    context.arc(centerX, centerY, rearRadius, 0, Math.PI * 2);
    context.fillStyle = '#ffffff';
    context.fill();
    context.strokeStyle = '#d97706';
    context.lineWidth = 3.5;
    context.stroke();

    // 4. 앞 탄소 결합 (스틸 틸)
    projection.front.forEach((neighbor) => {
      const endX = centerX + bondRadius * Math.cos(neighbor.angle);
      const endY = centerY - bondRadius * Math.sin(neighbor.angle);
      context.beginPath();
      context.moveTo(centerX, centerY);
      context.lineTo(endX, endY);
      context.strokeStyle = neighbor.atom.isSubstituent ? '#0e7490' : '#0d7490';
      context.lineWidth = neighbor.atom.isSubstituent ? 4.5 : 7;
      context.lineCap = 'round';
      context.stroke();
      drawAtomSphere(neighbor, endX, endY);
    });

    // 5. 앞 탄소 중심점 (스틸 틸 점)
    context.beginPath();
    context.arc(centerX, centerY, 7, 0, Math.PI * 2);
    context.fillStyle = '#ecfeff';
    context.fill();
    context.strokeStyle = '#0d7490';
    context.lineWidth = 2.6;
    context.stroke();

    // 6. 앞/뒤 탄소 고대비 라벨
    context.font = '800 11px system-ui, -apple-system, sans-serif';
    context.textAlign = 'center';
    context.fillStyle = '#0a586e';
    context.fillText(`C${selectedBond.from + 1} 앞`, centerX, centerY - 15);
    context.fillStyle = '#b45309';
    context.fillText(`C${selectedBond.to + 1} 뒤`, centerX, centerY + rearRadius + 16);

    // 7. 최소 이면각 배지를 최상위 레이어에 그려 원자 구체에 가리지 않도록 보장
    if (arcBadge) {
      context.save();
      context.font = '800 11px "Cascadia Mono", Consolas, monospace';
      const tw = context.measureText(arcBadge.text).width + 10;
      context.fillStyle = 'rgba(255, 255, 255, 0.96)';
      context.strokeStyle = arcBadge.stroke;
      context.lineWidth = 1.3;
      context.beginPath();
      context.roundRect(arcBadge.x - tw / 2, arcBadge.y - 9, tw, 18, 4);
      context.fill();
      context.stroke();
      context.fillStyle = arcBadge.stroke;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(arcBadge.text, arcBadge.x, arcBadge.y + 0.5);
      context.restore();
    }
  }, [dimensions, projection, selectedBond]);

  const badgeClass =
    projection.classification === '겹침'
      ? 'border-[#fecdd3] bg-[#fff1f2] text-[#be123c]'
      : projection.classification === '엇갈림'
        ? 'border-[#bbf7d0] bg-[#ecfdf5] text-[#15803d]'
        : 'border-[#fde68a] bg-[#fffbeb] text-[#b45309]';
  const ariaLabel = `${selectedBond.label} 뉴만 투영도. 가장 가까운 결합쌍 ${projection.referencePair}, 절대 이면각 ${projection.minimumDihedral}도, ${projection.classification} 형태.`;

  return (
    <figure
      ref={containerRef}
      className={`studio-card relative overflow-hidden ${className}`}
      id="newman-projection-container"
    >
      <figcaption className="absolute left-3 top-2.5 z-10 rounded-md border border-[#d4dce6] bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#0a586e]">
        뉴만 투영도 · <span className="tabular-num">{selectedBond.label}</span>
      </figcaption>
      <div className={`tabular-num absolute right-3 top-2.5 z-10 rounded-md border px-2.5 py-1 text-[11px] font-extrabold ${badgeClass}`}>
        {projection.classification} · {projection.minimumDihedral}°
      </div>
      <canvas ref={canvasRef} role="img" aria-label={ariaLabel} className="block h-full w-full" id="canvas-newman" />
      <div className="absolute bottom-2.5 left-3 right-3 rounded-md border border-[#d4dce6] bg-white/95 px-2.5 py-1 text-center text-[11px] font-semibold text-[#4b5563]">
        기준 결합쌍: <strong className="font-extrabold text-[#0a586e]">{projection.referencePair}</strong>
        {projection.classification === '겹침' && <span className="text-[#6b7280]"> · 뒤 결합은 식별용 7° 벌림 표시</span>}
      </div>
    </figure>
  );
}
