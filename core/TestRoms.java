package core;

/**
 * Embedded test ROMs for hardware verification of JavaBoyChimera.
 */
public class TestRoms {
    
    /**
     * A minimal "Hello World" style ROM that clears the screen and loops.
     * Logic:
     * 0x0100: DI, JP 0x0150
     * 0x0150: XOR A, LD (0xFF40), A (LCD Off), LD SP, 0xFFFE, ...
     */
    public static byte[] getBootTest() {
        byte[] rom = new byte[32768];
        // Entry point
        rom[0x0100] = (byte) 0x00; // NOP
        rom[0x0101] = (byte) 0xC3; // JP
        rom[0x0102] = (byte) 0x50; // 0x50
        rom[0x0103] = (byte) 0x01; // 0x01
        
        // Code at 0x0150
        int p = 0x0150;
        rom[p++] = (byte) 0xF3; // DI
        rom[p++] = (byte) 0x31; // LD SP, d16
        rom[p++] = (byte) 0xFE;
        rom[p++] = (byte) 0xFF;
        rom[p++] = (byte) 0xAF; // XOR A
        rom[p++] = (byte) 0xE0; // LDH (n), A (0xFF40 LCDC)
        rom[p++] = (byte) 0x40;
        
        // Loop forever
        rom[p++] = (byte) 0xC3; 
        rom[p++] = (byte) (0x0150 + 7);
        rom[p++] = (byte) 0x01;
        
        return rom;
    }
}
