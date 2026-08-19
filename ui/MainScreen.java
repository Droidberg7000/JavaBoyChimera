package ui;

import net.rim.device.api.ui.*;
import net.rim.device.api.ui.component.*;
import net.rim.device.api.ui.container.*;
import net.rim.device.api.system.*;
import core.EmulatorCore;
import core.TestRoms;
import core.RomLoader;
import java.io.IOException;

/**
 * Main Entry Screen for JavaBoyChimera on BlackBerry OS 7.
 * Provides the "Gangster" dashboard for ROM selection and system configuration.
 */
public class MainScreen extends FullScreen {
    private EmulatorCore core;

    public MainScreen(EmulatorCore core) {
        super(DEFAULT_MENU | DEFAULT_CLOSE);
        this.core = core;

        // Visual Identity: High-Contrast Light Theme with Accent Accents
        VerticalFieldManager mainContainer = new VerticalFieldManager(
            VerticalFieldManager.USE_ALL_WIDTH | VerticalFieldManager.USE_ALL_HEIGHT
        );

        // Header Section
        LabelField title = new LabelField("JavaBoyChimera v7.1.0", LabelField.HCENTER);
        title.setFont(Font.getDefault().derive(Font.BOLD, 18));
        mainContainer.add(title);

        mainContainer.add(new SeparatorField());

        // System Matrix Status
        mainContainer.add(new LabelField("System Layer: ChimeraOS (Secure)"));
        mainContainer.add(new LabelField("Cipher Engine: XTEA-256 ACTIVE"));
        mainContainer.add(new LabelField("Execution Matrix: MULTI-CORE MATRIX"));

        mainContainer.add(new SeparatorField());

        // ROM Selection (Simulation of folder traversal)
        mainContainer.add(new LabelField("Available ROMs:"));
        
        ButtonField bootTest = new ButtonField("Run Hardware Boot Test", ButtonField.CONSUME_CLICK);
        bootTest.setChangeListener(new FieldChangeListener() {
            public void fieldChanged(Field field, int context) {
                core.loadRom(TestRoms.getBootTest());
                UiApplication.getUiApplication().pushScreen(new EmulatorScreen(core, "BOOT_TEST"));
            }
        });
        mainContainer.add(bootTest);

        ButtonField loadTestRom = new ButtonField("Load Test ROM (/store/test.gb)", ButtonField.CONSUME_CLICK);
        loadTestRom.setChangeListener(new FieldChangeListener() {
            public void fieldChanged(Field field, int context) {
                loadTestRomAndStart();
            }
        });
        mainContainer.add(loadTestRom);

        ButtonField launchPokemon = new ButtonField("Launch: Pokemon Crystal", ButtonField.CONSUME_CLICK);
        launchPokemon.setChangeListener(new FieldChangeListener() {
            public void fieldChanged(Field field, int context) {
                UiApplication.getUiApplication().pushScreen(new EmulatorScreen(MainScreen.this.core, "pokemon_crystal.gbc"));
            }
        });
        mainContainer.add(launchPokemon);

        add(mainContainer);
    }

    private void loadTestRomAndStart() {
        String romPath = "file:///store/home/user/documents/JavaBoyChimera/roms/test.gb";
        try {
            byte[] romBytes = RomLoader.loadRom(romPath);
            core.loadRom(romBytes);
            UiApplication.getUiApplication().pushScreen(new EmulatorScreen(core, "test.gb"));
        } catch (IOException e) {
            Status.show("Failed to load ROM: " + e.getMessage());
        }
    }

    protected boolean onSavePrompt() {
        return true;
    }
}
