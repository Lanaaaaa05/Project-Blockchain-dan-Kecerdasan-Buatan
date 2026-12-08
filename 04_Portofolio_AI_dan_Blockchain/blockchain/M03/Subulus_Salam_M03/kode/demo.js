// demo.js — mengulang skenario demo modul; hasil disimpan ke ../hasil/demo.json
import { readFileSync, writeFileSync } from 'node:fs';
import { createGenesis, mineBlockWithStats, mineBlock, validateChain, chooseChain, headerArray,
         meetsTarget, targetForDifficulty, jsonSafe } from './blockchain.js';

const D = 2;
const [TX01, TX02] = JSON.parse(readFileSync(new URL('./dataset.json', import.meta.url)));
const bal = (r) => (r.state ? `${r.state.balances.A}/${r.state.balances.B}/${r.state.balances.C}` : null);

const gs = createGenesis(D);
const a1 = mineBlockWithStats(gs, [TX01], D);
const b1 = mineBlockWithStats(gs, [TX02], D);
const chainA = [gs, a1.block];
const chainB = [gs, b1.block];
const rA = validateChain(chainA, D), rB = validateChain(chainB, D);

const both = mineBlock(gs, [TX01, TX02], D);
const rBoth = validateChain([gs, both], D);
const tx02n1 = { ...TX02, nonce: 1 };
const bothN1 = mineBlock(gs, [TX01, tx02n1], D);
const rN1 = validateChain([gs, bothN1], D);

const tie = chooseChain(chainA, chainB, D);
const b2 = mineBlock(b1.block, [], D);
const chainB2 = [gs, b1.block, b2];
const reorg = chooseChain(chainA, chainB2, D);

const demo = {
  difficultyJaringan: D,
  target: targetForDifficulty(D),
  genesis: { nonce: gs.nonce, hash: gs.hash, header: headerArray(gs) },
  A1_TX01: { nonce: a1.nonce, attempts: a1.attempts, hash: a1.block.hash, validasi: rA.valid, saldo_A_B_C: bal(rA), state: rA.state, header: headerArray(a1.block) },
  B1_TX02: { nonce: b1.nonce, attempts: b1.attempts, hash: b1.block.hash, validasi: rB.valid, saldo_A_B_C: bal(rB), state: rB.state },
  TX01_TX02_satu_blok: { powValid: meetsTarget(both.hash, targetForDifficulty(D)), validasi: rBoth.valid, error: rBoth.error },
  TX02_nonce_1: { powValid: meetsTarget(bothN1.hash, targetForDifficulty(D)), validasi: rN1.valid, error: rN1.error },
  fork_work_sama: { adopted: tie.adopted, reason: tie.reason, workA: tie.incumbentWork, workB: tie.candidateWork },
  fork_B_ditambah_blok_kosong: { adopted: reorg.adopted, reason: reorg.reason, workA: reorg.incumbentWork, workB: reorg.candidateWork, saldo_A_B_C: reorg.state ? `${reorg.state.balances.A}/${reorg.state.balances.B}/${reorg.state.balances.C}` : null, state: reorg.state },
  chainA, chainB, chainB2,
};
writeFileSync(new URL('../hasil/demo.json', import.meta.url), jsonSafe(demo) + '\n');

console.log(`Genesis d=${D}      : nonce ${gs.nonce}; hash ${gs.hash.slice(0, 8)}…`);
console.log(`A1 (TX01)         : nonce ${a1.nonce}; saldo A/B/C = ${bal(rA)}`);
console.log(`B1 (TX02)         : nonce ${b1.nonce}; saldo A/B/C = ${bal(rB)}`);
console.log(`TX01+TX02 1 blok  : PoW ${demo.TX01_TX02_satu_blok.powValid}; valid ${rBoth.valid}; ${rBoth.error}`);
console.log(`TX02 nonce=1      : PoW ${demo.TX02_nonce_1.powValid}; valid ${rN1.valid}; ${rN1.error}`);
console.log(`Work sama (A vs B): adopted ${tie.adopted}; ${tie.reason}`);
console.log(`B + blok kosong   : work B ${reorg.candidateWork} vs A ${reorg.incumbentWork}; adopted ${reorg.adopted}; saldo ${demo.fork_B_ditambah_blok_kosong.saldo_A_B_C}`);
console.log('Tersimpan: hasil/demo.json');
