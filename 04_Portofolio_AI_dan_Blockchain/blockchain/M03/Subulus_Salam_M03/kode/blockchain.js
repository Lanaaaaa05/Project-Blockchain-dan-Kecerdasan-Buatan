// blockchain.js — Simulator blockchain Proof of Work (PTIM035P, Minggu 3)
// Hanya memakai modul bawaan Node.js (node:crypto). Tanpa paket eksternal.
//
// Batas simulator: tidak ada signature, P2P, mempool, PoS, PoA, reward, fee, retarget.
// Header berupa JSON array (bukan header biner 80 byte Bitcoin) sehingga hash tidak
// kompatibel dengan Bitcoin.

import { createHash } from 'node:crypto';

// ---------------------------------------------------------------- konstanta
export const MAX_HASH = (1n << 256n) - 1n;
export const VERSION = 1;
export const ZERO_HASH = '0'.repeat(64);
export const GENESIS_TIMESTAMP = 1700000000; // jam logis, bukan jam jaringan
export const EXPECTED_DIFFICULTY = 2;        // difficulty jaringan demo
export const MAX_DIFFICULTY = 4;             // rentang d = 0..4
export const DEFAULT_MAX_ATTEMPTS = 2_000_000; // batas aman untuk lab
// Genesis kosong; alokasi awal dipercaya sebagai parameter di luar blok.
export const INITIAL_ALLOCATION = Object.freeze({ A: 100, B: 0, C: 0 });

const TX_KEYS = ['id', 'from', 'to', 'amount', 'nonce', 'memo'];

// ---------------------------------------------------------------- hash dasar
export function sha256(data) {
  return createHash('sha256').update(data).digest(); // Buffer 32 byte
}
export const sha256Hex = (data) => sha256(data).toString('hex');

export function isHashHex(s) {
  return typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);
}

// ---------------------------------------------------------------- target & work
export function assertDifficulty(d) {
  if (!Number.isInteger(d) || d < 0 || d > MAX_DIFFICULTY) {
    throw new RangeError(`difficulty harus bilangan bulat 0..${MAX_DIFFICULTY}`);
  }
}
// T(d) = floor(MAX_HASH / 16^d)
export function targetForDifficulty(d) {
  assertDifficulty(d);
  return MAX_HASH / (16n ** BigInt(d));
}
export const targetHex = (d) => targetForDifficulty(d).toString(16).padStart(64, '0');
// work = floor(2^256 / (T + 1))
export function workForDifficulty(d) {
  return (1n << 256n) / (targetForDifficulty(d) + 1n);
}
// Hash valid bila h <= T. Wajib BigInt (256 bit > integer aman Number).
export function meetsTarget(hash, target) {
  if (!isHashHex(hash)) return false;
  return BigInt('0x' + hash) <= target;
}

// ---------------------------------------------------------------- transaksi
export function checkTransactionSchema(tx) {
  if (tx === null || typeof tx !== 'object' || Array.isArray(tx)) return 'schema: transaksi bukan objek';
  const keys = Object.keys(tx).sort();
  if (keys.length !== TX_KEYS.length || keys.join() !== [...TX_KEYS].sort().join()) {
    return 'schema: field transaksi harus tepat id, from, to, amount, nonce, memo';
  }
  if (typeof tx.id !== 'string' || tx.id.length === 0) return 'schema: id harus string tidak kosong';
  if (typeof tx.from !== 'string' || tx.from.length === 0) return 'schema: from harus string tidak kosong';
  if (typeof tx.to !== 'string' || tx.to.length === 0) return 'schema: to harus string tidak kosong';
  if (!Number.isSafeInteger(tx.amount) || tx.amount <= 0) return 'schema: amount harus bilangan bulat positif';
  if (!Number.isSafeInteger(tx.nonce) || tx.nonce < 0) return 'schema: nonce harus bilangan bulat >= 0';
  if (typeof tx.memo !== 'string') return 'schema: memo harus string';
  return null;
}

// Serialisasi: UTF-8 JSON array [1,id,from,to,amount,nonce,memo]
export function serializeTransaction(tx) {
  const err = checkTransactionSchema(tx);
  if (err) throw new TypeError(err);
  return Buffer.from(JSON.stringify([VERSION, tx.id, tx.from, tx.to, tx.amount, tx.nonce, tx.memo]), 'utf8');
}

