import type { Element } from '@luminabio/scene-schema';

export type Vec3 = readonly [number, number, number];

export interface Atom {
  serial: number;
  element: Element;
  /** Raw atom name within residue (e.g. "CA", "CB", "N"). Preserved for colouring strategies. */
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
  /** Inclusive atom index range (into Structure.atoms). */
  start: number;
  end: number;
}

export interface Structure {
  atoms: readonly Atom[];
  /** Flat pairs of atom indices: bond k = (bonds[2k], bonds[2k+1]). */
  bonds: Uint32Array;
  chains: Map<string, { start: number; end: number }>;
  residues: readonly ResidueIndex[];
  bbox: { min: Vec3; max: Vec3 };
  centroid: Vec3;
  source: 'pdb' | 'cif';
  warnings: readonly string[];
}

export interface ParseOptions {
  /** Fires at least every 128 KB. `total` may be `undefined` for streams of unknown length. */
  onProgress?: (bytesRead: number, total: number | undefined) => void;
  /** Default: 'auto' (prefer CONECT records when any are present, else infer). */
  bonds?: 'infer' | 'conect' | 'auto';
  /** Hard override of the hard-limit (useful for tests). */
  maxAtoms?: number;
}

export const PARSER_VERSION = '0.1.0';
