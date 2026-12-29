import { create } from 'zustand';
import type {
  CameraMode,
  ImportedModelItem,
  Layer,
  PlaneOrientation,
  PointLightItem,
  PrefabDefinition,
  PrefabInstance,
  ProjectFile,
  SceneEnvironment,
  TileInstance,
  TileRotation,
  TileSelectionRect,
  TilesetConfig,
  ToolMode,
  VertexOffsets,
} from '../types/editor';
import { applyAutoTilingAt, type AutoTileRule } from '../utils/autoTiler';
import {
  createStarterScene,
  createStarterTileset,
  createTilesetPreset,
  type TilesetPresetId,
} from '../utils/starterAssets';
import {
  createCyberLabMap,
  createGrandDungeonMap,
  createGrandSewerMap,
  createHauntedCabinMap,
  createMistySwampMap,
  type ShowcaseMapData,
} from '../utils/showcaseMaps';
import { buildCubeTiles, buildWedgeTiles } from '../utils/primitives';
import { bakeVertexLighting } from '../utils/lightingBaker';

const MAX_HISTORY = 80;
const AUTOSAVE_KEY = 'tilecraft3d_autosave_v4';

export interface EditorState {
  projectName: string;
  gridSize: number;
  tileset: TilesetConfig;
  layers: Layer[];
  activeLayerId: string;
  tiles: TileInstance[];
  pointLights: PointLightItem[];
  prefabs: PrefabDefinition[];
  prefabInstances: PrefabInstance[];
  activePrefabId: string | null;
  importedModels: ImportedModelItem[];

  // History
  history: TileInstance[][];
  historyIndex: number;

  // Tool & Multi-tile Brush
  tool: ToolMode;
  plane: PlaneOrientation;
  planeOffset: number;
  tileSelection: TileSelectionRect;
  brushRotation: TileRotation;
  brushFlipX: boolean;
  brushFlipY: boolean;
  brushDoubleSided: boolean;
  brushTint: string;
  brushAnimFrames: number;
  brushAnimFps: number;
  liveMirrorX: boolean;
  liveMirrorZ: boolean;
  autoTileEnabled: boolean;
  autoTileRule: AutoTileRule;

  // Multi-Selection in 3D
  selectedTileIds: string[];

  // Viewport & Environment
  cameraMode: CameraMode;
  cameraPresetTrigger: { preset: 'persp' | 'top' | 'front' | 'side'; seq: number } | null;
  showGrid: boolean;
  showGizmos: boolean;
  environment: SceneEnvironment;

  // Actions
  setTool: (tool: ToolMode) => void;
  setPlane: (plane: PlaneOrientation) => void;
  setPlaneOffset: (offset: number) => void;
  stepPlaneOffset: (delta: number) => void;
  setTileSelection: (rect: TileSelectionRect) => void;
  rotateBrush: () => void;
  toggleFlipX: () => void;
  toggleFlipY: () => void;
  toggleDoubleSided: () => void;
  setBrushTint: (tint: string) => void;
  setBrushAnim: (frames: number, fps: number) => void;
  toggleLiveMirrorX: () => void;
  toggleLiveMirrorZ: () => void;
  toggleAutoTile: () => void;
  setAutoTileRule: (rule: AutoTileRule) => void;
  setCameraMode: (mode: CameraMode) => void;
  triggerCameraPreset: (preset: 'persp' | 'top' | 'front' | 'side') => void;
  toggleGrid: () => void;
  toggleGizmos: () => void;
  updateEnvironment: (patch: Partial<SceneEnvironment>) => void;

  // Selection & Mesh Operations
  setSelectedTileIds: (ids: string[]) => void;
  toggleSelectTileId: (id: string) => void;
  selectLayerTiles: (layerId: string) => void;
  nudgeSelectedTiles: (dx: number, dy: number, dz: number) => void;
  duplicateSelectedTiles: () => void;
  deleteSelectedTiles: () => void;
  rotateSelectedTiles: () => void;
  invertNormalSelected: () => void;
  mirrorSelected: (axis: 'x' | 'z') => void;
  splitSelectedTile: () => void;

  // Scene mutations
  placeTileStamp: (x: number, y: number, z: number, overridePlane?: PlaneOrientation) => void;
  placeCube: (x: number, y: number, z: number) => void;
  placeWedge: (x: number, y: number, z: number) => void;
  eraseTileById: (id: string) => void;
  pickTileById: (id: string) => void;
  floodFill: (startX: number, startY: number, startZ: number) => void;
  adjustVertexOffset: (tileId: string, cornerIdx: 0 | 1 | 2 | 3, delta: number) => void;
  resetVertexOffsets: (tileId: string) => void;
  updateTileProps: (tileId: string, patch: Partial<TileInstance>) => void;

