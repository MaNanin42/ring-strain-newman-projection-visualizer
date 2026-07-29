import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateEnergy, calculateMolecularFormula, getChairOrientation } from './chemistry';
import { generate3DMolecule, getNewmanBondOptions, getNewmanProjectionData, measureRingGeometry } from './geometry';
import { CarbonCount, MoleculeConfig } from './types';

const hydrogens = (count: number) => Array.from({ length: count }, () => ({ up: 'H' as const, down: 'H' as const }));
const config = (size: CarbonCount, conformation: MoleculeConfig['conformation'] = 'reference'): MoleculeConfig => ({
  size,
  conformation,
  substituents: hydrogens(size),
});

const angleBetween = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => {
  const dot = a.x * b.x + a.y * b.y + a.z * b.z;
  const lengthA = Math.hypot(a.x, a.y, a.z);
  const lengthB = Math.hypot(b.x, b.y, b.z);
  return (Math.acos(dot / (lengthA * lengthB)) * 180) / Math.PI;
};

test('의자형의 축/평면 방향은 탄소마다 교대로 바뀐다', () => {
  assert.equal(getChairOrientation(0, 'up'), 'axial');
  assert.equal(getChairOrientation(0, 'down'), 'equatorial');
  assert.equal(getChairOrientation(1, 'up'), 'equatorial');
  assert.equal(getChairOrientation(1, 'down'), 'axial');
});

test('축 메틸기만 근사 A-value를 상대 에너지에 더한다', () => {
  const axial = config(6, 'chair');
  axial.substituents[0].up = 'CH3';
  const equatorial = config(6, 'chair');
  equatorial.substituents[1].up = 'CH3';
  assert.equal(calculateEnergy(axial).total, 1.75);
  assert.equal(calculateEnergy(equatorial).total, 0);
});

test('뒤틀린 보트형과 보트형을 서로 다른 기준 에너지로 다룬다', () => {
  assert.equal(calculateEnergy(config(6, 'twistBoat')).total, 5.5);
  assert.equal(calculateEnergy(config(6, 'boat')).total, 6.9);
});

test('치환기 수에 따라 축약 분자식을 계산한다', () => {
  const molecule = config(6, 'chair');
  molecule.substituents[0].up = 'CH3';
  molecule.substituents[1].down = 'OH';
  molecule.substituents[2].up = 'Cl';
  const formula = calculateMolecularFormula(molecule);
  assert.equal(formula.ringHydrogens, 9);
  assert.equal(formula.plainText, 'C6H9(CH3)1(OH)1Cl1');
});

test('렌더링 좌표의 평균 C-C 길이와 고리각이 기준 범위에 있다', () => {
  const expectedAngles: Record<CarbonCount, number> = { 3: 60, 4: 88, 5: 104.4, 6: 109.5, 7: 112.2, 8: 118 };
  ([3, 4, 5, 6, 7, 8] as CarbonCount[]).forEach((size) => {
    const molecule = generate3DMolecule(config(size, size === 6 ? 'chair' : 'reference'));
    const metrics = measureRingGeometry(molecule.atoms, size);
    assert.ok(Math.abs(metrics.meanBondLength - 1.54) < 0.025, `${size}원환 평균 결합 길이 ${metrics.meanBondLength}`);
    assert.ok(Math.abs(metrics.meanRingAngle - expectedAngles[size]) < 1.5, `${size}원환 평균 결합각 ${metrics.meanRingAngle}`);
  });
});

test('같은 탄소의 상향/하향 치환기 방향각은 사면체 각에 가깝다', () => {
  const molecule = generate3DMolecule(config(3));
  const carbon = molecule.atoms.find((atom) => atom.id === 'C0')!;
  const up = molecule.atoms.find((atom) => atom.id === 'Sub_0_A')!;
  const down = molecule.atoms.find((atom) => atom.id === 'Sub_0_B')!;
  const angle = angleBetween(
    { x: up.x - carbon.x, y: up.y - carbon.y, z: up.z - carbon.z },
    { x: down.x - carbon.x, y: down.y - carbon.y, z: down.z - carbon.z },
  );
  assert.ok(Math.abs(angle - 109.47) < 0.1, `치환기 방향각 ${angle}`);
});

test('뉴만 판정과 그림이 동일한 전체 결합쌍 분석을 사용한다', () => {
  const molecule = generate3DMolecule(config(6, 'chair'));
  const bond = getNewmanBondOptions(6)[0];
  const projection = getNewmanProjectionData(molecule.atoms, molecule.bonds, bond);
  assert.equal(projection.front.length, 3);
  assert.equal(projection.rear.length, 3);
  assert.notEqual(projection.referencePair, '계산 불가');
  assert.ok(projection.minimumDihedral >= 0 && projection.minimumDihedral <= 180);
});