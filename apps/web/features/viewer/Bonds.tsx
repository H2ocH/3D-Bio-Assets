'use client';
/**
 * Instanced cylinder bonds. R-022.
 *
 * Base geometry: CylinderGeometry(1, 1, 1, 12). The cylinder is modelled with
 * its length along the Y axis; per-instance we rotate from Y to the
 * (bondB - bondA) direction, scale Y to the bond length and X/Z to the bond
 * radius, and translate to the midpoint.
 */

import { useEffect, useMemo, useRef } from 'react';
import {
  Color,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type MeshPhysicalMaterial,
} from 'three';
import type { RenderBuffers } from '@luminabio/pdb-parser';

interface BondsProps {
  buffers: RenderBuffers;
  material: MeshPhysicalMaterial;
  radius?: number;
}

const Y_AXIS = new Vector3(0, 1, 0);

export function Bonds({ buffers, material, radius = 0.14 }: BondsProps) {
  const meshRef = useRef<InstancedMesh | null>(null);
  const bondCount = buffers.bondA.length;

  const geometry = useMemo(() => new CylinderGeometry(1, 1, 1, 12, 1, true), []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    if (bondCount === 0) {
      mesh.count = 0;
      return;
    }
    const m = new Matrix4();
    const scale = new Vector3();
    const mid = new Vector3();
    const start = new Vector3();
    const end = new Vector3();
    const dir = new Vector3();
    const q = new Quaternion();
    const bondColor = new Color();
    const colorA = new Color();
    const colorB = new Color();

    for (let k = 0; k < bondCount; k++) {
      const ia = buffers.bondA[k]!;
      const ib = buffers.bondB[k]!;
      start.set(
        buffers.positions[ia * 3] ?? 0,
        buffers.positions[ia * 3 + 1] ?? 0,
        buffers.positions[ia * 3 + 2] ?? 0,
      );
      end.set(
        buffers.positions[ib * 3] ?? 0,
        buffers.positions[ib * 3 + 1] ?? 0,
        buffers.positions[ib * 3 + 2] ?? 0,
      );
      dir.subVectors(end, start);
      const length = dir.length() || 1e-6;
      dir.multiplyScalar(1 / length);
      mid.addVectors(start, end).multiplyScalar(0.5);
      q.setFromUnitVectors(Y_AXIS, dir);
      scale.set(radius, length, radius);
      m.compose(mid, q, scale);
      mesh.setMatrixAt(k, m);

      // Average the two endpoint colours for a plausible per-bond colour.
      colorA.setRGB(
        buffers.colors[ia * 3] ?? 1,
        buffers.colors[ia * 3 + 1] ?? 1,
        buffers.colors[ia * 3 + 2] ?? 1,
      );
      colorB.setRGB(
        buffers.colors[ib * 3] ?? 1,
        buffers.colors[ib * 3 + 1] ?? 1,
        buffers.colors[ib * 3 + 2] ?? 1,
      );
      bondColor.setRGB(
        (colorA.r + colorB.r) * 0.5,
        (colorA.g + colorB.g) * 0.5,
        (colorA.b + colorB.b) * 0.5,
      );
      mesh.setColorAt(k, bondColor);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.count = bondCount;
    mesh.frustumCulled = false;
  }, [buffers, bondCount, radius]);

  if (bondCount === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[geometry, material, bondCount]} key={`bonds-${bondCount}`}>
      <primitive attach="geometry" object={geometry} />
      <primitive attach="material" object={material} />
    </instancedMesh>
  );
}
