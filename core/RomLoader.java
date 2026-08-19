package core;

import java.io.*;

/**
 * Utility class for loading Game Boy Color ROMs from the BlackBerry file system.
 */
public class RomLoader {
    
    /**
     * Loads a ROM from a given path into a byte array.
     * @param path The absolute path to the .gb or .gbc file.
     * @return The ROM data.
     * @throws IOException If the file cannot be read.
     */
    public static byte[] loadRom(String path) throws IOException {
        // Note: On a real BlackBerry device, this would use FileConnection (JSR 75)
        // Here we provide a standard Java I/O implementation for the core logic.
        File file = new File(path);
        if (!file.exists()) {
            throw new FileNotFoundException("ROM not found at: " + path);
        }
        
        long length = file.length();
        if (length > 8 * 1024 * 1024) { // 8MB limit for GBC
            throw new IOException("ROM exceeds maximum supported size (8MB)");
        }
        
        byte[] data = new byte[(int) length];
        FileInputStream fis = null;
        try {
            fis = new FileInputStream(file);
            int bytesRead = fis.read(data);
            if (bytesRead != length) {
                throw new IOException("Could not read entire ROM file");
            }
        } finally {
            if (fis != null) {
                fis.close();
            }
        }
        return data;
    }
}
