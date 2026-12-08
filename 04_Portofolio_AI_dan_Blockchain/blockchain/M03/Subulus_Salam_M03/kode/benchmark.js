// benchmark.js — d = 1, 2, 3: target, attempts, nonce, elapsedMs vs ekspektasi 16^d
import { writeFileSync } from 'node:fs';
import { mineGenesisWithStats, targetHex, workForDifficulty, jsonSafe } from './blockchain.js';

const rows = [];
for (const d of [1, 2, 3]) {
  const r = mineGenesisWithStats(d);
  rows.push({ d, target: targetHex(d), nonce: r.nonce, attempts: r.attempts, elapsedMs: Number(r.elapsedMs.toFixed(3)),
              hash: r.block.hash, ekspektasi16pangkatD: 16 ** d, workPerBlok: workForDifficulty(d) });
}
writeFileSync(new URL('../hasil/benchmark.json', import.meta.url), jsonSafe({ catatan: 'elapsedMs bergantung perangkat; attempts deterministik untuk header sama', hasil: rows }) + '\n');
console.table(rows.map(({ d, nonce, attempts, elapsedMs, ekspektasi16pangkatD }) => ({ d, nonce, attempts, elapsedMs, ekspektasi: ekspektasi16pangkatD })));
console.log('Tersimpan: hasil/benchmark.json');
