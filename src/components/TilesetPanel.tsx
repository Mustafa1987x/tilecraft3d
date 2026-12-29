import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import type { TilesetPresetId } from '../utils/starterAssets';

export const TilesetPanel: React.FC = () => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [zoom, setZoom] = useState(2);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  const tileset = useEditorStore((s) => s.tileset);
  const setTileset = useEditorStore((s) => s.setTileset);
  const loadTilesetPreset = useEditorStore((s) => s.loadTilesetPreset);
  const tileSelection = useEditorStore((s) => s.tileSelection);
  const setTileSelection = useEditorStore((s) => s.setTileSelection);
  const tool = useEditorStore((s) => s.tool);
  const setTool = useEditorStore((s) => s.setTool);

  const handleImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        const tileSize = tileset.tileSize || 16;
        setTileset({
          name: file.name,
          dataUrl,
          width: img.width,
          height: img.height,
          tileSize,
          cols: Math.max(1, Math.floor(img.width / tileSize)),
          rows: Math.max(1, Math.floor(img.height / tileSize)),
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleTileSizeChange = (nextSize: number) => {
    setTileset({
      ...tileset,
      tileSize: nextSize,
      cols: Math.max(1, Math.floor(tileset.width / nextSize)),
      rows: Math.max(1, Math.floor(tileset.height / nextSize)),
    });
  };

  const getTileCoord = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / zoom;
    const relY = (e.clientY - rect.top) / zoom;
    return {
      x: Math.min(tileset.cols - 1, Math.max(0, Math.floor(relX / tileset.tileSize))),
      y: Math.min(tileset.rows - 1, Math.max(0, Math.floor(relY / tileset.tileSize))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const coord = getTileCoord(e);
    setDragStart(coord);
    setTileSelection({ x: coord.x, y: coord.y, w: 1, h: 1 });
    if (tool !== 'draw' && tool !== 'cube' && tool !== 'wedge' && tool !== 'fill') {
      setTool('draw');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const cur = getTileCoord(e);
    const minX = Math.min(dragStart.x, cur.x);
    const minY = Math.min(dragStart.y, cur.y);
    const maxX = Math.max(dragStart.x, cur.x);
    const maxY = Math.max(dragStart.y, cur.y);
    setTileSelection({
      x: minX,
      y: minY,
      w: maxX - minX + 1,
      h: maxY - minY + 1,
    });
  };

  const handlePointerUp = () => {
    setDragStart(null);
  };

  return (
    <section className="panel">
      <div className="panel-header">
        <span className="panel-title">Tileset</span>
        <div className="panel-actions">
          <select
            className="select-xs"
            value=""
            onChange={(e) => {
              if (e.target.value) loadTilesetPreset(e.target.value as TilesetPresetId);
            }}
            aria-label="Tileset preset"
          >
            <option value="" disabled>
              Presets...
            </option>
            <option value="dungeon">Dungeon (16px)</option>
            <option value="village">Village (16px)</option>
            <option value="scifi">Sci-Fi Lab (16px)</option>
          </select>
          <select
            className="select-xs"
            value={tileset.tileSize}
            onChange={(e) => handleTileSizeChange(Number(e.target.value))}
            aria-label="Tile size"
          >
            <option value={8}>8px</option>
            <option value={16}>16px</option>
            <option value={32}>32px</option>
            <option value={64}>64px</option>
          </select>
          <select
            className="select-xs"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Tileset zoom"
          >
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={3}>3x</option>
          </select>
          <button
            type="button"
            className="icon-btn"
            onClick={() => fileRef.current?.click()}
            title="Load Custom PNG Tileset"
          >
            <Upload size={14} />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/webp,image/gif"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImageFile(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      <div
        className="tileset-scroll"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f && f.type.startsWith('image/')) handleImageFile(f);
        }}
      >
        <div
          className="tileset-stage"
          style={{
            width: tileset.width * zoom,
            height: tileset.height * zoom,
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <img
            src={tileset.dataUrl}
            alt={tileset.name}
            className="tileset-img"
            style={{
              width: tileset.width * zoom,
              height: tileset.height * zoom,
            }}
            draggable={false}
          />
          <div
            className="tileset-grid-overlay"
            style={{
              backgroundSize: `${tileset.tileSize * zoom}px ${tileset.tileSize * zoom}px`,
            }}
          />
          <div
            className="tileset-selection"
            style={{
              left: tileSelection.x * tileset.tileSize * zoom,
              top: tileSelection.y * tileset.tileSize * zoom,
              width: tileSelection.w * tileset.tileSize * zoom,
              height: tileSelection.h * tileset.tileSize * zoom,
            }}
          />
        </div>
      </div>

      <div className="panel-footer">
        <span className="muted-text">
          {tileset.name} ({tileset.cols}×{tileset.rows})
        </span>
        <span className="muted-text">
          [{tileSelection.x},{tileSelection.y}] ({tileSelection.w}×{tileSelection.h})
        </span>
      </div>
    </section>
  );
};
