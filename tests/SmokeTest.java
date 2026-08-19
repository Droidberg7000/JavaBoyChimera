package tests;

import core.Cpu;
import core.Memory;
import core.Cartridge;

/**
 * Deterministic Java Unit Smoke Test for ChimeraOS Core Execution.
 */
public class SmokeTest {
    public static void main(String[] args) {
        System.out.println("Executing JavaBoyChimera Core Smoke Test...");

        // 1. Instantiate CPU and Memory
        Cpu cpu = new Cpu();
        Memory memory = new Memory();

        // 2. Load minimal 32KB test ROM with real instructions
        byte[] testRom = new byte[32768];
        // 0x0100: XOR A (0xAF), LD B, 0x55 (0x06 0x55), NOP (0x00)
        testRom[0x0100] = (byte) 0xAF; // XOR A
        testRom[0x0101] = (byte) 0x06; // LD B, d8
        testRom[0x0102] = (byte) 0x55; // 0x55
        testRom[0x0103] = (byte) 0x00; // NOP
        
        Cartridge cart = new Cartridge(testRom);
        memory.loadCartridge(cart);

        // 3. Step CPU multiple times
        cpu.reset();
        
        System.out.println("Step 1: XOR A");
        cpu.step(memory); // XOR A
        if (cpu.a == 0 && (cpu.f & 0x80) != 0) {
            System.out.println("  ✓ Register A cleared and Zero flag set.");
        } else {
            System.err.println("  ✗ XOR A failed. A=" + cpu.a + " F=" + cpu.f);
            System.exit(1);
        }

        System.out.println("Step 2: LD B, 0x55");
        cpu.step(memory); // LD B, 0x55
        if (cpu.b == 0x55) {
            System.out.println("  ✓ Register B loaded with 0x55.");
        } else {
            System.err.println("  ✗ LD B failed. B=" + cpu.b);
            System.exit(1);
        }

        System.out.println("CORE LOGIC VERIFIED: XOR and LD instructions functional.");
    }
}
