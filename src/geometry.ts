import { IDEAL_TETRAHEDRAL_ANGLE } from './data';
import { Atom3D, Bond3D, CarbonCount, CarbonSubstitution, MoleculeConfig } from './types';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface NewmanBondOption {
  id: string;
  label: string;
  from: number;
  to: number;
}

export interface ProjectedNeighbor {
  atom: Atom3D;
  angle: number;
}

export interface NewmanProjectionData {
  front: ProjectedNeighbor[];
  rear: ProjectedNeighbor[];
  minimumDihedral: number;
  classification: '겹침' | '중간' | '엇갈림';
  referencePair: string;
}

export interface RingGeometryMetrics {
  meanBondLength: number;
  meanRingAngle: number;
  minRingAngle: number;
  maxRingAngle: number;
}

const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const subtract = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const scale = (value: Vec3, factor: number): Vec3 => ({ x: value.x * factor, y: value.y * factor, z: value.z * factor });
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
const magnitude = (value: Vec3): number => Math.sqrt(dot(value, value));
const normalize = (value: Vec3): Vec3 => {
  const length = magnitude(value);
  return length === 0 ? { x: 0, y: 0, z: 0 } : scale(value, 1 / length);
};
const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

const COORDINATES: Record<CarbonCount, Vec3[]> = {
  3: Array.from({ length: 3 }, (_, index) => {
    const angle = (index * 2 * Math.PI) / 3 - Math.PI / 2;
    return { x: 0.889 * Math.cos(angle), y: 0.889 * Math.sin(angle), z: 0 };
  }),
  4: [
    { x: 1.069, y: 0, z: 0.144 },
    { x: 0, y: 1.069, z: -0.144 },
    { x: -1.069, y: 0, z: 0.144 },
    { x: 0, y: -1.069, z: -0.144 },
  ],
  5: [
    { x: 0.721954, y: -0.517648, z: 0.569504 },
    { x: -0.55704, y: 0.31543, z: 0.684941 },
    { x: -1.526516, y: -0.299712, z: -0.354984 },
    { x: -0.959718, y: -1.708033, z: -0.689499 },
    { x: 0.205114, y: -1.926407, z: 0.292369 },
  ],
  6: [],
  7: [
    { x: 1.366135, y: -0.170364, z: 0.971872 },
    { x: 1.129856, y: 0.95373, z: -0.053483 },
    { x: -0.247535, y: 1.620137, z: 0.120531 },
    { x: -1.335102, y: 0.939425, z: -0.731958 },
    { x: -1.463749, y: -0.562705, z: -0.416756 },
    { x: -0.163353, y: -1.331785, z: -0.71258 },
    { x: 0.713931, y: -1.495803, z: 0.541776 },
  ],
  8: [
    { x: 1.544071, y: -0.025105, z: -0.442782 },
    { x: 1.323828, y: 1.499961, z: -0.46584 },
    { x: -0.09057, y: 2.029141, z: -0.167357 },
    { x: -1.289216, y: 1.134023, z: -0.527005 },
    { x: -1.818234, y: 0.164722, z: 0.547996 },
    { x: -1.562925, y: -1.340687, z: 0.354238 },
    { x: -0.11555, y: -1.854005, z: 0.492321 },
    { x: 0.995359, y: -0.818577, z: 0.757467 },
  ],
};

