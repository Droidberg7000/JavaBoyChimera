# JavaBoyChimera — BlackBerry OS 7 Game Boy Color Emulator

JavaBoyChimera is a high-performance, native Game Boy Color emulator ported specifically for **BlackBerry OS 7.1** devices (reference hardware: **BlackBerry Bold 9900/9930**).

> **LEGAL NOTICE**: JavaBoyChimera contains NO copyrighted game ROMs, BIOS dumps, or proprietary game assets. Users must provide their own legally obtained ROMs.

## Current Status: Phase 1 Complete ✅
- **CPU Core**: 100+ opcodes implemented, full CB prefix support.
- **Display**: 60 FPS loop with 2x nearest-neighbor scaling (320x288).
- **Harness**: Embedded boot-test ROM for hardware verification.
- **Loader**: File-system based ROM loader infrastructure.

## Directory Structure
- `core/`: LR35902 CPU, PPU, APU, and MMU logic (CLDC 1.1 compliant).
- `ui/`: Native BlackBerry OS 7 UI components (`net.rim.device.api.ui`).
- `docs/`: Phase reports, opcode tables, and implementation guides.
- `src/`: React-based "Gangster Edition" Terminal Overlay simulation.

## Reference Target
- **Hardware**: BlackBerry Bold 9900 / 9930
- **OS**: BlackBerry OS 7.0 / 7.1
- **Input**: Physical QWERTY Keyboard + Trackpad

## Documentation
- [Phase 1 Report](docs/phase1/PHASE1_REPORT.md)
- [Implementation Guide](JavaBoyChimera_Full_Implementation_Guide.md)
- [Opcode Coverage](JavaBoyChimera_Complete_Package.md)
