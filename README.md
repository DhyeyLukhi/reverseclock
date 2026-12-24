# ReverseClock

ReverseClock is a lightweight, offline-capable countdown clock built with Vite and vanilla JavaScript.

## Development

```bash
npm install
npm run dev
npm test
npm run build
npm run preview
```

## GitHub Pages deployment

The Vite base path is `/reverseclock/`. Pushes to `main` build and deploy [the application](https://dhyeylukhi.github.io/reverseclock/) through the included GitHub Actions workflow.

In the GitHub repository, enable Pages with **GitHub Actions** as the deployment source.

## Storage

- IndexedDB stores clocks, images, configuration, and the active clock.
- Each clock stores its creation-time calendar display format; exports and imports preserve it.
- Cache Storage stores the application shell and bundled assets for offline use.
- Each build registers a versioned service worker. It checks the network first so deployed assets (including the default tick sound) update, and uses the cached app shell when offline.
- Clearing browser Cache Storage does not intentionally remove IndexedDB clocks.
- `.rcclock` files contain only the selected clock's manifest and optional background images.

## Sharing limits

Clock archives are limited to 15 MB. Individual images are limited to 8 MB and must contain valid JPEG, PNG, or WebP data.
