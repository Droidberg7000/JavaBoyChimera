# How to Run JavaBoyChimera on Real BlackBerry Hardware

This guide explains how to take the JavaBoyChimera core from the browser preview environment and deploy it as a real `.cod` application on a BlackBerry Bold 9900 (or similar BBOS 7.1 device).

---

## 1. Browser Demo vs. Real-Device Flow

**Browser preview:**

- Runs the **Gangster Overlay Terminal** (React-based) for testing, telemetry, and simulated build commands.
- Shows the Java ME / CLDC 1.1 source code (`/core/` and `/ui/`) and simulates RAPC builds and device behavior.
- Does **not** execute code on an actual BlackBerry device.

**Real device flow:**

- The actual game engine is written in **Java ME / CLDC 1.1** and uses RIM APIs (`net.rim.device.api.*`).
- To run on hardware, you must:
  - Compile the sources with the **RIM JDE / RAPC** toolchain.
  - Produce a `.cod` (and optionally a `.jad`) file.
  - Install that file on a BBOS 7.1 device via USB, Desktop Software, or OTA.

---

## 2. Prerequisites

### 2.1 Toolchain

- **RIM JDE 7.1** (or equivalent BBOS 7.1 SDK):
  - Provides `rapc.exe` (compiler/preverifier).
  - Provides `net_rim_api.jar` (RIM APIs).
- **Java SE 6 or 7** (as required by your JDE version).
- A **Windows** host (typical for legacy RIM tooling) or a compatible environment.

### 2.2 Target Hardware

- **BlackBerry Bold 9900 / 9930** (or similar) running **OS 7.1**.
- Device must allow third-party applications (standard for user-installed apps).

### 2.3 ROM Files

- Legally owned Game Boy / Game Boy Color ROMs (`.gb` / `.gbc`).
- Place them on the device’s microSD card in:

  ```text
  file:///store/home/user/documents/JavaBoyChimera/roms/
  ```

  or a similar path you configure in the app.

---

## 3. Project Layout (for the RIM Toolchain)

Organize your sources for RAPC, for example:

```text
JavaBoyChimera/
├── core/
│   ├── Cpu.java
│   ├── Ppu.java
│   ├── Memory.java
│   ├── Mmu.java
│   ├── mapper/
│   │   ├── Mapper.java
│   │   ├── NoMapper.java
│   │   ├── Mbc1Mapper.java
│   │   └── Mbc3Mapper.java
│   ├── Cartridge.java
│   ├── RomLoader.java
│   └── ...
├── ui/
│   ├── JavaBoyChimeraApp.java
│   ├── MainScreen.java
│   ├── EmulatorScreen.java
│   └── ...
├── rapc/
│   └── JavaBoyChimera.jad
└── build/
    └── (generated .cod/.jad)
```

Adjust paths to match your actual project.

---

## 4. Compilation Workflow (RAPC)

### 4.1 Preverification (if required by your setup)

If your toolchain requires explicit preverification:

```bash
preverify -classpath "net_rim_api.jar" ^
  -d build/preverified ^
  core/*.java core/mapper/*.java ui/*.java
```

Key rules for CLDC 1.1 compliance:

- No generics.
- No lambdas or inner classes that rely on unsupported features.
- No reflection or heavy Java SE APIs.

### 4.2 RAPC Execution

Compile with RAPC, specifying:

- Codename, version, vendor.
- Output directory.
- JAD descriptor.
- RIM signature mask (e.g., `0x52494D`).

Example (Windows-style):

```bash
rapc ^
  codename=JavaBoyChimera ^
  version=0.2.0 ^
  vendor=YourName ^
  title="JavaBoyChimera" ^
  jad=rapc/JavaBoyChimera.jad ^
  output=build ^
  0x52494D ^
  core/*.java ^
  core/mapper/*.java ^
  ui/*.java
```

This produces:

- `build/JavaBoyChimera.cod`
- Updated `rapc/JavaBoyChimera.jad`

Adjust flags and paths to match your JDE version and project structure.

---

## 5. Installation on Bold 9900

### 5.1 Transfer Files

Copy `JavaBoyChimera.cod` and `JavaBoyChimera.jad` to the device using one of:

- **USB mass storage** (copy to a folder on the SD card).
- **BlackBerry Desktop Software** (application loader).
- **Web server** for OTA (host the files and open the `.jad` URL on the device).

### 5.2 Install via JAD

On the device:

1. Open the **File Manager** or **Browser**.
2. Navigate to the `.jad` file.
3. Tap it to start installation.
4. When prompted, grant **JSR-75 filesystem permissions** (required for ROM/saves access).
5. After installation, launch **JavaBoyChimera** from the app tray.

### 5.3 Configure ROM Path

In the app:

- Use the menu to select “Load ROM” or similar.
- Point to your ROM directory, e.g.:

  ```text
  file:///store/home/user/documents/JavaBoyChimera/roms/
  ```

- Select a `.gb` or `.gbc` file to start emulation.

---

## 6. Troubleshooting

### 6.1 Installation Failures

- **“Invalid JAD/COD”**:
  - Ensure the JAD and COD match (same name, compatible versions).
  - Rebuild with RAPC and re-copy both files.
- **“Application cannot be installed”**:
  - Check OS version (must be BBOS 7.x compatible).
  - Ensure the device allows third-party apps.

### 6.2 Runtime Issues

- **ROM not found**:
  - Verify the path on the SD card.
  - Ensure JSR-75 permissions were granted.
- **Black screen / freeze**:
  - Try a known-simple ROM (e.g., a small homebrew or 32 KB title).
  - Check logs (if available) or re-run with a simpler ROM to isolate MBC issues.
- **Save not persisting**:
  - Confirm that the ROM is battery-backed.
  - Ensure the app is not being force-closed before it can write SRAM.

### 6.3 Build Issues

- **Preverify/RAPC errors**:
  - Remove any unsupported Java features (generics, lambdas, reflection).
  - Ensure all RIM imports resolve against `net_rim_api.jar`.
- **Missing classes**:
  - Verify that all source files are included in the RAPC command.
  - Check package names and directory structure.

---

## 7. Reference Documentation

For deeper context, see:

- **Manifesto & Scope:**  
  `JavaBoyChimera_Reality_and_Scope.md`
- **All Phases Master Plan:**  
  `JavaBoyChimera_All_Phases_Master_Plan.md`
- **Phase 2 Summary:**  
  `JavaBoyChimera_Phase2_Complete_Summary.md`
- **Phase 2 Completion Checklist:**  
  `JavaBoyChimera_Phase2_Completion_Checklist.md`

These documents describe the architecture, MBC/RTC design, test strategy, and overall roadmap.

---

## 8. Legal and Ethical Notes

- Only use ROMs you **legally own** (e.g., dumped from your own cartridges).
- Do not distribute copyrighted ROMs.
- This emulator is for **preservation, education, and personal use**.

---

Follow this guide to move from the browser-based developer cockpit to a real, running JavaBoyChimera application on your BlackBerry Bold 9900.
