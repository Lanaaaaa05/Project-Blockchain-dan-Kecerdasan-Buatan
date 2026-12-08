// eth-lite.js — pengganti lokal minimal untuk subset API Ethers v6 yang dipakai lab ini.
// Dipakai HANYA bila paket "ethers" tidak terpasang (mis. tanpa internet).
// Isi: Keccak-256, secp256k1 (BigInt), ECDSA deterministik RFC 6979, alamat EIP-55,
// Wallet.createRandom / signMessage, hashMessage (EIP-191), dan verifyMessage.
// Hanya untuk pembelajaran; JANGAN dipakai untuk kunci bernilai nyata (tidak constant-time).
import { createHmac, randomBytes } from 'node:crypto';

// ---------- util byte/hex ----------
const hex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (h) => {
  const s = h.startsWith('0x') ? h.slice(2) : h;
  if (s.length % 2 || /[^0-9a-fA-F]/.test(s)) throw new TypeError('hex tidak valid');
  return Uint8Array.from(s.match(/../g) ?? [], (x) => parseInt(x, 16));
};
const toBig = (u8) => BigInt('0x' + (hex(u8) || '0'));
const toBytes32 = (n) => fromHex(n.toString(16).padStart(64, '0'));
export const toUtf8Bytes = (s) => new TextEncoder().encode(s);
const asBytes = (d) => (typeof d === 'string' ? fromHex(d) : Uint8Array.from(d));

// ---------- Keccak-256 (padding 0x01, BUKAN 0x06 milik SHA3) ----------
const M64 = (1n << 64n) - 1n;
const rotl = (x, n) => ((x << BigInt(n)) | (x >> BigInt(64 - n))) & M64;
const RC = [
  0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n,
  0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n,
  0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an,
  0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an,
  0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n,
];
const ROT = [
  [0, 36, 3, 41, 18], [1, 44, 10, 45, 2], [62, 6, 43, 15, 61], [28, 55, 25, 21, 56], [27, 20, 39, 8, 14],
];
function keccakF(s) {
  for (let r = 0; r < 24; r++) {
    const C = [0, 1, 2, 3, 4].map((x) => s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20]);
    for (let x = 0; x < 5; x++) {
      const D = C[(x + 4) % 5] ^ rotl(C[(x + 1) % 5], 1);
      for (let y = 0; y < 25; y += 5) s[y + x] ^= D;
    }
    const B = new Array(25).fill(0n);
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) {
      B[y + 5 * ((2 * x + 3 * y) % 5)] = ROT[x][y] === 0 ? s[x + 5 * y] : rotl(s[x + 5 * y], ROT[x][y]);
    }
    for (let y = 0; y < 25; y += 5) for (let x = 0; x < 5; x++) {
      s[y + x] = B[y + x] ^ (~B[y + ((x + 1) % 5)] & M64 & B[y + ((x + 2) % 5)]);
    }
    s[0] ^= RC[r];
  }
}
export function keccak256Bytes(data) {
  const rate = 136;
  const msg = asBytes(data);
  const padLen = rate - (msg.length % rate);
  const p = new Uint8Array(msg.length + padLen);
  p.set(msg); p[msg.length] ^= 0x01; p[p.length - 1] ^= 0x80;
  const s = new Array(25).fill(0n);
  for (let off = 0; off < p.length; off += rate) {
    for (let i = 0; i < rate / 8; i++) {
      let lane = 0n;
      for (let b = 7; b >= 0; b--) lane = (lane << 8n) | BigInt(p[off + i * 8 + b]);
      s[i] ^= lane;
    }
    keccakF(s);
  }
  const out = new Uint8Array(32);
  for (let i = 0; i < 4; i++) for (let b = 0; b < 8; b++) out[i * 8 + b] = Number((s[i] >> BigInt(8 * b)) & 0xffn);
  return out;
}
export const keccak256 = (data) => '0x' + hex(keccak256Bytes(data));

// ---------- secp256k1 ----------
const P = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const G = [0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n,
  0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n];
const mod = (a, m = P) => ((a % m) + m) % m;
function inv(a, m = P) {
  let [lo, hi, x0, x1] = [mod(a, m), m, 1n, 0n];
  while (hi) { const q = lo / hi; [lo, hi, x0, x1] = [hi, lo - q * hi, x1, x0 - q * x1]; }
  return mod(x0, m);
}
function add(a, b) {
  if (!a) return b; if (!b) return a;
  if (a[0] === b[0]) { if (mod(a[1] + b[1]) === 0n) return null; }
  const l = a[0] === b[0] ? mod(3n * a[0] * a[0] * inv(2n * a[1])) : mod((b[1] - a[1]) * inv(b[0] - a[0]));
  const x = mod(l * l - a[0] - b[0]);
  return [x, mod(l * (a[0] - x) - a[1])];
}
function mul(k, pt) {
  let r = null, q = pt;
  for (let e = mod(k, N); e > 0n; e >>= 1n) { if (e & 1n) r = add(r, q); q = add(q, q); }
  return r;
}
const pubBytes = (pt) => Uint8Array.from([0x04, ...toBytes32(pt[0]), ...toBytes32(pt[1])]);

