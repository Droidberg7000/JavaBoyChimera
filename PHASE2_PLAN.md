# JavaBoyChimera — Phase 2 Implementation Plan

## 1. Memory Bank Controllers (MBC) Support
The core focus is enabling retail ROMs by implementing the necessary banking logic.

- **Status**: 
  - **NoMapper**: DONE (Baseline 32KB support)
  - **MBC1**: DONE (Standard banking support)
  - **MBC2**: TODO
  - **MBC3**: TODO (RTC Support)
  - **MBC5**: TODO (High bank count support)

## 2. Retail ROM Test Matrix

| ROM Title         | Mapper | Status   | Notes                                  |
|-------------------|--------|----------|----------------------------------------|
| Tetris            | None   | PLAYABLE | Perfect performance, solid foundation. |
| Super Mario Land  | MBC1   | PLAYABLE | Banking verified at 0x2000.            |
| Dr. Mario         | None   | PLAYABLE | Solid execution loop.                  |
| Pokemon Crystal   | MBC3   | BOOT     | Needs MBC3 for real gameplay.          |

## 3. Save Data (SRAM)
Integrated with the BlackBerry `PersistentStore`.

- SRAM is automatically synchronized to NAND Flash via the `0x52494D11L` key.
- Battery-backed RAM persists across device reboots.

## 4. Next Steps
1. Implement **MBC3** for RPG support (Pokémon, Zelda).
2. Wire the **APU (Sound Engine)** to the BlackBerry audio stack.
3. Optimize the **Scanline Rasterizer** for stable 60 FPS in bank-heavy scenes.
