// validasi-eth-lite.js — memeriksa eth-lite.js terhadap vektor uji publik (dipakai bila paket ethers tidak terpasang).
import { keccak256, toUtf8Bytes, Wallet, verifyMessage, hashMessage } from './eth-lite.js';
let gagal = 0;
const cek = (nama, got, exp) => { const ok = got === exp; if (!ok) gagal++; console.log(`${ok ? 'OK  ' : 'GAGAL'} ${nama}${ok ? '' : `\n   got ${got}\n   exp ${exp}`}`); };
cek('Keccak-256("")', keccak256(new Uint8Array()), '0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
cek('Keccak-256("abc")', keccak256(toUtf8Bytes('abc')), '0x4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45');
cek('Keccak-256("testing")', keccak256(toUtf8Bytes('testing')), '0x5f16f4c7f149ac4f9510d9cf8cf384038ad348b3bcdc01915f95de12df9d1b02');
cek('Alamat kunci privat 1', new Wallet('0x' + '0'.repeat(63) + '1').address, '0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf');
cek('Alamat akun Hardhat #0', new Wallet('0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80').address, '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');
cek('Alamat contoh dokumentasi Ethers', new Wallet('0x0123456789012345678901234567890123456789012345678901234567890123').address, '0x14791697260E4c9A71f18484C9f997B308e59325');
cek('hashMessage("Hello World") EIP-191', hashMessage('Hello World'), '0xa1de988600a42c4b4ab089b619297c17d53cffae5d5120d82d8a92d0bb3b78f2');
const w = Wallet.createRandom(), m = 'MEDIA-LAB:v1:izin-tayang:KARYA01', s = await w.signMessage(m);
cek('sign -> verifyMessage memulihkan alamat', verifyMessage(m, s), w.address);
cek('pesan diubah -> alamat pulihan berbeda', String(verifyMessage(m + 'x', s) === w.address), 'false');
cek('tanda tangan deterministik (RFC 6979)', await w.signMessage(m), s);
console.log(gagal === 0 ? 'SEMUA VEKTOR LULUS' : `${gagal} VEKTOR GAGAL`);
process.exit(gagal ? 1 : 0);
