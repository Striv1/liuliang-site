// 生成首页项目图标，浅色、深色两套。
// 不用 SVG 模糊滤镜：iPhone Safari 会画糊。
// 用法：node scripts/gen-project-icons.mjs [outdir]
import { mkdirSync, writeFileSync } from "node:fs";
const out = process.argv[2] || "assets/images/projects/icons";
mkdirSync(`${out}/dark`, { recursive: true });

// 24×24 网格：d 深、f 主色、l 浅、w 白
const G = {
  // 本体中心
  harness: ({ f, l, d }) => `<path d="M12 8.8v3.4M6 15v-2.8h12V15" fill="none" stroke="${d}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><rect x="7.4" y="2.2" width="9.2" height="7.2" rx="2.1" fill="${f}"/><rect x="1.8" y="14.4" width="8.4" height="7.2" rx="2.1" fill="${l}"/><rect x="13.8" y="14.4" width="8.4" height="7.2" rx="2.1" fill="${l}"/>`,
  // 本体助手
  protege: ({ f, w }) => `<path d="M5.4 3.2h13.2a2.9 2.9 0 0 1 2.9 2.9v8.7a2.9 2.9 0 0 1-2.9 2.9h-7l-4.5 3.7c-.55.45-1.3.06-1.3-.64v-3.06H5.4a2.9 2.9 0 0 1-2.9-2.9V6.1a2.9 2.9 0 0 1 2.9-2.9z" fill="${f}"/><path d="M12 7.3 8.7 12.6h6.6z" fill="none" stroke="${w}" stroke-width="1.25" stroke-linejoin="round" opacity=".9"/><circle cx="12" cy="7.3" r="1.75" fill="${w}"/><circle cx="8.7" cy="12.6" r="1.75" fill="${w}"/><circle cx="15.3" cy="12.6" r="1.75" fill="${w}"/>`,
  // 分析助手
  analyst: ({ f, d, w }) => `<rect x="2.4" y="3.2" width="15.6" height="14.6" rx="2.8" fill="${f}"/><rect x="5.4" y="10.2" width="2.2" height="4.8" rx="1" fill="${w}"/><rect x="9.2" y="6.6" width="2.2" height="8.4" rx="1" fill="${w}"/><rect x="13" y="9" width="2.2" height="6" rx="1" fill="${w}" opacity=".85"/><path d="m19.3 19.3 2.4 2.4" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/><circle cx="16.6" cy="16.6" r="3.7" fill="${w}" stroke="${d}" stroke-width="2"/>`,
  // 运营台
  ops: ({ f, l, d }) => `<path d="M12 11.6 21.3 16.3 12 21 2.7 16.3z" fill="${d}"/><path d="M12 7.6 21.3 12.3 12 17 2.7 12.3z" fill="${f}"/><path d="M12 3 21.3 7.7 12 12.4 2.7 7.7z" fill="${l}"/>`,
  // 演示
  media: ({ f, l, w }) => `<rect x="6" y="2.8" width="15.6" height="11.2" rx="2.4" fill="${l}"/><rect x="2.4" y="6.6" width="16.4" height="12" rx="2.6" fill="${f}"/><path d="M9 9.9v5.4l4.6-2.7z" fill="${w}" stroke="${w}" stroke-width="1" stroke-linejoin="round"/>`,
};
// 每个项目一个颜色：[浅, 主色渐变起, 主色渐变止, 深]
const COLOR = {
  harness: ["#7FA8FF", "#5B95FF", "#2B5DEB", "#3A6CF0"],
  protege: ["#C9B8FF", "#9F80FF", "#6740EA", "#5A34D6"],
  analyst: ["#8BE4AE", "#36D47D", "#12A150", "#0E8A43"],
  ops: ["#FFD966", "#FFC93D", "#F59E0B", "#E07800"],
  media: ["#FFA59B", "#FF6E61", "#E5392C", "#C62828"],
};

// 超椭圆圆角
const squircle = (r) => {
  const p = [];
  for (let i = 0; i < 180; i++) {
    const t = (i / 180) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
    p.push(`${(50 + 50 * r * Math.sign(c) * Math.abs(c) ** 0.4).toFixed(2)} ${(50 + 50 * r * Math.sign(s) * Math.abs(s) ** 0.4).toFixed(2)}`);
  }
  return `M${p.join("L")}Z`;
};
const SQ = squircle(1), RIM = squircle(0.984);
const THEMES = {
  light: { dir: out, top: "#ffffff", bot: "#f4f5f7", rim: [1, 0.15], shadow: 0.1, soft: "8c" },
  dark: { dir: `${out}/dark`, top: "#38383c", bot: "#28282b", rim: [0.28, 0.03], shadow: 0.35, soft: "a6" },
};
for (const t of Object.values(THEMES)) {
  for (const [k, draw] of Object.entries(G)) {
    const [l, a, b, d] = COLOR[k];
    writeFileSync(`${t.dir}/${k}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${t.top}"/><stop offset="1" stop-color="${t.bot}"/></linearGradient><linearGradient id="c" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="g" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="${t.rim[0]}"/><stop offset=".45" stop-color="#fff" stop-opacity="${t.rim[1]}"/><stop offset="1" stop-color="#fff" stop-opacity="${t.rim[1] / 2}"/></linearGradient></defs><path d="${SQ}" fill="url(#t)"/><path d="${RIM}" fill="none" stroke="url(#r)" stroke-width="1.6"/><g transform="translate(22 22) scale(2.333)" opacity="${t.shadow}">${draw({ f: "#000", l: "#000", d: "#000", w: "none" }).replace(/opacity="[^"]*"/g, "")}</g><g transform="translate(22 21.4) scale(2.333)">${draw({ f: "url(#c)", l, d, w: "#fff" })}${draw({ f: "url(#g)", l: "url(#g)", d: "none", w: "none" }).replace(/<path d="M12 8.8[^>]*>|<path d="m19.3[^>]*>/g, "")}</g></svg>\n`);
  }
}
