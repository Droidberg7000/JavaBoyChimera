package platform.j2me;

import javax.microedition.lcdui.Canvas;
import javax.microedition.lcdui.Graphics;

public class MIDPCanvas extends Canvas {
    protected void paint(Graphics g) {
        g.setColor(0x000000);
        g.fillRect(0, 0, getWidth(), getHeight());
        g.setColor(0xFFFFFF);
        g.drawString("MeBoy J2ME Legacy Canvas", 10, 10, Graphics.TOP | Graphics.LEFT);
    }
}
