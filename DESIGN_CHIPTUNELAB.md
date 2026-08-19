# DESIGN_CHIPTUNELAB.md — ChiptuneLab Groovebox Architecture

> **Experimental Design Specification Notice:** This document describes an experimental design specification for a proposed native BlackBerry OS 7 (Java ME / CLDC 1.1) chiptune groovebox module. It is **NOT** a currently implemented web feature and does not represent live browser runtime code.
> 
> **Important Technical Clarification:** ChiptuneLab is a BBOS 7 software synthesizer. The channel and register names referenced throughout this document are Game Boy hardware reference models used to guide DSP sound behavior; the application runs inside native RIM Java ME and does not access actual Game Boy hardware PSG registers.

---

## 1. Executive Summary & Purpose

**ChiptuneLab** is a proposed ROM-free, standalone retro sound generator and 16-step beat sequencer designed specifically for the BlackBerry Bold 9900/9930 physical QWERTY form factor.

Rather than relying on external ROM files or heavy web audio frameworks, ChiptuneLab implements a pure software audio engine that models the behavior of the 4-channel Programmable Sound Generator (PSG) architecture native to classic Game Boy / Game Boy Color hardware in a lightweight Java ME audio synthesizer.

---

## 2. 4-Channel PSG-Inspired Audio Architecture

> ChiptuneLab is a BBOS 7 software synthesizer. The channel and register names below are Game Boy hardware references used to guide sound behavior; the application does not access actual Game Boy PSG registers.

```
                  +-----------------------------------+
                  |   ChiptuneLab Software Synth      |
                  +-----------------------------------+
                                    |
     +-----------------+------------+------------+-----------------+
     |                 |                         |                 |
+----+----+       +----+----+               +----+----+       +----+----+
| Pulse 1 |       | Pulse 2 |               |  Wave   |       |  Noise  |
| (Sweep) |       | (Duty)  |               | Channel |       | Channel |
+----+----+       +----+----+               +----+----+       +----+----+
     |                 |                         |                 |
     v                 v                         v                 v
Square Waves      Square Waves            32-Sample 4-Bit     LFSR Polynomial
Duty: 12.5-75%    Duty: 12.5-75%          Custom Wavetable    Percussion Drums
Freq / Sweep      Volume Env               4-Bit Volume        Short/Long Hits
```

### Pulse 1 — NR10 to NR14 model

Use Pulse 1 for lead melodies, arpeggiated chords, and pitch-bend effects.

Controls:
- Frequency / note (11-bit frequency divider model)
- Four duty settings: 12.5%, 25%, 50%, 75%
- Volume envelope (4-bit initial volume with step attenuation/amplification)
- Length / gate timer
- Optional software-modeled frequency sweep (`NR10` register behavior for portamento & pitch bends)
- Accent and simple arpeggio modes

### Pulse 2 — NR21 to NR24 model

Use Pulse 2 for bass, counter-melodies, and secondary harmony.

Controls:
- Frequency / note
- Four duty settings
- Volume envelope
- Length / gate
- Optional software-driven duty changes (duty modulation)

Pulse 2 has no native hardware sweep model in the original Game Boy channel design. Pitch slides or vibrato must be implemented by controlled software frequency updates.

### Wave Channel — NR30 to NR34 and Wave RAM model

Use the wave channel for bass, triangle-like tones, organ-like timbres, and original custom instruments.

Controls:
- Frequency / note
- Built-in 32-sample, 4-bit wavetable presets
- Output level attenuation (100%, 50%, 25%, 0%)
- Length / gate
- Optional user-edited waveform only outside the real-time audio path

The original Wave RAM reference range is `0xFF30` through `0xFF3F`: 16 bytes containing **32 four-bit waveform samples**.

### Noise Channel — NR41 to NR44 model

Use the noise channel for synthesized percussion.

Controls:
- Envelope (4-bit volume & decay step control)
- Length / gate
- Noise rate & clock shift divider
- Long 15-bit LFSR mode for fuller noise textures (cymbals, explosions, white noise)
- Short 7-bit LFSR mode for metallic snare/hat-like textures
- Original kick, snare, closed-hat, and open-hat-style presets

---

## 3. Composition Techniques

### Tick-scheduled arpeggios

Rapidly cycle note frequencies on one pulse channel to imply a chord. The default update rate may be approximately 60 updates per second, but timing must be derived from BPM and scheduled deterministically rather than assumed to be the physical display refresh rate.

### Wavetable bass

Select or edit an original 32-sample, 4-bit waveform, then sequence notes on the wave channel. Keep waveform data preallocated and use preset changes at safe step boundaries.

