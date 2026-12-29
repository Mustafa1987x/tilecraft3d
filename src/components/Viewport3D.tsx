import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { useEditorStore } from '../store/useEditorStore';
import { buildGeometryForTiles, computeTileQuad } from '../utils/tileGeometry';
import { buildCubeTiles, buildWedgeTiles } from '../utils/primitives';
import { expandPrefabInstances } from '../utils/prefabUtils';
import type { PlaneOrientation, TileInstance } from '../types/editor';

const GRID_EXTENT = 16;

function getPlaneNormalAndConstant(plane: PlaneOrientation, offset: number): THREE.Plane {
  if (plane === 'xz') return new THREE.Plane(new THREE.Vector3(0, 1, 0), -offset);
  if (plane === 'xy') return new THREE.Plane(new THREE.Vector3(0, 0, 1), -offset);
  return new THREE.Plane(new THREE.Vector3(1, 0, 0), -offset);
}

function hitPointToGridCell(
  pt: THREE.Vector3,
  plane: PlaneOrientation,
  offset: number
): [number, number, number] {
  if (plane === 'xz') return [Math.floor(pt.x), offset, Math.floor(pt.z)];
  if (plane === 'xy') return [Math.floor(pt.x), Math.floor(pt.y), offset];
  return [offset, Math.floor(pt.y), Math.floor(pt.z)];
}

