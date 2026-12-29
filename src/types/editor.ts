export type PlaneOrientation = 'xz' | 'xy' | 'yz';

export type ToolMode =
  | 'draw'
  | 'sticky'
  | 'prefab'
  | 'cube'
  | 'wedge'
  | 'erase'
  | 'eyedropper'
  | 'vertex'
  | 'select'
  | 'fill';

export type TileRotation = 0 | 90 | 180 | 270;

export type CameraMode = 'perspective' | 'orthographic';

export type ShadingMode = 'lit' | 'unlit' | 'wireframe';

/**
 * Corner offsets along the tile's local normal axis:
 * [topLeft, topRight, bottomRight, bottomLeft]
 */
export type VertexOffsets = [number, number, number, number];

export interface TileSelectionRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TileInstance {
  id: string;
  layerId: string;
  x: number;
  y: number;
  z: number;
  /** Size of tile in grid units (1 = standard, 0.5 = after split) */
  scale?: number;
  plane: PlaneOrientation;
  tileX: number;
  tileY: number;
  rotation: TileRotation;
  flipX: boolean;
  flipY: boolean;
  doubleSided: boolean;
  invertNormal?: boolean;
  vertexOffsets: VertexOffsets;
  /** Optional full 3D per-corner offsets [dx, dy, dz] for gables, organic trees, etc. */
  cornerOffsets3D?: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number]
  ];
  tint: string;
  /** Optional per-corner vertex colors [TL, TR, BR, BL] from lighting bake */
  vertexColors?: [string, string, string, string];
  /** Optional UV animation: number of horizontal frames & fps */
  animFrames?: number;
  animFps?: number;
  /** Custom UV offset/scale within the tile */
  uvOffsetX?: number;
  uvOffsetY?: number;
  uvScaleX?: number;
  uvScaleY?: number;
}

export interface PointLightItem {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  color: string;
  intensity: number;
  distance: number;
  enabled: boolean;
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
}

export interface TilesetConfig {
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  tileSize: number;
  cols: number;
  rows: number;
}

export interface SceneEnvironment {
  bgColor: string;
  ambientIntensity: number;
  sunIntensity: number;
  shadows: boolean;
  fog: boolean;
  shading: ShadingMode;
}

export interface PrefabDefinition {
  id: string;
  name: string;
  /** Tiles stored relative to prefab local origin (0,0,0) */
  tiles: Omit<TileInstance, 'id' | 'layerId'>[];
}

export interface PrefabInstance {
  id: string;
  prefabId: string;
  x: number;
  y: number;
  z: number;
  rotationY: TileRotation;
}

export interface ImportedModelItem {
  id: string;
  name: string;
  format: 'glb' | 'obj';
  dataUrl: string;
  x: number;
  y: number;
  z: number;
  scale: number;
  visible: boolean;
}

export interface ProjectFile {
  version: 1;
  name: string;
  gridSize: number;
  tileset: TilesetConfig;
  layers: Layer[];
  tiles: TileInstance[];
  pointLights?: PointLightItem[];
  prefabs?: PrefabDefinition[];
  prefabInstances?: PrefabInstance[];
  environment?: SceneEnvironment;
}
