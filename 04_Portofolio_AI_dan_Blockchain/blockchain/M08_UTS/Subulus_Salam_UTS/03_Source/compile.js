const solc = require('solc');
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync('contracts/StudyCredit.sol', 'utf8');
const input = {
  language: 'Solidity',
  sources: { 'contracts/StudyCredit.sol': { content: source } },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: 'shanghai',
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object', 'metadata'] } }
  }
};
function findImports(p) {
  const f = path.join('node_modules', p);
  if (fs.existsSync(f)) return { contents: fs.readFileSync(f, 'utf8') };
  return { error: 'File not found: ' + p };
}
const out = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
const errs = (out.errors || []);
errs.forEach(e => console.log(e.severity.toUpperCase() + ': ' + e.formattedMessage));
if (errs.some(e => e.severity === 'error')) process.exit(1);
const c = out.contracts['contracts/StudyCredit.sol'].StudyCredit;
fs.mkdirSync('artifacts', { recursive: true });
fs.writeFileSync('artifacts/StudyCredit.abi.json', JSON.stringify(c.abi, null, 2));
fs.writeFileSync('artifacts/StudyCredit.bytecode.txt', '0x' + c.evm.bytecode.object);
fs.writeFileSync('artifacts/StudyCredit.metadata.json', c.metadata);
fs.writeFileSync('artifacts/compiler-config.json', JSON.stringify({
  compiler: 'solc-js ' + solc.version(), solidity: '0.8.24', evmVersion: 'shanghai',
  optimizer: { enabled: true, runs: 200 }, openzeppelinContracts: '5.0.2'
}, null, 2));
console.log('Compile OK. solc', solc.version(), 'bytecode bytes:', c.evm.bytecode.object.length / 2);
