// demo.js — orkestrasi Eksperimen A–D dan penulisan hasil/laporan-demo.json.
// Kunci privat / mnemonic TIDAK pernah dicetak maupun disimpan.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as L from './crypto-lab.js';

const records = JSON.parse(readFileSync(new URL('./dataset.json', import.meta.url), 'utf8'));
const report = {};

// --- Lingkungan ---
report.lingkungan = { node: process.version, platform: `${process.platform}-${process.arch}`, backend: L.BACKEND };

// --- A. Hash & avalanche ---
const hA = L.hashText('POLNES'), hB = L.hashText('Polnes');
report.hash = {
  sha256_POLNES: hA, sha256_Polnes: hB, changedBits: L.changedBits(hA, hB), dari: 256,
  keccak256_POLNES: L.keccakText('POLNES'), sha3_256_POLNES: L.sha3Text('POLNES'),
  spasiAkhir: { sha256: L.hashText('POLNES '), changedBits: L.changedBits(hA, L.hashText('POLNES ')) },
  newline: { sha256: L.hashText('POLNES\n'), changedBits: L.changedBits(hA, L.hashText('POLNES\n')) },
};

// --- Serialisasi ---
const reordered = { license: 'display', creator: 'Studio-A', assetDigest: 'video-01-demo', id: 'TX01' };
let extraRejected = false;
try { L.canonical({ ...records[0], bonus: 'x' }); } catch { extraRejected = true; }
const leafBefore = L.leafHash(records[0]).toString('hex');
const leafAfter = L.leafHash({ ...records[0], creator: 'Studio-Z' }).toString('hex');
report.serialisasi = {
  canonicalTX01: L.canonical(records[0]),
  urutanKeyDiubah_canonicalSama: L.canonical(reordered) === L.canonical(records[0]),
  fieldTambahanDitolak: extraRejected,
  leafAsli: leafBefore, leafCreatorDiubah: leafAfter, leafBerubah: leafBefore !== leafAfter,
};

// --- C. Tree ---
const levels = L.buildTree(records);
const root = L.rootHex(levels);
report.tree = {
  panjangTingkat: levels.map((r) => r.length),
  daun: levels[0].map((b) => b.toString('hex')),
  P01: levels[1][0].toString('hex'), P23: levels[1][1].toString('hex'),
  root, rootSamaDenganReferensi: root === L.REFERENCE_ROOT,
};
const changedRecs = records.map((r, i) => (i === 1 ? { ...r, license: 'commercial' } : r)); // ubah lisensi TX02
const lv2 = L.buildTree(changedRecs);
const same = (a, b) => a.equals(b);
report.treeLisensiTX02Diubah = {
  L0_berubah: !same(levels[0][0], lv2[0][0]), L1_berubah: !same(levels[0][1], lv2[0][1]),
  L2_berubah: !same(levels[0][2], lv2[0][2]), L3_berubah: !same(levels[0][3], lv2[0][3]),
  P01_berubah: !same(levels[1][0], lv2[1][0]), P23_berubah: !same(levels[1][1], lv2[1][1]),
  root_berubah: L.rootHex(lv2) !== root, rootBaru: L.rootHex(lv2),
  datasetDikembalikan_rootSamaLagi: L.rootHex(L.buildTree(records)) === L.REFERENCE_ROOT,
};

// --- D. Proof TX03 + kasus negatif (root TEPERCAYA = root tree asli) ---
const proof = L.getProof(levels, 2);
const flipped = proof.map((s, i) => (i === 0 ? { ...s, side: s.side === 'left' ? 'right' : 'left' } : s));
report.proofTX03 = {
  indeks: 2, proof,
  positif: L.verifyProof(records[2], proof, root),
  recordLisensiDiubah: L.verifyProof({ ...records[2], license: 'commercial' }, proof, root),
  arahSiblingPertamaDiubah: L.verifyProof(records[2], flipped, root),
  rootNol: L.verifyProof(records[2], proof, '0'.repeat(64)),
  // Peringatan metodologi: membangun ulang tree dari data yang sudah dimanipulasi lalu memakai root barunya
  // sebagai pembanding SELALU menghasilkan true; itu hanya konsisten terhadap komitmen baru, bukan bukti keaslian.
  pembandingSalah_rootDariTreeTermanipulasi: (() => {
    const bad = records.map((r, i) => (i === 2 ? { ...r, license: 'commercial' } : r));
    const t = L.buildTree(bad);
    return L.verifyProof(bad[2], L.getProof(t, 2), L.rootHex(t));
  })(),
};

// --- Batas: tiga daun, satu daun ---
const three = records.slice(0, 3), fourDup = [...three, three[2]];
const t3 = L.buildTree(three), t1 = L.buildTree(records.slice(0, 1));
report.batas = {
  tigaDaun: { panjangTingkat: t3.map((r) => r.length), root: L.rootHex(t3),
    samaDenganEmpatDaun_daunKeempatDuplikat: L.rootHex(t3) === L.rootHex(L.buildTree(fourDup)),
    proofTX03: L.getProof(t3, 2), proofTX03_valid: L.verifyProof(three[2], L.getProof(t3, 2), L.rootHex(t3)) },
  satuDaun: { panjangTingkat: t1.map((r) => r.length), rootSamaDenganDaun: L.rootHex(t1) === t1[0][0].toString('hex'),
    proof: L.getProof(t1, 0), proofKosongValid: L.verifyProof(records[0], [], L.rootHex(t1)),
    recordLainDenganProofKosong: L.verifyProof(records[1], [], L.rootHex(t1)) },
  datasetKosongDitolak: (() => { try { L.buildTree([]); return false; } catch (e) { return e instanceof RangeError; } })(),
};

// --- B. Signature atas pernyataan root ---
const wallet = L.Wallet.createRandom();      // pasangan kunci dibuat library; kunci privat tetap di memori
const other = L.Wallet.createRandom();
const statement = L.rootStatement(records.length, root);
const signature = await wallet.signMessage(statement);
const tamperedStatement = L.rootStatement(records.length + 1, root);
report.signature = {
  address: wallet.address, publicKey: wallet.publicKey,
  alamatLatihanLain: other.address,
  statement, signature,
  recoveredAddress: L.verifyMessage(statement, signature),
  valid: L.verifySigner(statement, signature, wallet.address),
  tampered: L.verifySigner(tamperedStatement, signature, wallet.address),
  recoveredPesanDiubah: (() => { try { return L.verifyMessage(tamperedStatement, signature); } catch { return 'error'; } })(),
  alamatLainSebagaiExpected: L.verifySigner(statement, signature, other.address),
  catatan: 'valid=true hanya bila alamat pulihan sama dengan expectedAddress; address & signature berubah tiap eksekusi (akun acak).',
};

// Keputusan gabungan: autentikasi root lalu proof terhadap root yang sudah diautentikasi
report.gabungan = {
  signerCocok: report.signature.valid,
  proofTX03: report.signature.valid && L.verifyProof(records[2], proof, root),
};

mkdirSync(new URL('./hasil/', import.meta.url), { recursive: true });
report.dibuatPada = new Date().toISOString();
writeFileSync(new URL('./hasil/laporan-demo.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
