/**
 * Preset → three.js material builder. R-026 + R-028.
 *
 * Returns a MeshPhysicalMaterial configured from the preset. For the
 * 'subsurface' kind we inject a wrap-light SSS approximation via
 * `onBeforeCompile` — not a physically correct SSS pass, but reads as
 * "tissue" at marketing resolutions and costs the same as the base PBR.
 */

import { Color, DoubleSide, MeshPhysicalMaterial } from 'three';
import type { Preset } from '@luminabio/scene-schema';

export function buildMaterial(preset: Preset): MeshPhysicalMaterial {
  const m = preset.material;
  const material = new MeshPhysicalMaterial({
    color: 0xffffff, // per-instance colour overrides this via instanceColor
    vertexColors: true,
    roughness: m.roughness,
    metalness: m.metalness,
    clearcoat: m.clearcoat,
    clearcoatRoughness: Math.max(0, m.roughness - 0.1),
    transmission: m.transmission,
    thickness: m.thickness,
    ior: 1.4,
    emissive: new Color(0xffffff),
    emissiveIntensity: m.emissiveIntensity,
    envMapIntensity: m.envMapIntensity,
    transparent: m.transmission > 0,
    side: DoubleSide,
  });

  // R-028: wrap-light SSS approximation for the 'organic-tissue' preset.
  if (m.kind === 'subsurface') {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uSssColor = { value: new Color('#ff5e6c') };
      shader.uniforms.uSssPower = { value: 2.3 };
      shader.uniforms.uSssIntensity = { value: 0.55 };

      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        /* glsl */ `
        uniform vec3 uSssColor;
        uniform float uSssPower;
        uniform float uSssIntensity;
        void main() {`,
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        /* glsl */ `
        #include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          float wrap = clamp(dot(normal, directionalLights[0].direction) * 0.5 + 0.5, 0.0, 1.0);
          vec3 sss = uSssColor * pow(wrap, uSssPower);
          reflectedLight.indirectDiffuse += sss * uSssIntensity;
        #endif
        `,
      );
    };
    material.needsUpdate = true;
  }

  return material;
}
