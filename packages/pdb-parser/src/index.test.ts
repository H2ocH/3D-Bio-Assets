import { describe, expect, it } from 'vitest';
import { PARSER_VERSION } from './index.js';

describe('pdb-parser', () => {
  it('exports a version string', () => {
    expect(PARSER_VERSION).toBe('0.0.0');
  });
});
