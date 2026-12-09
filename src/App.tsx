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

type ChairPresetId = 'unsubstituted' | 'axial-me' | 'equatorial-me' | 'diaxial-13-me';

const CHAIR_PRESETS: { id: ChairPresetId; label: string }[] = [
  { id: 'unsubstituted', label: '비치환' },
  { id: 'axial-me', label: '축 CH₃' },
  { id: 'equatorial-me', label: '평면 CH₃' },
  { id: 'diaxial-13-me', label: '1,3-이축 CH₃' },
];

function createDefaultSubstituents(count: number): CarbonSubstitution[] {
  return Array.from({ length: count }, () => ({ up: 'H', down: 'H' }));
}

function chemicalLabel(type: SubstituentType): string {
  return type === 'CH3' ? 'CH₃' : type;
}

function compactPositionTag(label: string): string {
  if (label.includes('축 방향')) return label.startsWith('상향') ? '상향 · 축' : '하향 · 축';
  if (label.includes('평면 방향')) return label.startsWith('상향') ? '상향 · 평면' : '하향 · 평면';
  return label.startsWith('상향') ? '상향' : '하향';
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

  const activeChairPreset: ChairPresetId | null = useMemo(() => {
    if (size !== 6 || conformation !== 'chair') return null;
    const c1 = substituents[0];
    const c3 = substituents[2];
    const othersPlain = substituents
      .slice(0, 6)
      .every((item, idx) => (idx === 0 || idx === 2 ? true : item.up === 'H' && item.down === 'H'));
    if (!othersPlain) return null;
    if (c1.up === 'H' && c1.down === 'H' && c3.up === 'H' && c3.down === 'H') return 'unsubstituted';
    if (c1.up === 'CH3' && c1.down === 'H' && c3.up === 'H' && c3.down === 'H') return 'axial-me';
    if (c1.up === 'H' && c1.down === 'CH3' && c3.up === 'H' && c3.down === 'H') return 'equatorial-me';
    if (c1.up === 'CH3' && c1.down === 'H' && c3.up === 'CH3' && c3.down === 'H') return 'diaxial-13-me';
    return null;
  }, [conformation, size, substituents]);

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

  const handleApplyChairPreset = (presetId: ChairPresetId) => {
    const next = createDefaultSubstituents(8);
    if (presetId === 'axial-me') {
      next[0].up = 'CH3';
    } else if (presetId === 'equatorial-me') {
      next[0].down = 'CH3';
    } else if (presetId === 'diaxial-13-me') {
      next[0].up = 'CH3';
      next[2].up = 'CH3';
    }
    setSize(6);
    setConformation('chair');
    setSubstituents(next);
  };

  const handleResetAll = () => {
    setSize(DEFAULT_RING_SIZE);
    setConformation('chair');
    setSubstituents(createDefaultSubstituents(8));
    setBondSelectIndex(0);
  };

  return (
    <div className="dashboard-app" id="applet-scope">
      <div className="studio-shell">
        <aside className="studio-rail p-3" aria-label="분자 설정 및 시선축 제어">
          <div className="flex items-center justify-between gap-2 border-b border-[#d4dce6] pb-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="tabular-num flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0d7490] text-xs font-extrabold text-white">
                C{size}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-[15px] font-black tracking-tight text-[#111827]">
                  고리 무리·뉴만 투영도
                </h1>
                <p className="text-[11px] font-medium text-[#4b5563]">배좌 · 기하 · 이면각 시각화</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetAll}
              className="flex shrink-0 items-center gap-1 rounded-md border border-[#d4dce6] bg-[#f7f9fc] px-2.5 py-1.5 text-xs font-bold text-[#111827] hover:border-[#0d7490] hover:bg-[#ecfeff] hover:text-[#0a586e] focus:outline-none focus:ring-2 focus:ring-[#0d7490]"
              id="btn-global-reset"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              초기화
            </button>
          </div>

          <section className="mt-3" aria-labelledby="ring-size-heading">
            <div className="flex items-center justify-between">
              <h2 id="ring-size-heading" className="text-xs font-extrabold text-[#111827]">
                01. 고리 크기
              </h2>
              <span className="tabular-num text-[11px] font-bold text-[#0a586e]">C₃ – C₈</span>
            </div>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5" role="group" aria-label="고리 탄소 수">
              {RING_SIZES.map((ringSize) => {
                const active = size === ringSize;
                return (
                  <button
                    type="button"
                    key={ringSize}
                    onClick={() => handleSizeChange(ringSize)}
                    aria-pressed={active}
                    className={`rounded-md border py-1.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#0d7490] ${
                      active
                        ? 'border-[#0d7490] bg-[#0d7490] text-white'
                        : 'border-[#d4dce6] bg-[#f7f9fc] text-[#374151] hover:border-[#0d7490] hover:text-[#0a586e]'
                    }`}
                    id={`btn-size-${ringSize}`}
                  >
                    {ringSize}원 고리
                  </button>
                );
              })}
            </div>
          </section>

          {size === 6 && (
            <section className="mt-3 border-t border-[#d4dce6] pt-3" aria-labelledby="conformation-heading">
              <h2 id="conformation-heading" className="text-xs font-extrabold text-[#111827]">
                02. 사이클로헥세인 배좌
              </h2>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5" role="group" aria-label="사이클로헥세인 배좌">
                {CONFORMATIONS.map((item) => {
                  const info = CYCLOHEXANE_CONFORMATIONS[item];
                  const active = conformation === item;
                  return (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setConformation(item)}
                      aria-pressed={active}
                      className={`rounded-md border px-1 py-1.5 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#0d7490] ${
                        active
                          ? 'border-[#0d7490] bg-[#0d7490] text-white'
                          : 'border-[#d4dce6] bg-[#f7f9fc] text-[#374151] hover:border-[#0d7490] hover:text-[#0a586e]'
                      }`}
                      id={`btn-conf-${item}`}
                    >
                      {info.nameKr}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 rounded border border-[#e5ebf2] bg-[#f7f9fc] px-2.5 py-1.5 text-[11px] leading-4 text-[#4b5563]">
                {CYCLOHEXANE_CONFORMATIONS[conformation].description}
              </p>
            </section>
          )}

          <section className="mt-3 border-t border-[#d4dce6] pt-3" aria-labelledby="axis-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="axis-heading" className="text-xs font-extrabold text-[#111827]">
                {size === 6 ? '03.' : '02.'} 뉴만 투영 시선축
              </h2>
              <span className="text-[10px] font-bold text-[#4b5563]">
                <span className="text-[#0a586e]">앞(틸)</span> → <span className="text-[#b45309]">뒤(앰버)</span>
              </span>
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5" role="group" aria-label="관찰할 탄소-탄소 결합">
              {newmanBondOptions.map((option, index) => {
                const active = safeBondIndex === index;
                return (
                  <button
                    type="button"
                    key={option.id}
                    onClick={() => setBondSelectIndex(index)}
                    aria-pressed={active}
                    className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#0d7490] ${
                      active
                        ? 'border-[#d97706] bg-[#fffbeb] font-extrabold text-[#92400e]'
                        : 'border-[#d4dce6] bg-[#f7f9fc] font-semibold text-[#374151] hover:border-[#b45309]'
                    }`}
                    id={`btn-axis-${option.id}`}
                  >
                    <span className="tabular-num">{option.label}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </section>

          <section className="mt-3 border-t border-[#d4dce6] pt-3" aria-labelledby="substituent-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="substituent-heading" className="text-xs font-extrabold text-[#111827]">
                {size === 6 ? '04.' : '03.'} 치환기 설정
              </h2>
              <span className="text-[10px] font-medium text-[#4b5563]">상향/하향 · 축/평면 구분</span>
            </div>

            {size === 6 && conformation === 'chair' && (
              <div className="mt-2 rounded-md border border-[#d4dce6] bg-[#f7f9fc] p-2">
                <div className="text-[10px] font-extrabold text-[#0a586e]">빠른 비교 프리셋 (의자형)</div>
                <div className="mt-1.5 grid grid-cols-4 gap-1" role="group" aria-label="의자형 치환기 빠른 비교 프리셋">
                  {CHAIR_PRESETS.map((preset) => {
                    const active = activeChairPreset === preset.id;
                    return (
                      <button
                        type="button"
                        key={preset.id}
                        id={`btn-preset-${preset.id}`}
                        aria-pressed={active}
                        onClick={() => handleApplyChairPreset(preset.id)}
                        className={`rounded border px-1 py-1 text-[10px] font-bold focus:outline-none focus:ring-2 focus:ring-[#0d7490] ${
                          active
                            ? 'border-[#0d7490] bg-[#0d7490] text-white'
                            : 'border-[#d4dce6] bg-white text-[#374151] hover:border-[#0d7490] hover:text-[#0a586e]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-2 space-y-1.5" id="substituents-config-list">
              {config.substituents.map((substitution, carbonIndex) => {
                const isFront = carbonIndex === activeNewmanAxis.from;
                const isRear = carbonIndex === activeNewmanAxis.to;
                const cardBorder = isFront
                  ? 'border-[#0d7490] border-l-[3px] bg-[#f4fbfd]'
                  : isRear
                    ? 'border-[#d97706] border-l-[3px] bg-[#fffdf7]'
                    : 'border-[#d4dce6] bg-[#f7f9fc]';
                return (
                  <fieldset key={carbonIndex} className={`rounded-md border px-2.5 py-2 ${cardBorder}`}>
                    <div className="flex items-center justify-between gap-2">
                      <legend className="tabular-num text-[11px] font-extrabold text-[#111827]">
                        C{carbonIndex + 1}
                      </legend>
                      {isFront && (
                        <span className="rounded bg-[#ecfeff] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0a586e]">
                          앞 탄소 (투영축)
                        </span>
                      )}
                      {isRear && (
                        <span className="rounded bg-[#fffbeb] px-1.5 py-0.5 text-[10px] font-extrabold text-[#b45309]">
                          뒤 탄소 (투영축)
                        </span>
                      )}
                    </div>
                    {(['up', 'down'] as const).map((face) => {
                      const positionLabel = getPositionLabel(config, carbonIndex, face);
                      return (
                        <div key={face} className="mt-1 grid grid-cols-[74px_1fr] items-center gap-1.5">
                          <span className="text-[10.5px] font-semibold text-[#4b5563]" title={positionLabel}>
                            {compactPositionTag(positionLabel)}
                          </span>
                          <div className="grid grid-cols-4 gap-1" role="group" aria-label={`C${carbonIndex + 1} ${positionLabel} 치환기`}>
                            {SUBSTITUENT_TYPES.map((type) => {
                              const active = substitution[face] === type;
                              return (
                                <button
                                  type="button"
                                  key={type}
                                  onClick={() => handleSubstituentChange(carbonIndex, face, type)}
                                  aria-pressed={active}
                                  aria-label={`C${carbonIndex + 1} ${positionLabel}을 ${getSubstituentName(type)}로 변경`}
                                  className={`rounded border py-1 text-[10.5px] font-bold focus:outline-none focus:ring-2 focus:ring-[#0d7490] ${
                                    active
                                      ? 'border-[#0d7490] bg-[#0d7490] text-white'
                                      : 'border-[#d4dce6] bg-white text-[#374151] hover:border-[#0d7490] hover:text-[#0a586e]'
                                  }`}
                                  id={`btn-sub-${carbonIndex}-${face}-${type}`}
                                >
                                  {chemicalLabel(type)}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </fieldset>
                );
              })}
            </div>
          </section>
        </aside>

        <main className="studio-main" aria-label="분자 시각화와 분석">
          <dl className="metric-strip grid grid-cols-6 overflow-hidden" aria-label="현재 분석 요약">
            <div className="metric-cell"><dt>고리</dt><dd>{size} C</dd></div>
            <div className="metric-cell"><dt>배좌</dt><dd>{conformationLabel}</dd></div>
            <div className="metric-cell"><dt>상대 에너지</dt><dd>{energySummary.total.toFixed(2)} <small>kcal/mol</small></dd></div>
            <div className="metric-cell"><dt>축 치환기</dt><dd>+{energySummary.axialPenalty.toFixed(2)}</dd></div>
            <div className="metric-cell"><dt>렌더링 평균각</dt><dd>{geometrySummary.meanRingAngle.toFixed(1)}°</dd></div>
            <div className="metric-cell"><dt>최소 이면각</dt><dd>{projectionSummary.minimumDihedral.toFixed(1)}° <small>{projectionSummary.classification}</small></dd></div>
          </dl>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2" id="split-canvas-wrapper">
            <Molecule3DCanvas
              atoms={atoms}
              bonds={bonds}
              selectedBond={{ from: activeNewmanAxis.from, to: activeNewmanAxis.to }}
              className="h-[364px] w-full"
            />
            <NewmanProjectionCanvas
              atoms={atoms}
              bonds={bonds}
              selectedBond={activeNewmanAxis}
              className="h-[364px] w-full"
            />
          </div>

          <StrainDashboard config={config} atoms={atoms} />
        </main>
      </div>
    </div>
  );
}
