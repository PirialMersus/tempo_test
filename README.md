# Interactive 3D CV (Three.js)

An interactive resume rendered with [Three.js](https://threejs.org). Section cards orbit a central pillar; click any card to read the section.

## Run locally

This is a static site with ES modules loaded from a CDN via an import map. Serve the folder over HTTP (opening `index.html` directly will fail due to module CORS):

```bash
# Python
python3 -m http.server 8000

# or Node
npx serve .
```

Then open <http://localhost:8000>.

## Edit your content

Update `src/data.js` — the name, title, and every section card are driven from there.

## Files

- `index.html` — entry point with the import map for Three.js
- `styles.css` — overlay and panel styling
- `src/main.js` — scene, lights, cards, interaction
- `src/data.js` — CV content
