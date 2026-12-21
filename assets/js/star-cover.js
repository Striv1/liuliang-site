// 精华版封面：WebGL 星空；看不见时停，不支持时用静态渐变
(() => {
  const cover = document.querySelector(".n-cover");
  if (!cover) return;
  const video = cover.parentElement.querySelector("video");
  const cv = cover.querySelector("canvas");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const sky = (() => {
    const gl = cv.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) return null;
    let seed = 7;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const h = gl.createShader(t);
        gl.shaderSource(h, s);
        gl.compileShader(h);
        if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
        gl.attachShader(p, h);
      }
      gl.linkProgram(p);
      return p;
    };
    // 背景：深蓝的天光和星球顶上那颗亮点（光芒、横竖两道光、一圈光晕）
    const bg = prog("attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}", `precision highp float;uniform vec2 R;uniform float T,A,K;
      float g(float x,float s){return exp(-x*x/(s*s));}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 p=vec2(gl_FragCoord.x,R.y*K-gl_FragCoord.y)/K;float ay=A*R.y,dx=p.x-R.x*.5,dy=p.y-ay,u=R.y/900.;vec3 c=vec3(0);
        c+=vec3(.008,.040,.082)*g(dx,R.x*.52)*g(dy-R.y*.14,R.y*.36);
        c+=vec3(.010,.055,.110)*g(dx,R.x*.22)*g(dy-R.y*.02,R.y*.13);
        float q=.94+.06*sin(T*.7),d=length(vec2(dx,dy+3.*u));
        c+=vec3(.16,.46,.85)*(.60*exp(-d/(30.*u))+.20*exp(-d/(80.*u)))*q;
        c+=vec3(.5,.76,1.)*.7*exp(-abs(dx)/(1.*u))*exp(-abs(dy)/(46.*u))*q;
        c+=vec3(.42,.7,1.)*.42*exp(-abs(dy+3.*u)/(1.*u))*exp(-abs(dx)/(66.*u))*q;
        c+=vec3(.86,.94,1.)*.95*g(d,11.*u);
        float an=atan(dy+3.*u,dx);c+=vec3(.30,.62,1.)*.20*exp(-d/(58.*u))*pow(.5+.5*sin(an*17.+sin(an*5.)*2.),6.)*q;
        c*=1.-.55*smoothstep(.82,1.,p.y/R.y);c+=(h(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(c,1);}`);
    // 星点：铺在慢慢自转的星球表面，各自闪烁；鼠标经过时轻轻让开
    const pt = prog(`attribute vec4 a,b;uniform vec2 R;uniform float T,A,K;uniform vec3 M;varying vec3 C;varying float G;
      void main(){float ay=A*R.y,u=R.y/900.,al=b.w;vec2 p;G=step(8.,b.x);float tw=.72+.28*sin(T*(.5+b.z*1.3)+b.z*40.);
        float A0=max(R.x*.64,R.y*.62),B0=R.y*.95;
        if(a.w<.5){float th=a.y+T*.017,s=sqrt(1.-a.x*a.x);vec3 q=vec3(s*cos(th),a.x,s*sin(th));float ct=.94,st=.34;
          float Y=q.y*ct+q.z*st,Z=q.z*ct-q.y*st;p=vec2(R.x*.5+A0*q.x*a.z,ay+B0*(1.-Y*a.z));
          float dep=(p.y-ay)/(R.y-ay),side=1.-min(1.,abs(p.x-R.x*.5)/(R.x*.56));
          al*=smoothstep(-.12,.1,Z)*(.34+.66*side)*mix(1.,.34,clamp(dep,0.,1.));
        }else p=vec2(a.x*R.x,a.y*ay*1.02);
        vec2 m=p-M.xy;float f=exp(-dot(m,m)/(pow(R.y*.17,2.)));p+=(m/(length(m)+18.)*R.y*.085+vec2(0.,R.y*.035))*f*M.z;
        C=b.y<.5?vec3(.36,.66,1.):b.y<1.5?vec3(.80,.91,1.):vec3(1.,.73,.52);if(b.y<1.5)C=mix(C,vec3(.86,.91,1.),.42*exp(-pow((p.x-R.x*.5)/(R.x*.2),2.)));C*=al*tw;
        gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0,1);gl_PointSize=max(1.,b.x*K*u);}`,
      "precision mediump float;varying vec3 C;varying float G;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float f=G>.5?(1.-smoothstep(.09,.15,d))+.62*exp(-d*5.2)*(1.-d):1.-smoothstep(.45,1.,d);gl_FragColor=vec4(C*f,1);}");
    const quad = gl.createBuffer(), buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const U = (p) => ["R", "T", "A", "K", "M"].map((n) => gl.getUniformLocation(p, n));
    const ub = U(bg), up = U(pt), lp = gl.getAttribLocation(bg, "p"), la = gl.getAttribLocation(pt, "a"), lb = gl.getAttribLocation(pt, "b");
    const APEX = 0.5;
    let W = 1600, H = 900, k = 1, raf = 0, count = 0, mx = 0, my = 0, tx = 0, ty = 0, ms = 0, ts = 0;
    // 星点多少按封面面积算：大屏和原版一样密，手机上少一些，不糊成一片也不卡
    const fill = () => {
      seed = 7;
      const n = Math.round(Math.min(84000, Math.max(16000, 84000 * (W * H) / (1600 * 900) * 1.8)));
      const V = [], col = () => { const c = r(); return c < 0.06 ? 2 : c < 0.34 ? 1 : 0; };
      for (let i = 0; i < n; i++) { const s = r(); V.push(0.12 + r() * 0.88, r() * 6.2832, 1 + (r() + r() + r() - 1.5) * 0.035, 0, 1.9 + s * s * s * s * 3.8, col(), r(), 0.62 + r() * 0.75); }
      for (let i = 0; i < 300; i++) V.push(0.12 + r() * 0.88, r() * 6.2832, 1 + (r() - 0.3) * 0.17, 0, 34 + r() * r() * 84, r() < 0.5 ? 2 : r() < 0.6 ? 0 : 1, r(), 1.05);
      for (let i = 0; i < 260; i++) V.push(r(), 0.25 + r() * 0.75, 0, 1, 1 + r() * 1.3, 0, r(), 0.14 + r() * 0.3);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
      count = V.length / 8;
    };
    cover.addEventListener("pointermove", (e) => {
      const b = cv.getBoundingClientRect();
      tx = (e.clientX - b.left) * W / b.width; ty = (e.clientY - b.top) * H / b.height;
      if (ms < 0.02) { mx = tx; my = ty; }
      ts = 1;
    }, { passive: true });
    cover.addEventListener("pointerleave", () => (ts = 0));
    const frame = (t) => {
      mx += (tx - mx) * 0.07; my += (ty - my) * 0.07; ms += (ts - ms) * 0.05;
      gl.viewport(0, 0, cv.width, cv.height);
      const set = (u) => { gl.uniform2f(u[0], W, H); gl.uniform1f(u[1], t); gl.uniform1f(u[2], APEX); gl.uniform1f(u[3], k); if (u[4]) gl.uniform3f(u[4], mx, my, ms); };
      gl.disable(gl.BLEND); gl.useProgram(bg); set(ub);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pt); set(up);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(la); gl.enableVertexAttribArray(lb);
      gl.vertexAttribPointer(la, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(lb, 4, gl.FLOAT, false, 32, 16);
      gl.drawArrays(gl.POINTS, 0, count);
    };
    const loop = (n) => { frame(n / 1000); raf = still ? 0 : requestAnimationFrame(loop); };
    return {
      size(w, h, s) {
        const changed = Math.abs(w * h - W * H) > W * H * 0.2 || !count;
        W = w; H = h; k = s;
        const a = Math.round(w * s), b = Math.round(h * s);
        if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; }
        if (changed) fill();
        frame(performance.now() / 1000);
      },
      play() { if (!raf && !still) loop(performance.now()); },
      stop() { cancelAnimationFrame(raf); raf = 0; },
    };
  })();
  if (!sky) cover.classList.add("is-flat");

  let visible = false, gone = false;
  const run = () => { if (!sky) return; if (visible && !gone && !document.hidden) sky.play(); else sky.stop(); };
  if (sky) {
    new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width && height) sky.size(width, height, Math.min(devicePixelRatio || 1, 2));
    }).observe(cover);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(cover);
    document.addEventListener("visibilitychange", run);
  }

  const hide = () => {
    if (gone) return;
    gone = true;
    cover.classList.add("is-gone");
    cover.setAttribute("aria-hidden", "true");
    cover.tabIndex = -1;
    run();
  };
  cover.addEventListener("click", () => {
    hide();
    video.play().catch(() => {});
  });
  video.addEventListener("play", hide);
})();
