// eksperimen-fork.js — Tugas 5: fork, tie, blok kosong pada B, reorg dan saldo
import { readFileSync, writeFileSync } from 'node:fs';
import { createGenesis, mineBlock, chooseChain, validateChain, totalSupply, confirmations, jsonSafe } from './blockchain.js';

const D = 2;
const [TX01, TX02] = JSON.parse(readFileSync(new URL('./dataset.json', import.meta.url)));
const g = createGenesis(D);
const A1 = mineBlock(g, [TX01], D);
const B1 = mineBlock(g, [TX02], D);
const B2 = mineBlock(B1, [], D);
const chainA = [g, A1], chainB1 = [g, B1], chainB2 = [g, B1, B2];

const ringkas = (r) => ({ adopted: r.adopted, reason: r.reason, workIncumbent: r.incumbentWork, workCandidate: r.candidateWork, saldo: r.state.balances, nonce: r.state.nonces, total: Object.values(r.state.balances).reduce((a, b) => a + b, 0) });
const tie = chooseChain(chainA, chainB1, D);
const reorg = chooseChain(chainA, chainB2, D);

// Cabang A tetap valid sendiri setelah ditinggalkan
const aMasihValid = validateChain(chainA, D);
// Chain invalid dengan work besar tetap ditolak
const invalidPanjang = [g, mineBlock(g, [TX01, TX02], D), mineBlock(g, [], D)];
invalidPanjang[2] = mineBlock(invalidPanjang[1], [], D);
invalidPanjang[3] = mineBlock(invalidPanjang[2], [], D);
const tolak = chooseChain(chainA, invalidPanjang, D);

const hasil = {
  tie_workSama: ringkas(tie),
  reorg_setelahBlokKosongB2: ringkas(reorg),
  cabangA_validSendiri: { valid: aMasihValid.valid, saldo: aMasihValid.state.balances },
  chainInvalidLebihPanjang: { adopted: tolak.adopted, reason: tolak.reason, panjangBlok: invalidPanjang.length - 1 },
  contohKonfirmasi: { txTinggi: 3, tipTinggi: 5, konfirmasi: confirmations(3, 5) },
};
writeFileSync(new URL('../hasil/eksperimen-fork.json', import.meta.url), jsonSafe(hasil) + '\n');
console.log(jsonSafe(hasil));
