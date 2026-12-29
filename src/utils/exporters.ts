import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import type { Layer, ProjectFile, TileInstance, TilesetConfig } from '../types/editor';
import { buildExportGroup } from './tileGeometry';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadTextureFromDataUrl(dataUrl: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

export async function exportSceneToGLB(
  projectName: string,
  tiles: TileInstance[],
  layers: Layer[],
  tileset: TilesetConfig,
  gridSize = 1
): Promise<void> {
  const tex = await loadTextureFromDataUrl(tileset.dataUrl);
  const group = buildExportGroup(tiles, layers, tileset, tex, gridSize);
  const exporter = new GLTFExporter();

  return new Promise((resolve, reject) => {
    exporter.parse(
      group,
      (result) => {
        if (result instanceof ArrayBuffer) {
          triggerDownload(
            new Blob([result], { type: 'model/gltf-binary' }),
            `${projectName || 'scene'}.glb`
          );
          resolve();
        } else {
          const json = JSON.stringify(result, null, 2);
          triggerDownload(
            new Blob([json], { type: 'application/json' }),
            `${projectName || 'scene'}.gltf`
          );
          resolve();
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

export async function exportSceneToOBJ(
  projectName: string,
  tiles: TileInstance[],
  layers: Layer[],
  tileset: TilesetConfig,
  gridSize = 1
): Promise<void> {
  const tex = await loadTextureFromDataUrl(tileset.dataUrl);
  const group = buildExportGroup(tiles, layers, tileset, tex, gridSize);
  const exporter = new OBJExporter();
  const objText = exporter.parse(group);
  triggerDownload(
    new Blob([objText], { type: 'text/plain;charset=utf-8' }),
    `${projectName || 'scene'}.obj`
  );
}

export function exportProjectJSON(project: ProjectFile): void {
  const json = JSON.stringify(project, null, 2);
  triggerDownload(
    new Blob([json], { type: 'application/json' }),
    `${project.name || 'project'}.tile3d.json`
  );
}
