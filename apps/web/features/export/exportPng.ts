'use client';
/**
 * PNG export. E-050 (+ E-051 hi-res).
 *
 * Strategy for MVP: temporarily resize the live renderer to the target
 * resolution, render one frame, read the pixels, restore. This avoids
 * duplicating the entire scene into a parallel renderer. Trade-off: a brief
 * flash in the viewport while the resize is in flight. Acceptable until
 * the OffscreenCanvas worker path lands (follow-up — would require
 * serialising the preset/buffers into a worker scene, which is a day of
 * work on its own).
 *
 * The 'preserveDrawingBuffer' option on the renderer is NOT set in Scene.tsx
 * (perf hit); instead we readPixels straight after render inside the same
 * tick so the backbuffer still has valid contents.
 */

import { Vector2 } from 'three';
import { getScene } from './exportBridge';
import { applyWatermark } from './watermark';

export interface ExportPngOptions {
  width: number;
  height: number;
  transparent?: boolean;
  /** Apply watermark overlay (free tier). Honour the entitlement check in the caller. */
  watermark?: boolean;
}

export interface ExportPngResult {
  blob: Blob;
  width: number;
  height: number;
  elapsedMs: number;
}

export async function exportPng(opts: ExportPngOptions): Promise<ExportPngResult> {
  const { width, height, transparent = false, watermark = false } = opts;
  if (width < 16 || height < 16) throw new Error('width and height must be ≥ 16');
  if (width > 8192 || height > 8192) throw new Error('max supported size is 8192×8192');

  const t0 = performance.now();
  const { gl, scene, camera } = getScene();

  // Snapshot current state so we can restore after the one-shot render.
  const prevSize = gl.getSize(new Vector2());
  const prevDpr = gl.getPixelRatio();
  const prevAspect = camera.aspect;
  const prevAutoClear = gl.autoClear;
  const prevClearAlpha = gl.getClearAlpha();

  // Rendering at a different pixel ratio changes the backbuffer size and the
  // GPU state. We must restore every one of these.
  gl.setPixelRatio(1);
  gl.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  gl.autoClear = true;
  if (transparent) gl.setClearAlpha(0);

  gl.render(scene, camera);

  // Pull the pixels synchronously from the drawing buffer.
  const base: HTMLCanvasElement = gl.domElement;
  const srcCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (!srcCanvas) throw new Error('PNG export only runs in the browser');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) throw new Error('Could not get 2D context');
  srcCtx.drawImage(base, 0, 0, width, height);

  // Restore the live renderer BEFORE compositing the watermark so the user's
  // viewport snaps back immediately on the next R3F frame.
  gl.setPixelRatio(prevDpr);
  gl.setSize(prevSize.width, prevSize.height, false);
  camera.aspect = prevAspect;
  camera.updateProjectionMatrix();
  gl.setClearAlpha(prevClearAlpha);
  gl.autoClear = prevAutoClear;

  const finalCanvas = watermark ? applyWatermark(srcCanvas) : srcCanvas;
  const blob = await canvasToBlob(finalCanvas, 'image/png');
  return {
    blob,
    width,
    height,
    elapsedMs: performance.now() - t0,
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) return reject(new Error('toBlob returned null'));
      resolve(b);
    }, type);
  });
}
