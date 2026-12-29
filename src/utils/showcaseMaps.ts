import type { Layer, PointLightItem, TileInstance, TilesetConfig } from '../types/editor';
import { bakeVertexLighting } from './lightingBaker';
import { createSewerTileset } from './sewerTileset';
import { createDungeonTileset, createSciFiTileset } from './starterAssets';
import { createCabinTileset, createSwampTileset } from './natureTilesets';

export interface ShowcaseMapData {
  name: string;
  tileset: TilesetConfig;
  layers: Layer[];
  tiles: TileInstance[];
  pointLights: PointLightItem[];
  bgColor: string;
  fog: boolean;
}

function makeAdder(tiles: TileInstance[], prefix: string) {
  let seq = 1;
  return (
    layerId: string,
    x: number,
    y: number,
    z: number,
    plane: 'xz' | 'xy' | 'yz',
    tileX: number,
    tileY: number,
    opts: Partial<TileInstance> = {}
  ) => {
    tiles.push({
      id: `${prefix}-${seq++}`,
      layerId,
      x,
      y,
      z,
      plane,
      tileX,
      tileY,
      rotation: 0,
      flipX: false,
      flipY: false,
      doubleSided: true,
      vertexOffsets: [0, 0, 0, 0],
      tint: '#ffffff',
      ...opts,
    });
  };
}

/**
 * 1. Cyber Lab Reactor (Sci-Fi 10x10 two-level reactor chamber with animated energy core)
 */
export function createCyberLabMap(): ShowcaseMapData {
  const tileset = createSciFiTileset();
  const layers: Layer[] = [
    { id: 'scifi-floor', name: 'Deck & Hazard Pit', visible: true, locked: false },
    { id: 'scifi-walls', name: 'Hull & Server Racks', visible: true, locked: false },
    { id: 'scifi-core', name: 'Reactor & Catwalks', visible: true, locked: false },
  ];
  const tiles: TileInstance[] = [];
  const add = makeAdder(tiles, 'scifi');

  // 9x9 deck (-4..4) with recessed hazard pit (-1..1, -1..1)
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      const inPit = Math.abs(x) <= 1 && Math.abs(z) <= 1;
      const isEdge = Math.abs(x) === 2 && Math.abs(z) <= 2 || Math.abs(z) === 2 && Math.abs(x) <= 2;
      if (inPit) {
        add('scifi-floor', x, -0.5, z, 'xz', 7, 0);
      } else if (isEdge) {
        add('scifi-floor', x, 0, z, 'xz', 1, 0); // hazard stripes around reactor pit
      } else {
        add('scifi-floor', x, 0, z, 'xz', 0, 0);
      }
    }
  }

  // Pit inner walls
  for (let i = -1; i <= 1; i++) {
    add('scifi-floor', i, -0.5, -1, 'xy', 1, 0, { scale: 0.5 });
    add('scifi-floor', i, -0.5, 2, 'xy', 1, 0, { scale: 0.5 });
    add('scifi-floor', -1, -0.5, i, 'yz', 1, 0, { scale: 0.5 });
    add('scifi-floor', 2, -0.5, i, 'yz', 1, 0, { scale: 0.5 });
  }

  // Back wall (z = -4, y = 0..2) with neon trims, server racks, and glass windows
  for (let x = -4; x <= 4; x++) {
    add('scifi-walls', x, 0, -4, 'xy', Math.abs(x) === 2 ? 6 : 2, 0); // cyan neon & servers
    add('scifi-walls', x, 1, -4, 'xy', Math.abs(x) <= 1 ? 5 : 6, 0); // observation glass + racks
    add('scifi-walls', x, 2, -4, 'xy', x % 2 === 0 ? 4 : 7, 0); // vents & hull
  }

  // Left wall (x = -4, y = 0..2) with magenta neon & door
  for (let z = -4; z <= 4; z++) {
    const isDoor = z === 1;
    add('scifi-walls', -4, 0, z, 'yz', isDoor ? 4 : 3, isDoor ? 1 : 0);
    add('scifi-walls', -4, 1, z, 'yz', z === -2 ? 6 : 7, 0);
    add('scifi-walls', -4, 2, z, 'yz', 4, 0);
  }

  // Central Animated Energy Core Pillar (0, -0.5..2.5, 0)
  for (let y = 0; y <= 2; y++) {
    add('scifi-core', 0, y - 0.5, 0, 'xy', 0, 1, { animFrames: 3, animFps: 6 });
    add('scifi-core', 0, y - 0.5, 1, 'xy', 0, 1, { animFrames: 3, animFps: 6 });
    add('scifi-core', 0, y - 0.5, 0, 'yz', 0, 1, { animFrames: 3, animFps: 6 });
    add('scifi-core', 1, y - 0.5, 0, 'yz', 0, 1, { animFrames: 3, animFps: 6 });
  }
  add('scifi-core', 0, 2.5, 0, 'xz', 7, 0);

  // Elevated catwalk bridge on back (z=-3..-2, y=1.5) + sloped ramp
  for (let x = -3; x <= 3; x++) {
    add('scifi-core', x, 1.5, -3, 'xz', 0, 0);
  }
  add('scifi-core', 3, 0, -2, 'xz', 4, 0, { vertexOffsets: [1.5, 1.5, 0, 0] });

  // Tech crates
  add('scifi-core', -3, 0, 2, 'xy', 3, 1);
  add('scifi-core', -3, 1, 2, 'xz', 3, 1);
  add('scifi-core', -3, 0, 3, 'xy', 3, 1);
  add('scifi-core', -2, 0, 2, 'yz', 3, 1);

  const pointLights: PointLightItem[] = [
    { id: 'sf-core', name: 'Reactor Core', x: 0.5, y: 1.2, z: 0.5, color: '#38e8ff', intensity: 2.8, distance: 7.5, enabled: true },
    { id: 'sf-mag', name: 'Magenta Bay', x: -3.2, y: 1.3, z: 0.5, color: '#ff4fd8', intensity: 2.0, distance: 6.0, enabled: true },
    { id: 'sf-top', name: 'Ceiling Strip', x: 0, y: 3.5, z: -2.5, color: '#b0e0ff', intensity: 1.4, distance: 8.0, enabled: true },
  ];

  const bakedTiles = bakeVertexLighting(tiles, pointLights, tileset, '#384152');
  return {
    name: 'cyber-lab-reactor',
    tileset,
    layers,
    tiles: bakedTiles,
    pointLights,
    bgColor: '#0e1117',
    fog: true,
  };
}

