// 根据 site-content.js 生成卡片。
(() => {
  const site = window.SITE;
  const lang = document.documentElement.dataset.lang;
  const t = site[lang];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const svgUrl = (svg) => "data:image/svg+xml," + encodeURIComponent(svg);

  const GLYPHS = {
    sun: '<circle cx="50" cy="56" r="20" fill="#fff"/><path d="M14 76h72" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
    wave: '<path d="M16 42c11-12 23-12 34 0s23 12 34 0M16 64c11-12 23-12 34 0s23 12 34 0" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>',
    tree: '<path d="M50 84V46M50 58 32 40M50 50l16-18" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="28" r="10" fill="#fff"/>',
    path: '<path d="M24 80c0-24 52-14 52-38 0-10-8-18-18-18" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 15"/><circle cx="24" cy="80" r="7" fill="#fff"/>',
    dot: '<circle cx="50" cy="50" r="24" fill="none" stroke="#fff" stroke-width="8"/><circle cx="50" cy="50" r="7" fill="#fff"/>',
  };

  const placeholderIcon = (p) => {
    const c = `rgb(${p.color})`;
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${c}"/><rect width="100" height="100" fill="#000" opacity=".12"/>${GLYPHS[p.glyph] || GLYPHS.dot}</svg>`);
  };

  const placeholderShot = (p, n) => {
    const c = `rgb(${p.color})`;
    const rows = [0, 1, 2].map((i) => `<rect x="30" y="${250 + i * 70}" width="180" height="52" rx="12" fill="#fff" opacity="${0.16 - i * 0.04}"/>`).join("");
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 519"><rect width="240" height="519" fill="#17171b"/><rect x="30" y="40" width="180" height="180" rx="24" fill="${c}"/><g transform="translate(70 80) scale(1)">${GLYPHS[p.glyph] || GLYPHS.dot}</g>${rows}<text x="120" y="490" fill="#8a8a90" font-family="-apple-system,'PingFang SC',sans-serif" font-size="20" text-anchor="middle">${esc(t.shotLabel)} ${n}</text></svg>`);
  };

  const iconOf = (p) => p.icon || placeholderIcon(p);
  const shotsOf = (p) => (p.shots.length ? p.shots : [1, 2, 3].map((n) => placeholderShot(p, n)));
  site.iconOf = iconOf;

  const external = 'target="_blank" rel="noopener noreferrer"';
  const xStats = site.x.following === undefined ? "" : `<span class="pop__stats"><span><b>${esc(site.x.following)}</b> ${esc(t.x.following)}</span><span><b>${esc(site.x.followers)}</b> ${esc(t.x.followers)}</span></span>`;

  const ICON_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z"/></svg>';
  const ICON_GITHUB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>';

  // X 认证蓝标
  const ICON_VERIFIED = '<svg class="pop__badge" viewBox="0 0 22 22" role="img" aria-label="Verified"><path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"/></svg>';
  const ICON_WECHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 3C5.36 3 2 5.8 2 9.25c0 1.97 1.1 3.72 2.8 4.87l-.6 2.38 2.75-1.45c.8.2 1.65.3 2.55.3h.6A5.6 5.6 0 0 1 10 14c0-3.3 3.13-5.97 7-5.97h.36C16.62 5.15 13.4 3 9.5 3z"/><path d="M22 14c0-2.76-2.69-5-6-5s-6 2.24-6 5 2.69 5 6 5c.7 0 1.37-.1 2-.28l2.3 1.23-.5-1.98C21.07 17.06 22 15.62 22 14z"/></svg>';

  const ICON_MAIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 8.2L4.5 7.6v2L12 15.2l7.5-5.6v-2z"/></svg>';

  const shownAlbums = (site.albums || []).filter((a) => a.photos.length);
  const demo = site.demo[lang];
  // 分隔线和右侧入口会让整排变宽，作品弹层随整排中心移动。
  const tail = (21 + 53) / 2;
  const projects = site.projects.map((p, i) => {
    const shift = ((site.projects.length - 1) / 2 - i) * 53 + tail; // 弹层对齐整排图标的中心
    const text = p[lang];
    const shots = shotsOf(p).map((src) => `<img src="${esc(src)}" alt="" width="800" height="500" loading="lazy">`).join("");
    // 点开是作品卡片；地址带 #work-1 这类时直接打开，方便单独发某个作品
    return `<a href="#work-${i + 1}" data-work="${i}" title="${esc(text.name)}" aria-haspopup="dialog" data-sfx>
      <img class="project-icon" src="${esc(iconOf(p))}" alt="${esc(text.name)}" width="45" height="45">
      <span class="project-label" aria-hidden="true">${esc(text.short || text.name)}</span>
      <span class="pop pop--shots" aria-hidden="true" style="--shift: ${shift}px">${shots}</span>
    </a>`;
  }).join("");

  const mediaEntry = `<span class="projects__rule" aria-hidden="true"></span>
    <a class="media-open" href="#media" aria-label="${esc(t.work.media)}" aria-haspopup="dialog" data-sfx>
      <span class="project-icon media-open__icon" aria-hidden="true"></span>
      <span class="project-label" aria-hidden="true">${esc(t.work.mediaShort)}</span>
      <span class="pop pop--label" aria-hidden="true"><b>${esc(t.work.media)}</b></span>
    </a>`;
  const albumLinks = shownAlbums.map((album, i) => `
    <a href="#photos-${i + 1}" data-sfx>
      <strong>${esc(album[lang].title)}</strong><span>${esc(t.work.count(album.photos.length))} →</span>
    </a>`).join("");

  const ICON_LETTER = '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1.2" y="2.6" width="9.6" height="6.8" rx="1"/><path d="M1.6 3.2 6 6.4l4.4-3.2"/></svg>';

  document.getElementById("root").innerHTML = `
    <div class="topbar">
      <button class="cv-open" type="button" aria-haspopup="dialog" data-sfx>${esc(t.cv.open)}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5h4l2.5 2.5v6.5h-6.5zM7 1.5V4h2.5M4.5 6.5h3M4.5 8.5h3"/></svg></button>
      <button class="cv-open mail-open" type="button" aria-haspopup="dialog" data-sfx>${esc(t.mail.open)}${ICON_LETTER}</button>
      <span class="prefs"><button class="theme-toggle" type="button" aria-label="${esc(t.darkMode)}" data-sfx><span class="clock__sky" aria-hidden="true"></span></button><a class="lang-switch" href="${t.switchTo.href}" title="${t.switchTo.title}" data-sfx>${t.switchTo.label}</a></span>
    </div>
    <button class="sound-toggle icon-button" type="button" aria-label="${esc(t.soundOff)}"></button>
    <p class="margin-note" aria-hidden="true"><svg viewBox="0 0 58 54"><path d="M4 50 C 10 30, 22 18, 50 8"/><path d="M38 5 L 51 7.5 L 45 19"/></svg>${esc(t.note)}</p>
    <main>
      <div class="shell">
        <div class="shell__inner">
          <article class="profile">
            <div class="cover" aria-hidden="true">
              <img class="cover__photo" src="assets/images/hero/cover.webp" alt="" width="1200" height="600" fetchpriority="high" decoding="async">
              <svg class="cover__cut" viewBox="0 0 212.75 27"><path d="M0,27 A11,11 0 0 0 10.53,19.18 A27,27 0 0 1 36.37,0 L176.37,0 A27,27 0 0 1 202.22,19.18 A11,11 0 0 0 212.75,27 Z"/></svg>
            </div>
            <nav class="socials" aria-label="${esc(t.socialsLabel)}">
              <a href="${esc(site.github.url)}" ${external} aria-label="GitHub" data-sfx>${ICON_GITHUB}
                <span class="pop pop--person">
                  <img class="pop__avatar" src="${esc(site.github.avatar)}" width="44" height="44" alt="">
                  <span class="pop__name">${esc(site.github.name)}</span>
                  <span class="pop__sub">@${esc(site.github.handle)}</span>
                  <span class="pop__sub">${esc(t.github.sub)}</span>
                </span>
              </a>
              <a href="${esc(site.x.url)}" ${external} aria-label="X" data-sfx>${ICON_X}
                <span class="pop pop--person pop--x">
                  <img class="pop__banner" src="${esc(site.x.banner)}" width="280" height="93" alt="">
                  <img class="pop__avatar" src="${esc(site.x.avatar)}" width="66" height="66" alt="">
                  <span class="pop__name">${esc(site.x.name)}${site.x.verified ? ICON_VERIFIED : ""}</span>
                  <span class="pop__sub">@${esc(site.x.handle)}</span>
                  <span class="pop__sub pop__line">${esc(site.x.bio)}</span>
                  ${xStats}
                </span>
              </a>
              <a href="#wechat" aria-label="${esc(t.wechat.label)}" aria-haspopup="dialog" data-wechat data-sfx>${ICON_WECHAT}
                <span class="pop pop--person pop--qr">
                  <img class="pop__qr" src="${esc(site.wechat.qr)}" width="150" height="150" alt="" loading="lazy">
                  <span class="pop__name">${esc(site.wechat.name)}</span>
                  <span class="pop__sub">${esc(t.wechat.sub)}</span>
                </span>
              </a>
              <a href="mailto:${esc(site.email)}" aria-label="Email" aria-haspopup="dialog" data-mail data-sfx>${ICON_MAIL}
                <span class="pop pop--person">
                  <img class="pop__avatar" src="${esc(site.x.avatar)}" width="44" height="44" alt="">
                  <span class="pop__name">${esc(site.email)}</span>
                  <span class="pop__sub">${esc(t.mailSub)}</span>
                </span>
              </a>
            </nav>
            <div class="intro">
              <h1>${esc(t.greeting)} <strong>${esc(t.name)}</strong></h1>
              <p class="bio">${t.bio.split("\n").map((part) => `<span>${esc(part)}</span>`).join(lang === "en" ? " " : "")}</p>
              <p class="proof-line"><a class="proof" href="${esc(demo.page)}" data-sfx><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 1.5v7l6-3.5z"/></svg>${esc(t.proof)}</a></p>
            </div>
            <div class="foot">
              <nav class="projects" aria-label="${esc(t.projectsLabel)}">${projects}${mediaEntry}</nav>
            </div>
          </article>
        </div>
        <img class="mark" src="assets/images/brand/logo-mark.svg" width="56" height="24" alt="" aria-hidden="true">
      </div>
      <footer class="site-icp"><a href="https://beian.miit.gov.cn/" ${external}>晋ICP备2026014643号-2</a></footer>
    </main>
    <aside class="thought" aria-hidden="true">
      <img class="thought__icon" alt="" width="36" height="36">
      <div class="thought__head"><span class="thought__name"></span><span class="thought__ref"></span></div>
      <p class="thought__text"></p>
      <p class="thought__credit"></p>
    </aside>
    <dialog class="cv" aria-labelledby="cv-title" tabindex="-1">
      <header class="cv__head">
        <h2 id="cv-title">${esc(t.cv.title)}</h2>
        <button class="cv__close icon-button" type="button" aria-label="${esc(t.cv.close)}" data-sfx><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
      </header>
      <p class="cv__role">${esc(t.cv.role)}</p>
      <p class="cv__summary">${esc(t.cv.summary)}</p>
      <ol class="cv__jobs">${t.cv.jobs.map((job) => `
        <li>
          <span class="cv__time">${esc(job.time)}</span>
          <span class="cv__line"><span class="cv__org">${esc(job.org)}</span><span class="cv__as">${job.sub ? `${esc(job.sub)} · ` : ""}${esc(job.role)}</span></span>
          <p class="cv__note">${esc(job.note)}</p>
        </li>`).join("")}
      </ol>
      <dl class="cv__facts">
        <dt>${esc(t.cv.schoolLabel)}</dt><dd>${esc(t.cv.school)}</dd>
        <dt>${esc(t.cv.skillsLabel)}</dt><dd class="cv__tags">${t.cv.skills.map((skill) => `<span>${esc(skill)}</span>`).join("")}</dd>
        <dt>${esc(t.cv.toolsLabel)}</dt><dd class="cv__tags">${t.cv.tools.map((tool) => `<span>${esc(tool)}</span>`).join("")}</dd>
      </dl>
      <a class="cv__more" href="mailto:${esc(site.email)}" data-mail="resume" data-sfx>${esc(t.cv.more)}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4"/></svg></a>
    </dialog>
    <dialog class="cv media-dialog" aria-labelledby="media-title" tabindex="-1">
      <header class="cv__head work__head">
        <span class="work__titles"><h2 id="media-title">${esc(t.work.media)}</h2></span>
        <button class="cv__close icon-button" type="button" aria-label="${esc(t.cv.close)}" data-sfx><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
      </header>
      <nav class="media-list" aria-labelledby="media-title">
        <a href="${esc(demo.page)}" data-sfx>
          <strong>${esc(demo.title)}</strong><span>${esc(t.work.watch)} →</span>
        </a>
        ${albumLinks}
      </nav>
    </dialog>
    <dialog class="cv work" aria-labelledby="work-title" tabindex="-1">
      <header class="cv__head work__head">
        <img class="work__icon" src="" width="36" height="36" alt="">
        <span class="work__titles"><h2 id="work-title"></h2><span class="work__credit"></span></span>
        <button class="cv__close icon-button" type="button" aria-label="${esc(t.cv.close)}" data-sfx><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
      </header>
      <a class="work__back" href="#media" data-sfx>← ${esc(t.work.backToMedia)}</a>
      <figure class="work__shot"><img src="" alt="" width="1200" height="750" decoding="async"></figure>
      <div class="work__thumbs" role="tablist" aria-label="${esc(t.work.shot)}"></div>
      <p class="work__thought"></p>
      <a class="cv__more work__visit" href="" target="_blank" rel="noopener noreferrer" hidden data-sfx>${esc(t.work.visit)}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4"/></svg></a>
    </dialog>
    <dialog class="cv wechat" aria-labelledby="wechat-title" tabindex="-1">
      <header class="cv__head">
        <h2 id="wechat-title">${esc(t.wechat.label)}</h2>
        <button class="cv__close icon-button" type="button" aria-label="${esc(t.cv.close)}" data-sfx><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
      </header>
      <img class="wechat__qr" src="${esc(site.wechat.qr)}" width="240" height="240" alt="${esc(t.wechat.label)} QR" loading="lazy">
      <p class="wechat__name">${esc(site.wechat.name)}</p>
      <p class="wechat__tip">${esc(t.wechat.sub)}<br>${esc(t.wechat.tip)}</p>
    </dialog>
    <dialog class="mail" aria-label="${esc(t.mail.title)}" tabindex="-1">
      <button class="cv__close sr-only" type="button">${esc(t.mail.close)}</button>
      <form class="mail__form" novalidate>
        <div class="mail__paper">
          <div class="mail__fields">
            <!-- 像邮件客户端那样：先留邮箱，再写标题，最后是正文 -->
            <label class="mail__row"><span class="mail__key">${esc(t.mail.from)}</span><input class="mail__from" name="email" type="email" placeholder="${esc(t.mail.fromHint)}" maxlength="120" autocomplete="email" inputmode="email" spellcheck="false" required><i class="mail__ok" aria-hidden="true"></i></label>
            <label class="mail__row"><span class="mail__key">${esc(t.mail.subject)}</span><input class="mail__subject" name="subject" type="text" placeholder="${esc(t.mail.subjectHint)}" maxlength="120" autocomplete="off"></label>
            <textarea class="mail__body" name="message" placeholder="${esc(t.mail.message)}" aria-label="${esc(t.mail.message)}" maxlength="5000" required></textarea>
            <input class="mail__trap" name="botcheck" type="checkbox" tabindex="-1" autocomplete="off" aria-hidden="true">
          </div>
          <div class="mail__sent" hidden>
            <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5"/><path d="M12.5 20.5l5 5 10-11"/></svg>
            <p class="mail__sent-title">${esc(t.mail.sentTitle)}</p>
            <p class="mail__sent-text">${esc(t.mail.sentText)} <span class="mail__sent-to"></span></p>
          </div>
        </div>
        <button class="mail__send" type="submit" data-sfx>${esc(t.mail.send)}</button>
        <p class="mail__status" role="status" aria-live="polite"></p>
      </form>
    </dialog>`;

  // 渲染完先等首屏用到的字体（最多 1.2 秒），再整体淡入，换字体时卡片就不会跳一下
  {
    const sample = document.querySelector(".intro").textContent;
    const css = getComputedStyle(document.documentElement);
    const fonts = ["--name-font", "--sans"].map((v) => document.fonts.load(`1em ${css.getPropertyValue(v)}`, sample));
    const reveal = () => requestAnimationFrame(() => document.documentElement.classList.remove("is-loading"));
    Promise.race([Promise.all(fonts), new Promise((r) => setTimeout(r, 1200))]).then(reveal, reveal);
  }

  for (const a of document.querySelectorAll("a[data-placeholder]")) a.addEventListener("click", (e) => e.preventDefault());

  // 图标表示当前主题，按钮名称说明点击后的动作。
  const SUN = '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="3.2"/><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.1 1.1M11.9 11.9 13 13M3 13l1.1-1.1M11.9 4.1 13 3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  const MOON = '<svg viewBox="0 0 16 16"><path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7z"/></svg>';
  const clockSky = document.querySelector(".clock__sky");

  const themeButton = document.querySelector(".theme-toggle");
  const syncTheme = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    clockSky.innerHTML = dark ? MOON : SUN;
    themeButton.title = dark ? t.lightMode : t.darkMode;
    themeButton.setAttribute("aria-label", themeButton.title);
  };
  window.addEventListener("themechange", syncTheme);
  syncTheme();
  let switching = false;
  themeButton.addEventListener("click", async () => {
    if (switching) return;
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => window.SITE_THEME.set(next);
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }
    switching = true;
    const rect = themeButton.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(apply);
    try {
      await transition.ready;
      await document.documentElement.animate({
        clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
      }, { duration: 440, easing: "cubic-bezier(.2,.7,.2,1)", pseudoElement: "::view-transition-new(root)" }).finished;
    } catch {
      // 不支持快照动画时直接展示已切换的主题。
      transition.skipTransition();
    } finally {
      await transition.finished.catch(() => {});
      switching = false;
    }
  });

  // 弹窗：从下方略小的位置弹起，关闭时再缩回去。履历和作品卡片共用这一套，
  // 地址带 #cv、#work-2 这类时直接打开，方便把链接发给别人。
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let usingKeyboard = false;
  addEventListener("keydown", (e) => { if (e.key === "Tab" || e.key === "Escape" || e.key === "Enter" || e.key === " ") usingKeyboard = true; }, true);
  addEventListener("pointerdown", () => { usingKeyboard = false; }, true);
  const POSE = [
    { opacity: 0, transform: "translateY(10px) scale(.94)" },
    { opacity: 1, transform: "none" },
  ];
  const makeDialog = (el, hashOf) => {
    let closing = false;
    let opener = null;
    // 清掉弹窗身上所有动画。关闭动画会停在透明的最后一帧，不清掉的话下次打开会一闪就消失
    const settle = () => { for (const a of el.getAnimations()) a.cancel(); };
    const show = (from) => {
      if (el.open) return; // 已经打开或正在关闭时都不重复处理，避免一关一开地闪
      opener = from || null;
      settle();
      document.body.style.overflow = "hidden";
      el.showModal();
      // 焦点放在弹窗本身，手机上关闭按钮不会先亮一圈焦点框
      el.focus({ preventScroll: true });
      dispatchEvent(new CustomEvent("cvtoggle", { detail: true }));
      const hash = hashOf();
      if (location.hash !== hash) history.replaceState(null, "", hash);
      if (!still()) el.animate(POSE, { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
      el.scrollTop = 0;
      requestAnimationFrame(markMore);
    };
    let closeTimer = 0;
    // now：立刻关，不播动画（从一个弹窗直接换到另一个时用）
    const hide = (now = false) => {
      if (!el.open || (closing && !now)) return;
      closing = true;
      const finish = () => {
        if (!closing) return;
        closing = false;
        clearTimeout(closeTimer);
        el.classList.remove("is-closing");
        if (el.open) el.close();
        settle();
      };
      if (location.hash === hashOf()) history.replaceState(null, "", location.pathname + location.search);
      if (now || still()) { finish(); return; }
      el.classList.add("is-closing");
      settle();
      el.animate([...POSE].reverse(), { duration: 260, easing: "cubic-bezier(.23,1,.32,1)", fill: "forwards" })
        .finished.then(finish, () => {});
      // 动画时钟偶尔不走（后台标签页、省电模式），到点也一定关上，否则再点会没反应
      closeTimer = setTimeout(finish, 320);
    };
    el.addEventListener("close", () => {
      // close 事件晚一拍才到：如果这时已经换成另一个弹窗开着，就别解锁滚动、别还焦点
      if (el.open || document.querySelector("dialog[open]")) return;
      document.body.style.overflow = "";
      dispatchEvent(new CustomEvent("cvtoggle", { detail: false }));
      // 键盘用户把焦点还给原来的按钮；手指或鼠标点的就不还，免得图标上留一圈焦点框
      if (usingKeyboard) opener?.focus({ preventScroll: true });
      else document.activeElement?.blur();
    });
    el.addEventListener("cancel", (e) => { e.preventDefault(); hide(); });
    // 内容超出弹窗高度、还没滑到底时，底部显示渐隐（样式见 .cv.has-more）
    const markMore = () => el.classList.toggle("has-more", el.open && el.scrollHeight - el.scrollTop - el.clientHeight > 4);
    el.addEventListener("scroll", markMore, { passive: true });
    addEventListener("resize", markMore);
    el.addEventListener("load", markMore, true); // 图片加载完高度会变
    // 点弹窗外面（遮罩）也能关，手机上更顺手。按下和松开都在弹窗外才算，
    // 在弹窗里拖选文字拖到外面松手不会误关。遮罩挡住了下面的按钮，不会一关一开地闪
    const outside = (e) => {
      const r = el.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let downOutside = false;
    el.addEventListener("pointerdown", (e) => { downOutside = e.target === el && outside(e); });
    el.addEventListener("click", (e) => {
      if (downOutside && e.target === el && outside(e)) hide();
      downOutside = false;
    });
    el.querySelector(".cv__close").addEventListener("click", hide);
    return { show, hide, get open() { return el.open; } };
  };

  // 履历
  const cvOpen = document.querySelector(".cv-open:not(.mail-open)");
  const cv = makeDialog(document.querySelector(".cv:not(.work):not(.media-dialog):not(.wechat)"), () => "#cv");
  const anyOpen = () => !!document.querySelector("dialog[open]"); // 同一时间只开一个
  cvOpen.addEventListener("click", () => { if (!anyOpen()) cv.show(cvOpen); });

  const mediaOpen = document.querySelector(".media-open");
  const mediaDialog = makeDialog(document.querySelector(".media-dialog"), () => "#media");

  // 作品卡片：一张大图，下面的小图切换；左右方向键也能切
  const workEl = document.querySelector(".work");
  const workIcon = workEl.querySelector(".work__icon");
  const workTitle = workEl.querySelector("#work-title");
  const workCredit = workEl.querySelector(".work__credit");
  const workShot = workEl.querySelector(".work__shot img");
  const workThumbs = workEl.querySelector(".work__thumbs");
  const workThought = workEl.querySelector(".work__thought");
  const workVisit = workEl.querySelector(".work__visit");
  let workHash = "";
  let workShots = [];
  let workNotes = []; // 照片模式下每张图一句说明，切图时跟着换
  let workLabel = t.work.shot;
  const work = makeDialog(workEl, () => workHash);
  const pickShot = (n) => {
    const tabs = workThumbs.children;
    if (!tabs.length) return;
    n = (n + tabs.length) % tabs.length;
    workShot.src = workShots[n];
    workShot.alt = workNotes[n] || `${workTitle.textContent} · ${workLabel} ${n + 1}`;
    if (workNotes.length) workThought.textContent = workNotes[n];
    for (const [k, tab] of [...tabs].entries()) {
      tab.setAttribute("aria-selected", String(k === n));
      tab.tabIndex = k === n ? 0 : -1;
    }
  };
  const fillThumbs = (srcs) => {
    workThumbs.innerHTML = srcs.map((src, n) =>
      `<button type="button" role="tab" aria-label="${esc(workLabel)} ${n + 1}" data-shot="${n}"><img src="${esc(src)}" alt="" width="120" height="75" decoding="async"></button>`).join("");
    workThumbs.hidden = srcs.length < 2;
  };
  const fillWork = (i) => {
    const p = site.projects[i];
    const text = p[lang];
    workHash = `#work-${i + 1}`;
    workShots = shotsOf(p);
    workNotes = [];
    workLabel = t.work.shot;
    workEl.classList.remove("is-album");
    workEl.style.setProperty("--tone", `rgb(${p.color})`);
    workIcon.hidden = false;
    workIcon.src = iconOf(p);
    workTitle.textContent = text.name;
    workCredit.textContent = text.credit || "";
    workThought.textContent = text.thought;
    fillThumbs(workShots);
    workVisit.hidden = !p.url;
    if (p.url) workVisit.href = p.url;
    pickShot(0);
  };
  const fillAlbum = (i) => {
    const a = shownAlbums[i];
    const text = a[lang];
    workHash = `#photos-${i + 1}`;
    workShots = a.photos.map((ph) => ph.src);
    workNotes = a.photos.map((ph) => ph[lang] || "");
    workLabel = t.work.photo;
    workEl.classList.add("is-album");
    workEl.style.removeProperty("--tone");
    workIcon.hidden = true;
    workTitle.textContent = text.title;
    workCredit.textContent = text.credit || "";
    fillThumbs(a.photos.map((ph) => ph.thumb));
    workVisit.hidden = true;
    pickShot(0);
  };
  // 点大图看下一张
  workShot.addEventListener("click", () => {
    if (!workEl.classList.contains("is-album")) return;
    const current = [...workThumbs.children].findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    pickShot(current + 1);
  });
  workThumbs.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-shot]");
    if (tab) pickShot(Number(tab.dataset.shot));
  });
  workEl.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const current = [...workThumbs.children].findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    pickShot(current + (e.key === "ArrowRight" ? 1 : -1));
    if (workThumbs.contains(document.activeElement)) workThumbs.querySelector('[aria-selected="true"]').focus();
    e.preventDefault();
  });
  const openWork = (i, from) => {
    if (anyOpen() || !site.projects[i]) return;
    fillWork(i);
    work.show(from);
  };
  for (const a of document.querySelectorAll("[data-work]")) {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      openWork(Number(a.dataset.work), a);
    });
  }
  const openAlbum = (i, from) => {
    if (anyOpen() || !shownAlbums[i]) return;
    fillAlbum(i);
    work.show(from);
  };
  // 微信二维码小窗
  const wechatEl = document.querySelector(".wechat");
  const wechat = makeDialog(wechatEl, () => "#wechat");
  const wechatOpen = document.querySelector("[data-wechat]");
  wechatOpen.addEventListener("click", (e) => {
    e.preventDefault();
    if (!anyOpen()) wechat.show(wechatOpen);
  });
  // 发邮件：一张信纸，标题、正文、对方邮箱。发到 Web3Forms 转进我的邮箱；发出后信纸上换成一句回执
  const mailEl = document.querySelector(".mail");
  const mail = makeDialog(mailEl, () => "#mail");
  const mailForm = mailEl.querySelector(".mail__form");
  const mailFields = mailEl.querySelector(".mail__fields");
  const mailSent = mailEl.querySelector(".mail__sent");
  const mailStatus = mailEl.querySelector(".mail__status");
  const mailSend = mailEl.querySelector(".mail__send");
  const mailOpen = document.querySelector(".mail-open");
  const field = (name) => mailForm.elements[name];
  const say = (text, link) => {
    mailStatus.textContent = text;
    if (link) mailStatus.append(Object.assign(document.createElement("a"), { href: link, textContent: t.mail.fallback }));
  };
  let sent = false;
  // 正文和邮箱都填好了，发送按钮才亮起来
  const ready = () => !!field("message").value.trim() && field("email").checkValidity() && !!field("email").value.trim();
  const refresh = () => {
    mailSend.classList.toggle("is-ready", sent || ready());
    if (mailStatus.textContent && !mailStatus.querySelector("a")) say("");
  };
  mailForm.addEventListener("input", refresh);
  // 邮箱填完离开时就提醒格式，不等到点发送
  field("email").addEventListener("blur", () => {
    const f = field("email");
    if (f.value.trim() && !f.checkValidity() && mailEl.open) say(t.mail.badEmail);
  });
  // 发完后再打开，是一张新的空白信纸
  const fresh = () => {
    sent = false;
    mailForm.reset();
    mailEl.classList.remove("is-sent");
    mailFields.hidden = false;
    mailSent.hidden = true;
    mailSend.textContent = t.mail.send;
    say("");
    refresh();
  };
  let autoSubject = "";
  const openMail = (from, subject) => {
    if (anyOpen() && !cv.open) return;
    cv.hide(true); // 从履历里点“要完整履历”时，直接换成写邮件
    if (sent) fresh();
    // 标题只在从履历点“要完整履历”时自动填；之后从别处打开，没改过的自动标题会清掉
    const subj = field("subject");
    if (autoSubject && subj.value === autoSubject && subj.value !== subject) subj.value = "";
    autoSubject = "";
    if (subject && !subj.value) subj.value = autoSubject = subject;
    say("");
    refresh();
    mail.show(from);
    // 电脑上直接把光标放进去；手机上不自动弹键盘
    if (matchMedia("(hover: hover)").matches) (field("email").value ? field("message") : field("email")).focus({ preventScroll: true });
  };
  mailOpen.addEventListener("click", () => openMail(mailOpen));
  for (const a of document.querySelectorAll("[data-mail]")) {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      openMail(cv.open ? mailOpen : a, a.dataset.mail === "resume" ? t.mail.resumeSubject : "");
    });
  }
  // 信纸外面点一下就收起（草稿还留着），由 makeDialog 统一处理

  let sending = false;
  mailForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sent) { mail.hide(); return; } // 发完后按钮是“好的”
    if (sending) return;
    const message = field("message").value.trim();
    const from = field("email").value.trim();
    if (!message) { say(t.mail.needMessage); field("message").focus(); return; }
    if (!from || !field("email").checkValidity()) { say(t.mail.needEmail); field("email").focus(); return; }
    const subject = field("subject").value.trim() || t.mail.title;
    const fallback = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    sending = true;
    mailEl.classList.add("is-sending");
    mailSend.textContent = t.mail.sending;
    say("");
    // 只记录发送结果（走了哪条路、成功或失败的代码），不带任何内容，方便排查别人发不出去的情况
    const note = (r) => { try { navigator.sendBeacon("mail-log?r=" + encodeURIComponent(r)); } catch {} };
    const post = async (url, payload, ms) => {
      const stop = new AbortController();
      const timer = setTimeout(() => stop.abort(), ms);
      try {
        const res = await fetch(url, {
          signal: stop.signal,
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.success !== true) throw new Error("http-" + res.status);
      } catch (err) {
        throw new Error(stop.signal.aborted ? "timeout" : /^http-\d+$/.test(err.message) ? err.message : "network");
      } finally {
        clearTimeout(timer);
      }
    };
    const mailSubject = `[${location.host || "site"}] ${subject}`;
    const botcheck = field("botcheck").checked;
    try {
      // 先走自己服务器的国内直发通道；不通再改走 Web3Forms
      try {
        await post(site.contact.direct, { subject: mailSubject, email: from, message, botcheck }, 10000);
        note("ok-direct");
      } catch (err) {
        note("direct-" + err.message);
        await post(site.contact.endpoint, {
          access_key: site.contact.key,
          subject: mailSubject,
          from_name: from,
          email: from, // 收到的邮件点“回复”就是回给对方
          message,
          botcheck,
        }, 15000);
        note("ok-web3forms");
      }
      sent = true;
      mailEl.querySelector(".mail__sent-to").textContent = from;
      mailFields.hidden = true;
      mailSent.hidden = false;
      mailEl.classList.add("is-sent");
      mailSend.textContent = t.mail.done;
      mailSend.focus({ preventScroll: true });
    } catch (err) {
      note("web3forms-" + err.message);
      mailSend.textContent = t.mail.send;
      say(`${t.mail.failed}${site.email}${t.mail.or}`, fallback);
    } finally {
      sending = false;
      mailEl.classList.remove("is-sending");
      refresh();
    }
  });
  // 按 ⌘/Ctrl + Enter 直接发
  mailForm.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); mailForm.requestSubmit(); }
  });

  // 地址栏改了（或前进后退）：换成对应的弹窗。已开着别的就直接换，不播关闭动画
  const route = () => {
    const m = /^#work-(\d+)$/.exec(location.hash);
    const i = m ? Number(m[1]) - 1 : -1;
    const pm = /^#photos-(\d+)$/.exec(location.hash);
    const k = pm ? Number(pm[1]) - 1 : -1;
    if (location.hash !== "#wechat") wechat.hide(Boolean(location.hash));
    if (location.hash === "#wechat") {
      cv.hide(true);
      work.hide(true);
      mail.hide(true);
      mediaDialog.hide(true);
      wechat.show(wechatOpen);
      return;
    }
    if (location.hash === "#media") {
      cv.hide(true);
      work.hide(true);
      mail.hide(true);
      mediaDialog.show(mediaOpen);
      return;
    }
    mediaDialog.hide(Boolean(location.hash));
    if (location.hash === "#mail") {
      cv.hide(true);
      work.hide(true);
      mail.show(mailOpen);
    } else if (location.hash === "#cv") {
      work.hide(true);
      mail.hide(true);
      cv.show(cvOpen);
    } else if (site.projects[i]) {
      cv.hide(true);
      mail.hide(true);
      if (work.open && workHash !== location.hash) work.hide(true);
      openWork(i, document.querySelector(`[data-work="${i}"]`));
    } else if (shownAlbums[k]) {
      cv.hide(true);
      mail.hide(true);
      if (work.open && workHash !== location.hash) work.hide(true);
      openAlbum(k, mediaOpen);
    } else {
      cv.hide();
      work.hide();
      mail.hide();
    }
  };
  addEventListener("hashchange", route);
  if (location.hash) route();
})();
