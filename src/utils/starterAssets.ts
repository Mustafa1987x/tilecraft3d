import type { Layer, PointLightItem, TileInstance, TilesetConfig } from '../types/editor';

export type TilesetPresetId = 'dungeon' | 'village' | 'scifi';

function makeCanvasTileset(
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

export function createTilesetPreset(preset: TilesetPresetId): TilesetConfig {
  if (preset === 'scifi') return createSciFiTileset();
  if (preset === 'village') return createStarterTileset();
  return createDungeonTileset();
}

/**
 * High-craft 16x16 Dungeon & Ruins Tileset (8x4 = 32 tiles)
 * Includes 3-frame animated water & 3-frame animated torch, mossy stone, chest, iron door.
 */
export function createDungeonTileset(): TilesetConfig {
  return makeCanvasTileset('dungeon-ruins-16x16.png', 8, 4, 16, (drawTile, hash) => {
    // (0,0) Mossy Grass
    drawTile(0, 0, (x, y) => {
      const r = hash(x, y, 1);
      if (r > 0.84) return '#67b854';
      if (r < 0.18) return '#2d5c2a';
      return '#418538';
    });

    // (1,0) Mossy Stone Wall
    drawTile(1, 0, (x, y) => {
      const isMoss = y < 5 + Math.floor(hash(x, 0, 2) * 3);
      if (isMoss) return hash(x, y, 3) > 0.5 ? '#4c9440' : '#356e2d';
      const row = Math.floor(y / 4);
      const off = (row % 2) * 4;
      if (y % 4 === 0 || (x + off) % 8 === 0) return '#30343d';
      return hash(x, y, 4) > 0.6 ? '#6b7180' : '#585e6b';
    });

    // (2,0) Cracked Dungeon Floor
    drawTile(2, 0, (x, y) => {
      if (x === 0 || y === 0 || x === 8 || y === 8) return '#2b2e36';
      if (x === 1 || y === 1 || x === 9 || y === 9) return '#757b8a';
      const r = hash(x, y, 5);
      if (r > 0.85) return '#686e7d';
      if (r < 0.15) return '#434752';
      return '#565b69';
    });

    // (3,0) Cobblestone Floor
    drawTile(3, 0, (x, y) => {
      if (x % 8 === 0 || y % 8 === 0) return '#323640';
      if (x % 8 === 1 || y % 8 === 1) return '#7d8391';
      const r = hash(x, y, 6);
      return r > 0.6 ? '#676d7a' : '#575c69';
    });

    // (4,0) Dungeon Brick Wall
    drawTile(4, 0, (x, y) => {
      const row = Math.floor(y / 4);
      const off = (row % 2) * 4;
      if (y % 4 === 0 || (x + off) % 8 === 0) return '#2d313b';
      if (y % 4 === 1) return '#858b99';
      return hash(x, y, 7) > 0.55 ? '#6d7382' : '#5f6573';
    });

    // (5,0) Dark Slate Trim
    drawTile(5, 0, (x, y) => {
      if (y === 0 || y === 15) return '#1f2229';
      if (y === 1) return '#5c6270';
      return hash(x, y, 8) > 0.6 ? '#3a3f4a' : '#2f333d';
    });

    // (6,0) Stone Steps
    drawTile(6, 0, (x, y) => {
      if (y % 4 === 0) return '#23262e';
      if (y % 4 === 1) return '#9197a6';
      return hash(x, y, 9) > 0.5 ? '#6c7280' : '#5b606e';
    });

    // (7,0) Dirt / Mud
    drawTile(7, 0, (x, y) => {
      const r = hash(x, y, 10);
      if (r > 0.8) return '#7d5336';
      if (r < 0.2) return '#4a2e1b';
      return '#613f27';
    });

    // (0,1), (1,1), (2,1): 3-Frame Animated Water!
    for (let f = 0; f < 3; f++) {
      drawTile(f, 1, (x, y) => {
        const sx = (x + f * 3) % 16;
        if ((sx + y * 2) % 9 === 0 && hash(sx, y, 11 + f) > 0.35) return '#99e2ff';
        if ((sx + y) % 7 === 0) return '#3a95d9';
        return hash(sx, y, 12) > 0.5 ? '#2673b0' : '#1f6196';
      });
    }

    // (3,1) Iron Barred Arch Door
    drawTile(3, 1, (x, y) => {
      const dx = x - 7.5;
      const inArch = y > 5 || dx * dx + (y - 6) * (y - 6) <= 36;
      if (!inArch) return '#565b69';
      if (x === 2 || x === 13 || y === 15) return '#2a2d36';
      if (x % 3 === 1) return '#8d96a6';
      if (y === 8) return '#474c59';
      return '#1a1d24';
    });

    // (4,1) Red Boss Door
    drawTile(4, 1, (x, y) => {
      if (x < 2 || x > 13 || y < 1) return '#3e424d';
      if (x === 2 || x === 13 || y === 1) return '#23252b';
      if (x === 11 && y === 8) return '#f5c542';
      if (x % 4 === 0) return '#781d1d';
      return '#a82c2c';
    });

    // (5,1) Hanging Chains (Alpha)
    drawTile(5, 1, (x, y) => {
      const isChain = (x === 4 || x === 11) && y < 13;
      if (!isChain) return null;
      return y % 2 === 0 ? '#9ba5b5' : '#535a66';
    });

    // (6,1) Treasure Chest
    drawTile(6, 1, (x, y) => {
      if (x < 1 || x > 14 || y < 2 || y > 14) return null;
      if (x === 1 || x === 14 || y === 2 || y === 14 || y === 7) return '#3b2414';
      if ((x === 7 || x === 8) && y >= 6 && y <= 9) return '#f5c542';
      if (x === 3 || x === 12) return '#8e96a6';
      return y < 7 ? '#8c5832' : '#734524';
    });

    // (7,1) Vines / Ivy (Alpha)
    drawTile(7, 1, (x, y) => {
      if (y > 12 + hash(x, 0, 14) * 3) return null;
      if (x % 3 === 0 || (x + y) % 5 === 0) return '#3b8236';
      if (hash(x, y, 15) > 0.65) return '#5bb34b';
      return null;
    });

    // (0,2), (1,2), (2,2): 3-Frame Animated Torch Wall!
    for (let f = 0; f < 3; f++) {
      drawTile(f, 2, (x, y) => {
        if (x >= 7 && x <= 8 && y >= 7 && y <= 13) return '#6e4526';
        const flicker = (x + f) % 2;
        if (x >= 6 && x <= 9 && y >= 3 - flicker && y <= 6) {
          if (y >= 5) return '#ff6a1a';
          if (y >= 3) return '#ffb833';
          return '#fff08a';
        }
        const row = Math.floor(y / 4);
        const off = (row % 2) * 4;
        if (y % 4 === 0 || (x + off) % 8 === 0) return '#2d313b';
        return '#5f6573';
      });
    }

    // (3,2) Torch Sconce (Alpha Cutout for billboards/sticky!)
    drawTile(3, 2, (x, y) => {
      if (x >= 7 && x <= 8 && y >= 7 && y <= 14) return '#6e4526';
      if (x >= 6 && x <= 9 && y >= 2 && y <= 6) {
        return y < 4 ? '#ffe875' : '#ff7b1c';
      }
      return null;
    });

    // (4,2) Lava
    drawTile(4, 2, (x, y) => {
      const r = hash(x, y, 19);
      if (r > 0.82) return '#ffe36e';
      if (r < 0.25) return '#b82514';
      return '#f0541e';
    });

    // (5,2) Wood Planks
    drawTile(5, 2, (_x, y) => {
      if (y % 4 === 0) return '#4a2b16';
      if (y % 4 === 1) return '#9c663b';
      return '#7d4f2b';
    });

    // (6,2) Stone Pillar
    drawTile(6, 2, (x, y) => {
      if (y < 2 || y > 13) return '#9197a6';
      if (x < 3 || x > 12) return '#3a3f4a';
      if (x === 5 || x === 10) return '#4d5361';
      return '#757b8a';
    });

    // (7,2) Iron Grate (Alpha)
    drawTile(7, 2, (x, y) => {
      if (x % 4 === 1 || y % 4 === 1) return '#7b8394';
      return null;
    });

    // Row 3: Quick Color Swatches
    const swatches = ['#ffffff', '#a0a8b8', '#4f5563', '#23262e', '#d64545', '#e89b3c', '#4ca662', '#3f7fe0'];
    swatches.forEach((hex, i) => {
      drawTile(i, 3, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? '#00000028' : hex));
    });
  });
}

