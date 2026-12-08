// crypto-lab.test.js — 14 test dasar + 2 test baru (tugas mandiri no. 4) = 16 test.
// Catatan: test dasar disusun ulang mengikuti deskripsi bahan ajar (vektor dan kasus negatif).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from './crypto-lab.js';

const records = JSON.parse(readFileSync(new URL('./dataset.json', import.meta.url), 'utf8'));
const tugas = JSON.parse(readFileSync(new URL('./dataset-tugas.json', import.meta.url), 'utf8'));
const ZERO = '0'.repeat(64);

// ===== 14 test dasar =====
test('01 SHA-256("abc") sesuai known-answer test NIST', () => {
  assert.equal(L.hashText('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});
test('02 Keccak-256 string kosong sesuai known-answer test', () => {
  assert.equal(L.keccakText(''), 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
});
test('03 SHA3-256 berbeda dari Keccak-256 untuk input yang sama', () => {
  assert.equal(L.sha3Text(''), 'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a');
  assert.notEqual(L.sha3Text('POLNES'), L.keccakText('POLNES'));
});
test('04 avalanche POLNES vs Polnes: digest sesuai dan 124 dari 256 bit berbeda', () => {
  assert.equal(L.hashText('POLNES'), '738cd9d5c86744a38720dde136b091f67909015e8a6c8bcaf3b146e87157bffa');
  assert.equal(L.hashText('Polnes'), '9b7c0f3e00d582c30e68503cb6d1cbd9793bdf16b23b2be8ece2fa918a29d1c0');
  assert.equal(L.changedBits(L.hashText('POLNES'), L.hashText('Polnes')), 124);
});
test('05 canonical record pertama dan tidak bergantung urutan key objek', () => {
  assert.equal(L.canonical(records[0]), '[1,"TX01","Studio-A","video-01-demo","display"]');
  const shuffled = { license: 'display', id: 'TX01', assetDigest: 'video-01-demo', creator: 'Studio-A' };
  assert.equal(L.canonical(shuffled), L.canonical(records[0]));
});
test('06 schema menolak field tambahan, field hilang, dan nilai bukan string', () => {
  assert.throws(() => L.canonical({ ...records[0], bonus: 'x' }), TypeError);
  const { license, ...tanpaLicense } = records[0];
  assert.throws(() => L.canonical(tanpaLicense), TypeError);
  assert.throws(() => L.canonical({ ...records[0], creator: 42 }), TypeError);
  assert.throws(() => L.canonical(null), TypeError);
});
test('07 mengubah nilai creator mengubah hash daun', () => {
  assert.notDeepEqual(L.leafHash(records[0]), L.leafHash({ ...records[0], creator: 'Studio-Z' }));
});
test('08 buildTree: tingkat [4,2,1] dan root sama dengan referensi', () => {
  const t = L.buildTree(records);
  assert.deepEqual(t.map((r) => r.length), [4, 2, 1]);
  assert.equal(L.rootHex(t), L.REFERENCE_ROOT);
});
test('09 dataset kosong ditolak', () => {
  assert.throws(() => L.buildTree([]), RangeError);
  assert.throws(() => L.buildTree(null), RangeError);
});
test('10 proof TX03: right L3 lalu left P01, dan verifikasi positif', () => {
  const t = L.buildTree(records), proof = L.getProof(t, 2);
  assert.deepEqual(proof.map((s) => s.side), ['right', 'left']);
  assert.equal(proof[0].hash, t[0][3].toString('hex'));
  assert.equal(proof[1].hash, t[1][0].toString('hex'));
  assert.equal(L.verifyProof(records[2], proof, L.rootHex(t)), true);
});
test('11 kasus negatif: record diubah, arah salah, root nol (root tepercaya dijaga)', () => {
  const t = L.buildTree(records), root = L.rootHex(t), proof = L.getProof(t, 2);
  assert.equal(L.verifyProof({ ...records[2], license: 'commercial' }, proof, root), false);
  const flipped = proof.map((s, i) => (i === 0 ? { ...s, side: 'left' } : s));
  assert.equal(L.verifyProof(records[2], flipped, root), false);
  assert.equal(L.verifyProof(records[2], proof, ZERO), false);
  assert.equal(L.verifyProof(records[1], proof, root), false);
});
test('12 validasi format proof dan root (TypeError)', () => {
  const t = L.buildTree(records), root = L.rootHex(t), proof = L.getProof(t, 2);
  assert.throws(() => L.verifyProof(records[2], 'bukan-array', root), TypeError);
  assert.throws(() => L.verifyProof(records[2], proof, 'abc'), TypeError);
  assert.throws(() => L.verifyProof(records[2], [{ side: 'atas', hash: proof[0].hash }], root), TypeError);
  assert.throws(() => L.verifyProof(records[2], [{ side: 'left', hash: 'zz' }], root), TypeError);
  assert.equal(L.verifyProof(records[2], proof, root.toUpperCase()), true);
});
test('13 tiga daun (duplicate-odd) dan satu daun (proof kosong)', () => {
  const three = records.slice(0, 3), t3 = L.buildTree(three);
  assert.deepEqual(t3.map((r) => r.length), [3, 2, 1]);
  assert.equal(L.rootHex(t3), L.rootHex(L.buildTree([...three, three[2]])));
  assert.equal(L.verifyProof(three[2], L.getProof(t3, 2), L.rootHex(t3)), true);
  const t1 = L.buildTree([records[0]]);
  assert.deepEqual(L.getProof(t1, 0), []);
  assert.equal(L.rootHex(t1), L.leafHash(records[0]).toString('hex'));
  assert.equal(L.verifyProof(records[0], [], L.rootHex(t1)), true);
  assert.equal(L.verifyProof(records[1], [], L.rootHex(t1)), false);
});
test('14 signature: valid true, pesan diubah false, alamat lain false', async () => {
  const w = L.Wallet.createRandom(), other = L.Wallet.createRandom();
  const msg = L.rootStatement(records.length, L.REFERENCE_ROOT);
  const sig = await w.signMessage(msg);
  assert.equal(L.verifyMessage(msg, sig), w.address);
  assert.equal(L.verifySigner(msg, sig, w.address), true);
  assert.equal(L.verifySigner(L.rootStatement(5, L.REFERENCE_ROOT), sig, w.address), false);
  assert.equal(L.verifySigner(msg, sig, other.address), false);
  assert.equal(L.verifySigner(msg, '0x1234', w.address), false);
});

// ===== 2 test baru (tugas mandiri no. 4) =====
test('15 [baru] dataset 8 record: digest berkas nyata cocok, proof 3 record, 4 kasus negatif', () => {
  assert.equal(tugas.length, 8);
  assert.equal(new Set(tugas.map((r) => r.id)).size, 8);
  const files = { MM02: 'aset-latihan/catatan-karya-02.txt', MM05: 'aset-latihan/poster-05.png', MM07: 'aset-latihan/catatan-karya-07.txt' };
  for (const [id, f] of Object.entries(files)) {
    const digest = L.sha256(readFileSync(new URL('./' + f, import.meta.url))).toString('hex');
    assert.equal(tugas.find((r) => r.id === id).assetDigest, digest, `digest ${id}`);
  }
  const t = L.buildTree(tugas), root = L.rootHex(t);
  assert.deepEqual(t.map((r) => r.length), [8, 4, 2, 1]);
  for (const i of [1, 4, 6]) {
    const proof = L.getProof(t, i);
    assert.equal(proof.length, 3);
    assert.equal(L.verifyProof(tugas[i], proof, root), true);
    assert.equal(L.verifyProof({ ...tugas[i], license: 'commercial-x' }, proof, root), false);
    assert.equal(L.verifyProof(tugas[i], proof.map((s, k) => (k === 0 ? { ...s, side: s.side === 'left' ? 'right' : 'left' } : s)), root), false);
    assert.equal(L.verifyProof(tugas[i], proof, ZERO), false);
  }
});
test('16 [baru] lima record dan satu record: kebijakan ganjil, ambiguitas count, batas proof', () => {
  const five = tugas.slice(0, 5), t5 = L.buildTree(five), root5 = L.rootHex(t5);
  assert.deepEqual(t5.map((r) => r.length), [5, 3, 2, 1]);
  five.forEach((r, i) => {
    const p = L.getProof(t5, i);
    assert.equal(p.length, 3);
    assert.equal(L.verifyProof(r, p, root5), true);
  });
  assert.equal(L.getProof(t5, 4)[0].hash, t5[0][4].toString('hex'));          // sibling daun ganjil = dirinya sendiri
  assert.equal(root5, L.rootHex(L.buildTree([...five, five[4]])));            // 5 record == 6 record (keenam duplikat)
  assert.notEqual(L.rootStatement(5, root5), L.rootStatement(6, root5));      // count pada pernyataan menjadi pembeda
  const t1 = L.buildTree([tugas[0]]);
  assert.equal(L.verifyProof(tugas[0], [], L.rootHex(t1)), true);
  assert.equal(L.verifyProof(tugas[0], [{ side: 'right', hash: ZERO }], L.rootHex(t1)), false);
});
