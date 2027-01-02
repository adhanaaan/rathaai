# 3D mine on the home page

- `mine.js`: the scene, camera path and controls (three.js). Built into `mine/mine.js`.
- `export.py`: turns the Blender scene into `mine.glb` and `mine.json` (needs `bpy` and the film's `scene.py`, `look.py` and `stages.py` beside it).

Build, from a folder outside the site so Vercel doesn't see a `package.json`:

    npm i three@0.188 esbuild @gltf-transform/cli
    NODE_PATH=$PWD/node_modules npx esbuild <repo>/src/mine3d/mine.js --bundle --minify --format=iife --target=es2022 --outfile=<repo>/mine/mine.js
    npx gltf-transform optimize mine.glb <repo>/mine/mine.glb --compress meshopt --join false --flatten false --instance false --palette false --simplify false --prune false

The photo stays as the hero when WebGL or the files are unavailable, or when the browser asks to save data. With reduced motion, the scene is redrawn only on scroll or press.
Everything shown is a concept. Keep the note on screen that says so.