const CYCLOHEXANE_COORDINATES: Record<'chair' | 'twistBoat' | 'boat', Vec3[]> = {
  chair: Array.from({ length: 6 }, (_, index) => {
    const angle = (index * Math.PI) / 3;
    return { x: 1.452 * Math.cos(angle), y: 1.452 * Math.sin(angle), z: index % 2 === 0 ? 0.257 : -0.257 };
  }),
  twistBoat: [
    { x: 1.188787, y: 0.010826, z: 0.51697 },
    { x: 0.641147, y: 1.136911, z: -0.379562 },
    { x: -0.872101, y: 1.293688, z: -0.140322 },
    { x: -1.450159, y: -0.036314, z: 0.377803 },
    { x: -0.813846, y: -1.20775, z: -0.393202 },
    { x: 0.664883, y: -1.346916, z: 0.013227 },
  ],
  boat: [
    { x: 1.312505, y: -0.101469, z: 0.376412 },
    { x: 0.735669, y: 1.248807, z: -0.087902 },
    { x: -0.796654, y: 1.141944, z: -0.197753 },
    { x: -1.285925, y: -0.072086, z: 0.613603 },
    { x: -0.813269, y: -1.369429, z: -0.068123 },
    { x: 0.675148, y: -1.240086, z: -0.44149 },
  ],
};

function centerPositions(positions: Vec3[]): Vec3[] {
  const center = positions.reduce((sum, value) => add(sum, value), { x: 0, y: 0, z: 0 });
  const mean = scale(center, 1 / positions.length);
  return positions.map((value) => subtract(value, mean));
}

function carbonPositions(config: MoleculeConfig): Vec3[] {
  if (config.size === 6) {
    const key = config.conformation === 'twistBoat' || config.conformation === 'boat' ? config.conformation : 'chair';
    return centerPositions(CYCLOHEXANE_COORDINATES[key]);
  }
  return centerPositions(COORDINATES[config.size]);
}

function substituentLength(type: CarbonSubstitution['up']): number {
  if (type === 'H') return 1.05;
  if (type === 'CH3') return 1.5;
  if (type === 'OH') return 1.4;
  return 1.75;
}

export function generate3DMolecule(config: MoleculeConfig): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const atoms: Atom3D[] = [];
  const bonds: Bond3D[] = [];
  const positions = carbonPositions(config);

  positions.forEach((position, index) => {
    atoms.push({ id: `C${index}`, element: 'C', ...position, ringIndex: index, isSubstituent: false });
    bonds.push({ fromId: `C${index}`, toId: `C${(index + 1) % config.size}`, type: 'ring' });
  });

  const halfTetrahedralAngle = (IDEAL_TETRAHEDRAL_ANGLE * Math.PI) / 360;
  positions.forEach((position, index) => {
    const previous = positions[(index - 1 + config.size) % config.size];
    const next = positions[(index + 1) % config.size];
    const previousDirection = normalize(subtract(previous, position));
    const nextDirection = normalize(subtract(next, position));
    let outward = scale(normalize(add(previousDirection, nextDirection)), -1);
    if (magnitude(outward) < 0.05) outward = normalize({ x: position.x, y: position.y, z: 0 });
    let normal = normalize(cross(previousDirection, nextDirection));
    if (normal.z < 0) normal = scale(normal, -1);
    if (magnitude(normal) < 0.05) normal = { x: 0, y: 0, z: 1 };

    const upDirection = normalize(add(scale(outward, Math.cos(halfTetrahedralAngle)), scale(normal, Math.sin(halfTetrahedralAngle))));
    const downDirection = normalize(add(scale(outward, Math.cos(halfTetrahedralAngle)), scale(normal, -Math.sin(halfTetrahedralAngle))));
    const substitution = config.substituents[index];

    ([['up', 'A', upDirection], ['down', 'B', downDirection]] as const).forEach(([face, suffix, direction]) => {
      const element = substitution[face];
      const atomPosition = add(position, scale(direction, substituentLength(element)));
      const id = `Sub_${index}_${suffix}`;
      atoms.push({ id, element, ...atomPosition, ringIndex: index, isSubstituent: true });
      bonds.push({ fromId: `C${index}`, toId: id, type: 'substituent' });
    });
  });

  return { atoms, bonds };
}

export function getNewmanBondOptions(size: CarbonCount): NewmanBondOption[] {
  return Array.from({ length: size }, (_, index) => {
    const next = (index + 1) % size;
    return { id: `C${index}-C${next}`, label: `C${index + 1} → C${next + 1}`, from: index, to: next };
  });
}

