// Runner UTS TIM4201 Kasus A - StudyCredit. EVM lokal: ganache (hardfork shanghai).
// Menghasilkan 05_Log/log_hasil.txt dan 04_Bukti/bukti_transaksi.json dari eksekusi nyata.
const fs = require('fs');
const ganache = require('ganache');
const { ethers } = require('ethers');

const abi = JSON.parse(fs.readFileSync('artifacts/StudyCredit.abi.json', 'utf8'));
const bytecode = fs.readFileSync('artifacts/StudyCredit.bytecode.txt', 'utf8').trim();
const U = (n) => ethers.parseUnits(String(n), 18);   // SDC -> unit terkecil
const F = (v) => ethers.formatUnits(v, 18);           // unit terkecil -> SDC

const logLines = [];
const log = (s = '') => { console.log(s); logLines.push(s); };
const evidence = { meta: {}, accounts: {}, steps: [], negatives: [], checks: [] };

async function main() {
  const server = ganache.provider({
    logging: { quiet: true }, chain: { chainId: 1337, hardfork: 'shanghai' },
    wallet: { deterministic: true, totalAccounts: 4 }
  });
  const provider = new ethers.BrowserProvider(server);
  const [sA, sB, sC] = [await provider.getSigner(0), await provider.getSigner(1), await provider.getSigner(2)];
  const A = await sA.getAddress(), B = await sB.getAddress(), C = await sC.getAddress();
  const net = await provider.getNetwork();
  const name = (a) => (a === A ? 'A' : a === B ? 'B' : a === C ? 'C' : a);

  log('=== LOG EKSEKUSI UTS TIM4201 - KASUS A: StudyCredit (ERC-20) ===');
  log(`Waktu eksekusi (UTC): ${new Date().toISOString()}`);
  log(`Lingkungan: ganache ${require('ganache/package.json').version} (EVM lokal), hardfork shanghai, chainId ${net.chainId}`);
  log('Kompilator: solc 0.8.24, optimizer aktif runs 200, evmVersion shanghai, OpenZeppelin Contracts 5.0.2');
  log(`Akun A (administrator/deployer): ${A}`);
  log(`Akun B (pengguna/pemilik saldo) : ${B}`);
  log(`Akun C (penerima)               : ${C}`);
  log('Semua akun berupa EOA; Value setiap transaksi = 0.');
  evidence.meta = { environment: 'ganache local EVM', hardfork: 'shanghai', chainId: Number(net.chainId), solc: '0.8.24', optimizer: { enabled: true, runs: 200 }, openzeppelin: '5.0.2' };
  evidence.accounts = { A, B, C };

  const snap = async (c) => ({
    A: (await c.balanceOf(A)).toString(), B: (await c.balanceOf(B)).toString(), C: (await c.balanceOf(C)).toString(),
    totalSupply: (await c.totalSupply()).toString(), allowanceB_A: (await c.allowance(B, A)).toString(),
    block: parseInt(await provider.send('eth_blockNumber', []), 16)
  });
  const fmtSnap = (s) => `A=${F(s.A)} B=${F(s.B)} C=${F(s.C)} totalSupply=${F(s.totalSupply)} allowance(B->A)=${F(s.allowanceB_A)} SDC | block=${s.block}`;
  const check = (label, expected, actual) => {
    const ok = expected.toString() === actual.toString();
    evidence.checks.push({ label, expected: expected.toString(), actual: actual.toString(), ok });
    log(`  [${ok ? 'COCOK' : 'TIDAK COCOK'}] ${label}: prediksi=${expected} | aktual=${actual}`);
    if (!ok) throw new Error('Prediksi tidak cocok: ' + label);
  };

  async function send(stepNo, desc, signer, fnName, args, contract) {
    const c = contract.connect(signer);
    const sender = await signer.getAddress();
    const tx = await c[fnName](...args);
    const r = await tx.wait();
    const events = r.logs.map(l => { try { const p = c.interface.parseLog(l); return { name: p.name, args: p.args.map(x => (typeof x === 'bigint' ? x.toString() : x)) }; } catch { return null; } }).filter(Boolean);
    const rec = {
      step: stepNo, description: desc, sender: `${name(sender)} (${sender})`, function: fnName,
      parameters: args.map(x => (typeof x === 'bigint' ? x.toString() : x)),
      txHash: r.hash, blockNumber: r.blockNumber, status: r.status, gasUsed: r.gasUsed.toString(),
      effectiveGasPrice: r.gasPrice.toString(), events
    };
    rec.stateAfter = await snap(token);
    evidence.steps.push(rec);
    log(`  Pengirim: ${rec.sender} | fungsi: ${fnName}(${args.map(x => typeof x === 'bigint' ? x.toString() + ' [=' + F(x) + ' SDC]' : name(x)).join(', ')})`);
    log(`  txHash: ${r.hash} | block: ${r.blockNumber} | status: ${r.status === 1 ? '1 (sukses)' : r.status} | gasUsed: ${r.gasUsed}`);
    events.forEach(e => log(`  Event: ${e.name}(${e.args.map((x, i) => (/^\d+$/.test(x) ? x + ' [=' + F(x) + ' SDC]' : name(x))).join(', ')})`));
    log(`  State sesudah: ${fmtSnap(rec.stateAfter)}`);
    return rec;
  }

  // ---------- Langkah 1: Deploy ----------
  log('\n--- LANGKAH 1: Deployment (A, initialOwner = A) ---');
  const factory = new ethers.ContractFactory(abi, bytecode, sA);
  const deployed = await factory.deploy(A);
  const dr = await deployed.deploymentTransaction().wait();
  const token = new ethers.Contract(await deployed.getAddress(), abi, provider);
  log(`  Pengirim: A | konstruktor StudyCredit(initialOwner=${A})`);
  log(`  Alamat kontrak: ${await token.getAddress()} | txHash: ${dr.hash} | block: ${dr.blockNumber} | status: ${dr.status} | gasUsed: ${dr.gasUsed}`);
  evidence.steps.push({ step: 1, description: 'Deployment', sender: `A (${A})`, function: 'constructor', parameters: [A], contractAddress: await token.getAddress(), txHash: dr.hash, blockNumber: dr.blockNumber, status: dr.status, gasUsed: dr.gasUsed.toString(), stateAfter: await snap(token) });
  log('  Pembacaan state setelah deploy:');
  const rd = { name: await token.name(), symbol: await token.symbol(), decimals: Number(await token.decimals()), owner: await token.owner() };
  check('name()', 'StudyCredit', rd.name);
  check('symbol()', 'SDC', rd.symbol);
  check('decimals()', 18, rd.decimals);
  check('owner() = A', A, rd.owner);
  check('totalSupply() (unit terkecil)', U(1000), await token.totalSupply());
  check('balanceOf(A)', U(1000), await token.balanceOf(A));
  check('balanceOf(B)', 0n, await token.balanceOf(B));
  check('balanceOf(C)', 0n, await token.balanceOf(C));

  // ---------- Langkah 2 ----------
  log('\n--- LANGKAH 2: A menerbitkan 100 SDC ke B (mintCredit) ---');
  await send(2, 'mintCredit 100 SDC ke B', sA, 'mintCredit', [B, U(100)], token);
  check('balanceOf(B)', U(100), await token.balanceOf(B));
  check('totalSupply()', U(1100), await token.totalSupply());

  // ---------- Langkah 3 ----------
  log('\n--- LANGKAH 3: B mentransfer 25 SDC ke C ---');
  await send(3, 'transfer 25 SDC B->C', sB, 'transfer', [C, U(25)], token);
  check('balanceOf(B)', U(75), await token.balanceOf(B));
  check('balanceOf(C)', U(25), await token.balanceOf(C));

  // ---------- Langkah 4 ----------
  log('\n--- LANGKAH 4: B approve A sebesar 40 SDC ---');
  await send(4, 'approve A 40 SDC oleh B', sB, 'approve', [A, U(40)], token);
  check('allowance(B, A)', U(40), await token.allowance(B, A));
  check('balanceOf(B) (approve tidak mengubah saldo)', U(75), await token.balanceOf(B));
  check('balanceOf(C)', U(25), await token.balanceOf(C));

  // ---------- Langkah 5 ----------
  log('\n--- LANGKAH 5: A transferFrom B ke C sebesar 15 SDC ---');
  await send(5, 'transferFrom B->C 15 SDC oleh A', sA, 'transferFrom', [B, C, U(15)], token);
  check('balanceOf(A)', U(1000), await token.balanceOf(A));
  check('balanceOf(B)', U(60), await token.balanceOf(B));
  check('balanceOf(C)', U(40), await token.balanceOf(C));
  check('totalSupply()', U(1100), await token.totalSupply());
  check('allowance(B, A) akhir', U(25), await token.allowance(B, A));

  const finalMain = await snap(token);
  evidence.finalMainSequence = finalMain;
  log(`\nState akhir rangkaian utama: ${fmtSnap(finalMain)}`);

  // ---------- Kasus negatif ----------
  async function negative(no, desc, signer, fnName, args, expectedError) {
    const c = token.connect(signer);
    const sender = await signer.getAddress();
    const before = await snap(token);
    let errName = null, errArgs = null, mined = false, msg = null;
    try {
      await c[fnName].estimateGas(...args);   // simulasi/estimasi seperti Remix
      mined = true;
    } catch (e) {
      msg = e.shortMessage || e.message;
    }
    try {
      await c[fnName].staticCall(...args);    // eth_call: mendekode custom error dari data revert
    } catch (e) {
      errName = e.revert ? e.revert.name : null;
      errArgs = e.revert ? e.revert.args.map(x => (typeof x === 'bigint' ? x.toString() : x)) : null;
    }
    const after = await snap(token);
    const stateSame = JSON.stringify(before) === JSON.stringify(after);
    const rec = { case: no, description: desc, sender: `${name(sender)} (${sender})`, function: fnName, parameters: args.map(x => (typeof x === 'bigint' ? x.toString() : x)), rejectedBeforeMined: !mined, error: errName, errorArgs: errArgs, stateBefore: before, stateAfter: after, stateUnchanged: stateSame };
    evidence.negatives.push(rec);
    log(`\n--- KASUS NEGATIF ${no}: ${desc} ---`);
    log(`  Pengirim: ${name(sender)} | fungsi: ${fnName}(${args.map(x => typeof x === 'bigint' ? x.toString() + ' [=' + F(x) + ' SDC]' : name(x)).join(', ')})`);
    log(`  Hasil simulasi/estimasi: ${mined ? 'TIDAK DITOLAK (tak terduga)' : 'DITOLAK sebelum transaksi ditambang'}`);
    log(`  Error: ${errName}(${(errArgs || []).map(x => (/^\d+$/.test(String(x)) && String(x).length > 6 ? x + ' [=' + F(x) + ' SDC]' : name(x))).join(', ')})`);
    log(`  State sebelum: ${fmtSnap(before)}`);
    log(`  State sesudah: ${fmtSnap(after)}`);
    log(`  State tetap (termasuk nomor blok): ${stateSame ? 'YA' : 'TIDAK'}`);
    if (mined || errName !== expectedError || !stateSame) throw new Error('Kasus negatif ' + no + ' tidak sesuai prediksi');
  }

  log('\n========== KASUS NEGATIF ==========');
  await negative(1, 'B mencoba mintCredit 1 SDC tanpa hak administrator', sB, 'mintCredit', [B, U(1)], 'OwnableUnauthorizedAccount');
  await negative(2, 'B mencoba transfer 61 SDC ke C (saldo B = 60 SDC)', sB, 'transfer', [C, U(61)], 'ERC20InsufficientBalance');
  await negative(3, 'A mencoba transferFrom B ke C sebesar 26 SDC (allowance = 25 SDC)', sA, 'transferFrom', [B, C, U(26)], 'ERC20InsufficientAllowance');

  log('\n--- KASUS NEGATIF 4: B mencabut izin A, lalu A transferFrom 1 SDC ---');
  await send(6, 'approve(A, 0) oleh B (pencabutan izin)', sB, 'approve', [A, 0n], token);
  check('allowance(B, A) setelah dicabut', 0n, await token.allowance(B, A));
  await negative(4, 'A mencoba transferFrom B ke C sebesar 1 SDC setelah izin dicabut', sA, 'transferFrom', [B, C, U(1)], 'ERC20InsufficientAllowance');

  // Pemeriksaan tambahan spesifikasi: amount nol pada mintCredit
  await negative('T1 (tambahan)', 'A mencoba mintCredit amount 0 (spesifikasi: harus ditolak)', sA, 'mintCredit', [B, 0n], 'ZeroAmount');

  const fin = await snap(token);
  evidence.finalState = fin;
  log(`\nState akhir keseluruhan: ${fmtSnap(fin)}`);
  const failed = evidence.checks.filter(c => !c.ok).length;
  log(`\nRingkasan: ${evidence.checks.length} pemeriksaan prediksi vs aktual, ${failed} tidak cocok; ${evidence.negatives.length} kasus negatif seluruhnya ditolak sebelum ditambang dengan state tetap.`);

  fs.mkdirSync('out', { recursive: true });
  fs.writeFileSync('out/log_hasil.txt', logLines.join('\n') + '\n');
  fs.writeFileSync('out/bukti_transaksi.json', JSON.stringify(evidence, null, 2));
  await server.disconnect();
}
main().catch(e => { console.error('GAGAL:', e); process.exit(1); });
