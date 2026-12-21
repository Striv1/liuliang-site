// 加载样式前定好主题，避免闪烁
(() => {
  const root = document.documentElement;
  let saved;
  try { saved = localStorage.getItem("liuliang-theme"); } catch {}
  // 地址栏颜色跟着主题
  const bar = document.createElement("meta");
  bar.name = "theme-color";
  document.head.append(bar);
  const syncBar = () => {
    const b = document.body;
    const bg = b && getComputedStyle(b).backgroundColor;
    if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") bar.content = bg;
  };
  const apply = (theme) => {
    root.dataset.theme = theme;
    bar.content = theme === "dark" ? "#121212" : "#f8f8f8";
    syncBar();
    window.dispatchEvent(new Event("themechange"));
  };
  const system = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  const pick = () => saved === "dark" || saved === "light" ? saved : system && system.matches ? "dark" : "light";
  apply(pick());
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", syncBar, { once: true });
  addEventListener("load", syncBar, { once: true });
  // 跟随系统切换
  system?.addEventListener?.("change", () => { if (!saved) apply(pick()); });
  // 主题存到整个域名，play 站也读得到
  const share = (theme) => { if (/(^|\.)liuliang\.xin$/.test(location.hostname)) document.cookie = `liuliang-theme=${theme}; domain=liuliang.xin; path=/; max-age=31536000; SameSite=Lax; Secure`; };
  if (saved) share(saved);
  // 先藏起内容，最多 2.5 秒一定显示
  root.classList.add("is-loading");
  setTimeout(() => root.classList.remove("is-loading"), 2500);
  window.SITE_THEME = {
    set(theme) {
      saved = theme;
      try { localStorage.setItem("liuliang-theme", theme); } catch {}
      share(theme);
      apply(theme);
    },
  };
})();

// 微信安卓版：不让它放大文字
(() => {
  const keep = () => {
    try {
      window.WeixinJSBridge.invoke("setFontSizeCallback", { fontSize: 0 });
      window.WeixinJSBridge.on("menu:setfont", () => window.WeixinJSBridge.invoke("setFontSizeCallback", { fontSize: 0 }));
    } catch {}
  };
  if (window.WeixinJSBridge && typeof window.WeixinJSBridge.invoke === "function") keep();
  else document.addEventListener("WeixinJSBridgeReady", keep, false);
})();

// 微信里首页标题只显示名字
if (/MicroMessenger/i.test(navigator.userAgent) && /^\/(index\.html|en\.html)?$/.test(location.pathname)) {
  document.title = document.documentElement.lang.startsWith("en") ? "Liu Liang" : "刘梁";
}

// iPhone 微信：有后退历史就会出现底部工具栏，所以站内一律 replace
(() => {
  const wx = /MicroMessenger/i.test(navigator.userAgent) && /iPhone|iPad|iPod/i.test(navigator.userAgent);
  window.WX_IOS = wx;
  if (!wx) return;
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const u = new URL(a.href, location.href);
    if (!/^https?:$/.test(u.protocol) || !(u.origin === location.origin || /(^|\.)liuliang\.xin$/.test(u.hostname))) return;
    if (u.origin === location.origin && u.pathname === location.pathname && u.search === location.search && u.hash) return;
    e.preventDefault();
    location.replace(u.href);
  });
})();
