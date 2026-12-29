import type { Layer, PointLightItem, TileInstance, TilesetConfig } from '../types/editor';
import { bakeVertexLighting } from './lightingBaker';

/**
 * High-craft 128x96 (8x6 = 48 tiles, 16x16px) Sewer & Industrial Pipes Tileset.
 * Features mossy green/olive bricks with AO shading, rusted metal grates, railings,
 * cylindrical shaded pipes, arched iron door, and 3-frame animated sewer water.
 */
export function createSewerTileset(): TilesetConfig {
  const tileSize = 16;
  const cols = 8;
  const rows = 6;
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

  const brickPixel = (x: number, y: number, seed: number, aoTop: boolean, aoBottom: boolean) => {
    const row = Math.floor(y / 4);
    const off = (row % 2) * 4;
    const isMortar = y % 4 === 0 || (x + off) % 8 === 0;
    if (isMortar) {
      if (aoTop && y < 4) return '#0f130d';
      if (aoBottom && y > 11) return '#0f130d';
      return '#1a2116';
    }
    const r = hash(x, y, seed);
    let tone = 0; // 0=base, 1=highlight, -1=shadow
    if (y % 4 === 1) tone = 1;
    else if (y % 4 === 3) tone = -1;
    if (aoTop && y < 5) tone -= 1;
    if (aoBottom && y > 11) tone -= 1;

    const mossy = r > 0.68;
    if (tone >= 1) return mossy ? '#6e8c3a' : '#7b7844';
    if (tone <= -2) return '#1f2918';
    if (tone === -1) return mossy ? '#384d22' : '#3f4226';
    return mossy ? '#4f6b2c' : '#5b5a34';
  };

  // Row 0: Mossy Brick Variants
  drawTile(0, 0, (x, y) => brickPixel(x, y, 1, false, false)); // Standard mossy brick
  drawTile(1, 0, (x, y) => brickPixel(x, y, 2, true, false));  // Top-AO shadowed brick
  drawTile(2, 0, (x, y) => brickPixel(x, y, 3, false, true));  // Bottom-AO grime brick
  drawTile(3, 0, (x, y) => {
    // Brick with dark vertical corner shadow on left
    if (x < 3) return y % 4 === 0 ? '#0d110b' : '#222b1a';
    return brickPixel(x, y, 4, false, false);
  });
  // (4,0) Sewer Floor Mossy Stone Slabs
  drawTile(4, 0, (x, y) => {
    if (x === 0 || y === 0 || x === 8 || y === 8) return '#192115';
    if (x === 1 || y === 1 || x === 9 || y === 9) return '#678238';
    return hash(x, y, 5) > 0.65 ? '#485e29' : '#3d4f24';
  });
  // (5,0) Dark Wet Floor Slab
  drawTile(5, 0, (x, y) => {
    if (x % 8 === 0 || y % 8 === 0) return '#121710';
    return hash(x, y, 6) > 0.7 ? '#3b4a26' : '#2c381d';
  });
  // (6,0) Hanging Cage Lantern on Brick
  drawTile(6, 0, (x, y) => {
    if (x >= 6 && x <= 9 && y >= 5 && y <= 11) {
      if (x === 6 || x === 9 || y === 5 || y === 11) return '#262930';
      return y >= 7 && y <= 9 ? '#ffe875' : '#ff9f2e';
    }
    if (x === 7 && y < 5) return '#333842';
    return brickPixel(x, y, 7, true, false);
  });
  // (7,0) Junction Box on Brick
  drawTile(7, 0, (x, y) => {
    if (x >= 4 && x <= 11 && y >= 4 && y <= 11) {
      if (x === 4 || x === 11 || y === 4 || y === 11) return '#424952';
      if (x === 6 && y === 7) return '#44ff77';
      return '#9aa3ad';
    }
    return brickPixel(x, y, 8, false, false);
  });

  // Row 1: Industrial Pipes (Copper / Rusted Steel with cylindrical shading)
  const pipeColor = (dist: number) => {
    if (dist > 4.5) return null;
    if (dist > 3.6) return '#261c14';
    if (dist < 1.2) return '#c4965a'; // specular highlight
    if (dist < 2.4) return '#8f6739';
    return '#593e22';
  };
  // (0,1) Horizontal Pipe on Brick
  drawTile(0, 1, (x, y) => pipeColor(Math.abs(y - 7.5)) || brickPixel(x, y, 9, false, false));
  // (1,1) Vertical Pipe on Brick
  drawTile(1, 1, (x, y) => pipeColor(Math.abs(x - 7.5)) || brickPixel(x, y, 10, false, false));
  // (2,1) Pipe Elbow (Left-to-Down)
  drawTile(2, 1, (x, y) => {
    const inH = x <= 8 ? Math.abs(y - 7.5) : 99;
    const inV = y >= 7 ? Math.abs(x - 7.5) : 99;
    return pipeColor(Math.min(inH, inV)) || brickPixel(x, y, 11, false, false);
  });
  // (3,1) Horizontal Pipe (Alpha Cutout - standalone!)
  drawTile(3, 1, (_x, y) => pipeColor(Math.abs(y - 7.5)));
  // (4,1) Vertical Pipe (Alpha Cutout - standalone!)
  drawTile(4, 1, (x) => pipeColor(Math.abs(x - 7.5)));
  // (5,1) Round Sewer Drain Hole on Brick
  drawTile(5, 1, (x, y) => {
    const d = Math.sqrt((x - 7.5) ** 2 + (y - 7.5) ** 2);
    if (d < 4.5) return '#0b0e0a';
    if (d < 5.8) return '#3a4228';
    return brickPixel(x, y, 12, false, false);
  });
  // (6,1) Round Sewer Grate Hole
  drawTile(6, 1, (x, y) => {
    const d = Math.sqrt((x - 7.5) ** 2 + (y - 7.5) ** 2);
    if (d < 4.5) return x % 2 === 0 ? '#574635' : '#0b0e0a';
    if (d < 5.8) return '#3a4228';
    return brickPixel(x, y, 13, false, false);
  });
  // (7,1) Thin Cable / Conduit on Brick
  drawTile(7, 1, (x, y) => {
    if (y === 6) return '#783c24';
    if (y === 7) return '#3d1d11';
    return brickPixel(x, y, 14, false, false);
  });

  // Row 2: Rusted Metal Grates, Railings, Stairs & Arched Iron Door (Alpha Cutouts!)
  // (0,2) Metal Walkway Grate (Alpha)
  drawTile(0, 2, (x, y) => {
    if (x === 0 || y === 0 || x === 15 || y === 15) return '#785032';
    if (x === 1 || y === 1) return '#9c6b46';
    if (x % 3 === 0 || y % 3 === 0) return (x + y) % 2 === 0 ? '#6e472b' : '#4a301d';
    return null;
  });
  // (1,2) Railing Horizontal (Alpha)
  drawTile(1, 2, (x, y) => {
    const isPost = x === 1 || x === 2 || x === 13 || x === 14;
    const isTopRail = y === 2 || y === 3;
    const isMidRail = y === 8 || y === 9;
    if (!isPost && !isTopRail && !isMidRail) return null;
    if (y === 2 || y === 8 || x === 1 || x === 13) return '#9e6f47';
    return '#593b22';
  });
  // (2,2) Railing Diagonal Stair Rail (Alpha)
  drawTile(2, 2, (x, y) => {
    const diag1 = Math.abs(y - (15 - x)) <= 1;
    const diag2 = Math.abs(y - (9 - x)) <= 1;
    const post = (x === 1 || x === 14) && y >= 15 - x;
    if (!diag1 && !diag2 && !post) return null;
    return (x + y) % 2 === 0 ? '#9e6f47' : '#593b22';
  });
  // (3,2) Arched Rusted Iron Door
  drawTile(3, 2, (x, y) => {
    const dx = x - 7.5;
    const inArch = y > 5 || dx * dx + (y - 5.5) * (y - 5.5) <= 34;
    if (!inArch) return brickPixel(x, y, 15, false, false);
    if (x === 2 || x === 13 || y === 15) return '#2b2018';
    if (x % 3 === 1 || y % 4 === 2) return '#75462c';
    return '#14100d';
  });
  // (4,2) Support Beam / Pillar (Alpha)
  drawTile(4, 2, (x) => {
    if (x < 5 || x > 10) return null;
    if (x === 6) return '#a1734b';
    if (x === 10) return '#3b2616';
    return '#6e4a2d';
  });
  // (5,2), (6,2), (7,2): 3-Frame Animated Murky Green Sewer Water!
  for (let f = 0; f < 3; f++) {
    drawTile(5 + f, 2, (x, y) => {
      const sx = (x + f * 3) % 16;
      if ((sx + y * 2) % 10 === 0 && hash(sx, y, 20 + f) > 0.35) return '#88b848';
      if ((sx + y) % 6 === 0) return '#4b7328';
      return hash(sx, y, 21) > 0.5 ? '#2f4d1a' : '#243d14';
    });
  }

  // Row 3..5: Additional industrial trim, corrugated metal, moss patches, hazard, swatches
  for (let c = 0; c < 8; c++) {
    drawTile(c, 3, (x, y) => {
      if (c === 0) return y % 2 === 0 ? '#5c6169' : '#3d4147'; // Corrugated steel
      if (c === 1) return (x + y) % 8 < 4 ? '#c99326' : '#202226'; // Hazard
      if (c === 2) return hash(x, y, 30) > 0.4 ? '#4d7029' : null; // Moss decal
      if (c === 3) return x >= 6 && x <= 9 && y >= 5 && y <= 11 ? '#ffe066' : null; // Glow bulb
      return brickPixel(x, y, 31 + c, c % 2 === 0, c % 2 === 1);
    });
  }

  const swatches = ['#ffffff', '#8f9688', '#525949', '#20241c', '#7a8a3b', '#9e6f47', '#d98c36', '#4fb365'];
  for (let r = 4; r < 6; r++) {
    swatches.forEach((hex, i) => {
      drawTile(i, r, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? '#00000028' : hex));
    });
  }

  return {
    name: 'sewer-industrial-16x16.png',
    dataUrl: canvas.toDataURL('image/png'),
    width,
    height,
    tileSize,
    cols,
    rows,
  };
}

