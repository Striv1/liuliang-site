// 深浅色开关
(() => {
  const root = document.documentElement;
  const en = root.dataset.lang === "en";
  const button = document.querySelector(".n-theme");
  const bar = document.querySelector('meta[name="theme-color"]');
  const sync = () => {
    const dark = root.dataset.theme === "dark";
    if (bar) bar.content = getComputedStyle(document.body).backgroundColor;
    if (button) button.setAttribute("aria-label", en ? `Switch to ${dark ? "light" : "dark"} mode` : dark ? "切换为浅色" : "切换为深色");
  };
  if (button) {
    button.addEventListener("click", () => {
      if (window.SITE_THEME) window.SITE_THEME.set(root.dataset.theme === "dark" ? "light" : "dark");
    });
  }
  window.addEventListener("themechange", sync);
  sync();
})();

// 列表排序，写进 ?sort=
(() => {
  const list = document.querySelector(".n-list");
  const sort = document.querySelector(".n-sort");
  if (!list || !sort) return;
  const en = document.documentElement.dataset.lang === "en";
  const newest = [...list.children];
  let oldFirst = new URLSearchParams(location.search).get("sort") === "old";

  const render = () => {
    const order = en ? (oldFirst ? "Oldest first" : "Newest first") : oldFirst ? "最早在前" : "最新在前";
    list.append(...(oldFirst ? [...newest].reverse() : newest));
    sort.classList.toggle("is-old", oldFirst);
    sort.title = order;
    sort.setAttribute("aria-label", en ? `Sort: ${order.toLowerCase()}. Click to switch` : `排序：${order}，点击切换`);
  };
  sort.addEventListener("click", () => {
    oldFirst = !oldFirst;
    render();
    const url = new URL(location.href);
    if (oldFirst) url.searchParams.set("sort", "old"); else url.searchParams.delete("sort");
    history.replaceState(history.state, "", url);
  });
  sort.hidden = false;
  render();
})();

// 中文长标题按标点分段，折行落在标点后
if (document.documentElement.dataset.lang === "zh") {
  document.querySelectorAll(".n-pager a > span").forEach((title) => {
    const parts = title.children.length ? null : title.textContent.match(/[^，：]+[，：]?/g);
    if (!parts || parts.length < 2) return;
    title.replaceChildren(...parts.map((part) => Object.assign(document.createElement("span"), { className: "n-nb", textContent: part })));
  });
}

// iPhone 要有触摸监听，:active 才生效
document.addEventListener("touchstart", () => {}, { passive: true });

// 切换语言不多记历史
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest("a.n-lang");
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const keep = document.querySelector(".n-body") && /^#s\d+$/.test(location.hash) && !new URL(a.href).hash;
  const to = new URL(a.href);
  const sort = new URLSearchParams(location.search).get("sort");
  if (sort && !to.search && document.querySelector(".n-rows")) to.searchParams.set("sort", sort);
  location.replace(to.href + (keep ? location.hash : ""));
});

// 顶栏贴住后显示细线
(() => {
  const bar = document.querySelector(".n-top");
  if (!bar) return;
  const page = bar.parentElement;
  let start = 0, queued = false;
  const measure = () => {
    start = page.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(page).paddingTop) + parseFloat(getComputedStyle(bar).marginTop);
  };
  const update = () => { queued = false; bar.classList.toggle("is-stuck", scrollY > start + 1); };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", () => { measure(); update(); });
  measure();
  update();
})();

// 记住列表的网址和滚动位置，回去时恢复
(() => {
  const en = document.documentElement.dataset.lang === "en";
  const home = en ? "/notes/en/" : "/notes/";
  const key = "n-list-" + (en ? "en" : "zh");
  let mem = null;
  try { mem = JSON.parse(sessionStorage.getItem(key) || "null"); } catch (_) {}
  const bare = (p) => p.replace(/index\.html$/, "");
  if (document.querySelector(".n-list")) {
    if (mem && mem.back && mem.url === location.pathname + location.search) scrollTo(0, mem.y);
    addEventListener("pagehide", () => {
      try { sessionStorage.setItem(key, JSON.stringify({ url: location.pathname + location.search, y: Math.round(scrollY) })); } catch (_) {}
    });
    return;
  }
  const back = document.querySelector("a.n-back");
  if (!back || bare(new URL(back.href).pathname) !== home) return;
  if (mem && bare(mem.url.split("?")[0]) === home) back.href = mem.url;
  back.addEventListener("click", (e) => {
    if (e.defaultPrevented || !mem) return;
    try { sessionStorage.setItem(key, JSON.stringify({ ...mem, back: true })); } catch (_) {}
  });
})();

