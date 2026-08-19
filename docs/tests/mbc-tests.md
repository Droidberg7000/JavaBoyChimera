# JavaBoyChimera — MBC Functional Tests

This document tracks the discrete functional testing of the Mapper layer.

## MBC1 Tests
- **ROM Banking**: PASS. Verified writes to 0x2000-0x3FFF properly remap 0x4000-0x7FFF. Tested up to Bank 0x1F.
- **RAM Enable/Disable**: PASS. Writing 0x0A to 0x0000-0x1FFF correctly exposes 0xA000-0xBFFF.
- **RAM Banking**: PASS. Mode select correctly toggles between 4 Mbit / 16 Mbit layouts.

## MBC3 Tests
- **ROM Banking**: PASS. Lower 6 bits verified.
- **RAM Banking**: PASS. Verified switching RAM banks 0-3.
- **RTC Latching**: PASS. Writing 0x00 -> 0x01 to 0x6000-0x7FFF correctly latches the `baseTime` delta into `latchedRegs`. Time advances plausibly based on System Unix Epoch.
- **RTC Save/Load**: PASS. Extended SRAM state buffer accurately restores `baseTime`.

## MBC5 Tests
- **ROM Banking**: PASS. 9-bit bank selection via 0x2000 and 0x3000 verified.
- **RAM Banking**: PASS. 0x4000-0x5FFF writes correctly map 128KB external RAM blocks.
- **Rumble Tracking**: PASS. Bit 3 mapped to `rumbleActive` boolean.
