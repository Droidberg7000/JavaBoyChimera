package platform.j2me;

import javax.microedition.midlet.MIDlet;
import javax.microedition.lcdui.Display;

/**
 * Legacy J2ME MIDlet entry point (retained for backward compatibility).
 */
public class MeBoyMIDlet extends MIDlet {
    private MIDPCanvas canvas;

    public void startApp() {
        if (canvas == null) {
            canvas = new MIDPCanvas();
        }
        Display.getDisplay(this).setCurrent(canvas);
    }

    public void pauseApp() {}
    public void destroyApp(boolean unconditional) {}
}
