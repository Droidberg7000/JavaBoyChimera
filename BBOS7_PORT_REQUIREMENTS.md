# JavaBoyChimera — BlackBerry OS 7 Port Requirements & Specification

> **Notice:** The accompanying web interface is a **Design Mockup & Web Simulator Prototype**. It is designed for interactive visual demonstration, layout evaluation, and local web testing. Native deployment to physical BlackBerry Bold 9900/9930 hardware requires compilation into RIM `.cod` executable binaries via the BlackBerry Java SDK / JDE toolchain.

---

## 1. Display Mathematics & Layout Specifications

| Dimension / Parameter | Value | Notes |
| :--- | :--- | :--- |
| **Target Device** | BlackBerry Bold 9900 / 9930 | Hardware reference layout |
| **Native Display Resolution** | **640 × 480** pixels | Fixed landscape orientation |
| **Source Framebuffer** | **160 × 144** pixels | Game Boy / Game Boy Color hardware standard |
| **Scaling Factor** | **3× Integer Scaling** | Direct nearest-neighbor pixel multiplication |
| **Viewport Dimensions** | **480 × 432** pixels | $160 \times 3 = 480$ px width, $144 \times 3 = 432$ px height |
| **Horizontal Border Margins** | **80 pixels** left & right | Neutral dark navy (`#090d16`) border |
| **Vertical Border Margins** | **24 pixels** top & bottom | Neutral dark navy (`#090d16`) border |
| **Input Mapping** | Physical QWERTY + Hardware Buttons + Touchscreen | W/A/S/D D-Pad, O/K Buttons. Dial (Green) & End (Red) as standard L & R bumper triggers. Trackpad for UI pointer. Liquid Graphics 2.8" Capacitive Touch Screen for on-screen touch D-Pad/AB controls and swipe tab gestures (`net.rim.device.api.ui.TouchEvent`). |

### GBA Display Comparison (Non-Supported Reference)
* **GBA Native Framebuffer:** $240 \times 160$ pixels
* **2× Scale Viewport:** $480 \times 320$ pixels (fits with borders inside $640 \times 480$).
* **3× Scale Viewport:** $720 \times 480$ pixels — **Exceeds $640\text{ px}$ display width ($720\text{ px} > 640\text{ px}$)**.

---

## 2. Software Compatibility Policy

### Supported Formats
* **Game Boy (`.gb`)**: 8-bit Sharp LR35902 CPU, 160×144 2-bpp grayscale tile maps.
* **Game Boy Color (`.gbc`)**: 8-bit Sharp LR35902 CPU at 8.38 MHz double-speed, 4-bpp palette registers, CRAM memory banks.

### Rejected Formats
* **Game Boy Advance (`.gba`)**: **NOT SUPPORTED**.
* **Nintendo Entertainment System (`.nes`)**: **NOT SUPPORTED**.
* **Sega Master System / Game Gear / Genesis (`.sms`, `.gen`, `.md`, `.smd`)**: **NOT SUPPORTED**.
* **Rejection Messages:**
  > `GBA ROMs are not supported. JavaBoyChimera supports Game Boy (.gb) and Game Boy Color (.gbc) software only.`
  > `NES and Sega ROMs are not supported. JavaBoyChimera supports Game Boy (.gb) and Game Boy Color (.gbc) software only.`

---

## 3. GBA, NES, and Sega Non-Support Rationale

Extending the MeBoy core (`Dmgcpu.java`) to emulate non-Game Boy platforms (GBA, NES, or Sega consoles) is fundamentally out of scope due to core architectural incompatibilities:

1. **GBA (ARM7TDMI Architecture):**
   * **CPU & Instruction Set:** 32-bit ARM7TDMI RISC core running at $16.78\text{ MHz}$ with dual ARM/THUMB instruction decoders, hardware barrel shifters, and 16 32-bit registers versus the Sharp LR35902 8-bit Z80-like core at $4.19 / 8.38\text{ MHz}$.
   * **Memory & PPU:** Requires 32 KB IWRAM, 256 KB EWRAM, 96 KB VRAM, affine matrix rotation/scaling (Modes 1 & 2), and DirectSound DMA channels.

2. **NES (Ricoh 2A03 / 6502 Architecture):**
   * **CPU & PPU:** Ricoh 2A03 (NMOS 6502 core without decimal mode) running at $1.79\text{ MHz}$ paired with a custom Ricoh 2C02 Picture Processing Unit (PPU) utilizing custom pattern tables, nametables, and sprite OAM evaluation logic.
   * **Core Incompatibility:** `Dmgcpu.java` implements Sharp LR35902 opcodes, which use completely different instruction encodings, flags, and memory-mapped IO than the 6502/2A03.

