# TileCraft 3D

Browser-based 3D tilemap and low-poly scene editor built with TypeScript, React, and Three.js. Build retro PS1-style or low-poly environments directly from 2D tilesets and export clean meshes to Godot, Unity, or Blender.

![TileCraft 3D Sewer Scene](docs/sewer.png)

## Gallery

| Grand Dungeon Keep | Cyber Lab Reactor |
| :---: | :---: |
| ![Grand Dungeon Keep](docs/dungeon.png) | ![Cyber Lab Reactor](docs/scifi.png) |

## What it does

- **3D Tile Construction:** Place tiles across `XZ` (floor), `XY` (front), and `YZ` (side) planes. Shift plane height on the fly with `Shift + Scroll` or `Q` / `E`, or use **Sticky Mode (`T`)** to snap tiles directly onto existing surfaces.
- **Blocks & Slopes:** Place 6-sided textured cubes (`C`), wedges (`W`), or flood-fill (`G`) regions.
- **Vertex Sculpting & Splitting:** Drag individual corner handles in `Vertex` mode (`V`) to build roofs, ramps, and uneven terrain. Split tiles 2x2, flip normals, and mirror across X/Z.
- **Live Mirror & Auto-Tiling:** Toggle `MX` / `MZ` to model symmetrically across axes, or enable `Auto` on floor tiles to pick center/edge/corner UVs from neighbors automatically.
- **Prefabs & Instances:** Group selected tiles into reusable prefabs, stamp instances (`K`), and sync edits across all placed copies.
- **Built-in Pixel Paint & UV Animation:** Edit tileset pixels directly inside the `Paint` tab with live 3D updates, or set multi-frame UV animations for water, torches, and energy cores.
- **Lighting & Vertex Baking:** Add point lights in 3D space and bake ambient + point light falloff directly into vertex colors.
- **Import & Export:** Import `.glb`, `.gltf`, or `.obj` reference models into your scene, and export finished environments as `.glb`, `.obj`, or `.tile3d.json`.

## Controls

| Action | Shortcut |
| :--- | :--- |
| Draw / Stamp | `Left Click` (`B`) |
| Orbit / Pan Camera | `Right Drag` / `Middle Drag` (or `Alt+Left` / `Space+Left`) |
| Cycle Plane (`XZ` / `XY` / `YZ`) | `Tab` or `1` / `2` / `3` |
| Move Plane Height | `Shift + Scroll` or `Q` / `E` |
| Rotate / Flip Tile | `R` / `F` / `H` |
| Undo / Redo | `Ctrl + Z` / `Ctrl + Y` |

## Run Locally

```bash
git clone https://github.com/Mustafa1987x/tilecraft3d.git
cd tilecraft3d
npm install
npm run dev
```

## Run Tests

```bash
npm run build
npx vitest run
```

## License

MIT
