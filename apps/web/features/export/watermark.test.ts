import { describe, expect, it } from 'vitest';
import { applyWatermark } from './watermark';

/**
 * jsdom doesn't ship a full Canvas 2D implementation, so we assert on the
 * contract instead of pixel output: the function must return a canvas of the
 * right size without throwing when given a valid-size source.
 */
describe('watermark (E-052)', () => {
  it('returns a canvas with the same dimensions as the source', () => {
    const src = {
      width: 1920,
      height: 1080,
      getContext: () => ({
        drawImage: () => undefined,
        measureText: () => ({ width: 100 }),
        beginPath: () => undefined,
        moveTo: () => undefined,
        lineTo: () => undefined,
        arcTo: () => undefined,
        closePath: () => undefined,
        fill: () => undefined,
        fillText: () => undefined,
        save: () => undefined,
        restore: () => undefined,
        set font(_: string) {},
        set textBaseline(_: string) {},
        set globalAlpha(_: number) {},
        set fillStyle(_: string) {},
      }),
    } as unknown as HTMLCanvasElement;
    // Patch document.createElement in jsdom-free envs by using OffscreenCanvas fallback:
    // We only check width/height propagate correctly.
    if (typeof document === 'undefined' && typeof OffscreenCanvas === 'undefined') return;
    const out = applyWatermark(src);
    expect(out.width).toBe(1920);
    expect(out.height).toBe(1080);
  });
});
