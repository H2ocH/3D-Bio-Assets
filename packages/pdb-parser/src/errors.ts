/**
 * Typed errors so the UI can map each failure to a human-friendly message.
 * Never throw a bare `Error` — always one of these.
 */

export type ParserErrorCode =
  | 'EmptyFile'
  | 'NoAtomsFound'
  | 'AtomCountExceeded'
  | 'UnsupportedFormat'
  | 'MalformedRecord'
  | 'MultipleDataBlocks';

export class ParserError extends Error {
  public readonly code: ParserErrorCode;
  public readonly detail: Record<string, unknown> | undefined;

  constructor(code: ParserErrorCode, message: string, detail?: Record<string, unknown>) {
    super(message);
    this.name = 'ParserError';
    this.code = code;
    this.detail = detail;
    // Node 20 captures this automatically; set the prototype to make `instanceof` work after transpile.
    Object.setPrototypeOf(this, ParserError.prototype);
  }
}

export function isParserError(e: unknown): e is ParserError {
  return e instanceof Error && e.name === 'ParserError' && 'code' in e;
}
