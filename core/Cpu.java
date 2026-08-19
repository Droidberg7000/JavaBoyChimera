package core;

/**
 * Portable Game Boy / Game Boy Color Z80-like 8-bit CPU core for ChimeraOS.
 * Independent of any platform or UI frameworks (no LCdui / RIM dependencies).
 */
public class Cpu {
    // 8-bit registers
    public int a, f, b, c, d, e, h, l;
    // 16-bit registers
    public int pc;
    public int sp;

    // Interrupt flags
    public boolean ime; // Interrupt Master Enable
    public int ie;  // Interrupt Enable (0xFFFF)
    public int ifl; // Interrupt Flag (0xFF0F)

    // GBC Specific Logic Matrix
    public boolean doubleSpeed = false;
    public boolean prepareSpeedSwitch = false;

    // CPU Cycles counter
    public long cycles;

    public Cpu() {
        reset();
    }

    public void reset() {
        // GBC Initial State Matrix
        a = 0x11; f = 0x80;
        b = 0x00; c = 0x00;
        d = 0xFF; e = 0x56;
        h = 0x00; l = 0x0D;
        pc = 0x0100;
        sp = 0xFFFE;
        ime = true;
        cycles = 0;
        doubleSpeed = false;
        prepareSpeedSwitch = false;
    }

