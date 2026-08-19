# JavaBoyChimera — Device Performance Logs

This document tracks performance on target devices (BlackBerry Bold 9900).

| Device       | ROM Title         | Mapper | Audio  | FPS  | Notes                                  |
|--------------|-------------------|--------|--------|------|----------------------------------------|
| Bold 9900    | Tetris            | None   | Dummy  | 60.0 | Stable 16.6ms frame budget.            |
| Bold 9900    | Super Mario Land  | MBC1   | Dummy  | 59.5 | Minor GC stutter on level transitions. |
| Bold 9900    | Pokemon Crystal   | MBC3   | Dummy  | 58.0 | Slightly heavier due to RTC checking.  |
| Bold 9900    | Legend of Zelda   | MBC5   | Dummy  | 58.0 | Stable 9-bit bank switching.           |

## Audio Bridge Impact
- Currently using `Dummy/Fallback` mode (`AudioBridge.java`) which simulates 16ms Thread.sleep blocks.
- Full APU implementation will require profiling to ensure the DataPusher ring buffer does not drop the target below 55 FPS.
