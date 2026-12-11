(() => {
  const videos = [...document.querySelectorAll('.demo__player')];
  if (!videos.length) return;

  const ua = navigator.userAgent;
  const embeddedIPhone = /iPhone|iPod/.test(ua) && /MicroMessenger|Lark|Feishu/i.test(ua);
  const libraryUrl = new URL('vendor/hls-1.7.4.light.min.js', document.currentScript.src).href;
  const nativeHls = videos[0].canPlayType('application/vnd.apple.mpegurl');

  // 页面上有精华版和完整实录两个播放器：开始播一个时，暂停另一个
  for (const video of videos) {
    video.addEventListener('play', () => {
      for (const other of videos) if (other !== video && !other.paused) other.pause();
    });
  }

  function setup(video, Hls) {
    const playlist = video.querySelector('source[type="application/vnd.apple.mpegurl"]').src;
    const mp4 = video.querySelector('source[type="video/mp4"]').src;
    let hls;
    let fallbackUsed = false;

    function useMp4() {
      if (fallbackUsed) return;
      fallbackUsed = true;
      const position = video.currentTime;
      const resume = !video.paused;
      if (hls) hls.destroy();
      video.dataset.playback = 'mp4-fallback';
      video.src = mp4;
      video.addEventListener('loadedmetadata', () => {
        if (position > 0 && position < video.duration) video.currentTime = position;
        if (resume) video.play().catch(() => {});
      }, { once: true });
      video.load();
    }

    // Safari/iOS handles adaptive streaming and audio through its native player.
    // Do not introduce MediaSource or a JavaScript decoder in that path.
    if (nativeHls) {
      video.dataset.playback = 'native-hls';
      video.addEventListener('error', useMp4, { once: true });
      video.querySelector('source[type="application/vnd.apple.mpegurl"]')
        .addEventListener('error', useMp4, { once: true });
      return;
    }

    if (!Hls || !Hls.isSupported()) {
      useMp4();
      return;
    }
    const resume = !video.paused;
    hls = new Hls({
      autoStartLoad: false,
      startLevel: -1,
      capLevelToPlayerSize: false,
      capLevelOnFPSDrop: false,
      maxBufferLength: 30,
      backBufferLength: 15,
    });
    video.dataset.playback = 'hls-js';
    video.addEventListener('play', () => hls.startLoad(), { once: true });
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) useMp4();
    });
    hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
      // Start at the middle tier so the first frames arrive quickly; ABR still
      // climbs to the untouched original when the network keeps up.
      const byWidth = data.levels.map((level, i) => [level.width, i]).sort((a, b) => a[0] - b[0]);
      hls.startLevel = byWidth[Math.floor(byWidth.length / 2)][1];
      if (resume || !video.paused) {
        hls.startLoad();
        video.play().catch(() => {});
      }
    });
    hls.loadSource(playlist);
    hls.attachMedia(video);
  }

  // Let iPhone app webviews use the system fullscreen video surface. Inline
  // playback was reported to keep playing audio while the picture froze.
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

  // Other browsers share the same native video controls; HLS.js only supplies
  // the adaptive stream. Keep this dependency local and off the iPhone path.
  const library = document.createElement('script');
  library.src = libraryUrl;
  library.onerror = () => { for (const video of videos) setup(video, null); };
  library.onload = () => { for (const video of videos) setup(video, window.Hls); };
  document.head.appendChild(library);
})();
