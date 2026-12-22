import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const EXT_DIR = path.join(ROOT, 'chrome-extension');
const ICONS_DIR = path.join(EXT_DIR, 'icons');
const OUT_DIR = path.join(ROOT, 'dist-store');

// CRC32 helper for valid PNG chunks
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/**
 * Generates a crisp anti-aliased PathFlow AI rounded-square PNG icon
 * (Indigo -> Violet gradient badge + bright white 4-point star emblem).
 */
function generatePathFlowPng(size) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;
  const cornerR = size * 0.24;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0; // filter type None
    for (let x = 0; x < size; x++) {
      const px = rowStart + 1 + x * 4;

      // Signed distance to rounded rect
      const dx = Math.abs(x - cx) - (size / 2 - cornerR);
      const dy = Math.abs(y - cy) - (size / 2 - cornerR);
      const outDist = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - cornerR;

      if (outDist > 0.75) {
        raw[px] = 0;
        raw[px + 1] = 0;
        raw[px + 2] = 0;
        raw[px + 3] = 0;
        continue;
      }

      const edgeAlpha = outDist > -0.75 ? Math.max(0, Math.min(1, 0.5 - outDist / 1.5)) : 1;

      // Smooth diagonal gradient Indigo (#4f46e5) -> Violet (#7c3aed)
      const t = (x + y) / (2 * size);
      let r = Math.round(79 + (124 - 79) * t);
      let g = Math.round(70 + (58 - 70) * t);
      let b = Math.round(229 + (237 - 229) * t);

      // Crisp 4-point spark star in center (|nx|^0.65 + |ny|^0.65 <= 0.42)
      const nx = Math.abs((x - cx) / (size * 0.44));
      const ny = Math.abs((y - cy) / (size * 0.44));
      const starDist = Math.pow(nx, 0.65) + Math.pow(ny, 0.65);

      if (starDist < 0.78) {
        const starBlend = starDist > 0.66 ? (0.78 - starDist) / 0.12 : 1;
        r = Math.round(r + (255 - r) * starBlend);
        g = Math.round(g + (255 - g) * starBlend);
        b = Math.round(b + (255 - b) * starBlend);
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = Math.round(255 * edgeAlpha);
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

for (const sz of [16, 48, 128]) {
  const png = generatePathFlowPng(sz);
  fs.writeFileSync(path.join(ICONS_DIR, `icon${sz}.png`), png);
}

const manifestPath = path.join(EXT_DIR, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
manifest.version = '1.1.0';
manifest.icons = {
  '16': 'icons/icon16.png',
  '48': 'icons/icon48.png',
  '128': 'icons/icon128.png',
};
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

const zipName = `pathflow-chrome-extension-v${manifest.version}.zip`;
const zipPath = path.join(OUT_DIR, zipName);
if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

if (process.platform === 'win32') {
  // Use .NET ZipFile with explicit POSIX '/' entry names and exclude README.md for Chrome Web Store compatibility
  const psScript = [
    'Add-Type -AssemblyName System.IO.Compression',
    'Add-Type -AssemblyName System.IO.Compression.FileSystem',
    `$zip = [System.IO.Compression.ZipFile]::Open('${zipPath}', [System.IO.Compression.ZipArchiveMode]::Create)`,
    `$root = (Resolve-Path '${EXT_DIR}').Path`,
    'Get-ChildItem -Path $root -Recurse -File | Where-Object { $_.Name -ne "README.md" } | ForEach-Object {',
    '  $rel = $_.FullName.Substring($root.Length + 1).Replace([char]92, [char]47)',
    '  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null',
    '}',
    '$zip.Dispose()',
  ].join('; ');
  execSync(`powershell -NoProfile -Command "${psScript.replace(/"/g, '\\"')}"`, { stdio: 'inherit' });
} else {
  execSync(`cd "${EXT_DIR}" && zip -r "${zipPath}" . -x "README.md"`, { stdio: 'inherit' });
}

const stat = fs.statSync(zipPath);
console.log(`Packaged ${zipName} (${(stat.size / 1024).toFixed(1)} KB) -> ${zipPath}`);
