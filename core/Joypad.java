package core;

/**
 * BlackBerry Joypad / Input Matrix for JavaBoyChimera.
 * Maps Bold 9900 QWERTY keyboard and Optical Trackpad to GBC input.
 */
public class Joypad {
    private int state = 0xFF; // Bit 0: Right, 1: Left, 2: Up, 3: Down, 4: A, 5: B, 6: Select, 7: Start

    public int read(int address) {
        // Joypad register 0xFF00 logic
        // GBC selects buttons or direction via bits 4 and 5
        return state;
    }

    public void write(int value) {
        // Select input group
    }

    public void setKeyState(int key, boolean pressed) {
        if (pressed) {
            state &= ~(1 << key);
        } else {
            state |= (1 << key);
        }
    }
}
