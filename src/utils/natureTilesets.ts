import type { Layer, PointLightItem, TileInstance, TilesetConfig } from '../types/editor';

function buildPackCanvas(
  name: string,
  cols: number,
  rows: number,
  tileSize: number,
  painter: (
    drawTile: (tx: number, ty: number, pixelFn: (px: number, py: number) => string | null) => void,
    hash: (x: number, y: number, seed: number) => number
  ) => void
): TilesetConfig {
  const width = cols * tileSize;
  const height = rows * tileSize;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const hash = (x: number, y: number, seed: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };

  const drawTile = (
    tx: number,
    ty: number,
    pixelFn: (px: number, py: number) => string | null
  ) => {
    const ox = tx * tileSize;
    const oy = ty * tileSize;
    for (let y = 0; y < tileSize; y++) {
      for (let x = 0; x < tileSize; x++) {
        const col = pixelFn(x, y);
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
    }
  };

  painter(drawTile, hash);

  return {
    name,
    dataUrl: canvas.toDataURL('image/png'),
    width,
    height,
    tileSize,
    cols,
    rows,
  };
}

/**
 * Abandoned Forest Cabin 16x16 Tileset (8x4 = 32 tiles)
 * Inspired by moody retro horror/adventure cabins: weathered planks, broken shingles,
 * broken window glass, tall grass tufts, mossy leaves, stone base, fence.
 */
export function createCabinTileset(): TilesetConfig {
  return buildPackCanvas('abandoned-cabin-16x16.png', 8, 4, 16, (drawTile, hash) => {
    // (0,0) Weathered Wood Siding (warm ochre/purple shadow)
    drawTile(0, 0, (x, y) => {
      if (y % 4 === 0) return '#2b1e24';
      if (y % 4 === 1) return '#a87d56';
      if (x === 0 || x === 15) return '#4a3533';
      return hash(x, y, 1) > 0.65 ? '#876043' : '#734f3a';
    });

    // (1,0) Stone Foundation (cool grey-blue)
    drawTile(1, 0, (x, y) => {
      const row = Math.floor(y / 5);
      const off = (row % 2) * 5;
      if (y % 5 === 0 || (x + off) % 8 === 0) return '#262b36';
      if (y % 5 === 1) return '#8d99ab';
      return hash(x, y, 2) > 0.55 ? '#616d80' : '#515b6b';
    });

    // (2,0) Broken Window (Alpha glass cracks + wooden frame)
    drawTile(2, 0, (x, y) => {
      if (x < 2 || x > 13 || y < 2 || y > 13) return '#4a3533';
      if (x === 7 || x === 8 || y === 7 || y === 8) return '#2b1e24';
      if (x + y === 9 || x - y === 4) return '#8fa3b8';
      return '#11131a';
    });

    // (3,0) Dark Slate Roof Shingles
    drawTile(3, 0, (x, y) => {
      if (y % 4 === 0) return '#1c1824';
      if ((x + Math.floor(y / 4) * 2) % 4 === 0) return '#332b40';
      if (y % 4 === 1) return '#6b5c78';
      return hash(x, y, 3) > 0.6 ? '#52455e' : '#453a4f';
    });

    // (4,0) Broken Roof Shingles (with dark gaps)
    drawTile(4, 0, (x, y) => {
      if (x >= 5 && x <= 10 && y >= 4 && y <= 11 && hash(x, y, 4) > 0.3) return '#0d0b12';
      if (y % 4 === 0) return '#1c1824';
      if (y % 4 === 1) return '#6b5c78';
      return '#453a4f';
    });

    // (5,0) Dry Olive Grass Ground
    drawTile(5, 0, (x, y) => {
      const r = hash(x, y, 5);
      if (r > 0.8) return '#7c8a47';
      if (r < 0.2) return '#464d2b';
      return '#5e6937';
    });

    // (6,0) Dirt Path & Earth Edge
    drawTile(6, 0, (x, y) => {
      const r = hash(x, y, 6);
      if (r > 0.78) return '#876850';
      if (r < 0.22) return '#3b2b27';
      return '#5e463a';
    });

    // (7,0) Rain Gutter Pipe on Wood
    drawTile(7, 0, (x, y) => {
      if (x >= 6 && x <= 9) {
        if (x === 7) return '#8c7e8a';
        if (x === 9) return '#262129';
        return '#574d59';
      }
      if (y % 4 === 0) return '#2b1e24';
      return '#734f3a';
    });

    // Row 1: Alpha Cutouts (Tall Grass, Foliage, Fence, Branches)
    // (0,1) Tall Grass Tufts (Alpha)
    drawTile(0, 1, (x, y) => {
      if (y < 3) return null;
      const blade = (x % 3 === 1 && y > 4) || (x % 4 === 2 && y > 6);
      if (!blade) return null;
      if (y < 7) return '#d4deb0';
      if (y < 11) return '#8aa358';
      return '#4d6132';
    });

    // (1,1) Mossy Bush / Leaves (Alpha)
    drawTile(1, 1, (x, y) => {
      const d = Math.sqrt((x - 7.5) ** 2 + (y - 8) ** 2);
      if (d > 6.5 || hash(x, y, 7) < 0.15) return null;
      if (y < 6) return '#6f9c54';
      if (y > 11) return '#284023';
      return '#466e38';
    });

    // (2,1) Weathered Wooden Fence (Alpha)
    drawTile(2, 1, (x, y) => {
      const post = ((x >= 2 && x <= 3) || (x >= 7 && x <= 8) || (x >= 12 && x <= 13)) && y >= 3;
      const rail = y === 6 || y === 11;
      if (!post && !rail) return null;
      return (x + y) % 2 === 0 ? '#5c4742' : '#382928';
    });

    // (3,1) Tree Branches & Leaves (Alpha)
    drawTile(3, 1, (x, y) => {
      const trunk = Math.abs(x - (11 - Math.floor(y * 0.4))) <= 1;
      if (trunk) return '#3b2b27';
      if (hash(x, y, 8) > 0.72 && x + y < 20) return hash(x, y, 9) > 0.5 ? '#7c9954' : '#4a6635';
      return null;
    });

    // (4,1) Stone Steps
    drawTile(4, 1, (x, y) => {
      if (y % 4 === 0) return '#20242e';
      if (y % 4 === 1) return '#9aa6ba';
      return hash(x, y, 10) > 0.5 ? '#6d788c' : '#586273';
    });

    for (let c = 5; c < 8; c++) {
      drawTile(c, 1, (x, y) => (hash(x, y, 11 + c) > 0.6 ? '#464d2b' : '#383d23'));
    }

    // Row 2 & 3 Swatches
    const swatches = ['#ffffff', '#a87d56', '#734f3a', '#6b5c78', '#5e6937', '#616d80', '#2b1e24', '#11131a'];
    for (let r = 2; r < 4; r++) {
      swatches.forEach((hex, i) => drawTile(i, r, () => hex));
    }
  });
}

/**
 * Swamp Dock & Hut 16x16 Tileset (8x4 = 32 tiles)
 * Inspired by lush green swamp scenes: lily pads, water lilies, green-tinted dock planks,
 * cattails/reeds, crooked swamp bark, mossy grass.
 */
export function createSwampTileset(): TilesetConfig {
  return buildPackCanvas('swamp-dock-16x16.png', 8, 4, 16, (drawTile, hash) => {
    // (0,0) Swamp Water
    drawTile(0, 0, (x, y) => {
      if ((x + y * 2) % 11 === 0 && hash(x, y, 1) > 0.5) return '#78e08f';
      return hash(x, y, 2) > 0.5 ? '#3cb371' : '#329e62';
    });

    // (1,0) Lily Pad + White Water Lily on Swamp Water
    drawTile(1, 0, (x, y) => {
      const dx = x - 7.5;
      const dy = y - 7.5;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 2.2) return '#fff7b2';
      if (d < 3.4 && (x + y) % 2 === 0) return '#ffffff';
      if (d < 6 && !(x > 8 && Math.abs(y - 7.5) < 2)) return '#57a846';
      return '#3cb371';
    });

    // (2,0) Swamp Dock Planks (moss-tinted wood)
    drawTile(2, 0, (x, y) => {
      if (y % 4 === 0) return '#273824';
      if (y % 4 === 1) return '#8aa862';
      if (x === 0 || x === 15) return '#415735';
      return hash(x, y, 3) > 0.6 ? '#6b854b' : '#59703f';
    });

    // (3,0) Dock Post / Piling
    drawTile(3, 0, (x, y) => {
      if (x < 3 || x > 12) return null;
      if (y < 2) return '#8aa862';
      if (x === 4) return '#7a9454';
      return '#4d6138';
    });

    // (4,0) Lush Swamp Grass
    drawTile(4, 0, (x, y) => {
      const r = hash(x, y, 4);
      if (r > 0.8) return '#92d156';
      if (r < 0.2) return '#478234';
      return '#6ab044';
    });

    // (5,0) Swamp Hut Shingles
    drawTile(5, 0, (x, y) => {
      if (y % 4 === 0) return '#243625';
      if (y % 4 === 1) return '#7a9e59';
      return (x + y) % 3 === 0 ? '#55733f' : '#466134';
    });

    // (6,0) Swamp Wooden Door
    drawTile(6, 0, (x, y) => {
      if (x < 2 || x > 13 || y < 1) return '#485e36';
      if (x === 2 || x === 13 || y === 1) return '#24331b';
      if (x % 4 === 0) return '#3a4d2c';
      return '#66824b';
    });

    // (7,0) Swamp Crate
    drawTile(7, 0, (x, y) => {
      if (x === 0 || y === 0 || x === 15 || y === 15) return '#26361f';
      if (x === y || x + y === 15) return '#5c7842';
      return '#7c9c59';
    });

    // (0,1) Cattails / Reeds (Alpha)
    drawTile(0, 1, (x, y) => {
      const stalk = x === 4 || x === 10 || x === 13;
      if (!stalk) return null;
      if ((x === 4 || x === 10) && y >= 2 && y <= 5) return '#5e3824';
      return y > 3 ? '#4c8c38' : null;
    });

    // (1,1) Swamp Tree Bark
    drawTile(1, 1, (x, y) => {
      if (x % 4 === 0) return '#273823';
      return hash(x, y, 5) > 0.6 ? '#54733d' : '#415c30';
    });

    // (2,1) Swamp Tree Canopy (Alpha)
    drawTile(2, 1, (x, y) => {
      if (hash(x, y, 6) < 0.2) return null;
      return hash(x, y, 7) > 0.5 ? '#6db349' : '#3d782d';
    });

    for (let c = 3; c < 8; c++) {
      drawTile(c, 1, () => '#466134');
    }

    const swatches = ['#ffffff', '#92d156', '#6ab044', '#3cb371', '#8aa862', '#59703f', '#5e3824', '#243625'];
    for (let r = 2; r < 4; r++) {
      swatches.forEach((hex, i) => drawTile(i, r, () => hex));
    }
  });
}

