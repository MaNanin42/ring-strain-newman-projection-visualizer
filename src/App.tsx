import { useMemo, useState } from 'react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { calculateEnergy, getPositionLabel, getSubstituentName } from './chemistry';
import Molecule3DCanvas from './components/Molecule3DCanvas';
import NewmanProjectionCanvas from './components/NewmanProjectionCanvas';
import StrainDashboard from './components/StrainDashboard';
import { CYCLOHEXANE_CONFORMATIONS } from './data';
import { generate3DMolecule, getNewmanBondOptions, getNewmanProjectionData, measureRingGeometry } from './geometry';
import { CarbonCount, CarbonSubstitution, ConformationId, MoleculeConfig, SubstituentType } from './types';

const DEFAULT_RING_SIZE: CarbonCount = 6;
const RING_SIZES: CarbonCount[] = [3, 4, 5, 6, 7, 8];
const SUBSTITUENT_TYPES: SubstituentType[] = ['H', 'CH3', 'OH', 'Cl'];
const CONFORMATIONS: Exclude<ConformationId, 'reference'>[] = ['chair', 'twistBoat', 'boat'];

function createDefaultSubstituents(count: number): CarbonSubstitution[] {
  return Array.from({ length: count }, () => ({ up: 'H', down: 'H' }));
}

function chemicalLabel(type: SubstituentType): string {
  return type === 'CH3' ? 'CH₃' : type;
}

