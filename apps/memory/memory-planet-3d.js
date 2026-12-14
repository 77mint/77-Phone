/* =========================================================
   3D 小行星独立渲染引擎 (apps/memory/memory-planet-3d.js ?v=1)
   - 纯原生 Canvas 3D 透视投影 + 真实前后遮挡星环 + 视差星尘
   - 支持单指拖拽自由旋转（带惯性）+ 点击任意星体精准联动
   - 独立文件，方便随时微调星球光影、轨道倾角与转速
   ========================================================= */
(function () {
  function isDarkTheme() {
    var html = document.documentElement;
    var attr = html.getAttribute('data-theme');
    if (attr === 'dark') return true;
    if (attr === 'light') return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function createPlanet3D(canvas, opts) {
    if (!canvas) return null;
    var ctx = canvas.getContext('2d');
    var onSelect = (opts && opts.onSelect) || function () {};

    var rafId = 0;
    var width = 320, height = 236, dpr = 1;
    var yaw = 0.4, pitch = 0.34;
    var velYaw = 0, velPitch = 0;
    var autoSpeed = 0.0042;
    var timeTick = 0;

    var activeLayer = 'all';
    var selectedId = '';
    var avatarImg = null;
    var avatarChar = '记';
    var nodes = [];
    var projectedHits = [];

    // 3D 背景视差星尘
    var stars = [];
    for (var s = 0; s < 46; s++) {
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);
      var rad = 125 + Math.random() * 95;
      stars.push({
        x: rad * Math.sin(phi) * Math.cos(theta),
        y: rad * Math.cos(phi) * 0.72,
        z: rad * Math.sin(phi) * Math.sin(theta),
        size: 0.7 + Math.random() * 1.1,
        alpha: 0.25 + Math.random() * 0.55
      });
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      width = Math.max(200, rect.width || 320);
      height = Math.max(180, rect.height || 236);
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function setAvatar(url, fallbackChar) {
      avatarChar = (fallbackChar || '记').slice(0, 1);
      avatarImg = null;
      if (!url) return;
      var img = new Image();
      img.onload = function () { avatarImg = img; };
      img.src = url;
    }

    function buildNodes(memList) {
      nodes = [];
      var shorts = (memList || []).filter(function (m) { return m.layer === 'short'; });
      var longs = (memList || []).filter(function (m) { return m.layer === 'long'; });

      shorts.forEach(function (m, i) {
        var angle = (i / Math.max(1, shorts.length)) * Math.PI * 2 + 0.3;
        nodes.push({
          id: m.id,
          layer: 'short',
          isArc: !!m.isArc,
          hits: Number(m.hits) || 0,
          orbitR: 64,
          tiltX: 0.26,
          tiltZ: -0.14,
          angle: angle,
          speed: 0.0085 + (i % 3) * 0.0012,
          baseSize: 5.4
        });
      });

      longs.forEach(function (m, i) {
        var angle = (i / Math.max(1, longs.length)) * Math.PI * 2 + 1.1;
        var hitBoost = Math.min(3.2, (Number(m.hits) || 0) * 0.32);
        nodes.push({
          id: m.id,
          layer: 'long',
          isArc: !!m.isArc,
          hits: Number(m.hits) || 0,
          orbitR: 98 + (i % 2) * 10,
          tiltX: -0.22,
          tiltZ: 0.16,
          angle: angle,
          speed: 0.0044 + (i % 4) * 0.0007,
          baseSize: 5.0 + hitBoost
        });
      });
    }

    function rotate3D(x, y, z) {
      // 绕 Y 轴 (yaw)
      var cy = Math.cos(yaw), sy = Math.sin(yaw);
      var x1 = x * cy - z * sy;
      var z1 = x * sy + z * cy;
      // 绕 X 轴 (pitch)
      var cp = Math.cos(pitch), sp = Math.sin(pitch);
      var y2 = y * cp - z1 * sp;
      var z2 = y * sp + z1 * cp;
      return { x: x1, y: y2, z: z2 };
    }

    function project(x, y, z) {
      var fov = 340;
      var scale = fov / (fov + z + 40);
      return {
        x: width * 0.5 + x * scale,
        y: height * 0.5 + y * scale,
        scale: scale,
        z: z
      };
    }

    function orbitPoint(r, angle, tiltX, tiltZ) {
      var ox = Math.cos(angle) * r;
      var oz = Math.sin(angle) * r;
      var oy = 0;
      // 轨道自身倾角
      var y1 = oy * Math.cos(tiltX) - oz * Math.sin(tiltX);
      var z1 = oy * Math.sin(tiltX) + oz * Math.cos(tiltX);
      var x2 = ox * Math.cos(tiltZ) - y1 * Math.sin(tiltZ);
      var y2 = ox * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);
      return rotate3D(x2, y2, z1);
    }

    function drawOrbitRing(r, tiltX, tiltZ, color, lineW, frontHalf) {
      ctx.beginPath();
      var started = false;
      var steps = 72;
      for (var i = 0; i <= steps; i++) {
        var a = (i / steps) * Math.PI * 2;
        var pt = orbitPoint(r, a, tiltX, tiltZ);
        var isFront = pt.z < 0;
        if (isFront !== frontHalf) { started = false; continue; }
        var p = project(pt.x, pt.y, pt.z);
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.stroke();
    }

    function drawCorePlanet(dark) {
      var cx = width * 0.5;
      var cy = height * 0.5;
      var radius = 31;

      // 主星柔光晕
      var halo = ctx.createRadialGradient(cx, cy, radius * 0.7, cx, cy, radius * 1.9);
      if (dark) {
        halo.addColorStop(0, 'rgba(255,255,255,0.20)');
        halo.addColorStop(1, 'rgba(255,255,255,0)');
      } else {
        halo.addColorStop(0, 'rgba(28,28,30,0.12)');
        halo.addColorStop(1, 'rgba(28,28,30,0)');
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // 主星球体底色（3D 球面明暗）
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      if (avatarImg) {
        ctx.drawImage(avatarImg, cx - radius, cy - radius, radius * 2, radius * 2);
      } else {
        var baseGrad = ctx.createRadialGradient(cx - 10, cy - 10, 4, cx, cy, radius);
        if (dark) {
          baseGrad.addColorStop(0, '#5a5a60');
          baseGrad.addColorStop(1, '#1c1c1e');
        } else {
          baseGrad.addColorStop(0, '#ffffff');
          baseGrad.addColorStop(1, '#cfd1d7');
        }
        ctx.fillStyle = baseGrad;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.fillStyle = dark ? '#f5f5f7' : '#1c1c1e';
        ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(avatarChar, cx, cy + 1);
      }

      // 叠加 3D 球体明暗立体罩（让头像融入球体）
      var shade = ctx.createRadialGradient(cx - radius * 0.36, cy - radius * 0.36, radius * 0.12, cx, cy, radius);
      shade.addColorStop(0, 'rgba(255,255,255,0.28)');
      shade.addColorStop(0.55, 'rgba(0,0,0,0)');
      shade.addColorStop(1, dark ? 'rgba(0,0,0,0.52)' : 'rgba(0,0,0,0.26)');
      ctx.fillStyle = shade;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      ctx.restore();

      // 主星极细边缘反光
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = selectedId === 'core'
        ? (dark ? 'rgba(255,255,255,0.9)' : 'rgba(17,17,17,0.85)')
        : (dark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.12)');
      ctx.lineWidth = selectedId === 'core' ? 2 : 1;
      ctx.stroke();

      projectedHits.push({ id: 'core', x: cx, y: cy, r: radius + 4, z: 0 });
    }

    function drawMiniPlanet(node, proj, dark) {
      var dim = (activeLayer !== 'all' && activeLayer !== node.layer);
      var depthAlpha = Math.max(0.32, Math.min(1, 0.78 - proj.z / 260));
      var alpha = dim ? depthAlpha * 0.28 : depthAlpha;
      var r = Math.max(3, node.baseSize * proj.scale);
      var isSel = selectedId === node.id;

      ctx.save();
      ctx.globalAlpha = alpha;

      // 未完约定呼吸光环
      if (node.isArc) {
        var pulse = 1.45 + Math.sin(timeTick * 0.06) * 0.25;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, r * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.55)' : 'rgba(17,17,17,0.42)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 3D 小行星球面明暗
      var g = ctx.createRadialGradient(proj.x - r * 0.35, proj.y - r * 0.35, r * 0.1, proj.x, proj.y, r);
      if (dark) {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.55, node.layer === 'short' ? '#d1d1d6' : '#a1a1a6');
        g.addColorStop(1, '#3a3a3c');
      } else {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, node.layer === 'short' ? '#6e6e73' : '#3a3a3c');
        g.addColorStop(1, '#111111');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, r, 0, Math.PI * 2);
      ctx.fill();

      // 选中外圈
      if (isSel) {
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, r + 4.5, 0, Math.PI * 2);
        ctx.strokeStyle = dark ? '#ffffff' : '#111111';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();

      projectedHits.push({ id: node.id, x: proj.x, y: proj.y, r: Math.max(15, r + 8), z: proj.z });
    }

    function renderFrame() {
      var dark = isDarkTheme();
      ctx.clearRect(0, 0, width, height);
      projectedHits = [];
      timeTick++;

      // 惯性与自动缓转
      yaw += velYaw + autoSpeed;
      pitch = Math.max(-0.95, Math.min(0.95, pitch + velPitch));
      velYaw *= 0.92;
      velPitch *= 0.92;

      // 1. 3D 背景视差星尘
      stars.forEach(function (st) {
        var rpt = rotate3D(st.x, st.y, st.z);
        var p = project(rpt.x, rpt.y, rpt.z);
        ctx.fillStyle = dark ? ('rgba(255,255,255,' + (st.alpha * 0.65).toFixed(2) + ')') : ('rgba(28,28,30,' + (st.alpha * 0.22).toFixed(2) + ')');
        ctx.beginPath();
        ctx.arc(p.x, p.y, st.size * p.scale, 0, Math.PI * 2);
        ctx.fill();
      });

      var shortCol = dark
        ? (activeLayer === 'short' ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.14)')
        : (activeLayer === 'short' ? 'rgba(17,17,17,0.34)' : 'rgba(17,17,17,0.11)');
      var longCol = dark
        ? (activeLayer === 'long' ? 'rgba(255,255,255,0.36)' : 'rgba(255,255,255,0.10)')
        : (activeLayer === 'long' ? 'rgba(17,17,17,0.28)' : 'rgba(17,17,17,0.08)');
      var ringCol = dark ? 'rgba(255,255,255,0.28)' : 'rgba(17,17,17,0.18)';

      // 2. 绘制主星背面的轨道与光环
      drawOrbitRing(102, -0.22, 0.16, longCol, activeLayer === 'long' ? 1.2 : 0.85, false);
      drawOrbitRing(64, 0.26, -0.14, shortCol, activeLayer === 'short' ? 1.2 : 0.85, false);
      drawOrbitRing(45, 0.48, -0.18, ringCol, 1.4, false);

      // 计算所有小行星的 3D 位置并按深度 Z 排序
      var backNodes = [];
      var frontNodes = [];
      nodes.forEach(function (n) {
        n.angle += n.speed;
        var pt = orbitPoint(n.orbitR, n.angle, n.tiltX, n.tiltZ);
        var proj = project(pt.x, pt.y, pt.z);
        if (pt.z >= 0) backNodes.push({ n: n, proj: proj });
        else frontNodes.push({ n: n, proj: proj });
      });

      backNodes.sort(function (a, b) { return b.proj.z - a.proj.z; });
      frontNodes.sort(function (a, b) { return b.proj.z - a.proj.z; });

      // 3. 主星背面的小行星
      backNodes.forEach(function (o) { drawMiniPlanet(o.n, o.proj, dark); });

      // 4. 中心 3D 主星
      drawCorePlanet(dark);

      // 5. 主星正面的光环、轨道与前景小行星
      drawOrbitRing(45, 0.48, -0.18, ringCol, 1.4, true);
      drawOrbitRing(64, 0.26, -0.14, shortCol, activeLayer === 'short' ? 1.2 : 0.85, true);
      drawOrbitRing(102, -0.22, 0.16, longCol, activeLayer === 'long' ? 1.2 : 0.85, true);
      frontNodes.forEach(function (o) { drawMiniPlanet(o.n, o.proj, dark); });

      rafId = requestAnimationFrame(renderFrame);
    }

    // 单指拖拽旋转 + 点击选中星体
    var dragging = false, moved = false, lastX = 0, lastY = 0, downX = 0, downY = 0;

    function onStart(cx, cy) {
      dragging = true; moved = false;
      lastX = downX = cx; lastY = downY = cy;
      velYaw = 0; velPitch = 0;
    }

    function onMove(cx, cy) {
      if (!dragging) return;
      var dx = cx - lastX, dy = cy - lastY;
      if (Math.hypot(cx - downX, cy - downY) > 6) moved = true;
      yaw += dx * 0.0085;
      pitch = Math.max(-0.95, Math.min(0.95, pitch + dy * 0.007));
      velYaw = dx * 0.004;
      velPitch = dy * 0.003;
      lastX = cx; lastY = cy;
    }

    function onEnd(cx, cy) {
      if (!dragging) return;
      dragging = false;
      if (!moved) {
        var rect = canvas.getBoundingClientRect();
        var lx = cx - rect.left, ly = cy - rect.top;
        // 优先命中离镜头最近（z 最小）的星体
        var hits = projectedHits.filter(function (h) { return Math.hypot(h.x - lx, h.y - ly) <= h.r; });
        hits.sort(function (a, b) { return a.z - b.z; });
        if (hits.length) {
          selectedId = hits[0].id;
          onSelect(hits[0].id);
        }
      }
    }

    var tStart = function (e) { if (e.touches[0]) onStart(e.touches[0].clientX, e.touches[0].clientY); };
    var tMove = function (e) { if (e.touches[0]) { onMove(e.touches[0].clientX, e.touches[0].clientY); } };
    var tEnd = function (e) { var t = e.changedTouches && e.changedTouches[0]; onEnd(t ? t.clientX : lastX, t ? t.clientY : lastY); };
    var mDown = function (e) { onStart(e.clientX, e.clientY); };
    var mMove = function (e) { onMove(e.clientX, e.clientY); };
    var mUp = function (e) { onEnd(e.clientX, e.clientY); };

    canvas.addEventListener('touchstart', tStart, { passive: true });
    canvas.addEventListener('touchmove', tMove, { passive: true });
    canvas.addEventListener('touchend', tEnd, { passive: true });
    canvas.addEventListener('mousedown', mDown);
    window.addEventListener('mousemove', mMove);
    window.addEventListener('mouseup', mUp);

    resize();
    rafId = requestAnimationFrame(renderFrame);

    return {
      update: function (data) {
        if (!data) return;
        if (data.memories) buildNodes(data.memories);
        if (data.activeLayer !== undefined) activeLayer = data.activeLayer;
        if (data.selectedId !== undefined) selectedId = data.selectedId;
        if (data.avatar !== undefined || data.fallbackChar !== undefined) setAvatar(data.avatar, data.fallbackChar);
      },
      resize: resize,
      destroy: function () {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
        canvas.removeEventListener('touchstart', tStart);
        canvas.removeEventListener('touchmove', tMove);
        canvas.removeEventListener('touchend', tEnd);
        canvas.removeEventListener('mousedown', mDown);
        window.removeEventListener('mousemove', mMove);
        window.removeEventListener('mouseup', mUp);
      }
    };
  }

  window._PhoneMemoryPlanet3D = { create: createPlanet3D };
})();