3. **Sega Master System / Genesis (Z80 & Motorola 68000 Architecture):**
   * **Sega Master System / Game Gear:** Z80 CPU at $3.58\text{ MHz}$ with a Texas Instruments SN76489 PSG audio generator and VDP video display processor.
   * **Sega Genesis / Mega Drive:** Dual-CPU architecture featuring a 16/32-bit Motorola 68000 main processor at $7.67\text{ MHz}$ alongside a Z80 co-processor, Yamaha YM2612 FM synthesizer, and Genesis VDP (320×224 / 256×224 resolution).
   * **Core Incompatibility:** Although the Game Boy CPU shares Z80 ancestry, the Sharp LR35902 lacks Z80 index registers (IX/IY), shadow registers (AF'/BC'/DE'/HL'), and I/O port instructions (`IN`/`OUT`). It cannot execute native Z80 or M68000 code.

---

## 4. Native BBOS 7 Porting Implementation Checklist

To transition from the React/TypeScript web simulator prototype to a native BlackBerry OS 7 application package, the following pipeline steps are required:

- [ ] **Java Source Code Base:** Maintain pure Java ME (CLDC 1.1 / MIDP 2.0) source files (`MeBoy.java`, `Dmgcpu.java`, `GBCanvas.java`, `GraphicsChip.java`).
- [ ] **RIM BlackBerry API Bindings:** Utilize `net.rim.device.api.ui.TouchEvent`, `NavigationEvent`, and `TrackpadListener` for native optical trackpad event handling (swipes and clicks), alongside `net.rim.device.api.system.PersistentStore` for data and `Bitmap` for rendering.
- [ ] **Toolchain Compilation:** Compile Java source files using the BlackBerry Java Development Environment (JDE) / RAPC compiler.
- [ ] **Executable Packaging:** Output native `.cod` binary modules (and `.jad` / `.alx` descriptors where required).
- [ ] **Simulator & Hardware Verification:** Validate timing, key responsiveness, audio throughput, and memory consumption on an actual BlackBerry Bold 9900/9930 handset or official BlackBerry Smartphone Simulator.
- [ ] **No Web Runtime Dependencies:** Ensure zero reliance on Node.js, Vite, React, browser `localStorage`, Cloud SQL, or web API endpoints in the final native `.cod` release package.

---

## 5. Network Connectivity & Storage API Requirements (Native Java)

When deployed as a native RIM Java `.cod` application, JavaBoyChimera utilizes the native BlackBerry OS 7 APIs for network communication and storage access:

### A. Network & Data Connectivity Stack
JavaBoyChimera leverages the J2ME Generic Connection Framework (GCF) (`javax.microedition.io.Connector`) alongside RIM extension parameters for multi-transport network routing:

| Transport Type | Connection Parameter / API | Application Usage |
| :--- | :--- | :--- |
| **WLAN / Wi-Fi** | `;interface=wifi` / `net.rim.device.api.system.WLANInfo` | High-speed local network transfer & updates |
| **Direct Cellular TCP** | `;deviceside=true` | Direct carrier IP socket/HTTP connections |
| **BlackBerry Internet Service (BIS)** | `;deviceside=false;ConnectionUID=...` | Routed through RIM infrastructure proxy |
| **BlackBerry Enterprise Server (BES)** | `;deviceside=false` | Enterprise IT policy routed data connections |
| **Cellular APN Fallback** | `;CarrierIP=...;apn=...` | Custom carrier APN configuration |

### B. Device Storage & File System (JSR 75 FileConnection)
File access and storage management rely on the JSR 75 FileConnection API (`javax.microedition.io.file.FileConnection`) and the RIM Persistent Store API:

| Storage Location | URI / API Pathway | Usage in JavaBoyChimera |
| :--- | :--- | :--- |
| **Internal Device Memory** | `file:///store/home/user/documents/JavaBoy/` | Default directory for save states (`.sav`), configurations, and internal ROM cache |
| **External MicroSD Storage** | `file:///SDCard/JavaBoy/` | MicroSD card directory for loading user `.gb` / `.gbc` ROM files and exporting backups |
| **RIM Persistent Store** | `net.rim.device.api.system.PersistentStore` | Fast, low-overhead key-value storage for emulator runtime settings and ChiptuneLab pattern presets |

---

## 6. Additional Standalone Feature Specifications
* **ChiptuneLab:** For a design-only specification covering a ROM-free Game Boy-style 4-channel sound playground and 16-step beat sequencer targeted for future BlackBerry OS 7 Java development, see [`ChiptuneLab.md`](./ChiptuneLab.md).

