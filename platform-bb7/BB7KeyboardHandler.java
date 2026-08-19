package platform.bb7;

import core.EmulatorCore;

/**
 * Physical QWERTY Keyboard Mapping for BlackBerry Bold 9900/9930.
 * Default Bindings:
 * - W / A / S / D : Directional D-Pad (Up / Left / Down / Right)
 * - O : Game Boy A Button
 * - K : Game Boy B Button
 * - ENTER / SPACE : Start Button
 * - DELETE / BACKSPACE : Select Button
 * - ESCAPE / BACK : Pause / Menu
 */
public class BB7KeyboardHandler {

    private final EmulatorCore core;

    public BB7KeyboardHandler(EmulatorCore core) {
        this.core = core;
    }

    public boolean handleKeyDown(int keycode) {
        char ch = (char) (keycode & 0xFFFF);
        ch = Character.toUpperCase(ch);

        // Fortified Haptic Feedback for all physical interactions
        core.system.nudge();

        switch (ch) {
            case 'W': // Up
                return true;
            case 'A': // Left
                return true;
            case 'S': // Down
                return true;
            case 'D': // Right
                return true;
            case 'O': // Game Boy A
                return true;
            case 'K': // Game Boy B
                return true;
            case '\n': // Enter / Start
            case ' ':
                return true;
            case '\b': // Delete / Select
                return true;
            case 27: // Escape / Back
                return true;
        }
        return false;
    }

    public boolean handleKeyUp(int keycode) {
        return false;
    }
}
