// Phase 34: 007 Crypto Handshake Matrix (XTEA Obfuscation Engine)
// JavaBoyChimera 64-bit real-time hardware cipher network layer

export class ChimeraCryptoEngine {
  // 128-bit Private Agent Key Matrix (4 x 32-bit integers)
  public static readonly MI6_KEY: number[] = [
    0x00070007, 
    0xDEADC0DE, 
    0x47414E47, // "GANG"
    0x53544552  // "STER"
  ];
  
  private static readonly DELTA = 0x9E3779B9;
  private static readonly ROUNDS = 32;

  /**
   * Encrypts a pair of 32-bit integers inline.
   */
  public static encryptBlock(v: number[]): void {
    let v0 = v[0] | 0;
    let v1 = v[1] | 0;
    let sum = 0;

    for (let i = 0; i < this.ROUNDS; i++) {
      v0 = (v0 + ((((v1 << 4) ^ (v1 >>> 5)) + v1) ^ (sum + this.MI6_KEY[sum & 3]))) | 0;
      sum = (sum + this.DELTA) | 0;
      v1 = (v1 + ((((v0 << 4) ^ (v0 >>> 5)) + v0) ^ (sum + this.MI6_KEY[(sum >>> 11) & 3]))) | 0;
    }

    v[0] = v0;
    v[1] = v1;
  }

  /**
   * Decrypts a pair of 32-bit integers inline.
   */
  public static decryptBlock(v: number[]): void {
    let v0 = v[0] | 0;
    let v1 = v[1] | 0;
    let sum = ((this.DELTA * this.ROUNDS) | 0);

    for (let i = 0; i < this.ROUNDS; i++) {
      v1 = (v1 - ((((v0 << 4) ^ (v0 >>> 5)) + v0) ^ (sum + this.MI6_KEY[(sum >>> 11) & 3]))) | 0;
      sum = (sum - this.DELTA) | 0;
      v0 = (v0 - ((((v1 << 4) ^ (v1 >>> 5)) + v1) ^ (sum + this.MI6_KEY[sum & 3]))) | 0;
    }

    v[0] = v0;
    v[1] = v1;
  }

  /**
   * Packs two 8-bit local inputs/frame counters into a secure 64-bit (8-byte) transmission stream.
   */
  public static packSecureFrame(localInput: number, frameCounter: number): Uint8Array {
    const dataBlock = [localInput | 0, frameCounter | 0];
    this.encryptBlock(dataBlock);

    const payload = new Uint8Array(8);
    payload[0] = (dataBlock[0] >>> 24) & 0xFF;
    payload[1] = (dataBlock[0] >>> 16) & 0xFF;
    payload[2] = (dataBlock[0] >>> 8) & 0xFF;
    payload[3] = dataBlock[0] & 0xFF;

    payload[4] = (dataBlock[1] >>> 24) & 0xFF;
    payload[5] = (dataBlock[1] >>> 16) & 0xFF;
    payload[6] = (dataBlock[1] >>> 8) & 0xFF;
    payload[7] = dataBlock[1] & 0xFF;

    return payload;
  }

  /**
   * Unpacks and decrypts an 8-byte secure network payload.
   */
  public static unpackSecureFrame(payload: Uint8Array): { inputMask: number; frameCounter: number } {
    if (payload.length < 8) {
      return { inputMask: 0, frameCounter: 0 };
    }

    const decryptedBlock = [
      ((payload[0] & 0xFF) << 24) | ((payload[1] & 0xFF) << 16) | ((payload[2] & 0xFF) << 8) | (payload[3] & 0xFF),
      ((payload[4] & 0xFF) << 24) | ((payload[5] & 0xFF) << 16) | ((payload[6] & 0xFF) << 8) | (payload[7] & 0xFF)
    ];

    this.decryptBlock(decryptedBlock);

    return {
      inputMask: decryptedBlock[0] & 0xFF,
      frameCounter: decryptedBlock[1]
    };
  }

  /**
   * Formats a Uint8Array byte array to hexadecimal string representation (e.g., "07 DE AD C0 47 41 4E 53")
   */
  public static toHexString(bytes: Uint8Array): string {
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join(' ');
  }
}
