// 从本站来的直接后退，保留滚动位置；否则按链接跳
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest("a[data-back]");
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const bare = (p) => p.replace(/index\.html$/, "");
  try {
    const from = new URL(document.referrer), to = new URL(a.href);
    if (from.origin === location.origin && history.length > 1 && bare(from.pathname) === bare(to.pathname)) { e.preventDefault(); history.back(); }
  } catch (_) {}
});
