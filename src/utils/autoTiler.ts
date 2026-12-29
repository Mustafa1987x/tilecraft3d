import type { TileInstance, TileRotation } from '../types/editor';

export interface AutoTileRule {
  centerTile: { x: number; y: number };
  edgeTile: { x: number; y: number };
  cornerTile: { x: number; y: number };
}

/**
 * Updates auto-tiled XZ floor tiles around (x, y, z) based on 4-way cardinal neighbors.
 * Neighbors present = 1 (N), 2 (E), 4 (S), 8 (W).
 */
export function applyAutoTilingAt(
  tiles: TileInstance[],
  layerId: string,
  y: number,
  targetCoords: [number, number][],
  rule: AutoTileRule
): TileInstance[] {
  const key = (cx: number, cz: number) => `${cx},${cz}`;
  const floorMap = new Map<string, TileInstance>();

  for (const t of tiles) {
    if (t.layerId === layerId && t.plane === 'xz' && Math.abs(t.y - y) < 0.01) {
      floorMap.set(key(Math.round(t.x), Math.round(t.z)), t);
    }
  }

  // Recompute for target cells and their immediate cardinal neighbors
  const toUpdate = new Set<string>();
  for (const [tx, tz] of targetCoords) {
    toUpdate.add(key(tx, tz));
    toUpdate.add(key(tx, tz - 1));
    toUpdate.add(key(tx + 1, tz));
    toUpdate.add(key(tx, tz + 1));
    toUpdate.add(key(tx - 1, tz));
  }

  const updatedIds = new Map<string, { tileX: number; tileY: number; rotation: TileRotation }>();

  for (const k of toUpdate) {
    const tile = floorMap.get(k);
    if (!tile) continue;
    const cx = Math.round(tile.x);
    const cz = Math.round(tile.z);

    const hasN = floorMap.has(key(cx, cz - 1));
    const hasE = floorMap.has(key(cx + 1, cz));
    const hasS = floorMap.has(key(cx, cz + 1));
    const hasW = floorMap.has(key(cx - 1, cz));

    const count = Number(hasN) + Number(hasE) + Number(hasS) + Number(hasW);

    if (count === 4) {
      updatedIds.set(tile.id, { tileX: rule.centerTile.x, tileY: rule.centerTile.y, rotation: 0 });
    } else if (count === 3) {
      // Single exposed edge
      let rot: TileRotation = 0;
      if (!hasN) rot = 0;
      else if (!hasE) rot = 90;
      else if (!hasS) rot = 180;
      else if (!hasW) rot = 270;
      updatedIds.set(tile.id, { tileX: rule.edgeTile.x, tileY: rule.edgeTile.y, rotation: rot });
    } else if (count === 2 && ((hasN && hasS) || (hasE && hasW))) {
      // Bridge / strip
      updatedIds.set(tile.id, {
        tileX: rule.edgeTile.x,
        tileY: rule.edgeTile.y,
        rotation: hasN && hasS ? 90 : 0,
      });
    } else {
      // Outer corner or isolated tile
      let rot: TileRotation = 0;
      if (!hasN && !hasW) rot = 0;
      else if (!hasN && !hasE) rot = 90;
      else if (!hasS && !hasE) rot = 180;
      else rot = 270;
      updatedIds.set(tile.id, { tileX: rule.cornerTile.x, tileY: rule.cornerTile.y, rotation: rot });
    }
  }

  return tiles.map((t) => {
    const patch = updatedIds.get(t.id);
    return patch ? { ...t, ...patch } : t;
  });
}