export const Viewport3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const tiles = useEditorStore((s) => s.tiles);
  const layers = useEditorStore((s) => s.layers);
  const tileset = useEditorStore((s) => s.tileset);
  const pointLights = useEditorStore((s) => s.pointLights);
  const prefabs = useEditorStore((s) => s.prefabs);
  const prefabInstances = useEditorStore((s) => s.prefabInstances);
  const activePrefabId = useEditorStore((s) => s.activePrefabId);
  const importedModels = useEditorStore((s) => s.importedModels);
  const liveMirrorX = useEditorStore((s) => s.liveMirrorX);
  const liveMirrorZ = useEditorStore((s) => s.liveMirrorZ);
  const tool = useEditorStore((s) => s.tool);
  const plane = useEditorStore((s) => s.plane);
  const planeOffset = useEditorStore((s) => s.planeOffset);
  const cameraMode = useEditorStore((s) => s.cameraMode);
  const cameraPresetTrigger = useEditorStore((s) => s.cameraPresetTrigger);
  const showGrid = useEditorStore((s) => s.showGrid);
  const showGizmos = useEditorStore((s) => s.showGizmos);
  const environment = useEditorStore((s) => s.environment);
  const selectedTileIds = useEditorStore((s) => s.selectedTileIds);
  const tileSelection = useEditorStore((s) => s.tileSelection);
  const brushRotation = useEditorStore((s) => s.brushRotation);
  const brushFlipX = useEditorStore((s) => s.brushFlipX);
  const brushFlipY = useEditorStore((s) => s.brushFlipY);
  const brushTint = useEditorStore((s) => s.brushTint);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const perspCamRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orthoCamRef = useRef<THREE.OrthographicCamera | null>(null);
  const activeCamRef = useRef<THREE.Camera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const tilesGroupRef = useRef<THREE.Group | null>(null);
  const prefabGroupRef = useRef<THREE.Group | null>(null);
  const importedGroupRef = useRef<THREE.Group | null>(null);
  const lightsGroupRef = useRef<THREE.Group | null>(null);
  const gridGroupRef = useRef<THREE.Group | null>(null);
  const ghostMeshRef = useRef<THREE.Mesh | null>(null);
  const selectionGroupRef = useRef<THREE.Group | null>(null);
  const vertexHandlesRef = useRef<THREE.Mesh[]>([]);
  const tileMeshMapRef = useRef<Map<THREE.Object3D, TileInstance>>(new Map());
  const animatedMeshesRef = useRef<{ mesh: THREE.Mesh; tile: TileInstance }[]>([]);
  const textureRef = useRef<THREE.Texture | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);

  const isPointerDownRef = useRef(false);
  const lastPaintedCellRef = useRef<string | null>(null);
  const draggingVertexRef = useRef<{
    tileId: string;
    cornerIdx: 0 | 1 | 2 | 3;
    startY: number;
    startOffset: number;
  } | null>(null);
  const spaceDownRef = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1b1d22');
    sceneRef.current = scene;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const persp = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    persp.position.set(7.5, 6.5, 8.5);
    perspCamRef.current = persp;

    const aspect = width / height;
    const frustum = 9;
    const ortho = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      200
    );
    ortho.position.copy(persp.position);
    orthoCamRef.current = ortho;
    activeCamRef.current = persp;

    const controls = new OrbitControls(persp, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.5, 0);
    controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.update();
    controlsRef.current = controls;

    // Allow Alt+LeftDrag to Orbit and Space+LeftDrag to Pan (great for trackpads),
    // plus Shift+Wheel to move construction plane height smoothly.
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.altKey) {
        controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      } else if (ev.code === 'Space') {
        spaceDownRef.current = true;
        controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      }
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      if (!ev.altKey && !spaceDownRef.current) {
        controls.mouseButtons.LEFT = null as unknown as THREE.MOUSE;
      }
      if (ev.code === 'Space') {
        spaceDownRef.current = false;
        controls.mouseButtons.LEFT = ev.altKey ? THREE.MOUSE.ROTATE : (null as unknown as THREE.MOUSE);
      }
    };
    const onWheelCapture = (ev: WheelEvent) => {
      if (ev.shiftKey) {
        ev.preventDefault();
        ev.stopPropagation();
        const dir = ev.deltaY < 0 ? 0.5 : -0.5;
        useEditorStore.getState().stepPlaneOffset(dir);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('wheel', onWheelCapture, { capture: true, passive: false });

    const ambient = new THREE.AmbientLight('#ffffff', 0.7);
    scene.add(ambient);
    ambientLightRef.current = ambient;

    const hemi = new THREE.HemisphereLight('#d4e4ff', '#2b241d', 0.35);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff5e6', 0.85);
    sun.position.set(8, 14, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 45;
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.001;
    scene.add(sun);
    sunLightRef.current = sun;

    const fillLight = new THREE.DirectionalLight('#8fb8ff', 0.2);
    fillLight.position.set(-8, 4, -6);
    scene.add(fillLight);

    const tilesGroup = new THREE.Group();
    scene.add(tilesGroup);
    tilesGroupRef.current = tilesGroup;

    const prefabGroup = new THREE.Group();
    scene.add(prefabGroup);
    prefabGroupRef.current = prefabGroup;

    const importedGroup = new THREE.Group();
    scene.add(importedGroup);
    importedGroupRef.current = importedGroup;

    const lightsGroup = new THREE.Group();
    scene.add(lightsGroup);
    lightsGroupRef.current = lightsGroup;

    const gridGroup = new THREE.Group();
    scene.add(gridGroup);
    gridGroupRef.current = gridGroup;

    const selectionGroup = new THREE.Group();
    scene.add(selectionGroup);
    selectionGroupRef.current = selectionGroup;

    const ghostGeo = new THREE.BufferGeometry();
    const ghostMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ghostMesh = new THREE.Mesh(ghostGeo, ghostMat);
    ghostMesh.visible = false;
    scene.add(ghostMesh);
    ghostMeshRef.current = ghostMesh;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        renderer.setSize(w, h);
        persp.aspect = w / h;
        persp.updateProjectionMatrix();

        const asp = w / h;
        const f = 9;
        ortho.left = (-f * asp) / 2;
        ortho.right = (f * asp) / 2;
        ortho.top = f / 2;
        ortho.bottom = -f / 2;
        ortho.updateProjectionMatrix();
      }
    });
    ro.observe(container);

    let rafId = 0;
    const startTime = performance.now();
    let lastFrameTick = -1;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsedSec = (performance.now() - startTime) / 1000;
      const tick = Math.floor(elapsedSec * 6);
      if (tick !== lastFrameTick && animatedMeshesRef.current.length > 0) {
        lastFrameTick = tick;
        const curTileset = useEditorStore.getState().tileset;
        for (const item of animatedMeshesRef.current) {
          const fps = item.tile.animFps ?? 4;
          const frame = Math.floor(elapsedSec * fps);
          const quad = computeTileQuad(item.tile, curTileset, 1, frame);
          const uvAttr = item.mesh.geometry.getAttribute('uv') as THREE.BufferAttribute;
          for (let i = 0; i < 4; i++) {
            uvAttr.setXY(i, quad.uvs[i][0], quad.uvs[i][1]);
          }
          uvAttr.needsUpdate = true;
        }
      }

      controls.update();
      if (activeCamRef.current) {
        renderer.render(scene, activeCamRef.current);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('wheel', onWheelCapture, { capture: true });
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Camera mode
  useEffect(() => {
    const persp = perspCamRef.current;
    const ortho = orthoCamRef.current;
    const controls = controlsRef.current;
    if (!persp || !ortho || !controls) return;

    const prevCam = activeCamRef.current;
    const nextCam = cameraMode === 'perspective' ? persp : ortho;
    if (prevCam && prevCam !== nextCam) {
      nextCam.position.copy(prevCam.position);
      nextCam.quaternion.copy(prevCam.quaternion);
    }
    activeCamRef.current = nextCam;
    controls.object = nextCam;
    controls.update();
  }, [cameraMode]);

  // Camera presets
  useEffect(() => {
    if (!cameraPresetTrigger) return;
    const cam = activeCamRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;

    const target = controls.target.clone();
    if (cameraPresetTrigger.preset === 'top') {
      cam.position.set(target.x, target.y + 12, target.z + 0.01);
    } else if (cameraPresetTrigger.preset === 'front') {
      cam.position.set(target.x, target.y, target.z + 12);
    } else if (cameraPresetTrigger.preset === 'side') {
      cam.position.set(target.x + 12, target.y, target.z);
    } else {
      cam.position.set(7.5, 6.5, 8.5);
      controls.target.set(0, 0.5, 0);
    }
    controls.update();
  }, [cameraPresetTrigger]);

  // Environment settings
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return;

    scene.background = new THREE.Color(environment.bgColor);
    scene.fog = environment.fog ? new THREE.FogExp2(environment.bgColor, 0.045) : null;
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity =
        environment.shading === 'unlit' ? 1.5 : environment.ambientIntensity;
    }
    if (sunLightRef.current) {
      sunLightRef.current.intensity =
        environment.shading === 'unlit' ? 0 : environment.sunIntensity;
      sunLightRef.current.castShadow = environment.shadows && environment.shading === 'lit';
    }
    renderer.shadowMap.enabled = environment.shadows && environment.shading === 'lit';
  }, [environment]);

  // Texture loader
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;

      if (textureRef.current) textureRef.current.dispose();
      textureRef.current = tex;

      if (ghostMeshRef.current) {
        const mat = ghostMeshRef.current.material as THREE.MeshBasicMaterial;
        mat.map = tex;
        mat.needsUpdate = true;
      }

      useEditorStore.setState((s) => ({ tiles: [...s.tiles] }));
    };
    img.src = tileset.dataUrl;
  }, [tileset.dataUrl]);

  // Grid & Construction Plane
  useEffect(() => {
    const group = gridGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children.pop()!;
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
    }

    if (!showGrid) return;

    const size = GRID_EXTENT * 2;
    const gridHelper = new THREE.GridHelper(size, size, '#4c8bf5', '#2a2e38');
    const axesHelper = new THREE.AxesHelper(3.5);

    if (plane === 'xz') {
      gridHelper.position.set(0, planeOffset, 0);
    } else if (plane === 'xy') {
      gridHelper.rotation.x = Math.PI / 2;
      gridHelper.position.set(0, 0, planeOffset);
    } else {
      gridHelper.rotation.z = Math.PI / 2;
      gridHelper.position.set(planeOffset, 0, 0);
    }

    group.add(gridHelper);
    group.add(axesHelper);

    if (liveMirrorX) {
      const mGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, planeOffset + 0.02, -GRID_EXTENT),
        new THREE.Vector3(0, planeOffset + 0.02, GRID_EXTENT),
      ]);
      group.add(new THREE.Line(mGeo, new THREE.LineBasicMaterial({ color: '#ef4444' })));
    }
    if (liveMirrorZ) {
      const mGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-GRID_EXTENT, planeOffset + 0.02, 0),
        new THREE.Vector3(GRID_EXTENT, planeOffset + 0.02, 0),
      ]);
      group.add(new THREE.Line(mGeo, new THREE.LineBasicMaterial({ color: '#3b82f6' })));
    }
  }, [plane, planeOffset, showGrid, liveMirrorX, liveMirrorZ]);

  // Rebuild Point Lights & Octahedron Wireframe Gizmos
  useEffect(() => {
    const group = lightsGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children.pop()!;
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
    }

    const octGeo = new THREE.OctahedronGeometry(0.32, 0);
    const wireGeo = new THREE.EdgesGeometry(octGeo);
    octGeo.dispose();

    for (const l of pointLights) {
      if (!l.enabled) continue;
      const pl = new THREE.PointLight(l.color, l.intensity, l.distance, 1.5);
      pl.position.set(l.x, l.y, l.z);
      group.add(pl);

      if (showGizmos) {
        const lineMat = new THREE.LineBasicMaterial({ color: l.color });
        const gizmo = new THREE.LineSegments(wireGeo, lineMat);
        gizmo.position.set(l.x, l.y, l.z);
        group.add(gizmo);
      }
    }
  }, [pointLights, showGizmos]);

  // Rebuild tile meshes
  useEffect(() => {
    const group = tilesGroupRef.current;
    const tex = textureRef.current;
    if (!group || !tex) return;

    while (group.children.length > 0) {
      const child = group.children.pop() as THREE.Mesh;
      child.geometry.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material.dispose();
      }
    }
    tileMeshMapRef.current.clear();
    animatedMeshesRef.current = [];

    const visibleLayerIds = new Set(layers.filter((l) => l.visible).map((l) => l.id));
    const isWire = environment.shading === 'wireframe';
    const isUnlit = environment.shading === 'unlit';

    for (const tile of tiles) {
      if (!visibleLayerIds.has(tile.layerId)) continue;
      const geo = buildGeometryForTiles([tile], tileset, 1);
      const mat = isUnlit
        ? new THREE.MeshBasicMaterial({
            map: tex,
            vertexColors: true,
            transparent: true,
            alphaTest: 0.1,
            side: tile.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
          })
        : new THREE.MeshStandardMaterial({
            map: tex,
            vertexColors: true,
            transparent: true,
            alphaTest: 0.1,
            roughness: 0.85,
            metalness: 0.05,
            side: tile.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
            wireframe: isWire,
          });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = environment.shadows && !isUnlit;
      mesh.receiveShadow = environment.shadows && !isUnlit;
      group.add(mesh);
      tileMeshMapRef.current.set(mesh, tile);
      if (tile.animFrames && tile.animFrames > 1) {
        animatedMeshesRef.current.push({ mesh, tile });
      }
    }
  }, [tiles, layers, tileset, environment.shading, environment.shadows]);

  // Rebuild Prefab Instances (updates automatically when PrefabDefinition changes!)
  useEffect(() => {
    const group = prefabGroupRef.current;
    const tex = textureRef.current;
    if (!group || !tex) return;

    while (group.children.length > 0) {
      const child = group.children.pop() as THREE.Mesh;
      child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }

    const expanded = expandPrefabInstances(prefabInstances, prefabs, 'prefabs');
    if (expanded.length === 0) return;

    const geo = buildGeometryForTiles(expanded, tileset, 1);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      vertexColors: true,
      transparent: true,
      alphaTest: 0.1,
      roughness: 0.85,
      side: THREE.DoubleSide,
      wireframe: environment.shading === 'wireframe',
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = environment.shadows;
    mesh.receiveShadow = environment.shadows;
    group.add(mesh);
  }, [prefabInstances, prefabs, tileset, environment.shading, environment.shadows]);

  // Load & display Imported 3D Models (.glb / .obj)
  useEffect(() => {
    const group = importedGroupRef.current;
    if (!group) return;
    while (group.children.length > 0) group.children.pop();

    const gltfLoader = new GLTFLoader();
    const objLoader = new OBJLoader();

    for (const item of importedModels) {
      if (!item.visible) continue;
      if (item.format === 'glb') {
        gltfLoader.load(item.dataUrl, (gltf) => {
          gltf.scene.position.set(item.x, item.y, item.z);
          gltf.scene.scale.setScalar(item.scale);
          group.add(gltf.scene);
        });
      } else {
        fetch(item.dataUrl)
          .then((r) => r.text())
          .then((txt) => {
            const obj = objLoader.parse(txt);
            obj.position.set(item.x, item.y, item.z);
            obj.scale.setScalar(item.scale);
            group.add(obj);
          });
      }
    }
  }, [importedModels]);

  // Selection outlines & vertex handles
  useEffect(() => {
    const group = selectionGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children.pop() as THREE.Object3D;
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
    }
    vertexHandlesRef.current = [];

    if (selectedTileIds.length === 0) return;

    const selectedSet = new Set(selectedTileIds);
    const selectedTiles = tiles.filter((t) => selectedSet.has(t.id));

    for (const tile of selectedTiles) {
      const quad = computeTileQuad(tile, tileset, 1);
      const pts = [...quad.positions, quad.positions[0]].map(
        (p) => new THREE.Vector3(p[0], p[1], p[2])
      );
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({ color: '#facc15' });
      const line = new THREE.Line(lineGeo, lineMat);
      line.renderOrder = 10;
      group.add(line);
    }

    if (selectedTiles.length === 1 && (tool === 'vertex' || tool === 'select')) {
      const tile = selectedTiles[0];
      const quad = computeTileQuad(tile, tileset, 1);
      const handleColors = ['#ef4444', '#22c55e', '#3b82f6', '#eab308'];
      const sphereGeo = new THREE.SphereGeometry(0.085, 12, 12);

      quad.positions.forEach((p, idx) => {
        const mat = new THREE.MeshBasicMaterial({ color: handleColors[idx] });
        const handle = new THREE.Mesh(sphereGeo, mat);
        handle.position.set(p[0], p[1], p[2]);
        handle.userData = { cornerIdx: idx, tileId: tile.id };
        group.add(handle);
        vertexHandlesRef.current.push(handle);
      });
    }
  }, [selectedTileIds, tiles, tileset, tool]);

  const getRaycaster = (e: React.PointerEvent<HTMLDivElement>) => {
    const renderer = rendererRef.current;
    const cam = activeCamRef.current;
    if (!renderer || !cam) return null;

    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, cam);
    return raycaster;
  };

  const getStickyPlacement = (
    raycaster: THREE.Raycaster
  ): { x: number; y: number; z: number; plane: PlaneOrientation } | null => {
    const meshes = Array.from(tileMeshMapRef.current.keys());
    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length === 0 || !hits[0].face) return null;
    const hitTile = tileMeshMapRef.current.get(hits[0].object);
    if (!hitTile) return null;

    const n = hits[0].face.normal;
    const pt = hits[0].point;
    // Snap adjacent cell along hit normal
    const cx = Math.floor(pt.x + n.x * 0.15);
    const cy = Math.floor(pt.y + n.y * 0.15);
    const cz = Math.floor(pt.z + n.z * 0.15);

    let outPlane: PlaneOrientation = 'xz';
    if (Math.abs(n.y) > 0.7) outPlane = 'xz';
    else if (Math.abs(n.z) > 0.7) outPlane = 'xy';
    else outPlane = 'yz';

    return { x: cx, y: cy, z: cz, plane: outPlane };
  };

  const updateGhostPreview = (
    cell: [number, number, number] | null,
    overridePlane?: PlaneOrientation
  ) => {
    const ghost = ghostMeshRef.current;
    if (!ghost) return;
    if (
      !cell ||
      (tool !== 'draw' &&
        tool !== 'sticky' &&
        tool !== 'prefab' &&
        tool !== 'fill' &&
        tool !== 'cube' &&
        tool !== 'wedge')
    ) {
      ghost.visible = false;
      return;
    }

    const activePlane = overridePlane || plane;
    let previewTiles: TileInstance[] = [];
    if (tool === 'prefab' && activePrefabId) {
      previewTiles = expandPrefabInstances(
        [{ id: 'ghost-inst', prefabId: activePrefabId, x: cell[0], y: cell[1], z: cell[2], rotationY: brushRotation }],
        prefabs,
        ''
      );
    } else if (tool === 'cube') {
      previewTiles = buildCubeTiles(
        'ghost',
        cell[0],
        cell[1],
        cell[2],
        tileSelection.x,
        tileSelection.y,
        brushRotation,
        brushFlipX,
        brushFlipY,
        brushTint
      );
    } else if (tool === 'wedge') {
      previewTiles = buildWedgeTiles(
        'ghost',
        cell[0],
        cell[1],
        cell[2],
        tileSelection.x,
        tileSelection.y,
        brushRotation,
        brushFlipX,
        brushFlipY,
        brushTint
      );
    } else {
      const w = tool === 'fill' || tool === 'sticky' ? 1 : tileSelection.w;
      const h = tool === 'fill' || tool === 'sticky' ? 1 : tileSelection.h;
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          let tx = cell[0];
          let ty = cell[1];
          let tz = cell[2];
          if (activePlane === 'xz') {
            tx += dx;
            tz += dy;
          } else if (activePlane === 'xy') {
            tx += dx;
            ty += h - 1 - dy;
          } else {
            tz += dx;
            ty += h - 1 - dy;
          }
          previewTiles.push({
            id: `ghost-${dx}-${dy}`,
            layerId: '',
            x: tx,
            y: ty,
            z: tz,
            plane: activePlane,
            tileX: Math.min(tileset.cols - 1, tileSelection.x + dx),
            tileY: Math.min(tileset.rows - 1, tileSelection.y + dy),
            rotation: brushRotation,
            flipX: brushFlipX,
            flipY: brushFlipY,
            doubleSided: true,
            vertexOffsets: [0, 0, 0, 0],
            tint: brushTint,
          });
        }
      }
    }

    ghost.geometry.dispose();
    ghost.geometry = buildGeometryForTiles(previewTiles, tileset, 1);
    ghost.visible = true;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingVertexRef.current) {
      const drag = draggingVertexRef.current;
      const dyPixels = drag.startY - e.clientY;
      const step = e.ctrlKey ? 0.1 : 0.25;
      const deltaUnits = Math.round((dyPixels / 28) / step) * step;
      const store = useEditorStore.getState();
      const targetTile = store.tiles.find((t) => t.id === drag.tileId);
      if (targetTile) {
        const nextVal = Math.round((drag.startOffset + deltaUnits) * 100) / 100;
        if (targetTile.vertexOffsets[drag.cornerIdx] !== nextVal) {
          const nextOffsets = [...targetTile.vertexOffsets] as [number, number, number, number];
          nextOffsets[drag.cornerIdx] = nextVal;
          store.updateTileProps(drag.tileId, { vertexOffsets: nextOffsets });
        }
      }
      return;
    }

    const raycaster = getRaycaster(e);
    if (!raycaster) return;

    if (tool === 'sticky') {
      const sticky = getStickyPlacement(raycaster);
      if (sticky) {
        updateGhostPreview([sticky.x, sticky.y, sticky.z], sticky.plane);
        return;
      }
    }

    const threePlane = getPlaneNormalAndConstant(plane, planeOffset);
    const hit = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(threePlane, hit)) {
      updateGhostPreview(null);
      return;
    }

    const cell = hitPointToGridCell(hit, plane, planeOffset);
    if (
      Math.abs(cell[0]) > GRID_EXTENT ||
      Math.abs(cell[1]) > GRID_EXTENT ||
      Math.abs(cell[2]) > GRID_EXTENT
    ) {
      updateGhostPreview(null);
      return;
    }

    updateGhostPreview(cell);

    if (isPointerDownRef.current && e.buttons === 1) {
      const cellKey = cell.join(',');
      if (cellKey === lastPaintedCellRef.current) return;
      lastPaintedCellRef.current = cellKey;

      const store = useEditorStore.getState();
      if (store.tool === 'draw') {
        store.placeTileStamp(cell[0], cell[1], cell[2]);
      } else if (store.tool === 'erase') {
        const meshes = Array.from(tileMeshMapRef.current.keys());
        const hits = raycaster.intersectObjects(meshes, false);
        if (hits.length > 0) {
          const hitTile = tileMeshMapRef.current.get(hits[0].object);
          if (hitTile) store.eraseTileById(hitTile.id);
        }
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.altKey || spaceDownRef.current) return;
    isPointerDownRef.current = true;
    lastPaintedCellRef.current = null;

    const raycaster = getRaycaster(e);
    if (!raycaster) return;

    const store = useEditorStore.getState();

    // 1. Vertex handles (click or drag vertically to sculpt!)
    if ((store.tool === 'vertex' || store.tool === 'select') && vertexHandlesRef.current.length > 0) {
      const handleHits = raycaster.intersectObjects(vertexHandlesRef.current, false);
      if (handleHits.length > 0) {
        const { cornerIdx, tileId } = handleHits[0].object.userData as {
          cornerIdx: 0 | 1 | 2 | 3;
          tileId: string;
        };
        const targetTile = store.tiles.find((t) => t.id === tileId);
        if (targetTile) {
          draggingVertexRef.current = {
            tileId,
            cornerIdx,
            startY: e.clientY,
            startOffset: targetTile.vertexOffsets[cornerIdx],
          };
        }
        return;
      }
    }

    // 2. Sticky placement
    if (store.tool === 'sticky') {
      const sticky = getStickyPlacement(raycaster);
      if (sticky) {
        store.placeTileStamp(sticky.x, sticky.y, sticky.z, sticky.plane);
        return;
      }
    }

    // 3. Existing tiles
    if (
      store.tool === 'erase' ||
      store.tool === 'eyedropper' ||
      store.tool === 'select' ||
      store.tool === 'vertex'
    ) {
      const meshes = Array.from(tileMeshMapRef.current.keys());
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length > 0) {
        const hitTile = tileMeshMapRef.current.get(hits[0].object);
        if (hitTile) {
          if (store.tool === 'erase') store.eraseTileById(hitTile.id);
          else if (store.tool === 'eyedropper') store.pickTileById(hitTile.id);
          else if (e.shiftKey && store.tool === 'select') store.toggleSelectTileId(hitTile.id);
          else store.setSelectedTileIds([hitTile.id]);
          return;
        }
      } else if (store.tool === 'select' || store.tool === 'vertex') {
        if (!e.shiftKey) store.setSelectedTileIds([]);
        return;
      }
    }

    // 4. Draw, Sticky, Prefab, Cube, Wedge, Flood Fill
    if (
      store.tool === 'draw' ||
      store.tool === 'sticky' ||
      store.tool === 'prefab' ||
      store.tool === 'cube' ||
      store.tool === 'wedge' ||
      store.tool === 'fill'
    ) {
      const threePlane = getPlaneNormalAndConstant(store.plane, store.planeOffset);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(threePlane, hit)) {
        const cell = hitPointToGridCell(hit, store.plane, store.planeOffset);
        if (
          Math.abs(cell[0]) <= GRID_EXTENT &&
          Math.abs(cell[1]) <= GRID_EXTENT &&
          Math.abs(cell[2]) <= GRID_EXTENT
        ) {
          lastPaintedCellRef.current = cell.join(',');
          if (store.tool === 'draw' || store.tool === 'sticky')
            store.placeTileStamp(cell[0], cell[1], cell[2]);
          else if (store.tool === 'prefab') store.placePrefabInstance(cell[0], cell[1], cell[2]);
          else if (store.tool === 'cube') store.placeCube(cell[0], cell[1], cell[2]);
          else if (store.tool === 'wedge') store.placeWedge(cell[0], cell[1], cell[2]);
          else store.floodFill(cell[0], cell[1], cell[2]);
        }
      }
    }
  };

  const handlePointerUp = () => {
    isPointerDownRef.current = false;
    lastPaintedCellRef.current = null;
    draggingVertexRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      className="viewport-canvas"
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        isPointerDownRef.current = false;
        updateGhostPreview(null);
      }}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
};
