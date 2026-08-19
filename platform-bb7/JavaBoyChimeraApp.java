package platform.bb7;

import net.rim.device.api.ui.UiApplication;

/**
 * BlackBerry OS 7 Application Entry Point for JavaBoyChimera.
 * Compatible with BlackBerry Bold 9900/9930 (640x480 Landscape).
 */
public class JavaBoyChimeraApp extends UiApplication {

    public static void main(String[] args) {
        JavaBoyChimeraApp app = new JavaBoyChimeraApp();
        app.enterEventDispatcher();
    }

    public JavaBoyChimeraApp() {
        // Initialize persistent storage and load saved settings
        String settings = BB7PersistentStorage.loadSettings();
        if (settings == null) {
            BB7PersistentStorage.saveSettings("CHIMERA_INITIALIZED");
        }
        pushScreen(new EmulatorScreen());
    }
}
