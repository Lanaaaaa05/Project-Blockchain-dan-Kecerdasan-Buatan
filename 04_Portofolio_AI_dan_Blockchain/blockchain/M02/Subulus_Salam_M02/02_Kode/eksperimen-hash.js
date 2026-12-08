// eksperimen-hash.js — Eksperimen A (skrip percobaan terpisah): SHA-256, Keccak-256, SHA3-256, byte, newline, encoding.
import { createHash } from 'node:crypto';
import { hashText, keccakText, sha3Text, changedBits } from './crypto-lab.js';
import { writeFileSync, mkdirSync } from 'node:fs';

const bytesOf = (s) => Buffer.from(s, 'utf8').toString('hex');
const pair = (label, a, b) => {
  const ha = hashText(a), hb = hashText(b);
  return { label, a: JSON.stringify(a), b: JSON.stringify(b), byteA: bytesOf(a), byteB: bytesOf(b),
    sha256A: ha, sha256B: hb, changedBits: changedBits(ha, hb), changedBitsPct: +(changedBits(ha, hb) / 2.56).toFixed(1) };
};
const out = {
  sha256_vs_algoritma: {
    teks: 'POLNES',
    sha256: hashText('POLNES'),
    keccak256: keccakText('POLNES'),
    sha3_256: sha3Text('POLNES'),
    keccakSamaDenganSha3: keccakText('POLNES') === sha3Text('POLNES'),
  },
  knownAnswer: {
    'SHA-256("abc")': hashText('abc'),
    'SHA-256("abc") benar': hashText('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    'Keccak-256("")': keccakText(''),
    'Keccak-256("") benar': keccakText('') === 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470',
    'SHA3-256("")': sha3Text(''),
    'SHA3-256("") benar': sha3Text('') === 'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a',
  },
  pasangan: [
    pair('Kapitalisasi', 'POLNES', 'Polnes'),
    pair('Spasi di akhir', 'POLNES', 'POLNES '),
    pair('Newline di akhir (LF)', 'POLNES', 'POLNES\n'),
    pair('Newline Windows (CRLF) vs LF', 'POLNES\n', 'POLNES\r\n'),
  ],
  encoding: {
    'teks "0x4142" (6 karakter)': hashText('0x4142'),
    'dua byte 41 42': createHash('sha256').update(Buffer.from([0x41, 0x42])).digest('hex'),
    'teks "AB" (byte 41 42)': hashText('AB'),
    'teks "0x4142" sama dengan byte 41 42': hashText('0x4142') === createHash('sha256').update(Buffer.from([0x41, 0x42])).digest('hex'),
    'byte 41 42 sama dengan teks "AB"': hashText('AB') === createHash('sha256').update(Buffer.from([0x41, 0x42])).digest('hex'),
  },
};
mkdirSync('hasil', { recursive: true });
writeFileSync('hasil/eksperimen-hash.json', JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