// ---------------------------------------------------------------- Merkle
// Daun   = SHA256(0x00 || serialisasi)
// Parent = SHA256(0x01 || left || right)   (byte hash, bukan teks hex)
// Kosong = SHA256(0x02) ; jumlah ganjil: node terakhir digandakan
export function merkleRoot(transactions) {
  if (!Array.isArray(transactions)) throw new TypeError('transactions harus array');
  if (transactions.length === 0) return sha256Hex(Buffer.from([0x02]));
  let level = transactions.map((tx) => sha256(Buffer.concat([Buffer.from([0x00]), serializeTransaction(tx)])));
  while (level.length > 1) {
    if (level.length % 2 === 1) level.push(level[level.length - 1]);
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      next.push(sha256(Buffer.concat([Buffer.from([0x01]), level[i], level[i + 1]])));
    }
    level = next;
  }
  return level[0].toString('hex');
}

// ---------------------------------------------------------------- header & hash blok
// Header = JSON array versi 1: [1, index, previousHash, merkleRoot, txCount, timestamp, target, nonce]
export function headerArray(b) {
  return [VERSION, b.index, b.previousHash, b.merkleRoot, b.txCount, b.timestamp, b.target, b.nonce];
}
export function hashHeader(b) {
  return sha256Hex(Buffer.from(JSON.stringify(headerArray(b)), 'utf8'));
}

// ---------------------------------------------------------------- mining
function search(base, d, maxAttempts) {
  const target = targetForDifficulty(d);
  const block = { ...base, nonce: 0, hash: '' };
  const t0 = process.hrtime.bigint();
  for (let nonce = 0; nonce < maxAttempts; nonce++) {
    block.nonce = nonce;
    const h = hashHeader(block);
    if (meetsTarget(h, target)) {
      block.hash = h;
      const elapsedMs = Number(process.hrtime.bigint() - t0) / 1e6;
      return { block, attempts: nonce + 1, nonce, elapsedMs, target };
    }
  }
  throw new Error('mining budget exhausted');
}

function makeBase({ index, previousHash, transactions, timestamp, d }) {
  return {
    index,
    previousHash,
    merkleRoot: merkleRoot(transactions),
    txCount: transactions.length,
    timestamp,
    difficulty: d,
    target: targetHex(d),
    transactions,
  };
}

export function mineGenesisWithStats(d = EXPECTED_DIFFICULTY, { timestamp = GENESIS_TIMESTAMP, maxAttempts = DEFAULT_MAX_ATTEMPTS } = {}) {
  assertDifficulty(d);
  return search(makeBase({ index: 0, previousHash: ZERO_HASH, transactions: [], timestamp, d }), d, maxAttempts);
}
export function createGenesis(d = EXPECTED_DIFFICULTY, opts = {}) {
  return mineGenesisWithStats(d, opts).block;
}

// mineBlock berfokus pada komitmen dan pencarian hash; TIDAK memvalidasi saldo/nonce akun.
// Kelayakan transaksi diperiksa oleh validateChain (PoW bukan sertifikat validitas transaksi).
export function mineBlockWithStats(parent, transactions, d = EXPECTED_DIFFICULTY, { timestamp, maxAttempts = DEFAULT_MAX_ATTEMPTS } = {}) {
  assertDifficulty(d);
  if (!parent || !isHashHex(parent.hash)) throw new TypeError('parent tidak valid');
  const ts = timestamp ?? parent.timestamp + 1; // jam logis
  return search(makeBase({ index: parent.index + 1, previousHash: parent.hash, transactions, timestamp: ts, d }), d, maxAttempts);
}
export function mineBlock(parent, transactions, d = EXPECTED_DIFFICULTY, opts = {}) {
  return mineBlockWithStats(parent, transactions, d, opts).block;
}

// ---------------------------------------------------------------- state akun
export function createState(allocation = INITIAL_ALLOCATION) {
  const balances = { ...allocation };
  const nonces = {};
  for (const k of Object.keys(balances)) nonces[k] = 0;
  return { balances, nonces, seenIds: {} };
}
export const publicState = (s) => ({ balances: { ...s.balances }, nonces: { ...s.nonces } });
export const totalSupply = (s) => Object.values(s.balances).reduce((a, b) => a + b, 0);

// Mengembalikan pesan error (string) atau null bila transaksi dapat diterapkan.
export function applyTransaction(state, tx) {
  const schemaErr = checkTransactionSchema(tx);
  if (schemaErr) return schemaErr;
  if (state.seenIds[tx.id]) return 'duplicate transaction id';
  if (!(tx.from in state.balances) || !(tx.to in state.balances)) return 'unknown account';
  if (tx.nonce !== state.nonces[tx.from]) return 'account nonce mismatch';
  if (state.balances[tx.from] < tx.amount) return 'insufficient balance';
  state.balances[tx.from] -= tx.amount;
  state.balances[tx.to] += tx.amount;
  state.nonces[tx.from] += 1;
  state.seenIds[tx.id] = true;
  return null;
}

