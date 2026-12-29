import type { TileInstance, TileRotation } from '../types/editor';

function makeId(): string {
  return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Generates 6 TileInstances forming a 1x1x1 textured cube at grid cell (x, y, z).
 * Each face remains an independent editable tile (just like Crocotile 3D).
 */
export function buildCubeTiles(
  layerId: string,
  x: number,
  y: number,
  z: number,
  tileX: number,
  tileY: number,
  rotation: TileRotation,
  flipX: boolean,
  flipY: boolean,
  tint: string
): TileInstance[] {
  const base = {
    layerId,
    tileX,
    tileY,
    rotation,
    flipX,
    flipY,
    doubleSided: false,
    vertexOffsets: [0, 0, 0, 0] as [number, number, number, number],
    tint,
  };

  return [
    // Top (+Y) & Bottom (-Y)
    { id: makeId(), ...base, x, y: y + 1, z, plane: 'xz' },
    { id: makeId(), ...base, x, y, z, plane: 'xz', doubleSided: true },
    // Front (+Z) & Back (-Z)
    { id: makeId(), ...base, x, y, z: z + 1, plane: 'xy' },
    { id: makeId(), ...base, x, y, z, plane: 'xy', doubleSided: true },
    // Right (+X) & Left (-X)
    { id: makeId(), ...base, x: x + 1, y, z, plane: 'yz' },
    { id: makeId(), ...base, x, y, z, plane: 'yz', doubleSided: true },
  ];
}

/**
 * Generates a 1x1x1 sloped wedge / ramp facing +Z (low at z+1, high at z).
 */
export function buildWedgeTiles(
  layerId: string,
  x: number,
  y: number,
  z: number,
  tileX: number,
  tileY: number,
  rotation: TileRotation,
  flipX: boolean,
  flipY: boolean,
  tint: string
): TileInstance[] {
  const base = {
    layerId,
    tileX,
    tileY,
    rotation,
    flipX,
    flipY,
    doubleSided: true,
    tint,
  };

  return [
    // Sloped top (high at z, low at z+1)
    { id: makeId(), ...base, x, y, z, plane: 'xz', vertexOffsets: [1, 1, 0, 0] },
    // Back vertical wall at z
    { id: makeId(), ...base, x, y, z, plane: 'xy', vertexOffsets: [0, 0, 0, 0] },
    // Bottom
    { id: makeId(), ...base, x, y, z, plane: 'xz', vertexOffsets: [0, 0, 0, 0] },
  ];
}
