package ui;

import net.rim.device.api.ui.*;
import net.rim.device.api.ui.component.*;
import net.rim.device.api.ui.container.*;
import net.rim.device.api.system.*;
import core.EmulatorCore;
import core.Ppu;

/**
 * High-Performance Emulator Screen for JavaBoyChimera.
 * Implements the 60 FPS loop using a dedicated Execution Lane.
 */
public class EmulatorScreen extends FullScreen implements Runnable {
    private EmulatorCore core;
    private Bitmap displayBitmap;
    private boolean running = false;
    private Thread emulationThread;

    public EmulatorScreen(EmulatorCore core, String romName) {
        super(DEFAULT_MENU | DEFAULT_CLOSE);
        this.core = core;
        this.displayBitmap = new Bitmap(Ppu.SCREEN_WIDTH, Ppu.SCREEN_HEIGHT);

        // Visual Identity: High-Performance Canvas
        setTitle(new LabelField("JavaBoyChimera: " + romName, LabelField.HCENTER));
        
        // Start the Emulation Lane
        running = true;
        emulationThread = new Thread(this);
        emulationThread.setPriority(Thread.MAX_PRIORITY);
        emulationThread.start();
    }

    public void run() {
        while (running) {
            long startTime = System.currentTimeMillis();

            // Execute one frame of the GBC Multi-Core Matrix
            // 70224 T-cycles per frame
            core.frame();

            // Blit to the BlackBerry ARGB buffer
            updateBitmap();

            // Force Screen Repaint
            invalidate();

            // 60 FPS Timing Matrix (16.67ms per frame)
            long endTime = System.currentTimeMillis();
            long frameTime = endTime - startTime;
            if (frameTime < 16) {
                try {
                    Thread.sleep(16 - frameTime);
                } catch (InterruptedException e) { }
            }
        }
    }

    private void updateBitmap() {
        int[] buffer = core.gpuCore.getFrameBuffer();
        displayBitmap.setARGB(buffer, 0, Ppu.SCREEN_WIDTH, 0, 0, Ppu.SCREEN_WIDTH, Ppu.SCREEN_HEIGHT);
    }

    protected void paint(Graphics graphics) {
        // Nearest-Neighbor 2x Scaling (320x288) for the Bold 9900 Screen
        graphics.drawBitmap(0, 0, 320, 288, displayBitmap, 0, 0);
    }

    public boolean keyDown(int keycode, int time) {
        int key = Keypad.key(keycode);
        mapInput(key, true);
        return super.keyDown(keycode, time);
    }

    public boolean keyUp(int keycode, int time) {
        int key = Keypad.key(keycode);
        mapInput(key, false);
        return super.keyUp(keycode, time);
    }

    private void mapInput(int key, boolean pressed) {
        // Mapping physical QWERTY to GBC Matrix
        switch (key) {
            case 'w': core.joypad.setKeyState(2, pressed); break; // Up
            case 's': core.joypad.setKeyState(3, pressed); break; // Down
            case 'a': core.joypad.setKeyState(1, pressed); break; // Left
            case 'd': core.joypad.setKeyState(0, pressed); break; // Right
            case 'j': core.joypad.setKeyState(4, pressed); break; // A
            case 'k': core.joypad.setKeyState(5, pressed); break; // B
            case Keypad.KEY_ENTER: core.joypad.setKeyState(7, pressed); break; // Start
            case Keypad.KEY_SPACE: core.joypad.setKeyState(6, pressed); break; // Select
        }
    }

    public void close() {
        running = false;
        super.close();
    }
}
