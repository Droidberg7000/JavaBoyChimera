package core;

import core.mapper.*;

/**
 * Represents a Game Boy Cartridge and its Mapper.
 */
public class Cartridge {
    private final byte[] rom;
    private final byte[] ram;
    private final Mapper mapper;
    private final String title;

    public Cartridge(byte[] romBytes) {
        this.rom = romBytes;
        
        // Parse Title from Header
        StringBuffer sb = new StringBuffer();
        for (int i = 0x0134; i <= 0x0143; i++) {
            char c = (char) rom[i];
            if (c == 0) break;
            sb.append(c);
        }
        this.title = sb.toString().trim();

        int type = rom[0x0147] & 0xFF;
        int ramSizeCode = rom[0x0149] & 0xFF;

        int ramSize = ramSizeFromCode(ramSizeCode);
        this.ram = (ramSize > 0) ? new byte[ramSize] : null;

        this.mapper = createMapper(type, rom, ram);
    }

    private Mapper createMapper(int type, byte[] rom, byte[] ram) {
        switch (type) {
            case 0x00:
                return new NoMapper(rom, ram);
            case 0x01:
            case 0x02:
            case 0x03:
                return new Mbc1Mapper(rom, ram);
            case 0x0F:
            case 0x10:
            case 0x11:
            case 0x12:
            case 0x13:
                return new Mbc3Mapper(rom, ram);
            case 0x19:
            case 0x1A:
            case 0x1B:
            case 0x1C:
            case 0x1D:
            case 0x1E:
                return new Mbc5Mapper(rom, ram);
            default:
                // Fallback to NoMapper for safety
                return new NoMapper(rom, ram);
        }
    }

    private int ramSizeFromCode(int code) {
        switch (code) {
            case 0: return 0;
            case 1: return 2 * 1024;
            case 2: return 8 * 1024;
            case 3: return 32 * 1024;
            case 4: return 128 * 1024;
            case 5: return 64 * 1024;
            default: return 0;
        }
    }

    public Mapper getMapper() {
        return mapper;
    }

    public String getTitle() {
        return title;
    }
}
