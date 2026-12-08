// blockchain.extra.test.js — Tugas 7: dua test tambahan untuk variasi dataset
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGenesis, mineBlock, validateChain, totalSupply } from './blockchain.js';

const D = 2;
const [TX01] = JSON.parse(readFileSync(new URL('./dataset.json', import.meta.url)));
const g = createGenesis(D);

test('X1 transfer valid setelah TX01: B->C 20 nonce 0 => saldo 30/50/20, total tetap 100', () => {
  const TX03 = { id: 'TX03', from: 'B', to: 'C', amount: 20, nonce: 0, memo: 'KARYA03' };
  const r = validateChain([g, mineBlock(g, [TX01, TX03], D)], D);
  assert.equal(r.valid, true);
  assert.deepEqual(r.state.balances, { A: 30, B: 50, C: 20 });
  assert.deepEqual(r.state.nonces, { A: 1, B: 1, C: 0 });
  assert.equal(totalSupply({ balances: r.state.balances }), 100);
});

test('X2 transfer melebihi saldo: A->C 31 nonce 1 setelah TX01 => insufficient balance', () => {
  const TX04 = { id: 'TX04', from: 'A', to: 'C', amount: 31, nonce: 1, memo: 'KARYA04' };
  const r = validateChain([g, mineBlock(g, [TX01, TX04], D)], D);
  assert.equal(r.valid, false);
  assert.equal(r.error, 'insufficient balance');
  assert.equal(r.txId, 'TX04');
});