### Noise percussion

Use the two LFSR widths (15-bit vs 7-bit), envelope, and length settings to create original synthesized kick, snare, hat, cymbal-like, and glitch percussion. Do not use sampled drums or ripped game audio.

---

## 4. 16-Step Pattern Sequencer Logic

The sequencer manages a 16-step polyphonic event matrix operating across the 4 discrete software channels.

* **Pattern Matrix Structure:**
  * `Step Matrix[16][4]`: Each cell contains `NoteID`, `Velocity/Volume`, `Duty/WaveformIndex`, and `FX_Command`.
* **Tempo Control:** 80 BPM to 180 BPM driven by a fixed-interval hardware timer thread (`java.util.TimerTask` or low-level frame clock).
* **Quantization & Tick Rate:** 4 steps per quarter note (16th note resolution).
* **Pattern Storage:** Local array buffer supporting up to 16 user-editable patterns stored in RIM persistent store (`net.rim.device.api.system.PersistentStore`).

---

## 5. Performance Rule & Preallocation Guidelines (Java ME / CLDC 1.1)

All channel state, note tables, envelopes, LFSR state, wavetables, pattern events, and output buffers **must be allocated before playback starts**.

To ensure smooth, glitch-free audio playback on the BlackBerry Bold 9900 (1.2 GHz single-core MSM8655 processor) under CLDC 1.1 / MIDP 2.0 without triggering Garbage Collection (GC) pauses:

1. **Zero Runtime Object Allocation:**
   * All PCM audio buffers, lookup tables (sine, pulse, frequency divisions), and event structures **MUST** be preallocated during application startup (`startApp()`).
   * **STRICT RULE:** The audio path must not allocate objects (`new`), access storage, use the network, redraw the whole UI, or modify large waveform data structures inside the real-time audio callback or sequence clock thread.

2. **Primitive Matrix Arrays:**
   * Sequences and track parameters are stored in flat, primitive integer or short arrays (e.g., `short[] audioBuffer = new short[512]`).

3. **Audio Output Threading:**
   * Real-time synthesis runs in a high-priority background thread writing directly to the RIM Mobile Audio System (`javax.microedition.media.Player`).
   * If hardware audio driver latency causes buffer underruns, sequence step timing takes precedence over direct touch/key live playback responsiveness.

---

## 6. BlackBerry Bold 9900/9930 Physical QWERTY Mapping

The 640×480 landscape screen combined with the physical keyboard provides a tactile groovebox interface:

```
+-------------------------------------------------------------------------+
| [ChiptuneLab] 120 BPM | Pattern: 01 | Track 1: Pulse 1 | Step: [05/16]  |
| ----------------------------------------------------------------------- |
| Step Grid:  [X] [ ] [ ] [ ]  [X] [ ] [ ] [ ]  [X] [ ] [ ] [ ]  [X] [ ]  |
| Pulse 1:    C-4 . . . D-4 . . . E-4 . . . G-4 .                         |
| Pulse 2:    C-2 . . . . . . . . G-2 . . . . . .                         |
| Wave:       [Bass 1] Sub-Bass Waveform                                  |
| Noise:      [K] . [H] . [S] . [H] . [K] . [H] . [S] . [H] .             |
+-------------------------------------------------------------------------+
```

### Keyboard Controls

| Physical Key | Function |
| :--- | :--- |
| **`W E T Y U I O P`** | Piano keys (C4 – C5 note triggers) |
| **`A S D F G H J K`** | Lower octave notes & drum pad triggers (Kick, Snare, Hi-Hat) |
| **`Z` / `X`** | Octave Shift Down / Octave Shift Up |
| **`SPACE`** | Play / Stop Sequencer |
| **`M`** | Select Active Channel (Pulse 1 -> Pulse 2 -> Wave -> Noise) |
| **`N`** | Toggle Step Editing Grid Mode |
| **`DIAL` (Green) / `END` (Red)** | Act as standard L and R bumper triggers (e.g., for quick pattern shifting or page navigation) |
| **`TRACKPAD` (Optical)** | Omnidirectional navigation across the 16-step grid. Swipe to adjust parameter sliders (BPM, Duty, Volume). Click (depress trackpad) to toggle step activation or lock a dial. |
| **`MENU KEY`** | Open Pattern Load/Save Menu, Preset Manager, and Synthesis Dials |

---

## 7. Reference Register Mapping (GB/GBC Architecture Comparison)

