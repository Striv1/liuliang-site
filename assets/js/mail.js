// 写信；弹窗外壳由 app.js 传进来
window.SITE.setupMail = ({ site, t, makeDialog, anyOpen, cv }) => {
  const mailEl = document.querySelector(".mail");
  const mail = makeDialog(mailEl, () => "#mail");
  const mailForm = mailEl.querySelector(".mail__form");
  const mailFields = mailEl.querySelector(".mail__fields");
  const mailSent = mailEl.querySelector(".mail__sent");
  const mailStatus = mailEl.querySelector(".mail__status");
  const mailSend = mailEl.querySelector(".mail__send");
  const mailOpen = document.querySelector(".socials [data-mail]");
  const field = (name) => mailForm.elements[name];
  const say = (text, link) => {
    mailStatus.textContent = text;
    if (link) mailStatus.append(Object.assign(document.createElement("a"), { href: link, textContent: t.mail.fallback }));
  };
  let sent = false;
  const ready = () => !!field("message").value.trim() && field("email").checkValidity() && !!field("email").value.trim();
  const refresh = () => {
    mailSend.classList.toggle("is-ready", sent || ready());
    if (mailStatus.textContent && !mailStatus.querySelector("a")) say("");
  };
  mailForm.addEventListener("input", refresh);
  field("email").addEventListener("blur", () => {
    const f = field("email");
    if (f.value.trim() && !f.checkValidity() && mailEl.open) say(t.mail.badEmail);
  });
  // 发完再打开是空白信纸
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
    cv.hide(true);
    if (sent) fresh();
    const subj = field("subject");
    if (autoSubject && subj.value === autoSubject && subj.value !== subject) subj.value = "";
    autoSubject = "";
    if (subject && !subj.value) subj.value = autoSubject = subject;
    say("");
    refresh();
    mail.show(from);
    if (matchMedia("(hover: hover)").matches) (field("email").value ? field("message") : field("email")).focus({ preventScroll: true });
  };
  for (const a of document.querySelectorAll("[data-mail]")) {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      openMail(cv.open ? mailOpen : a, a.dataset.mail === "resume" ? t.mail.resumeSubject : "");
    });
  }

  let sending = false;
  mailForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sent) { mail.hide(); return; }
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
    // 只记发送结果，不记内容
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
      // 先走自己的服务器，不通再走 Web3Forms
      try {
        await post(site.contact.direct, { subject: mailSubject, email: from, message, botcheck }, 10000);
        note("ok-direct");
      } catch (err) {
        note("direct-" + err.message);
        await post(site.contact.endpoint, {
          access_key: site.contact.key,
          subject: mailSubject,
          from_name: from,
          email: from,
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
  // ⌘/Ctrl + Enter 发送
  mailForm.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); mailForm.requestSubmit(); }
  });

  return { hide: mail.hide, open: () => openMail(mailOpen, "") };
};