    public int step(Memory memory) {
        // Interrupt Handling
        if (ime && (ifl & ie) != 0) {
            handleInterrupts(memory);
        }

        // Telemetry check for GBC Speed Switch (KEY1 register 0xFF4D)
        int key1 = memory.readByte(0xFF4D);
        prepareSpeedSwitch = (key1 & 0x01) != 0;
        
        int opcode = memory.readByte(pc++) & 0xFF;
        int opCycles = 0;

        switch (opcode) {
            case 0x00: // NOP
                opCycles = 4;
                break;
            case 0x01: // LD BC, d16
                c = memory.readByte(pc++) & 0xFF;
                b = memory.readByte(pc++) & 0xFF;
                opCycles = 12;
                break;
            case 0x03: // INC BC
                setBC(getBC() + 1);
                opCycles = 8;
                break;
            case 0x04: // INC B
                b = inc8(b);
                opCycles = 4;
                break;
            case 0x05: // DEC B
                b = dec8(b);
                opCycles = 4;
                break;
            case 0x06: // LD B, d8
                b = memory.readByte(pc++) & 0xFF;
                opCycles = 8;
                break;
            case 0x0B: // DEC BC
                setBC(getBC() - 1);
                opCycles = 8;
                break;
            case 0x0C: // INC C
                c = inc8(c);
                opCycles = 4;
                break;
            case 0x0D: // DEC C
                c = dec8(c);
                opCycles = 4;
                break;
            case 0x0E: // LD C, d8
                c = memory.readByte(pc++) & 0xFF;
                opCycles = 8;
                break;
            case 0x10: // STOP (GBC Speed Switch Trigger)
                if (prepareSpeedSwitch) {
                    doubleSpeed = !doubleSpeed;
                    prepareSpeedSwitch = false;
                    memory.writeByte(0xFF4D, (doubleSpeed ? 0x80 : 0x00));
                    opCycles = 4; 
                } else {
                    opCycles = 4;
                }
                break;
            case 0x11: // LD DE, d16
                e = memory.readByte(pc++) & 0xFF;
                d = memory.readByte(pc++) & 0xFF;
                opCycles = 12;
                break;
            case 0x13: // INC DE
                setDE(getDE() + 1);
                opCycles = 8;
                break;
            case 0x14: // INC D
                d = inc8(d);
                opCycles = 4;
                break;
            case 0x15: // DEC D
                d = dec8(d);
                opCycles = 4;
                break;
            case 0x16: // LD D, d8
                d = memory.readByte(pc++) & 0xFF;
                opCycles = 8;
                break;
            case 0x18: // JR r8
                pc += (byte)memory.readByte(pc++) + 1;
                opCycles = 12;
                break;
            case 0x1B: // DEC DE
                setDE(getDE() - 1);
                opCycles = 8;
                break;
            case 0x1C: // INC E
                e = inc8(e);
                opCycles = 4;
                break;
            case 0x1D: // DEC E
                e = dec8(e);
                opCycles = 4;
                break;
            case 0x1E: // LD E, d8
                e = memory.readByte(pc++) & 0xFF;
                opCycles = 8;
                break;
            case 0x20: // JR NZ, r8
                if ((f & 0x80) == 0) {
                    pc += (byte)memory.readByte(pc++);
                    opCycles = 12;
                } else {
                    pc++;
                    opCycles = 8;
                }
                break;
            case 0x21: // LD HL, d16
                l = memory.readByte(pc++) & 0xFF;
                h = memory.readByte(pc++) & 0xFF;
                opCycles = 12;
                break;
            case 0x22: // LD (HL+), A
                memory.writeByte(getHL(), a);
                setHL(getHL() + 1);
                opCycles = 8;
                break;
            case 0x23: // INC HL
                setHL(getHL() + 1);
                opCycles = 8;
                break;
            case 0x24: // INC H
                h = inc8(h);
                opCycles = 4;
                break;
            case 0x25: // DEC H
                h = dec8(h);
                opCycles = 4;
                break;
            case 0x26: // LD H, d8
                h = memory.readByte(pc++) & 0xFF;
                opCycles = 8;
                break;
            case 0x28: // JR Z, r8
                if ((f & 0x80) != 0) {
                    pc += (byte)memory.readByte(pc++);
                    opCycles = 12;
                } else {
                    pc++;
                    opCycles = 8;
                }
                break;
            case 0x2A: // LD A, (HL+)
                a = memory.readByte(getHL()) & 0xFF;
                setHL(getHL() + 1);
                opCycles = 8;
                break;
            case 0x2B: // DEC HL
                setHL(getHL() - 1);
                opCycles = 8;
                break;
            case 0x2C: // INC L
                l = inc8(l);
                opCycles = 4;
                break;
            case 0x2D: // DEC L
                l = dec8(l);
                opCycles = 4;
                break;
            case 0x2E: // LD L, d8
                l = memory.readByte(pc++) & 0xFF;
                opCycles = 8;
                break;
            case 0x30: // JR NC, r8
                if ((f & 0x10) == 0) {
                    pc += (byte)memory.readByte(pc++);
                    opCycles = 12;
                } else {
                    pc++;
                    opCycles = 8;
                }
                break;
            case 0x31: // LD SP, d16
                sp = (memory.readByte(pc++) & 0xFF) | ((memory.readByte(pc++) & 0xFF) << 8);
                opCycles = 12;
                break;
            case 0x32: // LD (HL-), A
                memory.writeByte(getHL(), a);
                setHL(getHL() - 1);
                opCycles = 8;
                break;
            case 0x3A: // LD A, (HL-)
                a = memory.readByte(getHL()) & 0xFF;
                setHL(getHL() - 1);
                opCycles = 8;
                break;
            case 0x38: // JR C, r8
                if ((f & 0x10) != 0) {
                    pc += (byte)memory.readByte(pc++);
                    opCycles = 12;
                } else {
                    pc++;
                    opCycles = 8;
                }
                break;
            case 0x3E: // LD A, d8
                a = memory.readByte(pc++) & 0xFF;
                opCycles = 8;
                break;
            case 0x77: // LD (HL), A
                memory.writeByte(getHL(), a);
                opCycles = 8;
                break;
            case 0x80: // ADD A, B
                add8(b, false);
                opCycles = 4;
                break;
            case 0x81: // ADD A, C
                add8(c, false);
                opCycles = 4;
                break;
            case 0x82: // ADD A, D
                add8(d, false);
                opCycles = 4;
                break;
            case 0x83: // ADD A, E
                add8(e, false);
                opCycles = 4;
                break;
            case 0x84: // ADD A, H
                add8(h, false);
                opCycles = 4;
                break;
            case 0x85: // ADD A, L
                add8(l, false);
                opCycles = 4;
                break;
            case 0x86: // ADD A, (HL)
                add8(memory.readByte(getHL()), false);
                opCycles = 8;
                break;
            case 0x87: // ADD A, A
                add8(a, false);
                opCycles = 4;
                break;
            case 0x88: // ADC A, B
                add8(b, true);
                opCycles = 4;
                break;
            case 0x89: // ADC A, C
                add8(c, true);
                opCycles = 4;
                break;
            case 0x8A: // ADC A, D
                add8(d, true);
                opCycles = 4;
                break;
            case 0x8B: // ADC A, E
                add8(e, true);
                opCycles = 4;
                break;
            case 0x8C: // ADC A, H
                add8(h, true);
                opCycles = 4;
                break;
            case 0x8D: // ADC A, L
                add8(l, true);
                opCycles = 4;
                break;
            case 0x8E: // ADC A, (HL)
                add8(memory.readByte(getHL()), true);
                opCycles = 8;
                break;
            case 0x8F: // ADC A, A
                add8(a, true);
                opCycles = 4;
                break;
            case 0x90: // SUB B
                sub8(b, false);
                opCycles = 4;
                break;
            case 0x91: // SUB C
                sub8(c, false);
                opCycles = 4;
                break;
            case 0x92: // SUB D
                sub8(d, false);
                opCycles = 4;
                break;
            case 0x93: // SUB E
                sub8(e, false);
                opCycles = 4;
                break;
            case 0x94: // SUB H
                sub8(h, false);
                opCycles = 4;
                break;
            case 0x95: // SUB L
                sub8(l, false);
                opCycles = 4;
                break;
            case 0x96: // SUB (HL)
                sub8(memory.readByte(getHL()), false);
                opCycles = 8;
                break;
            case 0x97: // SUB A
                sub8(a, false);
                opCycles = 4;
                break;
            case 0xA0: // AND B
                and8(b);
                opCycles = 4;
                break;
            case 0xA1: // AND C
                and8(c);
                opCycles = 4;
                break;
            case 0xA2: // AND D
                and8(d);
                opCycles = 4;
                break;
            case 0xA3: // AND E
                and8(e);
                opCycles = 4;
                break;
            case 0xA4: // AND H
                and8(h);
                opCycles = 4;
                break;
            case 0xA5: // AND L
                and8(l);
                opCycles = 4;
                break;
            case 0xA6: // AND (HL)
                and8(memory.readByte(getHL()));
                opCycles = 8;
                break;
            case 0xA7: // AND A
                and8(a);
                opCycles = 4;
                break;
            case 0xB0: // OR B
                or8(b);
                opCycles = 4;
                break;
            case 0xB1: // OR C
                or8(c);
                opCycles = 4;
                break;
            case 0xB2: // OR D
                or8(d);
                opCycles = 4;
                break;
            case 0xB3: // OR E
                or8(e);
                opCycles = 4;
                break;
            case 0xB4: // OR H
                or8(h);
                opCycles = 4;
                break;
            case 0xB5: // OR L
                or8(l);
                opCycles = 4;
                break;
            case 0xB6: // OR (HL)
                or8(memory.readByte(getHL()));
                opCycles = 8;
                break;
            case 0xB7: // OR A
                or8(a);
                opCycles = 4;
                break;
            case 0xB8: // CP B
                cp8(b);
                opCycles = 4;
                break;
            case 0xB9: // CP C
                cp8(c);
                opCycles = 4;
                break;
            case 0xBA: // CP D
                cp8(d);
                opCycles = 4;
                break;
            case 0xBB: // CP E
                cp8(e);
                opCycles = 4;
                break;
            case 0xBC: // CP H
                cp8(h);
                opCycles = 4;
                break;
            case 0xBD: // CP L
                cp8(l);
                opCycles = 4;
                break;
            case 0xBE: // CP (HL)
                cp8(memory.readByte(getHL()));
                opCycles = 8;
                break;
            case 0xBF: // CP A
                cp8(a);
                opCycles = 4;
                break;
            case 0xAF: // XOR A
                a = 0;
                f = 0x80; // Zero flag set
                opCycles = 4;
                break;
            case 0xC1: // POP BC
                setBC(popWord(memory));
                opCycles = 12;
                break;
            case 0xC3: // JP a16
                pc = (memory.readByte(pc++) & 0xFF) | ((memory.readByte(pc++) & 0xFF) << 8);
                opCycles = 16;
                break;
            case 0xC5: // PUSH BC
                pushWord(memory, getBC());
                opCycles = 16;
                break;
            case 0xC9: // RET
                pc = popWord(memory);
                opCycles = 16;
                break;
            case 0xCD: // CALL a16
                int cL = memory.readByte(pc++) & 0xFF;
                int cH = memory.readByte(pc++) & 0xFF;
                pushWord(memory, pc);
                pc = (cH << 8) | cL;
                opCycles = 24;
                break;
            case 0xD1: // POP DE
                setDE(popWord(memory));
                opCycles = 12;
                break;
            case 0xD5: // PUSH DE
                pushWord(memory, getDE());
                opCycles = 16;
                break;
            case 0xE1: // POP HL
                setHL(popWord(memory));
                opCycles = 12;
                break;
            case 0xE5: // PUSH HL
                pushWord(memory, getHL());
                opCycles = 16;
                break;
            case 0xF1: // POP AF
                setAF(popWord(memory));
                opCycles = 12;
                break;
            case 0xF5: // PUSH AF
                pushWord(memory, getAF());
                opCycles = 16;
                break;
            case 0xFB: // EI
                ime = true;
                opCycles = 4;
                break;
            case 0xF3: // DI
                ime = false;
                opCycles = 4;
                break;
            case 0xE0: // LDH (n), A
                memory.writeByte(0xFF00 | (memory.readByte(pc++) & 0xFF), a);
                opCycles = 12;
                break;
            case 0xF0: // LDH A, (n)
                a = memory.readByte(0xFF00 | (memory.readByte(pc++) & 0xFF)) & 0xFF;
                opCycles = 12;
                break;
            case 0xE2: // LD (C), A
                memory.writeByte(0xFF00 | c, a);
                opCycles = 8;
                break;
            case 0xF2: // LD A, (C)
                a = memory.readByte(0xFF00 | c) & 0xFF;
                opCycles = 8;
                break;
            case 0xCB: // CB Prefix
                opCycles = executeCB(memory);
                break;
            default:
                // Log unimplemented opcode in Gangster Matrix
                System.out.println("DEBUG: [LR35902] Unimplemented Opcode: 0x" + Integer.toHexString(opcode).toUpperCase());
                opCycles = 4;
                break;
        }

        cycles += opCycles;
        return opCycles;
    }

