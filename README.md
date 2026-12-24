# ⏳ ReverseClock

ReverseClock is a lightweight, offline-capable countdown clock built with Vite and vanilla JavaScript. Clocks and settings stay in the browser; the app has no accounts, backend, or cloud storage.

## ✨ Features

- Create and manage multiple independent countdown clocks.
- Show calendar-based units chosen when each clock is created:
  - Less than one calendar month: days, hours, minutes, seconds.
  - At least one month but less than one year: months, days, hours, minutes, seconds.
  - At least one year: years, months, days, hours, minutes, seconds.
- Keep each clock's display format for its lifetime, including when units reach zero.
- Calculate time from an absolute target timestamp, using local calendar boundaries for years, months, and days.
- Customize backgrounds, clock position, and size.
- Enable or mute the built-in ticking sound.
- Export and import individual clocks as `.rcclock` files.
- Continue using the app offline after its resources have been cached.

When a countdown completes, it remains at zero with a green edge indicator and expires 72 hours after its target time.

## 🚀 Get started

Install a current Node.js release, then run:

```bash
npm install
npm run dev
```

Vite prints the local development URL when the server starts.

## 🧰 Development commands

```bash
npm test       # Run the automated tests
npm run build  # Create a production build in dist/
npm run preview
```

## 📅 Countdown and saved formats

Each clock stores its target as an absolute timestamp. Countdown values are recalculated from the current time rather than decrementing a counter, so returning from a background tab does not introduce timer drift.

The display format is selected once at creation and stored with the clock. Calendar calculations account for month lengths, leap years, local timezone, and daylight-saving transitions. Existing records without a saved format are assigned one using their creation timestamp; their other saved data is retained.

The main odometer and sidebar use the same countdown calculation. Completed clocks show zero in all units from their original format.

## 💾 Data and privacy

- **IndexedDB** stores clocks, settings, background images, and each clock's display format.
- **Cache Storage** stores application resources for offline use.
- Browser cache cleanup does not intentionally remove IndexedDB clock data. Clearing all site data can remove both.
- The app requests persistent browser storage where supported; the browser may deny the request.

## 🔔 Ticking sound

The app uses the bundled `public/sounds/default-tick.wav` file. It plays once when the displayed second changes; it is not looped continuously. Sound is muted by default and can be enabled with the clock's mute control. Playback is limited to a visible, focused page and remains subject to browser audio policies.

## 📤 Clock files

Export creates one `.rcclock` file for the selected clock. It includes the clock's event, saved display format, relevant settings, and optional backgrounds—but not ticking audio or other clocks.

Imports preserve the display format when the file contains one. Older clock files without a format remain supported and receive a suitable format on import.

- Maximum archive size: **15 MB**
- Maximum individual background image size: **8 MB**
- Supported background formats: **JPEG, PNG, and WebP**

## 📴 Offline and deployment

The service worker caches the app shell and same-origin app resources, checks the network first, and falls back to cached resources when offline. Cache names are build-specific so updates can replace old application resources without deleting IndexedDB clocks.

The Vite base path is currently `/reverseclock/` for deployment under a subpath. The included GitHub Actions workflow builds and publishes `dist/` from the `main` branch. Enable GitHub Pages with **GitHub Actions** as the deployment source in repository settings. If deploying under a different path, update `base` in `vite.config.js`.

## 🗂️ Project structure

- `src/clock/` — countdown calculations, date conversion, and odometer rendering
- `src/storage/` — IndexedDB access
- `src/sharing/` — `.rcclock` import, export, and validation
- `src/audio/` — ticking sound playback
- `src/customization/` — background image handling
- `src/styles/` — application and responsive styles
- `public/` — PWA assets, service worker, and bundled sound