/**
 * Sci-Fi / Cyber Lab 16x16 Tileset (8x4 = 32 tiles)
 */
export function createSciFiTileset(): TilesetConfig {
  return makeCanvasTileset('cyber-lab-16x16.png', 8, 4, 16, (drawTile, hash) => {
    // (0,0) Steel Deck Floor
    drawTile(0, 0, (x, y) => {
      if (x === 0 || y === 0 || x === 15 || y === 15) return '#20242c';
      if (x === 1 || y === 1) return '#586275';
      if ((x === 3 || x === 12) && (y === 3 || y === 12)) return '#8a95ab';
      return '#3c4352';
    });

    // (1,0) Hazard Stripes
    drawTile(1, 0, (x, y) => {
      if (y === 0 || y === 15) return '#1c1f26';
      return (x + y) % 8 < 4 ? '#e0a82e' : '#242830';
    });

    // (2,0) Cyan Neon Trim Wall
    drawTile(2, 0, (_x, y) => {
      if (y === 7 || y === 8) return '#38e8ff';
      if (y === 6 || y === 9) return '#17758a';
      return '#2c313d';
    });

    // (3,0) Magenta Neon Trim Wall
    drawTile(3, 0, (_x, y) => {
      if (y === 7 || y === 8) return '#ff4fd8';
      if (y === 6 || y === 9) return '#7d1e68';
      return '#2c313d';
    });

    // (4,0) Tech Vent Grate
    drawTile(4, 0, (x, y) => {
      if (x < 2 || x > 13 || y < 2 || y > 13) return '#424959';
      return y % 2 === 0 ? '#181b21' : '#5f687d';
    });

    // (5,0) Glass Window (Alpha)
    drawTile(5, 0, (x, y) => {
      if (x < 2 || x > 13 || y < 2 || y > 13) return '#39404f';
      if (x + y === 10 || x + y === 11) return '#b5f4ff';
      return '#3aa8cc';
    });

    // (6,0) Server Rack
    drawTile(6, 0, (x, y) => {
      if (x < 2 || x > 13) return '#22262e';
      if (y % 4 === 2 && x % 3 === 0) return hash(x, y, 21) > 0.5 ? '#38ff8e' : '#ff5252';
      return '#16181f';
    });

    // (7,0) Dark Hull Plating
    drawTile(7, 0, (x, y) => (x === 0 || y === 0 ? '#14171c' : '#252933'));

    // Row 1: 3-frame animated Energy Core + Crate + Door
    for (let f = 0; f < 3; f++) {
      drawTile(f, 1, (x, y) => {
        const dx = x - 7.5;
        const dy = y - 7.5;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < 3 + f * 0.8) return '#99ffff';
        if (d < 5.5) return '#00c8ff';
        return '#1e2430';
      });
    }
    drawTile(3, 1, (x, y) => {
      if (x === 0 || y === 0 || x === 15 || y === 15) return '#1a1d24';
      if (x === y || x + y === 15) return '#e0a82e';
      return '#485063';
    });
    drawTile(4, 1, (x, y) => {
      if (x < 2 || x > 13 || y < 1) return '#3d4554';
      if (x === 7 || x === 8) return '#38e8ff';
      return '#262b36';
    });
    for (let i = 5; i < 8; i++) {
      drawTile(i, 1, () => '#2e333f');
    }

    // Row 2 & 3 fallback
    for (let r = 2; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        drawTile(c, r, (x, y) => (x === 0 || y === 0 ? '#111' : `hsl(${c * 45}, 55%, ${r === 2 ? 45 : 60}%)`));
      }
    }
  });
}