/**
 * Generates a Crocotile-inspired Sewer Catwalk Diorama using the Sewer Tileset.
 */
export function createSewerScene(): {
  layers: Layer[];
  tiles: TileInstance[];
  pointLights: PointLightItem[];
} {
  const layers: Layer[] = [
    { id: 'layer-sewer-base', name: 'Canal & Floor', visible: true, locked: false },
    { id: 'layer-sewer-walls', name: 'Brick & Pipes', visible: true, locked: false },
    { id: 'layer-sewer-catwalk', name: 'Grates & Railings', visible: true, locked: false },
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
      id: `sewer-${seq++}`,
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

  // Floor (-3..3): Canal water on right (x >= 1), mossy stone floor on left (x <= 0)
  for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {
      if (x >= 1 && z >= -1) {
        add('layer-sewer-base', x, -0.35, z, 'xz', 5, 2, { animFrames: 3, animFps: 3 });
      } else if (x <= -1 && z <= -1) {
        add('layer-sewer-base', x, 1, z, 'xz', 4, 0); // elevated brick ledge
      } else {
        add('layer-sewer-base', x, 0, z, 'xz', 4, 0);
      }
    }
  }

  // Ledge front/side faces
  for (let x = -3; x <= -1; x++) add('layer-sewer-walls', x, 0, 0, 'xy', 2, 0);
  for (let z = -3; z <= -1; z++) add('layer-sewer-walls', 0, 0, z, 'yz', 2, 0);

  // Back wall (z = -3, y = 0..2) with pipes & junction box & drain
  for (let x = -3; x <= 3; x++) {
    const startY = x <= -1 ? 1 : 0;
    for (let y = startY; y <= 2; y++) {
      let tx = 0;
      let ty = 0;
      if (y === 2 && x >= -2 && x <= 1) {
        tx = x === 1 ? 2 : 0;
        ty = 1; // horizontal pipe + elbow
      } else if (y === 1 && x === 1) {
        tx = 1;
        ty = 1; // vertical pipe
      } else if (y === 1 && x === 2) {
        tx = 6;
        ty = 1; // round sewer drain grate
      } else if (y === 1 && x === -2) {
        tx = 6;
        ty = 0; // hanging lantern
      } else if (y === 1 && x === 0) {
        tx = 7;
        ty = 0; // junction box
      }
      add('layer-sewer-walls', x, y, -3, 'xy', tx, ty);
    }
  }

  // Left wall (x = -3, y = 1..2) with arched iron door
  for (let z = -3; z <= 3; z++) {
    const startY = z <= -1 ? 1 : 0;
    for (let y = startY; y <= 2; y++) {
      const isDoor = z === 1 && y === 0;
      const isLantern = z === -1 && y === 2;
      add('layer-sewer-walls', -3, y, z, 'yz', isDoor ? 3 : isLantern ? 6 : 0, isDoor ? 2 : 0);
    }
  }

  // Rusted Metal Grate Catwalk at y = 1 (x = 0..2, z = -1..1) + sloped grate stairs
  for (let x = 0; x <= 2; x++) {
    for (let z = -1; z <= 0; z++) {
      add('layer-sewer-catwalk', x, 1, z, 'xz', 0, 2);
    }
  }
  // Railings around catwalk
  add('layer-sewer-catwalk', 0, 1, 1, 'xy', 1, 2);
  add('layer-sewer-catwalk', 1, 1, 1, 'xy', 1, 2);
  add('layer-sewer-catwalk', 2, 1, 1, 'xy', 1, 2);
  add('layer-sewer-catwalk', 3, 1, -1, 'yz', 1, 2);
  // Sloped grate stair down to y=0 at x=0, z=1
  add('layer-sewer-catwalk', 0, 0, 1, 'xz', 0, 2, { vertexOffsets: [1, 1, 0, 0] });
  add('layer-sewer-catwalk', 0, 0, 1, 'yz', 2, 2);

  const pointLights: PointLightItem[] = [
    { id: 'sewer-lantern-1', name: 'Lantern Back', x: -1.5, y: 2.0, z: -2.2, color: '#ffaa44', intensity: 2.2, distance: 6.5, enabled: true },
    { id: 'sewer-lantern-2', name: 'Lantern Left', x: -2.2, y: 2.2, z: -0.5, color: '#ffaa44', intensity: 1.8, distance: 5.5, enabled: true },
    { id: 'sewer-glow', name: 'Canal Glow', x: 2.0, y: 0.4, z: 1.5, color: '#68d94c', intensity: 1.3, distance: 5.0, enabled: true },
  ];

  const bakedTiles = bakeVertexLighting(tiles, pointLights, createSewerTileset(), '#596356');
  return { layers, tiles: bakedTiles, pointLights };
}
