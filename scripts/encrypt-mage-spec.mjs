#!/usr/bin/env node
// Encrypts the private S3 Mage spec payload with PBKDF2 (SHA-256) + AES-GCM (256-bit).
// Reads password strictly from process.env.MAGE_SPEC_PASSWORD (never commit passwords or plaintext).
//
// Usage:
//   MAGE_SPEC_PASSWORD="your-password" node scripts/encrypt-mage-spec.mjs [input-path] [output-path]
// Defaults:
//   input:  data/mage-s3.raw.json
//   output: data/mage-s3.enc.json

import fs from 'node:fs';
import path from 'node:path';
import { webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ITERATIONS = 250000;

const password = process.env.MAGE_SPEC_PASSWORD;
if (!password || password.length < 4) {
  console.error('Error: Set MAGE_SPEC_PASSWORD env var (at least 4 chars) before running.');
  process.exit(1);
}

const inputPath = path.resolve(ROOT, process.argv[2] || 'data/mage-s3.raw.json');
const outputPath = path.resolve(ROOT, process.argv[3] || 'data/mage-s3.enc.json');

if (!fs.existsSync(inputPath)) {
  console.error(`Error: Input file not found: ${inputPath}`);
  process.exit(1);
}

const rawText = fs.readFileSync(inputPath, 'utf8');
// Validate JSON if .json extension
if (inputPath.endsWith('.json')) {
  JSON.parse(rawText);
}

const enc = new TextEncoder();
const salt = webcrypto.getRandomValues(new Uint8Array(16));
const iv = webcrypto.getRandomValues(new Uint8Array(12));

const baseKey = await webcrypto.subtle.importKey(
  'raw',
  enc.encode(password),
  'PBKDF2',
  false,
  ['deriveKey']
);

const aesKey = await webcrypto.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
  baseKey,
  { name: 'AES-GCM', length: 256 },
  false,
  ['encrypt']
);

const cipherBuf = await webcrypto.subtle.encrypt(
  { name: 'AES-GCM', iv },
  aesKey,
  enc.encode(rawText)
);

const payload = {
  v: 1,
  kdf: 'PBKDF2',
  hash: 'SHA-256',
  iterations: ITERATIONS,
  cipher: 'AES-GCM-256',
  salt: Buffer.from(salt).toString('base64'),
  iv: Buffer.from(iv).toString('base64'),
  ct: Buffer.from(cipherBuf).toString('base64'),
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log(`Encrypted -> ${path.relative(ROOT, outputPath)} (${rawText.length}B plaintext, ${Buffer.from(cipherBuf).length}B ciphertext)`);
