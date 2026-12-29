import { describe, expect, it } from 'vitest';
import { buildGeometryForTiles, computeTileQuad } from './tileGeometry';
import { applyAutoTilingAt } from './autoTiler';
import { expandPrefabInstances } from './prefabUtils';
import type { PrefabDefinition, TileInstance, TilesetConfig } from '../types/editor';

const mockTileset: TilesetConfig = {
  name: 'test.png',
  dataUrl: '',
  width: 128,
  height: 64,
  tileSize: 16,
  cols: 8,
  rows: 4,
};

const baseTile: TileInstance = {
  id: 't1',
  layerId: 'l1',
  x: 2,
  y: 1,
  z: 3,
  plane: 'xz',
  tileX: 0,
  tileY: 0,
  rotation: 0,
  flipX: false,
  flipY: false,
  doubleSided: true,
  vertexOffsets: [0, 0.5, 0.5, 0],
  tint: '#ffffff',
};

describe('tileGeometry', () => {
  it('computes XZ quad positions with vertex offsets', () => {
    const quad = computeTileQuad(baseTile, mockTileset, 1);
    expect(quad.positions).toEqual([
      [2, 1, 3],
      [3, 1.5, 3],
      [3, 1.5, 4],
      [2, 1, 4],
    ]);
    expect(quad.indices).toEqual([0, 3, 2, 0, 2, 1]);
  });

  it('supports split sub-tiles (scale=0.5) and inverted normals', () => {
    const quad = computeTileQuad(
      { ...baseTile, scale: 0.5, vertexOffsets: [0, 0, 0, 0], invertNormal: true },
      mockTileset,
      1
    );
    expect(quad.positions).toEqual([
      [2, 1, 3],
      [2.5, 1, 3],
      [2.5, 1, 3.5],
      [2, 1, 3.5],
    ]);
    expect(quad.indices).toEqual([0, 2, 3, 0, 1, 2]);
  });

  it('rotates UV coordinates by 90 degrees clockwise', () => {
    const unrotated = computeTileQuad(baseTile, mockTileset, 1);
    const rotated = computeTileQuad({ ...baseTile, rotation: 90 }, mockTileset, 1);
    expect(rotated.uvs[0]).toEqual(unrotated.uvs[3]);
    expect(rotated.uvs[1]).toEqual(unrotated.uvs[0]);
  });

  it('builds valid BufferGeometry with position, uv, color, and index attributes', () => {
    const geo = buildGeometryForTiles([baseTile, { ...baseTile, id: 't2', x: 3 }], mockTileset, 1);
    expect(geo.getAttribute('position').count).toBe(8);
    expect(geo.getAttribute('uv').count).toBe(8);
    expect(geo.getAttribute('color').count).toBe(8);
    expect(geo.getIndex()?.count).toBe(12);
    geo.dispose();
  });

  it('auto-tiles a 3x3 floor center and edges cleanly', () => {
    const tiles: TileInstance[] = [];
    for (let x = 0; x < 3; x++) {
      for (let z = 0; z < 3; z++) {
        tiles.push({ ...baseTile, id: `f-${x}-${z}`, x, y: 0, z });
      }
    }
    const result = applyAutoTilingAt(tiles, 'l1', 0, [[1, 1]], {
      centerTile: { x: 4, y: 0 },
      edgeTile: { x: 1, y: 0 },
      cornerTile: { x: 2, y: 0 },
    });
    const center = result.find((t) => t.id === 'f-1-1')!;
    const northEdge = result.find((t) => t.id === 'f-1-0')!;
    expect(center.tileX).toBe(4);
    expect(northEdge.tileX).toBe(1);
    expect(northEdge.rotation).toBe(0);
  });

  it('expands prefab instances with Y rotation', () => {
    const prefabs: PrefabDefinition[] = [
      {
        id: 'p1',
        name: 'Wall',
        tiles: [{ ...baseTile, x: 1, y: 0, z: 0, plane: 'xy' }],
      },
    ];
    const expanded = expandPrefabInstances(
      [{ id: 'i1', prefabId: 'p1', x: 5, y: 0, z: 5, rotationY: 90 }],
      prefabs,
      'l1'
    );
    expect(expanded[0].x).toBe(5);
    expect(expanded[0].z).toBe(6);
    expect(expanded[0].plane).toBe('yz');
  });
});
