import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const screenshotsDir = path.join(rootDir, "portfolio", "screenshots");
const desktopPath = path.join(screenshotsDir, "00-cover-aphasia-trainer.png");
const mobilePath = path.join(screenshotsDir, "06-mobile-home.png");
const responsivePath = path.join(screenshotsDir, "08-responsive-showcase.png");
const ogCoverPath = path.join(rootDir, "public", "og-cover.jpg");

for (const requiredPath of [desktopPath, mobilePath]) {
  if (!existsSync(requiredPath)) {
    throw new Error(`Required screenshot is missing: ${path.relative(rootDir, requiredPath)}`);
  }
}

const desktopPreview = await sharp(desktopPath)
  .resize({ width: 900, height: 563, fit: "cover", position: "top" })
  .png()
  .toBuffer();

const mobilePreview = await sharp(mobilePath)
  .resize({ width: 280, height: 606, fit: "cover", position: "top" })
  .png()
  .toBuffer();

const responsiveBackground = Buffer.from(`
  <svg width="1440" height="900" viewBox="0 0 1440 900" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f8fbff" />
        <stop offset="1" stop-color="#eef4ff" />
      </linearGradient>
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#2563eb" flood-opacity="0.12" />
      </filter>
    </defs>
    <rect width="1440" height="900" fill="url(#background)" />
    <circle cx="1260" cy="80" r="220" fill="#dcfce7" opacity="0.55" />
    <circle cx="120" cy="850" r="260" fill="#dbeafe" opacity="0.7" />
    <text x="64" y="68" fill="#087c2b" font-family="Arial, sans-serif" font-size="18" font-weight="700">АДАПТИВНОСТЬ</text>
    <text x="64" y="126" fill="#34216f" font-family="Arial, sans-serif" font-size="50" font-weight="800">Один тренажёр — разные экраны</text>
    <text x="64" y="166" fill="#64748b" font-family="Arial, sans-serif" font-size="22" font-weight="600">Интерфейс сохраняет понятную структуру на компьютере и смартфоне</text>
    <rect x="42" y="196" width="940" height="603" rx="28" fill="#ffffff" filter="url(#shadow)" />
    <rect x="1058" y="134" width="324" height="678" rx="42" fill="#ffffff" filter="url(#shadow)" />
    <text x="64" y="840" fill="#64748b" font-family="Arial, sans-serif" font-size="16" font-weight="700">DESKTOP · 1440 PX</text>
    <text x="1090" y="850" fill="#64748b" font-family="Arial, sans-serif" font-size="16" font-weight="700">MOBILE · 390 PX</text>
  </svg>
`);

await sharp({
  create: {
    width: 1440,
    height: 900,
    channels: 4,
    background: "#f8fbff",
  },
})
  .composite([
    { input: responsiveBackground, left: 0, top: 0 },
    { input: desktopPreview, left: 62, top: 216 },
    { input: mobilePreview, left: 1080, top: 165 },
  ])
  .png({ compressionLevel: 9 })
  .toFile(responsivePath);

await sharp(desktopPath)
  .resize({ width: 1200, height: 630, fit: "cover", position: "top" })
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(ogCoverPath);

console.log(`Created ${path.relative(rootDir, responsivePath)}`);
console.log(`Created ${path.relative(rootDir, ogCoverPath)}`);
