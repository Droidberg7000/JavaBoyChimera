package core.mapper;

/**
 * MBC5 Mapper: Supports up to 8MB ROM, 128KB RAM, and Rumble motor control.
 */
public class Mbc5Mapper implements Mapper {
    private final byte[] rom;
    private final byte[] ram;

    private boolean ramEnabled = false;
    private int romBankLow = 1;
    private int romBankHigh = 0;
    private int ramBank = 0;
    
    // Hardware Rumble Track & Haptic State Variable
    private boolean rumbleActive = false;

    public interface RumbleListener {
        void onRumbleStateChanged(boolean active);
    }

    private static RumbleListener globalRumbleListener = null;

    public static void setGlobalRumbleListener(RumbleListener listener) {
        globalRumbleListener = listener;
    }

    public Mbc5Mapper(byte[] rom, byte[] ram) {
        this.rom = rom;
        this.ram = ram;
    }

    public int readRom(int addr) {
        if (addr < 0x4000) {
            return rom[addr] & 0xFF;
        } else {
            int bank = (romBankHigh << 8) | romBankLow;
            int offset = (bank * 0x4000) + (addr - 0x4000);
            if (offset >= rom.length) offset %= rom.length;
            return rom[offset] & 0xFF;
        }
    }

    public void writeRom(int addr, int value) {
        if (addr <= 0x1FFF) {
            ramEnabled = ((value & 0x0F) == 0x0A);
        } else if (addr <= 0x2FFF) {
            // Lower 8 bits of ROM bank
            romBankLow = value & 0xFF;
        } else if (addr <= 0x3FFF) {
            // 9th bit of ROM bank and Rumble bit (Bit 3)
            romBankHigh = value & 0x01;
            boolean newRumbleState = (value & 0x08) != 0;
            if (this.rumbleActive != newRumbleState) {
                this.rumbleActive = newRumbleState;
                if (globalRumbleListener != null) {
                    globalRumbleListener.onRumbleStateChanged(this.rumbleActive);
                }
            }
        } else if (addr <= 0x5FFF) {
            // RAM Bank (0-15)
            ramBank = value & 0x0F;
        }
    }

    public int readRam(int addr) {
        if (!ramEnabled || ram == null) return 0xFF;
        int offset = (ramBank * 0x2000) + (addr - 0xA000);
        if (offset >= ram.length) return 0xFF;
        return ram[offset] & 0xFF;
    }

    public void writeRam(int addr, int value) {
        if (!ramEnabled || ram == null) return;
        int offset = (ramBank * 0x2000) + (addr - 0xA000);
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
    
    /**
     * Exposes the MBC5 rumble motor control state variable.
     */
    public boolean isRumbleActive() {
        return rumbleActive;
    }
}

