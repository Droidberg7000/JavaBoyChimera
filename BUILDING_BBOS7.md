# Building JavaBoyChimera for BlackBerry OS 7.1

## Prerequisites

1. **Java Development Kit (JDK)**: Java 8 or Java 7 (JDK 1.7 / 1.8).
2. **BlackBerry Java SDK / JDK for OS 7.1**:
   - `net_rim_api.jar` (BlackBerry API v7.1.0)
   - `rapc.jar` (RIM Application Compiler) or BlackBerry Java Plugin for Eclipse.
3. **Apache Ant**: Version 1.9+ for running `build.xml`.
4. **BlackBerry Code Signing Keys**: Optional for physical device side-loading (RBB, RCR, RRR signature keys).

## Environment Variables

- `BB_SDK_HOME`: Path to BlackBerry OS 7 SDK directory (e.g. `/opt/bb_sdk_7.1` or `C:\Program Files\BlackBerry\BB_SDK_7.1`)
- `JAVA_HOME`: Path to JDK 7/8 directory.

## Build Commands

Run the automated build script:
```bash
./run_bbos7_build.sh
```

Or run Ant directly:
```bash
ant bbos7-package
```

## Generated Artifacts

Artifacts will be packaged in `dist/bbos7/`:
- `JavaBoyChimera.jad`: BlackBerry JAD application descriptor.
- `JavaBoyChimera.cod`: BlackBerry COD binary module for device deployment.
- `JavaBoyChimera.alx`: Application loader XML descriptor for BlackBerry Desktop Software.
