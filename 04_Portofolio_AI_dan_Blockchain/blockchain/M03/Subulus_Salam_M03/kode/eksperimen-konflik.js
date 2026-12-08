// eksperimen-konflik.js — Tugas 4: TX01 dan TX02 dalam satu chain; TX02 nonce diubah menjadi 1
import { readFileSync, writeFileSync } from 'node:fs';
import { createGenesis, mineBlock, validateChain, INITIAL_ALLOCATION, createState, publicState, applyTransaction, totalSupply, jsonSafe } from './blockchain.js';

const D = 2;
const [TX01, TX02] = JSON.parse(readFileSync(new URL('./dataset.json', import.meta.url)));
const g = createGenesis(D);

// State manual: terapkan TX01 lalu coba TX02 pada state yang sama
const s = createState(INITIAL_ALLOCATION);
const awal = publicState(s);
const e1 = applyTransaction(s, TX01);
const sesudahTX01 = publicState(s);
const e2 = applyTransaction(s, TX02);                 // nonce 0
const e3 = applyTransaction(s, { ...TX02, nonce: 1 }); // nonce 1
const akhir = publicState(s);

const r1 = validateChain([g, mineBlock(g, [TX01, TX02], D)], D);
const r2 = validateChain([g, mineBlock(g, [TX01, { ...TX02, nonce: 1 }], D)], D);
const rTX01 = validateChain([g, mineBlock(g, [TX01], D)], D);

const hasil = {
  stateAwal: awal,
  kasus1_TX01_TX02_nonce0: { valid: r1.valid, error: r1.error, txId: r1.txId },
  kasus2_TX02_nonce1: { valid: r2.valid, error: r2.error, txId: r2.txId },
  chainHanyaTX01: { valid: rTX01.valid, state: rTX01.state },
  traceState: { awal, sesudahTX01, errorTX02Nonce0: e2, errorTX02Nonce1: e3, akhirSetelahPenolakan: akhir, totalSupply: totalSupply(s), errorTX01: e1 },
};
writeFileSync(new URL('../hasil/eksperimen-konflik.json', import.meta.url), jsonSafe(hasil) + '\n');
console.log(jsonSafe(hasil));
