package core.mapper;

/**
 * Baseline mapper for ROM-only cartridges (up to 32KB).
 */
public class NoMapper implements Mapper {
    private final byte[] rom;
    private final byte[] ram;

    public NoMapper(byte[] rom, byte[] ram) {
        this.rom = rom;
        this.ram = ram;
    }

    public int readRom(int addr) {
        if (addr < 0 || addr >= rom.length) return 0xFF;
        return rom[addr] & 0xFF;
    }

    public void writeRom(int addr, int value) {
        // Ignored for ROM-only
    }

    public int readRam(int addr) {
        if (ram == null) return 0xFF;
        int offset = addr - 0xA000;
        if (offset < 0 || offset >= ram.length) return 0xFF;
        return ram[offset] & 0xFF;
    }

    public void writeRam(int addr, int value) {
        if (ram == null) return;
        int offset = addr - 0xA000;
        if (offset < 0 || offset >= ram.length) return;
        ram[offset] = (byte) value;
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
