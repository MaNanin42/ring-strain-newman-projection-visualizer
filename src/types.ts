export type ElementType = 'C' | 'H' | 'CH3' | 'OH' | 'Cl';

export type SubstituentType = 'H' | 'CH3' | 'OH' | 'Cl';

export interface CarbonSubstitution {
  up: SubstituentType;
  down: SubstituentType;
}

export interface Atom3D {
  id: string;
  element: ElementType;
  x: number;
  y: number;
  z: number;
  ringIndex?: number;
  isSubstituent?: boolean;
}

export interface Bond3D {
  fromId: string;
  toId: string;
  type: 'ring' | 'substituent' | 'highlighted';
}

export type CarbonCount = 3 | 4 | 5 | 6 | 7 | 8;

export type ConformationId = 'reference' | 'chair' | 'twistBoat' | 'boat';

export interface MoleculeConfig {
  size: CarbonCount;
  conformation: ConformationId;
  substituents: CarbonSubstitution[];
}

export type StrainLevel = '낮음' | '중간' | '높음';

export interface RingInfo {
  size: CarbonCount;
  nameKr: string;
  nameEn: string;
  referenceStrain: number;
  referenceAngle: number;
  conformationName: string;
  strainLevels: {
    angle: StrainLevel;
    torsional: StrainLevel;
    steric: StrainLevel;
  };
  explanation: string;
}

export interface ConformationInfo {
  id: Exclude<ConformationId, 'reference'>;
  nameKr: string;
  nameEn: string;
  relativeEnergy: number;
  description: string;
}