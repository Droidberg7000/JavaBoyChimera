# Home Installation Guide (Browser Demo)

This guide explains how to “install” the JavaBoyChimera browser demo to your device’s home screen or app launcher for quick, app-like access. This is purely a convenience feature for the web-based Gangster Overlay Terminal; it does not affect the real-device deployment flow.

---

## 1. What “Add to Home” Means Here

- The browser demo runs as a **web app** in your mobile or desktop browser.
- “Add to Home” creates a **shortcut** that:
  - Opens the app in a standalone window (no browser UI).
  - Behaves like a native app icon on your home screen or dock.
- This does **not**:
  - Install a `.cod` on a BlackBerry.
  - Change any emulator logic or ROM handling.
  - Replace the real-device installation described in `HOW_TO_RUN_ON_REAL_HARDWARE.md`.

---

## 2. Mobile Devices

### 2.1 iOS (Safari)

1. Open the JavaBoyChimera web app in **Safari**.
2. Tap the **Share** button (square with an arrow).
3. Tap **“Add to Home Screen”**.
4. Optionally rename the shortcut (e.g., “JavaBoy Chimera”).
5. Tap **Add**.
6. An icon appears on your home screen; tap it to launch the app in full-screen mode.

### 2.2 Android (Chrome)

1. Open the JavaBoyChimera web app in **Chrome**.
2. Tap the **menu** (three dots) in the top-right.
3. Tap **“Add to Home screen”** (or “Install app” if PWA is supported).
4. Confirm the name and tap **Add** / **Install**.
5. An icon appears in your app drawer or on the home screen; tap it to launch.

### 2.3 Other Mobile Browsers

Look for options like:

- “Add to Home screen”
- “Install app”
- “Add page shortcut”

These are typically in the browser’s menu or share sheet.

---

## 3. Desktop / Laptop

### 3.1 Chrome / Edge (Windows, macOS, Linux)

1. Open the JavaBoyChimera web app.
2. Click the **menu** (three dots).
3. Choose:
   - **“Install JavaBoyChimera…”** (if shown as a PWA), or
   - **“More tools” → “Create shortcut…”** (Chrome), or
   - **“Apps” → “Install this site as an app”** (Edge).
4. Name the shortcut and confirm.
5. The app appears:
   - In your OS app list / dock.
   - As a desktop shortcut (depending on OS and browser).

### 3.2 Safari (macOS)

1. Open the app in **Safari**.
2. From the menu bar, choose **File → Add to Dock…** (or similar, depending on macOS version).
3. Name the shortcut and confirm.
4. An icon appears in your Dock for quick access.

---

## 4. Using the Home-Screen App

Once installed:

- Tap/click the icon to launch JavaBoyChimera directly.
- The app opens in a **standalone window** (no browser tabs, address bar, or bookmarks UI).
- All existing features remain:
  - Gangster Overlay Terminal.
  - Live memory/timing telemetry.
  - System logs.
  - Simulated build commands (`npm run build`, `npx rapc`, etc.).

To remove:

- Long-press the icon (mobile) or use your OS’s app management (desktop) and choose **Remove** / **Uninstall**.

---

## 5. Relation to Real-Device Deployment

- This “home install” is **only for the browser demo**.
- For running on a real BlackBerry Bold 9900, follow:
  - `HOW_TO_RUN_ON_REAL_HARDWARE.md`
- That guide covers:
  - RIM JDE / RAPC compilation.
  - `.cod` / `.jad` generation.
  - Installation on BBOS 7.1 hardware.

Use the home-screen shortcut for convenient daily development and testing in the browser; use the RIM toolchain for real-device builds.
