// blockchain.test.js — pengujian dasar simulator (target, hash, determinisme, komitmen body,
// parent/genesis, difficulty jaringan, transaksi konflik, state, fork choice/reorg)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAX_HASH, GENESIS_TIMESTAMP, targetForDifficulty, targetHex, workForDifficulty, meetsTarget, sha256Hex,
         merkleRoot, createGenesis, mineBlock, validateChain, chooseChain, hashHeader, confirmations } from './blockchain.js';

const D = 2;
const [TX01, TX02] = JSON.parse(readFileSync(new URL('./dataset.json', import.meta.url)));
const g = createGenesis(D);
const A1 = mineBlock(g, [TX01], D);
const B1 = mineBlock(g, [TX02], D);
const B2 = mineBlock(B1, [], D);
const bal = (r) => [r.state.balances.A, r.state.balances.B, r.state.balances.C];

// ---- target & work
test('01 target T(d) = floor(MAX / 16^d) dan berawalan d nol heksadesimal', () => {
  assert.equal(targetForDifficulty(2), MAX_HASH / 256n);
  assert.equal(targetHex(2), '00' + 'f'.repeat(62));
});
test('02 work per blok = 16, 256, 4096 untuk d = 1, 2, 3', () => {
  assert.deepEqual([1, 2, 3].map(workForDifficulty), [16n, 256n, 4096n]);
});
test('03 difficulty di luar 0..4 atau bukan bilangan bulat ditolak', () => {
  for (const d of [-1, 5, 1.5, '2']) assert.throws(() => targetForDifficulty(d), RangeError);
});
test('04 perbandingan target memakai BigInt (batas inklusif h <= T)', () => {
  const T = targetForDifficulty(2);
  assert.equal(meetsTarget(T.toString(16).padStart(64, '0'), T), true);
  assert.equal(meetsTarget((T + 1n).toString(16).padStart(64, '0'), T), false);
  assert.equal(meetsTarget('xyz', T), false);
});

// ---- format hash & determinisme
test('05 hash blok 64 karakter heksadesimal dan memenuhi target', () => {
  for (const b of [g, A1, B1]) {
    assert.match(b.hash, /^[0-9a-f]{64}$/);
    assert.equal(meetsTarget(b.hash, targetForDifficulty(D)), true);
  }
});
test('06 genesis deterministik: nonce 23 dan hash berawalan 009ed6a1 (sama dengan referensi modul)', () => {
  assert.equal(g.nonce, 23);
  assert.ok(g.hash.startsWith('009ed6a1'));
  assert.equal(g.timestamp, GENESIS_TIMESTAMP);
  assert.deepEqual(createGenesis(D), g);
});
test('07 mining deterministik: input sama menghasilkan blok sama; timestamp parent + 1', () => {
  assert.deepEqual(mineBlock(g, [TX01], D), A1);
  assert.equal(A1.timestamp, g.timestamp + 1);
});
test('08 budget mining habis menghasilkan error', () => {
  assert.throws(() => mineBlock(g, [TX01], 3, { maxAttempts: 5 }), /mining budget exhausted/);
});

// ---- Merkle & komitmen body
test('09 root pohon kosong = SHA256(byte 0x02)', () => {
  assert.equal(merkleRoot([]), sha256Hex(Buffer.from([2])));
  assert.equal(g.merkleRoot, merkleRoot([]));
});
test('10 urutan transaksi mengubah root; ganjil menggandakan node terakhir sehingga txCount wajib diikat', () => {
  assert.notEqual(merkleRoot([TX01, TX02]), merkleRoot([TX02, TX01]));
  const t3 = { ...TX01, id: 'TX03' };
  assert.equal(merkleRoot([TX01, TX02, t3]), merkleRoot([TX01, TX02, t3, t3])); // root sama...
  const palsu = mineBlock(g, [TX01, TX02, t3, t3], D);
  const tampered = { ...palsu, transactions: [TX01, TX02, t3], txCount: 4 };  // ...tetapi count tidak cocok
  assert.match(validateChain([g, tampered], D).error, /body commitment mismatch: txCount/);
});
test('11 ubah memo tanpa hitung ulang root ditolak (body commitment)', () => {
  const c = structuredClone([g, A1]);
  c[1].transactions[0].memo = 'DIUBAH';
  const r = validateChain(c, D);
  assert.equal(r.valid, false);
  assert.match(r.error, /body commitment mismatch: merkleRoot/);
});

