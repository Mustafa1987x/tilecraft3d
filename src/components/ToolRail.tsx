import React from 'react';
import {
  Paintbrush,
  Magnet,
  Layers,
  Box,
  Triangle,
  Eraser,
  Pipette,
  MousePointer,
  MoveVertical,
  PaintBucket,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Copy,
} from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import type { ToolMode } from '../types/editor';

export const ToolRail: React.FC = () => {
  const tool = useEditorStore((s) => s.tool);
  const setTool = useEditorStore((s) => s.setTool);
  const brushRotation = useEditorStore((s) => s.brushRotation);
  const rotateBrush = useEditorStore((s) => s.rotateBrush);
  const brushFlipX = useEditorStore((s) => s.brushFlipX);
  const toggleFlipX = useEditorStore((s) => s.toggleFlipX);
  const brushFlipY = useEditorStore((s) => s.brushFlipY);
  const toggleFlipY = useEditorStore((s) => s.toggleFlipY);
  const brushDoubleSided = useEditorStore((s) => s.brushDoubleSided);
  const toggleDoubleSided = useEditorStore((s) => s.toggleDoubleSided);
  const brushTint = useEditorStore((s) => s.brushTint);
  const setBrushTint = useEditorStore((s) => s.setBrushTint);

  const tools: { id: ToolMode; label: string; key: string; icon: React.ReactNode }[] = [
    { id: 'draw', label: 'Draw Tile / Stamp', key: 'B', icon: <Paintbrush size={16} /> },
    { id: 'sticky', label: 'Sticky Snap to Surface', key: 'T', icon: <Magnet size={16} /> },
    { id: 'prefab', label: 'Stamp Prefab Instance', key: 'K', icon: <Layers size={16} /> },
    { id: 'cube', label: '3D Cube Block', key: 'C', icon: <Box size={16} /> },
    { id: 'wedge', label: '3D Wedge Slope', key: 'W', icon: <Triangle size={15} /> },
    { id: 'fill', label: 'Flood Fill', key: 'G', icon: <PaintBucket size={16} /> },
    { id: 'erase', label: 'Erase Tile', key: 'X', icon: <Eraser size={16} /> },
    { id: 'eyedropper', label: 'Eyedropper', key: 'I', icon: <Pipette size={16} /> },
    { id: 'select', label: 'Select (Shift+Click Multi)', key: 'S', icon: <MousePointer size={16} /> },
    { id: 'vertex', label: 'Vertex Sculpt', key: 'V', icon: <MoveVertical size={16} /> },
  ];

  return (
    <aside className="tool-rail" aria-label="Editor tools">
      <div className="rail-section">
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`rail-btn ${tool === t.id ? 'active' : ''}`}
            onClick={() => setTool(t.id)}
            title={`${t.label} (${t.key})`}
          >
            {t.icon}
          </button>
        ))}
      </div>

      <div className="rail-divider" />

      <div className="rail-section">
        <button
          type="button"
          className="rail-btn"
          onClick={rotateBrush}
          title={`Rotate 90° (R) — ${brushRotation}°`}
        >
          <RotateCw size={15} />
          <span className="rail-badge">{brushRotation}°</span>
        </button>

        <button
          type="button"
          className={`rail-btn ${brushFlipX ? 'active' : ''}`}
          onClick={toggleFlipX}
          title="Flip Horizontal (F)"
        >
          <FlipHorizontal size={15} />
        </button>

        <button
          type="button"
          className={`rail-btn ${brushFlipY ? 'active' : ''}`}
          onClick={toggleFlipY}
          title="Flip Vertical (H)"
        >
          <FlipVertical size={15} />
        </button>

        <button
          type="button"
          className={`rail-btn ${brushDoubleSided ? 'active' : ''}`}
          onClick={toggleDoubleSided}
          title="Double-Sided Face"
        >
          <Copy size={15} />
        </button>

        <label className="tint-picker" title="Vertex Color Tint">
          <input
            type="color"
            value={brushTint}
            onChange={(e) => setBrushTint(e.target.value)}
          />
          <span className="tint-swatch" style={{ backgroundColor: brushTint }} />
        </label>
      </div>
    </aside>
  );
};