/**
 * Generates a crisp 128x64 (8x4 grid of 16x16px) procedural pixel-art tileset (Retro Village).
 */
export function createStarterTileset(): TilesetConfig {
  return makeCanvasTileset('retro-village-16x16.png', 8, 4, 16, (drawTile, hash) => {
    // (0,0) Grass Top
    drawTile(0, 0, (x, y) => {
      const r = hash(x, y, 1);
      if (r > 0.82) return '#6bbf59';
      if (r < 0.18) return '#3b8236';
      return '#4ea245';
    });

    // (1,0) Grass-Dirt Side
    drawTile(1, 0, (x, y) => {
      const edge = 3 + Math.floor(hash(x, 0, 2) * 3);
      if (y < edge) return hash(x, y, 3) > 0.5 ? '#5bb34b' : '#43943b';
      if (y === edge) return '#356b2e';
      const r = hash(x, y, 4);
      if (r > 0.8) return '#8d5b3c';
      if (r < 0.2) return '#5c3824';
      return '#73482f';
    });

    // (2,0) Dirt
    drawTile(2, 0, (x, y) => {
      const r = hash(x, y, 5);
      if (r > 0.8) return '#8d5b3c';
      if (r < 0.2) return '#5c3824';
      return '#73482f';
    });

    // (3,0) Cobblestone
    drawTile(3, 0, (x, y) => {
      if (x % 8 === 0 || y % 8 === 0) return '#4a4e57';
      const r = hash(x, y, 6);
      if (r > 0.7) return '#8a919e';
      if (r < 0.25) return '#636873';
      return '#767c87';
    });

    // (4,0) Stone Brick
    drawTile(4, 0, (x, y) => {
      const row = Math.floor(y / 4);
      const offset = (row % 2) * 4;
      if (y % 4 === 0 || (x + offset) % 8 === 0) return '#3e424b';
      if (y % 4 === 1) return '#8d93a1';
      return hash(x, y, 7) > 0.6 ? '#6b707d' : '#7a808f';
    });

    // (5,0) Wood Planks
    drawTile(5, 0, (x, y) => {
      if (y % 4 === 0) return '#54331d';
      if (y % 4 === 1) return '#b0784a';
      const seam = (Math.floor(y / 4) * 5 + 3) % 16;
      if (x === seam) return '#54331d';
      return hash(x, y, 8) > 0.7 ? '#8f5d38' : '#9c683f';
    });

    // (6,0) Sand
    drawTile(6, 0, (x, y) => {
      const r = hash(x, y, 9);
      if (r > 0.8) return '#f2de9b';
      if (r < 0.2) return '#c9b06b';
      return '#e3ca82';
    });

    // (7,0) Dark Slate
    drawTile(7, 0, (x, y) => {
      const r = hash(x, y, 10);
      if (r > 0.8) return '#3f4654';
      if (r < 0.2) return '#22262e';
      return '#2e333d';
    });

    // (0,1) Water
    drawTile(0, 1, (x, y) => {
      if ((x + y * 2) % 9 === 0 && hash(x, y, 11) > 0.4) return '#7fd4ff';
      return hash(x, y, 12) > 0.5 ? '#2d82c4' : '#2673b0';
    });

    // (1,1) Red Roof Shingles
    drawTile(1, 1, (x, y) => {
      if (y % 4 === 0) return '#782121';
      if ((x + Math.floor(y / 4) * 2) % 4 === 0) return '#8f2929';
      return hash(x, y, 13) > 0.6 ? '#c94040' : '#b33434';
    });

    // (2,1) Blue Roof Shingles
    drawTile(2, 1, (x, y) => {
      if (y % 4 === 0) return '#1e3a66';
      if ((x + Math.floor(y / 4) * 2) % 4 === 0) return '#294c82';
      return hash(x, y, 14) > 0.6 ? '#3f72bd' : '#325fa3';
    });

    // (3,1) Wood Window
    drawTile(3, 1, (x, y) => {
      if (x < 2 || x > 13 || y < 2 || y > 13) return '#6b4226';
      if (x === 2 || x === 13 || y === 2 || y === 13 || x === 7 || x === 8 || y === 7 || y === 8) {
        return '#472a16';
      }
      if (x + y < 10) return '#a8ebff';
      return '#63b8e8';
    });

    // (4,1) Wood Door
    drawTile(4, 1, (x, y) => {
      if (x < 2 || x > 13 || y < 1) return '#593720';
      if (x === 2 || x === 13 || y === 1) return '#3b2212';
      if (x === 11 && y === 8) return '#f2c94c';
      if (x % 4 === 0) return '#5c381f';
      return '#7d4d2c';
    });

    // (5,1) Foliage / Leaves
    drawTile(5, 1, (x, y) => {
      const r = hash(x, y, 15);
      if (r < 0.12) return null;
      if (r > 0.78) return '#7ad65c';
      if (r < 0.3) return '#2b6b29';
      return '#42963b';
    });

    // (6,1) Wooden Crate
    drawTile(6, 1, (x, y) => {
      if (x === 0 || x === 15 || y === 0 || y === 15) return '#4a2b13';
      if (x < 2 || x > 13 || y < 2 || y > 13) return '#9c6638';
      if (x === y || x + y === 15 || x === y + 1 || x + y === 14) return '#85532b';
      return '#b57b46';
    });

    // (7,1) Wooden Fence (Alpha cutout)
    drawTile(7, 1, (x, y) => {
      const isPost = (x >= 2 && x <= 4) || (x >= 11 && x <= 13);
      const isRail = (y >= 4 && y <= 6) || (y >= 10 && y <= 12);
      if (!isPost && !isRail) return null;
      if (x === 2 || x === 11 || y === 4 || y === 10) return '#ab7444';
      return '#7d4e29';
    });

    // Row 2 & 3
    drawTile(0, 2, (x, y) => ((Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0 ? '#e6e1d3' : '#4a4e5e'));
    drawTile(1, 2, (x, y) => (x === 1 || x === 14 || y === 1 || y === 14 ? '#e3b448' : '#9c2230'));
    drawTile(2, 2, (x, y) => (y < 2 || y > 13 ? '#9fa5b3' : x < 3 || x > 12 ? '#4a4f5c' : '#818796'));
    drawTile(3, 2, (x, y) => (x >= 7 && x <= 8 && y >= 5 && y <= 11 ? '#6e4526' : x >= 6 && x <= 9 && y >= 2 && y <= 5 ? '#ff8c2b' : '#555b69'));
    drawTile(4, 2, (x, y) => (hash(x, y, 18) > 0.8 ? '#ffffff' : '#eaf4fc'));
    drawTile(5, 2, (x, y) => (hash(x, y, 19) > 0.8 ? '#ffe36e' : '#f0541e'));
    drawTile(6, 2, (x, _y) => (x % 3 === 0 ? '#422817' : '#6b4328'));
    drawTile(7, 2, (x, y) => (x % 4 === 1 || y === 2 || y === 13 ? '#9ba5b5' : null));

    const swatches = ['#ffffff', '#c2c9d6', '#687285', '#292e3b', '#e05252', '#e89b3c', '#52b86e', '#4c8be0'];
    swatches.forEach((hex, idx) => {
      drawTile(idx, 3, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? '#00000022' : hex));
    });
  });
}

