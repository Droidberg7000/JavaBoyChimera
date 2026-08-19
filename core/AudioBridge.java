package core;

import java.io.OutputStream;

/**
 * BBOS7 Audio Bridge for JavaBoyChimera.
 * Uses a DataPusher thread to feed APU PCM samples into the device audio stack.
 * Implements a "Dummy / Fallback" mode for phase 2.
 */
public class AudioBridge {
    private DataPusher pusher;
    private boolean running;
    private Apu apuCore;

    public AudioBridge(Apu apu) {
        this.apuCore = apu;
    }

    public void start() {
        running = true;
        // In a real BBOS7 environment:
        // player = Manager.createPlayer("capture://audio?encoding=pcm&rate=32768");
        // player.realize(); player.start();
        
        System.out.println("DEBUG: [AudioBridge] Initializing APU audio bridge (Dummy/Fallback mode).");
        
        pusher = new DataPusher(apuCore);
        pusher.start();
    }

    public void stop() {
        running = false;
        if (pusher != null) {
            pusher.stopPusher();
        }
        System.out.println("DEBUG: [AudioBridge] APU audio bridge stopped.");
    }

    private class DataPusher extends Thread {
        private final Apu apu;
        private boolean pusherRunning;

        public DataPusher(Apu apu) {
            this.apu = apu;
        }

        public void run() {
            pusherRunning = true;
            short[] buffer = new short[512]; // mono 16-bit samples
            byte[] byteBuf = new byte[buffer.length * 2];

            System.out.println("DEBUG: [DataPusher] Audio thread running at 32768Hz target rate.");

            while (pusherRunning) {
                int[] samples = apu.readSamples(buffer.length);
                for (int i = 0; i < samples.length; i++) {
                    int s = samples[i];
                    if (s > 32767) s = 32767;
                    if (s < -32768) s = -32768;
                    buffer[i] = (short) s;
                }

                for (int i = 0; i < buffer.length; i++) {
                    int idx = i * 2;
                    byteBuf[idx] = (byte) (buffer[i] & 0xFF);
                    byteBuf[idx + 1] = (byte) ((buffer[i] >> 8) & 0xFF);
                }

                // Fallback Mode: We don't actually write to an output stream to avoid
                // missing MMAPI classes breaking the simulation.
                try {
                    // Simulate 16.6ms audio block delay
                    Thread.sleep(16);
                } catch (InterruptedException e) {
                    // Ignored
                }
            }
        }

        public void stopPusher() {
            pusherRunning = false;
        }
    }
}
