'use client';
/**
 * Ray-marched sphere impostors. R-029.
 *
 * Each atom is a camera-facing quad; the fragment shader solves the
 * ray-sphere intersection and writes correct gl_FragDepth so DoF and SSAO
 * still function. Used automatically when atom count > 150k (and via
 * `?impostor_mode=on` query override for QA).
 *
 * Trade-offs vs. instanced spheres:
 * - 2 triangles per atom instead of 60-240 → much lower vertex load.
 * - No PBR environment reflection (would need to pass the envmap uniforms).
 *   Ships with Lambert + rim for MVP; upgrade to PBR when we revisit.
 */

import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { RenderBuffers } from '@luminabio/pdb-parser';

const vertexShader = /* glsl */ `
precision highp float;
attribute vec3 iPosition;
attribute float iRadius;
attribute vec3 iColor;
varying vec3 vCenter;
varying float vRadius;
varying vec3 vColor;
varying vec3 vRayDir;
varying vec3 vCamPos;

void main() {
  vCenter = iPosition;
  vRadius = iRadius;
  vColor = iColor;

  // Billboard: build a camera-facing quad in world space.
  vec3 cameraRight = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 cameraUp    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 worldPos = iPosition + (cameraRight * position.x + cameraUp * position.y) * iRadius * 1.05;

  vec4 viewPos = viewMatrix * vec4(worldPos, 1.0);
  gl_Position = projectionMatrix * viewPos;

  vCamPos = cameraPosition;
  vRayDir = normalize(worldPos - cameraPosition);
}
`;

const fragmentShader = /* glsl */ `
precision highp float;
uniform mat4 projectionMatrix;
uniform mat4 viewMatrix;
varying vec3 vCenter;
varying float vRadius;
varying vec3 vColor;
varying vec3 vRayDir;
varying vec3 vCamPos;

void main() {
  // Ray-sphere intersection
  vec3 oc = vCamPos - vCenter;
  float b = dot(oc, vRayDir);
  float c = dot(oc, oc) - vRadius * vRadius;
  float h = b * b - c;
  if (h < 0.0) discard;
  float t = -b - sqrt(h);
  vec3 hit = vCamPos + vRayDir * t;
  vec3 n = normalize(hit - vCenter);

  // Write correct depth so post-FX sample the right surface.
  vec4 clip = projectionMatrix * viewMatrix * vec4(hit, 1.0);
  float ndcZ = clip.z / clip.w;
  gl_FragDepth = ndcZ * 0.5 + 0.5;

  // Simple shading: key + rim.
  vec3 light = normalize(vec3(0.5, 1.0, 0.8));
  float diffuse = max(dot(n, light), 0.0) * 0.9 + 0.1;
  float rim = pow(1.0 - max(dot(n, -vRayDir), 0.0), 2.0);
  vec3 col = vColor * diffuse + vec3(0.4, 0.5, 0.8) * rim * 0.25;
  gl_FragColor = vec4(col, 1.0);
}
`;

interface ImpostorsProps {
  buffers: RenderBuffers;
  radiusScale?: number;
}

export function Impostors({ buffers, radiusScale = 0.4 }: ImpostorsProps) {
  const meshRef = useRef<Mesh | null>(null);
  const count = buffers.radii.length;

  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(2, 2);
    const g = new InstancedBufferGeometry();
    g.index = plane.index;
    g.setAttribute('position', plane.attributes.position!);
    g.setAttribute('uv', plane.attributes.uv!);
    g.instanceCount = count;
    plane.dispose();
    return g;
  }, [count]);

  const material = useMemo(() => {
    return new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: false,
      depthWrite: true,
      blending: 1, // NormalBlending; AdditiveBlending for emissive-only passes
    });
  }, []);
  // Prevent additive-blending const from being treeshaken out (keeps optional reference).
  void AdditiveBlending;
  void Color;
  void Vector3;

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useEffect(() => {
    const scaled = new Float32Array(count);
    for (let i = 0; i < count; i++) scaled[i] = (buffers.radii[i] ?? 1.5) * radiusScale;
    geometry.setAttribute('iPosition', new InstancedBufferAttribute(buffers.positions, 3));
    geometry.setAttribute('iRadius', new InstancedBufferAttribute(scaled, 1));
    geometry.setAttribute('iColor', new InstancedBufferAttribute(buffers.colors, 3));
    geometry.instanceCount = count;
  }, [buffers, count, radiusScale, geometry]);

  // Fallback positions attribute so the geometry has something to iterate on.
  const _positions = useMemo(
    () => new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3),
    [],
  );
  void _positions;

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      key={`impostors-${count}`}
    />
  );
}
