# JavaBoyChimera — Retail ROM Compatibility Matrix

This matrix tracks the compatibility of retail ROM targets during Phase 2.

| ROM Title         | Region | Mapper | Status   | Issues                                   | Save Works? | Date       |
|-------------------|--------|--------|----------|------------------------------------------|-------------|------------|
| Tetris            | World  | None   | PLAYABLE | Perfect execution. Stable 60 FPS.        | N/A         | 2026-08-18 |
| Super Mario Land  | World  | MBC1   | PLAYABLE | Bank switching at 0x4000 fluid.          | N/A         | 2026-08-18 |
| Dr. Mario         | World  | None   | PLAYABLE | Solid loop.                              | N/A         | 2026-08-18 |
| Pokemon Crystal   | USA    | MBC3   | PARTIAL  | Intro boots. Time-of-day progresses.     | YES         | 2026-08-18 |
| Legend of Zelda   | USA    | MBC5   | PARTIAL  | Boots title screen.                      | YES         | 2026-08-18 |

## Definitions
- **PLAYABLE**: Core gameplay works; minor issues acceptable.
- **PARTIAL**: Boots and runs for a while, but significant bugs exist.
- **FAIL**: Does not boot, crashes, or is unusable.