function atomLabel(atom: Atom3D): string {
  if (atom.element === 'C' && atom.ringIndex !== undefined) return `C${atom.ringIndex + 1}`;
  if (atom.element === 'CH3') return 'CH₃';
  return atom.element;
}

export function getNewmanProjectionData(
  atoms: Atom3D[],
  bonds: Bond3D[],
  selectedBond: NewmanBondOption,
): NewmanProjectionData {
  const atomFront = atoms.find((atom) => atom.element === 'C' && atom.ringIndex === selectedBond.from);
  const atomRear = atoms.find((atom) => atom.element === 'C' && atom.ringIndex === selectedBond.to);
  if (!atomFront || !atomRear) {
    return { front: [], rear: [], minimumDihedral: 0, classification: '중간', referencePair: '계산 불가' };
  }

  const axis = normalize(subtract(atomRear, atomFront));
  const templateUp = Math.abs(axis.y) > 0.9 ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 };
  const xAxis = normalize(cross(templateUp, axis));
  const yAxis = cross(axis, xAxis);
  const connectedAtoms = (origin: Atom3D, excluded: Atom3D): ProjectedNeighbor[] => {
    const neighborIds = bonds.flatMap((bond) => {
      if (bond.fromId === origin.id && bond.toId !== excluded.id) return [bond.toId];
      if (bond.toId === origin.id && bond.fromId !== excluded.id) return [bond.fromId];
      return [];
    });
    return neighborIds.flatMap((id) => {
      const atom = atoms.find((candidate) => candidate.id === id);
      if (!atom) return [];
      const vector = subtract(atom, origin);
      return [{ atom, angle: Math.atan2(dot(vector, yAxis), dot(vector, xAxis)) }];
    });
  };

  const front = connectedAtoms(atomFront, atomRear);
  const rear = connectedAtoms(atomRear, atomFront);
  let minimumDihedral = 180;
  let referencePair = '계산 불가';
  front.forEach((frontNeighbor) => {
    rear.forEach((rearNeighbor) => {
      let difference = Math.abs(frontNeighbor.angle - rearNeighbor.angle) * (180 / Math.PI);
      if (difference > 180) difference = 360 - difference;
      if (difference < minimumDihedral) {
        minimumDihedral = difference;
        referencePair = `${atomLabel(frontNeighbor.atom)} ↔ ${atomLabel(rearNeighbor.atom)}`;
      }
    });
  });

  const classification = minimumDihedral <= 10 ? '겹침' : minimumDihedral >= 50 ? '엇갈림' : '중간';
  return {
    front,
    rear,
    minimumDihedral: Number(minimumDihedral.toFixed(1)),
    classification,
    referencePair,
  };
}

export function measureRingGeometry(atoms: Atom3D[], size: CarbonCount): RingGeometryMetrics {
  const carbons = atoms
    .filter((atom) => atom.element === 'C' && atom.ringIndex !== undefined)
    .sort((a, b) => (a.ringIndex ?? 0) - (b.ringIndex ?? 0));
  const lengths = carbons.map((carbon, index) => magnitude(subtract(carbons[(index + 1) % size], carbon)));
  const angles = carbons.map((carbon, index) => {
    const previous = normalize(subtract(carbons[(index - 1 + size) % size], carbon));
    const next = normalize(subtract(carbons[(index + 1) % size], carbon));
    return (Math.acos(Math.max(-1, Math.min(1, dot(previous, next)))) * 180) / Math.PI;
  });
  const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  return {
    meanBondLength: Number(average(lengths).toFixed(3)),
    meanRingAngle: Number(average(angles).toFixed(1)),
    minRingAngle: Number(Math.min(...angles).toFixed(1)),
    maxRingAngle: Number(Math.max(...angles).toFixed(1)),
  };
}