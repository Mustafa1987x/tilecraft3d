import type { PrefabDefinition, PrefabInstance, TileInstance } from '../types/editor';

/**
 * Expands all PrefabInstances into world-space TileInstances for rendering and GLB/OBJ export.
 * Updating a PrefabDefinition automatically updates every instance on screen and in exports.
 */
export function expandPrefabInstances(
  instances: PrefabInstance[],
  prefabs: PrefabDefinition[],
  targetLayerId: string
): TileInstance[] {
  const prefabMap = new Map(prefabs.map((p) => [p.id, p]));
  const result: TileInstance[] = [];

  for (const inst of instances) {
    const def = prefabMap.get(inst.prefabId);
    if (!def) continue;

    def.tiles.forEach((localTile, idx) => {
      let rx = localTile.x;
      let rz = localTile.z;
      let plane = localTile.plane;

      if (inst.rotationY === 90) {
        rx = -localTile.z;
        rz = localTile.x;
        if (plane === 'xy') plane = 'yz';
        else if (plane === 'yz') plane = 'xy';
      } else if (inst.rotationY === 180) {
        rx = -localTile.x;
        rz = -localTile.z;
      } else if (inst.rotationY === 270) {
        rx = localTile.z;
        rz = -localTile.x;
        if (plane === 'xy') plane = 'yz';
        else if (plane === 'yz') plane = 'xy';
      }

      result.push({
        ...localTile,
        id: `${inst.id}-t${idx}`,
        layerId: targetLayerId,
        x: inst.x + rx,
        y: inst.y + localTile.y,
        z: inst.z + rz,
        plane,
      });
    });
  }

  return result;
}
