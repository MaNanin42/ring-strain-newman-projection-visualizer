import { AlertTriangle, BookOpen, Ruler, Sigma } from 'lucide-react';
import { calculateEnergy, calculateMolecularFormula } from '../chemistry';
import { CYCLOHEXANE_CONFORMATIONS, MODEL_REFERENCES, RING_DATA } from '../data';
import { measureRingGeometry } from '../geometry';
import { Atom3D, MoleculeConfig, StrainLevel } from '../types';

interface StrainDashboardProps {
  config: MoleculeConfig;
  atoms: Atom3D[];
  className?: string;
}

const levelClass: Record<StrainLevel, string> = {
  낮음: 'border-[#bbf7d0] bg-[#ecfdf5] text-[#15803d]',
  중간: 'border-[#fde68a] bg-[#fffbeb] text-[#b45309]',
  높음: 'border-[#fecdd3] bg-[#fff1f2] text-[#be123c]',
};

export default function StrainDashboard({ config, atoms, className = '' }: StrainDashboardProps) {
  const ringInfo = RING_DATA[config.size];
  const energy = calculateEnergy(config);
  const formula = calculateMolecularFormula(config);
  const geometry = measureRingGeometry(atoms, config.size);
  const conformation =
    config.size === 6 && config.conformation !== 'reference' ? CYCLOHEXANE_CONFORMATIONS[config.conformation] : null;
  const modelTitle = conformation ? `${conformation.nameKr} (${conformation.nameEn})` : ringInfo.conformationName;

  const scaleMax = 30;
  const refBarPct = Math.min(100, (energy.referenceRingEnergy / scaleMax) * 100);
  const axialBarPct = Math.min(100 - refBarPct, (energy.axialPenalty / scaleMax) * 100);

  return (
    <div className={`studio-card p-3.5 ${className}`} id="chemistry-strain-dashboard">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#d4dce6] pb-2.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-black text-[#111827]" id="molecule-korean-name">
              {ringInfo.nameKr}
            </h2>
            <span className="rounded-md border border-[#bae6fd] bg-[#ecfeff] px-2 py-0.5 text-xs font-bold text-[#0a586e]">
              {modelTitle}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#4b5563]">
            {ringInfo.nameEn} · 화면의 구조는 결합 관계와 배좌를 비교하기 위한 교육용 모식도입니다.
          </p>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-bold text-[#4b5563]">축약 분자식</div>
          <div className="mt-0.5 font-mono text-lg font-extrabold text-[#0a586e]" id="molecule-chemical-formula" aria-label={formula.plainText}>
            C<sub>{formula.ringCarbons}</sub>H<sub>{formula.ringHydrogens}</sub>
            {formula.methylCount > 0 && <span>(CH<sub>3</sub>)<sub>{formula.methylCount}</sub></span>}
            {formula.hydroxyCount > 0 && <span>(OH)<sub>{formula.hydroxyCount}</sub></span>}
            {formula.chlorineCount > 0 && <span>Cl<sub>{formula.chlorineCount}</sub></span>}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[1.05fr_1fr_1.25fr]">
        <section className="rounded-md border border-[#d4dce6] bg-[#f7f9fc] p-3" aria-labelledby="energy-heading">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#111827]">
              <Sigma className="h-4 w-4 text-[#0d7490]" aria-hidden="true" />
              <h3 id="energy-heading">교육용 상대 에너지</h3>
            </div>
            <span className="tabular-num text-[10px] font-bold text-[#4b5563]">0–30 kcal/mol</span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="tabular-num font-mono text-3xl font-black text-[#111827]" id="energy-total-value">
              {energy.total}
            </span>
            <span className="text-xs font-semibold text-[#4b5563]">kcal/mol</span>
          </div>
          <div
            className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-[#e2e8f0]"
            role="img"
            aria-label={`상대 에너지 ${energy.total.toFixed(2)} kcal/mol (기준값 ${energy.referenceRingEnergy.toFixed(2)}, 축 치환기 ${energy.axialPenalty.toFixed(2)})`}
          >
            <span className="h-full bg-[#0d7490] transition-all duration-200" style={{ width: `${refBarPct}%` }} />
            <span className="h-full bg-[#d97706] transition-all duration-200" style={{ width: `${axialBarPct}%` }} />
          </div>
          <dl className="mt-2.5 space-y-1 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-[#4b5563]">
                <i className="inline-block h-2 w-2 rounded-full bg-[#0d7490]" aria-hidden="true" />고리/배좌 기준값
              </dt>
              <dd className="tabular-num font-mono font-bold text-[#111827]">{energy.referenceRingEnergy.toFixed(2)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-[#4b5563]">
                <i className="inline-block h-2 w-2 rounded-full bg-[#d97706]" aria-hidden="true" />축 치환기 A-value 합
              </dt>
              <dd className="tabular-num font-mono font-bold text-[#b45309]">+ {energy.axialPenalty.toFixed(2)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-[11px] font-medium leading-4 text-[#92400e]">
            각 무리와 비틀림 무리를 임의 비율로 나누지 않습니다.
          </p>
        </section>

        <section className="rounded-md border border-[#d4dce6] bg-[#f7f9fc] p-3" aria-labelledby="geometry-heading">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#111827]">
            <Ruler className="h-4 w-4 text-[#0d7490]" aria-hidden="true" />
            <h3 id="geometry-heading">기하 정보</h3>
          </div>
          <dl className="mt-2.5 space-y-1.5 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="text-[#4b5563]">문헌 참고 평균각</dt>
              <dd className="tabular-num font-mono font-extrabold text-[#0a586e]">{ringInfo.referenceAngle.toFixed(1)}°</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#4b5563]">렌더링 평균각</dt>
              <dd className="tabular-num font-mono font-bold text-[#111827]">{geometry.meanRingAngle.toFixed(1)}°</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#4b5563]">렌더링 각도 범위</dt>
              <dd className="tabular-num font-mono font-bold text-[#111827]">
                {geometry.minRingAngle.toFixed(1)}–{geometry.maxRingAngle.toFixed(1)}°
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#4b5563]">평균 C–C 길이</dt>
              <dd className="tabular-num font-mono font-bold text-[#111827]">{geometry.meanBondLength.toFixed(3)} Å</dd>
            </div>
          </dl>
          <p className="mt-2.5 text-[11px] leading-4 text-[#4b5563]">
            표시 수치는 현재 캔버스 3D 좌표에서 실시간으로 다시 계산합니다.
          </p>
        </section>

        <section className="rounded-md border border-[#d4dce6] bg-[#f7f9fc] p-3" aria-labelledby="interpretation-heading">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#111827]">
            <BookOpen className="h-4 w-4 text-[#0d7490]" aria-hidden="true" />
            <h3 id="interpretation-heading">해석과 모델 범위</h3>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
            {(['angle', 'torsional', 'steric'] as const).map((kind) => {
              const labels = { angle: '각 무리', torsional: '비틀림 무리', steric: '입체 상호작용' };
              const level = ringInfo.strainLevels[kind];
              return (
                <span key={kind} className={`rounded border px-2 py-0.5 ${levelClass[level]}`}>
                  {labels[kind]} · {level}
                </span>
              );
            })}
          </div>
          <p className="mt-2 text-xs leading-5 text-[#1f2937]" id="chemistry-note-paragraph">
            {ringInfo.explanation}
          </p>
          {energy.warnings.length > 0 && (
            <div className="mt-2 flex gap-2 rounded border border-[#fde68a] bg-[#fffbeb] p-2 text-[11px] font-medium leading-4 text-[#92400e]">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b45309]" aria-hidden="true" />
              <ul className="space-y-0.5">{energy.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
            </div>
          )}
        </section>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#d4dce6] pt-2 text-[11px] text-[#4b5563]">
        <span>수치 모델: 고리/배좌 기준값 + 의자형 축 치환기의 근사 A-value (반응열·정밀 양자화학 계산값이 아닙니다).</span>
        <span className="flex shrink-0 flex-wrap gap-3">
          {MODEL_REFERENCES.map((reference) => (
            <a
              key={reference.url}
              href={reference.url}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#0a586e] underline-offset-2 hover:underline"
            >
              {reference.label}
            </a>
          ))}
        </span>
      </div>
    </div>
  );
}
