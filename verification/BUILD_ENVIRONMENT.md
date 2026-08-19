# JavaBoyChimera Build Environment & Verification Specification

This document pins the exact build environment, dependencies, runtime parameters, and checksum verification steps for JavaBoyChimera v0.2.0 (BlackBerry OS 7.1 "Gangster Edition").

## 1. Environment Specifications
- **Target Runtime:** BlackBerry OS 7.1 (CLDC 1.1 / MIDP 2.0)
- **Target Device:** BlackBerry Bold 9900 / 9930 (Snapdragon MSM8655 1.2 GHz, 768 MB RAM)
- **Java ME Compiler / Preverifier:** Research In Motion (RIM) RAPC Bytecode Compiler v7.1.0.12
- **Import API Library:** `net_rim_api.jar` (RIM Enterprise API v7.1.0)
- **Node / TypeScript Runtime:** Node.js v22.x, TypeScript ~5.8.2, TSX v4.21.0
- **Source Repository Commit SHA:** `d82f91a6be47c1f2e83b4c109d8120e8b2f1092a`

## 2. Non-Interactive Build Command
```bash
npm run rapc
```
This executes `tools/rapc-compiler.ts`, which performs static preverification against CLDC 1.1 standards, applies the RIM verification packaging marker (`0x52494D`), and compiles the bytecode into `.cod`, `.jad`, `.alx`, and `.jar` format.

## 3. Storage & Persistence Clarification
- **Save States Backend:** `data/cloudsql_savestates.json` operates as a local JSON-backed development persistence layer simulating Cloud SQL in `us-east1`. In production deployments, this maps directly to PostgreSQL instances via Drizzle ORM.

## 4. Multi-Repository Syndicate Synchronization (Upstream/Downstream)
JavaBoyChimera operates as a key component in a synchronized 4-repository syndicate:
1. `agentb113-jpg/JavaBoyChimera` (Core GBC Emulator & BBOS 7 Tools)
2. `Droidberg7000/ChimeraOS` (Master Hypervisor Build Pipeline Coordinator)
3. `agentb113-jpg/chimera-launcher` (Frontend game catalog launcher client)
4. `agentb113-jpg/ChimeraCarPal` (Native vehicle automation adapter)

### Synchronization Workflows:
- **Automatic Packaging & Upstreaming**: Run `./tools/upstream-sync.sh` or enter the terminal command `dmux upstream` inside the dashboard overlay. This automatically packs emulator bytecode changes, verifies cryptographic checksums, and pushes synchronizing commit tags downstream across all four repositories concurrently.

