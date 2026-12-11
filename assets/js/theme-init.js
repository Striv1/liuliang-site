// 在样式加载前恢复主题，避免刷新或切换语言时闪回浅色。
(() => {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  let saved;
  try { saved = localStorage.getItem("liuliang-theme"); } catch {}
  let manual = saved === "dark" || saved === "light";
  // 手机浏览器的地址栏颜色跟着主题走
  const bar = document.createElement("meta");
  bar.name = "theme-color";
  document.head.append(bar);
  const apply = (theme) => {
    root.dataset.theme = theme;
    bar.content = theme === "dark" ? "#121212" : "#f8f8f8";
    window.dispatchEvent(new Event("themechange"));
  };
  apply(manual ? saved : system.matches ? "dark" : "light");
  // 首页先藏起内容，等 app.js 渲染完、字体到位后再整体淡入，避免换字体时卡片跳一下。
  // 万一脚本出错，最多 2.5 秒也一定显示出来。
  root.classList.add("is-loading");
  setTimeout(() => root.classList.remove("is-loading"), 2500);
  window.SITE_THEME = {
    set(theme) {
      manual = true;
      try { localStorage.setItem("liuliang-theme", theme); } catch {}
      apply(theme);
    },
  };
  system.addEventListener("change", () => {
    if (!manual) apply(system.matches ? "dark" : "light");
  });
})();