    private int getBC() { return (b << 8) | c; }
    private void setBC(int val) { b = (val >> 8) & 0xFF; c = val & 0xFF; }
    private int getDE() { return (d << 8) | e; }
    private void setDE(int val) { d = (val >> 8) & 0xFF; e = val & 0xFF; }
    private int getHL() { return (h << 8) | l; }
    private void setHL(int val) { h = (val >> 8) & 0xFF; l = val & 0xFF; }
    private int getAF() { return (a << 8) | f; }
    private void setAF(int val) { a = (val >> 8) & 0xFF; f = val & 0xF0; }

    private int inc8(int val) {
        int res = (val + 1) & 0xFF;
        f = (res == 0 ? 0x80 : 0) | ((val & 0x0F) == 0x0F ? 0x20 : 0);
        return res;
    }

    private int dec8(int val) {
        int res = (val - 1) & 0xFF;
        f = (res == 0 ? 0x80 : 0) | 0x40 | ((val & 0x0F) == 0 ? 0x20 : 0);
        return res;
    }

    private void add8(int val, boolean adc) {
        int carry = adc && (f & 0x10) != 0 ? 1 : 0;
        int res = a + val + carry;
        f = (res > 0xFF ? 0x10 : 0) | ((res & 0xFF) == 0 ? 0x80 : 0) | (((a & 0x0F) + (val & 0x0F) + carry) > 0x0F ? 0x20 : 0);
        a = res & 0xFF;
    }

