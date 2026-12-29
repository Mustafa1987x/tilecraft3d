import * as THREE from 'three';
import type { Layer, TileInstance, TilesetConfig } from '../types/editor';

export interface QuadData {
  positions: [number, number, number][];
  uvs: [number, number][];
  indices: [number, number, number, number, number, number];
}

/**
 * Computes the 4 corner 3D positions and UV coordinates for a single TileInstance.
 * Corner order: 0=TL, 1=TR, 2=BR, 3=BL when viewed from the positive normal side.
 */
export function computeTileQuad(
  tile: TileInstance,
  tileset: TilesetConfig,
  gridSize = 1,
  animFrameOffset = 0
): QuadData {
  const { x, y, z, plane, vertexOffsets } = tile;
  const [o0, o1, o2, o3] = vertexOffsets;

  const px = x * gridSize;
  const py = y * gridSize;
  const pz = z * gridSize;
  const s = gridSize * (tile.scale ?? 1);

  let positions: [number, number, number][];
  if (plane === 'xz') {
    positions = [
      [px, py + o0 * s, pz],
      [px + s, py + o1 * s, pz],
      [px + s, py + o2 * s, pz + s],
      [px, py + o3 * s, pz + s],
    ];
  } else if (plane === 'xy') {
    positions = [
      [px, py + s, pz + o0 * s],
      [px + s, py + s, pz + o1 * s],
      [px + s, py, pz + o2 * s],
      [px, py, pz + o3 * s],
    ];
  } else {
    positions = [
      [px + o0 * s, py + s, pz + s],
      [px + o1 * s, py + s, pz],
      [px + o2 * s, py, pz],
      [px + o3 * s, py, pz + s],
    ];
  }

  const epsU = 0.05 / Math.max(1, tileset.width);
  const epsV = 0.05 / Math.max(1, tileset.height);

  const frameShift = tile.animFrames && tile.animFrames > 1 ? animFrameOffset % tile.animFrames : 0;
  const tx = Math.min(tileset.cols - 1, tile.tileX + frameShift);

  const rawU0 = tx / tileset.cols + epsU;
  const rawU1 = (tx + 1) / tileset.cols - epsU;
  const rawV1 = 1 - tile.tileY / tileset.rows - epsV;
  const rawV0 = 1 - (tile.tileY + 1) / tileset.rows + epsV;

  const tileW = rawU1 - rawU0;
  const tileH = rawV1 - rawV0;
  const offU = (tile.uvOffsetX ?? 0) * tileW;
  const offV = (tile.uvOffsetY ?? 0) * tileH;
  const scU = tile.uvScaleX ?? 1;
  const scV = tile.uvScaleY ?? 1;

  const u0 = rawU0 + offU;
  const u1 = rawU0 + offU + tileW * scU;
  const v1 = rawV1 + offV;
  const v0 = rawV1 + offV - tileH * scV;

  let corners: [number, number][] = [
    [u0, v1],
    [u1, v1],
    [u1, v0],
    [u0, v0],
  ];

  if (tile.flipX) {
    corners = [corners[1], corners[0], corners[3], corners[2]];
  }
  if (tile.flipY) {
    corners = [corners[3], corners[2], corners[1], corners[0]];
  }

  const rotSteps = (tile.rotation / 90) % 4;
  for (let i = 0; i < rotSteps; i++) {
    corners = [corners[3], corners[0], corners[1], corners[2]];
  }

  const indices: [number, number, number, number, number, number] = tile.invertNormal
    ? [0, 2, 3, 0, 1, 2]
    : [0, 3, 2, 0, 2, 1];

  if (tile.cornerOffsets3D) {
    for (let i = 0; i < 4; i++) {
      positions[i][0] += tile.cornerOffsets3D[i][0] * s;
      positions[i][1] += tile.cornerOffsets3D[i][1] * s;
      positions[i][2] += tile.cornerOffsets3D[i][2] * s;
    }
  }

  return { positions, uvs: corners, indices };
}

/**
 * Builds a Three.js BufferGeometry for a list of tiles.
 */
export function buildGeometryForTiles(
  tiles: TileInstance[],
  tileset: TilesetConfig,
  gridSize = 1,
  animTimeSec = 0
): THREE.BufferGeometry {
  const posArr: number[] = [];
  const uvArr: number[] = [];
  const colorArr: number[] = [];
  const indexArr: number[] = [];

  const color = new THREE.Color();

  tiles.forEach((tile, idx) => {
    const fps = tile.animFps ?? 4;
    const frameOffset =
      tile.animFrames && tile.animFrames > 1 ? Math.floor(animTimeSec * fps) : 0;
    const quad = computeTileQuad(tile, tileset, gridSize, frameOffset);
    const baseVertex = idx * 4;

    for (let i = 0; i < 4; i++) {
      posArr.push(...quad.positions[i]);
      uvArr.push(...quad.uvs[i]);
      const hex = tile.vertexColors?.[i] || tile.tint || '#ffffff';
      color.set(hex);
      colorArr.push(color.r, color.g, color.b);
    }

    for (const localIdx of quad.indices) {
      indexArr.push(baseVertex + localIdx);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colorArr, 3));
  geometry.setIndex(indexArr);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a THREE.Group organized by visible layers for scene rendering or GLTF/OBJ export.
 */
export function buildExportGroup(
  tiles: TileInstance[],
  layers: Layer[],
  tileset: TilesetConfig,
  texture: THREE.Texture,
  gridSize = 1
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'TileCraft3D_Scene';

  const visibleLayerIds = new Set(layers.filter((l) => l.visible).map((l) => l.id));

  for (const layer of layers) {
    if (!visibleLayerIds.has(layer.id)) continue;
    const layerTiles = tiles.filter((t) => t.layerId === layer.id);
    if (layerTiles.length === 0) continue;

    const singleSided = layerTiles.filter((t) => !t.doubleSided);
    const doubleSided = layerTiles.filter((t) => t.doubleSided);

    const layerGroup = new THREE.Group();
    layerGroup.name = layer.name.replace(/[^a-zA-Z0-9_-]/g, '_');

    if (singleSided.length > 0) {
      const geo = buildGeometryForTiles(singleSided, tileset, gridSize);
      const mat = new THREE.MeshStandardMaterial({
        map: texture,
        vertexColors: true,
        transparent: true,
        alphaTest: 0.1,
        roughness: 0.85,
        metalness: 0.05,
        side: THREE.FrontSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `${layerGroup.name}_front`;
      layerGroup.add(mesh);
    }

    if (doubleSided.length > 0) {
      const geo = buildGeometryForTiles(doubleSided, tileset, gridSize);
      const mat = new THREE.MeshStandardMaterial({
        map: texture,
        vertexColors: true,
        transparent: true,
        alphaTest: 0.1,
        roughness: 0.85,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `${layerGroup.name}_double`;
      layerGroup.add(mesh);
    }

    root.add(layerGroup);
  }

  return root;
}
