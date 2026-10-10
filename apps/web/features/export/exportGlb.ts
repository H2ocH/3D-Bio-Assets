'use client';
/**
 * GLB export. E-053.
 *
 * We bake the current scene via three's GLTFExporter and return a .glb blob.
 *
 * Known limitations for MVP:
 * - Post-FX (bloom, DoF, SSAO, tone mapping) are not baked into materials.
 *   The glTF viewer will show a flat, un-post-processed version.
 * - `MeshPhysicalMaterial.transmission` serialises via KHR_materials_transmission
 *   which the exporter supports natively.
 * - Instanced meshes serialise but some viewers (e.g. Windows 3D Viewer)
 *   don't honour `EXT_mesh_gpu_instancing`. For maximum compat, pass
 *   `embedImages: true` and recommend users verify in model-viewer.
 *
 * Validation hook: when the Khronos glTF-Validator ships in CI (task Q-114),
 * exported fixtures run against it. At runtime we don't validate because the
 * validator pulls ~1 MB of wasm. Return the blob and let the UI run a
 * lightweight "GLTFLoader round-trip" test instead (not implemented in MVP).
 */

import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { getScene } from './exportBridge';

export interface ExportGlbResult {
  blob: Blob;
  byteLength: number;
  elapsedMs: number;
}

export async function exportGlb(): Promise<ExportGlbResult> {
  const t0 = performance.now();
  const { scene } = getScene();
  const exporter = new GLTFExporter();

  const data = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      scene,
      (result) => {
        if (result instanceof ArrayBuffer) resolve(result);
        else reject(new Error('GLTFExporter returned JSON instead of binary GLB'));
      },
      (err) => reject(err instanceof Error ? err : new Error(String(err))),
      {
        binary: true,
        embedImages: true,
        onlyVisible: true,
        includeCustomExtensions: false,
      },
    );
  });

  return {
    blob: new Blob([data], { type: 'model/gltf-binary' }),
    byteLength: data.byteLength,
    elapsedMs: performance.now() - t0,
  };
}
