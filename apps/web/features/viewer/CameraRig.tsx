'use client';
/**
 * Camera framing + auto-fit + `R`-key reset. R-024.
 *
 * On structure change we compute a bounding sphere and nudge the camera to
 * (bbox.center + offset) with a 1.2× margin, then tween smoothly over 400ms.
 */

import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Box3, Sphere, Vector3 } from 'three';
import type { ComponentRef } from 'react';
import type { Structure } from '@luminabio/pdb-parser';

type OrbitControlsImpl = ComponentRef<typeof OrbitControls>;

const MARGIN = 1.25;
const FOV_DEG = 28;

interface CameraRigProps {
  structure: Structure | null;
}

export function CameraRig({ structure }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const camera = useThree((state) => state.camera);
  const tweenRef = useRef<{
    fromPos: Vector3;
    toPos: Vector3;
    fromTarget: Vector3;
    toTarget: Vector3;
    t0: number;
    duration: number;
  } | null>(null);

  // Compute auto-fit target whenever the structure identity changes.
  useEffect(() => {
    if (!structure) return;
    const box = new Box3(new Vector3(...structure.bbox.min), new Vector3(...structure.bbox.max));
    const sphere = box.getBoundingSphere(new Sphere());
    const radius = Math.max(sphere.radius, 1);
    const halfFov = (FOV_DEG * Math.PI) / 180 / 2;
    const distance = (radius * MARGIN) / Math.sin(halfFov);

    const target = sphere.center.clone();
    const toPos = target.clone().add(new Vector3(0.4, 0.3, 1).normalize().multiplyScalar(distance));

    const controls = controlsRef.current;
    tweenRef.current = {
      fromPos: camera.position.clone(),
      toPos,
      fromTarget: controls?.target.clone() ?? new Vector3(0, 0, 0),
      toTarget: target,
      t0: performance.now(),
      duration: 400,
    };
  }, [structure, camera]);

  useFrame(() => {
    const tw = tweenRef.current;
    if (!tw) return;
    const elapsed = performance.now() - tw.t0;
    const t = Math.min(1, elapsed / tw.duration);
    // ease out cubic
    const k = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(tw.fromPos, tw.toPos, k);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.lerpVectors(tw.fromTarget, tw.toTarget, k);
      controls.update();
    }
    if (t >= 1) tweenRef.current = null;
  });

  // 'R' resets by nudging through the useEffect path (clone the structure ref).
  useEffect(() => {
    if (!structure) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r' && !isTextInputFocused()) {
        const box = new Box3(
          new Vector3(...structure.bbox.min),
          new Vector3(...structure.bbox.max),
        );
        const sphere = box.getBoundingSphere(new Sphere());
        const radius = Math.max(sphere.radius, 1);
        const halfFov = (FOV_DEG * Math.PI) / 180 / 2;
        const distance = (radius * MARGIN) / Math.sin(halfFov);
        const target = sphere.center.clone();
        const toPos = target
          .clone()
          .add(new Vector3(0.4, 0.3, 1).normalize().multiplyScalar(distance));
        tweenRef.current = {
          fromPos: camera.position.clone(),
          toPos,
          fromTarget: controlsRef.current?.target.clone() ?? new Vector3(0, 0, 0),
          toTarget: target,
          t0: performance.now(),
          duration: 400,
        };
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [structure, camera]);

  return (
    <>
      <PerspectiveCamera makeDefault fov={FOV_DEG} near={0.1} far={1000} position={[0, 0, 30]} />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enablePan
        minDistance={1}
        maxDistance={500}
      />
    </>
  );
}

function isTextInputFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || (el as HTMLElement).isContentEditable;
}
