#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const checkOnly = process.argv.includes('--check');
const readSortedDir = (dir, ext, joiner = '') => {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(ext)).sort((a, b) => a.localeCompare(b));
  return files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join(joiner);
};

const headTpl = fs.readFileSync('src/html/head.html', 'utf8');
const bodyHtml = fs.readFileSync('src/html/body.html', 'utf8');
const tailHtml = fs.readFileSync('src/html/tail.html', 'utf8');
const cssJoined = readSortedDir('src/css', '.css', '');
const jsJoined = readSortedDir('src/js', '.js', '\n');
const cspHash = crypto.createHash('sha256').update(Buffer.from(jsJoined, 'utf8')).digest('base64');
const outBuf = Buffer.from(
  headTpl.replace('__CSP_SCRIPT_SHA256__', cspHash) + '<style>' + cssJoined + '</style>' + bodyHtml + '<script>' + jsJoined + tailHtml,
  'utf8'
);
const target = 'core/MORNDEL-v36.4.0-Core.html';

if (checkOnly) {
  const existing = fs.readFileSync(target);
  if (!existing.equals(outBuf)) {
    console.error(`[FAIL] Modular src/ rebuild drift against ${target}`);
    process.exit(1);
  }
  console.log(`[PASS] Modular src/ deterministically rebuilds ${target} (${outBuf.length.toLocaleString()} bytes)`);
  process.exit(0);
}
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, outBuf);
console.log(`[BUILD] Compiled ${target} (${outBuf.length.toLocaleString()} bytes, CSP sha256-${cspHash})`);
