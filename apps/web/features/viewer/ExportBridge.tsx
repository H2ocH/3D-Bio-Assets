'use client';
/**
 * Registers the live R3F renderer with the export bridge singleton.
 * Must be mounted inside <Canvas>.
 */

import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import type { PerspectiveCamera } from 'three';
import { registerScene } from '@/features/export/exportBridge';

export function ExportBridge() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    registerScene({ gl, scene, camera: camera as PerspectiveCamera });
    return () => registerScene(null);
  }, [gl, scene, camera]);

  return null;
}
