package core.mapper;

/**
 * MBC1 Mapper: Supports ROM up to 2MB and RAM up to 32KB.
 */
public class Mbc1Mapper implements Mapper {
    private final byte[] rom;
    private final byte[] ram;

    private boolean ramEnabled = false;
    private int romBank = 1;
    private int ramBank = 0;
    private int mode = 0; // 0 = 16Mbit ROM / 8Kbit RAM, 1 = 4Mbit ROM / 32Kbit RAM

    public Mbc1Mapper(byte[] rom, byte[] ram) {
        this.rom = rom;
        this.ram = ram;
    }

    public int readRom(int addr) {
        if (addr < 0x4000) {
            // Bank 0 (Always Bank 0 except in Mode 1 where it can be banked)
            return rom[addr] & 0xFF;
        } else {
            // Banked area 0x4000-0x7FFF
            int bank = romBank;
            int offset = (bank * 0x4000) + (addr - 0x4000);
            if (offset >= rom.length) offset %= rom.length;
            return rom[offset] & 0xFF;
        }
    }

    public void writeRom(int addr, int value) {
        if (addr <= 0x1FFF) {
            // RAM Enable
            ramEnabled = ((value & 0x0F) == 0x0A);
        } else if (addr <= 0x3FFF) {
            // ROM Bank Number (Lower 5 bits)
            int bank = value & 0x1F;
            if (bank == 0) bank = 1;
            romBank = (romBank & 0x60) | bank;
        } else if (addr <= 0x5FFF) {
            // RAM Bank Number / Upper bits of ROM Bank
            if (mode == 0) {
                // ROM banking mode
                romBank = (romBank & 0x1F) | ((value & 0x03) << 5);
            } else {
                // RAM banking mode
                ramBank = value & 0x03;
            }
        } else if (addr <= 0x7FFF) {
            // Banking Mode Select
            mode = value & 0x01;
        }
    }

    public int readRam(int addr) {
        if (!ramEnabled || ram == null) return 0xFF;
        int bank = (mode == 1) ? ramBank : 0;
        int offset = (bank * 0x8192) + (addr - 0xA000);
        if (offset >= ram.length) return 0xFF;
        return ram[offset] & 0xFF;
    }

    public void writeRam(int addr, int value) {
        if (!ramEnabled || ram == null) return;
        int bank = (mode == 1) ? ramBank : 0;
        int offset = (bank * 0x8192) + (addr - 0xA000);
        if (offset < ram.length) {
            ram[offset] = (byte) value;
        }
    }

    public byte[] saveState() {
        return ram != null ? ram : new byte[0];
    }

    public void loadState(byte[] data) {
        if (ram != null && data != null && data.length == ram.length) {
            System.arraycopy(data, 0, ram, 0, ram.length);
        }
    }
}
