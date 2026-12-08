// benchmark-variasi.js — Tugas 3: 20 variasi header (timestamp) per difficulty
import { writeFileSync } from 'node:fs';
import { mineGenesisWithStats, GENESIS_TIMESTAMP, jsonSafe } from './blockchain.js';

const VARIASI = 20;
const out = [];
for (const d of [1, 2, 3]) {
  const attempts = [], ms = [];
  for (let k = 0; k < VARIASI; k++) {
    const r = mineGenesisWithStats(d, { timestamp: GENESIS_TIMESTAMP + k });
    attempts.push(r.attempts); ms.push(r.elapsedMs);
  }
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const sorted = [...attempts].sort((x, y) => x - y);
  out.push({ d, ekspektasi: 16 ** d, rerataAttempts: Number(mean(attempts).toFixed(1)), median: (sorted[VARIASI / 2 - 1] + sorted[VARIASI / 2]) / 2,
             min: sorted[0], max: sorted[VARIASI - 1], rerataElapsedMs: Number(mean(ms).toFixed(3)),
             rasioRerataTerhadapEkspektasi: Number((mean(attempts) / 16 ** d).toFixed(3)), attempts });
}
writeFileSync(new URL('../hasil/benchmark-variasi.json', import.meta.url), jsonSafe({ variasiPerD: VARIASI, catatan: 'timestamp = 1700000000 + k, k = 0..19', hasil: out }) + '\n');
for (const o of out) console.log(`d=${o.d}: rerata ${o.rerataAttempts} (ekspektasi ${o.ekspektasi}), min ${o.min}, max ${o.max}, rerata elapsed ${o.rerataElapsedMs} ms\n   attempts: ${o.attempts.join(', ')}`);
console.log('Tersimpan: hasil/benchmark-variasi.json');
