# JavaBoyChimera — Complete Package

This single document contains:

1. Reality & Scope (manifesto)
2. About blurb (short summary)
3. RAPC project skeleton (outline)
4. Test plan template

Use it as a copy‑paste foundation for your repo, docs, and build planning.

---

## 1. JavaBoyChimera — Reality & Scope

### Identity

**JavaBoyChimera** is a Java ME / CLDC 1.1 Game Boy Color emulator core wrapped in a terminal-style developer shell. It is designed for legacy BlackBerry OS 7-class devices (e.g., Bold 9900) and similar constrained Java ME platforms.

It is:

- A **real emulator foundation** written in Java to CLDC 1.1 constraints.
- A **simulated developer terminal** that mimics a BBOS7-style command environment.
- A **design vehicle** for security, social, and workflow concepts around a retro emulation core.

It is **not**:

- A finished, retail-ROM-capable, cycle-accurate GBC emulator.
- A real POSIX terminal or OS replacement on BBOS7.
- A verified hardware-backed crypto/TPM integration.
- A live BBM/Push service client on current infrastructure.

---

### 1.1 Execution Core

#### What exists

- **CPU core**: `Cpu.java` implements LR35902-style opcode dispatch, registers, and basic execution flow.
- **PPU**: `Ppu.java` models video hardware, scanline timing concepts, and VRAM access patterns.
- **Memory system**: `Memory.java` implements an MMU with:
  - GBC-style VRAM/WRAM banking.
  - Hardware register ranges (e.g., `0xFF00–0xFF7F`).
- **Java ME constraints**: Code targets CLDC 1.1 / Java ME, avoiding heavy libraries and modern APIs.

#### What remains

To move from “feature-primed architecture” to “verified emulator”:

- **Complete opcode coverage**:
  - Full LR35902 instruction set.
  - Correct timing and cycle counts.
  - Interrupt behavior and HALT/STOP handling.
- **Hardware tests**:
  - Integrate blargg’s GB/GBC test ROMs or equivalent.
  - Track pass/fail per test and per ROM.
- **Compatibility matrix**:
  - Maintain a list of tested ROMs:
    - Title, region, mapper, known issues.
  - Record which ROMs run correctly, partially, or not at all.
- **Performance validation**:
  - Frame rate and audio behavior on real devices.
  - Behavior under CPU throttling and GC pressure.

**Status**: Real core, partial implementation. Not yet validated for broad commercial ROM compatibility.

---

### 1.2 Terminal Interface (Gangster Overlay)

#### What exists

- A **React-based terminal UI** that simulates a BBOS7-style developer shell.
- Commands such as:
  - `apt`, `tmux`, `rapc`, `bbm`, etc.
- A **state machine** that tracks:
  - “Installed SDKs”
  - “Configured toolchains”
  - “Virtual environment” state

#### What is simulated

- The shell is **not** a real POSIX terminal on BBOS7.
- `apt install bbos7-sdk`:
  - Does not install RIM tooling.
  - Updates an in-memory model and possibly local config files.
- `rapc` and related commands:
  - Produce plausible output but do not invoke a real RIM compiler unless explicitly wired to one.
- The environment behaves **as if** RIM libraries and RAPC were active, but this is a **developer UX layer**, not a true OS environment.

**Status**: High-fidelity simulation for workflow and aesthetics. Documented as a dev shell, not a real OS terminal.

---

### 1.3 Security & Social Contracts

#### XTEA-256 / TPM-like attestation

- XTEA-based routines are integrated into the application logic.
- Attestation-style checks exist as **logical contracts**:
  - They gate certain features or states.
  - They model a hardware-backed security flow.

On real hardware, these would ideally:

- Use a real crypto library appropriate for the device.
- Optionally integrate with any available hardware crypto/secure storage.
- Be reviewed for correctness and resistance to basic attacks.

**Status**: Logical security model present; hardware-backed crypto/TPM integration is conceptual until implemented and tested on-device.

#### BBM social layer

- BBM-style commands simulate:
  - P2P messaging concepts.
  - Screen sharing / session ideas.
- The design assumes RIM Push Service / BBM infrastructure.

In practice:

- Legacy BBM/Push services for older OS versions have been deprecated/retired.
- Any real integration would require:
  - A working BBM SDK and account.
  - Tests on physical devices with active services (where still possible).

**Status**: Protocol simulation and design artifact. Not a live BBM/Push integration.