// ---- parent, genesis, difficulty
test('12 chain valid: TX01 -> saldo 30/70/0, nonce A=1, work 256', () => {
  const r = validateChain([g, A1], D);
  assert.equal(r.valid, true);
  assert.deepEqual(bal(r), [30, 70, 0]);
  assert.equal(r.state.nonces.A, 1);
  assert.equal(r.work, 256n);
});
test('13 previousHash yang salah ditolak; blok lama tidak terhubung ke keturunan baru', () => {
  const a2 = mineBlock(A1, [], D);
  const c = structuredClone([g, A1, a2]);
  c[1] = mineBlock(g, [{ ...TX01, memo: 'BARU' }], D); // blok 1 ditambang ulang, blok 2 belum
  const r = validateChain(c, D);
  assert.equal(r.error, 'previous hash mismatch');
  assert.equal(r.blockIndex, 2);
});
test('14 genesis berbeda dari yang diharapkan ditolak', () => {
  const g2 = createGenesis(D, { timestamp: GENESIS_TIMESTAMP + 1 });
  assert.equal(validateChain([g2, mineBlock(g2, [TX01], D)], D).error, 'genesis mismatch');
});
test('15 miner tidak boleh memilih difficulty lebih kecil dari expectedDifficulty', () => {
  const mudah = mineBlock(g, [TX01], 1);
  assert.equal(meetsTarget(mudah.hash, targetForDifficulty(1)), true);
  assert.equal(validateChain([g, mudah], D).error, 'difficulty mismatch');
});
test('16 hash header yang dimanipulasi ditolak (hash tidak sesuai perhitungan ulang)', () => {
  const c = structuredClone([g, A1]);
  c[1].timestamp += 5;
  assert.equal(validateChain(c, D).error, 'block hash mismatch');
  assert.equal(hashHeader(A1), A1.hash);
});

// ---- transaksi konflik & state
test('17 TX01+TX02 dalam satu blok: PoW lolos tetapi validasi gagal (account nonce mismatch)', () => {
  const b = mineBlock(g, [TX01, TX02], D);
  assert.equal(meetsTarget(b.hash, targetForDifficulty(D)), true);
  const r = validateChain([g, b], D);
  assert.equal(r.valid, false);
  assert.equal(r.error, 'account nonce mismatch');
  assert.equal(r.txId, 'TX02');
});
test('18 TX02 nonce 1: ditolak karena insufficient balance (bukan nonce)', () => {
  const r = validateChain([g, mineBlock(g, [TX01, { ...TX02, nonce: 1 }], D)], D);
  assert.equal(r.error, 'insufficient balance');
});

// ---- fork choice & reorg
test('19 work sama: incumbent dipertahankan (adopted false)', () => {
  const r = chooseChain([g, A1], [g, B1], D);
  assert.equal(r.adopted, false);
  assert.equal(r.reason, 'equal work: incumbent kept');
  assert.equal(r.candidateWork, r.incumbentWork);
});
test('20 reorg: B + blok kosong -> work 512 > 256, adopted, saldo 30/0/70 (bukan 30/70/70)', () => {
  const r = chooseChain([g, A1], [g, B1, B2], D);
  assert.equal(r.adopted, true);
  assert.equal(r.candidateWork, 512n);
  assert.equal(r.incumbentWork, 256n);
  assert.deepEqual(bal(r), [30, 0, 70]);
});
test('21 chain invalid lebih panjang tetap ditolak; konfirmasi = H - h + 1', () => {
  const bad1 = mineBlock(g, [TX01, TX02], D);
  const bad2 = mineBlock(bad1, [], D);
  const bad3 = mineBlock(bad2, [], D);
  const r = chooseChain([g, A1], [g, bad1, bad2, bad3], D);
  assert.equal(r.adopted, false);
  assert.match(r.reason, /candidate invalid: account nonce mismatch/);
  assert.equal(confirmations(3, 5), 3);
});
