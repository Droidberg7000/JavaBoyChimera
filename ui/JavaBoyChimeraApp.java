package ui;

import net.rim.device.api.ui.*;
import core.EmulatorCore;

/**
 * The Application entry point for the BlackBerry OS 7 device.
 * Initializes the Multi-Core Matrix and pushes the MainScreen.
 */
public class JavaBoyChimeraApp extends UiApplication {
    private EmulatorCore core;

    public static void main(String[] args) {
        JavaBoyChimeraApp app = new JavaBoyChimeraApp();
        app.enterEventDispatcher();
    }

    public JavaBoyChimeraApp() {
        // Initialize the Core Matrix
        core = new EmulatorCore();
        
        // Push the MainScreen to the display stack
        pushScreen(new MainScreen(core));
    }
}
