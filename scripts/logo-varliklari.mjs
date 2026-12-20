// Klinik logosundan site varlıklarını üretir: node scripts/logo-varliklari.mjs
// Kaynak: assets/logo-kaynak.webp (beyaz zeminli). Dış beyaz zemin kenarlardan doldurularak saydamlaştırılır;
// logonun içindeki beyaz daire korunur.
import sharp from 'sharp';

const SRC = 'assets/logo-kaynak.webp';
const BG = '#22170f';
const CREAM = '#fbf4e4';

async function transparentLogo() {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const minCh = (i) => Math.min(data[i], data[i + 1], data[i + 2]);
  const LIGHT = 200; // bu değerin üstündeki açık pikseller zemin sayılır
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const p = stack.pop();
    if (seen[p]) continue;
    const i = p * 4;
    if (minCh(i) < LIGHT) continue;
    seen[p] = 1;
    // Kenar yumuşatma: tam beyaz tamamen saydam, açık tonlar kısmen.
    data[i + 3] = Math.round(255 * Math.min(1, Math.max(0, (255 - minCh(i)) / (255 - LIGHT))) * 0.6);
    const x = p % w, y = (p / w) | 0;
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - w);
    if (y < h - 1) stack.push(p + w);
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

const full = await sharp(await transparentLogo()).trim().png().toBuffer();
const meta = await sharp(full).metadata();
// Amblem: yazıların üstündeki daire + artı (yazı bloğu görselin alt ~%22'si).
// "Veteriner" yazısının üst ucu dairenin alt hizasına girdiği için sol alt köşe ayrıca silinir.
const markH = Math.round(meta.height * 0.78);
const eraser = Buffer.from(`<svg width="${meta.width}" height="${markH}"><rect width="${meta.width}" height="${markH}" fill="#fff"/><rect x="0" y="${Math.round(markH * 0.9)}" width="${Math.round(meta.width * 0.42)}" height="${markH}" fill="#000"/></svg>`);
const mask = await sharp(eraser).extractChannel(0).toColourspace('b-w').png().toBuffer();
const mark = await sharp(await sharp(full).extract({ left: 0, top: 0, width: meta.width, height: markH }).png().toBuffer())
  .composite([{ input: await sharp(mask).toColourspace('b-w').joinChannel(mask).png().toBuffer(), blend: 'dest-in' }])
  .png().toBuffer().then((b) => sharp(b).trim().png().toBuffer());

await sharp(full).resize({ width: 640 }).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile('public/brand/logo.png');
await sharp(mark).resize({ width: 192 }).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile('public/brand/logo-amblem.png');
// Tarayıcı simgesi (kare, saydam) ve Apple simgesi (krem zemin, iOS saydamlığı desteklemez).
const square = (size, bg) => sharp(mark).resize(size, size, { fit: 'contain', background: bg ?? { r: 0, g: 0, b: 0, alpha: 0 } });
await square(512).png({ palette: true, quality: 90 }).toFile('src/app/icon.png');
await sharp({ create: { width: 180, height: 180, channels: 4, background: CREAM } })
  .composite([{ input: await square(150).png().toBuffer(), gravity: 'center' }]).png().toFile('src/app/apple-icon.png');

// Paylaşım görseli 1200×630: koyu zemin, ortada krem kart üstünde tam logo.
const card = await sharp({ create: { width: 520, height: 520, channels: 4, background: CREAM } })
  .composite([{ input: await sharp(full).resize(440, 440, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(), gravity: 'center' }])
  .png().toBuffer();
const rounded = Buffer.from('<svg width="520" height="520"><rect width="520" height="520" rx="48" ry="48"/></svg>');
const roundedCard = await sharp(card).composite([{ input: rounded, blend: 'dest-in' }]).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: BG } })
  .composite([{ input: roundedCard, gravity: 'center' }])
  .jpeg({ quality: 88, mozjpeg: true }).toFile('public/og.jpg');

console.log('logo', meta.width + 'x' + meta.height, 'tamam');
