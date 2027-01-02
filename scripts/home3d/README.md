`figures.js` at the top of the repo is built from `figures.mjs`. The site itself has no build step.
After changing it:

    npm ci --prefix scripts/home3d
    scripts/home3d/node_modules/.bin/esbuild scripts/home3d/figures.mjs --bundle --minify --format=iife --legal-comments=eof --outfile=figures.js

`@lucasmarkes/hairline` is MIT licensed.
