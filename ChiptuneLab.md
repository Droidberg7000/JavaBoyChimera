# ChiptuneLab — BlackBerry OS 7 Feature Specification (DESIGN-ONLY)

> **Notice:** This document is a **DESIGN-ONLY** feature specification for a potential future standalone mode on the BlackBerry OS 7 Java platform. It is **NOT** implemented or tested in production, and does not claim to be functional code.

---

## 1. Overview & Purpose

**ChiptuneLab** is a proposed ROM-free, standalone retro sound generator and 16-step beat playground modeled after the Game Boy's 4-channel Programmable Sound Generator (PSG).

### Scope Boundaries
* **Standalone Retro Sound Generator:** Operates independently of user ROM loading and Game Boy / Game Boy Color emulation cores.
* **No Cloud / Web Dependencies:** Features zero web API integrations, no cloud synchronization, no local storage database sync, no Gmail, and no Google Chat features.
* **No Audio Export:** Does not attempt studio-grade audio recording, WAV rendering, or MIDI export.

---

## 2. Hardware-Level 4-Channel Audio Model

Modeled strictly around the Game Boy sound hardware architecture:

| Channel | Architecture / Parameters | Purpose |
| :--- | :--- | :--- |
| **Pulse 1** | Duty Cycles (12.5%, 25%, 50%, 75%), 11-bit Frequency, Envelope, Frequency Sweep | Lead melodies & arpeggios |
| **Pulse 2** | Duty Cycles (12.5%, 25%, 50%, 75%), 11-bit Frequency, Volume Envelope | Basslines & harmony |
| **Wave Channel** | Selectable 32-sample 4-bit custom waveform buffer, 4 output volume levels | Warm synth pads & sub bass |
| **Noise Channel** | 15-bit / 7-bit LFSR polynomial noise generator, envelope control | Kick, snare, hi-hat retro drums |

---

## 3. Pattern Sequencer Specifications

* **Grid Length:** 16-step pattern sequencer grid.
* **Tempo Range:** 80 BPM to 180 BPM with hardware-driven timing ticks.
* **Storage Model:** Local memory pattern buffer & preset bank only.
* **Voice Allocation:** Polyphonic step sequencing across 4 discrete audio channels.

---

## 4. Hardware Input Mapping (BlackBerry Bold 9900 / 9930)

Designed specifically for 640×480 landscape display and physical QWERTY / trackpad navigation:

| Key / Control | Function |
| :--- | :--- |
| **`W E T Y U I O P`** | Musical note trigger keys (Row 1) |
| **`A S D F G H J K`** | Alternate octave notes & percussion triggers (Row 2) |
| **`Z` / `X`** | Octave Down / Octave Up |
| **`SPACE`** | Play / Stop Sequence |
| **`M`** | Cycle Track Channel (Pulse 1, Pulse 2, Wave, Noise) |
| **`N`** | Toggle Step Sequencer Grid Mode |
| **`TRACKPAD`** | Cursor navigation across step grid and parameter dials |
| **`MENU KEY`** | Preset selection, BPM controls, and local pattern save/load |

---

## 5. Performance & Audio Threading Guidelines

To prevent latency jitter, audio popping, or garbage collection stalls on legacy RIM Java runtimes (CLDC 1.1 / MIDP 2.0):

1. **Preallocated Audio Buffers:** All PCM sample arrays, sine/pulse lookup tables, and event buffers must be allocated strictly during application initialization.
2. **Allocation-Free Audio Callback:** Zero object instantiations (`new`), file I/O operations, network queries, or UI layout recalculations inside the real-time audio playback loop.
3. **Fixed-Size Event Arrays:** Sequence data stored in flat, primitive 2D integer matrices.
4. **Sequencer Timing Priority:** Prioritize stable, deterministic step sequencer clock intervals over sub-millisecond live keypress response if audio output queue buffers experience hardware latency.
5. **Experimental Live Mode Tagging:** Label direct live keypress drumming as *Experimental* on devices with high audio API latency buffers.

---

## 6. Detailed Architecture & Scope Boundaries

For the complete 4-voice software synthesis specification, tick-scheduled arpeggio model, 32-sample wavetable RAM rules, and the strict ROM emulation vs. ChiptuneLab synthesis boundary policy, consult [`DESIGN_CHIPTUNELAB.md`](./DESIGN_CHIPTUNELAB.md).