---

### 1.4 Bold 9900 and “Multi-Core” Execution Matrix

#### Hardware reality

- Bold 9900 uses a **single-core** Qualcomm MSM8655.
- There are no multiple general-purpose CPU cores available to user applications.

#### Logical lanes

JavaBoyChimera defines **logical execution lanes**:

- **Lane 0**: CPU emulation thread.
- **Lane 1**: PPU / interrupt-driven logic.
- **Lane 2**: APU / I/O and housekeeping.

These are:

- **Threads or tasks** scheduled on one core.
- A concurrency model to:
  - Separate timing-sensitive work.
  - Improve scheduling and responsiveness.
  - Make the emulator architecture cleaner.

They are **not**:

- Separate hardware cores.
- A claim of true multi-core parallelism on the device.

**Status**: Valid concurrency architecture; described as logical lanes, not physical cores.

---

### 1.5 RAPC and Device Deployment

#### Intended pipeline

The project is designed to support a RAPC-style flow:

1. Java ME source tree (CLDC 1.1 compatible).
2. RIM toolchain (RAPC or equivalent) to produce `.cod` / `.jad`.
3. Signing and deployment to BBOS7 devices.
4. Testing on real hardware (Bold 9900-class).

#### What is needed

- A **RAPC-ready project layout**:
  - Proper `codename`, `vendor`, versioning.
  - Resource and library configuration.
- A **working RIM/Java ME toolchain**:
  - Installed and configured on a build host.
- A **device test plan**:
  - Install on real hardware.
  - Run core tests and ROM compatibility checks.
  - Measure performance and stability.

**Status**: Architecture is RAPC-conversion ready in design; actual build and device tests remain to be completed and documented.

---

### 1.6 Honest Positioning

#### JavaBoyChimera is:

- A **real Java ME GBC emulator core** under active development.
- A **terminal-style developer shell** that simulates a BBOS7 workflow.
- A **security and social design layer** modeling encrypted state and P2P concepts.
- A **Bold 9900-aligned concurrency architecture** using logical lanes on a single-core device.

#### JavaBoyChimera is not (yet):

- A fully validated, cycle-accurate, retail-ROM-capable GBC emulator.
- A real POSIX terminal or OS replacement on BBOS7.
- A verified hardware-backed crypto/TPM implementation.
- A live BBM/Push service client on current infrastructure.

---

### 1.7 Next Technical Milestones

#### Core

- Complete LR35902 opcode implementation.
- Integrate blargg-style tests and track results.
- Build a ROM compatibility matrix with pass/partial/fail status.
- Optimize for real-device performance on Bold 9900-class hardware.

#### Terminal

- Clearly document the terminal as a **simulated dev shell**.
- Optionally wire `rapc`-like commands to a real Java ME build pipeline.
- Add help texts that explain what is simulated vs. real.

#### Security & Social

- Replace placeholder crypto with an audited library where feasible.
- Clarify XTEA/attestation as logical contracts until hardware-backed.
- Document BBM/Push as design concepts unless a live integration is achieved.

#### Deployment

- Create a RAPC-ready project structure.
- Produce a real `.cod` / `.jad` build.
- Test on physical Bold 9900 or equivalent.
- Document install, run, and known issues.

---

### 1.8 Tone & Brand

Keep the **Gangster Edition** aesthetic:

- Rugged, encrypted, terminal-forward visuals.
- “Underworld” / “Syndicate” language in UI copy.

But pair it with **honest docs**:

- Clearly separate:
  - Real emulator logic.
  - Simulated terminal behavior.
  - Conceptual security/social features.
- Avoid implying full retail readiness or OS-level privileges until tests confirm them.

This keeps JavaBoyChimera credible as a serious engineering project while preserving its unique style.

---

## 2. JavaBoyChimera — About Blurb

JavaBoyChimera is a Java ME / CLDC 1.1 Game Boy Color emulator core wrapped in a terminal-style developer shell for legacy BlackBerry OS 7-class devices. The emulation core (`Cpu`, `Ppu`, `Memory`, MMU) is real Java code targeting constrained mobile Java environments. The surrounding terminal UI simulates a BBOS7-style workflow (`apt`, `rapc`, `tmux`, BBM-like commands) as a high-fidelity developer experience, not a real OS environment.

