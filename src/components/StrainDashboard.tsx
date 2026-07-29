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
  낮음: 'border-emerald-800 bg-emerald-950/40 text-emerald-300',
  중간: 'border-amber-800 bg-amber-950/40 text-amber-300',
  높음: 'border-rose-800 bg-rose-950/40 text-rose-300',
};

export default function StrainDashboard({ config, atoms, className = '' }: StrainDashboardProps) {
  const ringInfo = RING_DATA[config.size];
  const energy = calculateEnergy(config);
  const formula = calculateMolecularFormula(config);
  const geometry = measureRingGeometry(atoms, config.size);
  const conformation =
    config.size === 6 && config.conformation !== 'reference' ? CYCLOHEXANE_CONFORMATIONS[config.conformation] : null;
  const modelTitle = conformation ? `${conformation.nameKr} (${conformation.nameEn})` : ringInfo.conformationName;

  return (
    <div className={`dashboard-panel rounded-lg border p-3.5 ${className}`} id="chemistry-strain-dashboard">
      <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900" id="molecule-korean-name">{ringInfo.nameKr}</h2>
            <span className="rounded border border-cyan-800 bg-cyan-950/40 px-2 py-0.5 text-xs text-cyan-200">{modelTitle}</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">{ringInfo.nameEn} · 화면의 구조는 결합 관계와 배좌를 비교하기 위한 교육용 모식도입니다.</p>
        </div>
        <div className="text-right">
          <div className="text-[11px] font-semibold text-slate-500">축약 분자식</div>
          <div className="mt-0.5 font-mono text-lg font-bold text-cyan-300" id="molecule-chemical-formula" aria-label={formula.plainText}>
            C<sub>{formula.ringCarbons}</sub>H<sub>{formula.ringHydrogens}</sub>
            {formula.methylCount > 0 && <span>(CH<sub>3</sub>)<sub>{formula.methylCount}</sub></span>}
            {formula.hydroxyCount > 0 && <span>(OH)<sub>{formula.hydroxyCount}</sub></span>}
            {formula.chlorineCount > 0 && <span>Cl<sub>{formula.chlorineCount}</sub></span>}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-[1.05fr_1fr_1.2fr] gap-3">
        <section className="data-card rounded-md border p-3" aria-labelledby="energy-heading">
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-100">
            <Sigma className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h3 id="energy-heading">교육용 상대 에너지</h3>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="font-mono text-3xl font-bold text-slate-900" id="energy-total-value">{energy.total}</span>
            <span className="text-xs text-slate-500">kcal/mol</span>
          </div>
          <dl className="mt-2 space-y-1 text-xs">
            <div className="flex justify-between gap-3"><dt className="text-slate-400">고리/배좌 기준값</dt><dd className="font-mono text-slate-200">{energy.referenceRingEnergy.toFixed(2)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-400">축 치환기 A-value 합</dt><dd className="font-mono text-slate-200">+ {energy.axialPenalty.toFixed(2)}</dd></div>
          </dl>
          <p className="mt-2 text-[11px] leading-4 text-amber-200">각 무리와 비틀림 무리를 임의 비율로 나누지 않습니다.</p>
        </section>

        <section className="data-card rounded-md border p-3" aria-labelledby="geometry-heading">
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-100">
            <Ruler className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h3 id="geometry-heading">기하 정보</h3>
          </div>
          <dl className="mt-2 space-y-1.5 text-xs">
            <div className="flex justify-between gap-3"><dt className="text-slate-400">문헌 참고 평균각</dt><dd className="font-mono text-cyan-300">{ringInfo.referenceAngle.toFixed(1)}°</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-400">렌더링 평균각</dt><dd className="font-mono text-slate-200">{geometry.meanRingAngle.toFixed(1)}°</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-400">렌더링 각도 범위</dt><dd className="font-mono text-slate-200">{geometry.minRingAngle.toFixed(1)}–{geometry.maxRingAngle.toFixed(1)}°</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-400">평균 C–C 길이</dt><dd className="font-mono text-slate-200">{geometry.meanBondLength.toFixed(3)} Å</dd></div>
          </dl>
          <p className="mt-2 text-[11px] leading-4 text-slate-500">표시 수치는 현재 캔버스 좌표에서 다시 계산합니다.</p>
        </section>

        <section className="data-card rounded-md border p-3" aria-labelledby="interpretation-heading">
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-100">
            <BookOpen className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h3 id="interpretation-heading">해석과 모델 범위</h3>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
            {(['angle', 'torsional', 'steric'] as const).map((kind) => {
              const labels = { angle: '각 무리', torsional: '비틀림 무리', steric: '입체 상호작용' };
              const level = ringInfo.strainLevels[kind];
              return <span key={kind} className={`rounded border px-2 py-1 ${levelClass[level]}`}>{labels[kind]} · {level}</span>;
            })}
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-300" id="chemistry-note-paragraph">{ringInfo.explanation}</p>
          {energy.warnings.length > 0 && (
            <div className="mt-2 flex gap-2 rounded border border-amber-800/70 bg-amber-950/30 p-2 text-[11px] leading-4 text-amber-100">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <ul className="space-y-0.5">{energy.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
            </div>
          )}
        </section>
      </div>

      <div className="mt-3 flex items-center justify-between gap-4 border-t border-slate-800 pt-2 text-[11px] text-slate-500">
        <span>수치 모델: 고리/배좌 기준값 + 의자형 축 치환기의 근사 A-value. 반응열·정밀 양자화학 계산값이 아닙니다.</span>
        <span className="flex shrink-0 gap-3">
          {MODEL_REFERENCES.map((reference) => <a key={reference.url} href={reference.url} target="_blank" rel="noreferrer" className="text-cyan-500 hover:text-cyan-300">{reference.label}</a>)}
        </span>
      </div>
    </div>
  );
}