// 部署时把 site-content.js 里的内容预渲染进 index.html / en.html。
// 搜索引擎、微信/飞书的链接预览、不跑脚本的环境都能读到正文；
// 浏览器里 app.js 会整体替换 #root，访客看到的页面不变。
// 用法：node scripts/prerender.mjs <构建目录>
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const dir = process.argv[2];
if (!dir) throw new Error("usage: node scripts/prerender.mjs <build-dir>");

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(dir, "assets/js/site-content.js"), "utf8"), sandbox);
const site = sandbox.window.SITE;
const BASE = "https://liuliang.xin/";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// JSON-LD 放在 <script> 里，防止内容里出现 </script>
const json = (o) => JSON.stringify(o, null, 2).replace(/</g, "\\u003c");

const render = (lang) => {
  const t = site[lang];
  const zh = lang === "zh";
  const L = zh
    ? { projects: "项目", cv: "履历", contact: "联系", demo: "演示" }
    : { projects: "Projects", cv: "Résumé", contact: "Contact", demo: "Demo" };
  const bio = t.bio.split("\n").map(esc).join(zh ? "" : " ");
  const projects = site.projects.map((p) => {
    const x = p[lang];
    const credit = x.credit ? (zh ? `（${esc(x.credit)}）` : ` (${esc(x.credit)})`) : "";
    return `<li><strong>${esc(x.name)}</strong>${credit}${zh ? "：" : ": "}${esc(x.thought)}</li>`;
  }).join("\n        ");
  const jobs = t.cv.jobs.map((j) =>
    `<li>${esc(j.time)} · ${esc(j.org)}${j.sub ? ` · ${esc(j.sub)}` : ""} · ${esc(j.role)}<br>${esc(j.note)}</li>`).join("\n        ");
  const demo = site.demo[lang];

  const html = `<div class="prerender">
      <h1>${esc(t.name)}</h1>
      <p>${esc(t.cv.role)}</p>
      <p>${bio}</p>
      <h2>${L.projects}</h2>
      <ul>
        ${projects}
        <li><a href="${esc(demo.page)}">${esc(demo.title)} · ${L.demo}</a></li>
      </ul>
      <h2>${L.cv}</h2>
      <p>${esc(t.cv.summary)}</p>
      <ul>
        ${jobs}
      </ul>
      <p>${esc(t.cv.school)}</p>
      <h2>${L.contact}</h2>
      <p><a href="mailto:${esc(site.email)}">${esc(site.email)}</a> · <a href="${esc(site.github.url)}">GitHub</a> · <a href="${esc(site.x.url)}">X</a></p>
    </div>`;

  const current = t.cv.jobs[0];
  const ld = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.zh.name,
    alternateName: "Liu Liang",
    url: BASE,
    image: BASE + "assets/images/brand/avatar.webp",
    jobTitle: t.cv.role,
    description: t.cv.summary,
    email: "mailto:" + site.email,
    worksFor: { "@type": "Organization", name: current.org },
    alumniOf: { "@type": "CollegeOrUniversity", name: zh ? "东北师范大学" : "Northeast Normal University" },
    knowsAbout: t.cv.skills,
    sameAs: [site.github.url, site.x.url],
  };
  return { html, ld: `<script type="application/ld+json">\n${json(ld)}\n</script>` };
};

for (const [file, lang] of [["index.html", "zh"], ["en.html", "en"]]) {
  const p = path.join(dir, file);
  let s = fs.readFileSync(p, "utf8");
  const { html, ld } = render(lang);
  const root = '<div id="root">';
  if (!s.includes(root) || !s.includes("</head>")) throw new Error(`${file}: 找不到插入位置`);
  s = s.replace(root, `${root}\n    ${html}`).replace("</head>", `  ${ld}\n</head>`);
  fs.writeFileSync(p, s);
  console.log(`prerendered ${file}`);
}
