export type Vec3 = readonly [number, number, number];

export interface Atom {
  serial: number;
  element: string;
  name: string;
  altLoc: string;
  resName: string;
  chainId: string;
  resSeq: number;
  iCode: string;
  x: number;
  y: number;
  z: number;
  occupancy: number;
  tempFactor: number;
  isHetatm: boolean;
}

export interface ResidueIndex {
  chainId: string;
  resSeq: number;
  iCode: string;
  resName: string;
  start: number;
  end: number;
}

export interface Structure {
  atoms: Atom[];
  bonds: Uint32Array;
  chains: Map<string, { start: number; end: number }>;
  residues: ResidueIndex[];
  bbox: { min: Vec3; max: Vec3 };
  centroid: Vec3;
  source: 'pdb' | 'cif';
  warnings: string[];
}

export interface ParseOptions {
  onProgress?: (bytesRead: number, total: number) => void;
  bonds?: 'infer' | 'conect' | 'auto';
}

export const PARSER_VERSION = '0.0.0';
