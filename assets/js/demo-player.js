(() => {
  const videos = [...document.querySelectorAll('.demo__player')];
  if (!videos.length) return;

  const ua = navigator.userAgent;
  const embeddedIPhone = /iPhone|iPod/.test(ua) && /MicroMessenger|Lark|Feishu/i.test(ua);
  const libraryUrl = new URL('vendor/hls-1.7.4.light.min.js', document.currentScript.src).href;
  const nativeHls = videos[0].canPlayType('application/vnd.apple.mpegurl');

  // 同时只播一个
  for (const video of videos) {
    video.addEventListener('play', () => {
      for (const other of videos) if (other !== video && !other.paused) other.pause();
    });
  }

  // 开始播放、看完时通知服务器，供统计
  for (const video of videos) {
    const id = video.dataset.video;
    if (!id) continue;
    const sent = new Set();
    const note = (event) => {
      if (sent.has(event)) return;
      sent.add(event);
      new Image().src = `v-log?v=${id}&e=${event}&t=${Date.now()}`;
    };
    video.addEventListener('playing', () => note('play'));
    video.addEventListener('ended', () => note('end'));
    video.addEventListener('timeupdate', () => {
      if (video.duration && video.currentTime / video.duration >= 0.95) note('end');
    });
  }

  // 依次尝试：CDN 的 HLS → 本站 HLS → MP4，出错就换下一个接着播
  function setup(video, Hls) {
    const hlsSrc = video.querySelector('source[type="application/vnd.apple.mpegurl"]').src;
    const mp4Src = video.querySelector('source[type="video/mp4"]').src;
    const abs = (url) => new URL(url, location.href).href;
    const chain = [{ kind: 'hls', url: hlsSrc }];
    if (video.dataset.originHls) chain.push({ kind: 'hls', url: abs(video.dataset.originHls) });
    chain.push({ kind: 'mp4', url: video.dataset.originMp4 ? abs(video.dataset.originMp4) : mp4Src });
    const canHlsJs = !nativeHls && Hls && Hls.isSupported();
    let step = -1;
    let hls = null;
    // 出错时浏览器会先暂停，所以另记播放意图
    let wanted = false;
    video.addEventListener('play', () => { wanted = true; });
    video.addEventListener('pause', () => { if (!video.error) wanted = false; });

    function go(i, keep) {
      const c = chain[i];
      if (!c || i <= step) return;
      const position = keep ? video.currentTime : 0;
      const resume = keep && (wanted || !video.paused);
      step = i;
      if (hls) { hls.destroy(); hls = null; }

      if (c.kind === 'hls' && !nativeHls) {
        if (!canHlsJs) { go(i + 1, keep); return; }
        hls = new Hls({
          autoStartLoad: false,
          startLevel: -1,
          capLevelToPlayerSize: false,
          capLevelOnFPSDrop: false,
          maxBufferLength: 30,
          backBufferLength: 15,
        });
        video.dataset.playback = i ? 'hls-js-origin' : 'hls-js';
        let started = false;
        const start = () => { if (!started) { started = true; hls.startLoad(position > 0 ? position : -1); } };
        if (keep) start();
        else video.addEventListener('play', start, { once: true });
        hls.on(Hls.Events.ERROR, (_event, data) => { if (data.fatal) go(i + 1, true); });
        hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
          // 本站出口只有约 3 Mbps，从最低档起步
          const byWidth = data.levels.map((level, n) => [level.width, n]).sort((a, b) => a[0] - b[0]);
          const hd = byWidth.find(([w]) => w >= 1600) || byWidth[byWidth.length - 1];
          hls.startLevel = i === 0 ? hd[1] : byWidth[0][1];
          if (resume || !video.paused) { start(); video.play().catch(() => {}); }
        });
        hls.loadSource(c.url);
        hls.attachMedia(video);
        return;
      }

      video.dataset.playback = c.kind === 'mp4' ? 'mp4-fallback' : i ? 'native-hls-origin' : 'native-hls';
      video.src = c.url;
      if (keep) {
        video.addEventListener('loadedmetadata', () => {
          if (position > 0 && position < video.duration) video.currentTime = position;
          if (resume) video.play().catch(() => {});
        }, { once: true });
        video.load();
      }
    }

    video.addEventListener('error', () => { if (!hls) go(step + 1, true); });
    go(0, false);
  }

  // iPhone 内嵌播放会画面卡住，改用系统全屏
  if (!embeddedIPhone) {
    for (const video of videos) {
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
    }
  }

  if (nativeHls) {
    for (const video of videos) setup(video);
    return;
  }

  const library = document.createElement('script');
  library.src = libraryUrl;
  library.onerror = () => { for (const video of videos) setup(video, null); };
  library.onload = () => { for (const video of videos) setup(video, window.Hls); };
  document.head.appendChild(library);
})();