Game Boy and Game Boy Color ROM soundtracks (e.g., created via LSDj, Carillon, GBT Player, or custom C/ASM sound drivers) manipulate the hardware sound registers (`0xFF10`–`0xFF3F`). The table below outlines how ChiptuneLab's software DSP counters map conceptually to these hardware registers:

### Hardware Register Reference (NR10–NR52)

| Register Address | Name | ChiptuneLab DSP Software Counterpart | Function / Behavioral Model |
| :--- | :--- | :--- | :--- |
| **`0xFF10`** | `NR10` | Pulse 1 Sweep Model | Software-modeled pitch bends, laser FX, portamento slide |
| **`0xFF11` / `0xFF16`** | `NR11` / `NR21` | Duty / Sound Length | Pulse wave duty selection (12.5%, 25%, 50%, 75%) & length timer |
| **`0xFF12` / `0xFF17`** | `NR12` / `NR22` | Volume Envelope | 4-bit software volume control with automated step attack/decay envelopes |
| **`0xFF13` / `0xFF18`** | `NR13` / `NR23` | Frequency Low | Low 8 bits of 11-bit frequency pitch divider |
| **`0xFF14` / `0xFF19`** | `NR14` / `NR24` | Frequency High & Trigger | High 3 bits of pitch, length enable flag, and initial trigger bit |
| **`0xFF1A`** | `NR30` | Wave Channel Enable | Software enable/disable for custom 32-sample wavetable playback |
| **`0xFF1C`** | `NR32` | Wave Output Level | Digital volume shift attenuation (0%, 25%, 50%, 100% volume scaling) |
| **`0xFF1D` / `0xFF1E`** | `NR33` / `NR34` | Wave Frequency | 11-bit pitch divider for sub-bass and lead synth waveforms |
| **`0xFF20`** | `NR41` | Noise Sound Length | Duration counter for snare snaps, kick thups, and hi-hats |
| **`0xFF21`** | `NR42` | Noise Volume Envelope | Envelope decay timer for noise percussion sounds |
| **`0xFF22`** | `NR43` | Polynomial Counter | LFSR clock shift ratio and 15-bit (smooth) / 7-bit (metallic) selector |
| **`0xFF24`** | `NR50` | Channel Control / Volume | Master left/right software mix volume |
| **`0xFF25`** | `NR51` | Sound Output Terminal | Software stereo panning mask (routing Channels 1–4) |
| **`0xFF26`** | `NR52` | Sound On/Off | Master audio engine state & status flags |
| **`0xFF30`–`0xFF3F`** | Wave RAM | 32 × 4-bit Wavetable Buffer | 16-byte preallocated buffer containing 32 four-bit waveform samples |

---

## 8. ROM Audio Emulation vs. ChiptuneLab Synthesis Boundary

JavaBoyChimera maintains a strict architectural boundary between standard Game Boy ROM audio emulation and the standalone ChiptuneLab groovebox:

```text
JavaBoyChimera Dual Audio Model
├── Emulator Mode
│   └── Executes user-supplied, legally authorized .gb / .gbc ROMs normally.
│       Program instructions write to virtual sound registers to generate audio.
│
└── ChiptuneLab Mode
    └── Uses original 4-voice synthesized sound:
        Pulse 1, Pulse 2, Wave, Noise.
        No ROM audio extraction, soundtrack ripping, or instrument harvesting.
```

### Scope & Legal Boundary Policy

1. **No ROM Soundtrack Extraction:** ChiptuneLab does **not** implement "ROM soundtrack ripping", instrument harvesting, or converting commercial game tracks into ChiptuneLab patterns/presets.
2. **Normal Emulation Execution:** When running in Emulator Mode, user-supplied ROMs (including legally used homebrew music drivers such as LSDj or Carillon) generate audio through standard Game Boy register emulation.
3. **Safe ChiptuneLab Sound Sources:** ChiptuneLab relies strictly on:
   * **Original Built-in Waveforms:** Preallocated square wave duty cycles, sub-bass wave presets, and LFSR noise textures.
   * **User-Created Waveforms:** Custom 32 four-bit sample values entered or drawn by the user.
   * **Original User Patterns:** 16-step user compositions, drum triggers, envelopes, and tick-scheduled arpeggios.
   * **Public Domain / Homebrew Presets:** Only explicitly licensed or public-domain patterns and parameter banks.

---

## 9. Project Roadmap & Target Status

* **Status:** Design Specification (Native Java Port Target).
* **Target Runtime:** BlackBerry OS 7.0 / 7.1 Java ME Native COD binary.
* **Web Environment:** Included in documentation as a design archetype for offline-first retro audio synthesis on legacy mobile devices.

