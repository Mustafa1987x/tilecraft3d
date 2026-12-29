import * as THREE from 'three';
import type { PointLightItem, TileInstance, TilesetConfig } from '../types/editor';
import { computeTileQuad } from './tileGeometry';

/**
 * Bakes ambient + point light illumination into per-corner vertexColors on every tile.
 * Allows retro/PS1 vertex-lit exports without needing runtime lights in game engines.
 */
export function bakeVertexLighting(
  tiles: TileInstance[],
  pointLights: PointLightItem[],
  tileset: TilesetConfig,
  ambientColor = '#4a5063'
): TileInstance[] {
  const baseAmbient = new THREE.Color(ambientColor);
  const activeLights = pointLights.filter((l) => l.enabled);

  return tiles.map((tile) => {
    const quad = computeTileQuad(tile, tileset, 1);
    const tint = new THREE.Color(tile.tint || '#ffffff');
    const bakedCorners: [string, string, string, string] = ['#ffffff', '#ffffff', '#ffffff', '#ffffff'];

    for (let i = 0; i < 4; i++) {
      const [vx, vy, vz] = quad.positions[i];
      const accum = baseAmbient.clone();

      for (const light of activeLights) {
        const dx = light.x - vx;
        const dy = light.y - vy;
        const dz = light.z - vz;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < light.distance) {
          const falloff = Math.pow(1 - dist / light.distance, 1.5) * light.intensity;
          const lc = new THREE.Color(light.color);
          accum.r += lc.r * falloff;
          accum.g += lc.g * falloff;
          accum.b += lc.b * falloff;
        }
      }

      accum.multiply(tint);
      accum.r = Math.min(1, accum.r);
      accum.g = Math.min(1, accum.g);
      accum.b = Math.min(1, accum.b);
      bakedCorners[i] = `#${accum.getHexString()}`;
    }

    return {
      ...tile,
      vertexColors: bakedCorners,
    };
  });
}