export function createCabinScene(): {
  layers: Layer[];
  tiles: TileInstance[];
  pointLights: PointLightItem[];
} {
  const layers: Layer[] = [
    { id: 'layer-ground', name: 'Ground & Grass', visible: true, locked: false },
    { id: 'layer-cabin', name: 'Abandoned Cabin', visible: true, locked: false },
    { id: 'layer-foliage', name: 'Foliage & Fence', visible: true, locked: false },
  ];

  const tiles: TileInstance[] = [];
  let seq = 1;
  const add = (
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
      id: `cabin-${seq++}`,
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

  // Grassy/dirt mound (-3..2) with corner AO vertex colors
  for (let x = -3; x <= 2; x++) {
    for (let z = -3; z <= 2; z++) {
      const isPath = x === 0 && z >= 1;
      const nearCabin = x >= -2 && x <= 0 && z >= -2 && z <= 0;
      add('layer-ground', x, 0, z, 'xz', isPath ? 6 : 5, 0, {
        vertexColors: nearCabin
          ? ['#8c8496', '#9e96a8', '#cfc8d6', '#b8b0c2']
          : ['#d8d2e0', '#d8d2e0', '#b8b0c2', '#b8b0c2'],
      });
    }
  }

  // Stone foundation & cabin walls (-2..-1, -2..-1)
  for (let x = -2; x <= -1; x++) {
    add('layer-cabin', x, 0, 0, 'xy', 1, 0);
    add('layer-cabin', x, 1, 0, 'xy', x === -2 ? 2 : 0, 0);
    add('layer-cabin', x, 0, -2, 'xy', 1, 0);
    add('layer-cabin', x, 1, -2, 'xy', 0, 0);
  }
  for (let z = -2; z <= -1; z++) {
    add('layer-cabin', -2, 0, z, 'yz', 1, 0);
    add('layer-cabin', -2, 1, z, 'yz', 0, 0);
    add('layer-cabin', 0, 0, z, 'yz', 1, 0);
    add('layer-cabin', 0, 1, z, 'yz', z === -1 ? 2 : 7, 0);
  }

  // Closed triangular roof gables (front z=0 and back z=-2) using cornerOffsets3D!
  // Left half: TL drops to bottom (dy=-1) so it forms a clean triangle up to the peak at TR!
  add('layer-cabin', -2, 2, 0, 'xy', 0, 0, {
    cornerOffsets3D: [[0, -0.25, 0], [0, 0.75, 0], [0, 0, 0], [0, 0, 0]],
  });
  add('layer-cabin', -1, 2, 0, 'xy', 0, 0, {
    cornerOffsets3D: [[0, 0.75, 0], [0, -0.25, 0], [0, 0, 0], [0, 0, 0]],
  });
  add('layer-cabin', -2, 2, -2, 'xy', 0, 0, {
    cornerOffsets3D: [[0, -0.25, 0], [0, 0.75, 0], [0, 0, 0], [0, 0, 0]],
  });
  add('layer-cabin', -1, 2, -2, 'xy', 0, 0, {
    cornerOffsets3D: [[0, 0.75, 0], [0, -0.25, 0], [0, 0, 0], [0, 0, 0]],
  });

  // Sloped dark slate roof with eaves overhang above y=2.75
  add('layer-cabin', -2, 2.75, -2, 'xz', 3, 0, {
    vertexOffsets: [0, 1.0, 1.0, 0],
    cornerOffsets3D: [[-0.2, 0, -0.2], [0, 0, -0.2], [0, 0, 0], [-0.2, 0, 0]],
  });
  add('layer-cabin', -2, 2.75, -1, 'xz', 4, 0, {
    vertexOffsets: [0, 1.0, 1.0, 0],
    cornerOffsets3D: [[-0.2, 0, 0], [0, 0, 0], [0, 0, 0.2], [-0.2, 0, 0.2]],
  });
  add('layer-cabin', -1, 2.75, -2, 'xz', 3, 0, {
    vertexOffsets: [1.0, 0, 0, 1.0],
    cornerOffsets3D: [[0, 0, -0.2], [0.2, 0, -0.2], [0.2, 0, 0], [0, 0, 0]],
  });
  add('layer-cabin', -1, 2.75, -1, 'xz', 3, 0, {
    vertexOffsets: [1.0, 0, 0, 1.0],
    cornerOffsets3D: [[0, 0, 0], [0.2, 0, 0], [0.2, 0, 0.2], [0, 0, 0.2]],
  });

  // Crossed 3D tall grass tufts (both XY and YZ so they look 3D from all angles!)
  const grassSpots: [number, number][] = [
    [1, 0],
    [1, 1],
    [-1, 1],
    [-2, 1],
  ];
  for (const [gx, gz] of grassSpots) {
    add('layer-foliage', gx, 0, gz + 0.5, 'xy', 0, 1);
    add('layer-foliage', gx + 0.5, 0, gz, 'yz', 0, 1);
  }

  // Fence along right edge
  add('layer-foliage', 1, 0, -2, 'xy', 2, 1);
  add('layer-foliage', 2, 0, -2, 'xy', 2, 1);

  // Lush mossy bush cluster + grounded tree on back-left (-3, y=0..3, z=-2)
  add('layer-foliage', -3, 0, -1, 'xy', 1, 1);
  add('layer-foliage', -3, 0, -1, 'yz', 1, 1);
  add('layer-foliage', -3, 1, -1, 'xy', 1, 1);
  add('layer-foliage', -3, 0, -2, 'yz', 3, 1);
  add('layer-foliage', -3, 1, -2, 'yz', 3, 1);
  add('layer-foliage', -3, 2, -2, 'xy', 1, 1);
  add('layer-foliage', -3, 2, -2, 'yz', 1, 1);
  add('layer-foliage', -2, 3, -3, 'xz', 1, 1);

  const pointLights: PointLightItem[] = [
    { id: 'cabin-moon', name: 'Moonlight', x: 2.5, y: 4.5, z: 2.5, color: '#9ab4ff', intensity: 1.6, distance: 10, enabled: true },
    { id: 'cabin-warm', name: 'Interior Glow', x: -1.0, y: 1.5, z: -0.5, color: '#ff9d47', intensity: 1.8, distance: 4.5, enabled: true },
  ];

  return { layers, tiles, pointLights };
}

export function createSwampScene(): {
  layers: Layer[];
  tiles: TileInstance[];
  pointLights: PointLightItem[];
} {
  const layers: Layer[] = [
    { id: 'layer-water', name: 'Swamp Water & Lilies', visible: true, locked: false },
    { id: 'layer-dock', name: 'Wooden Dock & Hut', visible: true, locked: false },
    { id: 'layer-trees', name: 'Reeds & Trees', visible: true, locked: false },
  ];

  const tiles: TileInstance[] = [];
  let seq = 1;
  const add = (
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
      id: `swamp-${seq++}`,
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

  // Swamp water + islands
  for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {
      const isIsland = x <= 0 && z <= 0;
      const isLily = !isIsland && (x + z * 2) % 5 === 0;
      if (isIsland) {
        add('layer-water', x, 0.2, z, 'xz', 4, 0);
      } else {
        add('layer-water', x, -0.25, z, 'xz', isLily ? 1 : 0, 0);
      }
    }
  }

  // Wooden dock extending to (x=0..1, z=1..3) with pilings underneath
  for (let z = 1; z <= 3; z++) {
    add('layer-dock', 0, 0.25, z, 'xz', 2, 0);
    add('layer-dock', 1, 0.25, z, 'xz', 2, 0);
  }
  // Support pilings UNDER the dock (from y=-0.35 up to y=0.25)
  add('layer-dock', 0, -0.35, 3.8, 'xy', 3, 0, { scale: 0.6 });
  add('layer-dock', 1.4, -0.35, 3.8, 'xy', 3, 0, { scale: 0.6 });
  add('layer-dock', 0, -0.35, 2.0, 'xy', 3, 0, { scale: 0.6 });
  add('layer-dock', 1.4, -0.35, 2.0, 'xy', 3, 0, { scale: 0.6 });

  // Small swamp hut (-2..-1, -2..-1) with closed gable + overhanging roof
  add('layer-dock', -2, 0.2, 0, 'xy', 6, 0);
  add('layer-dock', -1, 0.2, 0, 'xy', 2, 0);
  add('layer-dock', -2, 0.2, -2, 'xy', 2, 0);
  add('layer-dock', -1, 0.2, -2, 'xy', 2, 0);
  add('layer-dock', -2, 0.2, -2, 'yz', 2, 0);
  add('layer-dock', -2, 0.2, -1, 'yz', 2, 0);
  add('layer-dock', 0, 0.2, -2, 'yz', 2, 0);
  add('layer-dock', 0, 0.2, -1, 'yz', 2, 0);
  // Closed triangular gables on front (z=0) and back (z=-2)
  add('layer-dock', -2, 1.2, 0, 'xy', 2, 0, {
    cornerOffsets3D: [[0, -1.0, 0], [0, -0.25, 0], [0, 0, 0], [0, 0, 0]],
  });
  add('layer-dock', -1, 1.2, 0, 'xy', 2, 0, {
    cornerOffsets3D: [[0, -0.25, 0], [0, -1.0, 0], [0, 0, 0], [0, 0, 0]],
  });
  add('layer-dock', -2, 1.2, -2, 'xy', 2, 0, {
    cornerOffsets3D: [[0, -1.0, 0], [0, -0.25, 0], [0, 0, 0], [0, 0, 0]],
  });
  add('layer-dock', -1, 1.2, -2, 'xy', 2, 0, {
    cornerOffsets3D: [[0, -0.25, 0], [0, -1.0, 0], [0, 0, 0], [0, 0, 0]],
  });
  // Gable roof with eaves overhang
  add('layer-dock', -2, 1.2, -2, 'xz', 5, 0, {
    vertexOffsets: [0, 0.75, 0.75, 0],
    cornerOffsets3D: [[-0.15, 0, -0.15], [0, 0, -0.15], [0, 0, 0], [-0.15, 0, 0]],
  });
  add('layer-dock', -2, 1.2, -1, 'xz', 5, 0, {
    vertexOffsets: [0, 0.75, 0.75, 0],
    cornerOffsets3D: [[-0.15, 0, 0], [0, 0, 0], [0, 0, 0.15], [-0.15, 0, 0.15]],
  });
  add('layer-dock', -1, 1.2, -2, 'xz', 5, 0, {
    vertexOffsets: [0.75, 0, 0, 0.75],
    cornerOffsets3D: [[0, 0, -0.15], [0.15, 0, -0.15], [0.15, 0, 0], [0, 0, 0]],
  });
  add('layer-dock', -1, 1.2, -1, 'xz', 5, 0, {
    vertexOffsets: [0.75, 0, 0, 0.75],
    cornerOffsets3D: [[0, 0, 0], [0.15, 0, 0], [0.15, 0, 0.15], [0, 0, 0.15]],
  });
  // Swamp crate next to hut
  add('layer-dock', -2.8, 0.2, 0, 'xz', 7, 0, { scale: 0.6 });

  // Tapered organic 3D Swamp Tree (-3, y=0.2..2.2, z=-2)
  add('layer-trees', -3, 0.2, -2, 'xy', 1, 1, {
    cornerOffsets3D: [[0.15, 0, 0], [-0.15, 0, 0], [0, 0, 0], [0, 0, 0]],
  });
  add('layer-trees', -3, 0.2, -1, 'xy', 1, 1, {
    cornerOffsets3D: [[0.15, 0, 0], [-0.15, 0, 0], [0, 0, 0], [0, 0, 0]],
  });
  add('layer-trees', -3, 1.2, -1.2, 'xy', 1, 1, {
    cornerOffsets3D: [[0.2, 0, 0], [-0.2, 0, 0], [-0.15, 0, 0], [0.15, 0, 0]],
  });
  add('layer-trees', -3, 2.2, -2, 'xz', 2, 1, { scale: 1.5 });
  add('layer-trees', -3, 2.0, -1, 'xy', 2, 1, { scale: 1.2 });
  add('layer-trees', -2.3, 2.0, -2, 'yz', 2, 1, { scale: 1.2 });

  // Crossed 3D cattails / reeds in water
  add('layer-trees', 2, -0.25, 0.5, 'xy', 0, 1);
  add('layer-trees', 2.5, -0.25, 0, 'yz', 0, 1);
  add('layer-trees', -2, 0.2, 1.5, 'xy', 0, 1);
  add('layer-trees', -1.5, 0.2, 1, 'yz', 0, 1);

  const pointLights: PointLightItem[] = [
    { id: 'swamp-sun', name: 'Swamp Haze', x: 2, y: 4, z: 2, color: '#b7ff9e', intensity: 1.5, distance: 12, enabled: true },
  ];

  return { layers, tiles, pointLights };
}
