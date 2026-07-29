import { APPROXIMATE_A_VALUES, CYCLOHEXANE_CONFORMATIONS, RING_DATA } from './data';
import { MoleculeConfig, SubstituentType } from './types';

export type ChairOrientation = 'axial' | 'equatorial';

export interface EnergyModelResult {
  total: number;
  referenceRingEnergy: number;
  axialPenalty: number;
  quantified: boolean;
  warnings: string[];
}

export interface MolecularFormula {
  ringCarbons: number;
  ringHydrogens: number;
  methylCount: number;
  hydroxyCount: number;
  chlorineCount: number;
  plainText: string;
}

export function getChairOrientation(carbonIndex: number, face: 'up' | 'down'): ChairOrientation {
  const upIsAxial = carbonIndex % 2 === 0;
  return face === 'up' ? (upIsAxial ? 'axial' : 'equatorial') : upIsAxial ? 'equatorial' : 'axial';
}

export function getPositionLabel(config: MoleculeConfig, carbonIndex: number, face: 'up' | 'down'): string {
  const faceLabel = face === 'up' ? '상향' : '하향';
  if (config.size !== 6 || config.conformation !== 'chair') {
    return `${faceLabel} · 축/평면 구분 안 함`;
  }
  const orientation = getChairOrientation(carbonIndex, face);
  return `${faceLabel} · ${orientation === 'axial' ? '축 방향(Axial)' : '평면 방향(Equatorial)'}`;
}

export function calculateEnergy(config: MoleculeConfig): EnergyModelResult {
  const warnings: string[] = [];
  const referenceRingEnergy =
    config.size === 6 && config.conformation !== 'reference'
      ? CYCLOHEXANE_CONFORMATIONS[config.conformation].relativeEnergy
      : RING_DATA[config.size].referenceStrain;

  let axialPenalty = 0;
  let nonHydrogenCount = 0;

  config.substituents.forEach((substitution, carbonIndex) => {
    (['up', 'down'] as const).forEach((face) => {
      const substituent = substitution[face];
      if (substituent === 'H') return;
      nonHydrogenCount += 1;
      if (config.size === 6 && config.conformation === 'chair' && getChairOrientation(carbonIndex, face) === 'axial') {
        axialPenalty += APPROXIMATE_A_VALUES[substituent];
      }
    });
  });

  if (nonHydrogenCount > 0 && (config.size !== 6 || config.conformation !== 'chair')) {
    warnings.push('이 배좌에서는 축/평면 A-value를 합산하지 않았습니다.');
  }

  let adjacentSameFacePairs = 0;
  for (let index = 0; index < config.size; index += 1) {
    const next = (index + 1) % config.size;
    if (config.substituents[index].up !== 'H' && config.substituents[next].up !== 'H') adjacentSameFacePairs += 1;
    if (config.substituents[index].down !== 'H' && config.substituents[next].down !== 'H') adjacentSameFacePairs += 1;
  }
  if (adjacentSameFacePairs > 0) {
    warnings.push(`인접한 같은 면 치환기 쌍 ${adjacentSameFacePairs}개는 정성적으로만 표시하며 에너지에 더하지 않았습니다.`);
  }
  if (nonHydrogenCount > 1) {
    warnings.push('여러 치환기 사이의 장거리·입체 상호작용은 이 단순 합산 모델에 포함되지 않습니다.');
  }

  const total = referenceRingEnergy + axialPenalty;
  return {
    total: Number(total.toFixed(2)),
    referenceRingEnergy: Number(referenceRingEnergy.toFixed(2)),
    axialPenalty: Number(axialPenalty.toFixed(2)),
    quantified: config.size === 6 && config.conformation === 'chair',
    warnings,
  };
}

export function calculateMolecularFormula(config: MoleculeConfig): MolecularFormula {
  const counts = config.substituents.reduce(
    (acc, substitution) => {
      (['up', 'down'] as const).forEach((face) => {
        const substituent = substitution[face];
        if (substituent === 'CH3') acc.methylCount += 1;
        if (substituent === 'OH') acc.hydroxyCount += 1;
        if (substituent === 'Cl') acc.chlorineCount += 1;
      });
      return acc;
    },
    { methylCount: 0, hydroxyCount: 0, chlorineCount: 0 },
  );
  const replacements = counts.methylCount + counts.hydroxyCount + counts.chlorineCount;
  const ringHydrogens = config.size * 2 - replacements;
  const groups = [
    `C${config.size}H${ringHydrogens}`,
    counts.methylCount ? `(CH3)${counts.methylCount}` : '',
    counts.hydroxyCount ? `(OH)${counts.hydroxyCount}` : '',
    counts.chlorineCount ? `Cl${counts.chlorineCount}` : '',
  ].filter(Boolean);

  return {
    ringCarbons: config.size,
    ringHydrogens,
    ...counts,
    plainText: groups.join(''),
  };
}

export function getSubstituentName(type: SubstituentType): string {
  if (type === 'CH3') return '메틸기';
  if (type === 'OH') return '하이드록시기';
  if (type === 'Cl') return '염소';
  return '수소';
}