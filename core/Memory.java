package core;

/**
 * Game Boy Memory Map Abstraction.
 * 0x0000 - 0x3FFF: ROM Bank 0
 * 0x4000 - 0x7FFF: Switchable ROM Bank
 * 0x8000 - 0x9FFF: VRAM
 * 0xA000 - 0xBFFF: External RAM (Cartridge)
 * 0xC000 - 0xDFFF: Work RAM (WRAM)
 * 0xFE00 - 0xFE9F: OAM (Sprite attribute table)
 * 0xFF00 - 0xFF7F: I/O Registers (Joypad, LCD, Audio)
 * 0xFF80 - 0xFFFE: High RAM (HRAM)
 */
public class Memory {
    private final byte[][] vram = new byte[2][8192]; // GBC has 2 banks of 8KB VRAM
    private final byte[][] wram = new byte[8][4096]; // GBC has 8 banks of 4KB WRAM
    private final byte[] hram = new byte[127];
    private final byte[] oam = new byte[160];
    private final byte[] io = new byte[128];

    // GBC Palettes
    private final byte[] bgPalette = new byte[64];
    private final byte[] objPalette = new byte[64];

    private int vbk = 0;   // VRAM Bank register (0xFF4F)
    private int svbk = 1;  // WRAM Bank register (0xFF70)
    
    private int bgpdIndex = 0;
    private boolean bgpdAutoIncrement = false;
    private int obpdIndex = 0;
    private boolean obpdAutoIncrement = false;

    private Cartridge cartridge;
    private Apu apu;
    private Joypad joypad;

    public void setApu(Apu apu) {
        this.apu = apu;
    }

    public void setJoypad(Joypad joypad) {
        this.joypad = joypad;
    }

    public void loadCartridge(Cartridge cart) {
        this.cartridge = cart;
        // Attempt to load SRAM from PersistentStore
        byte[] savedSram = (byte[]) PersistentStore.getContents(PersistentStore.getSramKey());
        if (savedSram != null) {
            cartridge.getMapper().loadState(savedSram);
            System.out.println("DEBUG: [Memory] SRAM loaded from Flash (0x52494D Key)");
        }
    }

    public void syncSram() {
        if (cartridge != null) {
            PersistentStore.setContents(PersistentStore.getSramKey(), cartridge.getMapper().saveState());
            PersistentStore.commit();
        }
    }

    public int readByte(int address) {
        address &= 0xFFFF;
        if (address < 0x8000) {
            return cartridge != null ? cartridge.getMapper().readRom(address) : 0xFF;
        } else if (address < 0xA000) {
            // VRAM Bank Switching
            return vram[vbk][address - 0x8000] & 0xFF;
        } else if (address < 0xC000) {
            return cartridge != null ? cartridge.getMapper().readRam(address) : 0xFF;
        } else if (address < 0xD000) {
            // WRAM Bank 0 (Always Bank 0)
            return wram[0][address - 0xC000] & 0xFF;
        } else if (address < 0xE000) {
            // WRAM Bank 1-7 (Switchable)
            return wram[svbk][address - 0xD000] & 0xFF;
        } else if (address >= 0xFE00 && address <= 0xFE9F) {
            return oam[address - 0xFE00] & 0xFF;
        } else if (address >= 0xFF00 && address <= 0xFF7F) {
            int reg = address - 0xFF00;
            if (address == 0xFF00) return joypad != null ? joypad.read(address) : 0xFF;
            if (address == 0xFF4F) return vbk | 0xFE;
            if (address == 0xFF70) return svbk | 0xF8;
            if (address >= 0xFF10 && address <= 0xFF3F) {
                return apu != null ? apu.readRegister(address) : 0;
            }
            if (address == 0xFF68) return bgpdIndex | (bgpdAutoIncrement ? 0x80 : 0x00);
            if (address == 0xFF69) return bgPalette[bgpdIndex] & 0xFF;
            if (address == 0xFF6A) return obpdIndex | (obpdAutoIncrement ? 0x80 : 0x00);
            if (address == 0xFF6B) return objPalette[obpdIndex] & 0xFF;
            return io[reg] & 0xFF;
        } else if (address >= 0xFF80 && address <= 0xFFFE) {
            return hram[address - 0xFF80] & 0xFF;
        }
        return 0xFF;
    }

    public void writeByte(int address, int value) {
        address &= 0xFFFF;
        value &= 0xFF;
        if (address < 0x8000) {
            if (cartridge != null) cartridge.getMapper().writeRom(address, value);
        } else if (address < 0xA000) {
            vram[vbk][address - 0x8000] = (byte) value;
        } else if (address < 0xC000) {
            if (cartridge != null) cartridge.getMapper().writeRam(address, value);
        } else if (address < 0xD000) {
            wram[0][address - 0xC000] = (byte) value;
        } else if (address < 0xE000) {
            wram[svbk][address - 0xD000] = (byte) value;
        } else if (address >= 0xFE00 && address <= 0xFE9F) {
            oam[address - 0xFE00] = (byte) value;
        } else if (address >= 0xFF00 && address <= 0xFF7F) {
            int reg = address - 0xFF00;
            if (address == 0xFF00) {
                if (joypad != null) joypad.write(value);
            } else if (address == 0xFF4F) {
                vbk = value & 0x01;
            } else if (address >= 0xFF10 && address <= 0xFF3F) {
                if (apu != null) apu.writeRegister(address, value);
            } else if (address == 0xFF70) {
                svbk = value & 0x07;
                if (svbk == 0) svbk = 1;
            } else if (address == 0xFF68) {
                bgpdIndex = value & 0x3F;
                bgpdAutoIncrement = (value & 0x80) != 0;
            } else if (address == 0xFF69) {
                bgPalette[bgpdIndex] = (byte) value;
                if (bgpdAutoIncrement) bgpdIndex = (bgpdIndex + 1) & 0x3F;
            } else if (address == 0xFF6A) {
                obpdIndex = value & 0x3F;
                obpdAutoIncrement = (value & 0x80) != 0;
            } else if (address == 0xFF6B) {
                objPalette[obpdIndex] = (byte) value;
                if (obpdAutoIncrement) obpdIndex = (obpdIndex + 1) & 0x3F;
            } else {
                io[reg] = (byte) value;
            }
        } else if (address >= 0xFF80 && address <= 0xFFFE) {
            hram[address - 0xFF80] = (byte) value;
        }
    }
}
