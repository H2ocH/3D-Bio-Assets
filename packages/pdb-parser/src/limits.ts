/**
 * Size budgets. See §4.1 / §6.4 of the technical report.
 *
 * - SOFT: emit a warning, keep going.
 * - HARD: refuse with ParserError('AtomCountExceeded').
 */
export const SOFT_ATOM_LIMIT = 250_000;
export const HARD_ATOM_LIMIT = 500_000;

/** Progress callback cadence target. */
export const PROGRESS_CHUNK_BYTES = 128 * 1024;
