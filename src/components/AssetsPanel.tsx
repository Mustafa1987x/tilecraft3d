import React, { useMemo } from 'react';
import { Download, Layers, Image as ImageIcon } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import { createSewerTileset } from '../utils/sewerTileset';
import {
  createDungeonTileset,
  createSciFiTileset,
  createStarterTileset,
} from '../utils/starterAssets';
import type { TilesetConfig } from '../types/editor';

interface AssetPack {
  id: string;
  title: string;
  description: string;
  tileset: TilesetConfig;
  sceneAction?: () => void;
}

export const AssetsPanel: React.FC = () => {
  const setTileset = useEditorStore((s) => s.setTileset);
  const loadSewerTemplate = useEditorStore((s) => s.loadSewerTemplate);
  const loadDungeonTemplate = useEditorStore((s) => s.loadDungeonTemplate);
  const loadSciFiTemplate = useEditorStore((s) => s.loadSciFiTemplate);
  const loadVillageTemplate = useEditorStore((s) => s.loadVillageTemplate);

  const packs = useMemo<AssetPack[]>(
    () => [
      {
        id: 'sewer',
        title: 'Sewer & Industrial Pipes',
        description: 'AO mossy bricks, rusted metal grates, railings, pipes, animated canal water.',
        tileset: createSewerTileset(),
        sceneAction: loadSewerTemplate,
      },
      {
        id: 'dungeon',
        title: 'Dungeon & Ruins',
        description: 'Stone bricks, arched iron door, chest, chains, 3-frame torch & water.',
        tileset: createDungeonTileset(),
        sceneAction: loadDungeonTemplate,
      },
      {
        id: 'village',
        title: 'Cozy Village & Nature',
        description: 'Grass, cobble, timber walls, windows, roof shingles, wood crates & fences.',
        tileset: createStarterTileset(),
        sceneAction: loadVillageTemplate,
      },
      {
        id: 'scifi',
        title: 'Cyber Lab Reactor',
        description: 'Steel deck, hazard pit, neon trims, server racks, animated core.',
        tileset: createSciFiTileset(),
        sceneAction: loadSciFiTemplate,
      },
    ],
    [
      loadSewerTemplate,
      loadDungeonTemplate,
      loadSciFiTemplate,
      loadVillageTemplate,
    ]
  );

  const downloadPng = (tileset: TilesetConfig) => {
    const a = document.createElement('a');
    a.href = tileset.dataUrl;
    a.download = tileset.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="dock-content">
      <div className="section-bar">
        <span>Free CC0 Texture Packs</span>
        <span className="muted-text">16×16px</span>
      </div>

      <div className="assets-list">
        {packs.map((pack) => (
          <div key={pack.id} className="asset-card">
            <div className="asset-head">
              <span className="asset-title">{pack.title}</span>
              <span className="asset-badge">FREE CC0</span>
            </div>
            <div className="asset-preview-wrap">
              <img
                src={pack.tileset.dataUrl}
                alt={pack.title}
                className="asset-preview-img"
              />
            </div>
            <p className="asset-desc">{pack.description}</p>
            <div className="asset-actions">
              <button
                type="button"
                className="dcc-btn primary"
                onClick={() => setTileset(pack.tileset)}
              >
                <ImageIcon size={12} />
                <span>Use Texture</span>
              </button>
              {pack.sceneAction && (
                <button type="button" className="dcc-btn" onClick={pack.sceneAction}>
                  <Layers size={12} />
                  <span>Demo Scene</span>
                </button>
              )}
              <button
                type="button"
                className="dcc-icon-btn"
                onClick={() => downloadPng(pack.tileset)}
                title="Download PNG"
              >
                <Download size={12} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