/**
 * 2. Grand Gothic Dungeon Keep (10x10 multi-tier chamber with twin stairs, moat, chains, 4 torches)
 */
export function createGrandDungeonMap(): ShowcaseMapData {
  const tileset = createDungeonTileset();
  const layers: Layer[] = [
    { id: 'dg-floor', name: 'Floor & Moat', visible: true, locked: false },
    { id: 'dg-walls', name: 'Walls & Dais', visible: true, locked: false },
    { id: 'dg-props', name: 'Torches, Chains & Loot', visible: true, locked: false },
  ];
  const tiles: TileInstance[] = [];
  const add = makeAdder(tiles, 'dg');

  // 9x9 floor (-4..4) with water moat (-1..2, 0..2) and raised altar dais (z <= -2)
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      const isMoat = x >= -1 && x <= 1 && z >= 1 && z <= 2;
      const isDais = z <= -2;
      if (isMoat) {
        add('dg-floor', x, -0.4, z, 'xz', 0, 1, { animFrames: 3, animFps: 3 });
      } else if (isDais) {
        add('dg-floor', x, 1.2, z, 'xz', 3, 0);
      } else {
        add('dg-floor', x, 0, z, 'xz', 2, 0);
      }
    }
  }

  // Dais front risers & twin sloped stone staircases at x=-3 and x=3
  for (let x = -4; x <= 4; x++) {
    if (x === -3 || x === 3) {
      add('dg-walls', x, 0, -1, 'xz', 6, 0, { vertexOffsets: [1.2, 1.2, 0, 0] });
    } else {
      add('dg-walls', x, 0, -1, 'xy', 4, 0, { cornerOffsets3D: [[0, 0.2, 0], [0, 0.2, 0], [0, 0, 0], [0, 0, 0]] });
    }
  }

  // Back wall (z=-4, y=1.2..3.2) with boss door, 2 animated torches, and chains
  for (let x = -4; x <= 4; x++) {
    const isBossDoor = x === 0;
    const isTorch = x === -2 || x === 2;
    const isChain = x === -3 || x === 3;
    add('dg-walls', x, 1.2, -4, 'xy', isBossDoor ? 4 : isTorch ? 0 : 1, isBossDoor ? 1 : isTorch ? 2 : 0, isTorch ? { animFrames: 3, animFps: 6 } : {});
    add('dg-walls', x, 2.2, -4, 'xy', isChain ? 5 : 4, isChain ? 1 : 0);
  }

  // Left wall (x=-4, y=0..3) with arched iron cell door & mossy wall & torch
  for (let z = -4; z <= 4; z++) {
    const baseY = z <= -2 ? 1.2 : 0;
    const isCell = z === 1;
    const isTorch = z === 3;
    add('dg-walls', -4, baseY, z, 'yz', isCell ? 3 : isTorch ? 0 : 1, isCell ? 1 : isTorch ? 2 : 0, isTorch ? { animFrames: 3, animFps: 6 } : {});
    add('dg-walls', -4, baseY + 1, z, 'yz', 4, 0);
  }

  // Treasure chests & stone pillars
  add('dg-props', -1, 1.2, -3, 'xy', 6, 1);
  add('dg-props', 1, 1.2, -3, 'xy', 6, 1);
  add('dg-props', -3, 0, 3, 'xy', 6, 2);
  add('dg-props', -3, 1, 3, 'xy', 6, 2);
  add('dg-props', 3, 0, 3, 'xy', 6, 2);
  add('dg-props', 3, 1, 3, 'xy', 6, 2);
  add('dg-props', -2, 0.02, 2, 'xz', 0, 0);
  add('dg-props', 2, 0.02, 3, 'xz', 0, 0);

  const pointLights: PointLightItem[] = [
    { id: 'dg-t1', name: 'Torch Left', x: -1.5, y: 2.0, z: -3.2, color: '#ff9436', intensity: 2.4, distance: 7.0, enabled: true },
    { id: 'dg-t2', name: 'Torch Right', x: 2.5, y: 2.0, z: -3.2, color: '#ff9436', intensity: 2.4, distance: 7.0, enabled: true },
    { id: 'dg-t3', name: 'Side Torch', x: -3.2, y: 0.9, z: 3.5, color: '#ff8a2b', intensity: 2.0, distance: 6.0, enabled: true },
    { id: 'dg-pool', name: 'Moat Glow', x: 0.5, y: 0.5, z: 2.0, color: '#47b8ff', intensity: 1.4, distance: 5.0, enabled: true },
  ];

  const bakedTiles = bakeVertexLighting(tiles, pointLights, tileset, '#404554');
  return {
    name: 'grand-dungeon-keep',
    tileset,
    layers,
    tiles: bakedTiles,
    pointLights,
    bgColor: '#11131a',
    fog: true,
  };
}

