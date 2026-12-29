import { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { ToolRail } from './components/ToolRail';
import { Viewport3D } from './components/Viewport3D';
import { RightDock } from './components/RightDock';
import { ShortcutsDialog } from './components/ShortcutsDialog';
import { useEditorStore } from './store/useEditorStore';

export function App() {
  const [helpOpen, setHelpOpen] = useState(false);

  const tool = useEditorStore((s) => s.tool);
  const plane = useEditorStore((s) => s.plane);
  const planeOffset = useEditorStore((s) => s.planeOffset);
  const tilesCount = useEditorStore((s) => s.tiles.length);
  const selectedCount = useEditorStore((s) => s.selectedTileIds.length);
  const cameraMode = useEditorStore((s) => s.cameraMode);
  const triggerCameraPreset = useEditorStore((s) => s.triggerCameraPreset);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      const store = useEditorStore.getState();

      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyZ' || e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyY' || e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        store.redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyD' || e.key.toLowerCase() === 'd')) {
        e.preventDefault();
        store.duplicateSelectedTiles();
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'b':
          store.setTool('draw');
          break;
        case 't':
          store.setTool('sticky');
          break;
        case 'k':
          store.setTool('prefab');
          break;
        case 'c':
          store.setTool('cube');
          break;
        case 'w':
          store.setTool('wedge');
          break;
        case 'g':
          store.setTool('fill');
          break;
        case 'x':
          store.setTool('erase');
          break;
        case 'i':
          store.setTool('eyedropper');
          break;
        case 's':
          store.setTool('select');
          break;
        case 'v':
          store.setTool('vertex');
          break;
        case 'r':
          store.rotateBrush();
          break;
        case 'f':
          store.toggleFlipX();
          break;
        case 'h':
          store.toggleFlipY();
          break;
        case 'q':
        case 'arrowdown':
          e.preventDefault();
          store.stepPlaneOffset(-0.5);
          break;
        case 'e':
        case 'arrowup':
          e.preventDefault();
          store.stepPlaneOffset(0.5);
          break;
        case 'tab': {
          e.preventDefault();
          const order: ('xz' | 'xy' | 'yz')[] = ['xz', 'xy', 'yz'];
          const next = order[(order.indexOf(store.plane) + 1) % order.length];
          store.setPlane(next);
          break;
        }
        case '1':
          store.setPlane('xz');
          break;
        case '2':
          store.setPlane('xy');
          break;
        case '3':
          store.setPlane('yz');
          break;
        case 'p':
          store.setCameraMode(
            store.cameraMode === 'perspective' ? 'orthographic' : 'perspective'
          );
          break;
        case '?':
          setHelpOpen((o) => !o);
          break;
        case 'delete':
        case 'backspace':
          store.deleteSelectedTiles();
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="app-shell">
      <TopBar onOpenHelp={() => setHelpOpen(true)} />
      <main className="workspace">
        <ToolRail />
        <div className="viewport-wrapper">
          <Viewport3D />
          <div className="viewport-cam-bar" role="group" aria-label="Camera views">
            <button
              type="button"
              className={`cam-btn ${cameraMode === 'perspective' ? 'active' : ''}`}
              onClick={() => triggerCameraPreset('persp')}
            >
              Persp
            </button>
            <button type="button" className="cam-btn" onClick={() => triggerCameraPreset('top')}>
              Top
            </button>
            <button type="button" className="cam-btn" onClick={() => triggerCameraPreset('front')}>
              Front
            </button>
            <button type="button" className="cam-btn" onClick={() => triggerCameraPreset('side')}>
              Side
            </button>
          </div>
        </div>
        <RightDock />
      </main>
      <footer className="statusbar">
        <span>Tool: <strong>{tool.toUpperCase()}</strong></span>
        <span>Plane: <strong>{plane.toUpperCase()} @ {planeOffset.toFixed(1)}</strong></span>
        <span>{tilesCount} tiles · {tilesCount * 2} tris</span>
        {selectedCount > 0 && <span>Selected: <strong>{selectedCount}</strong></span>}
        <span className="status-right">
          Right/Alt+Drag: Orbit · Middle/Space+Drag: Pan · Shift+Scroll: Plane Height · Tab: Cycle Plane
        </span>
      </footer>
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}

export default App;
