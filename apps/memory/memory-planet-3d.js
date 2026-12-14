/* 独立 3D 小行星：原生 WebGL GPU 写实陨石坑星球 + 真实星环本影 + 深空银河 (?v=3) */
(function () {
  const VERT_SRC = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision highp float;
    varying vec2 vUv;
    uniform vec2 uRes;
    uniform float uTime;
    uniform float uYaw;
    uniform float uPitch;
    uniform float uCenterY;
    uniform float uRadius;
    uniform float uSeed;

    float hash31(vec3 p) {
      p = fract(p * 0.1031);
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }

    vec3 hash33(vec3 p) {
      p = fract(p * vec3(0.1031, 0.1030, 0.0973));
      p += dot(p, p.yxz + 33.33);
      return fract((p.xxy + p.yxx) * p.zyx);
    }

    float noise3(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
      float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
      float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
      float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
      float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
      float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
      float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
      float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
      float nx00 = mix(n000, n100, f.x);
      float nx10 = mix(n010, n110, f.x);
      float nx01 = mix(n001, n101, f.x);
      float nx11 = mix(n011, n111, f.x);
      float nxy0 = mix(nx00, nx10, f.y);
      float nxy1 = mix(nx01, nx11, f.y);
      return mix(nxy0, nxy1, f.z);
    }

    float fbm(vec3 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 5; i++) {
        v += a * noise3(p);
        p = p * 2.04 + vec3(17.1, 31.7, 11.3);
        a *= 0.5;
      }
      return v;
    }

    // 3D 程序化陨石撞击坑（碗底凹陷 + 边缘隆起）
    float craterLayer(vec3 p, float scale) {
      vec3 sp = p * scale;
      vec3 i = floor(sp);
      vec3 f = fract(sp);
      float minD = 1.5;
      for (int x = -1; x <= 1; x++) {
        for (int y = -1; y <= 1; y++) {
          for (int z = -1; z <= 1; z++) {
            vec3 g = vec3(float(x), float(y), float(z));
            vec3 o = hash33(i + g);
            vec3 r = g + o - f;
            float d = length(r);
            if (d < minD) minD = d;
          }
        }
      }
      float bowl = smoothstep(0.42, 0.0, minD);
      float rim = exp(-pow((minD - 0.42) * 8.5, 2.0));
      return -bowl * 0.65 + rim * 0.34;
    }

    float surfaceHeight(vec3 n) {
      vec3 p = n + vec3(uSeed * 3.7, uSeed * 1.9, uSeed * 2.3);
      float maria = fbm(p * 2.1);
      float rocks = fbm(p * 7.8) * 0.38;
      float micro = noise3(p * 22.0) * 0.1;
      float c1 = craterLayer(p, 2.6) * 0.36;
      float c2 = craterLayer(p + vec3(4.2), 6.2) * 0.22;
      float c3 = craterLayer(p + vec3(9.1), 13.5) * 0.11;
      return maria * 0.72 + rocks + micro + c1 + c2 + c3;
    }

    mat3 rotY(float a) {
      float c = cos(a), s = sin(a);
      return mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
    }

    mat3 rotX(float a) {
      float c = cos(a), s = sin(a);
      return mat3(1.0, 0.0, 0.0, 0.0, c, -s, 0.0, s, c);
    }

    // 深空银河星尘与繁星
    vec3 renderSpace(vec3 dir) {
      vec3 col = vec3(0.012, 0.013, 0.017);

      // 倾斜黑白银河尘埃带
      vec3 gDir = rotX(0.55) * rotY(0.42) * dir;
      float band = exp(-abs(gDir.y) * 4.4);
      float neb1 = fbm(gDir * 3.8 + vec3(uSeed, 0.0, 1.5));
      float neb2 = fbm(gDir * 9.5 + vec3(2.4, uSeed, 0.0));
      float dustLane = smoothstep(0.42, 0.72, fbm(gDir * 6.2 + vec3(0.0, 3.1, 2.0)));
      float milky = band * pow(neb1, 1.6) * (0.65 + 0.55 * neb2) * (1.0 - 0.55 * dustLane);
      col += vec3(0.16, 0.165, 0.18) * milky;

      // 细密背景星点（两层不同星等）
      vec3 s1 = dir * 135.0;
      vec3 i1 = floor(s1);
      vec3 f1 = fract(s1) - 0.5;
      vec3 rnd1 = hash33(i1);
      float d1 = length(f1 - (rnd1 - 0.5) * 0.65);
      float star1 = smoothstep(0.11, 0.01, d1) * step(0.83, rnd1.x);
      float tw1 = 0.72 + 0.28 * sin(uTime * 1.4 + rnd1.y * 6.283);
      col += vec3(0.92, 0.94, 0.98) * star1 * rnd1.z * tw1 * 0.85;

      vec3 s2 = dir * 240.0;
      vec3 i2 = floor(s2);
      vec3 f2 = fract(s2) - 0.5;
      vec3 rnd2 = hash33(i2 + 19.3);
      float d2 = length(f2 - (rnd2 - 0.5) * 0.7);
      float star2 = smoothstep(0.09, 0.015, d2) * step(0.88, rnd2.y);
      col += vec3(0.75, 0.77, 0.82) * star2 * rnd2.x * 0.55;

      return col;
    }

    // 3D 光线追踪星环（含星球本影投射）
    vec4 evalRing(vec3 ro, vec3 rd, vec3 ringN, vec3 lightDir, float R, out float tRing) {
      tRing = 1e9;
      float denom = dot(rd, ringN);
      if (abs(denom) < 0.0005) return vec4(0.0);
      float t = -dot(ro, ringN) / denom;
      if (t <= 0.0) return vec4(0.0);
      vec3 hp = ro + rd * t;
      float r = length(hp) / R;
      if (r < 1.36 || r > 2.24) return vec4(0.0);
      tRing = t;

      // 多频同心环带 + 卡西尼缝
      float radial = (r - 1.36) / (2.24 - 1.36);
      float edgeFade = smoothstep(0.0, 0.07, radial) * smoothstep(1.0, 0.9, radial);
      float cassini = 1.0 - 0.82 * exp(-pow((r - 1.82) * 28.0, 2.0));
      float encke = 1.0 - 0.55 * exp(-pow((r - 2.08) * 55.0, 2.0));
      float bands = 0.52 + 0.28 * sin(r * 68.0) + 0.16 * sin(r * 165.0 + uSeed * 5.0) + 0.12 * noise3(vec3(r * 32.0, uSeed, 1.0));
      float grain = 0.86 + 0.14 * noise3(hp * 24.0);
      float density = clamp(bands * cassini * encke * edgeFade * grain, 0.0, 1.0);

      // 星球投射在星环上的真实本影
      float b = dot(hp, lightDir);
      float shadow = 1.0;
      if (b < 0.0) {
        vec3 closest = hp - lightDir * b;
        float distToAxis = length(closest);
        shadow = smoothstep(R * 0.96, R * 1.05, distToAxis);
        shadow = mix(0.05, 1.0, shadow);
      }

      float sheen = 0.55 + 0.45 * clamp(dot(normalize(hp), lightDir) * 0.5 + 0.5, 0.0, 1.0);
      vec3 ringCol = vec3(0.84, 0.85, 0.88) * sheen * shadow;
      return vec4(ringCol, density * 0.62);
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy - vec2(uRes.x * 0.5, uRes.y * uCenterY)) / min(uRes.x, uRes.y);
      vec3 ro = vec3(0.0, 0.0, 3.15);
      vec3 rd = normalize(vec3(uv, -1.78));

      mat3 camRot = rotY(uYaw * 0.35) * rotX(uPitch * 0.35);
      vec3 col = renderSpace(camRot * rd);

      // 左上侧强太阳光（清晰明暗交界线）
      vec3 lightDir = normalize(vec3(-0.74, 0.44, 0.51));
      float R = uRadius;

      // 星环法线（随拖动略微响应）
      vec3 ringN = normalize(rotX(uPitch * 0.6) * rotY(uYaw * 0.25) * normalize(vec3(0.18, 0.93, 0.32)));
      float tRing;
      vec4 ring = evalRing(ro, rd, ringN, lightDir, R, tRing);

      // 光线-球体求交
      float b = dot(ro, rd);
      float c = dot(ro, ro) - R * R;
      float disc = b * b - c;
      float tSphere = 1e9;
      bool hitSphere = false;
      if (disc > 0.0) {
        tSphere = -b - sqrt(disc);
        if (tSphere > 0.0) hitSphere = true;
      }

      // 背面星环先画
      if (ring.a > 0.001 && (!hitSphere || tRing > tSphere)) {
        col = mix(col, ring.rgb, ring.a);
      }

      // 球体外围极克制的大气逆光晕
      float distFromCenter = length(cross(ro, rd));
      float outerGlow = exp(-max(0.0, distFromCenter - R) * 14.0) * 0.14;
      float glowSide = clamp(dot(normalize(vec3(uv, 0.2)), lightDir) * 0.5 + 0.5, 0.0, 1.0);
      col += vec3(0.88, 0.9, 0.95) * outerGlow * (0.25 + 0.75 * glowSide);

      if (hitSphere) {
        vec3 hitP = ro + rd * tSphere;
        vec3 N0 = normalize(hitP);

        // 球体自转 + 手指拖拽旋转
        mat3 planetRot = rotY(-uYaw) * rotX(-uPitch);
        vec3 localN = normalize(planetRot * N0);

        // 逐像素高度与法线凹凸扰动
        float h = surfaceHeight(localN);
        float eps = 0.0055;
        vec3 up = abs(localN.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(up, localN));
        vec3 B = cross(localN, T);
        float hT = surfaceHeight(normalize(localN + T * eps));
        float hB = surfaceHeight(normalize(localN + B * eps));
        vec3 localBump = normalize(localN - (T * (hT - h) + B * (hB - h)) * 3.8);

        // 转回世界空间计算真实光照
        mat3 invRot = rotX(uPitch) * rotY(uYaw);
        vec3 N = normalize(invRot * localBump);

        // 粗糙岩面高对比漫反射 + 锐利明暗交界线
        float ndlRaw = dot(N, lightDir);
        float macroShadow = smoothstep(-0.14, 0.18, dot(N0, lightDir));
        float diff = max(0.0, ndlRaw) * macroShadow;
        // 月表略带对比度拉升（黑更深、白更亮）
        float lit = pow(diff, 0.82);

        // 表面反照率（月海深灰 + 高地银白 + 陨石坑亮缘）
        float albedo = mix(0.24, 0.96, clamp(h * 1.15 + 0.18, 0.0, 1.0));
        float craterSpark = smoothstep(0.68, 0.96, h) * 0.18;

        // 极微弱暗部轮廓反光，保证暗面边缘依然有立体层次
        float fresnel = pow(1.0 - max(0.0, dot(N0, -rd)), 3.2);
        float rimLit = fresnel * (0.08 + 0.42 * smoothstep(-0.2, 0.6, dot(N0, lightDir)));

        float shade = (albedo + craterSpark) * (0.018 + lit * 1.12) + rimLit;
        vec3 planetCol = vec3(shade * 0.98, shade * 0.99, shade * 1.02);

        // 边缘抗锯齿融合
        float edgeAA = smoothstep(0.0, 0.045, sqrt(disc) / R);
        col = mix(col, planetCol, edgeAA);
      }

      // 正面星环盖在星球前方
      if (ring.a > 0.001 && hitSphere && tRing < tSphere) {
        col = mix(col, ring.rgb, ring.a);
      }

      // 胶片级黑白微调（微对比 + 轻微暗角）
      col = col / (col + vec3(0.68));
      col = pow(clamp(col, 0.0, 1.0), vec3(0.92));
      float vig = 1.0 - 0.22 * dot(uv, uv);
      col *= clamp(vig, 0.72, 1.0);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function create(canvas, opts) {
    if (!canvas) return null;
    const onSelect = opts && typeof opts.onSelect === 'function' ? opts.onSelect : null;

    // 创建透明 2D 天文星点层盖在 WebGL 画布上方（不拦截事件）
    let hudCanvas = canvas.parentElement && canvas.parentElement.querySelector('.mem-planet-hud');
    if (!hudCanvas && canvas.parentElement) {
      hudCanvas = document.createElement('canvas');
      hudCanvas.className = 'mem-planet-hud';
      hudCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:2;';
      canvas.parentElement.appendChild(hudCanvas);
    }
    const hudCtx = hudCanvas ? hudCanvas.getContext('2d') : null;

    // 初始化 WebGL1
    const gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' })
      || canvas.getContext('experimental-webgl');

    let prog = null;
    let uni = {};
    if (gl) {
      const compile = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          gl.deleteShader(s);
          return null;
        }
        return s;
      };
      const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
      if (vs && fs) {
        prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          gl.useProgram(prog);
          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
          const loc = gl.getAttribLocation(prog, 'aPos');
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
          ['uRes', 'uTime', 'uYaw', 'uPitch', 'uCenterY', 'uRadius', 'uSeed'].forEach(k => {
            uni[k] = gl.getUniformLocation(prog, k);
          });
        } else {
          prog = null;
        }
      }
    }

    let width = 360;
    let height = 640;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    let running = false;
    let lastTs = 0;
    let clock = 0;

    const REST_YAW = 0.42;
    const REST_PITCH = 0.22;
    let yaw = REST_YAW;
    let pitch = REST_PITCH;
    let velYaw = 0;
    let velPitch = 0;
    let easingToRest = false;

    let dragging = false;
    let moved = false;
    let downX = 0;
    let downY = 0;
    let prevX = 0;
    let prevY = 0;
    let lastTapTs = 0;

    let seedVal = 1.37;
    let nodes = [];
    let selectedId = '';
    let ripples = [];
    let hitList = [];

    function hashNum(n) {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    }

    function strSeed(s) {
      let h = 2166136261;
      const str = String(s || 'planet');
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return ((h >>> 0) % 1000) / 100.0 + 0.5;
    }

    function rotate3(x, y, z, ry, rx) {
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;
      return { x: x1, y: y2, z: z2 };
    }

    function buildNodes(memories) {
      const list = Array.isArray(memories) ? memories : [];
      const core = list.filter(m => m.layer === 'core' || m.pinned);
      const short = list.filter(m => !(m.layer === 'core' || m.pinned) && m.layer === 'short');
      const long = list.filter(m => !(m.layer === 'core' || m.pinned) && m.layer === 'long');
      const out = [];

      const addGrp = (arr, kind, rMin, rMax, tiltBase, spd) => {
        const total = Math.max(1, arr.length);
        arr.forEach((mem, i) => {
          const sd = hashNum((i + 1) * 29.3 + kind.length * 17.1);
          const hits = Math.min(8, Number(mem.hits) || 0);
          out.push({
            id: mem.id,
            mem,
            kind,
            label: String(mem.content || '').trim().slice(0, 10),
            angle: (i / total) * Math.PI * 2 + sd * 0.7,
            r: rMin + sd * (rMax - rMin),
            tiltX: tiltBase + (sd - 0.5) * 0.36,
            tiltZ: (hashNum(i * 19.7 + 3) - 0.5) * 0.45,
            speed: spd * (0.8 + sd * 0.4),
            size: kind === 'core' ? 4.4 : (kind === 'short' ? 3.2 : 2.9 + hits * 0.25),
            isArc: !!mem.isArc,
            phase: sd * Math.PI * 2
          });
        });
      };

      addGrp(core, 'core', 1.48, 1.65, 0.28, 0.00028);
      addGrp(short, 'short', 1.98, 2.2, -0.24, 0.00019);
      addGrp(long, 'long', 2.42, 2.86, 0.18, 0.00012);
      nodes = out;
    }

    function setData(a, b) {
      let c = null;
      let mems = [];
      if (Array.isArray(b)) {
        c = a || {};
        mems = b;
      } else if (a && typeof a === 'object') {
        c = a.char || { id: a.id, name: a.name };
        mems = Array.isArray(a.memories) ? a.memories : [];
      }
      seedVal = strSeed((c && (c.id || c.name)) || 'planet');
      buildNodes(mems);
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
      if (hudCanvas) {
        hudCanvas.width = canvas.width;
        hudCanvas.height = canvas.height;
      }
    }

    function drawHud(dt, centerYNorm, worldRadius) {
      if (!hudCtx) return;
      hudCtx.save();
      hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      hudCtx.clearRect(0, 0, width, height);

      const minSide = Math.min(width, height);
      const cx = width * 0.5;
      const cy = height * (1 - centerYNorm); // WebGL y 向上，2D y 向下
      const fovScale = 1.78 * minSide;
      const camZ = 3.15;
      const planetPxR = (worldRadius / camZ) * fovScale * 0.98;

      hitList = [];
      const projected = nodes.map(node => {
        const a = node.angle + clock * node.speed;
        const rad = worldRadius * node.r;
        const x = Math.cos(a) * rad;
        const z = Math.sin(a) * rad;
        const y1 = -z * Math.sin(node.tiltX);
        const z1 = z * Math.cos(node.tiltX);
        const x2 = x * Math.cos(node.tiltZ) - y1 * Math.sin(node.tiltZ);
        const y2 = x * Math.sin(node.tiltZ) + y1 * Math.cos(node.tiltZ);
        const p3 = rotate3(x2, y2, z1, yaw, pitch);
        const depth = camZ - p3.z;
        const sx = cx + (p3.x / depth) * fovScale;
        const sy = cy - (p3.y / depth) * fovScale;
        const scale = camZ / depth;
        return { node, p3, sx, sy, scale };
      });

      projected.sort((a, b) => a.p3.z - b.p3.z);

      for (let i = 0; i < projected.length; i++) {
        const it = projected[i];
        // 严格遮挡：在星球背后且落在球盘内的星点不绘制
        if (it.p3.z < 0 && Math.hypot(it.sx - cx, it.sy - cy) < planetPxR) continue;

        const dNorm = Math.max(0, Math.min(1, (it.p3.z + 1.6) / 3.2));
        const r = Math.max(2.0, it.node.size * it.scale * (0.76 + dNorm * 0.36));
        const alpha = 0.28 + dNorm * 0.72;
        const isSel = it.node.id === selectedId;

        hitList.push({ node: it.node, x: it.sx, y: it.sy, r: Math.max(16, r + 11), z: it.p3.z });

        // 伏笔呼吸环
        if (it.node.isArc) {
          const pulse = 0.5 + 0.5 * Math.sin(clock * 0.0032 + it.node.phase);
          hudCtx.beginPath();
          hudCtx.arc(it.sx, it.sy, r + 3.5 + pulse * 4.5, 0, Math.PI * 2);
          hudCtx.strokeStyle = 'rgba(255,255,255,' + ((0.14 + pulse * 0.24) * alpha).toFixed(3) + ')';
          hudCtx.lineWidth = 0.85;
          hudCtx.stroke();
        }

        // 微弱星芒
        const glow = hudCtx.createRadialGradient(it.sx, it.sy, 0, it.sx, it.sy, r * 3.0);
        glow.addColorStop(0, 'rgba(255,255,255,' + ((it.node.kind === 'core' ? 0.5 : 0.26) * alpha).toFixed(3) + ')');
        glow.addColorStop(1, 'rgba(255,255,255,0)');
        hudCtx.fillStyle = glow;
        hudCtx.beginPath();
        hudCtx.arc(it.sx, it.sy, r * 3.0, 0, Math.PI * 2);
        hudCtx.fill();

        // 立体小卫星明暗球
        const sg = hudCtx.createRadialGradient(it.sx - r * 0.38, it.sy - r * 0.38, r * 0.08, it.sx, it.sy, r);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.52, it.node.kind === 'core' ? '#d4d6de' : '#8d909a');
        sg.addColorStop(1, '#121318');
        hudCtx.save();
        hudCtx.globalAlpha = alpha;
        hudCtx.fillStyle = sg;
        hudCtx.beginPath();
        hudCtx.arc(it.sx, it.sy, r, 0, Math.PI * 2);
        hudCtx.fill();
        hudCtx.restore();

        // 选中时显示极细天文引线与微标签
        if (isSel) {
          hudCtx.beginPath();
          hudCtx.arc(it.sx, it.sy, r + 5.5, 0, Math.PI * 2);
          hudCtx.strokeStyle = 'rgba(255,255,255,0.85)';
          hudCtx.lineWidth = 1;
          hudCtx.stroke();

          if (it.node.label) {
            const dirX = it.sx > cx ? -1 : 1;
            const lx = it.sx + dirX * (r + 18);
            const ly = it.sy - 14;
            hudCtx.beginPath();
            hudCtx.moveTo(it.sx + dirX * (r + 5.5), it.sy - 3);
            hudCtx.lineTo(lx, ly);
            hudCtx.lineTo(lx + dirX * 14, ly);
            hudCtx.strokeStyle = 'rgba(255,255,255,0.48)';
            hudCtx.lineWidth = 0.8;
            hudCtx.stroke();

            hudCtx.font = '500 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
            hudCtx.fillStyle = 'rgba(245,245,247,0.88)';
            hudCtx.textAlign = dirX > 0 ? 'left' : 'right';
            hudCtx.fillText(it.node.label, lx + dirX * 18, ly + 3.5);
          }
        }
      }

      // 涟漪
      if (ripples.length) {
        const next = [];
        for (let i = 0; i < ripples.length; i++) {
          const rp = ripples[i];
          rp.t += dt / 520;
          if (rp.t >= 1) continue;
          hudCtx.beginPath();
          hudCtx.arc(rp.x, rp.y, 7 + rp.t * 28, 0, Math.PI * 2);
          hudCtx.strokeStyle = 'rgba(255,255,255,' + ((1 - rp.t) * 0.72).toFixed(3) + ')';
          hudCtx.lineWidth = 1.1;
          hudCtx.stroke();
          next.push(rp);
        }
        ripples = next;
      }

      hudCtx.restore();
    }

    function renderFrame(ts) {
      if (!running) return;
      const dt = lastTs ? Math.min(48, ts - lastTs) : 16;
      lastTs = ts;
      clock += dt;

      if (!dragging) {
        if (easingToRest) {
          yaw += (REST_YAW - yaw) * 0.08;
          pitch += (REST_PITCH - pitch) * 0.08;
          if (Math.abs(REST_YAW - yaw) < 0.004 && Math.abs(REST_PITCH - pitch) < 0.004) easingToRest = false;
        } else {
          yaw += 0.00016 * dt + velYaw;
          pitch = Math.max(-1.05, Math.min(1.05, pitch + velPitch));
          velYaw *= 0.94;
          velPitch *= 0.94;
        }
      }

      // 全屏时球心偏上（WebGL y=0.57 即从顶部往下 43%），小窗时居中
      const isTall = height > width * 1.15;
      const centerYNorm = isTall ? 0.57 : 0.5;
      const worldRadius = isTall ? 0.56 : 0.5;

      if (gl && prog) {
        gl.useProgram(prog);
        gl.uniform2f(uni.uRes, canvas.width, canvas.height);
        gl.uniform1f(uni.uTime, clock * 0.001);
        gl.uniform1f(uni.uYaw, yaw);
        gl.uniform1f(uni.uPitch, pitch);
        gl.uniform1f(uni.uCenterY, centerYNorm);
        gl.uniform1f(uni.uRadius, worldRadius);
        gl.uniform1f(uni.uSeed, seedVal);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      drawHud(dt, centerYNorm, worldRadius);
      rafId = requestAnimationFrame(renderFrame);
    }

    function onPointerDown(e) {
      dragging = true;
      moved = false;
      easingToRest = false;
      velYaw = 0;
      velPitch = 0;
      downX = prevX = e.clientX;
      downY = prevY = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    }

    function onPointerMove(e) {
      if (!dragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true;
      yaw += dx * 0.0075;
      pitch = Math.max(-1.05, Math.min(1.05, pitch + dy * 0.0068));
      velYaw = dx * 0.002;
      velPitch = dy * 0.0016;
    }

    function onPointerUp(e) {
      if (!dragging) return;
      dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}

      if (!moved) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const sorted = hitList.slice().sort((a, b) => b.z - a.z);
        const hit = sorted.find(h => Math.hypot(h.x - x, h.y - y) <= h.r);
        if (hit) {
          selectedId = hit.node.id;
          ripples.push({ x: hit.x, y: hit.y, t: 0 });
          if (onSelect) onSelect(hit.node.mem);
          return;
        }
        const now = Date.now();
        if (now - lastTapTs < 300) {
          easingToRest = true;
          velYaw = 0;
          velPitch = 0;
        }
        lastTapTs = now;
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    function start() {
      resize();
      if (running) return;
      running = true;
      lastTs = 0;
      rafId = requestAnimationFrame(renderFrame);
    }

    function stop() {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function select(id) {
      selectedId = String(id || '');
    }

    return { setData, resize, start, stop, select };
  }

  window._PhoneMemoryPlanet3D = { create };
})();