/**
 * 3. Deep Sewer Junction (Upgraded 9x9 Sewer with upper catwalk, bridge, pipes, and baked AO)
 */
export function createGrandSewerMap(): ShowcaseMapData {
  const tileset = createSewerTileset();
  const layers: Layer[] = [
    { id: 'swr-base', name: 'Canal & Masonry', visible: true, locked: false },
    { id: 'swr-pipes', name: 'Pipes & Doors', visible: true, locked: false },
    { id: 'swr-grates', name: 'Catwalks & Railings', visible: true, locked: false },
  ];
  const tiles: TileInstance[] = [];
  const add = makeAdder(tiles, 'swr');

  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      if (x >= 1 && z >= -1) {
        add('swr-base', x, -0.4, z, 'xz', 5, 2, { animFrames: 3, animFps: 3 });
      } else if (x <= -1 && z <= -1) {
        add('swr-base', x, 1.0, z, 'xz', 4, 0);
      } else {
        add('swr-base', x, 0, z, 'xz', 5, 0);
      }
    }
  }

  for (let x = -4; x <= -1; x++) add('swr-base', x, 0, 0, 'xy', 2, 0);
  for (let z = -4; z <= -1; z++) add('swr-base', 0, 0, z, 'yz', 2, 0);

  // Back wall (z=-4)
  for (let x = -4; x <= 4; x++) {
    const sy = x <= -1 ? 1 : 0;
    for (let y = sy; y <= 2; y++) {
      let tx = 0;
      let ty = 0;
      if (y === 2 && x >= -3 && x <= 2) { tx = x === 2 ? 2 : 0; ty = 1; }
      else if (y === 1 && x === 2) { tx = 1; ty = 1; }
      else if (y === 1 && x === 3) { tx = 6; ty = 1; }
      else if (y === 1 && (x === -2 || x === 1)) { tx = 6; ty = 0; }
      else if (y === 1 && x === -1) { tx = 7; ty = 0; }
      add('swr-pipes', x, y, -4, 'xy', tx, ty);
    }
  }

  // Left wall (x=-4)
  for (let z = -4; z <= 4; z++) {
    const sy = z <= -1 ? 1 : 0;
    for (let y = sy; y <= 2; y++) {
      const isDoor = z === 2 && y === 0;
      const isLantern = z === 0 && y === 2;
      add('swr-pipes', -4, y, z, 'yz', isDoor ? 3 : isLantern ? 6 : 0, isDoor ? 2 : 0);
    }
  }

  // Elevated grate catwalk + bridge across canal + stairs
  for (let x = 0; x <= 3; x++) {
    for (let z = -1; z <= 0; z++) {
      add('swr-grates', x, 1.0, z, 'xz', 0, 2);
    }
  }
  // Railings
  for (let x = 0; x <= 3; x++) add('swr-grates', x, 1.0, 1, 'xy', 1, 2);
  add('swr-grates', 4, 1.0, -1, 'yz', 1, 2);
  add('swr-grates', 4, 1.0, 0, 'yz', 1, 2);
  // Sloped grate stairs down
  add('swr-grates', 0, 0, 1, 'xz', 0, 2, { vertexOffsets: [1, 1, 0, 0] });
  add('swr-grates', 0, 0, 1, 'yz', 2, 2);

  const pointLights: PointLightItem[] = [
    { id: 'swr-l1', name: 'Lantern W', x: -1.5, y: 1.8, z: -3.2, color: '#ffaa44', intensity: 2.3, distance: 6.5, enabled: true },
    { id: 'swr-l2', name: 'Lantern E', x: 1.5, y: 1.8, z: -3.2, color: '#ffaa44', intensity: 2.0, distance: 6.0, enabled: true },
    { id: 'swr-l3', name: 'Lantern Left', x: -3.2, y: 2.2, z: 0.5, color: '#ffaa44', intensity: 1.8, distance: 5.5, enabled: true },
    { id: 'swr-glow', name: 'Canal Glow', x: 2.5, y: 0.4, z: 2.0, color: '#68d94c', intensity: 1.5, distance: 5.5, enabled: true },
  ];

  const bakedTiles = bakeVertexLighting(tiles, pointLights, tileset, '#4f594d');
  return {
    name: 'sewer-catwalk',
    tileset,
    layers,
    tiles: bakedTiles,
    pointLights,
    bgColor: '#131618',
    fog: true,
  };
}

