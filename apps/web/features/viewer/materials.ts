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
  // We route the emissive term through the per-instance CPK colour via a
  // shader injection below, so each atom glows in its own element colour
  // instead of a flat white that would wash out everything.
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

  // Two optional shader injections that both hook into `lights_fragment_end`:
  //   (a) tint emissive by the per-instance (CPK) colour, so each atom glows
  //       in its own element colour instead of a flat white (what blew out
  //       Deep Sea Glowing and Organic Tissue previously).
  //   (b) wrap-light SSS for the 'subsurface' preset kind (R-028).
  // They must be composed into a single onBeforeCompile; sequential assignment
  // would clobber whichever came first.
  const wantsEmissiveTint = m.emissiveIntensity > 0;
  const wantsSss = m.kind === 'subsurface';

  if (wantsEmissiveTint || wantsSss) {
    material.onBeforeCompile = (shader) => {
      let frag = shader.fragmentShader;

      if (wantsSss) {
        shader.uniforms.uSssColor = { value: new Color('#ff5e6c') };
        shader.uniforms.uSssPower = { value: 2.3 };
        shader.uniforms.uSssIntensity = { value: 0.55 };
        frag = frag.replace(
          'void main() {',
          /* glsl */ `
          uniform vec3 uSssColor;
          uniform float uSssPower;
          uniform float uSssIntensity;
          void main() {`,
        );
      }

      // Build one combined injection on top of lights_fragment_end so both the
      // SSS term and the emissive tint land in the right order (SSS adds
      // indirect diffuse first, then we tint the emissive output).
      const injections: string[] = [];
      if (wantsSss) {
        injections.push(/* glsl */ `
          #if NUM_DIR_LIGHTS > 0
            float __wrap = clamp(dot(normal, directionalLights[0].direction) * 0.5 + 0.5, 0.0, 1.0);
            vec3 __sss = uSssColor * pow(__wrap, uSssPower);
            reflectedLight.indirectDiffuse += __sss * uSssIntensity;
          #endif
        `);
      }
      if (wantsEmissiveTint) {
        injections.push(/* glsl */ `
          #ifdef USE_COLOR
            totalEmissiveRadiance *= vColor;
          #endif
        `);
      }

      frag = frag.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>\n${injections.join('\n')}`,
      );
      shader.fragmentShader = frag;
    };
    material.needsUpdate = true;
  }

  return material;
}
