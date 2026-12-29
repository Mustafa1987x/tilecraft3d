import React, { useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Plus,
  Trash2,
  RotateCcw,
  CopyPlus,
  RotateCw,
  Scissors,
  FlipHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import { TilesetPanel } from './TilesetPanel';
import { PaintEditor } from './PaintEditor';
import { AssetsPanel } from './AssetsPanel';

type DockTab = 'tileset' | 'assets' | 'paint' | 'edit' | 'scene' | 'lights';

export const RightDock: React.FC = () => {
  const [tab, setTab] = useState<DockTab>('tileset');
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [layerDraft, setLayerDraft] = useState('');
  const [prefabNameDraft, setPrefabNameDraft] = useState('My Prefab');
  const modelInputRef = useRef<HTMLInputElement | null>(null);

  const layers = useEditorStore((s) => s.layers);
  const activeLayerId = useEditorStore((s) => s.activeLayerId);
  const setActiveLayer = useEditorStore((s) => s.setActiveLayer);
  const addLayer = useEditorStore((s) => s.addLayer);
  const toggleLayerVisible = useEditorStore((s) => s.toggleLayerVisible);
  const toggleLayerLocked = useEditorStore((s) => s.toggleLayerLocked);
  const renameLayer = useEditorStore((s) => s.renameLayer);
  const deleteLayer = useEditorStore((s) => s.deleteLayer);
  const selectLayerTiles = useEditorStore((s) => s.selectLayerTiles);

  const tiles = useEditorStore((s) => s.tiles);
  const selectedTileIds = useEditorStore((s) => s.selectedTileIds);
  const adjustVertexOffset = useEditorStore((s) => s.adjustVertexOffset);
  const resetVertexOffsets = useEditorStore((s) => s.resetVertexOffsets);
  const updateTileProps = useEditorStore((s) => s.updateTileProps);
  const nudgeSelectedTiles = useEditorStore((s) => s.nudgeSelectedTiles);
  const duplicateSelectedTiles = useEditorStore((s) => s.duplicateSelectedTiles);
  const deleteSelectedTiles = useEditorStore((s) => s.deleteSelectedTiles);
  const rotateSelectedTiles = useEditorStore((s) => s.rotateSelectedTiles);
  const invertNormalSelected = useEditorStore((s) => s.invertNormalSelected);
  const mirrorSelected = useEditorStore((s) => s.mirrorSelected);
  const splitSelectedTile = useEditorStore((s) => s.splitSelectedTile);

  const brushAnimFrames = useEditorStore((s) => s.brushAnimFrames);
  const brushAnimFps = useEditorStore((s) => s.brushAnimFps);
  const setBrushAnim = useEditorStore((s) => s.setBrushAnim);

  const pointLights = useEditorStore((s) => s.pointLights);
  const addPointLight = useEditorStore((s) => s.addPointLight);
  const updatePointLight = useEditorStore((s) => s.updatePointLight);
  const deletePointLight = useEditorStore((s) => s.deletePointLight);
  const bakeLightingToVertices = useEditorStore((s) => s.bakeLightingToVertices);
  const clearBakedLighting = useEditorStore((s) => s.clearBakedLighting);

  const environment = useEditorStore((s) => s.environment);
  const updateEnvironment = useEditorStore((s) => s.updateEnvironment);

  const prefabs = useEditorStore((s) => s.prefabs);
  const prefabInstances = useEditorStore((s) => s.prefabInstances);
  const activePrefabId = useEditorStore((s) => s.activePrefabId);
  const setActivePrefabId = useEditorStore((s) => s.setActivePrefabId);
  const createPrefabFromSelection = useEditorStore((s) => s.createPrefabFromSelection);
  const updatePrefabFromSelection = useEditorStore((s) => s.updatePrefabFromSelection);
  const deletePrefab = useEditorStore((s) => s.deletePrefab);
  const setTool = useEditorStore((s) => s.setTool);

  const importedModels = useEditorStore((s) => s.importedModels);
  const addImportedModel = useEditorStore((s) => s.addImportedModel);
  const updateImportedModel = useEditorStore((s) => s.updateImportedModel);
  const deleteImportedModel = useEditorStore((s) => s.deleteImportedModel);

  const autoTileEnabled = useEditorStore((s) => s.autoTileEnabled);
  const toggleAutoTile = useEditorStore((s) => s.toggleAutoTile);
  const autoTileRule = useEditorStore((s) => s.autoTileRule);
  const setAutoTileRule = useEditorStore((s) => s.setAutoTileRule);

  const handleImportModel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.toLowerCase().endsWith('.obj') ? 'obj' : 'glb';
    const reader = new FileReader();
    reader.onload = () => {
      addImportedModel({
        id: `imp-${Date.now().toString(36)}`,
        name: file.name,
        format: ext,
        dataUrl: String(reader.result),
        x: 0,
        y: 0,
        z: 0,
        scale: 1,
        visible: true,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const singleTile =
    selectedTileIds.length === 1
      ? tiles.find((t) => t.id === selectedTileIds[0]) || null
      : null;

  const cornerNames = [
    { idx: 0 as const, label: 'TL', color: '#ef4444' },
    { idx: 1 as const, label: 'TR', color: '#22c55e' },
    { idx: 2 as const, label: 'BR', color: '#3b82f6' },
    { idx: 3 as const, label: 'BL', color: '#eab308' },
  ];

  return (
    <aside className="right-dock">
      <nav className="dock-tabs" aria-label="Inspector tabs">
        {(
          [
            ['tileset', 'Tileset'],
            ['assets', 'Assets'],
            ['paint', 'Paint'],
            ['edit', 'Edit'],
            ['scene', 'Scene'],
            ['lights', 'Lights'],
          ] as [DockTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`dock-tab ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'tileset' && (
        <>
          <TilesetPanel />
          <div className="dock-section">
            <div className="section-bar">
              <span>UV Animation Brush</span>
            </div>
            <div className="prop-grid">
              <label className="prop-row">
                <span>Frames</span>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={brushAnimFrames}
                  onChange={(e) => setBrushAnim(Math.max(1, Number(e.target.value)), brushAnimFps)}
                />
              </label>
              <label className="prop-row">
                <span>FPS</span>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={brushAnimFps}
                  onChange={(e) => setBrushAnim(brushAnimFrames, Math.max(1, Number(e.target.value)))}
                />
              </label>
            </div>
            <div className="section-bar">
              <span>Auto-Tile (XZ Floor)</span>
              <input type="checkbox" checked={autoTileEnabled} onChange={toggleAutoTile} />
            </div>
            <div className="prop-grid">
              <label className="prop-row">
                <span>Center X,Y</span>
                <input
                  type="number"
                  min={0}
                  value={autoTileRule.centerTile.x}
                  onChange={(e) =>
                    setAutoTileRule({
                      ...autoTileRule,
                      centerTile: { ...autoTileRule.centerTile, x: Number(e.target.value) },
                    })
                  }
                />
              </label>
              <label className="prop-row">
                <span>Edge X</span>
                <input
                  type="number"
                  min={0}
                  value={autoTileRule.edgeTile.x}
                  onChange={(e) =>
                    setAutoTileRule({
                      ...autoTileRule,
                      edgeTile: { ...autoTileRule.edgeTile, x: Number(e.target.value) },
                    })
                  }
                />
              </label>
            </div>
          </div>
        </>
      )}

      {tab === 'assets' && <AssetsPanel />}

      {tab === 'paint' && <PaintEditor />}

      {tab === 'edit' && (
        <div className="dock-content">
          <div className="section-bar">
            <span>
              {selectedTileIds.length > 1
                ? `${selectedTileIds.length} Tiles Selected`
                : singleTile
                ? `Tile (${singleTile.x}, ${singleTile.y}, ${singleTile.z})`
                : 'No Tile Selected'}
            </span>
            {selectedTileIds.length > 0 && (
              <div className="bar-actions">
                <button
                  type="button"
                  className="dcc-icon-btn"
                  onClick={duplicateSelectedTiles}
                  title="Duplicate (Ctrl+D)"
                >
                  <CopyPlus size={13} />
                </button>
                <button
                  type="button"
                  className="dcc-icon-btn"
                  onClick={rotateSelectedTiles}
                  title="Rotate 90°"
                >
                  <RotateCw size={13} />
                </button>
                <button
                  type="button"
                  className="dcc-icon-btn danger"
                  onClick={deleteSelectedTiles}
                  title="Delete (Del)"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>

          {selectedTileIds.length > 0 ? (
            <>
              <div className="prop-row">
                <span>Move XYZ</span>
                <div className="btn-row">
                  <button type="button" className="dcc-btn-xs" onClick={() => nudgeSelectedTiles(-1, 0, 0)}>-X</button>
                  <button type="button" className="dcc-btn-xs" onClick={() => nudgeSelectedTiles(1, 0, 0)}>+X</button>
                  <button type="button" className="dcc-btn-xs" onClick={() => nudgeSelectedTiles(0, -0.5, 0)}>-Y</button>
                  <button type="button" className="dcc-btn-xs" onClick={() => nudgeSelectedTiles(0, 0.5, 0)}>+Y</button>
                  <button type="button" className="dcc-btn-xs" onClick={() => nudgeSelectedTiles(0, 0, -1)}>-Z</button>
                  <button type="button" className="dcc-btn-xs" onClick={() => nudgeSelectedTiles(0, 0, 1)}>+Z</button>
                </div>
              </div>

              <div className="btn-row-wrap">
                <button type="button" className="dcc-btn" onClick={invertNormalSelected}>
                  <span>Flip Normal</span>
                </button>
                <button type="button" className="dcc-btn" onClick={() => mirrorSelected('x')}>
                  <FlipHorizontal size={12} />
                  <span>Mirror X</span>
                </button>
                <button type="button" className="dcc-btn" onClick={() => mirrorSelected('z')}>
                  <FlipHorizontal size={12} />
                  <span>Mirror Z</span>
                </button>
                {singleTile && (
                  <button type="button" className="dcc-btn" onClick={splitSelectedTile}>
                    <Scissors size={12} />
                    <span>Split 2×2</span>
                  </button>
                )}
              </div>

              {singleTile && (
                <>
                  <div className="prop-row">
                    <span>Double-Sided</span>
                    <input
                      type="checkbox"
                      checked={singleTile.doubleSided}
                      onChange={(e) =>
                        updateTileProps(singleTile.id, { doubleSided: e.target.checked })
                      }
                    />
                  </div>

                  <div className="prop-row">
                    <span>UV Offset X / Y</span>
                    <div className="btn-row">
                      <input
                        type="number"
                        step={0.125}
                        className="dcc-num"
                        value={singleTile.uvOffsetX ?? 0}
                        onChange={(e) =>
                          updateTileProps(singleTile.id, { uvOffsetX: Number(e.target.value) })
                        }
                      />
                      <input
                        type="number"
                        step={0.125}
                        className="dcc-num"
                        value={singleTile.uvOffsetY ?? 0}
                        onChange={(e) =>
                          updateTileProps(singleTile.id, { uvOffsetY: Number(e.target.value) })
                        }
                      />
                    </div>
                  </div>

                  <div className="prop-row">
                    <span>UV Anim Frames</span>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      className="dcc-num"
                      value={singleTile.animFrames ?? 1}
                      onChange={(e) =>
                        updateTileProps(singleTile.id, {
                          animFrames: Math.max(1, Number(e.target.value)),
                        })
                      }
                    />
                  </div>

                  <div className="section-bar">
                    <span>Vertex Heights</span>
                    <button
                      type="button"
                      className="dcc-icon-btn"
                      onClick={() => resetVertexOffsets(singleTile.id)}
                      title="Flatten"
                    >
                      <RotateCcw size={12} />
                    </button>
                  </div>

                  <div className="vertex-grid">
                    {cornerNames.map((c) => (
                      <div key={c.idx} className="vertex-card">
                        <span className="vertex-dot" style={{ backgroundColor: c.color }} />
                        <span className="vertex-label">{c.label}</span>
                        <button
                          type="button"
                          className="dcc-btn-xs"
                          onClick={() => adjustVertexOffset(singleTile.id, c.idx, -0.25)}
                        >
                          -
                        </button>
                        <span className="vertex-val">
                          {singleTile.vertexOffsets[c.idx].toFixed(2)}
                        </span>
                        <button
                          type="button"
                          className="dcc-btn-xs"
                          onClick={() => adjustVertexOffset(singleTile.id, c.idx, 0.25)}
                        >
                          +
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="preset-row">
                    <button
                      type="button"
                      className="dcc-btn-xs"
                      onClick={() => updateTileProps(singleTile.id, { vertexOffsets: [1, 1, 0, 0] })}
                    >
                      Ramp N
                    </button>
                    <button
                      type="button"
                      className="dcc-btn-xs"
                      onClick={() => updateTileProps(singleTile.id, { vertexOffsets: [0, 1, 1, 0] })}
                    >
                      Ramp E
                    </button>
                    <button
                      type="button"
                      className="dcc-btn-xs"
                      onClick={() => updateTileProps(singleTile.id, { vertexOffsets: [0, 0, 1, 1] })}
                    >
                      Ramp S
                    </button>
                    <button
                      type="button"
                      className="dcc-btn-xs"
                      onClick={() => updateTileProps(singleTile.id, { vertexOffsets: [1, 0, 0, 1] })}
                    >
                      Ramp W
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <p className="hint-note">
              Click a tile with <strong>Select (S)</strong> or <strong>Vertex (V)</strong> to edit
              UVs, split 2×2, flip normals, mirror, or sculpt slopes.
            </p>
          )}
        </div>
      )}

      {tab === 'scene' && (
        <div className="dock-content">
          <div className="section-bar">
            <span>Layers ({tiles.length} tiles)</span>
            <button type="button" className="dcc-icon-btn" onClick={addLayer} title="Add Layer">
              <Plus size={13} />
            </button>
          </div>
          <div className="layers-list">
            {layers.map((layer) => {
              const count = tiles.filter((t) => t.layerId === layer.id).length;
              const isEditing = editingLayerId === layer.id;
              return (
                <div
                  key={layer.id}
                  className={`layer-item ${layer.id === activeLayerId ? 'active' : ''}`}
                  onClick={() => setActiveLayer(layer.id)}
                >
                  <button
                    type="button"
                    className="dcc-icon-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLayerVisible(layer.id);
                    }}
                  >
                    {layer.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                  {isEditing ? (
                    <input
                      className="layer-rename-input"
                      value={layerDraft}
                      autoFocus
                      onChange={(e) => setLayerDraft(e.target.value)}
                      onBlur={() => {
                        renameLayer(layer.id, layerDraft.trim());
                        setEditingLayerId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          renameLayer(layer.id, layerDraft.trim());
                          setEditingLayerId(null);
                        }
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span
                      className="layer-name"
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        setEditingLayerId(layer.id);
                        setLayerDraft(layer.name);
                      }}
                    >
                      {layer.name}
                    </span>
                  )}
                  <button
                    type="button"
                    className="dcc-btn-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      selectLayerTiles(layer.id);
                    }}
                    title="Select layer tiles"
                  >
                    {count}
                  </button>
                  <button
                    type="button"
                    className="dcc-icon-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLayerLocked(layer.id);
                    }}
                  >
                    {layer.locked ? <Lock size={12} /> : <Unlock size={12} />}
                  </button>
                  {layers.length > 1 && (
                    <button
                      type="button"
                      className="dcc-icon-btn danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteLayer(layer.id);
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="section-bar">
            <span>Atmosphere</span>
          </div>
          <div className="prop-row">
            <span>Background</span>
            <input
              type="color"
              className="dcc-color"
              value={environment.bgColor}
              onChange={(e) => updateEnvironment({ bgColor: e.target.value })}
            />
          </div>
          <div className="prop-row">
            <span>Soft Shadows</span>
            <input
              type="checkbox"
              checked={environment.shadows}
              onChange={(e) => updateEnvironment({ shadows: e.target.checked })}
            />
          </div>
          <div className="prop-row">
            <span>Distance Fog</span>
            <input
              type="checkbox"
              checked={environment.fog}
              onChange={(e) => updateEnvironment({ fog: e.target.checked })}
            />
          </div>
          <div className="prop-row">
            <span>Sun Intensity</span>
            <input
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={environment.sunIntensity}
              onChange={(e) => updateEnvironment({ sunIntensity: Number(e.target.value) })}
            />
          </div>

          <div className="section-bar">
            <span>Prefabs ({prefabs.length}) · Inst ({prefabInstances.length})</span>
          </div>
          <div className="btn-row">
            <input
              type="text"
              className="project-input"
              value={prefabNameDraft}
              onChange={(e) => setPrefabNameDraft(e.target.value)}
              placeholder="Prefab name"
            />
            <button
              type="button"
              className="dcc-btn primary"
              disabled={selectedTileIds.length === 0}
              onClick={() => createPrefabFromSelection(prefabNameDraft)}
              title="Group selected tiles into a reusable Prefab"
            >
              Create
            </button>
          </div>
          <div className="layers-list">
            {prefabs.map((p) => (
              <div
                key={p.id}
                className={`layer-item ${activePrefabId === p.id ? 'active' : ''}`}
                onClick={() => {
                  setActivePrefabId(p.id);
                  setTool('prefab');
                }}
              >
                <span className="layer-name">{p.name} ({p.tiles.length}t)</span>
                {selectedTileIds.length > 0 && (
                  <button
                    type="button"
                    className="dcc-btn-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      updatePrefabFromSelection(p.id);
                    }}
                    title="Update all instances from current selection"
                  >
                    Sync
                  </button>
                )}
                <button
                  type="button"
                  className="dcc-icon-btn danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    deletePrefab(p.id);
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>

          <div className="section-bar">
            <span>3D Imports (.glb / .obj)</span>
            <button
              type="button"
              className="dcc-icon-btn"
              onClick={() => modelInputRef.current?.click()}
              title="Import .glb, .gltf, or .obj"
            >
              <Upload size={13} />
            </button>
            <input
              ref={modelInputRef}
              type="file"
              accept=".glb,.gltf,.obj"
              hidden
              onChange={handleImportModel}
            />
          </div>
          <div className="layers-list">
            {importedModels.map((m) => (
              <div key={m.id} className="layer-item">
                <button
                  type="button"
                  className="dcc-icon-btn"
                  onClick={() => updateImportedModel(m.id, { visible: !m.visible })}
                >
                  {m.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>
                <span className="layer-name">{m.name}</span>
                <input
                  type="number"
                  step={0.25}
                  className="dcc-num"
                  value={m.scale}
                  onChange={(e) =>
                    updateImportedModel(m.id, { scale: Math.max(0.05, Number(e.target.value)) })
                  }
                  title="Scale"
                />
                <button
                  type="button"
                  className="dcc-icon-btn danger"
                  onClick={() => deleteImportedModel(m.id)}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'lights' && (
        <div className="dock-content">
          <div className="section-bar">
            <span>Point Lights ({pointLights.length})</span>
            <button type="button" className="dcc-icon-btn" onClick={addPointLight} title="Add Point Light">
              <Plus size={13} />
            </button>
          </div>

          <div className="btn-row-wrap">
            <button type="button" className="dcc-btn primary" onClick={bakeLightingToVertices}>
              <Sparkles size={12} />
              <span>Bake Vertex Light</span>
            </button>
            <button type="button" className="dcc-btn" onClick={clearBakedLighting}>
              <span>Clear Bake</span>
            </button>
          </div>

          <div className="lights-list">
            {pointLights.map((l) => (
              <div key={l.id} className="light-card">
                <div className="light-card-head">
                  <input
                    type="checkbox"
                    checked={l.enabled}
                    onChange={(e) => updatePointLight(l.id, { enabled: e.target.checked })}
                  />
                  <span className="light-name">{l.name}</span>
                  <input
                    type="color"
                    className="dcc-color"
                    value={l.color}
                    onChange={(e) => updatePointLight(l.id, { color: e.target.value })}
                  />
                  <button
                    type="button"
                    className="dcc-icon-btn danger"
                    onClick={() => deletePointLight(l.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="light-coords">
                  <label>
                    X
                    <input
                      type="number"
                      step={0.5}
                      value={l.x}
                      onChange={(e) => updatePointLight(l.id, { x: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Y
                    <input
                      type="number"
                      step={0.5}
                      value={l.y}
                      onChange={(e) => updatePointLight(l.id, { y: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Z
                    <input
                      type="number"
                      step={0.5}
                      value={l.z}
                      onChange={(e) => updatePointLight(l.id, { z: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Int
                    <input
                      type="number"
                      step={0.2}
                      min={0}
                      max={10}
                      value={l.intensity}
                      onChange={(e) =>
                        updatePointLight(l.id, { intensity: Number(e.target.value) })
                      }
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
