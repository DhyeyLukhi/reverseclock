# ReverseClock

ReverseClock is a browser-based countdown clock for keeping track of upcoming events. Create multiple clocks, personalize how they look, and use them offline after the app has loaded.

## Use ReverseClock

1. Open the app and choose **Menu → Create New Clock**.
2. Enter an optional title and description, then choose a future date and time. The date and time use your device's local time zone.
3. Choose **Create clock**. The clock appears on screen and is saved in **My Clocks**.
4. Open **My Clocks** to switch between clocks, edit one, export it, or delete it.

When you create a clock, ReverseClock chooses its displayed time units based on how far away the event is. That format stays the same for the life of the clock, including when the countdown reaches zero. Completed clocks remain visible for 72 hours after their event time, then are removed automatically.

## Features

- Create and manage multiple independent event countdowns.
- Customize a clock's size and position.
- Add separate desktop and mobile background images.
- Enable or mute the optional ticking sound.
- Export and import individual clocks using `.rcclock` files.
- Continue using the app offline after it has loaded and cached its resources.
- Install it as a web app where the browser supports installation.

## Clock files

Use **Export** in **My Clocks** to save one clock as a `.rcclock` file. To bring it back or move it to another browser, choose **Menu → Import Clock** and select the file. You can also drop a clock file onto the app.

An exported file contains that clock's title, description, event time, display and positioning settings, and any desktop or mobile background images. Keep the file private if that information or its images are personal, and only share it with people you trust.

Import limits:

- Clock file: **15 MB maximum**
- Each background image: **8 MB maximum**
- Background formats: **JPEG, PNG, or WebP**

## Privacy and saved data

- Clock data, settings, and background images are saved in this browser on this device. The app does not upload them to a ReverseClock account or server, and it does not sync clocks between devices.
- App resources may be stored by the browser so the app can work offline.
- Clearing this site's browser data can remove saved clocks and settings. In **Settings**, you can ask the browser to preserve the app's storage, but the browser may not grant that request.
- Exported `.rcclock` files contain the clock details described above; importing or sharing a file copies those details to the browser or person receiving it.

## Run locally

Install a current Node.js LTS release, then run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Development

```bash
npm test       # Run the tests
npm run build  # Build the app into dist/
npm run preview
```

The app is configured for deployment under the `/reverseclock/` path. If you deploy it under a different path, update the Vite base path to match.