export function createStarterScene(): { layers: Layer[]; tiles: TileInstance[] } {
  const layers: Layer[] = [
    { id: 'layer-ground', name: 'Terrain & Water', visible: true, locked: false },
    { id: 'layer-building', name: 'Cottage', visible: true, locked: false },
    { id: 'layer-props', name: 'Props & Roof', visible: true, locked: false },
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
      id: `starter-${seq++}`,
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

  for (let x = -3; x <= 2; x++) {
    for (let z = -3; z <= 2; z++) {
      const isWater = x >= 1 && z >= 1;
      const isPath = x === -1 && z >= 0 && z <= 2;
      if (isWater) add('layer-ground', x, -0.2, z, 'xz', 0, 1);
      else if (isPath) add('layer-ground', x, 0, z, 'xz', 3, 0);
      else add('layer-ground', x, 0, z, 'xz', 0, 0);
    }
  }

  add('layer-building', -2, 0, 0, 'xy', 3, 1);
  add('layer-building', -1, 0, 0, 'xy', 4, 1);
  add('layer-building', -2, 0, -2, 'xy', 4, 0);
  add('layer-building', -1, 0, -2, 'xy', 4, 0);
  add('layer-building', -2, 0, -2, 'yz', 4, 0);
  add('layer-building', -2, 0, -1, 'yz', 3, 1);
  add('layer-building', 0, 0, -2, 'yz', 4, 0);
  add('layer-building', 0, 0, -1, 'yz', 4, 0);

  add('layer-props', -2, 1, -2, 'xz', 1, 1, { vertexOffsets: [0, 0.75, 0.75, 0] });
  add('layer-props', -2, 1, -1, 'xz', 1, 1, { vertexOffsets: [0, 0.75, 0.75, 0] });
  add('layer-props', -1, 1, -2, 'xz', 1, 1, { vertexOffsets: [0.75, 0, 0, 0.75] });
  add('layer-props', -1, 1, -1, 'xz', 1, 1, { vertexOffsets: [0.75, 0, 0, 0.75] });

  add('layer-props', 1, 0, 1, 'xy', 7, 1);
  add('layer-props', 2, 0, 1, 'xy', 7, 1);
  add('layer-props', 1, 0, 1, 'yz', 7, 1);

  return { layers, tiles };
}

export function createDungeonScene(): {
  layers: Layer[];
  tiles: TileInstance[];
  pointLights: PointLightItem[];
} {
  const layers: Layer[] = [
    { id: 'layer-floor', name: 'Dungeon Floor', visible: true, locked: false },
    { id: 'layer-walls', name: 'Stone Walls & Stairs', visible: true, locked: false },
    { id: 'layer-details', name: 'Props & Water', visible: true, locked: false },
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
      id: `dungeon-${seq++}`,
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

  for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {
      const isPool = x >= 0 && x <= 1 && z >= 0 && z <= 1;
      const isRaised = z <= -2;
      if (isPool) {
        add('layer-details', x, -0.35, z, 'xz', 0, 1, { animFrames: 3, animFps: 3 });
      } else if (isRaised) {
        add('layer-floor', x, 1, z, 'xz', 3, 0);
      } else {
        add('layer-floor', x, 0, z, 'xz', 2, 0);
      }
    }
  }

  for (let x = -3; x <= 3; x++) {
    if (x >= 1 && x <= 2) {
      add('layer-walls', x, 0, -1, 'xz', 6, 0, { vertexOffsets: [1, 1, 0, 0] });
    } else {
      add('layer-walls', x, 0, -1, 'xy', 4, 0);
    }
  }

  for (let x = -3; x <= 3; x++) {
    const isDoor = x === 0;
    const isTorch = x === -2 || x === 2;
    add('layer-walls', x, 1, -3, 'xy', isDoor ? 4 : isTorch ? 0 : 4, isDoor ? 1 : isTorch ? 2 : 0, isTorch ? { animFrames: 3, animFps: 6 } : {});
    add('layer-walls', x, 2, -3, 'xy', 4, 0);
  }

  for (let z = -3; z <= 3; z++) {
    const baseY = z <= -2 ? 1 : 0;
    const isDoor = z === 1;
    add('layer-walls', -3, baseY, z, 'yz', isDoor ? 3 : 4, isDoor ? 1 : 0);
    add('layer-walls', -3, baseY + 1, z, 'yz', 1, 0);
  }

  add('layer-details', -2, 0.02, 1, 'xz', 0, 0);
  add('layer-details', -1, 0.02, 2, 'xz', 0, 0);
  // Full 6-sided 3D crate at (2, 0, 2)
  add('layer-details', 2, 1, 2, 'xz', 6, 1);
  add('layer-details', 2, 0, 3, 'xy', 6, 1);
  add('layer-details', 2, 0, 2, 'xy', 6, 1);
  add('layer-details', 3, 0, 2, 'yz', 6, 1);
  add('layer-details', 2, 0, 2, 'yz', 6, 1);

  const pointLights: PointLightItem[] = [
    { id: 'light-torch-1', name: 'Torch Left', x: -1.5, y: 1.8, z: -2.2, color: '#ff9e42', intensity: 2.2, distance: 6.5, enabled: true },
    { id: 'light-torch-2', name: 'Torch Right', x: 2.5, y: 1.8, z: -2.2, color: '#ff9e42', intensity: 2.2, distance: 6.5, enabled: true },
    { id: 'light-water', name: 'Pool Glow', x: 1.0, y: 0.6, z: 1.0, color: '#4fc3f7', intensity: 1.2, distance: 4.5, enabled: true },
  ];

  return { layers, tiles, pointLights };
}
