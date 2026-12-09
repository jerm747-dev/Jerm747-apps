// Fills the Arcade download page with the APK's size and SHA-256 file check.
// Usage (from jerm747-games/):  node scripts/stamp-apk.mjs path/to/Jerm747-Arcade-2.0.11-Android-Test.apk
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, statSync, writeFileSync } from 'node:fs';

const apk = process.argv[2];
if (!apk) { console.error('Usage: node scripts/stamp-apk.mjs <path-to-apk>'); process.exit(1); }

const page = new URL('../public/download/arcade/index.html', import.meta.url);
const mb = Math.round(statSync(apk).size / 1e6);
const hash = createHash('sha256');
for await (const chunk of createReadStream(apk)) hash.update(chunk);
const sha = hash.digest('hex');

let html = readFileSync(page, 'utf8');
html = html.replace(/(Android 8 or later · )(?:\d+ MB · )?/, `$1${mb} MB · `);
html = html.replace(/<details(?: hidden)?><summary>File check \(SHA-256\)<\/summary><code>[^<]*<\/code>/,
  `<details><summary>File check (SHA-256)</summary><code>${sha}</code>`);
writeFileSync(page, html);
console.log(`Stamped ${mb} MB and SHA-256 ${sha}`);
