import RNFS from 'react-native-fs';

export type EncodingType = 'utf-8' | 'gbk' | 'gb2312' | 'big5' | 'utf-16le' | 'utf-16be';

class EncodingDetector {
  private readonly SAMPLE_SIZE = 4096;

  async detectEncoding(filePath: string): Promise<EncodingType> {
    try {
      const buffer = await RNFS.read(filePath, this.SAMPLE_SIZE, 0, 'base64');
      const bytes = this.base64ToUint8Array(buffer);
      return this.detectFromBytes(bytes);
    } catch (error) {
      console.error('Encoding detection error:', error);
      return 'utf-8';
    }
  }

  private base64ToUint8Array(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  private detectFromBytes(bytes: Uint8Array): EncodingType {
    if (bytes.length < 3) return 'utf-8';

    const b0 = bytes[0];
    const b1 = bytes[1];
    const b2 = bytes[2];
    const b3 = bytes.length > 3 ? bytes[3] : 0;

    if (b0 === 0xEF && b1 === 0xBB && b2 === 0xBF) {
      return 'utf-8';
    }

    if (b0 === 0xFF && b1 === 0xFE) {
      return 'utf-16le';
    }

    if (b0 === 0xFE && b1 === 0xFF) {
      return 'utf-16be';
    }

    if (b0 === 0x84 && b1 === 0x31 && b2 === 0x95 && b3 === 0x33) {
      return 'gbk';
    }

    const gbkScore = this.scoreGBK(bytes);
    const utf8Score = this.scoreUTF8(bytes);
    const big5Score = this.scoreBig5(bytes);

    if (gbkScore > utf8Score && gbkScore > big5Score) {
      return 'gbk';
    } else if (big5Score > utf8Score) {
      return 'big5';
    } else {
      return 'utf-8';
    }
  }

  private scoreUTF8(bytes: Uint8Array): number {
    let score = 0;
    let i = 0;

    while (i < bytes.length) {
      const byte = bytes[i];

      if (byte < 0x80) {
        score += 1;
        i += 1;
      } else if ((byte & 0xE0) === 0xC0) {
        if (i + 1 < bytes.length && (bytes[i + 1] & 0xC0) === 0x80) {
          score += 2;
          i += 2;
        } else {
          i += 1;
        }
      } else if ((byte & 0xF0) === 0xE0) {
        if (i + 2 < bytes.length &&
            (bytes[i + 1] & 0xC0) === 0x80 &&
            (bytes[i + 2] & 0xC0) === 0x80) {
          score += 3;
          i += 3;
        } else {
          i += 1;
        }
      } else if ((byte & 0xF8) === 0xF0) {
        if (i + 3 < bytes.length &&
            (bytes[i + 1] & 0xC0) === 0x80 &&
            (bytes[i + 2] & 0xC0) === 0x80 &&
            (bytes[i + 3] & 0xC0) === 0x80) {
          score += 4;
          i += 4;
        } else {
          i += 1;
        }
      } else {
        i += 1;
      }
    }

    return score;
  }

  private scoreGBK(bytes: Uint8Array): number {
    let score = 0;
    let i = 0;

    while (i < bytes.length) {
      const byte = bytes[i];

      if (byte < 0x80) {
        score += 1;
        i += 1;
      } else if (byte >= 0x81 && byte <= 0xFE) {
        if (i + 1 < bytes.length) {
          const nextByte = bytes[i + 1];
          if ((nextByte >= 0x40 && nextByte <= 0x7E) ||
              (nextByte >= 0x80 && nextByte <= 0xFE)) {
            score += 2;
            i += 2;
          } else {
            i += 1;
          }
        } else {
          i += 1;
        }
      } else {
        i += 1;
      }
    }

    return score;
  }

  private scoreBig5(bytes: Uint8Array): number {
    let score = 0;
    let i = 0;

    while (i < bytes.length) {
      const byte = bytes[i];

      if (byte < 0x80) {
        score += 1;
        i += 1;
      } else if (byte >= 0x81 && byte <= 0xFE) {
        if (i + 1 < bytes.length) {
          const nextByte = bytes[i + 1];
          if ((nextByte >= 0x40 && nextByte <= 0x7E) ||
              (nextByte >= 0xA1 && nextByte <= 0xFE)) {
            score += 2;
            i += 2;
          } else {
            i += 1;
          }
        } else {
          i += 1;
        }
      } else {
        i += 1;
      }
    }

    return score;
  }
}

export const encodingDetector = new EncodingDetector();