    private void sub8(int val, boolean sbc) {
        int carry = sbc && (f & 0x10) != 0 ? 1 : 0;
        int res = a - val - carry;
        f = 0x40 | (res < 0 ? 0x10 : 0) | ((res & 0xFF) == 0 ? 0x80 : 0) | (((a & 0x0F) - (val & 0x0F) - carry) < 0 ? 0x20 : 0);
        a = res & 0xFF;
    }

    private void and8(int val) {
        a &= val;
        f = (a == 0 ? 0x80 : 0) | 0x20;
    }

    private void or8(int val) {
        a |= val;
        f = (a == 0 ? 0x80 : 0);
    }

    private void xor8(int val) {
        a ^= val;
        f = (a == 0 ? 0x80 : 0);
    }

    private void cp8(int val) {
        int res = a - val;
        f = 0x40 | (res < 0 ? 0x10 : 0) | ((res & 0xFF) == 0 ? 0x80 : 0) | (((a & 0x0F) - (val & 0x0F)) < 0 ? 0x20 : 0);
    }

    private int executeCB(Memory memory) {
        int cbOpcode = memory.readByte(pc++) & 0xFF;
        int regIdx = cbOpcode & 0x07;
        int bitIdx = (cbOpcode >> 3) & 0x07;
        int mode = (cbOpcode >> 6) & 0x03;

        int val = getRegByIdx(regIdx, memory);

        if (mode == 0) { // Shifts/Rotates
            switch ((cbOpcode >> 3) & 0x07) {
                case 0: val = rlc(val); break;
                case 1: val = rrc(val); break;
                case 2: val = rl(val); break;
                case 3: val = rr(val); break;
                case 4: val = sla(val); break;
                case 5: val = sra(val); break;
                case 6: val = swap(val); break;
                case 7: val = srl(val); break;
            }
        } else if (mode == 1) { // BIT
            bit(bitIdx, val);
            return (regIdx == 6) ? 12 : 8;
        } else if (mode == 2) { // RES
            val &= ~(1 << bitIdx);
        } else if (mode == 3) { // SET
            val |= (1 << bitIdx);
        }

        setRegByIdx(regIdx, val, memory);
        return (regIdx == 6) ? 16 : 8;
    }