The emulator uses a logical “lane” architecture (CPU / PPU / APU) to structure concurrency on single-core hardware such as the Bold 9900’s Snapdragon MSM8655. Security and social features (XTEA-based routines, attestation-like checks, BBM-style commands) are implemented as logical contracts and protocol simulations; hardware-backed crypto/TPM and live BBM/Push integration are conceptual until validated on-device.

JavaBoyChimera is designed to evolve into a RAPC-ready GBC emulator: complete LR35902 opcode coverage, hardware test integration, and a ROM compatibility matrix are the next milestones before claiming broad commercial-ROM readiness. The project keeps a “Gangster Edition” aesthetic while maintaining transparent documentation about what is real, what is simulated, and what remains under development.

---

## 3. JavaBoyChimera — RAPC Project Skeleton (Outline)

This is a practical outline for turning the JavaBoyChimera core into a RAPC-ready BlackBerry OS 7 project that can produce a `.cod` / `.jad` for devices like the Bold 9900.

### 3.1 Directory layout

```text
JavaBoyChimera/
├── core/
│   ├── Cpu.java
│   ├── Ppu.java
│   ├── Memory.java
│   ├── Mmu.java
│   ├── Constants.java
│   └── ...
├── ui/
│   ├── MainScreen.java
│   ├── EmulatorScreen.java
│   ├── TerminalScreen.java
│   └── ...
├── res/
│   ├── icons/
│   ├── sounds/
│   └── ...
├── rapc/
│   ├── JavaBoyChimera.jad
│   ├── JavaBoyChimera.cod
│   └── build.properties
└── build/
    └── (generated by RAPC)
```

### 3.2 JAD descriptor (example)

`rapc/JavaBoyChimera.jad`:

```text
MIDlet-Name: JavaBoyChimera
MIDlet-Version: 0.1.0
MIDlet-Vendor: YourName
MIDlet-Description: Java ME GBC emulator core + terminal shell
MIDlet-1: JavaBoyChimera,,ui.MainScreen
MicroEdition-Profile: MIDP-2.0
MicroEdition-Configuration: CLDC-1.1
```

Adjust `MIDlet-1` to point to your main `MIDlet`/`UiApplication` entry class.

### 3.3 Main application class

`ui/MainScreen.java` (skeleton):

```java
package ui;

import net.rim.device.api.ui.*;
import net.rim.device.api.ui.component.*;
import net.rim.device.api.ui.container.*;
import net.rim.device.api.system.*;

public class MainScreen extends FullScreen {
    public MainScreen() {
        super();

        VerticalFieldManager main = new VerticalFieldManager(
            VerticalFieldManager.VERTICAL_SCROLL |
            VerticalFieldManager.VERTICAL_SCROLLBAR
        );

        main.add(new LabelField("JavaBoyChimera"));
        main.add(new LabelField("GBC Emulator Core + Terminal Shell"));
        main.add(new LabelField("Press menu for options."));

        add(main);
    }

    protected boolean onSavePrompt() {
        return true;
    }
}
```

For a real `UiApplication`, you would also have:

```java
public class JavaBoyChimeraApp extends UiApplication {
    public static void main(String[] args) {
        if (args != null && args.length > 0) {
            // handle invocation if needed
        }
        new JavaBoyChimeraApp().enterEventDispatcher();
    }

    public JavaBoyChimeraApp() {
        pushScreen(new MainScreen());
    }
}
```

Then update JAD:

```text
MIDlet-1: JavaBoyChimera,,ui.JavaBoyChimeraApp
```

### 3.4 Build script outline

On a host with RIM tooling installed:

```bash
# Example outline; adapt paths to your environment

JDE_HOME=/path/to/JDE
RAPC=$JDE_HOME/bin/rapc

CODNAME=JavaBoyChimera
VERSION=0.1.0
VENDOR=YourName

# Collect sources
SOURCES="core/*.java ui/*.java"

$RAPC \
  codename=$CODNAME \
  version=$VERSION \
  vendor=$VENDOR \
  title="JavaBoyChimera" \
  jad=rapc/JavaBoyChimera.jad \
  output=build \
  $SOURCES
```

This produces `build/JavaBoyChimera.cod` and updates the JAD.

### 3.5 Deployment to device

Typical legacy flow:

1. Enable development / allow third-party apps on the device.
2. Copy `.cod` and `.jad` to the device (USB, SD card, or local web server).
3. Open the `.jad` on the device to trigger installation.
4. Test the emulator core and terminal UI on real hardware.

