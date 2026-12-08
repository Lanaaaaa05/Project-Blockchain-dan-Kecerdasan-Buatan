// tugas-mandiri.js — Tugas mandiri nomor 1, 2, 3, dan 5 (nomor 4 = dua test baru pada crypto-lab.test.js).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as L from './crypto-lab.js';

const rd = (p) => readFileSync(new URL(p, import.meta.url));
const records = JSON.parse(rd('./dataset-tugas.json').toString('utf8'));
const out = {};
out.lingkungan = { node: process.version, backend: L.BACKEND };

// 1) Dataset 8 record; digest berkas nyata diverifikasi terhadap SHA-256 isi berkas.
const ASSET_FILES = { MM02: 'aset-latihan/catatan-karya-02.txt', MM05: 'aset-latihan/poster-05.png', MM07: 'aset-latihan/catatan-karya-07.txt' };
out.dataset = {
  jumlahRecord: records.length,
  idUnik: new Set(records.map((r) => r.id)).size === records.length,
  semuaLolosSchema: records.every((r) => { try { L.validateRecord(r); return true; } catch { return false; } }),
  digestBerkasNyata: Object.entries(ASSET_FILES).map(([id, f]) => {
    const rec = records.find((r) => r.id === id);
    const actual = L.sha256(rd('./' + f)).toString('hex');
    return { id, berkas: f, ukuranByte: rd('./' + f).length, sha256Berkas: actual, assetDigestCocok: rec.assetDigest === actual };
  }),
  placeholder: records.filter((r) => !(r.id in ASSET_FILES)).map((r) => r.id),
};

// 2) Tree + proof untuk tiga record (MM02 indeks 1, MM05 indeks 4, MM07 indeks 6)
const levels = L.buildTree(records);
const root = L.rootHex(levels);
out.tree = { panjangTingkat: levels.map((r) => r.length), root };
const zero = '0'.repeat(64);
out.proof = [1, 4, 6].map((idx) => {
  const rec = records[idx], proof = L.getProof(levels, idx);
  const flip = proof.map((s, i) => (i === 0 ? { ...s, side: s.side === 'left' ? 'right' : 'left' } : s));
  return {
    id: rec.id, indeks: idx, jumlahSibling: proof.length, proof,
    positif: L.verifyProof(rec, proof, root),
    recordBerubah_license: L.verifyProof({ ...rec, license: rec.license === 'display' ? 'commercial' : 'display' }, proof, root),
    recordBerubah_assetDigest: L.verifyProof({ ...rec, assetDigest: 'dipalsukan' }, proof, root),
    arahSalah: L.verifyProof(rec, flip, root),
    rootSalah: L.verifyProof(rec, proof, zero),
    recordLainDenganProofIni: L.verifyProof(records[(idx + 1) % 8], proof, root),
  };
});

// 3) Signature atas root + konteks + count; expected signer vs alamat lain
const signer = L.Wallet.createRandom(), other = L.Wallet.createRandom();
const statement = L.rootStatement(records.length, root);
const signature = await signer.signMessage(statement);
out.signature = {
  signerAddress: signer.address, alamatLain: other.address, statement, signature,
  alamatPulihan: L.verifyMessage(statement, signature),
  expectedSigner_valid: L.verifySigner(statement, signature, signer.address),
  alamatLain_valid: L.verifySigner(statement, signature, other.address),
  countDiubah_valid: L.verifySigner(L.rootStatement(7, root), signature, signer.address),
  rootDiubah_valid: L.verifySigner(L.rootStatement(8, zero), signature, signer.address),
  gabungan_proofMM05: L.verifySigner(statement, signature, signer.address) && L.verifyProof(records[4], L.getProof(levels, 4), root),
};

// 5) Lima record, satu record: kebijakan ganjil dan batas proof
const five = records.slice(0, 5), t5 = L.buildTree(five), six = [...five, five[4]], t6 = L.buildTree(six);
const p5 = five.map((_, i) => L.getProof(t5, i));
out.limaRecord = {
  panjangTingkat: t5.map((r) => r.length), root: L.rootHex(t5),
  jumlahSiblingPerRecord: p5.map((p) => p.length),
  proofRecordKelima: p5[4],
  siblingRecordKelimaAdalahDirinya: p5[4][0].hash === t5[0][4].toString('hex'),
  semuaProofValid: five.every((r, i) => L.verifyProof(r, p5[i], L.rootHex(t5))),
  rootSamaDenganEnamRecord_keenamDuplikatKelima: L.rootHex(t5) === L.rootHex(t6),
  pernyataanBerbeda_count5vs6: L.rootStatement(5, L.rootHex(t5)) !== L.rootStatement(6, L.rootHex(t6)),
};
const t1 = L.buildTree([records[0]]);
out.satuRecord = {
  panjangTingkat: t1.map((r) => r.length), rootSamaDenganHashDaun: L.rootHex(t1) === L.leafHash(records[0]).toString('hex'),
  proof: L.getProof(t1, 0), positif: L.verifyProof(records[0], [], L.rootHex(t1)),
  recordLain: L.verifyProof(records[1], [], L.rootHex(t1)),
  proofSiblingPalsuTidakMemulihkanRoot: L.verifyProof(records[0], [{ side: 'right', hash: zero }], L.rootHex(t1)),
};
out.dibuatPada = new Date().toISOString();
mkdirSync(new URL('./hasil/', import.meta.url), { recursive: true });
writeFileSync(new URL('./hasil/laporan-tugas-mandiri.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
