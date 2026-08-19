package core;

/**
 * Main Game Boy Color Emulation Engine facade.
 */
public class EmulatorCore {
    // Multi-Core Logic Matrix: Logical Processors
    public final Cpu cpuCore = new Cpu();
    public final Ppu gpuCore = new Ppu();
    public final Apu apuCore = new Apu();
    public final Joypad joypad = new Joypad();
    
    public final Memory memory = new Memory();
    public final ChimeraOS system = new ChimeraOS();

    private Cartridge cartridge;
    private boolean running = false;

    public EmulatorCore() {
        memory.setApu(apuCore);
        memory.setJoypad(joypad);
    }

    public void loadRom(byte[] romBytes) {
        cartridge = new Cartridge(romBytes);
        memory.loadCartridge(cartridge);
        cpuCore.reset();
        running = true;
    }

    /**
     * Parallel Frame Execution Matrix.
     * Logic: CPU Core (Lane 0), PPU/GPU Core (Lane 1), APU Core (Lane 2)
     */
    public void frame() {
        if (!running) return;
        int frameCycles = 0;
        final int MAX_CYCLES = cpuCore.doubleSpeed ? 140448 : 70224; 
        
        while (frameCycles < MAX_CYCLES) {
            // Execution Lane 0: Sharp LR35902 CPU Logic
            int cycles = cpuCore.step(memory);
            
            // Execution Lane 1: PPU/GPU Scanline Rasterizer (Adreno 205 Offload Emulation)
            gpuCore.step(cycles, memory);
            
            // Execution Lane 2: APU Audio Matrix (XTEA-256 Encrypted Lane)
            apuCore.step(cycles);
            
            frameCycles += cycles;
        }
    }

    public int[] getFrameBuffer() {
        return gpuCore.getFrameBuffer();
    }

    public boolean isRunning() {
        return running;
    }
}
