// ============================================================
// Shared zero-dependency binary & Base64URL codec helpers.
// Works identically in browsers and Node.js (no escape/unescape).
// ============================================================

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: false });

export function utf8ToBytes(str) {
  return utf8Encoder.encode(String(str ?? ''));
}

export function bytesToUtf8(bytes) {
  return utf8Decoder.decode(bytes);
}

export function bytesToB64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function'
    ? btoa(bin)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
}

export function b64UrlToBytes(str) {
  if (typeof str !== 'string' || !/^[A-Za-z0-9\\-_]+$/.test(str)) {
    throw new Error('Invalid Base64URL share code. Check that the entire code was copied.');
  }

  // A Base64URL token whose length is 1 modulo 4 can never be valid.
  // Previously this reached atob() and surfaced as an opaque browser
  // DOMException. In practice this usually means a copied URL was truncated.
  if (str.length % 4 === 1) {
    throw new Error('Incomplete share code: the copied link appears to be truncated. Copy the full link and try again.');
  }

  const norm = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  if (typeof atob === 'function') {
    let bin;
    try {
      bin = atob(padded);
    } catch {
      throw new Error('Invalid share-code encoding. The link may have been altered or truncated.');
    }
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

export class BitWriter {
  constructor() {
    this.bytes = [];
    this.cur = 0;
    this.bits = 0;
  }

  write(val, bitCount) {
    const n = Math.floor(val);
    for (let i = bitCount - 1; i >= 0; i--) {
      this.cur = (this.cur << 1) | ((n >>> i) & 1);
      this.bits++;
      if (this.bits === 8) {
        this.bytes.push(this.cur);
        this.cur = 0;
        this.bits = 0;
      }
    }
  }

  writeBytes(bytes) {
    for (let i = 0; i < bytes.length; i++) {
      this.write(bytes[i], 8);
    }
  }

  finish() {
    if (this.bits > 0) {
      this.bytes.push(this.cur << (8 - this.bits));
    }
    return new Uint8Array(this.bytes);
  }
}

export class BitReader {
  constructor(bytes) {
    this.bytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    this.pos = 0;
  }

  remaining() {
    return this.bytes.length * 8 - this.pos;
  }

  read(bitCount) {
    if (bitCount === 0) return 0;
    if (this.pos + bitCount > this.bytes.length * 8) {
      throw new Error('Unexpected end of encoded build data.');
    }
    let val = 0;
    for (let i = 0; i < bitCount; i++) {
      const byteIdx = this.pos >>> 3;
      const bitIdx = 7 - (this.pos & 7);
      val = (val << 1) | ((this.bytes[byteIdx] >>> bitIdx) & 1);
      this.pos++;
    }
    return val >>> 0;
  }

  readBytes(len) {
    const out = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      out[i] = this.read(8);
    }
    return out;
  }
}
