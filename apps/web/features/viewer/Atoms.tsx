'use client';
/**
 * Instanced sphere atoms. R-021.
 *
 * One <instancedMesh> whose base geometry is an IcosahedronGeometry with
 * adaptive detail. Per-instance transforms and colours are driven from the
 * RenderBuffers computed in @luminabio/pdb-parser.
 */

import { useEffect, useMemo, useRef } from 'react';
import {
  BufferAttribute,
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Vector3,
  type MeshPhysicalMaterial,
} from 'three';
import type { RenderBuffers } from '@luminabio/pdb-parser';

interface AtomsProps {
  buffers: RenderBuffers;
  material: MeshPhysicalMaterial;
  radiusScale?: number;
}

function geometryDetailFor(count: number): number {
  if (count <= 50_000) return 2;
  if (count <= 150_000) return 1;
  return 0;
}

// 0.3 of VDW gives a classic ball-and-stick ratio — spheres smaller than the
// bond length so sticks remain visible between them. Earlier 0.4 hid the
// sticks almost entirely inside the atoms.
export function Atoms({ buffers, material, radiusScale = 0.3 }: AtomsProps) {
  const meshRef = useRef<InstancedMesh | null>(null);
  const count = buffers.radii.length;

  const geometry = useMemo(() => new IcosahedronGeometry(1, geometryDetailFor(count)), [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  // Build the color attribute separately; instancedMesh.instanceColor expects
  // 3-component floats in sRGB (three.js converts internally when vertexColors is true).
  const instanceColor = useMemo(() => {
    return new BufferAttribute(new Float32Array(buffers.colors), 3);
  }, [buffers.colors]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const m = new Matrix4();
    const scale = new Vector3();
    const pos = new Vector3();
    const color = new Color();
    for (let i = 0; i < count; i++) {
      const r = (buffers.radii[i] ?? 1.5) * radiusScale;
      scale.setScalar(r);
      pos.set(
        buffers.positions[i * 3] ?? 0,
        buffers.positions[i * 3 + 1] ?? 0,
        buffers.positions[i * 3 + 2] ?? 0,
      );
      m.makeScale(scale.x, scale.y, scale.z).setPosition(pos);
      mesh.setMatrixAt(i, m);
      color.setRGB(
        buffers.colors[i * 3] ?? 1,
        buffers.colors[i * 3 + 1] ?? 1,
        buffers.colors[i * 3 + 2] ?? 1,
      );
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.count = count;
    mesh.frustumCulled = false;
  }, [buffers, count, radiusScale]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, count]}
      // `instanceColor` is populated by setColorAt; `vertexColors` on material
      // tells it to read that attribute.
      key={`atoms-${count}`}
    >
      <primitive attach="geometry" object={geometry} />
      <primitive attach="material" object={material} />
      <primitive attach="instanceColor" object={instanceColor} />
    </instancedMesh>
  );
}
