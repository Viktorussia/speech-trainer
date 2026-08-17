import { existsSync, readdirSync, renameSync, statSync, unlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = path.join(rootDir, "src", "assets");
const deleteOriginals = process.argv.includes("--delete-originals");

function toPosix(filePath) {
  return filePath.split(path.sep).join("/");
}

function listPngFiles(dirPath) {
  if (!existsSync(dirPath)) return [];

  return readdirSync(dirPath, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      return listPngFiles(fullPath);
    }

    return path.extname(entry.name).toLowerCase() === ".png" ? [fullPath] : [];
  });
}

const pngFiles = listPngFiles(assetsDir);
let totalBefore = 0;
let totalAfter = 0;

for (const pngPath of pngFiles) {
  const webpPath = pngPath.replace(/\.png$/i, ".webp");
  const before = statSync(pngPath).size;

  await sharp(pngPath)
    .resize({
      width: 640,
      height: 640,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toFile(webpPath);

  const after = statSync(webpPath).size;
  totalBefore += before;
  totalAfter += after;

  if (deleteOriginals) {
    unlinkSync(pngPath);
  }
}

const saved = totalBefore - totalAfter;
const percent = totalBefore > 0 ? Math.round((saved / totalBefore) * 100) : 0;

console.log(
  `Optimized ${pngFiles.length} PNG files: ${toPosix(path.relative(rootDir, assetsDir))} ` +
    `${Math.round(totalBefore / 1024)} KB -> ${Math.round(totalAfter / 1024)} KB (${percent}% saved).`
);

const faviconPath = path.join(rootDir, "public", "favicon.png");

if (existsSync(faviconPath)) {
  const faviconBefore = statSync(faviconPath).size;

  if (faviconBefore > 100 * 1024) {
    const optimizedFaviconPath = path.join(rootDir, "public", "favicon.optimized.png");

    await sharp(faviconPath)
      .resize({
        width: 512,
        height: 512,
        fit: "inside",
        withoutEnlargement: true,
      })
      .png({ compressionLevel: 9, palette: true, quality: 90 })
      .toFile(optimizedFaviconPath);

    unlinkSync(faviconPath);
    renameSync(optimizedFaviconPath, faviconPath);

    const faviconAfter = statSync(faviconPath).size;
    const faviconPercent = Math.round(((faviconBefore - faviconAfter) / faviconBefore) * 100);

    console.log(
      `Optimized public/favicon.png: ${Math.round(faviconBefore / 1024)} KB -> ` +
        `${Math.round(faviconAfter / 1024)} KB (${faviconPercent}% saved).`
    );
  } else {
    console.log(`Skipped public/favicon.png: already optimized (${Math.round(faviconBefore / 1024)} KB).`);
  }
}