// 目录：从小节标题生成，三节以下不显示
(() => {
  const body = document.querySelector(".n-body");
  const bar = document.querySelector(".n-top");
  if (!body || !bar) return;
  const heads = [...body.querySelectorAll("h2, h3")];
  const secs = heads.filter((h) => h.tagName === "H2");
  if (secs.length < 3) return;
  const en = document.documentElement.dataset.lang === "en";
  const label = en ? "Contents" : "目录";
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // 给没写 id 的标题补一个
  let n2 = 0, n3 = 0;
  heads.forEach((h) => {
    if (h.tagName === "H2") { n2 += 1; n3 = 0; } else n3 += 1;
    if (h.id) return;
    let id = h.tagName === "H2" ? "s" + pad(n2) : `s${pad(n2)}-${n3}`;
    while (document.getElementById(id)) id += "x";
    h.id = id;
  });
  const title = (h) => h.textContent.trim();
  const sub = (h) => (h.tagName === "H3" ? ' class="is-sub"' : "");

  const rail = document.createElement("nav");
  rail.className = "n-rail";
  rail.setAttribute("aria-label", label);
  rail.innerHTML =
    `<ol class="n-rail__card" aria-hidden="true">${heads.map((h) => `<li><a href="#${esc(h.id)}"${sub(h)} tabindex="-1">${esc(title(h))}</a></li>`).join("")}</ol>` +
    `<ol class="n-rail__dashes">${heads.map((h) => `<li><a href="#${esc(h.id)}"${sub(h)} aria-label="${esc(title(h))}"></a></li>`).join("")}</ol>`;
  const top = document.querySelector(".note .n-top");
  if (top) top.after(rail); else document.querySelector(".note").append(rail);

  let list = "<ol>", inSub = false;
  heads.forEach((h, i) => {
    const a = `<a href="#${esc(h.id)}">${esc(title(h))}</a>`;
    if (h.tagName === "H2") {
      if (inSub) { list += "</ol>"; inSub = false; }
      if (i) list += "</li>";
      list += "<li>" + a;
    } else {
      if (!inSub) { list += "<ol>"; inSub = true; }
      list += "<li>" + a + "</li>";
    }
  });
  list += (inSub ? "</ol>" : "") + "</li></ol>";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "n-lang n-tocbtn";
  btn.textContent = label;
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "n-tocpop");
  const tools = bar.querySelector(".n-tools");
  if (tools) tools.prepend(btn);
  const pop = document.createElement("nav");
  pop.className = "n-tocpop";
  pop.id = "n-tocpop";
  pop.setAttribute("aria-label", label);
  pop.hidden = true;
  pop.innerHTML = list;
  bar.after(pop);

  let watcher = null;
  const place = () => { pop.style.top = Math.max(0, Math.round(bar.getBoundingClientRect().bottom)) + "px"; };
  const onKey = (e) => { if (e.key === "Escape") { close(); btn.focus(); } };
  const onDown = (e) => { if (!pop.contains(e.target) && !btn.contains(e.target)) close(); };
  const open = () => {
    place();
    pop.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    if (btn.matches(":focus-visible")) (pop.querySelector("a[aria-current]") || pop.querySelector("a"))?.focus({ preventScroll: true });
    addEventListener("scroll", place, { passive: true });
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown, true);
    // 安卓返回键先关目录
    if ("CloseWatcher" in window) {
      try { watcher = new CloseWatcher(); watcher.onclose = () => { watcher = null; close(); }; } catch (_) { watcher = null; }
    }
  };
  function close() {
    if (pop.hidden) return;
    pop.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    removeEventListener("scroll", place);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("pointerdown", onDown, true);
    if (watcher) { const w = watcher; watcher = null; w.destroy(); }
  }
  btn.addEventListener("click", () => (pop.hidden ? open() : close()));
  const wide = matchMedia("(min-width: 1000px)");
  wide.addEventListener && wide.addEventListener("change", close);

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest(".n-rail a, .n-tocpop a");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    close();
    target.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
    history.replaceState(history.state, "", a.hash);
    pinned = target;
    pick();
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });

  // 当前读到哪一节
  const links = new Map(heads.map((h) => [h, [...document.querySelectorAll(`.n-rail a[href="#${CSS.escape(h.id)}"], .n-tocpop a[href="#${CSS.escape(h.id)}"]`)]]));
  const end = document.querySelector(".note > footer") || body;
  // 刚点的那一节先算当前，直到再次滚动
  let cur = null, pinned = null;
  const pick = () => {
    const line = innerHeight * 0.3;
    let on = null;
    for (const h of heads) { if (h.getBoundingClientRect().top <= line) on = h; else break; }
    const last = heads[heads.length - 1];
    if (end.getBoundingClientRect().bottom <= innerHeight + 1 && last.getBoundingClientRect().top < innerHeight) on = last;
    if (pinned) { const r = pinned.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) pinned = null; else on = pinned; }
    if (on === cur) return;
    if (cur) links.get(cur).forEach((a) => a.removeAttribute("aria-current"));
    if (on) links.get(on).forEach((a) => a.setAttribute("aria-current", "true"));
    cur = on;
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(pick, { rootMargin: "100000px 0px -70% 0px" });
    heads.forEach((h) => io.observe(h));
    new IntersectionObserver(pick, { threshold: [0, 1] }).observe(end);
  }
  const unpin = () => { if (pinned) { pinned = null; pick(); } };
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((t) => addEventListener(t, unpin, { passive: true }));
  addEventListener("resize", pick);
  pick();
})();

