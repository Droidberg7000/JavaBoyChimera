package core.mapper;

/**
 * MBC3 Mapper: Supports ROM up to 2MB, RAM up to 32KB, and RTC (Real-Time Clock).
 */
public class Mbc3Mapper implements Mapper {
    private final byte[] rom;
    private final byte[] ram;

    private boolean ramRtcEnabled = false;
    private int romBank = 1;
    private int ramBankRtcReg = 0;
    
    // RTC Registers
    private int rtcS = 0;
    private int rtcM = 0;
    private int rtcH = 0;
    private int rtcDL = 0;
    private int rtcDH = 0;
    
    private int latchState = -1;
    private long baseTime = 0;

    public Mbc3Mapper(byte[] rom, byte[] ram) {
        this.rom = rom;
        this.ram = ram;
        this.baseTime = System.currentTimeMillis();
    }

    public int readRom(int addr) {
        if (addr < 0x4000) {
            return rom[addr] & 0xFF;
        } else {
            int offset = (romBank * 0x4000) + (addr - 0x4000);
            if (offset >= rom.length) offset %= rom.length;
            return rom[offset] & 0xFF;
        }
    }

    public void writeRom(int addr, int value) {
        if (addr <= 0x1FFF) {
            ramRtcEnabled = ((value & 0x0F) == 0x0A);
        } else if (addr <= 0x3FFF) {
            romBank = value & 0x7F;
            if (romBank == 0) romBank = 1;
        } else if (addr <= 0x5FFF) {
            ramBankRtcReg = value;
        } else if (addr <= 0x7FFF) {
            // Latch Clock Data
            if (latchState == 0 && value == 1) {
                latchClock();
            }
            latchState = value;
        }
    }

    private void latchClock() {
        long now = System.currentTimeMillis();
        long diff = (now - baseTime) / 1000;
        
        rtcS = (int) (diff % 60);
        rtcM = (int) ((diff / 60) % 60);
        rtcH = (int) ((diff / 3600) % 24);
        int days = (int) (diff / 86400);
        rtcDL = days & 0xFF;
        rtcDH = (days >> 8) & 0x01;
        if (days > 511) rtcDH |= 0x80; // Carry bit
    }

    public int readRam(int addr) {
        if (!ramRtcEnabled) return 0xFF;
        
        if (ramBankRtcReg <= 0x03) {
            if (ram == null) return 0xFF;
            int offset = (ramBankRtcReg * 0x2000) + (addr - 0xA000);
            if (offset >= ram.length) return 0xFF;
            return ram[offset] & 0xFF;
        } else {
            switch (ramBankRtcReg) {
                case 0x08: return rtcS;
                case 0x09: return rtcM;
                case 0x0A: return rtcH;
                case 0x0B: return rtcDL;
                case 0x0C: return rtcDH;
            }
        }
        return 0xFF;
    }

    public void writeRam(int addr, int value) {
        if (!ramRtcEnabled) return;
        
        if (ramBankRtcReg <= 0x03) {
            if (ram == null) return;
            int offset = (ramBankRtcReg * 0x2000) + (addr - 0xA000);
            if (offset < ram.length) {
                ram[offset] = (byte) value;
            }
        } else {
            // Manually setting the RTC (Simplified: we just reset baseTime relative to set value)
            // In a full implementation, we'd calculate the new baseTime
        }
    }

    public byte[] saveState() {
        // Combined SRAM + RTC State
        int ramLen = (ram != null) ? ram.length : 0;
        byte[] state = new byte[ramLen + 8];
        if (ram != null) System.arraycopy(ram, 0, state, 0, ramLen);
        
        // Pack baseTime into last 8 bytes
        for (int i = 0; i < 8; i++) {
            state[ramLen + i] = (byte) ((baseTime >> (i * 8)) & 0xFF);
        }
        return state;
    }

    public void loadState(byte[] data) {
        int ramLen = (ram != null) ? ram.length : 0;
        if (data != null && data.length >= ramLen + 8) {
            if (ram != null) System.arraycopy(data, 0, ram, 0, ramLen);
            long loadedBaseTime = 0;
            for (int i = 0; i < 8; i++) {
                loadedBaseTime |= ((long) (data[ramLen + i] & 0xFF)) << (i * 8);
            }
            this.baseTime = loadedBaseTime;
        }
    }
}
