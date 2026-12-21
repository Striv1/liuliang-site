// 一次跑完全部回归测试。用法：
//   node scripts/test/run-all.mjs                       测本机预览（先在项目根目录 python3 -m http.server 8961）
//   node scripts/test/run-all.mjs https://liuliang.xin/ 测线上
// 每个测试打印它看到的结果，没有自动判对错：发布前后各跑一次，对照着看有没有变。截图在 /tmp/liuliang-shots
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const dir = dirname(fileURLToPath(import.meta.url));
const url = process.argv[2] || "http://127.0.0.1:8961/";
const only = process.argv[3];
for (const f of readdirSync(dir).filter((f) => f.endsWith(".mjs") && !["browser.mjs", "run-all.mjs"].includes(f)).sort()) {
  if (only && !f.includes(only)) continue;
  console.log(`\n== ${f.replace(".mjs", "")}`);
  try {
    const out = execFileSync("node", [join(dir, f), url], { encoding: "utf8", timeout: 200000 });
    console.log(out.split("\n").filter((l) => l && !l.includes(" EXC ")).join("\n"));
  } catch (e) {
    console.log("失败：", (e.stdout || "") + (e.stderr || e.message));
  }
}
