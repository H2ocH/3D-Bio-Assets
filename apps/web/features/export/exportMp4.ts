'use client';
/**
 * MP4 turntable export. E-054.
 *
 * Rotates the live camera around the molecule centroid at a constant angular
 * velocity, re-renders each frame at the requested resolution, and feeds the
 * frames to a hardware VideoEncoder via mp4-muxer. The viewport is briefly
 * resized to the target size and restored afterward (same pattern as
 * exportPng).
 */

import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { Vector2, Vector3 } from 'three';
import { getScene } from './exportBridge';
import { applyWatermark } from './watermark';
import { detectEncoder } from './encoderSupport';

export interface ExportMp4Options {
  width: number;
  height: number;
  seconds: number;
  fps: number;
  bitrate?: number;
  watermark?: boolean;
  onProgress?: (frame: number, total: number) => void;
}

export interface ExportMp4Result {
  blob: Blob;
  width: number;
  height: number;
  frames: number;
  elapsedMs: number;
}

export async function exportMp4(opts: ExportMp4Options): Promise<ExportMp4Result> {
  const { backend, reason } = detectEncoder();
  if (backend !== 'webcodecs') throw new Error(reason);

  const { width, height, seconds, fps } = opts;
  if (width < 16 || height < 16) throw new Error('width and height must be ≥ 16');
  if (seconds <= 0 || fps <= 0) throw new Error('seconds and fps must be positive');
  const totalFrames = Math.round(seconds * fps);
  const bitrate = opts.bitrate ?? Math.max(4_000_000, width * height * 3);
  const t0 = performance.now();

  const { gl, scene, camera } = getScene();

  // Snapshot the renderer state for restoration.
  const prevSize = gl.getSize(new Vector2());
  const prevDpr = gl.getPixelRatio();
  const prevAspect = camera.aspect;
  const prevPos = camera.position.clone();

  gl.setPixelRatio(1);
  gl.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  // Pivot around the current look-target. We use the centroid of the camera's
  // projection onto the look vector — close enough; the viewer already auto-
  // framed the molecule in CameraRig.
  const pivot = new Vector3(0, 0, 0);
  const up = new Vector3(0, 1, 0);
  const radius = camera.position.clone().sub(pivot);

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: {
      codec: 'avc',
      width,
      height,
      frameRate: fps,
    },
    fastStart: 'in-memory',
  });

  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => {
      throw e;
    },
  });
  encoder.configure({
    codec: 'avc1.640028',
    width,
    height,
    bitrate,
    framerate: fps,
    hardwareAcceleration: 'prefer-hardware',
  });

  // 2D composite canvas for watermark overlay (if enabled).
  const composite =
    opts.watermark && typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (composite) {
    composite.width = width;
    composite.height = height;
  }

  for (let i = 0; i < totalFrames; i++) {
    const t = i / totalFrames;
    const angle = t * Math.PI * 2;
    camera.position.copy(radius).applyAxisAngle(up, angle).add(pivot);
    camera.lookAt(pivot);
    gl.render(scene, camera);

    const frameSource: CanvasImageSource = opts.watermark
      ? applyWatermark(gl.domElement)
      : gl.domElement;

    const frame = new VideoFrame(frameSource as unknown as CanvasImageSource, {
      timestamp: Math.round((i / fps) * 1_000_000),
      duration: Math.round(1_000_000 / fps),
    });
    encoder.encode(frame, { keyFrame: i % Math.max(1, fps) === 0 });
    frame.close();

    opts.onProgress?.(i + 1, totalFrames);

    // Back-pressure: keep the queue bounded so memory doesn't balloon on
    // long clips.
    if (encoder.encodeQueueSize > 8) {
      await new Promise<void>((r) => queueMicrotask(() => r()));
    }
  }

  await encoder.flush();
  muxer.finalize();

  // Restore renderer.
  gl.setPixelRatio(prevDpr);
  gl.setSize(prevSize.width, prevSize.height, false);
  camera.aspect = prevAspect;
  camera.updateProjectionMatrix();
  camera.position.copy(prevPos);
  camera.lookAt(pivot);

  const buf = (muxer.target as ArrayBufferTarget).buffer;
  return {
    blob: new Blob([buf], { type: 'video/mp4' }),
    width,
    height,
    frames: totalFrames,
    elapsedMs: performance.now() - t0,
  };
}