  // Point Lights & Baking
  addPointLight: () => void;
  updatePointLight: (id: string, patch: Partial<PointLightItem>) => void;
  deletePointLight: (id: string) => void;
  bakeLightingToVertices: () => void;
  clearBakedLighting: () => void;

  // Prefabs & Instances
  setActivePrefabId: (id: string | null) => void;
  createPrefabFromSelection: (name: string) => void;
  updatePrefabFromSelection: (prefabId: string) => void;
  placePrefabInstance: (x: number, y: number, z: number) => void;
  deletePrefab: (prefabId: string) => void;
  deletePrefabInstance: (instId: string) => void;

  // Imported 3D Models
  addImportedModel: (model: ImportedModelItem) => void;
  updateImportedModel: (id: string, patch: Partial<ImportedModelItem>) => void;
  deleteImportedModel: (id: string) => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;

  // Layer actions
  setActiveLayer: (id: string) => void;
  addLayer: () => void;
  toggleLayerVisible: (id: string) => void;
  toggleLayerLocked: (id: string) => void;
  renameLayer: (id: string, name: string) => void;
  deleteLayer: (id: string) => void;

  // Project, Paint & Templates
  setTileset: (tileset: TilesetConfig) => void;
  loadTilesetPreset: (preset: TilesetPresetId) => void;
  updateTilesetDataUrl: (dataUrl: string) => void;
  setProjectName: (name: string) => void;
  loadProject: (project: ProjectFile) => void;
  importExternalTiles: (newTiles: TileInstance[], layerName: string) => void;
  clearScene: () => void;
  loadSewerTemplate: () => void;
  loadCabinTemplate: () => void;
  loadSwampTemplate: () => void;
  loadDungeonTemplate: () => void;
  loadSciFiTemplate: () => void;
  loadVillageTemplate: () => void;
}

const defaultEnv: SceneEnvironment = {
  bgColor: '#1b1d22',
  ambientIntensity: 0.7,
  sunIntensity: 0.85,
  shadows: true,
  fog: false,
  shading: 'lit',
};

function makeId(prefix = 't'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function pushHistory(
  history: TileInstance[][],
  historyIndex: number,
  nextTiles: TileInstance[]
): { history: TileInstance[][]; historyIndex: number } {
  const sliced = history.slice(0, historyIndex + 1);
  const next = [...sliced, nextTiles];
  if (next.length > MAX_HISTORY) next.shift();
  return { history: next, historyIndex: next.length - 1 };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectFile;
      if (parsed?.version === 1 && Array.isArray(parsed.tiles) && parsed.layers?.length) {
        return {
          projectName: parsed.name || 'dungeon-scene',
          tileset: parsed.tileset,
          layers: parsed.layers,
          activeLayerId: parsed.layers[0].id,
          tiles: parsed.tiles,
          pointLights: parsed.pointLights || [],
          environment: parsed.environment || defaultEnv,
        };
      }
    }
  } catch {
    // ignore
  }
  const sewer = createGrandSewerMap();
  return {
    projectName: sewer.name,
    tileset: sewer.tileset,
    layers: sewer.layers,
    activeLayerId: sewer.layers[1].id,
    tiles: sewer.tiles,
    pointLights: sewer.pointLights,
    environment: { ...defaultEnv, bgColor: sewer.bgColor, fog: sewer.fog },
  };
}

const initial = loadInitialState();

