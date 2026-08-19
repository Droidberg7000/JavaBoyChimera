package platform.bb7;

import net.rim.device.api.system.PersistentObject;
import net.rim.device.api.system.PersistentStore;

/**
 * BlackBerry PersistentStore Adapter for saving key mappings,
 * emulator settings, and battery-backed RAM (.sav files).
 */
public class BB7PersistentStorage {

    // Unique persistent store key for JavaBoyChimera (0x6a617661626f7943L)
    private static final long PERSISTENT_ID = 0x6a617661626f7943L;

    public static void saveSettings(String keyData) {
        PersistentObject store = PersistentStore.getPersistentObject(PERSISTENT_ID);
        store.setContents(keyData);
        store.commit();
    }

    public static String loadSettings() {
        PersistentObject store = PersistentStore.getPersistentObject(PERSISTENT_ID);
        Object contents = store.getContents();
        return contents instanceof String ? (String) contents : null;
    }
}
