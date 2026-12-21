// 根据 site-content.js 生成首页
(() => {
  const site = window.SITE;
  const lang = document.documentElement.dataset.lang;
  const t = site[lang];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const bioBreaks = (t.bioPhoneBreaks || []).map(esc);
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

  // 图标有浅色、深色两套
  const isDark = () => document.documentElement.dataset.theme === "dark";
  const themedIcon = (src, dark = isDark()) => {
    const light = src.replace("/icons/dark/", "/icons/");
    return dark ? light.replace("/icons/", "/icons/dark/") : light;
  };
  const iconOf = (p, dark) => (p.icon ? themedIcon(p.icon, dark) : placeholderIcon(p));
  const shotsOf = (p) => (p.shots.length ? p.shots : [1, 2, 3].map((n) => placeholderShot(p, n)));
  // 截图小图：同目录的 -thumb.webp
  const thumbOf = (src) => src.replace(/(\/screenshots\/[\w-]+)\.webp/, "$1-thumb.webp");
  site.iconOf = iconOf;

  const external = 'target="_blank" rel="noopener noreferrer"';
  const xStats = site.x.following === undefined ? "" : `<span class="pop__stats"><span><b>${esc(site.x.following)}</b> ${esc(t.x.following)}</span><span><b>${esc(site.x.followers)}</b> ${esc(t.x.followers)}</span></span>`;

  const ICON_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z"/></svg>';
  const ICON_GITHUB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>';

  const ICON_VERIFIED = '<svg class="pop__badge" viewBox="0 0 22 22" role="img" aria-label="Verified"><path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"/></svg>';
  const ICON_WECHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 3C5.36 3 2 5.8 2 9.25c0 1.97 1.1 3.72 2.8 4.87l-.6 2.38 2.75-1.45c.8.2 1.65.3 2.55.3h.6A5.6 5.6 0 0 1 10 14c0-3.3 3.13-5.97 7-5.97h.36C16.62 5.15 13.4 3 9.5 3z"/><path d="M22 14c0-2.76-2.69-5-6-5s-6 2.24-6 5 2.69 5 6 5c.7 0 1.37-.1 2-.28l2.3 1.23-.5-1.98C21.07 17.06 22 15.62 22 14z"/></svg>';

  const ICON_MAIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 8.2L4.5 7.6v2L12 15.2l7.5-5.6v-2z"/></svg>';

  const shownAlbums = (site.albums || []).filter((a) => a.photos.length);
  const demo = site.demo[lang];
  const tail = (21 + 53) / 2;
  const projects = site.projects.map((p, i) => {
    const shift = ((site.projects.length - 1) / 2 - i) * 53 + tail;
    const text = p[lang];
    const shots = shotsOf(p).map((src) => `<img src="${esc(thumbOf(src))}" alt="" width="800" height="500" loading="lazy">`).join("");
    return `<a href="#work-${i + 1}" data-work="${i}" title="${esc(text.name)}" aria-haspopup="dialog" data-sfx>
      <img class="project-icon" src="${esc(iconOf(p))}" alt="${esc(text.name)}" width="45" height="45">
      <span class="project-label" aria-hidden="true">${esc(text.short || text.name)}</span>
      <span class="pop pop--shots" aria-hidden="true" style="--shift: ${shift}px">${shots}</span>
    </a>`;
  }).join("");

  const mediaEntry = `<span class="projects__rule" aria-hidden="true"></span>
    <a class="media-open" href="#media" aria-label="${esc(t.work.media)}" aria-haspopup="dialog" data-sfx>
      <img class="project-icon" src="${themedIcon("assets/images/projects/icons/media.svg?v=ob2")}" width="45" height="45" alt="" aria-hidden="true">
      <span class="project-label" aria-hidden="true">${esc(t.work.mediaShort)}</span>
    </a>`;
  const albumLinks = shownAlbums.map((album, i) => `
    <a href="#photos-${i + 1}" data-sfx>
      <strong>${esc(album[lang].title)}</strong><span>${esc(t.work.count(album.photos.length))} →</span>
    </a>`).join("");

  // 三个入口
  const ICON_OUT = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4"/></svg>';
  const ICON_ON = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6h7M6.5 3l3 3-3 3"/></svg>';
  const entries = [
    { label: t.cv.open, hint: t.cv.hint },
    t.notes && { label: t.notes.open, hint: t.notes.hint, href: t.notes.href },
    t.play && { label: t.play.open, hint: t.play.hint, href: t.play.href, out: true },
  ].filter(Boolean);
  const entry = (e, cls, inner) => e.href
    ? `<a class="${cls}" href="${esc(e.href)}" data-sfx>${inner}</a>`
    : `<button class="${cls}" type="button" aria-haspopup="dialog" data-cv-open data-sfx>${inner}</button>`;
  const hintOf = (e) => e.hint ? `<span class="sr-only">，${esc(e.hint)}</span>` : "";

  const KICON = [
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2h5.5L12 4.5V14H4zM9.5 2v2.5H12M6 7.5h4M6 10h4"/></svg>',
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13l.7-3.1 7.6-7.6 2.4 2.4-7.6 7.6zM9.8 3.8l2.4 2.4"/></svg>',
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6.5c1.5-1.6 3-1.6 4 0s2.5 1.6 4 0 2.5-1.6 4 0M2 10.5c1.5-1.6 3-1.6 4 0s2.5 1.6 4 0 2.5-1.6 4 0"/></svg>',
  ];
  const entriesNav = `<nav class="paths" aria-label="${esc(t.navLabel)}">${entries.map((e, i) => entry(e, "paths__item", `<span class="paths__name"><i class="paths__icon">${KICON[i] || ""}</i>${esc(e.label)}${e.out ? ICON_OUT : ICON_ON}</span>${hintOf(e)}`)).join("")}</nav>`;
  document.getElementById("root").innerHTML = `
    <div class="topbar">
      <span class="prefs"><button class="theme-toggle" type="button" aria-label="${esc(t.darkMode)}" data-sfx><span class="clock__sky" aria-hidden="true"></span></button><a class="lang-switch" href="${t.switchTo.href}" title="${t.switchTo.title}" data-sfx>${t.switchTo.label}</a><button class="sound-toggle" type="button" aria-label="${esc(t.soundOff)}"></button></span>
    </div>
    <p class="margin-note" aria-hidden="true"><svg viewBox="0 0 58 54"><path d="M4 50 C 10 30, 22 18, 50 8"/><path d="M38 5 L 51 7.5 L 45 19"/></svg>${esc(t.note)}</p>
    <main>
      <div class="shell">
        <div class="shell__inner">
          <article class="profile">
            <div class="cover-wrap" aria-hidden="true">
              <div class="cover">
                <img class="cover__photo" src="assets/images/hero/cover.webp?v=1" srcset="assets/images/hero/cover-640.webp?v=1 640w, assets/images/hero/cover-960.webp?v=1 960w, assets/images/hero/cover.webp?v=1 1200w" sizes="(max-width: 768px) 80vw, 800px" alt="" width="1200" height="600" fetchpriority="high" decoding="async">
              </div>
              <svg class="cover__cut" viewBox="0 0 212.75 27"><path d="M0,27 A11,11 0 0 0 10.53,19.18 A27,27 0 0 1 36.37,0 L176.37,0 A27,27 0 0 1 202.22,19.18 A11,11 0 0 0 212.75,27 Z"/></svg>
            </div>
            <nav class="socials" aria-label="${esc(t.socialsLabel)}">
              <a href="${esc(site.github.url)}" ${external} aria-label="GitHub" data-sfx>${ICON_GITHUB}
                <span class="pop pop--person">
                  <img class="pop__avatar" src="${esc(site.github.avatar)}" width="44" height="44" alt="" loading="lazy">
                  <span class="pop__name">${esc(site.github.name)}</span>
                  <span class="pop__sub">@${esc(site.github.handle)}</span>
                  <span class="pop__sub">${esc(t.github.sub)}</span>
                </span>
              </a>
              <a href="${esc(site.x.url)}" ${external} aria-label="X" data-sfx>${ICON_X}
                <span class="pop pop--person pop--x">
                  <img class="pop__banner" src="${esc(site.x.banner)}" width="280" height="93" alt="" loading="lazy">
                  <img class="pop__avatar" src="${esc(site.x.avatar)}" width="66" height="66" alt="" loading="lazy">
                  <span class="pop__name">${esc(site.x.name)}${site.x.verified ? ICON_VERIFIED : ""}</span>
                  <span class="pop__sub">@${esc(site.x.handle)}</span>
                  <span class="pop__sub pop__line">${esc(site.x.bio)}</span>
                  ${xStats}
                </span>
              </a>
              <a href="#wechat" aria-label="${esc(t.wechat.label)}" aria-haspopup="dialog" data-wechat data-sfx>${ICON_WECHAT}
                <span class="pop pop--person">
                  <img class="pop__qr" src="${esc(site.wechat.qrSmall || site.wechat.qr)}" width="150" height="150" alt="" loading="lazy">
                  <span class="pop__name">${esc(site.wechat.name)}</span>
                  <span class="pop__sub">${esc(t.wechat.sub)}</span>
                </span>
              </a>
              <a href="mailto:${esc(site.email)}" aria-label="Email" aria-haspopup="dialog" data-mail data-sfx>${ICON_MAIL}
                <span class="pop pop--person">
                  <img class="pop__avatar" src="${esc(site.x.avatar)}" width="44" height="44" alt="" loading="lazy">
                  <span class="pop__name">${esc(site.email)}</span>
                  <span class="pop__sub">${esc(t.mailSub)}</span>
                </span>
              </a>
            </nav>
            <div class="intro">
              <h1>${esc(t.greeting)} <strong>${esc(t.name)}</strong></h1>
              <p class="bio">${t.bio.split("\n").map((part) => `<span>${lang === "en" ? esc(part) : esc(part).replace(/[^，]+，?/g, (clause) => `<i>${clause}</i>${bioBreaks.some((b) => clause.endsWith(b)) ? '<br class="bio__br">' : ""}`)}</span>`).join(lang === "en" ? " " : "")}</p>
              <p class="proof-line"><a class="proof" href="${esc(demo.page)}" data-sfx><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 1.5v7l6-3.5z"/></svg><span>${lang === "en" ? esc(t.proof) : esc(t.proof).replace(/[^：]+：?/g, (clause) => `<i>${clause}</i>`)}</span></a></p>
            </div>
            ${entriesNav}
            <div class="foot">
              <nav class="projects" aria-label="${esc(t.projectsLabel)}">${projects}${mediaEntry}</nav>
            </div>
          </article>
        </div>
        <img class="mark" src="assets/images/brand/logo-mark.svg?v=1" width="56" height="24" alt="" aria-hidden="true">
      </div>
      <footer class="site-icp"><a href="https://beian.miit.gov.cn/" ${external} lang="zh-CN">晋ICP备2026014643号-2</a></footer>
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
        <img class="work__icon" width="36" height="36" alt="">
        <span class="work__titles"><h2 id="work-title"></h2><span class="work__credit"></span></span>
        <button class="cv__close icon-button" type="button" aria-label="${esc(t.cv.close)}" data-sfx><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
      </header>
      <a class="work__back" href="#media" data-sfx><i class="back-arrow" aria-hidden="true">←</i>${esc(t.work.backToMedia)}</a>
      <figure class="work__shot"><img alt="" width="1200" height="750" decoding="async"><div class="work__run" hidden></div></figure>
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
      <button class="cv__close mail__close icon-button" type="button" aria-label="${esc(t.mail.close)}" data-sfx><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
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

  // 让名片一屏放下：先收紧留白，再压扁封面，最后整体缩小；大屏上放大。
  // 测量都在不缩放时做
  const fitCard = (() => {
    const main = document.querySelector("main");
    const shell = main.querySelector(".shell");
    const cover = shell.querySelector(".cover");
    const canZoom = typeof CSS !== "undefined" && CSS.supports("zoom", "2");
    const phone = matchMedia("(max-width: 768px)");
    const chrome = [".topbar", ".margin-note"].map((q) => document.querySelector(q));
    const spaces = [[".intro", "paddingTop", 0], [".intro h1", "marginTop", 0], [".bio", "marginTop", 0], [".bio", "marginBottom", 0],
      [".intro", "paddingBottom", 0], [".paths", "paddingTop", 0], [".paths", "paddingBottom", 0], [".foot", "paddingTop", 0], [".foot", "paddingBottom", 24]]
      .map(([q, prop, min]) => [shell.querySelector(q), prop, min]);
    const FIT_MIN = 0.5;
    const clear = () => {
      for (const el of chrome) el.style.zoom = "";
      shell.style.zoom = shell.style.width = shell.style.alignSelf = "";
      shell.style.removeProperty("--gap");
      cover.style.height = cover.style.aspectRatio = "";
      main.style.maxWidth = "";
      shell.classList.remove("is-bare");
      for (const [el, prop] of spaces) if (el) el.style[prop] = "";
    };
    return () => {
      clear();
      const W = window.innerWidth, H = Math.min(window.innerHeight, document.documentElement.clientHeight || window.innerHeight);
      const ms = getComputedStyle(main);
      const avail = H - parseFloat(ms.paddingTop) - parseFloat(ms.paddingBottom) - 1; // 留 1px，防小数取整出滚动条
      const box = shell.getBoundingClientRect();
      let z = 1;
      if (phone.matches) {
        if (box.height <= avail) return;
        const cw = cover.getBoundingClientRect().width, ch = cover.getBoundingClientRect().height, need = box.height - avail;
        if (cw && ch) {
          const h2 = Math.max(Math.min(ch, cw / 2.2), ch - need);
          cover.style.aspectRatio = `${cw} / ${h2}`;
          if (shell.getBoundingClientRect().height <= avail) return;
        }
        const over = shell.getBoundingClientRect().height - avail;
        const sp = spaces.map(([el, prop, min]) => [el, prop, min, el ? parseFloat(getComputedStyle(el)[prop]) || 0 : 0]);
        const room = sp.reduce((t, [, , min, v]) => t + Math.max(0, v - min), 0);
        if (room) {
          const f = Math.max(FIT_MIN, 1 - (over + 1) / room);
          for (const [el, prop, min, v] of sp) if (el) el.style[prop] = `${Math.max(0, v - min) * f + Math.min(v, min)}px`;
          if (shell.getBoundingClientRect().height <= avail) return;
        }
        if (!canZoom) return;
        // 缩小后会重新换行，迭代求比例
        for (let i = 0; i < 4; i++) {
          shell.style.width = `${box.width / z}px`;
          z = Math.max(H < 560 ? 0.62 : 0.74, Math.min(1, avail / shell.getBoundingClientRect().height));
        }
        shell.style.width = `${box.width / z}px`;
        shell.style.zoom = String(z);
        if (shell.getBoundingClientRect().height <= avail + 0.5) return;
        z = Math.max(H < 560 ? 0.62 : 0.74, avail / box.height);
        shell.style.width = `${box.width}px`;
        shell.style.alignSelf = "center";
        shell.style.zoom = String(z);
        return;
      }
      const cw = cover.getBoundingClientRect().width;
      const c0 = cover.getBoundingClientRect().height;
      const gap = parseFloat(getComputedStyle(shell).getPropertyValue("--gap")) || 0;
      const base = box.height - c0;
      const c24 = cw / 2.4;
      const sp = spaces.map(([el, prop, min]) => { const v = el ? parseFloat(getComputedStyle(el)[prop]) || 0 : 0; return [el, prop, min, v]; });
      const room = sp.reduce((t, [, , min, v]) => t + Math.max(0, v - min), 0);
      const fit = (f) => base - room * (1 - f);
      let c = c0, g = gap, f = 1;
      if (base + c0 + gap <= avail) {
        const up = Math.min(1.5, Math.max(1, Math.min(W / 1440, H / 900)));
        z = canZoom ? Math.min(up, avail / (base + c0 + gap)) : 1;
        if (canZoom && up > 1) for (const el of chrome) el.style.zoom = String(Math.min(1.25, up));
      } else {
        f = Math.max(FIT_MIN, 1 - (base + c0 + gap - avail) / (room + gap));
        g = gap * f;
        if (fit(f) + c0 + g > avail) c = Math.max(c24, avail - fit(f) - g);
        if (canZoom && fit(f) + c + g > avail) z = Math.max(0.95, avail / (fit(f) + c + g));
      }
      if (f !== 1) for (const [el, prop, min, v] of sp) if (el) el.style[prop] = `${Math.max(0, v - min) * f + Math.min(v, min)}px`;
      if (c !== c0) { cover.style.height = `${c}px`; cover.style.aspectRatio = "auto"; }
      if (g !== gap) { shell.style.setProperty("--gap", `${g}px`); shell.classList.toggle("is-bare", g < 30); }
      if (z !== 1) {
        shell.style.zoom = String(z);
        main.style.maxWidth = `${box.width * z + parseFloat(ms.paddingLeft) + parseFloat(ms.paddingRight)}px`;
      }
    };
  })();
  fitCard();
  addEventListener("resize", fitCard);
  document.fonts?.addEventListener?.("loadingdone", fitCard);

  // 等首屏字体（最多 1.2 秒）再淡入
  {
    const sample = document.querySelector(".intro").textContent;
    const css = getComputedStyle(document.documentElement);
    const fonts = ["--name-font", "--sans"].map((v) => document.fonts.load(`1em ${css.getPropertyValue(v)}`, sample));
    const reveal = () => requestAnimationFrame(() => {
      fitCard();
      const root = document.documentElement;
      root.classList.add("is-rising");
      root.classList.remove("is-loading");
      setTimeout(() => root.classList.remove("is-rising"), 1100);
    });
    Promise.race([Promise.all(fonts), new Promise((r) => setTimeout(r, 1200))]).then(reveal, reveal);
  }

  // 切换语言不多记历史
  document.querySelector(".lang-switch").addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    location.replace(e.currentTarget.href);
  });

  const SUN = '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="3.2"/><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.1 1.1M11.9 11.9 13 13M3 13l1.1-1.1M11.9 4.1 13 3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  const MOON = '<svg viewBox="0 0 16 16"><path d="M13.5 10.2A6 6 0 0 1 5.8 2.5a6 6 0 1 0 7.7 7.7z"/></svg>';
  const clockSky = document.querySelector(".clock__sky");

  const themeButton = document.querySelector(".theme-toggle");
  const iconIn = (svg) => {
    if (!svg || !svg.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    svg.animate([{ opacity: 0, transform: "scale(.25)", filter: "blur(2px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 300, easing: "cubic-bezier(.22,1,.36,1)" });
  };
  site.iconIn = iconIn;
  const syncTheme = (e) => {
    const dark = document.documentElement.dataset.theme === "dark";
    clockSky.innerHTML = dark ? MOON : SUN;
    if (e) iconIn(clockSky.firstElementChild);
    themeButton.title = dark ? t.lightMode : t.darkMode;
    themeButton.setAttribute("aria-label", themeButton.title);
    document.querySelectorAll("img.project-icon, img.work__icon").forEach((img) => {
      const src = img.getAttribute("src");
      if (src && src.includes("/icons/")) img.setAttribute("src", themedIcon(src, dark));
    });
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
      }, { duration: 440, easing: "cubic-bezier(.22,1,.36,1)", pseudoElement: "::view-transition-new(root)" }).finished;
    } catch {
      transition.skipTransition();
    } finally {
      await transition.finished.catch(() => {});
      switching = false;
    }
  });

  // 弹窗：履历和作品共用，支持 #cv、#work-2 直接打开
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let usingKeyboard = false;
  addEventListener("keydown", (e) => { if (e.key === "Tab" || e.key === "Escape" || e.key === "Enter" || e.key === " ") usingKeyboard = true; }, true);
  addEventListener("pointerdown", () => { usingKeyboard = false; }, true);
  const POSE = [
    { opacity: 0, transform: "translateY(8px) scale(.96)" },
    { opacity: 1, transform: "none" },
  ];
  let swapping = false;
  const makeDialog = (el, hashOf) => {
    let closing = false;
    let opener = null;
    const settle = () => { for (const a of el.getAnimations()) a.cancel(); };
    const show = (from) => {
      // 正在关时又要打开：取消关闭
      if (el.open && closing) {
        closing = false;
        clearTimeout(closeTimer);
        el.classList.remove("is-closing");
        settle();
        return;
      }
      if (el.open) return;
      opener = from || null;
      settle();
      document.body.style.overflow = "hidden";
      el.showModal();
      el.focus({ preventScroll: true });
      dispatchEvent(new CustomEvent("cvtoggle", { detail: true }));
      // 记一条历史，手机按返回只关弹窗
      const hash = hashOf();
      if (location.hash !== hash) {
        const d = history.state?.dlg || 0;
        if (window.WX_IOS) history.replaceState(null, "", hash); // iPhone 微信：不记历史，免得底部出现工具栏
        else if (swapping) history.replaceState(d ? { dlg: d } : null, "", hash);
        else history.pushState({ dlg: d + 1 }, "", hash);
      }
      swapping = false;
      if (!still()) el.animate(POSE, { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" });
      el.scrollTop = 0;
      requestAnimationFrame(markMore);
    };
    let closeTimer = 0;
    const hide = (now = false) => {
      now = now === true;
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
      // 自己记过历史就退回去，否则去掉 #
      if (location.hash === hashOf()) {
        if (now) swapping = true;
        else if (history.state?.dlg) history.go(-history.state.dlg);
        else history.replaceState(null, "", location.pathname + location.search);
      }
      if (now || still()) { finish(); return; }
      el.classList.add("is-closing");
      settle();
      el.animate([...POSE].reverse(), { duration: 180, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" })
        .finished.then(finish, () => {});
      // 动画没走完也要关上
      closeTimer = setTimeout(finish, 260);
    };
    el.addEventListener("close", () => {
      // close 晚到时，可能已经开着另一个弹窗
      if (el.open || document.querySelector("dialog[open]")) return;
      document.body.style.overflow = "";
      dispatchEvent(new CustomEvent("cvtoggle", { detail: false }));
      // 只给键盘用户还焦点
      if (usingKeyboard) opener?.focus({ preventScroll: true });
      else document.activeElement?.blur();
    });
    el.addEventListener("cancel", (e) => { e.preventDefault(); hide(); });
    const markMore = () => el.classList.toggle("has-more", el.open && el.scrollHeight - el.scrollTop - el.clientHeight > 4);
    el.addEventListener("scroll", markMore, { passive: true });
    addEventListener("resize", markMore);
    el.addEventListener("load", markMore, true);
    // 按下和松开都在弹窗外才关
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
  const cvOpen = document.querySelector("[data-cv-open]");
  const cv = makeDialog(document.querySelector(".cv:not(.work):not(.media-dialog):not(.wechat)"), () => "#cv");
  const anyOpen = () => !!document.querySelector("dialog[open]:not(.is-closing)");
  cvOpen.addEventListener("click", () => { if (!anyOpen()) cv.show(cvOpen); });

  const mediaOpen = document.querySelector(".media-open");
  const mediaDialog = makeDialog(document.querySelector(".media-dialog"), () => "#media");

  // 作品卡片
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
  let workNotes = [];
  let workLabel = t.work.shot;
  const work = makeDialog(workEl, () => workHash);

  const RUN = "run:";
  const workRun = workEl.querySelector(".work__run");
  const demoRun = site.setupWorkDemo({ box: workRun, t, esc, still });
  let runOf = null;
  workEl.addEventListener("close", demoRun.stop);

  const pickShot = (n) => {
    const tabs = workThumbs.children;
    if (!tabs.length) return;
    n = (n + tabs.length) % tabs.length;
    const isRun = workShots[n] === RUN;
    workEl.classList.toggle("is-run", isRun);
    workRun.hidden = !isRun;
    for (const [k, tab] of [...tabs].entries()) {
      tab.setAttribute("aria-selected", String(k === n));
      tab.tabIndex = k === n ? 0 : -1;
    }
    if (isRun) { demoRun.play(runOf); return; }
    demoRun.stop();
    workShot.src = workShots[n];
    workShot.alt = workNotes[n] || `${workTitle.textContent} · ${workLabel} ${workShots[0] === RUN ? n : n + 1}`;
    if (workNotes.length) workThought.textContent = workNotes[n];
  };
  const fillThumbs = (srcs) => {
    workThumbs.innerHTML = srcs.map((src, n) =>
      src === RUN
        ? `<button type="button" role="tab" class="work__runtab" data-shot="${n}"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3 2v6l5-3z"/></svg>${esc(t.work.run)}</button>`
        : `<button type="button" role="tab" aria-label="${esc(workLabel)} ${n + (workShots[0] === RUN ? 0 : 1)}" data-shot="${n}"><img src="${esc(thumbOf(src))}" alt="" width="120" height="75" decoding="async"></button>`).join("");
    workThumbs.hidden = srcs.length < 2;
  };
  const fillWork = (i) => {
    const p = site.projects[i];
    const text = p[lang];
    workHash = `#work-${i + 1}`;
    runOf = text.run || null;
    workShots = runOf ? [RUN, ...shotsOf(p)] : shotsOf(p);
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
    runOf = null;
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
  const mail = site.setupMail({ site, t, makeDialog, anyOpen, cv });

  // 地址变了，换成对应的弹窗
  const route = () => {
    const m = /^#work-([1-9]\d*)$/.exec(location.hash); // 不认 #work-01，否则返回键会困住
    const i = m ? Number(m[1]) - 1 : -1;
    const pm = /^#photos-([1-9]\d*)$/.exec(location.hash);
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
      mail.open();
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
      // 打不开的地址，去掉 #
      if (/^#(work|photos)-/.test(location.hash)) history.replaceState(history.state, "", location.pathname + location.search);
    }
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const h = a.getAttribute("href");
    if (h.length < 2) return;
    e.preventDefault();
    const d = history.state?.dlg || 0;
    if (a.classList.contains("work__back") && d > 1) { history.back(); return; }
    if (location.hash === h) return;
    if (window.WX_IOS) history.replaceState(null, "", h);
    else if (a.classList.contains("work__back")) history.replaceState(d ? { dlg: d } : null, "", h);
    else history.pushState({ dlg: d + 1 }, "", h);
    route();
  });
  addEventListener("hashchange", route);
  if (location.hash) route();
})();
