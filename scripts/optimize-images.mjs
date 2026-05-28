import { existsSync, readdirSync, statSync, unlinkSync } from "node:fs";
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
