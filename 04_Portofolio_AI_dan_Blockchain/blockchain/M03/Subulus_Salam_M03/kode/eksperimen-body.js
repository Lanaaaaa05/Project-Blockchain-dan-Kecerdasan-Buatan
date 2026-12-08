// eksperimen-body.js — Tugas 1 & 2: header/body dan manipulasi memo (pada salinan chain)
import { readFileSync, writeFileSync } from 'node:fs';
import { createGenesis, mineBlock, validateChain, merkleRoot, hashHeader, headerArray, jsonSafe } from './blockchain.js';

const D = 2;
const [TX01] = JSON.parse(readFileSync(new URL('./dataset.json', import.meta.url)));
const g = createGenesis(D);
const a1 = mineBlock(g, [TX01], D);
const a2 = mineBlock(a1, [], D);           // keturunan A1
const asli = [g, a1, a2];
const cek = (c) => { const r = validateChain(c, D); return { valid: r.valid, error: r.error, blockIndex: r.blockIndex ?? null }; };

// Tugas 1: pencocokan header terhadap blok
const tugas1 = {
  headerArray: headerArray(a1),
  merkleRootDihitungUlang: merkleRoot(a1.transactions),
  merkleRootTersimpan: a1.merkleRoot,
  hashHeaderDihitungUlang: hashHeader(a1),
  hashTersimpan: a1.hash,
  cocok: merkleRoot(a1.transactions) === a1.merkleRoot && hashHeader(a1) === a1.hash,
  previousHashSamaDenganHashGenesis: a1.previousHash === g.hash,
};

// Tugas 2: ubah memo TX01 pada salinan
const langkah = [];
langkah.push({ langkah: 'chain asli', ...cek(asli) });

let c = structuredClone(asli);
c[1].transactions[0].memo = 'KARYA01-DIUBAH';
langkah.push({ langkah: 'memo diubah, root/hash tidak dihitung ulang', ...cek(c) });

c = structuredClone(asli);
c[1].transactions[0].memo = 'KARYA01-DIUBAH';
c[1].merkleRoot = merkleRoot(c[1].transactions);
langkah.push({ langkah: 'root dihitung ulang, hash header tidak diperbarui', ...cek(c) });

c = structuredClone(asli);
c[1].transactions[0].memo = 'KARYA01-DIUBAH';
c[1].merkleRoot = merkleRoot(c[1].transactions);
c[1].hash = hashHeader(c[1]);
langkah.push({ langkah: 'root & hash dihitung ulang tanpa mining (nonce lama)', ...cek(c) });

c = structuredClone(asli);
const txBaru = structuredClone(c[1].transactions);
txBaru[0].memo = 'KARYA01-DIUBAH';
c[1] = mineBlock(g, txBaru, D);
langkah.push({ langkah: 'blok 1 ditambang ulang; keturunan (blok 2) belum dibangun ulang', ...cek(c), hashBlok1Lama: a1.hash, hashBlok1Baru: c[1].hash, nonceLama: a1.nonce, nonceBaru: c[1].nonce });

c[2] = mineBlock(c[1], [], D);
langkah.push({ langkah: 'blok 2 ikut dibangun ulang', ...cek(c), hashBlok2Lama: a2.hash, hashBlok2Baru: c[2].hash });

writeFileSync(new URL('../hasil/eksperimen-body.json', import.meta.url), jsonSafe({ tugas1, tugas2: langkah }) + '\n');
console.log('Tugas 1:', tugas1);
console.table(langkah.map((x) => ({ langkah: x.langkah, valid: x.valid, error: x.error, blok: x.blockIndex })));
console.log('Tersimpan: hasil/eksperimen-body.json');
