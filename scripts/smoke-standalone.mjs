#!/usr/bin/env node
// Standalone çıktısını gerçekten ayağa kaldırıp ana sayfayı doğrular.
// Kullanım: npm run build && node scripts/smoke-standalone.mjs
// Bağımlılık yok; Windows/Linux/macOS'ta çalışır.
import { spawn } from 'node:child_process';
import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const standalone = path.join(root, '.next', 'standalone');
const PORT = '3123';
const TIMEOUT_MS = 30_000;

function fail(msg) {
  console.error(`HATA: ${msg}`);
  process.exitCode = 1;
}

async function main() {
  if (!existsSync(path.join(standalone, 'server.js'))) {
    return fail('derleme bulunamadı (.next/standalone/server.js yok). Önce `npm run build` çalıştırın.');
  }

  // Standalone çıktısı public/ ve .next/static dosyalarını kendisi kopyalamaz.
  if (existsSync(path.join(root, 'public'))) {
    cpSync(path.join(root, 'public'), path.join(standalone, 'public'), { recursive: true });
  }
  if (existsSync(path.join(root, '.next', 'static'))) {
    cpSync(path.join(root, '.next', 'static'), path.join(standalone, '.next', 'static'), { recursive: true });
  }

  const child = spawn(process.execPath, ['server.js'], {
    cwd: standalone,
    env: { ...process.env, PORT, HOSTNAME: '127.0.0.1', NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));
  let exited = false;
  child.on('exit', () => (exited = true));

  const stop = () => {
    if (!exited) child.kill();
  };
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => {
      stop();
      process.exit(sig === 'SIGINT' ? 130 : 143);
    });
  }

  try {
    const url = `http://127.0.0.1:${PORT}/`;
    const deadline = Date.now() + TIMEOUT_MS;
    let res = null;
    while (Date.now() < deadline) {
      if (exited) return fail(`sunucu erken kapandı.\n${log}`);
      try {
        res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 300));
      }
    }
    if (!res) return fail(`sunucu ${TIMEOUT_MS / 1000} sn içinde yanıt vermedi.\n${log}`);
    const body = await res.text();
    if (res.status !== 200) return fail(`GET / durumu ${res.status} (beklenen 200).`);
    if (!body.includes('Hemen Ara')) return fail('Yanıtta "Hemen Ara" bulunamadı.');
    console.log('OK 200');
  } finally {
    stop();
  }
}

main().catch((e) => fail(String(e?.stack ?? e))).finally(() => {
  // Kapanmayan bir alt süreç/zamanlayıcı varsa takılı kalmayalım.
  setTimeout(() => process.exit(process.exitCode ?? 0), 200).unref();
});
