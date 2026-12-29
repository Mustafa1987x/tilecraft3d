import React, { useRef } from 'react';
import {
  Undo2,
  Redo2,
  Grid3x3,
  Lightbulb,
  Download,
  Upload,
  Save,
  HelpCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import { exportProjectJSON, exportSceneToGLB, exportSceneToOBJ } from '../utils/exporters';
import { expandPrefabInstances } from '../utils/prefabUtils';
import type { PlaneOrientation, ProjectFile, ShadingMode } from '../types/editor';

interface TopBarProps {
  onOpenHelp: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenHelp }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const projectName = useEditorStore((s) => s.projectName);
  const setProjectName = useEditorStore((s) => s.setProjectName);
  const historyIndex = useEditorStore((s) => s.historyIndex);
  const historyLength = useEditorStore((s) => s.history.length);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  const plane = useEditorStore((s) => s.plane);
  const setPlane = useEditorStore((s) => s.setPlane);
  const planeOffset = useEditorStore((s) => s.planeOffset);
  const stepPlaneOffset = useEditorStore((s) => s.stepPlaneOffset);

  const showGrid = useEditorStore((s) => s.showGrid);
  const toggleGrid = useEditorStore((s) => s.toggleGrid);
  const showGizmos = useEditorStore((s) => s.showGizmos);
  const toggleGizmos = useEditorStore((s) => s.toggleGizmos);
  const liveMirrorX = useEditorStore((s) => s.liveMirrorX);
  const toggleLiveMirrorX = useEditorStore((s) => s.toggleLiveMirrorX);
  const liveMirrorZ = useEditorStore((s) => s.liveMirrorZ);
  const toggleLiveMirrorZ = useEditorStore((s) => s.toggleLiveMirrorZ);
  const autoTileEnabled = useEditorStore((s) => s.autoTileEnabled);
  const toggleAutoTile = useEditorStore((s) => s.toggleAutoTile);
  const environment = useEditorStore((s) => s.environment);
  const updateEnvironment = useEditorStore((s) => s.updateEnvironment);

  const tiles = useEditorStore((s) => s.tiles);
  const layers = useEditorStore((s) => s.layers);
  const activeLayerId = useEditorStore((s) => s.activeLayerId);
  const tileset = useEditorStore((s) => s.tileset);
  const pointLights = useEditorStore((s) => s.pointLights);
  const prefabs = useEditorStore((s) => s.prefabs);
  const prefabInstances = useEditorStore((s) => s.prefabInstances);
  const gridSize = useEditorStore((s) => s.gridSize);
  const loadProject = useEditorStore((s) => s.loadProject);
  const clearScene = useEditorStore((s) => s.clearScene);
  const loadSewerTemplate = useEditorStore((s) => s.loadSewerTemplate);
  const loadDungeonTemplate = useEditorStore((s) => s.loadDungeonTemplate);
  const loadSciFiTemplate = useEditorStore((s) => s.loadSciFiTemplate);
  const loadVillageTemplate = useEditorStore((s) => s.loadVillageTemplate);

  const handleLoadProject = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProjectFile;
        if (parsed && parsed.version === 1 && Array.isArray(parsed.tiles)) {
          loadProject(parsed);
        } else {
          alert('Invalid .tile3d.json project file.');
        }
      } catch {
        alert('Could not parse project JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const planes: { id: PlaneOrientation; label: string }[] = [
    { id: 'xz', label: 'XZ' },
    { id: 'xy', label: 'XY' },
    { id: 'yz', label: 'YZ' },
  ];

  const shadings: { id: ShadingMode; label: string }[] = [
    { id: 'lit', label: 'Lit' },
    { id: 'unlit', label: 'Unlit' },
    { id: 'wireframe', label: 'Wire' },
  ];

  return (
    <header className="topbar">
      <div className="topbar-group">
        <span className="app-title">TileCraft 3D</span>
        <input
          type="text"
          className="project-input"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          aria-label="Project name"
        />
        <select
          className="dcc-select"
          value=""
          onChange={(e) => {
            if (e.target.value === 'sewer') loadSewerTemplate();
            else if (e.target.value === 'dungeon') loadDungeonTemplate();
            else if (e.target.value === 'scifi') loadSciFiTemplate();
            else if (e.target.value === 'village') loadVillageTemplate();
            else if (e.target.value === 'clear') clearScene();
          }}
          aria-label="Scene templates"
        >
          <option value="" disabled>
            Templates...
          </option>
          <option value="sewer">1. Deep Sewer Junction</option>
          <option value="dungeon">2. Grand Dungeon Keep</option>
          <option value="scifi">3. Cyber Lab Reactor</option>
          <option value="village">4. Retro Village</option>
          <option value="clear">Empty Grid</option>
        </select>
      </div>

      <div className="topbar-group">
        <button
          type="button"
          className="dcc-icon-btn"
          onClick={undo}
          disabled={historyIndex <= 0}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 size={14} />
        </button>
        <button
          type="button"
          className="dcc-icon-btn"
          onClick={redo}
          disabled={historyIndex >= historyLength - 1}
          title="Redo (Ctrl+Y)"
        >
          <Redo2 size={14} />
        </button>

        <span className="sep" />

        <div className="seg-group" role="group" aria-label="Plane">
          {planes.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`seg-item ${plane === p.id ? 'active' : ''}`}
              onClick={() => setPlane(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="offset-box" title="Plane Offset (Q / E)">
          <button type="button" className="dcc-icon-btn" onClick={() => stepPlaneOffset(-0.5)}>
            <ChevronDown size={13} />
          </button>
          <span className="offset-num">{planeOffset.toFixed(1)}</span>
          <button type="button" className="dcc-icon-btn" onClick={() => stepPlaneOffset(0.5)}>
            <ChevronUp size={13} />
          </button>
        </div>

        <span className="sep" />

        <div className="seg-group" role="group" aria-label="Shading">
          {shadings.map((sh) => (
            <button
              key={sh.id}
              type="button"
              className={`seg-item ${environment.shading === sh.id ? 'active' : ''}`}
              onClick={() => updateEnvironment({ shading: sh.id })}
            >
              {sh.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`dcc-icon-btn ${showGrid ? 'active' : ''}`}
          onClick={toggleGrid}
          title="Toggle Grid"
        >
          <Grid3x3 size={14} />
        </button>

        <button
          type="button"
          className={`dcc-icon-btn ${showGizmos ? 'active' : ''}`}
          onClick={toggleGizmos}
          title="Toggle Light Gizmos"
        >
          <Lightbulb size={14} />
        </button>

        <span className="sep" />

        <button
          type="button"
          className={`dcc-btn ${liveMirrorX ? 'active' : ''}`}
          onClick={toggleLiveMirrorX}
          title="Live Mirror across X=0"
        >
          MX
        </button>
        <button
          type="button"
          className={`dcc-btn ${liveMirrorZ ? 'active' : ''}`}
          onClick={toggleLiveMirrorZ}
          title="Live Mirror across Z=0"
        >
          MZ
        </button>
        <button
          type="button"
          className={`dcc-btn ${autoTileEnabled ? 'active' : ''}`}
          onClick={toggleAutoTile}
          title="Auto-Tile Floor Edges"
        >
          Auto
        </button>
      </div>

      <div className="topbar-group">
        <button
          type="button"
          className="dcc-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Open .tile3d.json"
        >
          <Upload size={13} />
          <span>Open</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.tile3d.json"
          hidden
          onChange={handleLoadProject}
        />

        <button
          type="button"
          className="dcc-btn"
          onClick={() =>
            exportProjectJSON({
              version: 1,
              name: projectName,
              gridSize,
              tileset,
              layers,
              tiles,
              pointLights,
              environment,
            })
          }
          title="Save .tile3d.json"
        >
          <Save size={13} />
          <span>Save</span>
        </button>

        <button
          type="button"
          className="dcc-btn primary"
          onClick={() =>
            exportSceneToGLB(
              projectName,
              [...tiles, ...expandPrefabInstances(prefabInstances, prefabs, activeLayerId)],
              layers,
              tileset,
              gridSize
            )
          }
          title="Export .glb (Godot / Unity / Blender)"
        >
          <Download size={13} />
          <span>GLB</span>
        </button>

        <button
          type="button"
          className="dcc-btn"
          onClick={() =>
            exportSceneToOBJ(
              projectName,
              [...tiles, ...expandPrefabInstances(prefabInstances, prefabs, activeLayerId)],
              layers,
              tileset,
              gridSize
            )
          }
          title="Export .obj"
        >
          <span>OBJ</span>
        </button>

        <button type="button" className="dcc-btn" onClick={onOpenHelp} title="Görsel Rehber & Kısayollar (?)">
          <HelpCircle size={13} />
          <span>Rehber</span>
        </button>
      </div>
    </header>
  );
};
