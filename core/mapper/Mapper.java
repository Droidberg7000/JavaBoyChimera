package core.mapper;

/**
 * Common interface for Memory Bank Controllers (MBC).
 * Handles bank switching for ROM and External RAM.
 */
public interface Mapper {
    // ROM access (0x0000–0x7FFF)
    int readRom(int addr);
    void writeRom(int addr, int value);

    // RAM access (0xA000–0xBFFF)
    int readRam(int addr);
    void writeRam(int addr, int value);
    
    // SRAM Battery state
    byte[] saveState();
    void loadState(byte[] data);
}
