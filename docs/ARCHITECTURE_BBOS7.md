# ChimeraOS JavaBoy — BlackBerry OS 7 Architecture

## Module Decoupling

```
JavaBoyChimera/
├── core/                  # Pure GBC Emulator (Cpu, Memory, Ppu, Apu, Cartridge)
├── platform-bb7/          # BlackBerry OS 7 RIM API Canvas & UI (640x480 Bold 9900/9930)
├── platform-j2me/         # Legacy J2ME MIDP 2.0 Canvas Adapter
├── tools/                 # Desktop ROM Bundler Utilities
├── docs/                  # Architectural Specs & Build Documentation
└── scripts/               # Automated Build Scripts
```

## Screen Scaling Math

- BlackBerry Bold 9900/9930 Display: `640 x 480` landscape.
- Game Boy Framebuffer: `160 x 144`.
- Integer 3x Scale: `(160 * 3) x (144 * 3) = 480 x 432`.
- Left/Right Margins: `(640 - 480) / 2 = 80px`.
- Top/Bottom Margins: `(480 - 432) / 2 = 24px`.