function persistAutosave(state: EditorState) {
  try {
    const payload: ProjectFile = {
      version: 1,
      name: state.projectName,
      gridSize: state.gridSize,
      tileset: state.tileset,
      layers: state.layers,
      tiles: state.tiles,
      pointLights: state.pointLights,
      environment: state.environment,
    };
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

const defaultPrefabs: PrefabDefinition[] = [
  {
    id: 'prefab-lantern-pillar',
    name: 'Lantern Pillar',
    tiles: [
      { x: 0, y: 0, z: 0, plane: 'xy', tileX: 0, tileY: 0, rotation: 0, flipX: false, flipY: false, doubleSided: true, vertexOffsets: [0, 0, 0, 0], tint: '#ffffff' },
      { x: 0, y: 1, z: 0, plane: 'xy', tileX: 6, tileY: 0, rotation: 0, flipX: false, flipY: false, doubleSided: true, vertexOffsets: [0, 0, 0, 0], tint: '#ffffff' },
    ],
  },
];

export const useEditorStore = create<EditorState>((set, get) => {
  const applyShowcaseMap = (map: ShowcaseMapData) => {
    set({
      projectName: map.name,
      tileset: map.tileset,
      layers: map.layers,
      activeLayerId: map.layers[1]?.id || map.layers[0].id,
      tiles: map.tiles,
      pointLights: map.pointLights,
      environment: { ...defaultEnv, bgColor: map.bgColor, fog: map.fog },
      history: [map.tiles],
      historyIndex: 0,
      selectedTileIds: [],
      plane: 'xz',
      planeOffset: 0,
    });
    persistAutosave(get());
  };

  return {
  projectName: initial.projectName,
  gridSize: 1,
  tileset: initial.tileset,
  layers: initial.layers,
  activeLayerId: initial.activeLayerId,
  tiles: initial.tiles,
  pointLights: initial.pointLights,
  prefabs: defaultPrefabs,
  prefabInstances: [],
  activePrefabId: defaultPrefabs[0].id,
  importedModels: [],

  history: [initial.tiles],
  historyIndex: 0,

  tool: 'draw',
  plane: 'xz',
  planeOffset: 0,
  tileSelection: { x: 4, y: 0, w: 1, h: 1 },
  brushRotation: 0,
  brushFlipX: false,
  brushFlipY: false,
  brushDoubleSided: true,
  brushTint: '#ffffff',
  brushAnimFrames: 1,
  brushAnimFps: 4,
  liveMirrorX: false,
  liveMirrorZ: false,
  autoTileEnabled: false,
  autoTileRule: {
    centerTile: { x: 4, y: 0 },
    edgeTile: { x: 1, y: 0 },
    cornerTile: { x: 2, y: 0 },
  },

  selectedTileIds: [],

  cameraMode: 'perspective',
  cameraPresetTrigger: null,
  showGrid: true,
  showGizmos: true,
  environment: initial.environment,

  setTool: (tool) => set({ tool }),
  setPlane: (plane) => set({ plane, planeOffset: 0 }),
  setPlaneOffset: (planeOffset) => set({ planeOffset }),
  stepPlaneOffset: (delta) => set((s) => ({ planeOffset: s.planeOffset + delta })),
  setTileSelection: (tileSelection) => set({ tileSelection }),
  rotateBrush: () =>
    set((s) => ({ brushRotation: (((s.brushRotation + 90) % 360) as TileRotation) })),
  toggleFlipX: () => set((s) => ({ brushFlipX: !s.brushFlipX })),
  toggleFlipY: () => set((s) => ({ brushFlipY: !s.brushFlipY })),
  toggleDoubleSided: () => set((s) => ({ brushDoubleSided: !s.brushDoubleSided })),
  setBrushTint: (brushTint) => set({ brushTint }),
  setBrushAnim: (brushAnimFrames, brushAnimFps) => set({ brushAnimFrames, brushAnimFps }),
  toggleLiveMirrorX: () => set((s) => ({ liveMirrorX: !s.liveMirrorX })),
  toggleLiveMirrorZ: () => set((s) => ({ liveMirrorZ: !s.liveMirrorZ })),
  toggleAutoTile: () => set((s) => ({ autoTileEnabled: !s.autoTileEnabled })),
  setAutoTileRule: (autoTileRule) => set({ autoTileRule }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  triggerCameraPreset: (preset) =>
    set((s) => ({
      cameraPresetTrigger: { preset, seq: (s.cameraPresetTrigger?.seq ?? 0) + 1 },
      cameraMode: preset === 'persp' ? 'perspective' : 'orthographic',
    })),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleGizmos: () => set((s) => ({ showGizmos: !s.showGizmos })),
  updateEnvironment: (patch) =>
    set((s) => {
      const next = { ...s, environment: { ...s.environment, ...patch } };
      persistAutosave(next);
      return { environment: next.environment };
    }),

  setSelectedTileIds: (selectedTileIds) => set({ selectedTileIds }),
  toggleSelectTileId: (id) =>
    set((s) => ({
      selectedTileIds: s.selectedTileIds.includes(id)
        ? s.selectedTileIds.filter((x) => x !== id)
        : [...s.selectedTileIds, id],
    })),
  selectLayerTiles: (layerId) =>
    set((s) => ({
      selectedTileIds: s.tiles.filter((t) => t.layerId === layerId).map((t) => t.id),
      tool: 'select',
    })),

  nudgeSelectedTiles: (dx, dy, dz) => {
    const s = get();
    if (s.selectedTileIds.length === 0) return;
    const sel = new Set(s.selectedTileIds);
    const nextTiles = s.tiles.map((t) =>
      sel.has(t.id) ? { ...t, x: t.x + dx, y: t.y + dy, z: t.z + dz } : t
    );
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, ...h });
    persistAutosave(get());
  },

  duplicateSelectedTiles: () => {
    const s = get();
    if (s.selectedTileIds.length === 0) return;
    const sel = new Set(s.selectedTileIds);
    const clones = s.tiles
      .filter((t) => sel.has(t.id))
      .map((t) => ({ ...t, id: makeId(), y: t.y + 1 }));
    const nextTiles = [...s.tiles, ...clones];
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, selectedTileIds: clones.map((c) => c.id), ...h });
    persistAutosave(get());
  },

  deleteSelectedTiles: () => {
    const s = get();
    if (s.selectedTileIds.length === 0) return;
    const sel = new Set(s.selectedTileIds);
    const nextTiles = s.tiles.filter((t) => !sel.has(t.id));
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, selectedTileIds: [], ...h });
    persistAutosave(get());
  },

  rotateSelectedTiles: () => {
    const s = get();
    if (s.selectedTileIds.length === 0) return;
    const sel = new Set(s.selectedTileIds);
    const nextTiles = s.tiles.map((t) =>
      sel.has(t.id) ? { ...t, rotation: (((t.rotation + 90) % 360) as TileRotation) } : t
    );
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, ...h });
    persistAutosave(get());
  },

  invertNormalSelected: () => {
    const s = get();
    if (s.selectedTileIds.length === 0) return;
    const sel = new Set(s.selectedTileIds);
    const nextTiles = s.tiles.map((t) =>
      sel.has(t.id) ? { ...t, invertNormal: !t.invertNormal } : t
    );
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, ...h });
    persistAutosave(get());
  },

  mirrorSelected: (axis) => {
    const s = get();
    if (s.selectedTileIds.length === 0) return;
    const sel = new Set(s.selectedTileIds);
    const clones = s.tiles
      .filter((t) => sel.has(t.id))
      .map((t) => {
        const size = t.scale ?? 1;
        return {
          ...t,
          id: makeId(),
          x: axis === 'x' ? -t.x - size : t.x,
          z: axis === 'z' ? -t.z - size : t.z,
          flipX: axis === 'x' ? !t.flipX : t.flipX,
          flipY: axis === 'z' ? !t.flipY : t.flipY,
        };
      });
    const nextTiles = [...s.tiles, ...clones];
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, selectedTileIds: clones.map((c) => c.id), ...h });
    persistAutosave(get());
  },

  splitSelectedTile: () => {
    const s = get();
    if (s.selectedTileIds.length !== 1) return;
    const target = s.tiles.find((t) => t.id === s.selectedTileIds[0]);
    if (!target) return;
    const curScale = target.scale ?? 1;
    const half = curScale / 2;
    if (half < 0.25) return; // prevent infinite split

    const subTiles: TileInstance[] = [];
    const offsets: [number, number][] = [
      [0, 0],
      [half, 0],
      [0, half],
      [half, half],
    ];

    for (const [da, db] of offsets) {
      let sx = target.x;
      let sy = target.y;
      let sz = target.z;
      if (target.plane === 'xz') {
        sx += da;
        sz += db;
      } else if (target.plane === 'xy') {
        sx += da;
        sy += db;
      } else {
        sz += da;
        sy += db;
      }
      subTiles.push({
        ...target,
        id: makeId(),
        x: sx,
        y: sy,
        z: sz,
        scale: half,
      });
    }

    const nextTiles = [...s.tiles.filter((t) => t.id !== target.id), ...subTiles];
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, selectedTileIds: subTiles.map((t) => t.id), ...h });
    persistAutosave(get());
  },

  placeTileStamp: (x, y, z, overridePlane) => {
    const s = get();
    const activeLayer = s.layers.find((l) => l.id === s.activeLayerId);
    if (!activeLayer || activeLayer.locked) return;

    const targetPlane = overridePlane || s.plane;
    const { w, h: selH, x: baseTx, y: baseTy } = s.tileSelection;
    let nextTiles = [...s.tiles];
    const placedIds: string[] = [];
    const placedFloorCoords: [number, number][] = [];

    const insertSingle = (
      tx: number,
      ty: number,
      tz: number,
      tileX: number,
      tileY: number,
      flipX: boolean,
      flipY: boolean
    ) => {
      const existingIdx = nextTiles.findIndex(
        (t) =>
          t.layerId === s.activeLayerId &&
          t.plane === targetPlane &&
          (t.scale ?? 1) === 1 &&
          Math.abs(t.x - tx) < 0.01 &&
          Math.abs(t.y - ty) < 0.01 &&
          Math.abs(t.z - tz) < 0.01
      );

      const newTile: TileInstance = {
        id: existingIdx >= 0 ? nextTiles[existingIdx].id : makeId(),
        layerId: s.activeLayerId,
        x: tx,
        y: ty,
        z: tz,
        plane: targetPlane,
        tileX,
        tileY,
        rotation: s.brushRotation,
        flipX,
        flipY,
        doubleSided: s.brushDoubleSided,
        vertexOffsets: existingIdx >= 0 ? nextTiles[existingIdx].vertexOffsets : [0, 0, 0, 0],
        tint: s.brushTint,
        animFrames: s.brushAnimFrames > 1 ? s.brushAnimFrames : undefined,
        animFps: s.brushAnimFrames > 1 ? s.brushAnimFps : undefined,
      };

      placedIds.push(newTile.id);
      if (targetPlane === 'xz') placedFloorCoords.push([Math.round(tx), Math.round(tz)]);
      if (existingIdx >= 0) nextTiles[existingIdx] = newTile;
      else nextTiles.push(newTile);
    };

    for (let dy = 0; dy < selH; dy++) {
      for (let dx = 0; dx < w; dx++) {
        let tx = x;
        let ty = y;
        let tz = z;
        if (targetPlane === 'xz') {
          tx = x + dx;
          tz = z + dy;
        } else if (targetPlane === 'xy') {
          tx = x + dx;
          ty = y + (selH - 1 - dy);
        } else {
          tz = z + dx;
          ty = y + (selH - 1 - dy);
        }

        const tileX = Math.min(s.tileset.cols - 1, baseTx + dx);
        const tileY = Math.min(s.tileset.rows - 1, baseTy + dy);
        insertSingle(tx, ty, tz, tileX, tileY, s.brushFlipX, s.brushFlipY);

        if (s.liveMirrorX) {
          const mx = targetPlane === 'yz' ? -tx : -tx - 1;
          insertSingle(mx, ty, tz, tileX, tileY, !s.brushFlipX, s.brushFlipY);
        }
        if (s.liveMirrorZ) {
          const mz = targetPlane === 'xy' ? -tz : -tz - 1;
          insertSingle(tx, ty, mz, tileX, tileY, s.brushFlipX, !s.brushFlipY);
        }
        if (s.liveMirrorX && s.liveMirrorZ) {
          const mx = targetPlane === 'yz' ? -tx : -tx - 1;
          const mz = targetPlane === 'xy' ? -tz : -tz - 1;
          insertSingle(mx, ty, mz, tileX, tileY, !s.brushFlipX, !s.brushFlipY);
        }
      }
    }

    if (s.autoTileEnabled && targetPlane === 'xz' && placedFloorCoords.length > 0) {
      nextTiles = applyAutoTilingAt(nextTiles, s.activeLayerId, y, placedFloorCoords, s.autoTileRule);
    }

    const hist = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, selectedTileIds: placedIds, ...hist });
    persistAutosave(get());
  },

  placeCube: (x, y, z) => {
    const s = get();
    const activeLayer = s.layers.find((l) => l.id === s.activeLayerId);
    if (!activeLayer || activeLayer.locked) return;

    const origins: [number, number, number][] = [[x, y, z]];
    if (s.liveMirrorX) origins.push([-x - 1, y, z]);
    if (s.liveMirrorZ) origins.push([x, y, -z - 1]);
    if (s.liveMirrorX && s.liveMirrorZ) origins.push([-x - 1, y, -z - 1]);

    const added: TileInstance[] = [];
    for (const [ox, oy, oz] of origins) {
      added.push(
        ...buildCubeTiles(
          s.activeLayerId,
          ox,
          oy,
          oz,
          s.tileSelection.x,
          s.tileSelection.y,
          s.brushRotation,
          s.brushFlipX,
          s.brushFlipY,
          s.brushTint
        )
      );
    }
    const nextTiles = [...s.tiles, ...added];
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, selectedTileIds: added.map((t) => t.id), ...h });
    persistAutosave(get());
  },

  placeWedge: (x, y, z) => {
    const s = get();
    const activeLayer = s.layers.find((l) => l.id === s.activeLayerId);
    if (!activeLayer || activeLayer.locked) return;

    const origins: [number, number, number][] = [[x, y, z]];
    if (s.liveMirrorX) origins.push([-x - 1, y, z]);
    if (s.liveMirrorZ) origins.push([x, y, -z - 1]);
    if (s.liveMirrorX && s.liveMirrorZ) origins.push([-x - 1, y, -z - 1]);

    const added: TileInstance[] = [];
    for (const [ox, oy, oz] of origins) {
      added.push(
        ...buildWedgeTiles(
          s.activeLayerId,
          ox,
          oy,
          oz,
          s.tileSelection.x,
          s.tileSelection.y,
          s.brushRotation,
          s.brushFlipX,
          s.brushFlipY,
          s.brushTint
        )
      );
    }
    const nextTiles = [...s.tiles, ...added];
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, selectedTileIds: added.map((t) => t.id), ...h });
    persistAutosave(get());
  },

  eraseTileById: (id) => {
    const s = get();
    const target = s.tiles.find((t) => t.id === id);
    if (!target) return;
    const layer = s.layers.find((l) => l.id === target.layerId);
    if (layer?.locked) return;

    const nextTiles = s.tiles.filter((t) => t.id !== id);
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({
      tiles: nextTiles,
      selectedTileIds: s.selectedTileIds.filter((x) => x !== id),
      ...h,
    });
    persistAutosave(get());
  },

  pickTileById: (id) => {
    const s = get();
    const target = s.tiles.find((t) => t.id === id);
    if (!target) return;
    set({
      tileSelection: { x: target.tileX, y: target.tileY, w: 1, h: 1 },
      brushRotation: target.rotation,
      brushFlipX: target.flipX,
      brushFlipY: target.flipY,
      brushDoubleSided: target.doubleSided,
      brushTint: target.tint,
      selectedTileIds: [target.id],
      tool: 'draw',
    });
  },

  floodFill: (startX, startY, startZ) => {
    const s = get();
    const activeLayer = s.layers.find((l) => l.id === s.activeLayerId);
    if (!activeLayer || activeLayer.locked) return;

    const BOUND = 10;
    const key = (a: number, b: number) => `${a},${b}`;
    const to2D = (x: number, y: number, z: number): [number, number] =>
      s.plane === 'xz' ? [x, z] : s.plane === 'xy' ? [x, y] : [z, y];
    const to3D = (u: number, v: number): [number, number, number] =>
      s.plane === 'xz'
        ? [u, s.planeOffset, v]
        : s.plane === 'xy'
        ? [u, v, s.planeOffset]
        : [s.planeOffset, v, u];

    const existingMap = new Map<string, TileInstance>();
    for (const t of s.tiles) {
      if (t.layerId !== s.activeLayerId || t.plane !== s.plane) continue;
      const onOffset =
        (s.plane === 'xz' && Math.abs(t.y - s.planeOffset) < 0.01) ||
        (s.plane === 'xy' && Math.abs(t.z - s.planeOffset) < 0.01) ||
        (s.plane === 'yz' && Math.abs(t.x - s.planeOffset) < 0.01);
      if (!onOffset) continue;
      const [u, v] = to2D(t.x, t.y, t.z);
      existingMap.set(key(u, v), t);
    }

    const [su, sv] = to2D(startX, startY, startZ);
    const seedTile = existingMap.get(key(su, sv));
    const seedSignature = seedTile ? `${seedTile.tileX},${seedTile.tileY}` : 'EMPTY';
    const targetSignature = `${s.tileSelection.x},${s.tileSelection.y}`;
    if (seedSignature === targetSignature) return;

    const visited = new Set<string>();
    const queue: [number, number][] = [[su, sv]];
    const replacements = new Map<string, TileInstance>();

    while (queue.length > 0 && replacements.size < 256) {
      const [u, v] = queue.shift()!;
      const k = key(u, v);
      if (visited.has(k)) continue;
      visited.add(k);
      if (Math.abs(u) > BOUND || Math.abs(v) > BOUND) continue;

      const cur = existingMap.get(k);
      const curSig = cur ? `${cur.tileX},${cur.tileY}` : 'EMPTY';
      if (curSig !== seedSignature) continue;

      const [tx, ty, tz] = to3D(u, v);
      replacements.set(k, {
        id: cur ? cur.id : makeId(),
        layerId: s.activeLayerId,
        x: tx,
        y: ty,
        z: tz,
        plane: s.plane,
        tileX: s.tileSelection.x,
        tileY: s.tileSelection.y,
        rotation: s.brushRotation,
        flipX: s.brushFlipX,
        flipY: s.brushFlipY,
        doubleSided: s.brushDoubleSided,
        vertexOffsets: cur ? cur.vertexOffsets : [0, 0, 0, 0],
        tint: s.brushTint,
      });

      queue.push([u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]);
    }

    if (replacements.size === 0) return;

    const replacedIds = new Set(Array.from(replacements.values()).map((r) => r.id));
    const nextTiles = [
      ...s.tiles.filter((t) => !replacedIds.has(t.id)),
      ...Array.from(replacements.values()),
    ];
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, ...h });
    persistAutosave(get());
  },

  adjustVertexOffset: (tileId, cornerIdx, delta) => {
    const s = get();
    const nextTiles = s.tiles.map((t) => {
      if (t.id !== tileId) return t;
      const nextOffsets: VertexOffsets = [...t.vertexOffsets] as VertexOffsets;
      nextOffsets[cornerIdx] = Math.round((nextOffsets[cornerIdx] + delta) * 100) / 100;
      return { ...t, vertexOffsets: nextOffsets };
    });
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, ...h });
    persistAutosave(get());
  },

  resetVertexOffsets: (tileId) => {
    const s = get();
    const nextTiles = s.tiles.map((t) =>
      t.id === tileId ? { ...t, vertexOffsets: [0, 0, 0, 0] as VertexOffsets } : t
    );
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, ...h });
    persistAutosave(get());
  },

  updateTileProps: (tileId, patch) => {
    const s = get();
    const nextTiles = s.tiles.map((t) => (t.id === tileId ? { ...t, ...patch } : t));
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({ tiles: nextTiles, ...h });
    persistAutosave(get());
  },

  addPointLight: () => {
    const s = get();
    const light: PointLightItem = {
      id: makeId('light'),
      name: `Light ${s.pointLights.length + 1}`,
      x: 0,
      y: 2.5,
      z: 0,
      color: '#ffaa44',
      intensity: 2.0,
      distance: 6,
      enabled: true,
    };
    set({ pointLights: [...s.pointLights, light] });
    persistAutosave(get());
  },

  updatePointLight: (id, patch) => {
    set((s) => ({
      pointLights: s.pointLights.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
    persistAutosave(get());
  },

  deletePointLight: (id) => {
    set((s) => ({
      pointLights: s.pointLights.filter((l) => l.id !== id),
    }));
    persistAutosave(get());
  },

  bakeLightingToVertices: () => {
    const s = get();
    const baked = bakeVertexLighting(s.tiles, s.pointLights, s.tileset);
    const h = pushHistory(s.history, s.historyIndex, baked);
    set({ tiles: baked, ...h });
    persistAutosave(get());
  },

  clearBakedLighting: () => {
    const s = get();
    const cleared = s.tiles.map((t) => ({ ...t, vertexColors: undefined }));
    const h = pushHistory(s.history, s.historyIndex, cleared);
    set({ tiles: cleared, ...h });
    persistAutosave(get());
  },

  setActivePrefabId: (activePrefabId) => set({ activePrefabId }),

  createPrefabFromSelection: (name) => {
    const s = get();
    if (s.selectedTileIds.length === 0) return;
    const sel = new Set(s.selectedTileIds);
    const picked = s.tiles.filter((t) => sel.has(t.id));
    if (picked.length === 0) return;

    const minX = Math.min(...picked.map((t) => t.x));
    const minY = Math.min(...picked.map((t) => t.y));
    const minZ = Math.min(...picked.map((t) => t.z));

    const prefab: PrefabDefinition = {
      id: makeId('prefab'),
      name: name || `Prefab ${s.prefabs.length + 1}`,
      tiles: picked.map(({ id: _id, layerId: _lid, ...rest }) => ({
        ...rest,
        x: rest.x - minX,
        y: rest.y - minY,
        z: rest.z - minZ,
      })),
    };
    set({ prefabs: [...s.prefabs, prefab], activePrefabId: prefab.id, tool: 'prefab' });
    persistAutosave(get());
  },

  updatePrefabFromSelection: (prefabId) => {
    const s = get();
    if (s.selectedTileIds.length === 0) return;
    const sel = new Set(s.selectedTileIds);
    const picked = s.tiles.filter((t) => sel.has(t.id));
    if (picked.length === 0) return;

    const minX = Math.min(...picked.map((t) => t.x));
    const minY = Math.min(...picked.map((t) => t.y));
    const minZ = Math.min(...picked.map((t) => t.z));

    const updatedTiles = picked.map(({ id: _id, layerId: _lid, ...rest }) => ({
      ...rest,
      x: rest.x - minX,
      y: rest.y - minY,
      z: rest.z - minZ,
    }));

    set({
      prefabs: s.prefabs.map((p) => (p.id === prefabId ? { ...p, tiles: updatedTiles } : p)),
    });
    persistAutosave(get());
  },

  placePrefabInstance: (x, y, z) => {
    const s = get();
    if (!s.activePrefabId) return;
    const inst: PrefabInstance = {
      id: makeId('inst'),
      prefabId: s.activePrefabId,
      x,
      y,
      z,
      rotationY: s.brushRotation,
    };
    set({ prefabInstances: [...s.prefabInstances, inst] });
    persistAutosave(get());
  },

  deletePrefab: (prefabId) => {
    set((s) => ({
      prefabs: s.prefabs.filter((p) => p.id !== prefabId),
      prefabInstances: s.prefabInstances.filter((i) => i.prefabId !== prefabId),
      activePrefabId: s.activePrefabId === prefabId ? null : s.activePrefabId,
    }));
    persistAutosave(get());
  },

  deletePrefabInstance: (instId) => {
    set((s) => ({
      prefabInstances: s.prefabInstances.filter((i) => i.id !== instId),
    }));
    persistAutosave(get());
  },

  addImportedModel: (model) => {
    set((s) => ({ importedModels: [...s.importedModels, model] }));
  },

  updateImportedModel: (id, patch) => {
    set((s) => ({
      importedModels: s.importedModels.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  },

  deleteImportedModel: (id) => {
    set((s) => ({
      importedModels: s.importedModels.filter((m) => m.id !== id),
    }));
  },

  undo: () => {
    const s = get();
    if (s.historyIndex <= 0) return;
    const nextIndex = s.historyIndex - 1;
    set({
      tiles: s.history[nextIndex],
      historyIndex: nextIndex,
      selectedTileIds: [],
    });
    persistAutosave(get());
  },

  redo: () => {
    const s = get();
    if (s.historyIndex >= s.history.length - 1) return;
    const nextIndex = s.historyIndex + 1;
    set({
      tiles: s.history[nextIndex],
      historyIndex: nextIndex,
      selectedTileIds: [],
    });
    persistAutosave(get());
  },

  setActiveLayer: (activeLayerId) => set({ activeLayerId }),

  addLayer: () =>
    set((s) => {
      const id = makeId('layer');
      const layer: Layer = {
        id,
        name: `Layer ${s.layers.length + 1}`,
        visible: true,
        locked: false,
      };
      return { layers: [...s.layers, layer], activeLayerId: id };
    }),

  toggleLayerVisible: (id) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)),
    })),

  toggleLayerLocked: (id) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
    })),

  renameLayer: (id, name) =>
    set((s) => ({
      layers: s.layers.map((l) => (l.id === id ? { ...l, name: name || l.name } : l)),
    })),

  deleteLayer: (id) =>
    set((s) => {
      if (s.layers.length <= 1) return s;
      const nextLayers = s.layers.filter((l) => l.id !== id);
      const nextTiles = s.tiles.filter((t) => t.layerId !== id);
      const h = pushHistory(s.history, s.historyIndex, nextTiles);
      return {
        layers: nextLayers,
        activeLayerId: s.activeLayerId === id ? nextLayers[0].id : s.activeLayerId,
        tiles: nextTiles,
        selectedTileIds: [],
        ...h,
      };
    }),

  setTileset: (tileset) => {
    set({ tileset, tileSelection: { x: 0, y: 0, w: 1, h: 1 } });
    persistAutosave(get());
  },

  loadTilesetPreset: (preset) => {
    const tileset = createTilesetPreset(preset);
    set({ tileset, tileSelection: { x: 0, y: 0, w: 1, h: 1 } });
    persistAutosave(get());
  },

  updateTilesetDataUrl: (dataUrl) => {
    set((s) => ({
      tileset: { ...s.tileset, dataUrl },
    }));
    persistAutosave(get());
  },

  setProjectName: (projectName) => set({ projectName }),

  loadProject: (project) => {
    set({
      projectName: project.name || 'untitled',
      gridSize: project.gridSize || 1,
      tileset: project.tileset,
      layers: project.layers,
      activeLayerId: project.layers[0]?.id || '',
      tiles: project.tiles,
      pointLights: project.pointLights || [],
      environment: project.environment || defaultEnv,
      history: [project.tiles],
      historyIndex: 0,
      selectedTileIds: [],
    });
    persistAutosave(get());
  },

  importExternalTiles: (newTiles, layerName) => {
    const s = get();
    const layerId = makeId('layer');
    const newLayer: Layer = { id: layerId, name: layerName, visible: true, locked: false };
    const stamped = newTiles.map((t) => ({ ...t, layerId }));
    const nextTiles = [...s.tiles, ...stamped];
    const h = pushHistory(s.history, s.historyIndex, nextTiles);
    set({
      layers: [...s.layers, newLayer],
      activeLayerId: layerId,
      tiles: nextTiles,
      selectedTileIds: stamped.map((t) => t.id),
      ...h,
    });
    persistAutosave(get());
  },

  clearScene: () => {
    const s = get();
    const h = pushHistory(s.history, s.historyIndex, []);
    set({ tiles: [], pointLights: [], selectedTileIds: [], ...h });
    persistAutosave(get());
  },

  loadSewerTemplate: () => {
    const map = createGrandSewerMap();
    applyShowcaseMap(map);
  },

  loadCabinTemplate: () => {
    const map = createHauntedCabinMap();
    applyShowcaseMap(map);
  },

  loadSwampTemplate: () => {
    const map = createMistySwampMap();
    applyShowcaseMap(map);
  },

  loadDungeonTemplate: () => {
    const map = createGrandDungeonMap();
    applyShowcaseMap(map);
  },

  loadSciFiTemplate: () => {
    const map = createCyberLabMap();
    applyShowcaseMap(map);
  },

  loadVillageTemplate: () => {
    const freshTileset = createStarterTileset();
    const village = createStarterScene();
    set({
      projectName: 'retro-village',
      tileset: freshTileset,
      layers: village.layers,
      activeLayerId: village.layers[1].id,
      tiles: village.tiles,
      pointLights: [],
      environment: defaultEnv,
      history: [village.tiles],
      historyIndex: 0,
      selectedTileIds: [],
      plane: 'xz',
      planeOffset: 0,
    });
    persistAutosave(get());
  },
  };
});
