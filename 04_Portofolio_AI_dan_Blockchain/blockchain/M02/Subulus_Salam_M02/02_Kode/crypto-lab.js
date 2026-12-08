// crypto-lab.js — hash, schema, Merkle tree, proof, dan pemeriksaan signer.
// Aturan pohon (sesuai bahan ajar Minggu 2):
//   serialisasi : JSON array [1,id,creator,assetDigest,license], UTF-8
//   daun        : SHA256(0x00 || byte serialisasi)
//   parent      : SHA256(0x01 || leftDigest || rightDigest)   (byte biner 32+32, bukan teks hex)
//   pasangan    : berurutan, tidak disortir
//   jumlah ganjil: node terakhir pada tingkat itu diduplikasi
//   dataset kosong: ditolak; satu daun -> proof kosong
import { createHash } from 'node:crypto';

// Backend Ethers: pakai paket resmi "ethers" bila terpasang; bila tidak, pakai eth-lite.js (lokal).
let eth, backendName;
try {
  eth = await import('ethers');
  backendName = `ethers ${eth.version}`;
} catch {
  eth = await import('./eth-lite.js');
  backendName = `eth-lite (pengganti lokal; paket ethers tidak terpasang)`;
}
export const BACKEND = backendName;
export const { keccak256, toUtf8Bytes, Wallet, verifyMessage } = eth;

export const SCHEMA_VERSION = 1;
export const FIELDS = ['id', 'creator', 'assetDigest', 'license'];
export const REFERENCE_ROOT = 'ef468a6d165e03efc2af00550ed3b70d04e58d3bc5f3b615b284bcbd8c748c5e';

// ---------- hash teks ----------
export const sha256 = (data) => createHash('sha256').update(data).digest();
/** SHA-256 atas byte UTF-8 dari teks; hasil hex 64 karakter. */
export const hashText = (text) => createHash('sha256').update(Buffer.from(text, 'utf8')).digest('hex');
/** Keccak-256 (varian Ethereum, bukan SHA3-256) atas byte UTF-8; hex tanpa prefiks 0x. */
export const keccakText = (text) => keccak256(toUtf8Bytes(text)).slice(2);
/** SHA3-256 standar NIST FIPS 202 (node:crypto), sebagai pembanding Keccak. */
export const sha3Text = (text) => createHash('sha3-256').update(Buffer.from(text, 'utf8')).digest('hex');
/** Jumlah bit yang berbeda antara dua digest hex dengan panjang sama. */
export function changedBits(hexA, hexB) {
  if (hexA.length !== hexB.length) throw new RangeError('panjang digest berbeda');
  let n = 0;
  for (let i = 0; i < hexA.length; i++) {
    let x = parseInt(hexA[i], 16) ^ parseInt(hexB[i], 16);
    while (x) { n += x & 1; x >>= 1; }
  }
  return n;
}

// ---------- schema & canonical ----------
export function validateRecord(tx) {
  if (tx === null || typeof tx !== 'object' || Array.isArray(tx)) throw new TypeError('record harus objek');
  const keys = Object.keys(tx);
  if (keys.length !== FIELDS.length || !FIELDS.every((k) => keys.includes(k))) {
    throw new TypeError(`schema ditolak: field harus tepat ${FIELDS.join(', ')}`);
  }
  for (const k of FIELDS) {
    if (typeof tx[k] !== 'string' || tx[k].length === 0) throw new TypeError(`field ${k} harus string tidak kosong`);
  }
  return tx;
}
/** Representasi canonical: array [1,id,creator,assetDigest,license]; urutan key objek tidak berpengaruh. */
export function canonical(tx) {
  validateRecord(tx);
  return JSON.stringify([SCHEMA_VERSION, tx.id, tx.creator, tx.assetDigest, tx.license]);
}

// ---------- Merkle tree ----------
export const leafHash = (tx) => sha256(Buffer.concat([Buffer.from([0]), Buffer.from(canonical(tx), 'utf8')]));
export const parentHash = (left, right) => sha256(Buffer.concat([Buffer.from([1]), left, right]));

export function buildTree(records) {
  if (!Array.isArray(records) || records.length === 0) throw new RangeError('empty dataset');
  const levels = [records.map(leafHash)];
  while (levels.at(-1).length > 1) {
    const row = levels.at(-1), next = [];
    for (let i = 0; i < row.length; i += 2) next.push(parentHash(row[i], row[i + 1] ?? row[i]));
    levels.push(next);
  }
  return levels;
}
export const rootHex = (levels) => levels.at(-1)[0].toString('hex');

/** Proof untuk daun berindeks i (berbasis 0): daftar {side, hash}; side = posisi sibling relatif terhadap current. */
export function getProof(levels, index) {
  if (!Number.isInteger(index) || index < 0 || index >= levels[0].length) throw new RangeError('indeks di luar rentang');
  const proof = [];
  let i = index;
  for (let l = 0; l < levels.length - 1; l++) {
    const row = levels[l];
    const isRight = i % 2 === 1;
    const sib = isRight ? row[i - 1] : (row[i + 1] ?? row[i]);   // sibling ganjil = diri sendiri
    proof.push({ side: isRight ? 'left' : 'right', hash: sib.toString('hex') });
    i = Math.floor(i / 2);
  }
  return proof;
}

const HEX64 = /^[0-9a-fA-F]{64}$/;
/** Verifikasi inklusi terhadap root TEPERCAYA. Mengembalikan boolean; input rusak melempar TypeError. */
export function verifyProof(record, proof, trustedRoot) {
  if (!Array.isArray(proof)) throw new TypeError('proof harus array');
  if (typeof trustedRoot !== 'string' || !HEX64.test(trustedRoot)) throw new TypeError('root harus 64 karakter hex');
  let current = leafHash(record);
  for (const step of proof) {
    if (!step || (step.side !== 'left' && step.side !== 'right') || typeof step.hash !== 'string' || !HEX64.test(step.hash)) {
      throw new TypeError('langkah proof tidak valid');
    }
    const sibling = Buffer.from(step.hash, 'hex');
    current = step.side === 'left' ? parentHash(sibling, current) : parentHash(current, sibling);
  }
  return current.toString('hex') === trustedRoot.toLowerCase();
}

// ---------- autentikasi root ----------
export const ROOT_CONTEXT = 'MEDIA-LAB:v1';
/** Pernyataan penerbit: konteks, versi, algoritma, kebijakan pasangan, jumlah record, dan root. */
export const rootStatement = (count, root) =>
  `${ROOT_CONTEXT}:merkle-root:alg=sha256-tag00/01:odd=duplicate-last:count=${count}:root=${root}`;

/** Keputusan valid: alamat pulihan HARUS sama dengan expectedAddress (verifyMessage hanya mengembalikan alamat). */
export function verifySigner(message, signature, expectedAddress) {
  try {
    return verifyMessage(message, signature).toLowerCase() === String(expectedAddress).toLowerCase();
  } catch {
    return false;
  }
}