// RFC 6979 (HMAC-SHA256) — nonce deterministik, seperti Ethers/noble.
function rfc6979(d, h1) {
  const x = toBytes32(d), h = toBytes32(mod(toBig(h1), N));
  const H = (k, ...parts) => new Uint8Array(createHmac('sha256', k).update(Buffer.concat(parts.map((p) => Buffer.from(p)))).digest());
  let V = new Uint8Array(32).fill(1), K = new Uint8Array(32);
  K = H(K, V, [0], x, h); V = H(K, V);
  K = H(K, V, [1], x, h); V = H(K, V);
  for (;;) {
    V = H(K, V);
    const k = toBig(V);
    if (k >= 1n && k < N) return k;
    K = H(K, V, [0]); V = H(K, V);
  }
}
function signDigest(d, digest) {
  const z = mod(toBig(digest), N);
  const k = rfc6979(d, digest);
  const R = mul(k, G);
  let r = mod(R[0], N), s = mod(inv(k, N) * (z + r * d), N);
  let rec = Number(R[1] & 1n) | (R[0] >= N ? 2 : 0);
  if (s > N / 2n) { s = N - s; rec ^= 1; }          // low-s (kanonik)
  return { r, s, v: 27 + rec };
}
function recoverPoint(digest, r, s, v) {
  const rec = v - 27;
  if (!(r > 0n && r < N && s > 0n && s < N) || (rec !== 0 && rec !== 1)) throw new Error('signature tidak valid');
  const x = r, y2 = mod(x ** 3n + 7n);
  let y = 1n, b = y2, e = (P + 1n) / 4n;                // akar kuadrat (P ≡ 3 mod 4)
  for (; e > 0n; e >>= 1n) { if (e & 1n) y = mod(y * b); b = mod(b * b); }
  if (mod(y * y) !== y2) throw new Error('titik R tidak valid');
  if (Number(y & 1n) !== rec) y = P - y;
  const z = mod(toBig(digest), N), rinv = inv(r, N);
  const sR = mul(s, [x, y]), zG = mul(mod(-z, N), G);
  const Q = mul(rinv, add(sR, zG));
  if (!Q) throw new Error('recovery gagal');
  return Q;
}

// ---------- alamat (EIP-55) ----------
const addrFromPoint = (pt) => keccak256Bytes(pubBytes(pt).slice(1)).slice(12);
function checksum(addr20) {
  const lower = hex(addr20), h = hex(keccak256Bytes(toUtf8Bytes(lower)));
  return '0x' + Array.from(lower, (c, i) => (parseInt(h[i], 16) >= 8 ? c.toUpperCase() : c)).join('');
}

// ---------- EIP-191 ----------
export function hashMessage(message) {
  const body = typeof message === 'string' ? toUtf8Bytes(message) : message;
  return keccak256(Uint8Array.from([...toUtf8Bytes(`\x19Ethereum Signed Message:\n${body.length}`), ...body]));
}
export function verifyMessage(message, signature) {
  const sig = fromHex(signature);
  if (sig.length !== 65) throw new TypeError('signature harus 65 byte');
  const Q = recoverPoint(fromHex(hashMessage(message)), toBig(sig.slice(0, 32)), toBig(sig.slice(32, 64)), sig[64]);
  return checksum(addrFromPoint(Q));
}

export class Wallet {
  #d; address; publicKey;                              // kunci privat hanya di memori (#private)
  constructor(privateKeyHex) {
    const d = toBig(fromHex(privateKeyHex));
    if (d < 1n || d >= N) throw new RangeError('kunci privat di luar rentang');
    this.#d = d;
    const Q = mul(d, G);
    this.publicKey = '0x' + hex(pubBytes(Q));
    this.address = checksum(addrFromPoint(Q));
  }
  static createRandom() {
    for (;;) { const b = randomBytes(32); const d = toBig(b); if (d >= 1n && d < N) return new Wallet('0x' + hex(b)); }
  }
  async signMessage(message) {
    const { r, s, v } = signDigest(this.#d, fromHex(hashMessage(message)));
    return '0x' + hex(toBytes32(r)) + hex(toBytes32(s)) + v.toString(16).padStart(2, '0');
  }
}
export const version = 'eth-lite-1.0';