/**
 * 4. Haunted Forest Cabin (Detailed pre-lit cabin with porch, gable roof, trees, fence & grass)
 */
export function createHauntedCabinMap(): ShowcaseMapData {
  const tileset = createCabinTileset();
  const layers: Layer[] = [
    { id: 'cb-ground', name: 'Mound & Path', visible: true, locked: false },
    { id: 'cb-cabin', name: 'Cabin & Roof', visible: true, locked: false },
    { id: 'cb-foliage', name: 'Trees, Grass & Fence', visible: true, locked: false },
  ];
  const tiles: TileInstance[] = [];
  const add = makeAdder(tiles, 'cb');

  for (let x = -4; x <= 3; x++) {
    for (let z = -4; z <= 3; z++) {
      const isPath = (x === 0 || x === -1) && z >= 1;
      add('cb-ground', x, 0, z, 'xz', isPath ? 6 : 5, 0);
    }
  }

  for (let x = -2; x <= -1; x++) {
    add('cb-cabin', x, 0, 0, 'xy', 1, 0);
    add('cb-cabin', x, 1, 0, 'xy', x === -2 ? 2 : 0, 0);
    add('cb-cabin', x, 0, -2, 'xy', 1, 0);
    add('cb-cabin', x, 1, -2, 'xy', 0, 0);
  }
  for (let z = -2; z <= -1; z++) {
    add('cb-cabin', -2, 0, z, 'yz', 1, 0);
    add('cb-cabin', -2, 1, z, 'yz', 0, 0);
    add('cb-cabin', 0, 0, z, 'yz', 1, 0);
    add('cb-cabin', 0, 1, z, 'yz', z === -1 ? 2 : 7, 0);
  }

  // Closed triangular gables
  add('cb-cabin', -2, 2, 0, 'xy', 0, 0, { cornerOffsets3D: [[0, -0.25, 0], [0, 0.75, 0], [0, 0, 0], [0, 0, 0]] });
  add('cb-cabin', -1, 2, 0, 'xy', 0, 0, { cornerOffsets3D: [[0, 0.75, 0], [0, -0.25, 0], [0, 0, 0], [0, 0, 0]] });
  add('cb-cabin', -2, 2, -2, 'xy', 0, 0, { cornerOffsets3D: [[0, -0.25, 0], [0, 0.75, 0], [0, 0, 0], [0, 0, 0]] });
  add('cb-cabin', -1, 2, -2, 'xy', 0, 0, { cornerOffsets3D: [[0, 0.75, 0], [0, -0.25, 0], [0, 0, 0], [0, 0, 0]] });

  // Overhanging roof
  add('cb-cabin', -2, 2.75, -2, 'xz', 3, 0, { vertexOffsets: [0, 1.0, 1.0, 0], cornerOffsets3D: [[-0.2, 0, -0.2], [0, 0, -0.2], [0, 0, 0], [-0.2, 0, 0]] });
  add('cb-cabin', -2, 2.75, -1, 'xz', 4, 0, { vertexOffsets: [0, 1.0, 1.0, 0], cornerOffsets3D: [[-0.2, 0, 0], [0, 0, 0], [0, 0, 0.2], [-0.2, 0, 0.2]] });
  add('cb-cabin', -1, 2.75, -2, 'xz', 3, 0, { vertexOffsets: [1.0, 0, 0, 1.0], cornerOffsets3D: [[0, 0, -0.2], [0.2, 0, -0.2], [0.2, 0, 0], [0, 0, 0]] });
  add('cb-cabin', -1, 2.75, -1, 'xz', 3, 0, { vertexOffsets: [1.0, 0, 0, 1.0], cornerOffsets3D: [[0, 0, 0], [0.2, 0, 0], [0.2, 0, 0.2], [0, 0, 0.2]] });

  // Crossed grass tufts, fence & trees
  const spots: [number, number][] = [[1, 0], [1, 1], [2, 1], [-1, 2], [-3, 1], [-3, 2]];
  for (const [gx, gz] of spots) {
    add('cb-foliage', gx, 0, gz + 0.5, 'xy', 0, 1);
    add('cb-foliage', gx + 0.5, 0, gz, 'yz', 0, 1);
  }
  for (let fx = 1; fx <= 3; fx++) add('cb-foliage', fx, 0, -2, 'xy', 2, 1);
  add('cb-foliage', -3, 0, -1, 'xy', 1, 1);
  add('cb-foliage', -3, 0, -1, 'yz', 1, 1);
  add('cb-foliage', -3, 0, -2, 'yz', 3, 1);
  add('cb-foliage', -3, 1, -2, 'yz', 3, 1);
  add('cb-foliage', -3, 2, -2, 'xy', 1, 1);

  const pointLights: PointLightItem[] = [
    { id: 'cb-moon', name: 'Moonlight', x: 3.0, y: 4.5, z: 3.0, color: '#9cb5ff', intensity: 1.7, distance: 11, enabled: true },
    { id: 'cb-warm', name: 'Window Glow', x: -1.0, y: 1.4, z: 0.6, color: '#ff9d47', intensity: 2.0, distance: 5.0, enabled: true },
  ];

  const bakedTiles = bakeVertexLighting(tiles, pointLights, tileset, '#4c4959');
  return {
    name: 'abandoned-cabin',
    tileset,
    layers,
    tiles: bakedTiles,
    pointLights,
    bgColor: '#0c0d12',
    fog: true,
  };
}

