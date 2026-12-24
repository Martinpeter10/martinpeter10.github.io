// Upload files to a Cloudflare R2 bucket over its S3 API (SigV4), with no
// dependencies. Credentials are read from the macOS Keychain at run time and
// never printed or passed on a command line:
//
//   dailyjamm-r2-endpoint        https://<account-id>.r2.cloudflarestorage.com
//   dailyjamm-r2-access-key-id   32 hex
//   dailyjamm-r2-secret-key      64 hex
//
//   node tools/r2-upload.mjs <bucket> <dir> [file ...]
//
// With file names, uploads only those (from <dir>); otherwise every .mp3 in it.
// Objects keep their file name as the key. tools/ is never deployed.
import { execFileSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const kc = (s) => execFileSync('security', ['find-generic-password', '-a', process.env.USER, '-s', s, '-w'],
  { encoding: 'utf8' }).trim();
const ENDPOINT = kc('dailyjamm-r2-endpoint');
const KEY_ID = kc('dailyjamm-r2-access-key-id');
const SECRET = kc('dailyjamm-r2-secret-key');

const [bucket, dir, ...only] = process.argv.slice(2);
if (!bucket || !dir) { console.error('usage: node tools/r2-upload.mjs <bucket> <dir> [file ...]'); process.exit(2); }

const sha = (b) => createHash('sha256').update(b).digest('hex');
const hmac = (k, s) => createHmac('sha256', k).update(s).digest();
const TYPES = { '.mp3': 'audio/mpeg' };

async function put(name) {
  const body = await readFile(path.join(dir, name));
  const host = new URL(ENDPOINT).host;
  const key = `/${bucket}/${encodeURIComponent(name)}`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const day = amzDate.slice(0, 8);
  const hash = sha(body);
  const headers = {
    'cache-control': 'public, max-age=604800',
    'content-type': TYPES[path.extname(name)] || 'application/octet-stream',
    host,
    'x-amz-content-sha256': hash,
    'x-amz-date': amzDate,
  };
  const names = Object.keys(headers).sort();
  const canonical = ['PUT', key, '', ...names.map((h) => `${h}:${headers[h]}`), '', names.join(';'), hash].join('\n');
  const scope = `${day}/auto/s3/aws4_request`;
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha(canonical)].join('\n');
  let k = hmac('AWS4' + SECRET, day);
  for (const part of ['auto', 's3', 'aws4_request']) k = hmac(k, part);
  const sig = createHmac('sha256', k).update(toSign).digest('hex');
  const auth = `AWS4-HMAC-SHA256 Credential=${KEY_ID}/${scope}, SignedHeaders=${names.join(';')}, Signature=${sig}`;
  const { host: _h, ...send } = headers;
  const r = await fetch(ENDPOINT + key, { method: 'PUT', headers: { ...send, authorization: auth }, body });
  if (!r.ok) throw new Error(`${name}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  return body.length;
}

const files = only.length ? only : (await readdir(dir)).filter((f) => f.endsWith('.mp3')).sort();
let bytes = 0, done = 0;
for (const f of files) {
  bytes += await put(f);
  done++;
  if (done % 20 === 0 || done === files.length) console.log(`uploaded ${done}/${files.length}`);
}
console.log(`${done} files, ${(bytes / 1048576).toFixed(1)} MB to ${bucket}`);