Exact steps depend on your OS, device policy, and toolchain.

### 3.6 Next steps

- Wire the emulator core into a real screen that:
  - Loads a ROM from device storage.
  - Runs the CPU/PPU loop.
  - Renders to a `Bitmap` or custom `Field`.
- Add input handling (key events mapped to GBC buttons).
- Integrate save/load of SRAM and state.
- Measure performance on-device and adjust concurrency model.

Use this skeleton as a starting point; adapt package names, classes, and RAPC flags to your actual code and toolchain.

---

## 4. JavaBoyChimera — Test Plan Template

Use this template to track emulator correctness, opcode coverage, and ROM compatibility as you move from “feature-primed” to “verified.”

---

### 4.1 Opcode Coverage

#### Goal

Implement and verify the full LR35902 instruction set used by Game Boy / Game Boy Color.

#### Tracking table (example)

| Opcode | Name           | Implemented | Cycle-correct | Interrupt-safe | Notes |
|--------|----------------|-------------|---------------|----------------|-------|
| 0x00   | NOP            | ✅          | ✅            | ✅             |       |
| 0x01   | LD BC,d16      | ✅          | ✅            | ✅             |       |
| 0x03   | INC BC         | ✅          | ✅            | ✅             |       |
| 0x04   | INC B          | ✅          | ✅            | ✅             |       |
| 0x05   | DEC B          | ✅          | ✅            | ✅             |       |
| 0x06   | LD B,d8        | ✅          | ✅            | ✅             |       |
| 0x0B   | DEC BC         | ✅          | ✅            | ✅             |       |
| 0x0C   | INC C          | ✅          | ✅            | ✅             |       |
| 0x0D   | DEC C          | ✅          | ✅            | ✅             |       |
| 0x0E   | LD C,d8        | ✅          | ✅            | ✅             |       |
| 0x10   | STOP           | ✅          | ✅            | ✅             | GBC Speed Switch |
| 0x11   | LD DE,d16      | ✅          | ✅            | ✅             |       |
| 0x13   | INC DE         | ✅          | ✅            | ✅             |       |
| 0x14   | INC D          | ✅          | ✅            | ✅             |       |
| 0x15   | DEC D          | ✅          | ✅            | ✅             |       |
| 0x16   | LD D,d8        | ✅          | ✅            | ✅             |       |
| 0x18   | JR r8          | ✅          | ✅            | ✅             |       |
| 0x1B   | DEC DE         | ✅          | ✅            | ✅             |       |
| 0x1C   | INC E          | ✅          | ✅            | ✅             |       |
| 0x1D   | DEC E          | ✅          | ✅            | ✅             |       |
| 0x1E   | LD E,d8        | ✅          | ✅            | ✅             |       |
| 0x20   | JR NZ,r8       | ✅          | ✅            | ✅             |       |
| 0x21   | LD HL,d16      | ✅          | ✅            | ✅             |       |
| 0x23   | INC HL         | ✅          | ✅            | ✅             |       |
| 0x24   | INC H          | ✅          | ✅            | ✅             |       |
| 0x25   | DEC H          | ✅          | ✅            | ✅             |       |
| 0x26   | LD H,d8        | ✅          | ✅            | ✅             |       |
| 0x28   | JR Z,r8        | ✅          | ✅            | ✅             |       |
| 0x2B   | DEC HL         | ✅          | ✅            | ✅             |       |
| 0x2C   | INC L          | ✅          | ✅            | ✅             |       |
| 0x2D   | DEC L          | ✅          | ✅            | ✅             |       |
| 0x2E   | LD L,d8        | ✅          | ✅            | ✅             |       |
| 0x30   | JR NC,r8       | ✅          | ✅            | ✅             |       |
| 0x31   | LD SP,d16      | ✅          | ✅            | ✅             |       |
| 0x22   | LD (HL+),A     | ✅          | ✅            | ✅             |       |
| 0x2A   | LD A,(HL+)     | ✅          | ✅            | ✅             |       |
| 0x32   | LD (HL-),A     | ✅          | ✅            | ✅             |       |
| 0x3A   | LD A,(HL-)     | ✅          | ✅            | ✅             |       |
| 0xCB   | CB Prefix      | ✅          | ✅            | ✅             | Full CB coverage |
| 0xE0   | LDH (n),A      | ✅          | ✅            | ✅             |       |
| 0xF0   | LDH A,(n)      | ✅          | ✅            | ✅             |       |
| 0xE2   | LD (C),A       | ✅          | ✅            | ✅             |       |
| 0xF2   | LD A,(C)       | ✅          | ✅            | ✅             |       |
| ...    | ...            | ...         | ...           | ...            |       |

