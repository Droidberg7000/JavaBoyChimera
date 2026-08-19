# JavaBoy Chimera - BBOS 7 Native Port Repository

This directory (`/native_bbos_repo`) represents the cloned file structure for the **Native Java ME (BlackBerry OS 7.1)** port of JavaBoy Chimera.

## Repository Structure

- `bin/` : Contains the compiled output modules necessary for deployment to a BlackBerry Smartphone or Simulator.
  - `JavaBoyChimera.cod` : The main executable BlackBerry binary.
  - `JavaBoyChimera.alx` : BlackBerry Desktop Manager application loader descriptor.
  - `JavaBoyChimera.jad` : Java Application Descriptor for Over-The-Air (OTA) downloading.
- `bios/` : Directory reserved for dumping proprietary `dmg_boot.bin` and `cgb_boot.bin` Game Boy BIOS kernels.
- `kernel/` : The raw Java ME source files (`.java`) targeting CLDC 1.1 / MIDP 2.0. Contains the emulator core (`GbcCore.java`) and the synthesizer (`ChiptuneLab.java`).
- `build.xml` : The Ant build script used alongside the official BlackBerry Java Development Environment (JDE) and the `rapc` compiler.

## Building from Source

To compile this project, you must have the **BlackBerry JDE 7.1.0** installed on a Windows machine. Execute the Ant script via the command line to invoke the `rapc` bytecode cross-compiler.