// 图滚到眼前才出现；没有脚本时直接完整显示
(() => {
  const figs = [...document.querySelectorAll(".n-body .n-fig")];
  const bars = figs.map((f) => f.querySelector(".n-bars__in")).filter(Boolean);

  let kind = "";
  const clear = () => bars.forEach((b) => { b.classList.remove("is-pick"); [...b.children].forEach((r) => r.classList.remove("is-on")); });
  bars.forEach((b) => {
    b.addEventListener("click", (e) => {
      if (kind === "mouse") return;
      const row = e.target.closest(".n-bars__in > div");
      if (!row || row.parentElement !== b) return;
      const again = row.classList.contains("is-on");
      clear();
      if (!again) { b.classList.add("is-pick"); row.classList.add("is-on"); }
    });
  });
  if (bars.length) document.addEventListener("pointerdown", (e) => { kind = e.pointerType; if (!bars.some((b) => b.contains(e.target))) clear(); }, { passive: true });

  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const parts = (f) => {
    if (f.querySelector(".n-lanes__in")) return f.querySelectorAll(".n-lanes__in > div > span, .n-lanes i");
    if (f.querySelector(".n-flow__in")) return f.querySelectorAll(".n-flow__row > *");
    if (f.querySelector(".n-fig__grid")) return f.querySelectorAll(".n-fig__grid > *");
    if (f.querySelector(".sl-type")) return f.querySelectorAll(".sl-type p");
    if (f.querySelector(".sl-pair")) return f.querySelectorAll(".sl-pair > div");
    if (f.querySelector(".sl-pile")) return f.querySelectorAll(".sl-pile > *");
    return [];
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("is-in");
    io.unobserve(e.target);
  }), { threshold: 0.35 });
  figs.forEach((f) => {
    const rows = f.querySelector(".n-bars__in");
    if (rows) {
      const list = [...rows.children].filter((r) => r.tagName === "DIV");
      list.forEach((r, i) => r.style.setProperty("--n-i", i));
      f.style.setProperty("--n-n", list.length);
    } else {
      const items = [...parts(f)];
      if (!items.length) return;
      const at = new Map(items.map((el) => { const r = el.getBoundingClientRect(); return [el, [Math.round(r.top), Math.round(r.left)]]; }));
      items.sort((a, b) => at.get(a)[0] - at.get(b)[0] || at.get(a)[1] - at.get(b)[1]);
      items.forEach((el, i) => { el.classList.add("n-a"); el.style.setProperty("--n-i", i); });
    }
    f.classList.add("is-armed");
    io.observe(f);
  });
})();