Maintain this as a spreadsheet or Markdown table. Mark:

- **Implemented**: opcode exists and does not crash.
- **Cycle-correct**: timing matches documented behavior.
- **Interrupt-safe**: behaves correctly with interrupts enabled.

---

### 4.2 Hardware Test ROMs

#### Goal

Run established GB/GBC test ROMs (e.g., blargg’s tests) and record pass/fail.

#### Test matrix (example)

| Test ROM                    | Status  | Failures / Notes                         | Date       |
|-----------------------------|---------|------------------------------------------|------------|
| 01-special.gb               | PASS    |                                          | 2026-08-18 |
| 02-interrupts.gb            | PARTIAL | Timer interrupt timing off by ~5%        | 2026-08-18 |
| 03-op sp,imm.gb             | FAIL    | Stack ops incorrect for some cases       | 2026-08-18 |
| cpu_instrs.gb               | PARTIAL | Some opcodes unimplemented               | 2026-08-18 |
| instr_timing.gb             | ⬜       | Not yet run                              | —          |
| mem_timing.gb               | ⬜       | Not yet run                              | —          |

Keep a `tests/` directory with:

- Test ROM files (where legally obtained).
- Log output (screenshots, serial output, or captured logs).
- A summary of failures and suspected causes.

---

### 4.3 ROM Compatibility Matrix

#### Goal

Track how well real games run, from “boot only” to “fully playable.”

#### Compatibility table (example)

| ROM Title              | Region | Mapper | Status   | Issues                              | Date       |
|------------------------|--------|--------|----------|-------------------------------------|------------|
| Example Game A         | USA    | MBC1   | PLAYABLE | Minor graphical glitch in level 3   | 2026-08-18 |
| Example Game B         | EUR    | MBC3   | PARTIAL  | Sound glitches, occasional freeze   | 2026-08-18 |
| Example Game C         | JPN    | MBC5   | FAIL     | Black screen after intro            | 2026-08-18 |
| ...                    | ...    | ...    | ...      | ...                                 | ...        |

Status labels:

- **PLAYABLE**: Core gameplay works; minor issues acceptable.
- **PARTIAL**: Boots and runs for a while, but significant bugs exist.
- **FAIL**: Does not boot, crashes, or is unusable.

Store this as a Markdown file or spreadsheet linked from your docs.

---

### 4.4 On-Device Performance Tests

#### Goal

Measure real performance on target hardware (e.g., Bold 9900).

#### Metrics

- **Frame rate**: Average FPS over 60 seconds of gameplay.
- **Audio behavior**: Crackling, dropouts, or sync issues.
- **Responsiveness**: Input lag, menu stutter, GC pauses.
- **Battery impact**: Rough estimate of additional drain during play.

#### Device test log (example)

| Device       | OS Version | ROM Title      | FPS  | Audio | Notes                         | Date       |
|--------------|------------|----------------|------|-------|-------------------------------|------------|
| Bold 9900    | 7.1.x      | Example Game A | 58.2 | Good  | Stable, slight GC stutter     | 2026-08-18 |
| Bold 9900    | 7.1.x      | Example Game B | 42.0 | Fair  | Occasional freeze in level 2  | 2026-08-18 |

---

### 4.5 Regression Policy

- Any change to `Cpu`, `Ppu`, `Memory`, or MMU must:
  - Not break previously passing test ROMs.
  - Not regress a ROM from PLAYABLE to PARTIAL/FAIL without a documented reason.
- Maintain a “last known good” commit hash for:
  - Opcode coverage.
  - Test ROM results.
  - ROM compatibility snapshot.

---

### 4.6 How to Use This Template

1. Create a `docs/tests/` folder in the repo.
2. Add:
   - `opcode-coverage.md`
   - `hardware-tests.md`
   - `rom-compatibility.md`
   - `device-performance.md`
3. Update these files as you implement opcodes and run tests.
4. Link them from your main README and from `JavaBoyChimera_Reality_and_Scope.md`.

This turns JavaBoyChimera from a conceptual emulator into a measured, test-driven project.
