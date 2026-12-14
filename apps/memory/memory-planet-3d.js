/* 独立 3D 小行星画布：暗黑黑白灰 / 强明暗对比球体 / 双层星环 (?v=2) */
(function () {
  function create(canvas, opts) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const onSelect = opts && typeof opts.onSelect === 'function' ? opts.onSelect : null;

    let width = 320;
    let height = 266;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let rafId = 0;
    let running = false;
    let lastTs = 0;
    let clock = 0;

    // 视角与惯性
    const REST_YAW = 0.35;
    const REST_PITCH = 0.24;
    let yaw = REST_YAW;
    let pitch = REST_PITCH;
    let velYaw = 0;
    let velPitch = 0;
    let easingToRest = false;

    // 指针交互
    let dragging = false;
    let moved = false;
    let downX = 0;
    let downY = 0;
    let prevX = 0;
    let prevY = 0;
    let lastTapTs = 0;

    // 数据状态
    let charData = { name: '', avatar: '' };
    let avatarImg = null;
    let avatarUrl = '';
    let nodes = [];
    let selectedId = '';
    let ripples = [];
    let hitList = [];

    // 固定光照方向（左上前方强顶光，制造清晰明暗交界线）
    const LIGHT = normalize3(-0.62, -0.52, 0.59);

    // 背景深空星尘
    const bgStars = Array.from({ length: 72 }, (_, i) => ({
      x: hash(i * 17.3 + 1),
      y: hash(i * 31.7 + 2),
      r: 0.45 + hash(i * 11.1 + 3) * 1.15,
      a: 0.16 + hash(i * 23.9 + 4) * 0.52,
      depth: 0.25 + hash(i * 7.7 + 5) * 0.75,
      phase: hash(i * 19.1 + 6) * Math.PI * 2
    }));

    // 球面微纹理点（随球体一起 3D 旋转并受光照影响）
    const surfaceDots = Array.from({ length: 95 }, (_, i) => {
      const u = hash(i * 41.3 + 7);
      const v = hash(i * 53.1 + 9);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      return {
        x: Math.sin(phi) * Math.cos(theta),
        y: Math.cos(phi),
        z: Math.sin(phi) * Math.sin(theta),
        r: 0.65 + hash(i * 13.7 + 11) * 1.35
      };
    });

    // 星环细碎星尘
    const ringDust = Array.from({ length: 92 }, (_, i) => {
      const band = i % 3 === 0 ? 1 : 0;
      const baseR = band ? 1.72 : 1.48;
      return {
        angle: (i / 92) * Math.PI * 2 + hash(i * 9.2) * 0.3,
        radiusMul: baseR + (hash(i * 29.4) - 0.5) * 0.18,
        speed: 0.00018 + hash(i * 5.9) * 0.00016,
        size: 0.55 + hash(i * 15.3) * 1.15,
        alpha: 0.22 + hash(i * 37.1) * 0.55
      };
    });

    function hash(n) {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    }

    function normalize3(x, y, z) {
      const len = Math.hypot(x, y, z) || 1;
      return { x: x / len, y: y / len, z: z / len };
    }

    function rotatePoint(x, y, z, ry, rx) {
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;
      return { x: x1, y: y2, z: z2 };
    }

    function project(x, y, z, cx, cy, fov) {
      const scale = fov / (fov - z);
      return { x: cx + x * scale, y: cy + y * scale, scale, z };
    }

    function loadAvatar(url) {
      const clean = String(url || '').trim();
      if (clean === avatarUrl) return;
      avatarUrl = clean;
      avatarImg = null;
      if (!clean) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (avatarUrl === clean) avatarImg = img;
      };
      img.src = clean;
    }

    function buildNodes(memories) {
      const list = Array.isArray(memories) ? memories : [];
      const core = list.filter(m => m.layer === 'core' || m.pinned);
      const short = list.filter(m => !(m.layer === 'core' || m.pinned) && m.layer === 'short');
      const long = list.filter(m => !(m.layer === 'core' || m.pinned) && m.layer === 'long');

      const out = [];
      const pushGroup = (arr, kind, rMin, rMax, tiltBase, speedBase) => {
        const total = Math.max(1, arr.length);
        arr.forEach((mem, idx) => {
          const seed = hash((idx + 1) * 31.7 + kind.length * 13.3);
          const angle = (idx / total) * Math.PI * 2 + seed * 0.65;
          const r = rMin + seed * (rMax - rMin);
          const tiltX = tiltBase + (seed - 0.5) * 0.34;
          const tiltZ = (hash(idx * 19.3 + 4) - 0.5) * 0.42;
          const hits = Math.min(8, Number(mem.hits) || 0);
          const baseSize = kind === 'core' ? 4.6 : (kind === 'short' ? 3.5 : 3.2 + hits * 0.28);
          out.push({
            id: mem.id,
            mem,
            kind,
            angle,
            r,
            tiltX,
            tiltZ,
            speed: speedBase * (0.82 + seed * 0.36),
            size: baseSize,
            isArc: !!mem.isArc,
            phase: seed * Math.PI * 2
          });
        });
      };

      pushGroup(core, 'core', 1.52, 1.66, 0.22, 0.00034);
      pushGroup(short, 'short', 2.04, 2.22, -0.26, 0.00024);
      pushGroup(long, 'long', 2.52, 2.84, 0.16, 0.00015);
      nodes = out;
    }

    function setData(a, b) {
      let c = null;
      let mems = [];
      if (Array.isArray(b)) {
        c = a || {};
        mems = b;
      } else if (a && typeof a === 'object') {
        c = a.char || { name: a.name || '', avatar: a.avatar || '' };
        mems = Array.isArray(a.memories) ? a.memories : [];
      }
      charData = {
        name: String((c && c.name) || ''),
        avatar: String((c && c.avatar) || '')
      };
      loadAvatar(charData.avatar);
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
    }

    function drawBackground(cx, cy, R) {
      // 深邃暗黑黑白灰底色
      const bg = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.35, R * 0.2, cx, cy, Math.max(width, height) * 0.85);
      bg.addColorStop(0, '#1c1d22');
      bg.addColorStop(0.42, '#0d0d10');
      bg.addColorStop(1, '#040406');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // 背景微闪星尘（随拖动轻微视差）
      for (let i = 0; i < bgStars.length; i++) {
        const s = bgStars[i];
        const px = ((s.x * width - yaw * 26 * s.depth) % width + width) % width;
        const py = ((s.y * height - pitch * 18 * s.depth) % height + height) % height;
        const tw = 0.65 + 0.35 * Math.sin(clock * 0.0018 + s.phase);
        ctx.fillStyle = 'rgba(255,255,255,' + (s.a * tw).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawRingHalf(cx, cy, R, fov, frontHalf) {
      const ringTiltX = 1.18;
      const ringTiltZ = -0.22;
      const rings = [
        { rad: R * 1.46, lw: 1.0, alpha: 0.34 },
        { rad: R * 1.72, lw: 0.7, alpha: 0.2 }
      ];

      rings.forEach(cfg => {
        ctx.beginPath();
        let started = false;
        const steps = 96;
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          let x = Math.cos(t) * cfg.rad;
          let y = 0;
          let z = Math.sin(t) * cfg.rad;
          // 倾角
          const y1 = y * Math.cos(ringTiltX) - z * Math.sin(ringTiltX);
          const z1 = y * Math.sin(ringTiltX) + z * Math.cos(ringTiltX);
          const x2 = x * Math.cos(ringTiltZ) - y1 * Math.sin(ringTiltZ);
          const y2 = x * Math.sin(ringTiltZ) + y1 * Math.cos(ringTiltZ);
          const r3 = rotatePoint(x2, y2, z1, yaw * 0.35, pitch * 0.65);

          const isFront = r3.z >= 0;
          if (isFront !== frontHalf) {
            started = false;
            continue;
          }
          const p = project(r3.x, r3.y, r3.z, cx, cy, fov);
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        }
        ctx.strokeStyle = 'rgba(235,236,242,' + (frontHalf ? cfg.alpha : cfg.alpha * 0.45).toFixed(3) + ')';
        ctx.lineWidth = cfg.lw;
        ctx.stroke();
      });

      // 星环细碎星尘点
      for (let i = 0; i < ringDust.length; i++) {
        const d = ringDust[i];
        const a = d.angle + clock * d.speed;
        const rad = R * d.radiusMul;
        const x = Math.cos(a) * rad;
        const z = Math.sin(a) * rad;
        const y1 = -z * Math.sin(ringTiltX);
        const z1 = z * Math.cos(ringTiltX);
        const x2 = x * Math.cos(ringTiltZ) - y1 * Math.sin(ringTiltZ);
        const y2 = x * Math.sin(ringTiltZ) + y1 * Math.cos(ringTiltZ);
        const r3 = rotatePoint(x2, y2, z1, yaw * 0.35, pitch * 0.65);
        if ((r3.z >= 0) !== frontHalf) continue;

        const p = project(r3.x, r3.y, r3.z, cx, cy, fov);
        // 受左上光照影响，左亮右暗
        const lit = 0.45 + 0.55 * Math.max(0, Math.min(1, (-r3.x / (R * 1.8) + 0.5)));
        const alpha = d.alpha * lit * (frontHalf ? 1 : 0.42);
        ctx.fillStyle = 'rgba(242,243,248,' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, d.size * p.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawPlanetSphere(cx, cy, R) {
      // 1. 外层极柔和银白大气光晕（偏左上受光侧）
      const halo = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.28, R * 0.7, cx, cy, R * 1.65);
      halo.addColorStop(0, 'rgba(255,255,255,0.14)');
      halo.addColorStop(0.55, 'rgba(200,202,210,0.04)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      // 2. 强明暗对比主球体（银白高光 -> 灰调过渡 -> 深黑暗部）
      const lx = cx - R * 0.36;
      const ly = cy - R * 0.36;
      const sphereGrad = ctx.createRadialGradient(lx, ly, R * 0.04, cx + R * 0.08, cy + R * 0.08, R * 1.24);
      sphereGrad.addColorStop(0, '#f7f7fa');
      sphereGrad.addColorStop(0.22, '#c8cad2');
      sphereGrad.addColorStop(0.46, '#5c5e66');
      sphereGrad.addColorStop(0.68, '#1d1e23');
      sphereGrad.addColorStop(0.88, '#09090c');
      sphereGrad.addColorStop(1, '#040406');
      ctx.fillStyle = sphereGrad;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // 3. 球面 3D 经纬弧线（随旋转真实转动，亮部清晰、暗部渐隐）
      ctx.lineWidth = 0.7;
      for (let m = 0; m < 6; m++) {
        const lon = (m / 6) * Math.PI;
        ctx.beginPath();
        let started = false;
        for (let s = 0; s <= 40; s++) {
          const lat = (s / 40) * Math.PI - Math.PI / 2;
          const x = Math.cos(lat) * Math.cos(lon);
          const y = Math.sin(lat);
          const z = Math.cos(lat) * Math.sin(lon);
          const r3 = rotatePoint(x, y, z, yaw, pitch);
          if (r3.z < 0.02) {
            started = false;
            continue;
          }
          const px = cx + r3.x * R;
          const py = cy + r3.y * R;
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.11)';
        ctx.stroke();
      }

      for (let pIdx = -2; pIdx <= 2; pIdx++) {
        const lat = pIdx * 0.42;
        ctx.beginPath();
        let started = false;
        for (let s = 0; s <= 44; s++) {
          const lon = (s / 44) * Math.PI * 2;
          const x = Math.cos(lat) * Math.cos(lon);
          const y = Math.sin(lat);
          const z = Math.cos(lat) * Math.sin(lon);
          const r3 = rotatePoint(x, y, z, yaw, pitch);
          if (r3.z < 0.02) {
            started = false;
            continue;
          }
          const px = cx + r3.x * R;
          const py = cy + r3.y * R;
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.09)';
        ctx.stroke();
      }

      // 4. 球面微纹理点（受光照强度严格着色，强化 3D 球面转动感）
      for (let i = 0; i < surfaceDots.length; i++) {
        const d = surfaceDots[i];
        const r3 = rotatePoint(d.x, d.y, d.z, yaw, pitch);
        if (r3.z < 0.05) continue;
        const ndl = Math.max(0, r3.x * LIGHT.x + r3.y * LIGHT.y + r3.z * LIGHT.z);
        const px = cx + r3.x * R;
        const py = cy + r3.y * R;
        const a = 0.04 + ndl * 0.32;
        ctx.fillStyle = ndl > 0.35
          ? 'rgba(255,255,255,' + a.toFixed(3) + ')'
          : 'rgba(10,10,14,' + (0.28 + (1 - ndl) * 0.25).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(px, py, d.r * (0.6 + r3.z * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. 若有角色头像，柔和嵌在核心并叠回明暗阴影
      if (avatarImg) {
        const ar = R * 0.54;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, ar, 0, Math.PI * 2);
        ctx.clip();
        ctx.globalAlpha = 0.78;
        ctx.filter = 'grayscale(38%) contrast(1.06)';
        const iw = avatarImg.naturalWidth || ar * 2;
        const ih = avatarImg.naturalHeight || ar * 2;
        const sc = Math.max((ar * 2) / iw, (ar * 2) / ih);
        ctx.drawImage(avatarImg, cx - (iw * sc) / 2, cy - (ih * sc) / 2, iw * sc, ih * sc);
        ctx.restore();

        // 头像细银框
        ctx.beginPath();
        ctx.arc(cx, cy, ar, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // 6. 顶层强明暗阴影罩（让整个球含核心都有统一强烈立体明暗）
      const shadowOverlay = ctx.createRadialGradient(
        cx - R * 0.42, cy - R * 0.42, R * 0.22,
        cx + R * 0.16, cy + R * 0.18, R * 1.15
      );
      shadowOverlay.addColorStop(0, 'rgba(255,255,255,0.2)');
      shadowOverlay.addColorStop(0.45, 'rgba(255,255,255,0)');
      shadowOverlay.addColorStop(0.7, 'rgba(0,0,0,0.48)');
      shadowOverlay.addColorStop(1, 'rgba(0,0,0,0.86)');
      ctx.fillStyle = shadowOverlay;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // 7. 左上角柔和镜面高光斑
      const spec = ctx.createRadialGradient(cx - R * 0.44, cy - R * 0.44, 0, cx - R * 0.44, cy - R * 0.44, R * 0.46);
      spec.addColorStop(0, 'rgba(255,255,255,0.52)');
      spec.addColorStop(0.45, 'rgba(255,255,255,0.12)');
      spec.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spec;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // 8. 右下暗部细微轮廓反光（勾勒出完整球缘）
      ctx.beginPath();
      ctx.arc(cx, cy, R - 0.8, 0.15, Math.PI * 0.82);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.restore();

      // 球体外轮廓极细银边（亮侧更明）
      const rimGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      rimGrad.addColorStop(0, 'rgba(255,255,255,0.62)');
      rimGrad.addColorStop(0.48, 'rgba(255,255,255,0.12)');
      rimGrad.addColorStop(1, 'rgba(255,255,255,0.06)');
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    function computeNodePosition(node, R) {
      const a = node.angle + clock * node.speed;
      const rad = R * node.r;
      let x = Math.cos(a) * rad;
      let y = 0;
      let z = Math.sin(a) * rad;
      const y1 = y * Math.cos(node.tiltX) - z * Math.sin(node.tiltX);
      const z1 = y * Math.sin(node.tiltX) + z * Math.cos(node.tiltX);
      const x2 = x * Math.cos(node.tiltZ) - y1 * Math.sin(node.tiltZ);
      const y2 = x * Math.sin(node.tiltZ) + y1 * Math.cos(node.tiltZ);
      return rotatePoint(x2, y2, z1, yaw, pitch);
    }

    function drawNode(item, cx, cy, fov) {
      const p = project(item.pos.x, item.pos.y, item.pos.z, cx, cy, fov);
      const depthNorm = Math.max(0, Math.min(1, (item.pos.z + 150) / 300));
      const r = Math.max(2.1, item.node.size * p.scale * (0.78 + depthNorm * 0.34));
      const isSel = item.node.id === selectedId;
      const alpha = 0.32 + depthNorm * 0.68;

      hitList.push({ node: item.node, x: p.x, y: p.y, r: Math.max(15, r + 10), z: item.pos.z });

      // 未完伏笔呼吸光圈
      if (item.node.isArc) {
        const pulse = 0.5 + 0.5 * Math.sin(clock * 0.0035 + item.node.phase);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 3.5 + pulse * 4.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,' + ((0.12 + pulse * 0.24) * alpha).toFixed(3) + ')';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      // 选中银环
      if (isSel) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 5.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.88)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // 柔和星光晕
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.1);
      const glowPeak = item.node.kind === 'core' ? 0.52 : 0.28;
      glow.addColorStop(0, 'rgba(255,255,255,' + (glowPeak * alpha).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // 迷你立体珍珠球（自身也带明暗对比）
      const ng = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
      if (item.node.kind === 'core') {
        ng.addColorStop(0, '#ffffff');
        ng.addColorStop(0.55, '#dcdde4');
        ng.addColorStop(1, '#6f717a');
      } else if (item.node.kind === 'short') {
        ng.addColorStop(0, '#f2f2f7');
        ng.addColorStop(0.55, '#a8aab3');
        ng.addColorStop(1, '#3a3b42');
      } else {
        ng.addColorStop(0, '#e5e6ec');
        ng.addColorStop(0.55, '#868892');
        ng.addColorStop(1, '#26272d');
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawRipples(dt) {
      if (!ripples.length) return;
      const next = [];
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        rp.t += dt / 520;
        if (rp.t >= 1) continue;
        const rad = 6 + rp.t * 28;
        const a = (1 - rp.t) * 0.72;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rad, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        next.push(rp);
      }
      ripples = next;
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
          if (Math.abs(REST_YAW - yaw) < 0.004 && Math.abs(REST_PITCH - pitch) < 0.004) {
            easingToRest = false;
          }
        } else {
          yaw += 0.00022 * dt + velYaw;
          pitch = Math.max(-1.05, Math.min(1.05, pitch + velPitch));
          velYaw *= 0.94;
          velPitch *= 0.94;
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const minSide = Math.min(width, height);
      const R = Math.max(36, Math.min(54, minSide * 0.19));
      const fov = 360;

      drawBackground(cx, cy, R);

      const projected = nodes.map(node => ({ node, pos: computeNodePosition(node, R) }));
      const backNodes = projected.filter(x => x.pos.z < 0).sort((a, b) => a.pos.z - b.pos.z);
      const frontNodes = projected.filter(x => x.pos.z >= 0).sort((a, b) => a.pos.z - b.pos.z);

      hitList = [];

      // 1. 背面星点与星环后半段
      backNodes.forEach(item => drawNode(item, cx, cy, fov));
      drawRingHalf(cx, cy, R, fov, false);

      // 2. 强明暗对比中心星球
      drawPlanetSphere(cx, cy, R);

      // 3. 星环前半段与正面星点
      drawRingHalf(cx, cy, R, fov, true);
      frontNodes.forEach(item => drawNode(item, cx, cy, fov));

      drawRipples(dt);
      ctx.restore();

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
      yaw += dx * 0.0085;
      pitch = Math.max(-1.05, Math.min(1.05, pitch + dy * 0.0075));
      velYaw = dx * 0.0022;
      velPitch = dy * 0.0018;
    }

    function onPointerUp(e) {
      if (!dragging) return;
      dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}

      if (!moved) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // 按 z 从前到后命中星点
        const sortedHits = hitList.slice().sort((a, b) => b.z - a.z);
        const hit = sortedHits.find(h => Math.hypot(h.x - x, h.y - y) <= h.r);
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