// ---------------------------------------------------------------- validasi
const fail = (error, extra = {}) => ({ valid: false, error, ...extra });

// Validasi satu header/body tanpa konteks saldo: parent, difficulty, komitmen, hash, PoW.
function validateBlockStructure(b, parent, expectedDifficulty) {
  if (b === null || typeof b !== 'object') return 'block bukan objek';
  if (b.index !== parent.index + 1) return 'index mismatch';
  if (b.previousHash !== parent.hash) return 'previous hash mismatch';
  if (b.difficulty !== expectedDifficulty) return 'difficulty mismatch';
  if (b.target !== targetHex(expectedDifficulty)) return 'target mismatch';
  if (!Number.isInteger(b.timestamp) || b.timestamp <= parent.timestamp) return 'timestamp not greater than parent';
  if (!Array.isArray(b.transactions)) return 'body commitment mismatch: transactions bukan array';
  if (b.txCount !== b.transactions.length) return 'body commitment mismatch: txCount';
  for (const tx of b.transactions) {
    const e = checkTransactionSchema(tx);
    if (e) return e;
  }
  if (b.merkleRoot !== merkleRoot(b.transactions)) return 'body commitment mismatch: merkleRoot';
  if (!Number.isSafeInteger(b.nonce) || b.nonce < 0) return 'nonce blok tidak valid';
  if (b.hash !== hashHeader(b)) return 'block hash mismatch';
  if (!meetsTarget(b.hash, targetForDifficulty(expectedDifficulty))) return 'invalid proof of work';
  return null;
}

// Validasi penuh sebuah chain. State sementara baru dipakai setelah seluruh chain lolos.
export function validateChain(chain, expectedDifficulty = EXPECTED_DIFFICULTY, allocation = INITIAL_ALLOCATION) {
  if (!Array.isArray(chain) || chain.length === 0) return fail('chain kosong');
  const expectedGenesis = createGenesis(expectedDifficulty);
  const g = chain[0];
  if (!g || g.hash !== expectedGenesis.hash || JSON.stringify(headerArray(g)) !== JSON.stringify(headerArray(expectedGenesis))
      || !Array.isArray(g.transactions) || g.transactions.length !== 0) {
    return fail('genesis mismatch', { blockIndex: 0 });
  }
  const state = createState(allocation); // state sementara
  let work = 0n;
  for (let i = 1; i < chain.length; i++) {
    const b = chain[i];
    const err = validateBlockStructure(b, chain[i - 1], expectedDifficulty);
    if (err) return fail(err, { blockIndex: i });
    for (const tx of b.transactions) {
      const txErr = applyTransaction(state, tx);
      if (txErr) return fail(txErr, { blockIndex: i, txId: tx.id });
    }
    work += workForDifficulty(expectedDifficulty); // genesis tidak dihitung
  }
  return { valid: true, error: null, work, state: publicState(state), height: chain.length - 1 };
}

export const chainWork = (chain, expectedDifficulty = EXPECTED_DIFFICULTY) => {
  const r = validateChain(chain, expectedDifficulty);
  return r.valid ? r.work : 0n;
};

// ---------------------------------------------------------------- fork choice
// Validasi penuh dahulu, baru bandingkan work. Tie mempertahankan incumbent (konvensi latihan).
export function chooseChain(incumbent, candidate, expectedDifficulty = EXPECTED_DIFFICULTY) {
  const inc = validateChain(incumbent, expectedDifficulty);
  const cand = validateChain(candidate, expectedDifficulty);
  const incWork = inc.valid ? inc.work : 0n;
  if (!cand.valid) {
    return { adopted: false, reason: `candidate invalid: ${cand.error}`, incumbentWork: incWork, candidateWork: 0n,
             work: incWork, state: inc.valid ? inc.state : null, selected: 'incumbent' };
  }
  if (!inc.valid || cand.work > incWork) {
    return { adopted: true, reason: inc.valid ? 'candidate has more accumulated work' : 'incumbent invalid',
             incumbentWork: incWork, candidateWork: cand.work, work: cand.work, state: cand.state, selected: 'candidate' };
  }
  return { adopted: false, reason: cand.work === incWork ? 'equal work: incumbent kept' : 'candidate has less work',
           incumbentWork: incWork, candidateWork: cand.work, work: incWork, state: inc.state, selected: 'incumbent' };
}

// Konfirmasi menurut definisi bab: H - h + 1
export const confirmations = (txHeight, tipHeight) => tipHeight - txHeight + 1;

// Serialisasi JSON yang aman untuk BigInt (work/target disimpan sebagai string)
export const jsonSafe = (obj) => JSON.stringify(obj, (_, v) => (typeof v === 'bigint' ? v.toString() : v), 2);
