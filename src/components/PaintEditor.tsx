import React, { useEffect, useRef, useState } from 'react';
import { Paintbrush, Eraser, Pipette } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';

type PaintTool = 'pencil' | 'eraser' | 'eyedropper';

const PALETTE = [
  '#ffffff', '#c2c9d6', '#767c87', '#2e333d',
  '#4ea245', '#3b8236', '#73482f', '#54331d',
  '#2d82c4', '#7fd4ff', '#c94040', '#ff9e42',
  '#f2c94c', '#e3ca82', '#9c2230', '#111318',
];

export const PaintEditor: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [paintTool, setPaintTool] = useState<PaintTool>('pencil');
  const [color, setColor] = useState('#ff9e42');
  const [zoom, setZoom] = useState(12);
  const isDrawingRef = useRef(false);

  const tileset = useEditorStore((s) => s.tileset);
  const tileSelection = useEditorStore((s) => s.tileSelection);
  const updateTilesetDataUrl = useEditorStore((s) => s.updateTilesetDataUrl);

  const ts = tileset.tileSize;
  const ox = tileSelection.x * ts;
  const oy = tileSelection.y * ts;

  // Draw the selected tile onto the paint canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, ts, ts);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, ox, oy, ts, ts, 0, 0, ts, ts);
    };
    img.src = tileset.dataUrl;
  }, [tileset.dataUrl, ox, oy, ts]);

  const commitCanvasToTileset = () => {
    const tileCanvas = canvasRef.current;
    if (!tileCanvas) return;

    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = tileset.width;
    fullCanvas.height = tileset.height;
    const fullCtx = fullCanvas.getContext('2d');
    if (!fullCtx) return;

    const img = new Image();
    img.onload = () => {
      fullCtx.imageSmoothingEnabled = false;
      fullCtx.drawImage(img, 0, 0);
      fullCtx.clearRect(ox, oy, ts, ts);
      fullCtx.drawImage(tileCanvas, ox, oy);
      updateTilesetDataUrl(fullCanvas.toDataURL('image/png'));
    };
    img.src = tileset.dataUrl;
  };

  const applyAtPixel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const px = Math.min(ts - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * ts)));
    const py = Math.min(ts - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * ts)));

    if (paintTool === 'eyedropper') {
      const data = ctx.getImageData(px, py, 1, 1).data;
      if (data[3] > 0) {
        const hex =
          '#' +
          [data[0], data[1], data[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
        setColor(hex);
        setPaintTool('pencil');
      }
      return;
    }

    if (paintTool === 'eraser') {
      ctx.clearRect(px, py, 1, 1);
    } else {
      ctx.fillStyle = color;
      ctx.fillRect(px, py, 1, 1);
    }
  };

  return (
    <div className="dock-content">
      <div className="section-bar">
        <span>
          Tile [{tileSelection.x}, {tileSelection.y}] ({ts}×{ts}px)
        </span>
        <select
          className="dcc-select"
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          aria-label="Paint zoom"
        >
          <option value={8}>8x</option>
          <option value={12}>12x</option>
          <option value={16}>16x</option>
        </select>
      </div>

      <div className="paint-toolbar">
        <button
          type="button"
          className={`dcc-btn ${paintTool === 'pencil' ? 'active' : ''}`}
          onClick={() => setPaintTool('pencil')}
          title="Pixel Pencil"
        >
          <Paintbrush size={13} />
          <span>Draw</span>
        </button>
        <button
          type="button"
          className={`dcc-btn ${paintTool === 'eraser' ? 'active' : ''}`}
          onClick={() => setPaintTool('eraser')}
          title="Pixel Eraser (Alpha)"
        >
          <Eraser size={13} />
          <span>Erase</span>
        </button>
        <button
          type="button"
          className={`dcc-btn ${paintTool === 'eyedropper' ? 'active' : ''}`}
          onClick={() => setPaintTool('eyedropper')}
          title="Pick Pixel Color"
        >
          <Pipette size={13} />
        </button>
        <input
          type="color"
          className="dcc-color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          title="Active Color"
        />
      </div>

      <div className="paint-canvas-wrap">
        <canvas
          ref={canvasRef}
          width={ts}
          height={ts}
          className="paint-canvas"
          style={{ width: ts * zoom, height: ts * zoom }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            isDrawingRef.current = true;
            applyAtPixel(e);
          }}
          onPointerMove={(e) => {
            if (!isDrawingRef.current) return;
            applyAtPixel(e);
          }}
          onPointerUp={() => {
            if (isDrawingRef.current) {
              isDrawingRef.current = false;
              if (paintTool !== 'eyedropper') commitCanvasToTileset();
            }
          }}
          onPointerLeave={() => {
            if (isDrawingRef.current) {
              isDrawingRef.current = false;
              if (paintTool !== 'eyedropper') commitCanvasToTileset();
            }
          }}
        />
      </div>

      <div className="palette-grid">
        {PALETTE.map((hex) => (
          <button
            key={hex}
            type="button"
            className={`palette-cell ${color.toLowerCase() === hex ? 'active' : ''}`}
            style={{ backgroundColor: hex }}
            onClick={() => {
              setColor(hex);
              setPaintTool('pencil');
            }}
            title={hex}
          />
        ))}
      </div>

      <p className="hint-note">
        Painting directly updates the tileset texture and all matching tiles in 3D.
      </p>
    </div>
  );
};