    private int getRegByIdx(int idx, Memory memory) {
        switch (idx) {
            case 0: return b; case 1: return c; case 2: return d; case 3: return e;
            case 4: return h; case 5: return l; case 6: return memory.readByte(getHL()) & 0xFF;
            case 7: return a;
        }
        return 0;
    }

    private void setRegByIdx(int idx, int val, Memory memory) {
        val &= 0xFF;
        switch (idx) {
            case 0: b = val; break; case 1: c = val; break; case 2: d = val; break;
            case 3: e = val; break; case 4: h = val; break; case 5: l = val; break;
            case 6: memory.writeByte(getHL(), val); break; case 7: a = val; break;
        }
    }

    private int rlc(int val) {
        int carry = (val >> 7) & 1;
        int res = ((val << 1) | carry) & 0xFF;
        f = (res == 0 ? 0x80 : 0) | (carry == 1 ? 0x10 : 0);
        return res;
    }

    private int rrc(int val) {
        int carry = val & 1;
        int res = ((val >> 1) | (carry << 7)) & 0xFF;
        f = (res == 0 ? 0x80 : 0) | (carry == 1 ? 0x10 : 0);
        return res;
    }

    private int rl(int val) {
        int carry = (f >> 4) & 1;
        int newCarry = (val >> 7) & 1;
        int res = ((val << 1) | carry) & 0xFF;
        f = (res == 0 ? 0x80 : 0) | (newCarry == 1 ? 0x10 : 0);
        return res;
    }

    private int rr(int val) {
        int carry = (f >> 4) & 1;
        int newCarry = val & 1;
        int res = ((val >> 1) | (carry << 7)) & 0xFF;
        f = (res == 0 ? 0x80 : 0) | (newCarry == 1 ? 0x10 : 0);
        return res;
    }

    private int sla(int val) {
        int carry = (val >> 7) & 1;
        int res = (val << 1) & 0xFF;
        f = (res == 0 ? 0x80 : 0) | (carry == 1 ? 0x10 : 0);
        return res;
    }

    private int sra(int val) {
        int carry = val & 1;
        int res = (byte)val >> 1; // Sign extend
        res &= 0xFF;
        f = (res == 0 ? 0x80 : 0) | (carry == 1 ? 0x10 : 0);
        return res;
    }

    private int swap(int val) {
        int res = ((val & 0x0F) << 4) | ((val & 0xF0) >> 4);
        f = (res == 0 ? 0x80 : 0);
        return res;
    }

    private int srl(int val) {
        int carry = val & 1;
        int res = val >> 1;
        f = (res == 0 ? 0x80 : 0) | (carry == 1 ? 0x10 : 0);
        return res;
    }

    private void bit(int b, int val) {
        f = (f & 0x10) | 0x20 | ((val & (1 << b)) == 0 ? 0x80 : 0);
    }

    private void handleInterrupts(Memory memory) {
        int fired = ifl & ie;
        if ((fired & 0x01) != 0) { // V-Blank
            ime = false;
            ifl &= ~0x01;
            pushWord(memory, pc);
            pc = 0x0040;
        }
    }

    private void pushWord(Memory memory, int value) {
        memory.writeByte(--sp, (value >> 8) & 0xFF);
        memory.writeByte(--sp, value & 0xFF);
    }

    private int popWord(Memory memory) {
        int low = memory.readByte(sp++) & 0xFF;
        int high = memory.readByte(sp++) & 0xFF;
        return (high << 8) | low;
    }
}