/**
 * 5. Misty Swamp Pier (Expansive swamp with T-dock, lily pads, hut, tapered trees & reeds)
 */
export function createMistySwampMap(): ShowcaseMapData {
  const tileset = createSwampTileset();
  const layers: Layer[] = [
    { id: 'sw-water', name: 'Swamp & Lilies', visible: true, locked: false },
    { id: 'sw-dock', name: 'Pier & Hut', visible: true, locked: false },
    { id: 'sw-trees', name: 'Trees & Reeds', visible: true, locked: false },
  ];
  const tiles: TileInstance[] = [];
  const add = makeAdder(tiles, 'sw');

  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      const isIsland = x <= 0 && z <= 0;
      const isLily = !isIsland && (x * 3 + z * 2) % 5 === 0;
      add('sw-water', x, isIsland ? 0.2 : -0.25, z, 'xz', isIsland ? 4 : isLily ? 1 : 0, 0);
    }
  }

  // T-shaped wooden pier
  for (let z = 1; z <= 3; z++) {
    add('sw-dock', 0, 0.25, z, 'xz', 2, 0);
    add('sw-dock', 1, 0.25, z, 'xz', 2, 0);
  }
  add('sw-dock', 2, 0.25, 3, 'xz', 2, 0);
  add('sw-dock', -1, 0.25, 3, 'xz', 2, 0);
  for (const px of [-1, 0, 1.4, 2.4]) {
    add('sw-dock', px, -0.35, 3.8, 'xy', 3, 0, { scale: 0.6 });
  }

  // Swamp hut with closed gables
  add('sw-dock', -2, 0.2, 0, 'xy', 6, 0);
  add('sw-dock', -1, 0.2, 0, 'xy', 2, 0);
  add('sw-dock', -2, 0.2, -2, 'xy', 2, 0);
  add('sw-dock', -1, 0.2, -2, 'xy', 2, 0);
  add('sw-dock', -2, 0.2, -2, 'yz', 2, 0);
  add('sw-dock', -2, 0.2, -1, 'yz', 2, 0);
  add('sw-dock', 0, 0.2, -2, 'yz', 2, 0);
  add('sw-dock', 0, 0.2, -1, 'yz', 2, 0);
  add('sw-dock', -2, 1.2, 0, 'xy', 2, 0, { cornerOffsets3D: [[0, -1, 0], [0, -0.25, 0], [0, 0, 0], [0, 0, 0]] });
  add('sw-dock', -1, 1.2, 0, 'xy', 2, 0, { cornerOffsets3D: [[0, -0.25, 0], [0, -1, 0], [0, 0, 0], [0, 0, 0]] });
  add('sw-dock', -2, 1.2, -2, 'xy', 2, 0, { cornerOffsets3D: [[0, -1, 0], [0, -0.25, 0], [0, 0, 0], [0, 0, 0]] });
  add('sw-dock', -1, 1.2, -2, 'xy', 2, 0, { cornerOffsets3D: [[0, -0.25, 0], [0, -1, 0], [0, 0, 0], [0, 0, 0]] });
  add('sw-dock', -2, 1.2, -2, 'xz', 5, 0, { vertexOffsets: [0, 0.75, 0.75, 0] });
  add('sw-dock', -2, 1.2, -1, 'xz', 5, 0, { vertexOffsets: [0, 0.75, 0.75, 0] });
  add('sw-dock', -1, 1.2, -2, 'xz', 5, 0, { vertexOffsets: [0.75, 0, 0, 0.75] });
  add('sw-dock', -1, 1.2, -1, 'xz', 5, 0, { vertexOffsets: [0.75, 0, 0, 0.75] });
  add('sw-dock', -2.8, 0.2, 0, 'xz', 7, 0, { scale: 0.6 });

  // Tapered swamp trees + crossed cattails
  add('sw-trees', -3, 0.2, -2, 'xy', 1, 1, { cornerOffsets3D: [[0.15, 0, 0], [-0.15, 0, 0], [0, 0, 0], [0, 0, 0]] });
  add('sw-trees', -3, 1.2, -2, 'xy', 1, 1, { cornerOffsets3D: [[0.2, 0, 0], [-0.2, 0, 0], [-0.15, 0, 0], [0.15, 0, 0]] });
  add('sw-trees', -3, 2.2, -2, 'xz', 2, 1, { scale: 1.5 });
  add('sw-trees', -3, 2.0, -1, 'xy', 2, 1, { scale: 1.2 });
  add('sw-trees', 2, -0.25, 0.5, 'xy', 0, 1);
  add('sw-trees', 2.5, -0.25, 0, 'yz', 0, 1);
  add('sw-trees', -2, 0.2, 1.5, 'xy', 0, 1);
  add('sw-trees', -1.5, 0.2, 1, 'yz', 0, 1);

  const pointLights: PointLightItem[] = [
    { id: 'sw-sun', name: 'Swamp Sun', x: 2.5, y: 4.5, z: 2.5, color: '#c4ff9e', intensity: 1.6, distance: 12, enabled: true },
  ];

  const bakedTiles = bakeVertexLighting(tiles, pointLights, tileset, '#688c66');
  return {
    name: 'swamp-dock',
    tileset,
    layers,
    tiles: bakedTiles,
    pointLights,
    bgColor: '#7be38b',
    fog: true,
  };
}
