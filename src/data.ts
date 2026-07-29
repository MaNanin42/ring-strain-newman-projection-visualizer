import { CarbonCount, ConformationInfo, RingInfo, SubstituentType } from './types';

export const IDEAL_TETRAHEDRAL_ANGLE = 109.47;

export const RING_DATA: Record<CarbonCount, RingInfo> = {
  3: {
    size: 3,
    nameKr: '사이클로프로판',
    nameEn: 'Cyclopropane',
    referenceStrain: 27.5,
    referenceAngle: 60.0,
    conformationName: '평면 삼각형',
    strainLevels: { angle: '높음', torsional: '높음', steric: '중간' },
    explanation: '결합각이 약 60°로 사면체 결합각보다 매우 작고, 인접 C–H 결합도 겹쳐 보입니다. 실제 결합은 단순한 직선형 σ 결합보다 휘어진 결합으로 설명하는 편이 적절합니다.',
  },
  4: {
    size: 4,
    nameKr: '사이클로뷰테인',
    nameEn: 'Cyclobutane',
    referenceStrain: 26.3,
    referenceAngle: 88.0,
    conformationName: '접힌 나비형',
    strainLevels: { angle: '높음', torsional: '높음', steric: '중간' },
    explanation: '완전한 평면에서 벗어난 접힌 구조를 취해 결합 겹침을 일부 줄이지만, 약 88°의 작은 C–C–C 결합각 때문에 큰 각 무리가 남습니다.',
  },
  5: {
    size: 5,
    nameKr: '사이클로펜테인',
    nameEn: 'Cyclopentane',
    referenceStrain: 6.2,
    referenceAngle: 104.4,
    conformationName: '봉투형 모식도',
    strainLevels: { angle: '낮음', torsional: '중간', steric: '낮음' },
    explanation: '봉투형과 반의자형에 가까운 배좌를 빠르게 오가며 결합 겹침을 줄입니다. 각 무리는 작지만 비틀림 무리가 완전히 사라지지는 않습니다.',
  },
  6: {
    size: 6,
    nameKr: '사이클로헥세인',
    nameEn: 'Cyclohexane',
    referenceStrain: 0.0,
    referenceAngle: 109.5,
    conformationName: '의자형',
    strainLevels: { angle: '낮음', torsional: '낮음', steric: '낮음' },
    explanation: '의자형에서는 결합각이 사면체 각에 가깝고 인접 결합이 엇갈려 있어 고리 무리가 거의 없습니다. 뒤틀린 보트형과 보트형은 상대적으로 높은 에너지를 가집니다.',
  },
  7: {
    size: 7,
    nameKr: '사이클로헵테인',
    nameEn: 'Cycloheptane',
    referenceStrain: 6.3,
    referenceAngle: 112.2,
    conformationName: '뒤틀린 의자형 모식도',
    strainLevels: { angle: '낮음', torsional: '중간', steric: '중간' },
    explanation: '유연한 비평면 배좌를 취해 각 무리를 줄이지만, 비틀림 무리와 고리 안쪽 원자 사이의 입체 상호작용이 남습니다.',
  },
  8: {
    size: 8,
    nameKr: '사이클로옥테인',
    nameEn: 'Cyclooctane',
    referenceStrain: 9.7,
    referenceAngle: 118.0,
    conformationName: '보트-의자형 모식도',
    strainLevels: { angle: '중간', torsional: '중간', steric: '높음' },
    explanation: '비평면 배좌로 각 무리를 줄이지만, 고리 안쪽을 향한 결합과 원자 사이의 고리 가로지름 상호작용 때문에 무리가 남습니다.',
  },
};

export const CYCLOHEXANE_CONFORMATIONS: Record<ConformationInfo['id'], ConformationInfo> = {
  chair: {
    id: 'chair',
    nameKr: '의자형',
    nameEn: 'Chair',
    relativeEnergy: 0.0,
    description: '가장 안정한 기준 배좌입니다. 결합각이 사면체 각에 가깝고 결합이 대체로 엇갈립니다.',
  },
  twistBoat: {
    id: 'twistBoat',
    nameKr: '뒤틀린 보트형',
    nameEn: 'Twist-boat',
    relativeEnergy: 5.5,
    description: '보트형보다 안정한 국소 최소점입니다. 고리 반전 과정에서 두 뒤틀린 보트형을 거칩니다.',
  },
  boat: {
    id: 'boat',
    nameKr: '보트형',
    nameEn: 'Boat',
    relativeEnergy: 6.9,
    description: '가려짐 상호작용과 깃대 수소 사이의 반발로 뒤틀린 보트형보다 에너지가 높습니다.',
  },
};

/**
 * Approximate axial penalties (A-values, kcal/mol) for a monosubstituted
 * cyclohexane chair. They are used only for an axial/equatorial comparison,
 * not as universal bond or reaction energies.
 */
export const APPROXIMATE_A_VALUES: Record<Exclude<SubstituentType, 'H'>, number> = {
  CH3: 1.75,
  OH: 0.87,
  Cl: 0.43,
};

export const MODEL_REFERENCES = [
  {
    label: 'IUPAC Gold Book — torsion angle',
    url: 'https://goldbook.iupac.org/terms/view/T06406',
  },
  {
    label: 'J. Chem. Theory Comput. — cyclohexane inversion',
    url: 'https://pubs.acs.org/doi/10.1021/ct100605v',
  },
  {
    label: 'J. Chem. Educ. — cyclohexane boat conformation',
    url: 'https://pubs.acs.org/doi/10.1021/ed077p332',
  },
];