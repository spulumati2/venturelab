`home3d.js` at the top of the repo is built from `scene.mjs`. The site itself has no build step.
After changing the scene:

    npm i three esbuild
    npx esbuild scripts/home3d/scene.mjs --bundle --minify --format=iife --legal-comments=eof \
      --banner:js='/* Includes three.js (MIT License), https://threejs.org */' --outfile=home3d.js

three.js is MIT licensed, Copyright 2010-2026 three.js authors.

`figures.js` is built the same way from `figures.mjs` (needs `@lucasmarkes/hairline`, MIT).
