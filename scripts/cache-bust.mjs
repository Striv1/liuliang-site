// 发布时把 ?v= 换成文件内容的哈希。
// 用法：node scripts/cache-bust.mjs <构建目录>
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname, normalize } from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("usage: node scripts/cache-bust.mjs <build-dir>");
const REF = /((?:\.\.?\/|\/)?(?:[\w-]+\/)*[\w.-]+\.(?:css|js|svg|webp|jpg|png|woff2|m3u8|mp4))\?v=[\w.-]+/g;
const cache = new Map();
const hashOf = (rel) => {
  if (!cache.has(rel)) {
    const f = join(dir, rel);
    cache.set(rel, existsSync(f) && statSync(f).isFile() ? createHash("md5").update(readFileSync(f)).digest("hex").slice(0, 8) : null);
  }
  return cache.get(rel);
};
// 换算成构建目录里的相对路径
const resolve = (file, path) => {
  if (path.startsWith("/")) return path.slice(1);
  if (path.startsWith("assets/")) return path;
  return normalize(relative(dir, join(dirname(file), path)));
};
const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? (n === "videos" ? [] : walk(p)) : [p];
});
let files = 0, refs = 0;
const missing = new Set();
// 先 CSS / JS，后 HTML：哈希要按改好的内容算
const all = walk(dir).filter((f) => /\.(html|js|css)$/.test(f)).sort((a, b) => (a.endsWith(".html") ? 1 : 0) - (b.endsWith(".html") ? 1 : 0));
for (const f of all) {
  const src = readFileSync(f, "utf8");
  const out = src.replace(REF, (m, path, at) => {
    if (/https?:\/\/[^\s"'`]*$/.test(src.slice(Math.max(0, at - 200), at))) return m; // 完整网址不管
    const h = hashOf(resolve(f, path));
    if (!h) { missing.add(path); return m; }
    refs++;
    return `${path}?v=${h}`;
  });
  if (out !== src) { writeFileSync(f, out); files++; }
}
console.log(`cache-bust: ${files} files, ${refs} refs` + (missing.size ? `; not found: ${[...missing].join(", ")}` : ""));
