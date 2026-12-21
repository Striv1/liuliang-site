// 作品演示：写死的示意，不连真实系统
window.SITE.setupWorkDemo = ({ box, t, esc, still }) => {
  let runTimers = [];
  const stop = () => { runTimers.forEach(clearTimeout); runTimers = []; };
  const later = (ms, f) => runTimers.push(setTimeout(f, ms));
  const CHECK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.6 6.3 5 8.6l4.4-5"/></svg>';
  const play = (run) => {
    stop();
    box.innerHTML = `<p class="run__q">${esc(run.q)}</p>` +
      `<ol class="run__steps">${run.steps.map(([h, d]) => `<li data-s="wait"><i>${CHECK}</i><span><b>${esc(h)}</b><small>${esc(d)}</small></span></li>`).join("")}</ol>` +
      `<p class="run__a"></p><p class="run__foot"><span>${esc(t.work.runNote)}</span><button type="button" class="run__replay" hidden>↻ ${esc(t.work.replay)}</button></p>`;
    const steps = [...box.querySelectorAll("li")];
    const answer = box.querySelector(".run__a");
    const replay = box.querySelector(".run__replay");
    replay.addEventListener("click", () => play(run));
    const done = () => { replay.hidden = false; };
    if (still()) {
      steps.forEach((li) => (li.dataset.s = "done"));
      answer.textContent = run.a;
      done();
      return;
    }
    const STEP = 820;
    steps.forEach((li, k) => {
      later(380 + k * STEP, () => (li.dataset.s = "doing"));
      later(380 + k * STEP + 640, () => (li.dataset.s = "done"));
    });
    const chars = [...run.a];
    let n = 0;
    const type = () => {
      n = Math.min(chars.length, n + 2);
      answer.textContent = chars.slice(0, n).join("");
      if (n < chars.length) later(34, type);
      else done();
    };
    later(380 + steps.length * STEP + 180, type);
  };
  return { play, stop };
};
