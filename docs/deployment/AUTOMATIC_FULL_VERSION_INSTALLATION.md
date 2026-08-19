# Automatic Full-Version Installation

JavaBoyChimera has two fully-featured installation paths:

- **Browser Full Version (PWA):** An installable Progressive Web App that provides the complete Game Boy Color emulation core, audio synthesizer, GPU acceleration, netplay, and the Gangster Overlay Terminal with live telemetry and simulated build tools.
- **Real-Device Full Version:** The Java ME / CLDC 1.1 application compiled via the RIM JDE / RAPC toolchain and installed on compatible BlackBerry OS 7.1 hardware (Bold 9900/9930).

Both paths deliver the complete application experience tailored to their respective runtimes.

---

## 1. Browser Full Version (PWA)

### What It Installs

The browser full version can be installed as a Progressive Web App (PWA). It adds a native app launcher icon to your device and opens JavaBoyChimera in a standalone window, completely free of browser tabs or address-bar UI.

It includes:
- Complete Game Boy Color emulation engine (MBC1, MBC3, MBC5 with Rumble haptics, RTC).
- Gangster Overlay Terminal with interactive shell (`zsh`/`bash`).
- Live memory throughput, frame timing, and XTEA telemetry dashboards.
- OpenAL audio synthesis and FFmpeg media streaming engine.
- PictoChat local messaging and netplay peer-to-peer networking.
- Simulated BlackBerry RAPC compilation and workspace audit tools (`npm run rapc`, `dmux status`).

### PWA Requirements

To make the web app fully installable and offline-capable, it utilizes:
- **Web App Manifest** (`manifest.json`)
- **Service Worker** (`sw.js`) for asset caching
- **HTTPS** secure origin
- Maskable app icons (192×192 and 512×512)
- In-app install prompts (`beforeinstallprompt`)

### Example Manifest (`public/manifest.json`)

```json
{
  "name": "JavaBoyChimera",
  "short_name": "JavaBoyChimera",
  "description": "Game Boy Color Emulator & BlackBerry OS 7 Developer Suite",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "orientation": "any",
  "background_color": "#000000",
  "theme_color": "#000000",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}
```

Reference in HTML `<head>`:
```html
<link rel="manifest" href="/manifest.json" />
```

### Example Service Worker (`public/sw.js`)

```js
const CACHE_NAME = 'javaboychimera-v2';
const ASSETS = ['/', '/index.html', '/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});
```

---

## 2. Real-Device Full Version (BBOS 7.1)

For running on physical BlackBerry hardware, the project uses the RIM JDE toolchain:

1. **Build with RIM JDE / RAPC**
   - Compile Java ME / CLDC 1.1 sources (`/core/` and `/ui/`) via `npx rapc` or Apache Ant (`build.xml`) to generate `JavaBoyChimera.cod` signed with the `0x52494D` RIM mask.
2. **Install via `.jad` on BBOS 7.1**
   - Transfer `.cod` and `.jad` to a BlackBerry Bold 9900/9930 via USB or OTA, grant JSR-75 filesystem permissions, and launch.
3. **Reference Guide**
   - See `/docs/deployment/HOW_TO_RUN_ON_REAL_HARDWARE.md` for complete prerequisites and troubleshooting.

---

## 3. Installation Decision Guide

| Goal | Use this path | Result |
|---|---|---|
| Play Game Boy Color games & use developer tooling on mobile/desktop | Browser Full Version (PWA) | Standalone installable web app with full GBC engine, audio, netplay, and terminal |
| Run native Java ME binaries on BlackBerry Bold 9900 | Real-Device Full Version | Signed `.cod` binary installed on BBOS 7.1 hardware |

---

## 4. Legal & Preservation Notes

- Use only legally owned ROM files.
- JavaBoyChimera is built for retro-preservation, education, and mobile development exploration.
