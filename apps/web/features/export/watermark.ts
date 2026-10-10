/**
 * Free-tier watermark pass. E-052.
 *
 * Composites a semi-transparent LuminaBio mark onto the rendered frame via
 * Canvas 2D. Skipped when `entitlement.features.noWatermark === true`.
 *
 * The mark is a text badge, not a logo, so it works at any resolution and
 * doesn't need a bitmap asset shipping with the app.
 */

export interface WatermarkOptions {
  text?: string;
  marginPct?: number;
  opacity?: number;
}

export function applyWatermark(
  source: HTMLCanvasElement | OffscreenCanvas,
  opts: WatermarkOptions = {},
): HTMLCanvasElement {
  const text = opts.text ?? 'LuminaBio · free tier';
  const marginPct = opts.marginPct ?? 0.025;
  const opacity = opts.opacity ?? 0.55;

  const width = source.width;
  const height = source.height;

  const out =
    typeof document !== 'undefined'
      ? document.createElement('canvas')
      : (new OffscreenCanvas(width, height) as unknown as HTMLCanvasElement);
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('Could not get 2D context for watermark compositing');

  ctx.drawImage(source as unknown as CanvasImageSource, 0, 0, width, height);

  // Text sizing scales with the shorter side.
  const fontSize = Math.max(10, Math.round(Math.min(width, height) * 0.018));
  const padX = Math.round(fontSize * 0.9);
  const padY = Math.round(fontSize * 0.55);
  const margin = Math.round(Math.min(width, height) * marginPct);

  ctx.font = `600 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = 'middle';
  const textWidth = ctx.measureText(text).width;
  const bgW = textWidth + padX * 2;
  const bgH = fontSize + padY * 2;
  const x = width - bgW - margin;
  const y = height - bgH - margin;

  ctx.save();
  ctx.globalAlpha = opacity * 0.55;
  ctx.fillStyle = '#000';
  roundedRect(ctx, x, y, bgW, bgH, Math.round(fontSize * 0.5));
  ctx.fill();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = '#f5f5f5';
  ctx.fillText(text, x + padX, y + bgH / 2 + 1);
  ctx.restore();

  return out;
}

function roundedRect(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}