export default function App() {
  const [size, setSize] = useState<CarbonCount>(DEFAULT_RING_SIZE);
  const [conformation, setConformation] = useState<Exclude<ConformationId, 'reference'>>('chair');
  const [substituents, setSubstituents] = useState<CarbonSubstitution[]>(() => createDefaultSubstituents(8));
  const [bondSelectIndex, setBondSelectIndex] = useState(0);

  const config: MoleculeConfig = useMemo(
    () => ({
      size,
      conformation: size === 6 ? conformation : 'reference',
      substituents: substituents.slice(0, size),
    }),
    [conformation, size, substituents],
  );
  const { atoms, bonds } = useMemo(() => generate3DMolecule(config), [config]);
  const newmanBondOptions = useMemo(() => getNewmanBondOptions(size), [size]);
  const safeBondIndex = Math.min(bondSelectIndex, newmanBondOptions.length - 1);
  const activeNewmanAxis = newmanBondOptions[safeBondIndex];
  const energySummary = useMemo(() => calculateEnergy(config), [config]);
  const geometrySummary = useMemo(() => measureRingGeometry(atoms, size), [atoms, size]);
  const projectionSummary = useMemo(
    () => getNewmanProjectionData(atoms, bonds, activeNewmanAxis),
    [activeNewmanAxis, atoms, bonds],
  );
  const conformationLabel = size === 6 ? CYCLOHEXANE_CONFORMATIONS[conformation].nameKr : `${size}원 고리`;

  const handleSizeChange = (newSize: CarbonCount) => {
    setSize(newSize);
    setSubstituents((previous) => {
      const adjusted = previous.slice(0, newSize);
      while (adjusted.length < newSize) adjusted.push({ up: 'H', down: 'H' });
      return adjusted;
    });
    setBondSelectIndex(0);
  };

  const handleSubstituentChange = (index: number, face: 'up' | 'down', value: SubstituentType) => {
    setSubstituents((previous) => {
      const copy = [...previous];
      copy[index] = { ...(copy[index] ?? { up: 'H', down: 'H' }), [face]: value };
      return copy;
    });
  };

  const handleResetAll = () => {
    setSize(DEFAULT_RING_SIZE);
    setConformation('chair');
    setSubstituents(createDefaultSubstituents(8));
    setBondSelectIndex(0);
  };

  return (
    <div className="dashboard-app h-screen min-w-[1180px] overflow-hidden text-slate-100" id="applet-scope">
      <header className="dashboard-header h-14 border-b px-4">
        <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-cyan-700 text-xs font-bold text-white">C{size}</div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">고리 무리와 뉴만 투영도 시각화 도구</h1>
              <p className="mt-0.5 text-xs text-slate-400">교육용 기하 모식도 · 1366×768 이상 노트북 화면 권장</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded border border-amber-700/60 bg-amber-950/30 px-2 py-1 text-[11px] text-amber-200">MODEL · EDUCATIONAL</span>
            <button
              type="button"
              onClick={handleResetAll}
              className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-600 hover:text-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              id="btn-global-reset"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              설정 초기화
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid h-[calc(100vh-3.5rem)] max-w-[1600px] grid-cols-[332px_minmax(0,1fr)] gap-3 p-3">
        <aside className="dashboard-panel overflow-y-auto rounded-md border p-3.5" aria-label="분자 설정">
          <section aria-labelledby="ring-size-heading">
            <h2 id="ring-size-heading" className="text-sm font-bold text-slate-100">1. 고리 크기</h2>
            <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="고리 탄소 수">
              {RING_SIZES.map((ringSize) => (
                <button
                  type="button"
                  key={ringSize}
                  onClick={() => handleSizeChange(ringSize)}
                  aria-pressed={size === ringSize}
                  className={`rounded-md border py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                    size === ringSize
                      ? 'border-cyan-500 bg-cyan-700 text-white'
                      : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500'
                  }`}
                  id={`btn-size-${ringSize}`}
                >
                  {ringSize}원 고리
                </button>
              ))}
            </div>
          </section>

          {size === 6 && (
            <section className="mt-4 border-t border-slate-800 pt-4" aria-labelledby="conformation-heading">
              <h2 id="conformation-heading" className="text-sm font-bold text-slate-100">2. 사이클로헥세인 배좌</h2>
              <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="사이클로헥세인 배좌">
                {CONFORMATIONS.map((item) => {
                  const info = CYCLOHEXANE_CONFORMATIONS[item];
                  return (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setConformation(item)}
                      aria-pressed={conformation === item}
                      className={`rounded-md border px-1 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                        conformation === item
                          ? 'border-cyan-500 bg-cyan-700 text-white'
                          : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500'
                      }`}
                      id={`btn-conf-${item}`}
                    >
                      {info.nameKr}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-400">{CYCLOHEXANE_CONFORMATIONS[conformation].description}</p>
            </section>
          )}

          <section className="mt-4 border-t border-slate-800 pt-4" aria-labelledby="axis-heading">
            <h2 id="axis-heading" className="text-sm font-bold text-slate-100">3. 뉴만 투영 시선축</h2>
            <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="관찰할 탄소-탄소 결합">
              {newmanBondOptions.map((option, index) => (
                <button
                  type="button"
                  key={option.id}
                  onClick={() => setBondSelectIndex(index)}
                  aria-pressed={safeBondIndex === index}
                  className={`flex items-center justify-between rounded-md border px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                    safeBondIndex === index
                      ? 'border-amber-500 bg-amber-950/40 font-semibold text-amber-200'
                      : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500'
                  }`}
                  id={`btn-axis-${option.id}`}
                >
                  {option.label}
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>

          <section className="mt-4 border-t border-slate-800 pt-4" aria-labelledby="substituent-heading">
            <div className="flex items-end justify-between">
              <h2 id="substituent-heading" className="text-sm font-bold text-slate-100">4. 치환기</h2>
              <span className="text-[11px] text-slate-500">상향/하향과 축/평면은 서로 다른 개념</span>
            </div>
            <div className="mt-2 space-y-2" id="substituents-config-list">
              {config.substituents.map((substitution, carbonIndex) => (
                <fieldset key={carbonIndex} className="rounded-md border border-slate-800 bg-slate-950/50 p-2.5">
                  <legend className="px-1 text-xs font-bold text-cyan-300">
                    C{carbonIndex + 1}{' '}
                    {carbonIndex === activeNewmanAxis.from || carbonIndex === activeNewmanAxis.to ? '· 투영축' : ''}
                  </legend>
                  {(['up', 'down'] as const).map((face) => {
                    const positionLabel = getPositionLabel(config, carbonIndex, face);
                    return (
                      <div key={face} className="mt-1.5 grid grid-cols-[118px_1fr] items-center gap-2">
                        <span className="text-[11px] leading-4 text-slate-400">{positionLabel}</span>
                        <div className="grid grid-cols-4 gap-1" role="group" aria-label={`C${carbonIndex + 1} ${positionLabel} 치환기`}>
                          {SUBSTITUENT_TYPES.map((type) => (
                            <button
                              type="button"
                              key={type}
                              onClick={() => handleSubstituentChange(carbonIndex, face, type)}
                              aria-pressed={substitution[face] === type}
                              aria-label={`C${carbonIndex + 1} ${positionLabel}을 ${getSubstituentName(type)}로 변경`}
                              className={`rounded border py-1.5 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                                substitution[face] === type
                                  ? 'border-cyan-400 bg-cyan-700 text-white'
                                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500'
                              }`}
                              id={`btn-sub-${carbonIndex}-${face}-${type}`}
                            >
                              {chemicalLabel(type)}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </fieldset>
              ))}
            </div>
          </section>
        </aside>

        <section className="min-w-0 overflow-y-auto" aria-label="분자 시각화와 분석">
          <dl className="soft-surface metric-strip grid grid-cols-6 overflow-hidden rounded-md border" aria-label="현재 분석 요약">
            <div className="metric-cell"><dt>고리</dt><dd>{size} C</dd></div>
            <div className="metric-cell"><dt>배좌</dt><dd>{conformationLabel}</dd></div>
            <div className="metric-cell"><dt>상대 에너지</dt><dd>{energySummary.total.toFixed(2)} <small>kcal/mol</small></dd></div>
            <div className="metric-cell"><dt>축 치환기</dt><dd>+{energySummary.axialPenalty.toFixed(2)}</dd></div>
            <div className="metric-cell"><dt>렌더링 평균각</dt><dd>{geometrySummary.meanRingAngle.toFixed(1)}°</dd></div>
            <div className="metric-cell"><dt>최소 이면각</dt><dd>{projectionSummary.minimumDihedral.toFixed(1)}° <small>{projectionSummary.classification}</small></dd></div>
          </dl>

          <div className="mt-3 grid grid-cols-2 gap-3" id="split-canvas-wrapper">
            <Molecule3DCanvas
              atoms={atoms}
              bonds={bonds}
              selectedBond={{ from: activeNewmanAxis.from, to: activeNewmanAxis.to }}
              className="h-[300px] w-full"
            />
            <NewmanProjectionCanvas
              atoms={atoms}
              bonds={bonds}
              selectedBond={activeNewmanAxis}
              className="h-[300px] w-full"
            />
          </div>
          <StrainDashboard config={config} atoms={atoms} className="mt-3" />
        </section>
      </main>
    </div>
  );
}