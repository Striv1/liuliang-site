// 磨砂玻璃地面：你从玻璃下面往上看，看到踩在上面的人。
// 贴着玻璃的鞋底又黑又清晰，离玻璃越高越模糊、越淡；同时因为透视，高处的身体
// 会缩小并偏向视点正下方，所以腿看起来像向上汇聚的柱子。
// 每个身体由一组胶囊体组成（单位：米），每帧传给 GPU，逐像素算遮挡，
// 再叠加半色调网点和 ASCII 颗粒。
(() => {
  const glass = document.getElementById("glass");
  const overlay = document.getElementById("overlay");
  const gl = glass.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) { glass.style.display = "none"; overlay.style.display = "none"; return; }
  const ctx = overlay.getContext("2d");

  const site = window.SITE;
  const lang = document.documentElement.dataset.lang;
  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const params = new URLSearchParams(location.search);

  const MAX_CAPSULES = 105;
  const LOBE = Math.tan(13 * DEG); // 玻璃散射的张角，决定模糊随高度增长的速度
  const EDGE = 0.015;              // 贴地时的边缘柔化，米
  const SHADOW_SCALE = 0.5;
  const TIME_SCALE = 0.85;
  const GLYPHS = "-=+:*#x.:oO"; // ASCII 颗粒用的字符


  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rand = (a, b) => a + Math.random() * (b - a);
  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // ---------- 着色器 ----------
  const VERTEX = `#version 300 es
    in vec2 aPos;
    void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

  const SHADOW_FRAGMENT = `#version 300 es
    precision highp float;
    #define MAX ${MAX_CAPSULES}
    uniform vec4 uA[MAX];
    uniform vec4 uB[MAX];
    uniform int uCount;
    uniform float uScale;
    uniform float uTargetHeight;
    uniform float uPxPerM;
    out vec4 outColor;

    float erfApprox(float x) {
      x = clamp(x, -3.5, 3.5);
      return tanh(x * (1.128 + 0.1 * x * x));
    }

    void main() {
      vec2 p = vec2(gl_FragCoord.x, uTargetHeight - gl_FragCoord.y) / uScale;
      float light = 1.0;
      for (int i = 0; i < uCount; i++) {
        vec4 a = uA[i];
        vec4 b = uB[i];
        vec2 pa = p - a.xy;
        vec2 ba = b.xy - a.xy;
        float t = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
        float s = mix(a.w, b.w, t);
        float r = mix(a.z, b.z, t);
        float d = length(pa - ba * t);
        if (d > r + 3.2 * s) continue;
        float q = 0.7071 / s;
        float cover = 0.5 * (erfApprox((d + r) * q) - erfApprox((d - r) * q));
        // 身体越高，受到的环境光越多，影子越淡
        float h = max(s / uPxPerM - ${EDGE.toFixed(3)}, 0.0) / ${LOBE.toFixed(4)};
        float keep = 0.05 + 0.95 * exp(-(h * h) / (0.82 * 0.82));
        light *= 1.0 - cover * keep;
      }
      outColor = vec4(1.0 - light, 0.0, 0.0, 1.0);
    }`;

  const PAGE_FRAGMENT = `#version 300 es
    precision highp float;
    uniform sampler2D uShadow;
    uniform sampler2D uGlyphs;
    uniform vec2 uResolution;
    uniform float uDpr;
    uniform float uDark;
    out vec4 outColor;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    void main() {
      vec2 frag = gl_FragCoord.xy;
      float shadow = texture(uShadow, frag / uResolution).r;
      float tone = pow(shadow, 0.85);

      // 半色调：旋转 45 度的网点，间距 4 个设备像素；网点位置带一点抖动，看起来不那么机械
      vec2 px = frag + (vec2(hash(floor(frag)), hash(floor(frag.yx) + 7.0)) - 0.5) * 0.6;
      vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * px * 6.2832 / 4.0;
      float threshold = mix(0.18, 0.82, 0.5 + 0.25 * (cos(g.x) + cos(g.y))); // 白纸保持白，鞋底保持黑
      float dots = smoothstep(threshold - 0.18, threshold + 0.18, tone);
      float value = mix(tone, dots, 0.3);

      // ASCII 颗粒：每 10 个 CSS 像素一个字符，深浅随机；只刻在灰色里，鞋底保持实心
      vec2 cellSize = vec2(10.0) * max(uDpr, 1.0);
      vec2 cell = floor(frag / cellSize);
      float pick = floor(hash(cell) * ${GLYPHS.length}.0);
      vec2 local = fract(frag / cellSize);
      float glyph = texture(uGlyphs, vec2((pick + local.x) / ${GLYPHS.length}.0, local.y)).r * (0.35 + 0.65 * hash(cell + 7.3));
      value *= 1.0 - 0.8 * glyph * smoothstep(0.95, 0.55, value);

      vec3 page = mix(vec3(248.0 / 255.0), vec3(18.0 / 255.0), uDark);
      vec3 ink = mix(vec3(10.0, 10.0, 14.0), vec3(155.0, 155.0, 167.0), uDark) / 255.0;
      outColor = vec4(mix(page, ink, value * 0.93), 1.0);
    }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    return shader;
  }

  function program(fragment) {
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(prog));
    return prog;
  }

  const shadowProg = program(SHADOW_FRAGMENT);
  const pageProg = program(PAGE_FRAGMENT);
  const uniforms = (prog, names) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)]));
  const shadowU = uniforms(shadowProg, ["uA", "uB", "uCount", "uScale", "uTargetHeight", "uPxPerM"]);
  const pageU = uniforms(pageProg, ["uShadow", "uGlyphs", "uResolution", "uDpr", "uDark"]);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // 字符图集
  const atlas = document.createElement("canvas");
  atlas.width = GLYPHS.length * 24;
  atlas.height = 24;
  const atlasCtx = atlas.getContext("2d");
  atlasCtx.font = '24px "Courier New", ui-monospace, Menlo, monospace';
  atlasCtx.textAlign = "center";
  atlasCtx.textBaseline = "middle";
  atlasCtx.fillStyle = "#000";
  atlasCtx.fillRect(0, 0, atlas.width, atlas.height);
  atlasCtx.fillStyle = "#fff";
  [...GLYPHS].forEach((ch, i) => atlasCtx.fillText(ch, i * 24 + 12, 13));
  const glyphTexture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, glyphTexture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const shadowTexture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  let shadowW = 1, shadowH = 1;

  // ---------- 视图 ----------
  let W = 1, H = 1, dpr = 1, ppm = 280, viewW = 1, viewH = 1, eyeX = 0, eyeY = 0, eyeDepth = 6;

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    glass.width = overlay.width = Math.round(W * dpr);
    glass.height = overlay.height = Math.round(H * dpr);
    // 鞋底的屏幕大小按短边定，手机上按宽度定；0.27 米对应这个像素数
    ppm = (W < 600 ? W * 0.2 : clamp(Math.min(W, H) * 0.11, 70, 120)) / 0.27;
    viewW = W / ppm;
    viewH = H / ppm;
    eyeX = W / 2;
    eyeY = -0.3 * H;
    eyeDepth = Math.hypot(W / 2, H - eyeY) / ppm / 0.55;
    shadowW = Math.max(1, Math.round(W * SHADOW_SCALE));
    shadowH = Math.max(1, Math.round(H * SHADOW_SCALE));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, shadowW, shadowH, 0, gl.RED, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shadowTexture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    planTree();
  }

  const project = (x, y, h) => {
    const k = eyeDepth / (eyeDepth + h);
    return { x: eyeX + (x * ppm - eyeX) * k, y: eyeY + (y * ppm - eyeY) * k, k };
  };

  // ---------- 胶囊体 ----------
  const dataA = new Float32Array(MAX_CAPSULES * 4);
  const dataB = new Float32Array(MAX_CAPSULES * 4);
  let capsuleCount = 0;

  function capsule(ax, ay, ah, ar, bx, by, bh, br) {
    if (capsuleCount >= MAX_CAPSULES) return;
    const a = project(ax, ay, ah), b = project(bx, by, bh);
    const i = capsuleCount++ * 4;
    dataA[i] = a.x; dataA[i + 1] = a.y; dataA[i + 2] = ar * ppm * a.k; dataA[i + 3] = (EDGE + ah * LOBE) * ppm * a.k;
    dataB[i] = b.x; dataB[i + 1] = b.y; dataB[i + 2] = br * ppm * b.k; dataB[i + 3] = (EDGE + bh * LOBE) * ppm * b.k;
  }
  const bone = (a, ar, b, br) => capsule(a.x, a.y, a.h, ar, b.x, b.y, b.h, br);

  // ---------- 步态 ----------
  const THIGH = 0.46, SHANK = 0.45, HIP_HEIGHT = 0.93, HIP_HALF = 0.09, BALL = 0.125, TOE = 0.063; // 加上两端圆头，鞋底全长约 0.25 米
  const STANCE = 0.62, STRIKE_PITCH = 15 * DEG, PUSH_PITCH = -50 * DEG;

  // u 是单只脚在一个步态周期里的相位：0 脚跟落地，STANCE 脚尖离地。
  function footPose(foot, u) {
    let heel, ball, toe, pitch;
    if (u < STANCE) {
      const fx = Math.cos(foot.dir), fy = Math.sin(foot.dir);
      if (u < 0.07) pitch = lerp(STRIKE_PITCH, 0, smooth(0, 0.07, u));
      else if (u < 0.38) pitch = 0;
      else pitch = lerp(0, PUSH_PITCH, smooth(0.38, STANCE, u));
      if (pitch >= 0) {
        heel = { x: foot.x, y: foot.y, h: 0.002 };
        const c = Math.cos(pitch), s = Math.sin(pitch);
        ball = { x: heel.x + fx * BALL * c, y: heel.y + fy * BALL * c, h: 0.002 + BALL * s };
        toe = { x: ball.x + fx * TOE * c, y: ball.y + fy * TOE * c, h: ball.h + TOE * s };
      } else {
        // 脚跟抬起，绕前掌转，脚尖还贴在玻璃上
        ball = { x: foot.x + fx * BALL, y: foot.y + fy * BALL, h: 0.002 };
        const c = Math.cos(pitch), s = -Math.sin(pitch);
        heel = { x: ball.x - fx * BALL * c, y: ball.y - fy * BALL * c, h: 0.002 + BALL * s };
        toe = { x: ball.x + fx * TOE, y: ball.y + fy * TOE, h: 0.002 };
      }
    } else {
      const s = (u - STANCE) / (1 - STANCE);
      const e = s * s * s * (s * (s * 6 - 15) + 10);
      const dir = foot.fromDir + wrapAngle(foot.dir - foot.fromDir) * e;
      const fx = Math.cos(dir), fy = Math.sin(dir);
      pitch = s < 0.25 ? lerp(PUSH_PITCH, -30 * DEG, s / 0.25) : lerp(-30 * DEG, STRIKE_PITCH, smooth(0.25, 0.95, s));
      const c = Math.cos(pitch), sn = Math.sin(pitch);
      const startX = foot.fromX + Math.cos(foot.fromDir) * BALL, startY = foot.fromY + Math.sin(foot.fromDir) * BALL;
      const endC = Math.cos(STRIKE_PITCH), endS = Math.sin(STRIKE_PITCH);
      const endX = foot.x + Math.cos(foot.dir) * BALL * endC, endY = foot.y + Math.sin(foot.dir) * BALL * endC;
      ball = { x: lerp(startX, endX, e), y: lerp(startY, endY, e), h: 0.002 + BALL * endS * s + 0.07 * Math.sin(Math.PI * s) };
      heel = { x: ball.x - fx * BALL * c, y: ball.y - fy * BALL * c, h: Math.max(0.002, ball.h - BALL * sn) };
      const toePitch = Math.max(pitch, -12 * DEG);
      toe = { x: ball.x + fx * TOE * Math.cos(toePitch), y: ball.y + fy * TOE * Math.cos(toePitch), h: Math.max(0.002, ball.h + TOE * Math.sin(toePitch)) };
    }
    const dx = ball.x - heel.x, dy = ball.y - heel.y, dh = ball.h - heel.h;
    const len = Math.hypot(dx, dy, dh) || 1;
    // 脚踝在脚跟前上方
    const ankle = {
      x: heel.x + (dx / len) * 0.05 - (dx / len) * (dh / len) * 0.08,
      y: heel.y + (dy / len) * 0.05 - (dy / len) * (dh / len) * 0.08,
      h: heel.h + (dh / len) * 0.05 + 0.08,
    };
    return { heel, ball, toe, ankle };
  }

  // 两段式腿：已知髋和脚踝，求膝盖。
  function kneeOf(hip, ankle, fx, fy) {
    let dx = ankle.x - hip.x, dy = ankle.y - hip.y, dh = ankle.h - hip.h;
    const len = Math.max(Math.hypot(dx, dy, dh), 0.001);
    const reach = Math.min(len, (THIGH + SHANK) * 0.998);
    dx /= len; dy /= len; dh /= len;
    const along = (THIGH * THIGH - SHANK * SHANK + reach * reach) / (2 * reach);
    const out = Math.sqrt(Math.max(THIGH * THIGH - along * along, 0));
    const proj = fx * dx + fy * dy;
    let bx = fx - proj * dx, by = fy - proj * dy, bh = -proj * dh;
    const bl = Math.hypot(bx, by, bh) || 1;
    bx /= bl; by /= bl; bh /= bl;
    return { x: hip.x + dx * along + bx * out, y: hip.y + dy * along + by * out, h: hip.h + dh * along + bh * out };
  }

  // ---------- 行人 ----------
  const people = [];

  const ENTRY = 0.55, EXIT = 1.1, BEYOND = 1.8;
  let nextArrival = 0;

  // 在几条候选路线里，挑离同方向的人最远的一条
  function freeLane(axis, candidate) {
    let best = candidate(), bestGap = -1;
    for (let i = 0; i < 8; i++) {
      const lane = candidate();
      let gap = Infinity;
      for (const other of people) {
        if (other.axis === axis && other.lane !== undefined) gap = Math.min(gap, Math.abs(other.lane - lane));
      }
      if (gap > bestGap) { best = lane; bestGap = gap; }
    }
    return best;
  }

  // 多数人横着穿过屏幕，少数人竖着走；竖着走的优先走卡片两侧
  function aimAcross(p, fromStart) {
    const sideW = (W - 620) / 2 / ppm;
    const forward = Math.random() < 0.5;
    p.axis = Math.random() < (W >= 600 ? 0.35 : 0.5) ? "v" : "h";
    if (p.axis === "h") {
      p.lane = freeLane("h", () => rand(0.3, viewH - 0.3));
      if (fromStart) { p.x = forward ? -ENTRY : viewW + ENTRY; p.y = p.lane; }
      p.tx = forward ? viewW + BEYOND : -BEYOND;
      p.ty = clamp(p.lane + rand(-0.35, 0.35), 0.2, viewH - 0.2);
    } else {
      const band = () => (Math.random() < 0.5 ? rand(0.15, sideW) : viewW - rand(0.15, sideW));
      p.lane = freeLane("v", sideW > 0.5 ? band : () => rand(0.25, viewW - 0.25));
      if (fromStart) { p.x = p.lane; p.y = forward ? -ENTRY : viewH + ENTRY; }
      p.tx = clamp(p.lane + rand(-0.15, 0.15), 0.1, viewW - 0.1);
      p.ty = forward ? viewH + BEYOND : -BEYOND;
    }
    if (fromStart) p.dir = Math.atan2(p.ty - p.y, p.tx - p.x);
  }

  function plantFeet(p) {
    const fx = Math.cos(p.dir), fy = Math.sin(p.dir);
    const makeFoot = (side, u) => {
      const stride = p.speed * p.cycle;
      // 支撑脚随周期从身前退到身后；开场就在半空的脚，目标是它接下来要落的位置
      const offset = u < STANCE ? (0.31 - u) * stride : (1.31 - u) * stride;
      const x = p.x + fx * (offset - 0.08) - fy * side * 0.085;
      const y = p.y + fy * (offset - 0.08) + fx * side * 0.085;
      return { side, x, y, dir: p.dir + side * 6 * DEG, fromX: x - fx * stride, fromY: y - fy * stride, fromDir: p.dir + side * 6 * DEG, wasSwinging: u >= STANCE };
    };
    p.feet = [makeFoot(-1, p.phase % 1), makeFoot(1, (p.phase + 0.5) % 1)];
  }

  function spawn(p, inView) {
    p.rate = 1;
    p.settle = 0;
    // 放松的散步：一个步态周期（两步）约 1.25 秒、1.16 米，个子高的人步子大一点
    p.cycle = 1.25 * rand(0.94, 1.06);
    p.speed = (1.16 * rand(0.92, 1.06)) / p.cycle;
    p.phase = Math.random();
    p.wander = rand(0, TAU);
    p.lockAt = simTime;
    aimAcross(p, true);
    if (inView) {
      // 打开页面时就让人影出现在卡片两侧
      const sideW = (W - 620) / 2 / ppm;
      p.waiting = 0;
      if (p.axis === "h") p.x = sideW > 0.3 ? (Math.random() < 0.5 ? rand(0.1, sideW) : viewW - rand(0.1, sideW)) : rand(0.3, viewW - 0.3);
      else p.y = rand(0.3, viewH - 0.3);
    } else {
      // 入场时间均匀错开，画面不会一会儿挤一会儿空
      const crossing = (viewW + ENTRY + EXIT) / 0.92;
      nextArrival = Math.max(simTime, nextArrival) + (crossing / people.length) * rand(0.75, 1.25);
      p.waiting = Math.max(0.1, nextArrival - simTime);
    }
    plantFeet(p);
    p.box = null;
    p.poses = null;
  }

  function stepWalker(p, dt) {
    if (p.waiting > 0) { p.waiting -= dt; return; }
    // 被选中就停下：悬空的脚先落地，双脚都踩稳后才站住，身体和步子同步放慢，脚不会打滑
    const stopping = hovered === p;
    const inAir = p.feet.some((foot) => (p.phase + (foot.side > 0 ? 0.5 : 0)) % 1 >= STANCE);
    if (stopping) p.rate = inAir ? Math.max(0.6, p.rate - dt * 2.5) : Math.max(0, p.rate - dt * 6);
    else if (p.settle < 0.05) p.rate = Math.min(1, p.rate + dt * 2.5);
    p.settle = clamp(p.settle + (stopping && p.rate === 0 ? dt * 4 : -dt * 6), 0, 1);
    if (p.rate === 0) return;
    const d = dt * p.rate;
    const toTarget = Math.atan2(p.ty - p.y, p.tx - p.x);
    p.wander += d * 0.5;
    let want = toTarget + Math.sin(p.wander) * 0.15;
    for (const other of [...people, ...cats]) {
      if (other === p || other.waiting > 0) continue;
      const dx = p.x - other.x, dy = p.y - other.y, dist = Math.hypot(dx, dy);
      if (dist < 1.1 && dist > 0.01) want += wrapAngle(Math.atan2(dy, dx) - want) * 0.55 * (1 - dist / 1.1);
    }
    p.dir += clamp(wrapAngle(want - p.dir), -1, 1) * Math.min(d * 1.1, 1);
    p.x += Math.cos(p.dir) * p.speed * d;
    p.y += Math.sin(p.dir) * p.speed * d;
    p.phase = (p.phase + d / p.cycle) % 1;

    const stride = p.speed * p.cycle;
    for (const foot of p.feet) {
      const u = (p.phase + (foot.side > 0 ? 0.5 : 0)) % 1;
      const swinging = u >= STANCE;
      if (swinging && !foot.wasSwinging) {
        // 刚离地：决定下一次落在哪里
        foot.fromX = foot.x; foot.fromY = foot.y; foot.fromDir = foot.dir;
        const lead = stride * 0.69;
        const fx = Math.cos(p.dir), fy = Math.sin(p.dir);
        foot.x = p.x + fx * (lead - 0.08) - fy * foot.side * 0.085;
        foot.y = p.y + fy * (lead - 0.08) + fx * foot.side * 0.085;
        foot.dir = p.dir + foot.side * 6 * DEG;
      }
      foot.wasSwinging = swinging;
    }
    if (p.x < -EXIT || p.y < -EXIT || p.x > viewW + EXIT || p.y > viewH + EXIT) spawn(p, false);
  }

  function drawWalker(p) {
    if (p.waiting > 0) return;
    const fx = Math.cos(p.dir), fy = Math.sin(p.dir);
    const lx = -fy, ly = fx;
    const swing = Math.sin(p.phase * TAU);
    const sway = 0.018 * swing;
    const pelvis = { x: p.x + lx * sway, y: p.y + ly * sway, h: HIP_HEIGHT + 0.018 * Math.cos(p.phase * TAU * 2) };
    const yaw = 0.09 * swing;
    p.poses = [];
    const hips = [];
    for (const foot of p.feet) {
      const u = (p.phase + (foot.side > 0 ? 0.5 : 0)) % 1;
      // 站定时把两只脚慢慢放平
      const pose = footPose(foot, u < STANCE ? lerp(u, 0.2, smooth(0, 1, p.settle)) : u);
      const hip = {
        x: pelvis.x + lx * foot.side * HIP_HALF + fx * foot.side * yaw * HIP_HALF,
        y: pelvis.y + ly * foot.side * HIP_HALF + fy * foot.side * yaw * HIP_HALF,
        h: pelvis.h - foot.side * 0.012 * swing,
      };
      const knee = kneeOf(hip, pose.ankle, fx, fy);
      const arch = { x: lerp(pose.heel.x, pose.ball.x, 0.55), y: lerp(pose.heel.y, pose.ball.y, 0.55), h: lerp(pose.heel.h, pose.ball.h, 0.55) };
      bone(pose.heel, 0.028, arch, 0.023);
      bone(arch, 0.023, pose.ball, 0.042);
      bone(pose.ball, 0.042, pose.toe, 0.034);
      pose.side = foot.side;
      bone(pose.ankle, 0.032, knee, 0.055);
      bone(knee, 0.058, hip, 0.08);
      pose.u = u;
      p.poses.push(pose);
      hips.push(hip);
    }
    bone(hips[0], 0.09, hips[1], 0.09);
    const chest = { x: pelvis.x + fx * 0.03, y: pelvis.y + fy * 0.03, h: pelvis.h + 0.52 };
    bone({ x: pelvis.x, y: pelvis.y, h: pelvis.h + 0.04 }, 0.12, chest, 0.13);
    p.top = project(chest.x, chest.y, chest.h * 0.6);
  }

  // ---------- 猫：偶尔穿过玻璃 ----------
  const cats = [];
  let nextCatAt = rand(6, 12);

  function spawnCat() {
    const cat = { waiting: 0, speed: rand(0.5, 0.62), phase: 0, wander: rand(0, TAU) };
    aimAcross(cat, true);
    const fx = Math.cos(cat.dir), fy = Math.sin(cat.dir);
    cat.paws = [[-1, -0.17, 0], [-1, 0.17, 0.25], [1, -0.17, 0.5], [1, 0.17, 0.75]].map(([side, along, offset]) => ({
      side, along, offset, wasSwinging: false,
      x: cat.x + fx * along - fy * side * 0.025, y: cat.y + fy * along + fx * side * 0.025,
      fromX: cat.x + fx * along, fromY: cat.y + fy * along,
    }));
    cats.push(cat);
  }

  function stepCat(cat, dt) {
    cat.wander += dt * 0.7;
    const want = Math.atan2(cat.ty - cat.y, cat.tx - cat.x) + Math.sin(cat.wander) * 0.3;
    cat.dir += clamp(wrapAngle(want - cat.dir), -1, 1) * Math.min(dt * 1.4, 1);
    cat.x += Math.cos(cat.dir) * cat.speed * dt;
    cat.y += Math.sin(cat.dir) * cat.speed * dt;
    cat.phase = (cat.phase + (dt * cat.speed) / 0.42) % 1;
    const fx = Math.cos(cat.dir), fy = Math.sin(cat.dir);
    for (const paw of cat.paws) {
      const u = (cat.phase + paw.offset) % 1;
      const swinging = u >= 0.6;
      if (swinging && !paw.wasSwinging) {
        paw.fromX = paw.x; paw.fromY = paw.y;
        const lead = 0.42 * 0.7 * 0.92;
        paw.x = cat.x + fx * (paw.along + lead) - fy * paw.side * 0.022;
        paw.y = cat.y + fy * (paw.along + lead) + fx * paw.side * 0.022;
      }
      paw.wasSwinging = swinging;
    }
    if (cat.x < -2 || cat.y < -2 || cat.x > viewW + 2 || cat.y > viewH + 2) {
      cats.splice(cats.indexOf(cat), 1);
      nextCatAt = simTime + rand(25, 50);
    }
  }

  function drawCat(cat) {
    const fx = Math.cos(cat.dir), fy = Math.sin(cat.dir);
    const at = (along, side, h) => ({ x: cat.x + fx * along - fy * side, y: cat.y + fy * along + fx * side, h });
    for (const paw of cat.paws) {
      const u = (cat.phase + paw.offset) % 1;
      let x = paw.x, y = paw.y, h = 0.002;
      if (u >= 0.6) {
        const s = (u - 0.6) / 0.4, e = smooth(0, 1, s);
        x = lerp(paw.fromX, paw.x, e); y = lerp(paw.fromY, paw.y, e); h = 0.002 + 0.04 * Math.sin(Math.PI * s);
      }
      const paw2 = { x: x + fx * 0.035, y: y + fy * 0.035, h };
      bone({ x, y, h }, 0.015, paw2, 0.018);
      bone({ x, y, h: h + 0.01 }, 0.012, at(paw.along, paw.side * 0.03, 0.22), 0.022);
    }
    const haunch = at(-0.17, 0, 0.23), chest = at(0.17, 0, 0.24), head = at(0.3, 0, 0.29);
    bone(haunch, 0.05, chest, 0.045);
    bone(chest, 0.035, head, 0.04);
    const sway = Math.sin(simTime * 1.8) * 0.05;
    bone(haunch, 0.012, at(-0.3, sway, 0.36), 0.009);
    bone(at(-0.3, sway, 0.36), 0.009, at(-0.3, sway * 2, 0.5), 0.008);
  }

  // ---------- 树：呼应照片里湖边的那几棵 ----------
  let tree = null;

  function planTree() {
    if (W < 1200) { tree = null; return; }
    const x = viewW - 0.18, y = viewH - 0.08;
    const parts = [];
    const add = (a, ar, b, br) => parts.push([a, ar, b, br]);
    const trunkTop = { x: x - 0.05, y: y - 0.05, h: 2.1 };
    add({ x, y, h: 0.002 }, 0.1, { x, y, h: 0.8 }, 0.09);
    add({ x, y, h: 0.8 }, 0.09, trunkTop, 0.07);
        for (let i = 0; i < 4; i++) {
      const a = -2.9 + i * 0.6;
      const end = { x: x + Math.cos(a) * 1.1, y: y + Math.sin(a) * 1.1, h: 2.7 };
      add(trunkTop, 0.06, end, 0.022);
      add(end, 0.012, { x: end.x + Math.cos(a) * 0.3, y: end.y + Math.sin(a) * 0.3, h: 0.5 }, 0.006);
      add(end, 0.012, { x: end.x - Math.sin(a) * 0.35, y: end.y + Math.cos(a) * 0.35, h: 0.25 }, 0.006);
    }
    tree = parts;
  }

  // ---------- 叠加层：追踪框、标签、选中轮廓 ----------
  const NOISE = "!<>-_\\/[]{}=+*^?#:.";
  const WIDE_NOISE = "＃＊＋－／＼＜＞＝？：";
  const labelOf = (p) => site.projects[p.index][lang].name;
  const refOf = (p) => String(p.index + 1).padStart(2, "0");
  const toneOf = (p) => site.projects[p.index].color;
  const isWide = (ch) => ch.charCodeAt(0) > 0x2e7f;
  const isQuiet = (ch) => /[\s,.;:!?，。；：！？、]/.test(ch);

  function scramble(text, progress) {
    const locked = Math.floor(progress * text.length);
    let out = "";
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (i < locked || isQuiet(ch)) out += ch;
      else if (isWide(ch)) out += WIDE_NOISE[Math.floor(Math.random() * WIDE_NOISE.length)];
      else out += NOISE[Math.floor(Math.random() * NOISE.length)];
    }
    return out;
  }

  function footBox(p) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const pose of p.poses) {
      for (const point of [pose.heel, pose.toe, pose.ball]) {
        const s = project(point.x, point.y, point.h);
        x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y);
        x1 = Math.max(x1, s.x); y1 = Math.max(y1, s.y);
      }
    }
    return { x0, y0, x1, y1 };
  }

  function drawBrackets(x0, y0, x1, y1, size) {
    ctx.beginPath();
    for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
      ctx.moveTo(x + sx * size, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + sy * size);
    }
    ctx.stroke();
  }

  function drawSole(pose, tone, time) {
    const lifted = Math.max(pose.heel.h, pose.toe.h);
    const fade = 1 - smooth(0.02, 0.12, lifted);
    if (fade <= 0.02) return;
    const a = project(pose.heel.x, pose.heel.y, pose.heel.h), b = project(pose.toe.x, pose.toe.y, pose.toe.h);
    const midX = (a.x + b.x) / 2, midY = (a.y + b.y) / 2;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const half = Math.hypot(b.x - a.x, b.y - a.y) / 2;
    ctx.save();
    ctx.translate(midX, midY);
    ctx.rotate(angle);
    // 沿鞋底外形画一圈：窄脚跟、内侧收进的足弓、宽前掌、圆脚尖
    const sign = pose.side || 1;
    const pill = (grow) => {
      const len = half + 0.045 * ppm + grow;
      const w = (v) => v * ppm + grow;
      const outer = [[-0.92, 0.02], [-0.62, 0.044], [-0.1, 0.05], [0.42, 0.07], [0.78, 0.062], [1, 0.012]];
      const inner = [[0.78, -0.056], [0.42, -0.07], [-0.1, -0.03], [-0.62, -0.042], [-0.92, -0.02]];
      const points = [...outer, ...inner].map(([a, b]) => [a * len, (b < 0 ? -w(-b) : w(b)) * sign]);
      ctx.beginPath();
      const last = points[points.length - 1];
      ctx.moveTo((last[0] + points[0][0]) / 2, (last[1] + points[0][1]) / 2);
      points.forEach((point, i) => {
        const next = points[(i + 1) % points.length];
        ctx.quadraticCurveTo(point[0], point[1], (point[0] + next[0]) / 2, (point[1] + next[1]) / 2);
      });
      ctx.closePath();
      ctx.stroke();
    };
    ctx.lineCap = "round";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([0.1, 5]);
    ctx.lineDashOffset = -time * 12;
    ctx.strokeStyle = `rgba(${tone}, ${0.95 * fade})`;
    pill(0);
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
    for (let i = 0; i < 2; i++) {
      const t = (time * 0.32 + i / 2) % 1;
      ctx.strokeStyle = `rgba(${tone}, ${0.34 * (1 - t) * fade})`;
      pill(4 + t * 34);
    }
    ctx.restore();
  }

  function drawOverlay(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic";
    // 卡片周围留一圈空，追踪框和标签走到卡片上或屏幕边缘被截断时淡出，免得和卡片挤在一起、露出半截字
    const sr = shell.getBoundingClientRect();
    const keepOut = { x0: sr.left - 14, y0: sr.top - 14, x1: sr.right + 14, y1: sr.bottom + 14 };
    const hits = (a) => a.x0 < keepOut.x1 && a.x1 > keepOut.x0 && a.y0 < keepOut.y1 && a.y1 > keepOut.y0;
    ctx.font = '11px "Courier New", ui-monospace, Menlo, "PingFang SC", monospace';
    ctx.letterSpacing = "2px";
    for (const p of people) {
      if (p.waiting > 0 || !p.poses) continue;
      const raw = footBox(p);
      const lock = smooth(0, 1.2, simTime - p.lockAt);
      const hover = hovered === p;
      const pad = 24 + (1 - lock) * 46;
      const target = { x0: raw.x0 - pad, y0: raw.y0 - pad, x1: raw.x1 + pad, y1: raw.y1 + pad };
      p.box = p.box || { ...target };
      for (const key of ["x0", "y0", "x1", "y1"]) p.box[key] = lerp(p.box[key], target[key], 0.14);
      const { x0, y0, x1, y1 } = p.box;
      if (x1 < -80 || y1 < -80 || x0 > W + 80 || y0 > H + 80) continue;

      p.lock = lerp(p.lock || 0, hover ? 1 : 0, 0.16);
      const tone = toneOf(p);
      const label = labelOf(p).toLocaleUpperCase();
      const labelEnd = x0 + ctx.measureText(label).width + 6 + ctx.measureText(refOf(p)).width;
      const labelBox = { x0, y0: y0 - 20, x1: labelEnd, y1: y0 - 3 };
      const crowded = hits({ x0, y0, x1, y1 }) || hits(labelBox) || x0 < 4 || labelEnd > W - 4 || y0 - 20 < 0;
      p.clear = lerp(p.clear ?? (crowded ? 0 : 1), crowded ? 0 : 1, 0.12);
      const alpha = 0.62 * (1 - p.lock) * p.clear;
      if (alpha > 0.02) {
        ctx.lineWidth = 1;
        ctx.setLineDash([]);
        ctx.strokeStyle = `rgba(${tone}, ${alpha})`;
        drawBrackets(x0, y0, x1, y1, 9);
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        const blink = lock < 1 ? (Math.sin(simTime * 22) > 0 ? 1 : 0.2) : 1;
        ctx.strokeStyle = `rgba(${tone}, ${alpha * blink})`;
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy); ctx.lineTo(cx + 4, cy);
        ctx.moveTo(cx, cy - 4); ctx.lineTo(cx, cy + 4);
        ctx.stroke();
      }
      if (p.lock > 0.02) {
        ctx.globalAlpha = p.lock;
        for (const pose of p.poses) drawSole(pose, tone, time);
        ctx.globalAlpha = 1;
      }
      const text = lock < 1 ? scramble(label, lock) : label;
      ctx.fillStyle = `rgba(${tone}, ${0.9 * (1 - p.lock) * p.clear})`;
      ctx.fillText(text, x0, y0 - 7);
      const width = ctx.measureText(text).width;
      ctx.fillStyle = `rgba(${tone}, ${0.5 * (1 - p.lock) * p.clear})`;
      ctx.fillText(refOf(p), x0 + width + 6, y0 - 7);
    }
    ctx.letterSpacing = "0px";
  }

  // ---------- 念头卡片 ----------
  const card = document.querySelector(".thought");
  const cardIcon = card.querySelector(".thought__icon");
  const cardName = card.querySelector(".thought__name");
  const cardRef = card.querySelector(".thought__ref");
  const cardText = card.querySelector(".thought__text");
  const cardCredit = card.querySelector(".thought__credit");
  const shell = document.querySelector(".shell");
  let hovered = null;
  let typing = null;
  let cardX = 0, cardY = 0, cardPlaced = false;

  function setHover(p) {
    if (p === hovered) return;
    hovered = p;
    window.SOUND.flapStop();
    if (!p) { card.classList.remove("is-open"); typing = null; return; }
    const info = site.projects[p.index];
    const text = info[lang];
    card.style.setProperty("--tone", `rgb(${info.color})`);
    cardIcon.src = site.iconOf(info);
    cardName.textContent = text.name.toLocaleUpperCase();
    cardRef.textContent = refOf(p);
    cardCredit.textContent = text.credit || "";
    cardText.textContent = scramble(text.thought, 0);
    typing = { text: text.thought, start: performance.now(), lastWord: 0 };
    card.classList.add("is-open");
    cardPlaced = false;
    window.SOUND.tick();
  }

  // 每个英文词（或每三个汉字）落定时响一下翻牌声
  function wordEnds(text) {
    const ends = [];
    let run = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (isQuiet(ch)) { if (run) ends.push(i); run = 0; continue; }
      run++;
      if (isWide(ch) && run % 3 === 0) ends.push(i + 1);
    }
    if (run) ends.push(text.length);
    return ends;
  }

  function tickCard() {
    if (!hovered) return;
    if (typing) {
      const progress = clamp((performance.now() - typing.start) / 1400, 0, 1);
      cardText.textContent = progress < 1 ? scramble(typing.text, progress) : typing.text;
      const ends = typing.ends || (typing.ends = wordEnds(typing.text));
      const locked = Math.floor(progress * typing.text.length);
      while (typing.lastWord < ends.length && ends[typing.lastWord] <= locked) {
        typing.lastWord++;
        window.SOUND.flap(typing.lastWord === ends.length);
      }
      if (progress >= 1) typing = null;
    }
    const box = hovered.box;
    if (!box) return;
    const w = card.offsetWidth, h = card.offsetHeight;
    const midX = (box.x0 + box.x1) / 2;
    const onRight = midX < W / 2;
    const wantX = clamp(onRight ? box.x1 + 22 : box.x0 - w - 22, 20, W - w - 20);
    const wantY = clamp(box.y0 - h * 0.65, 20, H - h - 20);
    cardX = cardPlaced ? lerp(cardX, wantX, 0.12) : wantX;
    cardY = cardPlaced ? lerp(cardY, wantY, 0.12) : wantY;
    cardPlaced = true;
    card.style.transform = `translate(${cardX.toFixed(1)}px, ${cardY.toFixed(1)}px)`;
  }

  function inShell(x, y) {
    const r = shell.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  function personAt(x, y) {
    let best = null, bestScore = Infinity;
    for (const p of people) {
      if (p.waiting > 0 || !p.box || !p.top) continue;
      const b = p.box;
      const cx = clamp(x, b.x0, b.x1), cy = clamp(y, b.y0, b.y1);
      const toBox = Math.hypot(x - cx, y - cy);
      // 腿和身体的那一段（从脚到躯干）也算
      const ax = (b.x0 + b.x1) / 2, ay = (b.y0 + b.y1) / 2;
      const bx = p.top.x - ax, by = p.top.y - ay;
      const t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1), 0, 1);
      const toBody = Math.hypot(x - (ax + bx * t), y - (ay + by * t));
      const score = Math.min(toBox, toBody - 26);
      if (score < 14 && score < bestScore) { best = p; bestScore = score; }
    }
    return best;
  }

  // ---------- 主循环 ----------
  let simTime = 0, lastMs = 0, raf = 0;

  function render(time) {
    capsuleCount = 0;
    for (const p of people) drawWalker(p);
    for (const c of cats) drawCat(c);
    if (tree) for (const [a, ar, b, br] of tree) bone(a, ar, b, br);

    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.viewport(0, 0, shadowW, shadowH);
    gl.useProgram(shadowProg);
    gl.uniform4fv(shadowU.uA, dataA);
    gl.uniform4fv(shadowU.uB, dataB);
    gl.uniform1i(shadowU.uCount, capsuleCount);
    gl.uniform1f(shadowU.uScale, SHADOW_SCALE);
    gl.uniform1f(shadowU.uTargetHeight, shadowH);
    gl.uniform1f(shadowU.uPxPerM, ppm);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, glass.width, glass.height);
    gl.useProgram(pageProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadowTexture);
    gl.uniform1i(pageU.uShadow, 0);
    gl.uniform1i(pageU.uGlyphs, 1);
    gl.uniform2f(pageU.uResolution, glass.width, glass.height);
    gl.uniform1f(pageU.uDpr, dpr);
    gl.uniform1f(pageU.uDark, document.documentElement.dataset.theme === "dark" ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    drawOverlay(time);
    tickCard();
  }

  function advance(dt) {
    simTime += dt;
    for (const p of people) stepWalker(p, dt);
    for (const c of [...cats]) stepCat(c, dt);
    if (!cats.length && simTime > nextCatAt) spawnCat();
  }

  let held = false;
  function loop(ms) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((ms - lastMs) / 1000, 0.05) * TIME_SCALE;
    lastMs = ms;
    advance(dt);
    render(ms / 1000);
  }

  // 切换中英文是跳到另一个页面：离开前把人影和猫的位置存下来，新页面接着走，背景不会重新洗牌
  const KEY = "liuliang-walkers";
  window.addEventListener("pagehide", () => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({
        at: Date.now(), w: window.innerWidth, h: window.innerHeight, simTime, nextArrival, nextCatAt,
        people: people.map((p) => ({ ...p, box: null, poses: null })), cats,
      }));
    } catch {}
  });
  function restore() {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch {}
    if (!saved || Date.now() - saved.at > 5000 || saved.w !== window.innerWidth || saved.h !== window.innerHeight) return false;
    if (!saved.people?.length || saved.people.some((p) => !site.projects[p.index])) return false;
    people.push(...saved.people);
    cats.push(...(saved.cats || []));
    simTime = saved.simTime; nextArrival = saved.nextArrival; nextCatAt = saved.nextCatAt;
    return true;
  }

  function start() {
    cancelAnimationFrame(raf);
    resize();
    if (!people.length && !restore()) {
      // 按屏幕面积决定人数，手机上少一点；项目不多时，同一个项目可以有两个人在走
      const count = clamp(Math.round((viewW * viewH) / 1.9), 4, 6);
      for (let i = 0; i < count; i++) people.push({ index: i % site.projects.length });
      people.forEach((p, i) => spawn(p, i < count - 1));
    }
    if (reduceMotion.matches) {
      render(0);
      return;
    }
    render(0); // 第一帧立刻画出来，不等动画循环
    lastMs = performance.now();
    if (!held) raf = requestAnimationFrame(loop);
  }

  let resizeTimer = 0, lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    // 手机滚动时地址栏伸缩只改高度，不用重新布局
    if (window.innerWidth === lastWidth && "ontouchstart" in window) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { lastWidth = window.innerWidth; start(); }, 150);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else if (!reduceMotion.matches && !held) { lastMs = performance.now(); raf = requestAnimationFrame(loop); }
  });
  // 履历弹窗打开时画面停住：背后的人影隔着模糊层一直动，手机上看着像在闪，也更费电
  window.addEventListener("cvtoggle", (e) => {
    held = e.detail;
    cancelAnimationFrame(raf);
    if (!held && !document.hidden && !reduceMotion.matches) { lastMs = performance.now(); raf = requestAnimationFrame(loop); }
  });
  reduceMotion.addEventListener("change", start);
  window.addEventListener("themechange", () => render(performance.now() / 1000));
  glass.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(raf); });
  glass.addEventListener("webglcontextrestored", () => location.reload());

  // 鼠标移到人影上，它会先停下；点一下就钉住，鼠标移开也不走，再点一下或点空白处才继续。
  let pinned = null;
  const pick = (x, y) => (inShell(x, y) ? null : personAt(x, y));
  const onControl = (event) => event.target instanceof Element && event.target.closest("a, button, dialog");

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const p = onControl(e) ? null : pick(e.clientX, e.clientY);
    document.documentElement.style.cursor = p ? "pointer" : "";
    if (!pinned) setHover(p);
    if (reduceMotion.matches) render(0);
  }, { passive: true });
  window.addEventListener("pointerdown", (e) => {
    if (onControl(e) || inShell(e.clientX, e.clientY)) return;
    const p = personAt(e.clientX, e.clientY);
    const release = !p || p === pinned;
    if (p) window.SOUND.tap();
    pinned = release ? null : p;
    // 鼠标松开钉住后，人影还在指针下就继续保持选中，移开后才走
    setHover(pinned || (e.pointerType === "mouse" ? p : null));
    if (reduceMotion.matches) render(0);
  }, { passive: true });
  document.addEventListener("pointerleave", () => { if (!pinned) setHover(null); });

  if (params.has("debug")) window.GLASS = { people, cats, advance, render, setHover, spawnCat, capsules: () => capsuleCount, pinned: () => pinned };
  start();
})();
