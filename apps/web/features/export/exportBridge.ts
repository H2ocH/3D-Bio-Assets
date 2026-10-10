'use client';
/**
 * Export bridge. Phase 4 glue.
 *
 * The export pipeline needs access to the live three.js renderer, scene and
 * camera — but those are owned by R3F inside <Canvas>. The alternatives are:
 *   (a) build a parallel offscreen scene (duplicates geometry/material state);
 *   (b) a module-level singleton populated by a tiny R3F child.
 *
 * We use (b). The <ExportBridge /> component sits inside the Canvas and
 * registers refs here. Export functions read them and command the live
 * renderer directly, avoiding scene duplication.
 */

import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three';

export interface SceneCtx {
  gl: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
}

let current: SceneCtx | null = null;

export function registerScene(ctx: SceneCtx | null) {
  current = ctx;
}

export function getScene(): SceneCtx {
  if (!current) {
    throw new Error('Scene not registered — is <ExportBridge /> mounted inside <Canvas>?');
  }
  return current;
}

export function hasScene(): boolean {
  return current !== null;
}
