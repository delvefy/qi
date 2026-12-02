# public/assets

Static files served as-is at `<base>/assets/...`.

- `icons/` — SVG icons from game-icons.net (CC BY 3.0). Every icon used must be listed in
  `src/content/credits.ts` so it appears on the Credits screen.
- `sprites/` — reserved for future pixel-art sprites (cultivator, realms, effects).
  Convention: `sprites/<entity>/<name>.png`, power-of-two sheets, nearest-neighbour scaling
  (`image-rendering: pixelated`).

Reference assets from code with `import.meta.env.BASE_URL + 'assets/...'` so the
GitHub Pages base path keeps working.
