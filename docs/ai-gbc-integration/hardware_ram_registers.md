# 📟 Game Boy Color Memory-Mapped I/O Registers Manual

Welcome to the **JavaBoyChimera Systems Specification Guide**. This technical manual details the hardware registers, memory-mapped input/output (MMIO) ports, and registers of the Game Boy Color (Sharp LR35902 CPU architecture).

---

## 🗺️ Memory Allocation Map

| Address Range | Allocation Target | Hardware Unit |
|---|---|---|
| `0x0000 - 0x3FFF` | 16KB ROM Bank 00 | Cartridge Header / Game Code |
| `0x4000 - 0x7FFF` | 16KB ROM Bank 01 - NN | Swappable Cartridge Banks |
| `0x8000 - 0x9FFF` | 8KB Video RAM (VRAM) | Background, Window, Tile Maps (GBC has 2 Banks) |
| `0xA000 - 0xBFFF` | 8KB External RAM | Cartridge Save Files / SRAM |
| `0xC000 - ` | 4KB Work RAM (WRAM) Bank 0 | Local System Variables |
| `0xD000 - 0xDFFF` | 4KB Work RAM (WRAM) Bank 1-7 | Swappable WRAM Banks (GBC specific) |
| `0xFE00 - 0xFE9F` | Object Attribute Memory (OAM) | Sprite Table |
| `0xFF00 - 0xFF7F` | Memory-Mapped I/O (MMIO) | Audio, PPU, Timers, Joypad Ports |
| `0xFFFF - 0xFFFF` | Interrupt Enable Register (IE) | CPU Interrupt Vector Controls |

---

## ⚡ 1. Power & CPU Speed Register (GBC Specific)

### 📌 `KEY1` - CPU Speed Prep Register (`0xFF4D`)
The GBC CPU can run in **Normal Speed (4.194 MHz)** or **Double Speed (8.388 MHz)** modes. Doubling the clock speed allows high-performance emulators, games, or AI kernels to process math tables faster.

*   **Bit 7**: Current Speed Status (`0` = Normal Speed, `1` = Double Speed)
*   **Bit 0**: Speed Switch Prepare (`1` = Toggle speed mode on next execution of `STOP` instruction)

#### LR35902 Speed Switching Sequence:
```assembly
LD A, #$01
LD ($FF4D), A   ; Write speed preparation bit
STOP            ; Trigger immediate PLL hardware toggle
```

---

## 🖼️ 2. GBC Double Video RAM & Direct Memory Access (DMA)

### 📌 `VBK` - Video RAM Bank Select (`0xFF4F`)
The original Game Boy had 8KB VRAM. The GBC expands VRAM to **16KB** by introducing two swappable VRAM banks:
*   **Bit 0**: Bank selection (`0` = Bank 0: Tiles/Maps, `1` = Bank 1: Tile Attributes / Palettes)

---

### 📌 `HDMA1-5` - GBC High-Speed New DMA Transfer (`0xFF51 - 0xFF55`)
GBC has a dedicated Direct Memory Access controller allowing high-speed transfers of up to 16 bytes of visual tiles from ROM/RAM straight to VRAM per VBlank block or block interval.

*   `0xFF51` (HDMA1): Source High Address (Read-Only)
*   `0xFF52` (HDMA2): Source Low Address (Write-Only)
*   `0xFF53` (HDMA3): Destination High Address (PPU mapped)
*   `0xFF54` (HDMA4): Destination Low Address (PPU mapped)
*   `0xFF55` (HDMA5): DMA Control / Length / Start Register

---

## 🎮 3. Input, Timer & Sound Controls

### 📌 `P1/JOYP` - Joypad Port Register (`0xFF00`)
Used to scan physical keypad lines synchronously:
*   **Bit 5**: Select Action Buttons (`0` = Scan buttons: Start, Select, B, A)
*   **Bit 4**: Select Direction Keys (`0` = Scan directions: Down, Up, Left, Right)
*   **Bit 3**: Line Status 3 (Down or Start)
*   **Bit 2**: Line Status 2 (Up or Select)
*   **Bit 1**: Line Status 1 (Left or B)
*   **Bit 0**: Line Status 0 (Right or A)

---

### 📌 `DIV` - Divider Register (`0xFF04`)
An 8-bit timer register that increments continuously at a frequency of **16384 Hz**. Writing *any* value to `0xFF04` resets the divider counter back to `0x00`.

---

## 🎨 4. Direct Color Palette Index Registers

### 📌 `BCPS/BGPI` - BG Color Palette Index (`0xFF68`)
GBC uses background palette blocks enabling up to 32 discrete color sets:
*   **Bit 7**: Auto-Increment (`1` = Automatically increase index on write to `0xFF69`)
*   **Bit 5-0**: Index pointer (`0x00` to `0x3F`)

### 📌 `BCPD/BGPD` - BG Color Palette Data (`0xFF69`)
Holds the color palette bytes. GBC colors are coded in 15-bit color maps (`0 - 32767` scale representing standard 5-bit RGB steps):
*   **Byte 0**: Green Low Bit + Red Bits (`GGGRRRRR`)
*   **Byte 1**: Blue Bits + Green High Bits (`XBBBBBGG`)
