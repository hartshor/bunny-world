// js/art.js — Realistic Painterly 2D Art Renderer for BunnyWorld
(function () {
  const INK = 'rgba(22, 16, 30, 0.62)';
  const SOFT_EDGE = 'rgba(18, 14, 26, 0.45)';

  function getSprite(key) {
    return window.BunnySprites ? window.BunnySprites.get(key) : null;
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function getDayNightInfo(dayNightTime) {
    const raw = dayNightTime !== undefined ? dayNightTime : 240;
    const cycle = ((raw % 600) + 600) % 600; // 0..300 = Day (5 min), 300..600 = Night (5 min)
    const isNight = cycle >= 300;
    const secondsUntilSwitch = isNight ? Math.ceil(600 - cycle) : Math.ceil(300 - cycle);

    // Smooth dusk transition around 300s (1 min after starting at 240s) and dawn around 600s/0s
    let nightFactor = 0;
    if (cycle >= 274 && cycle < 304) {
      nightFactor = smoothstep(274, 304, cycle);
    } else if (cycle >= 304 && cycle < 582) {
      nightFactor = 1;
    } else if (cycle >= 582) {
      nightFactor = 1 - smoothstep(582, 618, cycle);
    } else if (cycle < 18) {
      nightFactor = 1 - smoothstep(-18, 18, cycle);
    }

    // Warm sunset glow peaking around 289s and soft dawn glow around 0s/600s
    let sunsetGlow = 0;
    if (cycle >= 266 && cycle <= 312) {
      sunsetGlow = Math.sin(((cycle - 266) / 46) * Math.PI);
    }
    let dawnGlow = 0;
    if (cycle >= 580) {
      dawnGlow = Math.sin(((cycle - 580) / 40) * Math.PI);
    } else if (cycle <= 20) {
      dawnGlow = Math.sin(((cycle + 20) / 40) * Math.PI);
    }

    let phaseLabel = 'Day';
    if (cycle < 22 || cycle >= 580) phaseLabel = 'Dawn';
    else if (cycle < 185) phaseLabel = 'Day';
    else if (cycle < 274) phaseLabel = 'Afternoon';
    else if (cycle < 300) phaseLabel = 'Sunset';
    else phaseLabel = 'Night';

    return { cycle, isNight, nightFactor, sunsetGlow, dawnGlow, phaseLabel, secondsUntilSwitch };
  }

  function drawDayNightBg(ctx, dayKey, nightKey, state, time, opts) {
    const o = opts || {};
    const dn = getDayNightInfo(state.dayNightTime);
    const nf = Math.max(dn.nightFactor, o.forceNight || 0);
    const dayImg = getSprite(dayKey);
    const nightImg = getSprite(nightKey);
    if (!dayImg) return null;

    ctx.drawImage(dayImg, 0, 0, 960, 420);

    if (nf > 0.005) {
      ctx.save();
      if (nightImg) {
        ctx.globalAlpha = nf;
        ctx.drawImage(nightImg, 0, 0, 960, 420);
      } else {
        ctx.fillStyle = `rgba(12, 18, 54, ${nf * 0.62})`;
        ctx.fillRect(0, 0, 960, 420);
      }
      ctx.restore();
    }

    // Golden Sunset / Rosy Dawn atmospheric sky glaze
    if (dn.sunsetGlow > 0.01 && !o.forceNight) {
      ctx.save();
      const sg = ctx.createLinearGradient(0, 0, 0, 420);
      sg.addColorStop(0, `rgba(234, 88, 12, ${dn.sunsetGlow * 0.24})`);
      sg.addColorStop(0.55, `rgba(249, 115, 22, ${dn.sunsetGlow * 0.18})`);
      sg.addColorStop(1, `rgba(124, 45, 18, ${dn.sunsetGlow * 0.12})`);
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 960, 420);
      ctx.restore();
    } else if (dn.dawnGlow > 0.01 && !o.forceNight) {
      ctx.save();
      const dg = ctx.createLinearGradient(0, 0, 0, 420);
      dg.addColorStop(0, `rgba(244, 114, 182, ${dn.dawnGlow * 0.2})`);
      dg.addColorStop(0.55, `rgba(251, 191, 36, ${dn.dawnGlow * 0.16})`);
      dg.addColorStop(1, `rgba(49, 46, 129, ${dn.dawnGlow * 0.08})`);
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, 960, 420);
      ctx.restore();
    }

    // Animated twinkling stars, warm glowing lanterns/windows, and drifting fireflies at Night!
    if (nf > 0.15) {
      ctx.save();
      if (o.outdoor) {
        const starMaxY = o.starMaxY || 155;
        for (let i = 0; i < 24; i++) {
          const sx = ((i * 173 + 41) % 920) + 20;
          const sy = ((i * 67 + 15) % starMaxY) + 10;
          const tw = 0.25 + 0.75 * Math.abs(Math.sin(time * (1.8 + (i % 4) * 0.55) + i * 1.9));
          ctx.fillStyle = `rgba(240, 248, 255, ${nf * tw * 0.85})`;
          ctx.beginPath();
          ctx.arc(sx, sy, i % 5 === 0 ? 1.8 : 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (o.warmLights) {
        for (let i = 0; i < o.warmLights.length; i++) {
          const wl = o.warmLights[i];
          const flick = 0.92 + Math.sin(time * 9 + i * 2.3) * 0.08;
          const r = wl.r * flick;
          const lg = ctx.createRadialGradient(wl.x, wl.y, 4, wl.x, wl.y, r);
          lg.addColorStop(0, `rgba(255, 224, 130, ${nf * 0.34})`);
          lg.addColorStop(0.5, `rgba(245, 158, 11, ${nf * 0.16})`);
          lg.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(wl.x, wl.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (o.fireflies) {
        for (let i = 0; i < o.fireflies; i++) {
          const fx = ((i * 131 + 50) % 860) + 50 + Math.sin(time * (0.7 + (i % 3) * 0.25) + i) * 26;
          const fy = 195 + ((i * 47) % 165) + Math.cos(time * (0.9 + (i % 4) * 0.2) + i * 1.4) * 14;
          const glow = Math.max(0, Math.sin(time * 2.8 + i * 2.1));
          if (glow > 0.1) {
            const fg = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 7.5);
            fg.addColorStop(0, `rgba(254, 249, 195, ${nf * glow * 0.95})`);
            fg.addColorStop(0.45, `rgba(163, 230, 53, ${nf * glow * 0.45})`);
            fg.addColorStop(1, 'rgba(163, 230, 53, 0)');
            ctx.fillStyle = fg;
            ctx.beginPath(); ctx.arc(fx, fy, 7.5, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      ctx.restore();
    }
    return { dn, nf };
  }

  function drawNightActorAtmosphere(ctx, state, time) {
    const outdoorRooms = ['playground', 'savannah', 'savannah_village', 'forest'];
    const isOutdoor = outdoorRooms.includes(state.room);
    const isHouse = state.room === 'house';
    if (!isOutdoor && !isHouse) return;
    const dn = getDayNightInfo(state.dayNightTime);
    const nf = state.mode === 'sleep_cutscene' ? Math.max(dn.nightFactor, 0.85) : dn.nightFactor;

    ctx.save();
    if (nf > 0.02) {
      // Subtle cool moonlit veil over characters/props so they sit naturally inside the night scene
      ctx.fillStyle = isHouse
        ? `rgba(14, 20, 48, ${nf * 0.14})`
        : `rgba(16, 28, 72, ${nf * 0.22})`;
      ctx.fillRect(0, 0, 960, 420);
    } else if (isOutdoor && dn.sunsetGlow > 0.02) {
      ctx.fillStyle = `rgba(245, 130, 48, ${dn.sunsetGlow * 0.1})`;
      ctx.fillRect(0, 0, 960, 420);
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawSoftShadow(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    const g = ctx.createRadialGradient(x, y, rx * 0.15, x, y, rx);
    g.addColorStop(0, `rgba(12, 16, 22, ${alpha || 0.36})`);
    g.addColorStop(0.65, `rgba(12, 16, 22, ${(alpha || 0.36) * 0.45})`);
    g.addColorStop(1, 'rgba(12, 16, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPaintedSignpost(ctx, sx, sy, lines, opts) {
    const o = opts || {};
    const dir = o.dir === undefined ? 1 : o.dir; // 1 = right, -1 = left
    const scale = o.scale || 1;
    const labelColor = o.labelColor || '#fff7e6';
    const strokeColor = o.strokeColor || '#2b1506';
    const textLines = Array.isArray(lines) ? lines : [String(lines)];
    const sp = getSprite('sprite_sign_arrow');
    ctx.save();
    drawSoftShadow(ctx, sx, sy + 2, 22 * scale, 6 * scale, 0.36);
    if (o.glowColor) {
      const pulse = 0.88 + Math.sin((o.time || 0) * 4.5) * 0.12;
      const g = ctx.createRadialGradient(sx, sy - 44 * scale, 6, sx, sy - 44 * scale, 48 * scale * pulse);
      g.addColorStop(0, o.glowInner || 'rgba(255, 250, 210, 0.86)');
      g.addColorStop(0.48, o.glowColor);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(sx, sy - 44 * scale, 48 * scale * pulse, 0, Math.PI * 2); ctx.fill();
    }
    if (sp) {
      const targetH = 74 * scale;
      const targetW = targetH * (sp.naturalWidth / Math.max(1, sp.naturalHeight));
      ctx.save();
      ctx.translate(sx, sy + 4);
      if (dir < 0) ctx.scale(-1, 1);
      if (o.filter) ctx.filter = o.filter;
      ctx.drawImage(sp, -targetW * 0.45, -targetH, targetW, targetH);
      ctx.filter = 'none';
      ctx.restore();

      const boardY = sy - targetH * 0.68;
      const boardX = sx + (dir < 0 ? -4 * scale : 4 * scale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = strokeColor;
      ctx.fillStyle = labelColor;
      if (textLines.length === 1) {
        ctx.font = `bold ${Math.round((o.fontSize || 10.5) * scale)}px Trebuchet MS`;
        ctx.strokeText(textLines[0], boardX, boardY);
        ctx.fillText(textLines[0], boardX, boardY);
      } else {
        ctx.font = `bold ${Math.round((o.fontSize || 9.2) * scale)}px Trebuchet MS`;
        const lineGap = 10.5 * scale;
        textLines.forEach((ln, idx) => {
          const ly = boardY + (idx - (textLines.length - 1) / 2) * lineGap;
          ctx.strokeText(ln, boardX, ly);
          ctx.fillText(ln, boardX, ly);
        });
      }
      ctx.restore();
      return;
    }

    // Fallback wooden signpost
    ctx.fillStyle = '#4e2f19'; ctx.fillRect(sx - 4, sy - 46, 8, 46);
    const sg = ctx.createLinearGradient(sx, sy - 46, sx, sy - 24);
    sg.addColorStop(0, '#f3d9a8'); sg.addColorStop(1, '#b5864c');
    ctx.fillStyle = sg; ctx.strokeStyle = '#3b210e'; ctx.lineWidth = 1.8;
    roundRect(ctx, sx - 42, sy - 46, 84, 24, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#291406'; ctx.font = 'bold 10px Trebuchet MS'; ctx.textAlign = 'center';
    ctx.fillText(textLines.join(' '), sx, sy - 31);
    ctx.restore();
  }

  function drawPaintedArchway(ctx, cx, bottomY, w, h, opts) {
    const o = opts || {};
    const type = o.type || 'dark'; // 'dark' | 'sealed' | 'sunlit'
    const key = type === 'sealed' ? 'sprite_sealed_gate' : type === 'sunlit' ? 'sprite_sunlit_arch' : 'sprite_stone_arch';
    const sp = getSprite(key);
    ctx.save();
    if (o.glowColor) {
      const g = ctx.createRadialGradient(cx, bottomY - h * 0.45, 6, cx, bottomY - h * 0.45, w * 0.72);
      g.addColorStop(0, o.glowColor);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, bottomY - h * 0.45, w * 0.72, 0, Math.PI * 2); ctx.fill();
    }
    if (sp) {
      if (o.filter) ctx.filter = o.filter;
      ctx.drawImage(sp, cx - w * 0.5, bottomY - h, w, h);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = type === 'sealed' ? '#1f1633' : '#0b0814';
      ctx.beginPath();
      ctx.ellipse(cx, bottomY - h * 0.35, w * 0.44, h * 0.55, 0, Math.PI, 0);
      ctx.lineTo(cx + w * 0.44, bottomY); ctx.lineTo(cx - w * 0.44, bottomY); ctx.closePath(); ctx.fill();
    }
    if (o.label) {
      const ly = o.labelY !== undefined ? o.labelY : bottomY - h - 10;
      ctx.font = 'bold 11px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(o.label).width + 18;
      ctx.fillStyle = 'rgba(18, 12, 30, 0.84)';
      roundRect(ctx, cx - tw / 2, ly - 10, tw, 20, 6);
      ctx.fill();
      ctx.strokeStyle = o.labelBorder || (type === 'sealed' ? '#f43f5e' : '#d97706');
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = o.labelColor || (type === 'sealed' ? '#fda4af' : '#fde68a');
      ctx.fillText(o.label, cx, ly);
    }
    ctx.restore();
  }

  function drawStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.4);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, color || '#ffd166');
    g.addColorStop(1, 'rgba(255, 215, 100, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color || '#ffd166';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.32;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDustMotes(ctx, time, count, color, yMax) {
    ctx.save();
    ctx.fillStyle = color || 'rgba(255, 245, 200, 0.45)';
    for (let i = 0; i < count; i++) {
      const seed = i * 97.3;
      const mx = ((seed * 13 + time * (8 + (i % 5) * 3)) % 980) - 10;
      const my = ((seed * 7 + Math.sin(time * 0.8 + i) * 26) % (yMax || 390) + (yMax || 390)) % (yMax || 390);
      const r = 1.1 + (i % 3) * 0.7;
      ctx.globalAlpha = 0.18 + Math.abs(Math.sin(time * 1.5 + i)) * 0.42;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCinematicVignette(ctx, alpha, tint) {
    ctx.save();
    const vg = ctx.createRadialGradient(480, 210, 220, 480, 210, 560);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, tint || `rgba(12, 8, 20, ${alpha || 0.28})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 960, 420);
    ctx.restore();
  }

  function drawAcaciaTree(ctx, x, y, opts) {
    const { scale = 1, time = 0, isBg = false } = opts || {};
    ctx.save();
    if (isBg) ctx.globalAlpha = 0.56;
    const sway = Math.sin(time * 1.2 + x * 0.02) * 2.2 * scale;
    if (!isBg) {
      drawSoftShadow(ctx, x + 12 * scale, y + 4, 86 * scale, 14 * scale, 0.34);
    }
    // Gnarled, sun-baked multi-forked acacia trunk & boughs
    const trG = ctx.createLinearGradient(x - 16 * scale, y, x + 16 * scale, y);
    trG.addColorStop(0, '#362315');
    trG.addColorStop(0.5, '#593b25');
    trG.addColorStop(1, '#26170d');
    ctx.strokeStyle = trG;
    ctx.lineCap = 'round';
    ctx.lineWidth = 14 * scale;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 6 * scale, y - 54 * scale, x + 3 * scale + sway * 0.3, y - 102 * scale);
    ctx.stroke();

    const branches = [
      { cx: -28, cy: -124, ex: -78, ey: -138, w: 7.5 },
      { cx: -8, cy: -132, ex: -26, ey: -154, w: 6.5 },
      { cx: 24, cy: -128, ex: 74, ey: -142, w: 7.5 },
      { cx: 10, cy: -134, ex: 34, ey: -156, w: 6 }
    ];
    for (const b of branches) {
      ctx.lineWidth = b.w * scale;
      ctx.beginPath();
      ctx.moveTo(x + 2 * scale + sway * 0.3, y - 96 * scale);
      ctx.quadraticCurveTo(x + b.cx * scale + sway * 0.5, y + b.cy * scale, x + b.ex * scale + sway, y + b.ey * scale);
      ctx.stroke();
    }

    // Organic Textured Umbrella Acacia Foliage Clusters (leafy silhouette puffs instead of plain ovals!)
    const clusters = [
      { ox: -72, oy: -140, rx: 30, ry: 12, c1: '#5d732a', c2: '#283611' },
      { ox: -42, oy: -148, rx: 36, ry: 15, c1: '#6e8433', c2: '#2d3d14' },
      { ox: -10, oy: -158, rx: 42, ry: 16, c1: '#80943a', c2: '#354718' },
      { ox: 28, oy: -154, rx: 40, ry: 15, c1: '#748a35', c2: '#2f4015' },
      { ox: 64, oy: -142, rx: 34, ry: 13, c1: '#5f752b', c2: '#263410' },
      { ox: 4, oy: -146, rx: 48, ry: 13, c1: '#4d6122', c2: '#212e0e' }
    ];
    for (const c of clusters) {
      const cx = x + c.ox * scale + sway;
      const cy = y + c.oy * scale;
      const cg = ctx.createLinearGradient(cx, cy - c.ry * scale, cx, cy + c.ry * scale);
      cg.addColorStop(0, '#b3b54e');
      cg.addColorStop(0.32, c.c1);
      cg.addColorStop(1, c.c2);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(cx, cy, c.rx * scale, c.ry * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      // Fine leafy foliage fringe tufts around perimeter
      ctx.fillStyle = c.c1;
      for (let ti = -3; ti <= 3; ti++) {
        ctx.beginPath();
        ctx.arc(cx + ti * c.rx * 0.28 * scale, cy + ((ti % 2) * 3 - 4) * scale, (5.5 + (Math.abs(ti) % 2) * 2) * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      // Golden sunlit top canopy highlight
      ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx, cy - c.ry * 0.45 * scale, c.rx * 0.68 * scale, c.ry * 0.3 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==================== REALISTIC PALM TREE ====================
  function drawPalmTree(ctx, x, y, opts) {
    const {
      height = 175,
      lean = 18,
      scale = 1,
      time = 0,
      shake = 0,
      hasSap = false,
      hasCoconuts = false,
      isBg = false
    } = opts || {};

    const sway = Math.sin(time * 1.8 + x * 0.025) * 3.5 + Math.sin(shake * 35) * shake * 12;
    const topX = x + lean * scale + sway;
    const topY = y - height * scale;
    const midX = x + lean * 0.42 * scale + sway * 0.45;
    const midY = y - height * 0.52 * scale;

    ctx.save();
    if (isBg) ctx.globalAlpha = 0.58;

    if (!isBg) {
      drawSoftShadow(ctx, x + 16 * scale, y + 4, 48 * scale, 12 * scale, 0.32);
    }

    // Realistic tapered ringed palm trunk with sunlit/shadow cylindrical gradient
    const segments = 12;
    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const p0x = (1 - t0) * (1 - t0) * x + 2 * (1 - t0) * t0 * midX + t0 * t0 * topX;
      const p0y = (1 - t0) * (1 - t0) * y + 2 * (1 - t0) * t0 * midY + t0 * t0 * topY;
      const p1x = (1 - t1) * (1 - t1) * x + 2 * (1 - t1) * t1 * midX + t1 * t1 * topX;
      const p1y = (1 - t1) * (1 - t1) * y + 2 * (1 - t1) * t1 * midY + t1 * t1 * topY;

      const w0 = (15 - i * 0.78) * scale;
      const w1 = (14.2 - i * 0.78) * scale;

      const tg = ctx.createLinearGradient(p0x - w0, p0y, p0x + w0, p0y);
      tg.addColorStop(0, '#4f3321');
      tg.addColorStop(0.45, i % 2 === 0 ? '#7c5539' : '#704b31');
      tg.addColorStop(0.82, '#a37552');
      tg.addColorStop(1, '#68452d');

      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(p0x - w0, p0y + 1);
      ctx.lineTo(p0x + w0, p0y + 1);
      ctx.lineTo(p1x + w1, p1y);
      ctx.lineTo(p1x - w1, p1y);
      ctx.closePath();
      ctx.fill();

      // Bark ring ridge shadow
      ctx.strokeStyle = 'rgba(38, 22, 12, 0.45)';
      ctx.lineWidth = Math.max(1, 1.3 * scale);
      ctx.beginPath();
      ctx.moveTo(p1x - w1, p1y);
      ctx.quadraticCurveTo((p1x), p1y + 3 * scale, p1x + w1, p1y);
      ctx.stroke();
    }

    // Translucent Golden Amber Resin Sap oozing down trunk
    if (hasSap) {
      const sx = x + lean * 0.36 * scale + sway * 0.32;
      const sy = y - height * 0.44 * scale;
      const drip = Math.sin(time * 2.6 + x) * 2.5;
      const sg = ctx.createRadialGradient(sx + 4, sy - 4, 1, sx + 6, sy + 2, 13 * scale);
      sg.addColorStop(0, '#fff4b8');
      sg.addColorStop(0.35, '#f59e0b');
      sg.addColorStop(0.8, '#b45309');
      sg.addColorStop(1, 'rgba(120, 53, 15, 0.85)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sx + 1, sy - 12 * scale);
      ctx.bezierCurveTo(sx + 13 * scale, sy - 8 * scale, sx + 14 * scale, sy + 9 * scale, sx + 6 * scale, sy + 13 * scale);
      ctx.bezierCurveTo(sx - 2 * scale, sy + 9 * scale, sx - 2 * scale, sy - 6 * scale, sx + 1, sy - 12 * scale);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + 8 * scale, sy + 17 * scale + drip, 4.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      // Specular catchlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.beginPath();
      ctx.ellipse(sx + 4 * scale, sy - 4 * scale, 2.2 * scale, 3.8 * scale, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Realistic Fibrous Coconut Cluster
    if (hasCoconuts) {
      const cocoOffsets = [[-9, 9], [8, 10], [0, 16]];
      for (const [ox, oy] of cocoOffsets) {
        const cx = topX + ox * scale;
        const cy = topY + oy * scale;
        const cg = ctx.createRadialGradient(cx + 3 * scale, cy - 3 * scale, 1.5, cx, cy, 10 * scale);
        cg.addColorStop(0, '#8d5b35');
        cg.addColorStop(0.55, '#59341a');
        cg.addColorStop(1, '#2b1609');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 8.8 * scale, 9.8 * scale, 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Realistic Feathered Palm Fronds (arched central rachis + individual leaflets!)
    const fronds = [
      { ang: -2.72, len: 82, droop: 36, c1: '#1d542d', c2: '#337a43' },
      { ang: -2.18, len: 76, droop: 18, c1: '#286b3a', c2: '#4e9c54' },
      { ang: -1.42, len: 70, droop: 12, c1: '#2e7540', c2: '#5cb35e' },
      { ang: -0.68, len: 80, droop: 28, c1: '#286b3a', c2: '#59ad58' },
      { ang: -0.05, len: 74, droop: 42, c1: '#1e542e', c2: '#3f8748' },
      { ang: 2.95, len: 68, droop: 44, c1: '#194726', c2: '#32703d' }
    ];

    for (const f of fronds) {
      const a = f.ang + Math.sin(time * 2.2 + f.ang * 1.7) * 0.055;
      const ex = topX + Math.cos(a) * f.len * scale;
      const ey = topY + Math.sin(a) * f.len * scale + f.droop * scale;
      const cx = topX + Math.cos(a) * f.len * 0.52 * scale;
      const cy = topY + Math.sin(a) * f.len * 0.52 * scale - 16 * scale;

      // Leaflets along the curved spine
      const leafCount = isBg ? 8 : 14;
      for (let li = 1; li <= leafCount; li++) {
        const t = li / (leafCount + 0.5);
        const lx = (1 - t) * (1 - t) * topX + 2 * (1 - t) * t * cx + t * t * ex;
        const ly = (1 - t) * (1 - t) * topY + 2 * (1 - t) * t * cy + t * t * ey;
        const leafLen = Math.sin(t * Math.PI) * 24 * scale + 5 * scale;
        const droopY = leafLen * 0.85;
        const sideDir = Math.cos(a) >= 0 ? 1 : -1;

        ctx.fillStyle = li % 2 === 0 ? f.c2 : f.c1;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + sideDir * 4 * scale, ly + droopY * 0.45, lx - sideDir * 3 * scale, ly + droopY);
        ctx.quadraticCurveTo(lx - sideDir * 5 * scale, ly + droopY * 0.4, lx + 2.5 * scale, ly);
        ctx.closePath();
        ctx.fill();
      }

      // Central sunlit frond stem (rachis)
      ctx.strokeStyle = '#6da856';
      ctx.lineWidth = Math.max(1.2, 2.2 * scale);
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.stroke();
    }

    ctx.restore();
  }

  // ==================== REALISTIC PLAYGROUND SLIDE ====================
  function drawSlide(ctx, x, y) {
    ctx.save();
    drawSoftShadow(ctx, x + 76, y + 7, 108, 18, 0.32);

    // Metallic tubular steel ladder & frame
    const drawMetalLeg = (x1, y1, x2, y2, w) => {
      const g = ctx.createLinearGradient(x1, y1, x1 + w, y1);
      g.addColorStop(0, '#6e1c24');
      g.addColorStop(0.35, '#c93842');
      g.addColorStop(0.65, '#f07178');
      g.addColorStop(1, '#5c141b');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2 + w, y2);
      ctx.lineTo(x1 + w, y1);
      ctx.closePath();
      ctx.fill();
    };
    drawMetalLeg(x - 10, y, x + 8, y - 138, 9);
    drawMetalLeg(x + 16, y, x + 32, y - 138, 9);

    // Brushed metal ladder rungs with subtle shadows
    for (let i = 1; i <= 5; i++) {
      const ry = y - i * 22;
      const rx = x + i * 3.1;
      const rg = ctx.createLinearGradient(rx, ry, rx, ry + 6);
      rg.addColorStop(0, '#f8fafc');
      rg.addColorStop(0.45, '#cbd5e1');
      rg.addColorStop(1, '#64748b');
      ctx.fillStyle = rg;
      roundRect(ctx, rx - 2, ry, 27, 6, 2);
      ctx.fill();
    }

    // Textured steel top platform
    const pg = ctx.createLinearGradient(x + 4, y - 145, x + 4, y - 131);
    pg.addColorStop(0, '#64748b');
    pg.addColorStop(0.5, '#334155');
    pg.addColorStop(1, '#1e293b');
    ctx.fillStyle = pg;
    roundRect(ctx, x + 2, y - 145, 50, 12, 3);
    ctx.fill();

    // Curved steel handrail
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + 9, y - 144);
    ctx.quadraticCurveTo(x + 25, y - 180, x + 45, y - 144);
    ctx.stroke();
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 11, y - 145);
    ctx.quadraticCurveTo(x + 25, y - 178, x + 43, y - 145);
    ctx.stroke();

    // Molded Glossy Fiberglass Yellow Chute — Back wall
    const backG = ctx.createLinearGradient(x + 36, y - 145, x + 160, y);
    backG.addColorStop(0, '#d97706');
    backG.addColorStop(0.5, '#b45309');
    backG.addColorStop(1, '#92400e');
    ctx.fillStyle = backG;
    ctx.beginPath();
    ctx.moveTo(x + 44, y - 146);
    ctx.bezierCurveTo(x + 92, y - 136, x + 108, y - 24, x + 168, y - 12);
    ctx.lineTo(x + 168, y + 2);
    ctx.bezierCurveTo(x + 98, y - 10, x + 84, y - 122, x + 36, y - 132);
    ctx.closePath();
    ctx.fill();

    // Main sunlit fiberglass chute surface
    const chuteG = ctx.createLinearGradient(x + 40, y - 135, x + 145, y + 6);
    chuteG.addColorStop(0, '#fef08a');
    chuteG.addColorStop(0.45, '#facc15');
    chuteG.addColorStop(0.85, '#eab308');
    chuteG.addColorStop(1, '#ca8a04');
    ctx.fillStyle = chuteG;
    ctx.beginPath();
    ctx.moveTo(x + 36, y - 136);
    ctx.bezierCurveTo(x + 86, y - 126, x + 98, y - 16, x + 162, y - 4);
    ctx.lineTo(x + 148, y + 6);
    ctx.bezierCurveTo(x + 82, y - 6, x + 70, y - 114, x + 22, y - 128);
    ctx.closePath();
    ctx.fill();

    // Glossy specular sheen streak down the chute!
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 33, y - 130);
    ctx.bezierCurveTo(x + 81, y - 118, x + 93, y - 12, x + 150, y - 1);
    ctx.stroke();

    // Molded front safety rim
    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 25, y - 131);
    ctx.bezierCurveTo(x + 75, y - 120, x + 88, y - 10, x + 154, y + 2);
    ctx.stroke();
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 26, y - 133);
    ctx.bezierCurveTo(x + 76, y - 122, x + 89, y - 12, x + 154, y);
    ctx.stroke();

    ctx.restore();
  }

  function drawEgg(ctx, x, y, opts) {
    const { rot = 0, cracked = false, scale = 1 } = opts || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    if (!cracked) {
      const eg = ctx.createRadialGradient(-5, -6, 2, 0, 2, 20);
      eg.addColorStop(0, '#fffdf9');
      eg.addColorStop(0.55, '#f2e6d5');
      eg.addColorStop(1, '#bda891');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = SOFT_EDGE;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Natural organic speckles
      const spots = [[-5, -6, 3.2, '#8fa69d'], [5, 2, 3.8, '#b89485'], [-2, 8, 2.6, '#c7ab7c'], [4, -9, 2, '#9e8f82']];
      for (const [sx, sy, sr, sc] of spots) {
        ctx.fillStyle = sc;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.ellipse(sx, sy, sr, sr * 0.8, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      drawSoftShadow(ctx, 2, 10, 28, 7, 0.25);
      const drawHalf = (pts) => {
        const g = ctx.createLinearGradient(-20, -8, 20, 10);
        g.addColorStop(0, '#fdfaf3');
        g.addColorStop(1, '#c4b19b');
        ctx.fillStyle = g;
        ctx.strokeStyle = SOFT_EDGE;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawHalf([[-22, 4], [-17, -8], [-6, -5], [-10, 2], [-4, 5], [-12, 10]]);
      drawHalf([[8, 7], [13, 0], [19, 3], [24, -4], [25, 8], [14, 12]]);
    }
    ctx.restore();
  }

  function drawSapGlob(ctx, x, y, time) {
    ctx.save();
    const bob = Math.sin(time * 3.5 + x) * 1.2;
    drawSoftShadow(ctx, x, y + 6, 17, 6, 0.28);
    const g = ctx.createRadialGradient(x - 4, y - 5 + bob, 1.5, x, y, 16);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.35, '#f59e0b');
    g.addColorStop(0.85, '#b45309');
    g.addColorStop(1, '#78350f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 4);
    ctx.quadraticCurveTo(x - 14, y - 9 + bob, x, y - 12 + bob);
    ctx.quadraticCurveTo(x + 14, y - 8 + bob, x + 14, y + 4);
    ctx.quadraticCurveTo(x, y + 9, x - 14, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(x - 4, y - 5 + bob, 4.2, 2.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==================== REALISTIC GROWNUP CHARACTER ====================
  function drawGrownup(ctx, x, y, opts) {
    const {
      facing = 1,
      walkPhase = 0,
      isWalking = false,
      isTalking = false,
      actionAnim = 0,
      dizzy = 0,
      hasSword = false,
      hasShield = false,
      hasReflectShield = false,
      shieldCursed = false,
      slashAnim = 0,
      isBlocking = false,
      time = 0
    } = opts || {};

    ctx.save();
    ctx.translate(x, y);
    drawSoftShadow(ctx, 0, 3, 24, 7, 0.36);

    ctx.scale(facing, 1);

    const stride = isWalking ? Math.sin(walkPhase) * 12 : 0;
    const bounce = isWalking ? Math.abs(Math.sin(walkPhase)) * 3.5 : Math.sin(time * 2.2) * 0.8;
    const armSwing = slashAnim > 0
      ? Math.sin(slashAnim * Math.PI) * 34
      : actionAnim > 0
        ? Math.sin(actionAnim * Math.PI) * 26
        : -stride * 0.65;

    ctx.translate(0, -bounce);

    // High-detail painted transparent sprite rendering when loaded!
    const heroSprite = getSprite('sprite_grownup');
    if (heroSprite) {
      const drawShieldBadge = (shX, shY, rot, blocked) => {
        ctx.save();
        ctx.translate(shX, shY);
        if (rot) ctx.rotate(rot);
        if (blocked) {
          const bg = ctx.createRadialGradient(4, 0, 8, 4, 0, 36);
          bg.addColorStop(0, hasReflectShield ? 'rgba(224, 242, 254, 0.62)' : 'rgba(125, 211, 252, 0.5)');
          bg.addColorStop(0.7, 'rgba(56, 189, 248, 0.22)');
          bg.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath(); ctx.arc(4, 0, 36, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = hasReflectShield ? '#f0f9ff' : 'rgba(186, 230, 253, 0.92)';
          ctx.lineWidth = 2.8;
          ctx.beginPath(); ctx.arc(6, 0, 33, -1.18, 1.18); ctx.stroke();
        }
        const sg = ctx.createLinearGradient(-13, -17, 14, 19);
        if (hasReflectShield) {
          sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.35, '#bae6fd'); sg.addColorStop(0.7, '#38bdf8'); sg.addColorStop(1, '#0284c7');
        } else {
          sg.addColorStop(0, '#3b82f6'); sg.addColorStop(0.45, '#1d4ed8'); sg.addColorStop(1, '#1e3a8a');
        }
        ctx.fillStyle = sg;
        ctx.strokeStyle = hasReflectShield ? '#e0f2fe' : '#f59e0b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-13, -16); ctx.lineTo(13, -16); ctx.lineTo(13, 3);
        ctx.quadraticCurveTo(0, 20, 0, 20); ctx.quadraticCurveTo(-13, 3, -13, 3);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        drawStar(ctx, 0, -2, 5.5, hasReflectShield ? '#ffffff' : '#fde68a');
        ctx.restore();
      };

      // If shield is cursed and NOT actively held, strap it visibly BEHIND the back!
      if (hasShield && shieldCursed && !isBlocking) {
        drawShieldBadge(-22, -62, -0.35, false);
      }

      const targetH = 122;
      const targetW = targetH * (heroSprite.naturalWidth / Math.max(1, heroSprite.naturalHeight));
      const tilt = isWalking ? Math.sin(walkPhase) * 0.055 : 0;
      const breath = Math.sin(time * 2.5) * 0.012;
      ctx.save();
      ctx.rotate(tilt);
      ctx.scale(1 + breath, 1 - breath);
      ctx.drawImage(heroSprite, -targetW * 0.5, -targetH + 3, targetW, targetH);
      ctx.restore();

      // Equipped Iron Sword (with gleaming arc on slash!)
      if (hasSword) {
        ctx.save();
        const swRot = slashAnim > 0 ? -1.4 + Math.sin(slashAnim * Math.PI) * 2.65 : -0.38 + Math.sin(time * 2.4) * 0.04;
        ctx.translate(16, -54);
        ctx.rotate(swRot);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(-2.5, 4, 5, 11);
        ctx.fillStyle = '#d97706'; ctx.fillRect(-10, 1, 20, 4.5);
        const blG = ctx.createLinearGradient(-4, -36, 4, 2);
        blG.addColorStop(0, '#ffffff'); blG.addColorStop(0.5, '#cbd5e1'); blG.addColorStop(1, '#64748b');
        ctx.fillStyle = blG;
        ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(-3, -34); ctx.lineTo(0, -43); ctx.lineTo(3, -34); ctx.lineTo(4, 2); ctx.closePath(); ctx.fill();
        ctx.restore();
        if (slashAnim > 0.12) {
          ctx.save();
          ctx.strokeStyle = `rgba(224, 242, 254, ${Math.min(0.95, slashAnim * 1.15)})`;
          ctx.lineWidth = 7 * slashAnim;
          ctx.beginPath(); ctx.arc(14, -56, 48, -1.25, 1.05); ctx.stroke();
          ctx.restore();
        }
      }

      // Shield in front when blocking (or uncursed)
      if (hasShield && (!shieldCursed || isBlocking)) {
        drawShieldBadge(isBlocking ? 26 : 20, isBlocking ? -62 : -52, isBlocking ? 0.04 : 0.12, isBlocking);
      }

      if (dizzy > 0) {
        for (let i = 0; i < 3; i++) {
          const a = time * 6 + i * ((Math.PI * 2) / 3);
          drawStar(ctx, Math.cos(a) * 20, -124 + Math.sin(a) * 5, 5.5, '#fde68a');
        }
      }
      ctx.restore();
      return;
    }

    // If Cursed Shield snapped BEHIND BACK, draw it cleanly strapped behind the torso!
    const drawShieldMesh = (shX, shY, rot, blocked, cursedBack) => {
      ctx.save();
      ctx.translate(shX, shY);
      if (rot) ctx.rotate(rot);
      if (blocked) {
        const bg = ctx.createRadialGradient(4, 0, 8, 4, 0, 34);
        bg.addColorStop(0, 'rgba(125, 211, 252, 0.45)');
        bg.addColorStop(0.7, 'rgba(56, 189, 248, 0.2)');
        bg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(4, 0, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(6, 0, 31, -1.15, 1.15);
        ctx.stroke();
      }
      // Heater shield metallic enamel gradient (Mirrored Reflect Shield upgrade vs Knight Shield!)
      const sg = ctx.createLinearGradient(-12, -16, 13, 18);
      if (hasReflectShield) {
        sg.addColorStop(0, '#f8fafc');
        sg.addColorStop(0.35, '#bae6fd');
        sg.addColorStop(0.7, '#38bdf8');
        sg.addColorStop(1, '#0284c7');
      } else {
        sg.addColorStop(0, '#3b82f6');
        sg.addColorStop(0.45, '#1d4ed8');
        sg.addColorStop(1, '#1e3a8a');
      }
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(-12, -16);
      ctx.lineTo(12, -16);
      ctx.lineTo(12, 2);
      ctx.quadraticCurveTo(0, 19, 0, 19);
      ctx.quadraticCurveTo(-12, 2, -12, 2);
      ctx.closePath();
      ctx.fill();
      // Brushed gold or crystalline mirror rim
      ctx.strokeStyle = cursedBack ? '#f43f5e' : hasReflectShield ? '#e0f2fe' : '#f59e0b';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      // Specular metallic sheen
      ctx.fillStyle = hasReflectShield ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(-9, -13);
      ctx.lineTo(1, -13);
      ctx.lineTo(-4, 11);
      ctx.lineTo(-9, 1);
      ctx.closePath();
      ctx.fill();
      drawStar(ctx, 0, -2, hasReflectShield ? 6 : 5, hasReflectShield ? '#ffffff' : '#fde68a');
      if (cursedBack) {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 19 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    if (hasShield && !isBlocking && shieldCursed) {
      drawShieldMesh(-17, -56, -0.24, false, true);
    }

    // Back Leg (shaded realistic denim jeans + leather boot)
    const leg1G = ctx.createLinearGradient(-12, -40, 6, -40);
    leg1G.addColorStop(0, '#1e3a5f');
    leg1G.addColorStop(0.6, '#2d4f7c');
    leg1G.addColorStop(1, '#172c4a');
    ctx.fillStyle = leg1G;
    ctx.beginPath();
    ctx.moveTo(-5, -42);
    ctx.lineTo(-9 - stride * 0.75, -8);
    ctx.lineTo(1 - stride * 0.75, -8);
    ctx.lineTo(4, -42);
    ctx.closePath();
    ctx.fill();
    // Back boot
    ctx.fillStyle = '#3b2314';
    ctx.beginPath();
    ctx.ellipse(-2 - stride * 0.75, -5, 9.5, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Front Leg
    const leg2G = ctx.createLinearGradient(-6, -40, 12, -40);
    leg2G.addColorStop(0, '#274973');
    leg2G.addColorStop(0.55, '#426ea3');
    leg2G.addColorStop(1, '#233f63');
    ctx.fillStyle = leg2G;
    ctx.beginPath();
    ctx.moveTo(-1, -42);
    ctx.lineTo(-3 + stride * 0.82, -7);
    ctx.lineTo(8 + stride * 0.82, -7);
    ctx.lineTo(9, -42);
    ctx.closePath();
    ctx.fill();
    // Front leather boot with highlight
    const bootG = ctx.createLinearGradient(0, -10, 0, 0);
    bootG.addColorStop(0, '#6e4226');
    bootG.addColorStop(0.6, '#4a2b17');
    bootG.addColorStop(1, '#24140a');
    ctx.fillStyle = bootG;
    ctx.beginPath();
    ctx.ellipse(5 + stride * 0.82, -4, 10.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Torso — Realistic shaded knit sweater + teal utility outdoor jacket
    const shirtG = ctx.createLinearGradient(-12, -78, 14, -38);
    shirtG.addColorStop(0, '#d97706');
    shirtG.addColorStop(0.5, '#f59e0b');
    shirtG.addColorStop(1, '#b45309');
    ctx.fillStyle = shirtG;
    ctx.beginPath();
    ctx.moveTo(-13, -78);
    ctx.lineTo(14, -79);
    ctx.lineTo(11, -39);
    ctx.lineTo(-11, -39);
    ctx.closePath();
    ctx.fill();

    // Jacket panels with realistic folds & shading
    const jackG = ctx.createLinearGradient(-15, -78, 16, -78);
    jackG.addColorStop(0, '#115e59');
    jackG.addColorStop(0.45, '#14b8a6');
    jackG.addColorStop(1, '#0f766e');
    ctx.fillStyle = jackG;
    ctx.beginPath();
    ctx.moveTo(-15, -78);
    ctx.lineTo(-3, -78);
    ctx.lineTo(-5, -38);
    ctx.lineTo(-13, -38);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5, -79);
    ctx.lineTo(15, -79);
    ctx.lineTo(12, -38);
    ctx.lineTo(5, -38);
    ctx.closePath();
    ctx.fill();

    // Belt
    ctx.fillStyle = '#3b2314';
    ctx.fillRect(-11, -43, 22, 4.5);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, -43.5, 5, 5.5);

    // Neck with chin shadow
    ctx.fillStyle = '#d99e82';
    ctx.fillRect(-4, -87, 9, 10);
    ctx.fillStyle = 'rgba(90, 45, 30, 0.28)';
    ctx.fillRect(-4, -87, 9, 4);

    // Realistic Sculpted Head, Ear & Face Shading
    const skinG = ctx.createRadialGradient(6, -104, 2.5, 1, -99, 19);
    skinG.addColorStop(0, '#ffe6d5');
    skinG.addColorStop(0.55, '#f2bfa4');
    skinG.addColorStop(0.88, '#cf9476');
    skinG.addColorStop(1, '#a86e54');
    ctx.fillStyle = skinG;
    ctx.beginPath();
    ctx.ellipse(2, -100, 14, 17, -0.04, 0, Math.PI * 2);
    ctx.fill();
    // Subtle cheek blush & sculpted ear
    ctx.fillStyle = 'rgba(225, 115, 110, 0.16)';
    ctx.beginPath();
    ctx.ellipse(9.5, -94, 4.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dba084';
    ctx.beginPath();
    ctx.ellipse(-10.5, -99, 3.2, 4.8, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 68, 48, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-10.5, -99, 1.8, -0.8, 1.4);
    ctx.stroke();

    // Layered textured dark brown hair with individual sunlit highlights
    const hairG = ctx.createLinearGradient(-14, -120, 16, -98);
    hairG.addColorStop(0, '#241411');
    hairG.addColorStop(0.48, '#4e2f28');
    hairG.addColorStop(0.78, '#754b40');
    hairG.addColorStop(1, '#22110e');
    ctx.fillStyle = hairG;
    ctx.beginPath();
    ctx.moveTo(-13, -97);
    ctx.quadraticCurveTo(-16, -120, 2, -120);
    ctx.quadraticCurveTo(18, -120, 16, -104);
    ctx.quadraticCurveTo(7, -110, -2, -107);
    ctx.quadraticCurveTo(-9, -106, -13, -97);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 226, 195, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -114);
    ctx.quadraticCurveTo(3, -117, 11, -111);
    ctx.stroke();

    // Eyebrows & Natural Realistic Eyes (iris + catchlight!)
    ctx.strokeStyle = '#3b211a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(1, -105);
    ctx.lineTo(7, -106);
    ctx.moveTo(10, -106);
    ctx.lineTo(15, -105);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(4.5, -101, 3.3, 2.7, 0, 0, Math.PI * 2);
    ctx.ellipse(12.2, -101, 3, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b5978';
    ctx.beginPath();
    ctx.arc(5.4, -101, 1.8, 0, Math.PI * 2);
    ctx.arc(13, -101, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(5.6, -101, 0.9, 0, Math.PI * 2);
    ctx.arc(13.2, -101, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(4.8, -101.8, 0.65, 0, Math.PI * 2);
    ctx.arc(12.4, -101.8, 0.6, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted nose & mouth
    ctx.strokeStyle = 'rgba(130, 74, 52, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(8.5, -99);
    ctx.lineTo(11.5, -94);
    ctx.lineTo(8.5, -92.5);
    ctx.stroke();

    if (isTalking && Math.sin(time * 22) > -0.2) {
      ctx.fillStyle = '#8b2f35';
      ctx.beginPath();
      ctx.ellipse(7, -88.5, 4, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#8c4a3e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(7, -90, 4.2, 0.25, Math.PI - 0.35);
      ctx.stroke();
    }

    // Front Arm (shaded sleeve + hand)
    const handX = 9 + armSwing;
    const handY = -49 - Math.abs(armSwing) * 0.35;
    ctx.fillStyle = jackG;
    ctx.beginPath();
    ctx.moveTo(4, -73);
    ctx.lineTo(12 + armSwing, -51 - Math.abs(armSwing) * 0.35);
    ctx.lineTo(4 + armSwing, -47 - Math.abs(armSwing) * 0.35);
    ctx.lineTo(-3, -68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2bfa4';
    ctx.beginPath();
    ctx.arc(handX, handY, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Realistic Forged Iron Sword!
    if (hasSword) {
      ctx.save();
      ctx.translate(handX + 2, handY - 2);
      const swAngle = slashAnim > 0 ? -1.4 + (1 - slashAnim) * 2.5 : -0.52;
      ctx.rotate(swAngle);
      // Duct-tape wrapped grip
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-2.8, -3, 5.6, 13);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      for (let ty = -1; ty <= 8; ty += 3) {
        ctx.beginPath();
        ctx.moveTo(-2.8, ty);
        ctx.lineTo(2.8, ty + 1.5);
        ctx.stroke();
      }
      // Brass pommel & crossguard
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(0, 11, 3.8, 0, Math.PI * 2);
      ctx.fill();
      const cg = ctx.createLinearGradient(-10, -7, 10, -7);
      cg.addColorStop(0, '#92400e');
      cg.addColorStop(0.5, '#fde68a');
      cg.addColorStop(1, '#92400e');
      ctx.fillStyle = cg;
      roundRect(ctx, -10, -8, 20, 4.8, 2);
      ctx.fill();
      // Forged steel blade with ridge shading
      const blG = ctx.createLinearGradient(-5, -30, 5, -30);
      blG.addColorStop(0, '#94a3b8');
      blG.addColorStop(0.48, '#f8fafc');
      blG.addColorStop(0.52, '#cbd5e1');
      blG.addColorStop(1, '#64748b');
      ctx.fillStyle = blG;
      ctx.beginPath();
      ctx.moveTo(-4.5, -8);
      ctx.lineTo(-3.6, -45);
      ctx.lineTo(0, -56);
      ctx.lineTo(3.6, -45);
      ctx.lineTo(4.5, -8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (slashAnim > 0.1) {
        ctx.save();
        ctx.strokeStyle = `rgba(186, 230, 253, ${slashAnim * 0.85})`;
        ctx.lineWidth = 8 * slashAnim;
        ctx.beginPath();
        ctx.arc(14, -58, 56, -1.1, 0.85);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${slashAnim})`;
        ctx.lineWidth = 2.5 * slashAnim;
        ctx.beginPath();
        ctx.arc(14, -58, 51, -0.95, 0.7);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Knight Shield in front (when blocking OR when NOT cursed)
    if (hasShield && (isBlocking || !shieldCursed)) {
      drawShieldMesh(isBlocking ? 22 : -12, isBlocking ? -55 : -52, 0, isBlocking, false);
    }

    ctx.restore();

    if (dizzy > 0) {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const a = time * 6 + i * ((Math.PI * 2) / 3);
        drawStar(ctx, x + Math.cos(a) * 19, y - 126 + Math.sin(a) * 5, 5.5, '#fde68a');
      }
      ctx.restore();
    }
  }

  // ==================== REALISTIC SOFT-FUR BUNNY ====================
  function drawBunny(ctx, x, y, opts) {
    const {
      facing = 1,
      hopHeight = 0,
      time = 0,
      isClone = false,
      isEvil = false,
      isCured = false,
      isTalking = false
    } = opts || {};

    ctx.save();
    ctx.translate(x, y);
    drawSoftShadow(ctx, 0, 2, Math.max(8, 17 - hopHeight * 0.14), 5, 0.3);

    ctx.translate(0, -hopHeight);
    ctx.scale(facing, 1);

    // High-detail painted transparent bunny / evil bunny sprite when loaded!
    const bunnySprite = getSprite(isEvil ? 'sprite_evil_bunny' : 'sprite_bunny');
    if (bunnySprite) {
      const targetH = isEvil ? 70 : 50;
      const targetW = targetH * (bunnySprite.naturalWidth / Math.max(1, bunnySprite.naturalHeight));
      const squash = hopHeight > 3 ? 0.94 : 1 + Math.sin(time * (isEvil ? 7 : 4)) * 0.025;
      const stretch = hopHeight > 3 ? 1.07 : 2 - squash;

      if (isClone && !isEvil && !isCured) {
        const aura = ctx.createRadialGradient(0, -targetH * 0.48, 4, 0, -targetH * 0.48, targetW * 0.72);
        aura.addColorStop(0, 'rgba(34, 211, 238, 0.55)');
        aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(0, -targetH * 0.48, targetW * 0.72, 0, Math.PI * 2); ctx.fill();
      } else if (isEvil) {
        const aura = ctx.createRadialGradient(0, -targetH * 0.5, 6, 0, -targetH * 0.5, targetW * 0.7);
        aura.addColorStop(0, 'rgba(192, 38, 211, 0.36)');
        aura.addColorStop(1, 'rgba(192, 38, 211, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(0, -targetH * 0.5, targetW * 0.7, 0, Math.PI * 2); ctx.fill();
      }

      ctx.save();
      ctx.scale(squash, stretch);
      ctx.drawImage(bunnySprite, -targetW * 0.5, -targetH + 3, targetW, targetH);
      ctx.restore();

      if (isClone && !isEvil && !isCured) {
        // Zappy electric clone sparks!
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 1.8;
        const z = Math.sin(time * 24) * 6;
        ctx.beginPath();
        ctx.moveTo(-14, -targetH * 0.65); ctx.lineTo(-4 + z * 0.4, -targetH * 0.82); ctx.lineTo(12, -targetH * 0.55);
        ctx.stroke();
      } else if (isCured) {
        drawStar(ctx, 14, -targetH + 6 + Math.sin(time * 5) * 3, 5, '#fde68a');
      }
      ctx.restore();
      return;
    }

    const earWiggle = Math.sin(time * (isEvil ? 13 : isClone && !isCured ? 10 : 4)) * 0.12;
    const furLight = isEvil ? '#6b3a8a' : isClone ? '#eef7ff' : '#fffaf2';
    const furMid = isEvil ? '#3b1957' : isClone ? '#cfe4f5' : '#e6d8c5';
    const furDark = isEvil ? '#1d0a2e' : isClone ? '#9bb8d4' : '#b8a58e';
    const earInner = isEvil ? '#be123c' : isClone && !isCured ? '#5eead4' : '#f4a5b8';

    // Velvet Crimson Evil Cape with fabric shading
    if (isEvil) {
      const capeWave = Math.sin(time * 9) * 4.5;
      const cg = ctx.createLinearGradient(-26, -20, -4, -4);
      cg.addColorStop(0, '#7f1d1d');
      cg.addColorStop(0.55, '#dc2626');
      cg.addColorStop(1, '#450a0a');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-4, -22);
      ctx.quadraticCurveTo(-24, -18 + capeWave, -27, -2 + capeWave);
      ctx.lineTo(-8, -6);
      ctx.closePath();
      ctx.fill();
    }

    // Fluffy Cotton Tail
    const tailG = ctx.createRadialGradient(-13, -14, 1, -13, -12, 7);
    tailG.addColorStop(0, isEvil ? '#582975' : '#ffffff');
    tailG.addColorStop(1, furDark);
    ctx.fillStyle = tailG;
    ctx.beginPath();
    ctx.arc(-13, -12, 6, 0, Math.PI * 2);
    ctx.fill();

    // Soft-Shaded Rabbit Body & Haunch with fine fur tufts
    const bodyG = ctx.createRadialGradient(3, -19, 2, 0, -13, 16);
    bodyG.addColorStop(0, furLight);
    bodyG.addColorStop(0.65, furMid);
    bodyG.addColorStop(1, furDark);
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.ellipse(-1, -14, 13.5, 11.5, -0.08, 0, Math.PI * 2);
    ctx.fill();
    // Subtle sunlit fur-chest highlight & fur strokes
    ctx.strokeStyle = isEvil ? 'rgba(216, 180, 254, 0.25)' : 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(4, -20); ctx.lineTo(7, -16);
    ctx.moveTo(1, -17); ctx.lineTo(4, -12);
    ctx.moveTo(-5, -18); ctx.lineTo(-2, -13);
    ctx.stroke();

    // Paws with subtle ground contact shading so bunny never blends into light sand
    ctx.fillStyle = furDark;
    ctx.beginPath();
    ctx.ellipse(6, -2.2, 7.2, 3.6, 0, 0, Math.PI * 2);
    ctx.ellipse(-4, -2, 6.2, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = furMid;
    ctx.beginPath();
    ctx.ellipse(6, -3.5, 6.4, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(-4, -3.2, 5.4, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back Ear
    ctx.save();
    ctx.translate(-3, -32);
    ctx.rotate(-0.2 + earWiggle);
    ctx.fillStyle = furDark;
    ctx.beginPath();
    ctx.ellipse(0, -10, 4.2, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Soft-Shaded Rabbit Head
    const headG = ctx.createRadialGradient(6, -31, 2, 3, -26, 14);
    headG.addColorStop(0, furLight);
    headG.addColorStop(0.65, furMid);
    headG.addColorStop(1, furDark);
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.ellipse(4, -27, 12, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Front Ear with velvety inner shading
    ctx.save();
    ctx.translate(2, -34);
    ctx.rotate(0.16 - earWiggle);
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.ellipse(0, -11, 4.8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = earInner;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.ellipse(0.4, -10, 2.3, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Evil Horns / Clone Sparks / Cured Star
    if (isEvil) {
      const hg = ctx.createLinearGradient(8, -48, 12, -35);
      hg.addColorStop(0, '#ff4d6d');
      hg.addColorStop(1, '#4a0418');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(6, -36);
      ctx.lineTo(12, -48);
      ctx.lineTo(14, -35);
      ctx.closePath();
      ctx.fill();
    } else if (isClone && !isCured) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(5, -39);
      ctx.lineTo(10, -47);
      ctx.lineTo(13, -41);
      ctx.lineTo(17, -47);
      ctx.stroke();
    } else if (isClone && isCured) {
      drawStar(ctx, 7, -38, 5.5, '#fde68a');
    }

    // Glossy Realistic Rabbit Eyes with Catchlights
    ctx.fillStyle = isEvil ? '#ff1e42' : '#1c1512';
    ctx.beginPath();
    ctx.arc(8.5, -28.5, 2.7, 0, Math.PI * 2);
    ctx.arc(13.8, -28.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    if (isEvil) {
      ctx.strokeStyle = '#14081c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, -33);
      ctx.lineTo(11, -30.5);
      ctx.moveTo(17.5, -33);
      ctx.lineTo(12, -30.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(7.8, -29.4, 1, 0, Math.PI * 2);
      ctx.arc(13.2, -29.4, 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate pink nose & fine whiskers
    ctx.fillStyle = isEvil ? '#e11d48' : '#e88b9c';
    ctx.beginPath();
    ctx.ellipse(14.5, -24.8, 2.2, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isEvil ? 'rgba(255, 180, 200, 0.45)' : 'rgba(120, 100, 90, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(12, -24); ctx.lineTo(20, -25.5);
    ctx.moveTo(12, -23); ctx.lineTo(19.5, -22);
    ctx.stroke();

    if (isTalking && Math.sin(time * 24) > 0) {
      ctx.fillStyle = isEvil ? '#f43f5e' : '#d96b82';
      ctx.beginPath();
      ctx.arc(11.5, -21, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isEvil) {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.75)';
      ctx.lineWidth = 1.6;
      const s = Math.sin(time * 16) * 5;
      ctx.beginPath();
      ctx.moveTo(-18, -24 + s); ctx.lineTo(-24, -18 + s);
      ctx.moveTo(19, -24 - s); ctx.lineTo(25, -18 - s);
      ctx.stroke();
    } else if (isClone && !isCured) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 1.8;
      const s = Math.sin(time * 18) * 5;
      ctx.beginPath();
      ctx.moveTo(-18, -22 + s); ctx.lineTo(-23, -18 + s); ctx.lineTo(-19, -15 + s);
      ctx.moveTo(19, -24 - s); ctx.lineTo(24, -20 - s); ctx.lineTo(20, -16 - s);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawHeart(ctx, x, y, size, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 20, size / 20);
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-12, -4, -12, -14, -5, -14);
    ctx.bezierCurveTo(-1, -14, 0, -10, 0, -8);
    ctx.bezierCurveTo(0, -10, 1, -14, 5, -14);
    ctx.bezierCurveTo(12, -14, 12, -4, 0, 6);
    ctx.closePath();

    if (filled) {
      const hg = ctx.createRadialGradient(-3, -8, 1, 0, -4, 13);
      hg.addColorStop(0, '#ff8fa3');
      hg.addColorStop(0.45, '#e11d48');
      hg.addColorStop(1, '#881337');
      ctx.fillStyle = hg;
    } else {
      ctx.fillStyle = 'rgba(42, 34, 56, 0.85)';
    }
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 10, 24, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (filled) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.ellipse(-4.5, -8.5, 2.3, 1.3, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==================== REALISTIC ROOM RENDERERS ====================

  function drawPlaygroundRoom(ctx, state, time) {
    const pgDn = drawDayNightBg(ctx, 'bg_playground', 'bg_playground_night', state, time, {
      outdoor: true,
      starMaxY: 160,
      fireflies: 14,
      warmLights: [
        { x: 702, y: 242, r: 62 },
        { x: 920, y: 242, r: 74 }
      ]
    });
    if (pgDn) {

      // Subtle animated golden sap indicators on the 3 sap palm trees + coconuts on the Coconut Palm!
      const drawSapBadge = (bx, by) => {
        const pulse = 0.8 + Math.sin(time * 5 + bx) * 0.2;
        const g = ctx.createRadialGradient(bx, by, 2, bx, by, 18 * pulse);
        g.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
        g.addColorStop(0.55, 'rgba(245, 158, 11, 0.52)');
        g.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(bx, by, 18 * pulse, 0, Math.PI * 2); ctx.fill();
        drawSapGlob(ctx, bx, by, time);
      };
      if (!state.flags.hit_palm_left && !state.flags.cut_palm_left) drawSapBadge(294, 248);
      if (!state.flags.hit_palm_slide && !state.flags.cut_palm_slide) drawSapBadge(348, 222);
      if (!state.flags.hit_palm_sunny && !state.flags.cut_palm_sunny) drawSapBadge(466, 232);

      // Visible coconuts clustered under the middle Coconut Palm fronds (x ~ 396, y ~ 152)
      ctx.save();
      for (const [cx, cy] of [[390, 150], [404, 154], [397, 162]]) {
        const cg = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8);
        cg.addColorStop(0, '#9c6644'); cg.addColorStop(0.6, '#5c3820'); cg.addColorStop(1, '#2b1608');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Freshly-chopped stump visual markers when a palm tree is chopped down
      const drawCutMark = (cx, cy) => {
        ctx.save();
        ctx.fillStyle = '#e5cfa8';
        ctx.strokeStyle = '#5c3820';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(cx, cy, 15, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      if (state.flags.cut_palm_left) drawCutMark(298, 292);
      if (state.flags.cut_palm_slide) drawCutMark(348, 286);
      if (state.flags.cut_palm_sunny) drawCutMark(460, 290);

      // Slide Dungeon glowing portal overlay when unlocked!
      if (state.flags.slideDungeonOpen) {
        ctx.save();
        const px = 448, py = 294;
        const pulse = 0.85 + Math.sin(time * 6) * 0.15;
        const pg = ctx.createRadialGradient(px, py, 4, px, py, 48 * pulse);
        pg.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        pg.addColorStop(0.3, 'rgba(244, 63, 94, 0.85)');
        pg.addColorStop(0.68, 'rgba(139, 92, 246, 0.45)');
        pg.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(px, py, 48 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde68a'; ctx.strokeStyle = '#1c1026'; ctx.lineWidth = 3;
        ctx.font = 'bold 12px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('SLIDE DUNGEON!', 420, 212);
        ctx.fillText('SLIDE DUNGEON!', 420, 212);
        ctx.restore();
      }

      // Painted Rustic Wooden Signposts matching every exit hotspot!
      drawPaintedSignpost(ctx, 104, 336, 'CAVE', { dir: -1, scale: 0.96, fontSize: 11.5 });
      drawPaintedSignpost(ctx, 886, 336, 'HOME', { dir: 1, scale: 0.96, fontSize: 11.5 });
      drawPaintedSignpost(ctx, 224, 310, 'SAVANNAH', {
        dir: -1,
        scale: 0.98,
        fontSize: 9.8,
        labelColor: '#fef08a',
        glowColor: state.flags.savannahOpen ? 'rgba(245, 158, 11, 0.55)' : null,
        time
      });
      drawPaintedSignpost(ctx, 834, 298, ['TO THE', 'FOREST'], {
        dir: 1,
        scale: 0.98,
        fontSize: 9.2,
        labelColor: '#bbf7d0',
        glowColor: state.flags.forestOpen ? 'rgba(34, 197, 94, 0.55)' : null,
        glowInner: 'rgba(220, 252, 231, 0.88)',
        time
      });

      // Carved Shop sign plaque
      ctx.save();
      const spPlaqueG = ctx.createLinearGradient(686, 194, 686, 218);
      spPlaqueG.addColorStop(0, '#5c3317'); spPlaqueG.addColorStop(1, '#2b1507');
      ctx.fillStyle = spPlaqueG;
      roundRect(ctx, 684, 195, 102, 22, 5); ctx.fill();
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 10px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.fillText("ROCKY'S SHOP", 735, 209);
      ctx.restore();

      // Dynamic collectibles & cracked egg on the ground (directly under the real painted palm trees!)
      if (state.flags.woodDropped && !state.flags.gotWood) drawItemIcon(ctx, 'wood', state.woodDropX || 295, state.woodDropY || 332, 36);
      if (state.flags.eggCracked) drawEgg(ctx, 510, 326, { cracked: true });
      if (state.flags.hit_palm_left && !state.flags.got_sap_left) drawSapGlob(ctx, 294, 328, time);
      if (state.flags.hit_palm_slide && !state.flags.got_sap_slide) drawSapGlob(ctx, 344, 326, time);
      if (state.flags.hit_palm_sunny && !state.flags.got_sap_sunny) drawSapGlob(ctx, 474, 330, time);
      drawDustMotes(ctx, time, 18, 'rgba(255, 248, 215, 0.5)', 360);
      drawCinematicVignette(ctx, 0.14);
      return;
    }

    // Realistic Golden-Afternoon Coastal Sky Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, 268);
    sky.addColorStop(0, '#2b7cb8');
    sky.addColorStop(0.45, '#6bb3d9');
    sky.addColorStop(0.82, '#c8e4ee');
    sky.addColorStop(1, '#f7e9c6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 420);

    // Warm Sun Bloom & Volumetric Crepuscular Sunbeams
    const sunG = ctx.createRadialGradient(824, 64, 6, 824, 64, 155);
    sunG.addColorStop(0, '#fffef0');
    sunG.addColorStop(0.18, 'rgba(255, 238, 173, 0.94)');
    sunG.addColorStop(0.45, 'rgba(255, 215, 130, 0.28)');
    sunG.addColorStop(1, 'rgba(255, 215, 130, 0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(824, 64, 155, 0, Math.PI * 2);
    ctx.fill();

    // Slanting golden sunbeams across sky
    ctx.save();
    for (let r = 0; r < 3; r++) {
      const rg = ctx.createLinearGradient(824, 64, 420 + r * 140, 320);
      rg.addColorStop(0, 'rgba(255, 248, 215, 0.14)');
      rg.addColorStop(1, 'rgba(255, 248, 215, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(824, 64);
      ctx.lineTo(350 + r * 155, 310);
      ctx.lineTo(425 + r * 155, 310);
      ctx.closePath();
      ctx.fill();
    }
    // Distant gliding coastal birds
    ctx.strokeStyle = 'rgba(42, 62, 85, 0.45)';
    ctx.lineWidth = 1.4;
    for (let bi = 0; bi < 3; bi++) {
      const bx = ((280 + bi * 55 + time * (16 + bi * 3)) % 1040) - 40;
      const by = 82 + bi * 14 + Math.sin(time * 3 + bi) * 4;
      const wing = Math.sin(time * 7 + bi * 2) * 3.5;
      ctx.beginPath();
      ctx.moveTo(bx - 7, by + wing);
      ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 3, bx + 7, by + wing);
      ctx.stroke();
    }
    ctx.restore();

    // Soft realistic cumulus clouds with warm tops & cool undersides
    const drawCloud = (cx, cy, s) => {
      const dx = ((cx + time * 6) % 1120) - 80;
      ctx.save();
      const cg = ctx.createLinearGradient(dx, cy - 26 * s, dx, cy + 16 * s);
      cg.addColorStop(0, 'rgba(255, 253, 245, 0.95)');
      cg.addColorStop(0.65, 'rgba(235, 242, 248, 0.9)');
      cg.addColorStop(1, 'rgba(176, 196, 218, 0.8)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(dx, cy, 20 * s, 0, Math.PI * 2);
      ctx.arc(dx + 22 * s, cy - 9 * s, 26 * s, 0, Math.PI * 2);
      ctx.arc(dx + 48 * s, cy - 2 * s, 21 * s, 0, Math.PI * 2);
      ctx.arc(dx + 66 * s, cy + 4 * s, 14 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawCloud(150, 74, 0.95);
    drawCloud(500, 56, 1.15);

    // Distant misty mountain ridge (atmospheric perspective)
    const mtG = ctx.createLinearGradient(0, 150, 0, 255);
    mtG.addColorStop(0, '#6a8e9c');
    mtG.addColorStop(1, '#9ab5b0');
    ctx.fillStyle = mtG;
    ctx.beginPath();
    ctx.moveTo(0, 245);
    ctx.quadraticCurveTo(180, 165, 360, 225);
    ctx.quadraticCurveTo(560, 155, 760, 218);
    ctx.quadraticCurveTo(880, 185, 960, 225);
    ctx.lineTo(960, 275);
    ctx.lineTo(0, 275);
    ctx.closePath();
    ctx.fill();

    // Textured Layered Rocky Cliff & Cave Mouth on Far Left
    const cliffG = ctx.createLinearGradient(0, 148, 156, 294);
    cliffG.addColorStop(0, '#787185');
    cliffG.addColorStop(0.45, '#524c5e');
    cliffG.addColorStop(1, '#2a2633');
    ctx.fillStyle = cliffG;
    ctx.beginPath();
    ctx.moveTo(0, 265); ctx.lineTo(14, 186); ctx.lineTo(44, 162); ctx.lineTo(82, 152);
    ctx.lineTo(118, 184); ctx.lineTo(144, 232); ctx.lineTo(158, 286); ctx.lineTo(0, 294);
    ctx.closePath();
    ctx.fill();
    // Craggy rock facets & sunlit ledges
    ctx.fillStyle = 'rgba(220, 215, 235, 0.16)';
    ctx.beginPath();
    ctx.moveTo(44, 162); ctx.lineTo(82, 152); ctx.lineTo(95, 198); ctx.lineTo(54, 192);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(18, 14, 26, 0.34)';
    ctx.beginPath();
    ctx.moveTo(82, 152); ctx.lineTo(118, 184); ctx.lineTo(136, 250); ctx.lineTo(95, 224);
    ctx.closePath(); ctx.fill();
    // Mossy overhang tufts on cliff
    const mossG = ctx.createLinearGradient(20, 150, 120, 195);
    mossG.addColorStop(0, '#4f8f53'); mossG.addColorStop(1, '#264d2c');
    ctx.fillStyle = mossG;
    ctx.beginPath();
    ctx.moveTo(16, 186); ctx.quadraticCurveTo(64, 142, 118, 184);
    ctx.quadraticCurveTo(86, 174, 58, 176); ctx.quadraticCurveTo(36, 184, 16, 186);
    ctx.fill();
    // Deep recessed cave entrance with rocky arch rim
    const cmG = ctx.createRadialGradient(42, 268, 6, 42, 265, 50);
    cmG.addColorStop(0, '#05040a');
    cmG.addColorStop(0.75, '#130f1c');
    cmG.addColorStop(1, '#292236');
    ctx.fillStyle = cmG;
    ctx.beginPath();
    ctx.ellipse(42, 265, 39, 49, 0, Math.PI, 0);
    ctx.lineTo(81, 296); ctx.lineTo(3, 296); ctx.closePath();
    ctx.fill();
    // Flanking mossy boulders beside cave mouth
    for (const [bx, by, brx, bry] of [[12, 286, 18, 12], [86, 288, 22, 13], [116, 292, 14, 9]]) {
      const bg = ctx.createRadialGradient(bx - 4, by - 4, 2, bx, by, brx);
      bg.addColorStop(0, '#857e91'); bg.addColorStop(0.6, '#4f495c'); bg.addColorStop(1, '#26222e');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(bx, by, brx, bry, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Rolling Sunlit Park Hills
    const hillG = ctx.createLinearGradient(0, 215, 0, 285);
    hillG.addColorStop(0, '#4f8f53');
    hillG.addColorStop(1, '#366b3c');
    ctx.fillStyle = hillG;
    ctx.beginPath();
    ctx.moveTo(0, 254);
    ctx.quadraticCurveTo(280, 212, 540, 240);
    ctx.quadraticCurveTo(780, 206, 960, 240);
    ctx.lineTo(960, 420);
    ctx.lineTo(0, 420);
    ctx.closePath();
    ctx.fill();

    // Distant hazy palms
    drawPalmTree(ctx, 210, 236, { height: 112, lean: -14, scale: 0.65, time, isBg: true });
    drawPalmTree(ctx, 455, 235, { height: 116, lean: 12, scale: 0.66, time, isBg: true });
    drawPalmTree(ctx, 640, 232, { height: 106, lean: -10, scale: 0.62, time, isBg: true });

    // Realistic Clapboard Cottage Peek on far right
    ctx.save();
    drawSoftShadow(ctx, 916, 272, 62, 10, 0.3);
    const houseG = ctx.createLinearGradient(866, 174, 960, 268);
    houseG.addColorStop(0, '#f0e6d6');
    houseG.addColorStop(0.7, '#d6c7b2');
    houseG.addColorStop(1, '#b5a38d');
    ctx.fillStyle = houseG;
    ctx.fillRect(868, 174, 92, 96);
    // Horizontal clapboard siding lines
    ctx.strokeStyle = 'rgba(105, 86, 68, 0.25)';
    ctx.lineWidth = 1;
    for (let sy = 184; sy < 268; sy += 9) {
      ctx.beginPath(); ctx.moveTo(868, sy); ctx.lineTo(960, sy); ctx.stroke();
    }
    // Roof overhang eave shadow
    ctx.fillStyle = 'rgba(28, 18, 36, 0.28)';
    ctx.fillRect(868, 174, 92, 9);
    // Shingled slate roof
    const roofG = ctx.createLinearGradient(860, 126, 960, 180);
    roofG.addColorStop(0, '#624878');
    roofG.addColorStop(0.55, '#473159');
    roofG.addColorStop(1, '#2c1c3b');
    ctx.fillStyle = roofG;
    ctx.beginPath();
    ctx.moveTo(852, 178); ctx.lineTo(918, 124); ctx.lineTo(966, 138); ctx.lineTo(966, 176);
    ctx.closePath(); ctx.fill();
    // Subtle shingle lines
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    for (let ry = 142; ry < 174; ry += 10) {
      ctx.beginPath(); ctx.moveTo(866, ry); ctx.lineTo(960, ry); ctx.stroke();
    }
    // Warm lit mullioned window with sill
    const winG = ctx.createLinearGradient(896, 195, 924, 226);
    winG.addColorStop(0, '#fef9c3');
    winG.addColorStop(0.55, '#f59e0b');
    winG.addColorStop(1, '#b45309');
    ctx.fillStyle = winG;
    ctx.fillRect(896, 195, 28, 30);
    ctx.strokeStyle = '#5c4033';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(896, 195, 28, 30);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(910, 195); ctx.lineTo(910, 225);
    ctx.moveTo(896, 210); ctx.lineTo(924, 210);
    ctx.stroke();
    ctx.fillStyle = '#6b4c38';
    ctx.fillRect(892, 225, 36, 4);
    ctx.restore();

    // Rich Textured Lawn Foreground
    const lawnG = ctx.createLinearGradient(0, 260, 0, 420);
    lawnG.addColorStop(0, '#52944b');
    lawnG.addColorStop(0.55, '#437d3d');
    lawnG.addColorStop(1, '#2c5728');
    ctx.fillStyle = lawnG;
    ctx.fillRect(0, 262, 960, 158);

    // Sunlit Sandbox Pit under the slide
    const sandG = ctx.createRadialGradient(435, 326, 20, 435, 332, 195);
    sandG.addColorStop(0, '#f2d9ae');
    sandG.addColorStop(0.75, '#d6b47c');
    sandG.addColorStop(1, '#a88754');
    ctx.fillStyle = sandG;
    ctx.beginPath();
    ctx.ellipse(435, 332, 196, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c5d36';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Packed Earth Footpath with subtle pebbles
    const pathG = ctx.createLinearGradient(0, 345, 0, 412);
    pathG.addColorStop(0, '#d6bc98');
    pathG.addColorStop(0.6, '#b89a72');
    pathG.addColorStop(1, '#967852');
    ctx.fillStyle = pathG;
    ctx.beginPath();
    ctx.moveTo(0, 350);
    ctx.quadraticCurveTo(220, 375, 480, 365);
    ctx.quadraticCurveTo(750, 355, 960, 330);
    ctx.lineTo(960, 390);
    ctx.quadraticCurveTo(740, 408, 460, 414);
    ctx.quadraticCurveTo(210, 416, 0, 398);
    ctx.closePath();
    ctx.fill();

    // Organic pebbled sand speckles & dappled sunlight patches
    ctx.save();
    for (let i = 0; i < 42; i++) {
      const ang = i * 2.39996;
      const rad = Math.sqrt(i / 42) * 170;
      const sx = 435 + Math.cos(ang) * rad;
      const sy = 332 + Math.sin(ang) * rad * 0.24;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 248, 225, 0.55)' : 'rgba(128, 94, 52, 0.32)';
      ctx.beginPath(); ctx.arc(sx, sy, 1.6 + (i % 2), 0, Math.PI * 2); ctx.fill();
    }
    // Natural pebbles along dirt path
    for (let px = 30; px < 940; px += 38) {
      const py = 374 + Math.sin(px * 0.03) * 12 + ((px * 7) % 14);
      ctx.fillStyle = px % 76 === 30 ? 'rgba(245, 232, 206, 0.45)' : 'rgba(92, 70, 44, 0.32)';
      ctx.beginPath(); ctx.ellipse(px, py, 3.2, 1.8, 0.2, 0, Math.PI * 2); ctx.fill();
    }
    // Soft grass tufts (only in lawn, not inside sandbox!)
    ctx.strokeStyle = '#275222';
    ctx.lineWidth = 1.4;
    for (let gx = 28; gx < 940; gx += 46) {
      if (gx > 235 && gx < 635) continue;
      const gy = 342 + Math.sin(gx * 0.05) * 9;
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8);
      ctx.moveTo(gx + 2, gy); ctx.lineTo(gx + 1, gy - 10);
      ctx.moveTo(gx + 4, gy); ctx.lineTo(gx + 7, gy - 7);
      ctx.stroke();
    }
    ctx.restore();

    // Realistic Swing Set
    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(540, 294); ctx.lineTo(556, 224); ctx.lineTo(616, 224); ctx.lineTo(632, 294);
    ctx.stroke();
    const sw = Math.sin(time * 2) * 7;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(570, 224); ctx.lineTo(570 + sw, 276);
    ctx.moveTo(598, 224); ctx.lineTo(598 + sw, 276);
    ctx.stroke();
    ctx.fillStyle = '#7f1d1d';
    roundRect(ctx, 562 + sw, 274, 44, 7, 2);
    ctx.fill();
    ctx.restore();

    // Realistic Rustic Timber & Canvas Shop Stall ("ROCKY'S SHOP")
    ctx.save();
    const shX = 700;
    const shY = 278;
    drawSoftShadow(ctx, shX + 4, shY + 4, 52, 11, 0.34);
    const woodG = ctx.createLinearGradient(shX - 42, shY - 82, shX + 46, shY);
    woodG.addColorStop(0, '#9c6644');
    woodG.addColorStop(0.5, '#7f4f24');
    woodG.addColorStop(1, '#583101');
    ctx.fillStyle = woodG;
    ctx.fillRect(shX - 40, shY - 80, 84, 80);
    ctx.strokeStyle = 'rgba(35, 18, 6, 0.4)';
    ctx.lineWidth = 1.2;
    for (let px = shX - 28; px < shX + 40; px += 14) {
      ctx.beginPath(); ctx.moveTo(px, shY - 80); ctx.lineTo(px, shY); ctx.stroke();
    }
    const doorG = ctx.createLinearGradient(shX - 18, shY - 50, shX + 18, shY);
    doorG.addColorStop(0, '#451a03');
    doorG.addColorStop(0.6, '#78350f');
    doorG.addColorStop(1, '#1c0f08');
    ctx.fillStyle = doorG;
    ctx.fillRect(shX - 18, shY - 50, 38, 50);
    for (let i = 0; i < 4; i++) {
      const ag = ctx.createLinearGradient(0, shY - 94, 0, shY - 72);
      if (i % 2 === 0) { ag.addColorStop(0, '#dc2626'); ag.addColorStop(1, '#7f1d1d'); }
      else { ag.addColorStop(0, '#fefce8'); ag.addColorStop(1, '#cbd5e1'); }
      ctx.fillStyle = ag;
      ctx.fillRect(shX - 46 + i * 24, shY - 94, 24, 21);
    }
    ctx.fillStyle = '#f59e0b';
    roundRect(ctx, shX - 28, shY - 115, 58, 19, 4);
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#291507';
    ctx.font = 'bold 12px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('SHOP', shX + 1, shY - 101);
    ctx.restore();

    // Weathered Wooden Signposts
    const drawSign = (sx, sy, text, dir) => {
      ctx.save();
      drawSoftShadow(ctx, sx, sy + 2, 16, 5, 0.25);
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(sx - 4, sy - 46, 8, 46);
      const sg = ctx.createLinearGradient(sx, sy - 46, sx, sy - 24);
      sg.addColorStop(0, '#e3c699');
      sg.addColorStop(1, '#b5905d');
      ctx.fillStyle = sg;
      ctx.strokeStyle = '#4a2e19';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (dir < 0) {
        ctx.moveTo(sx + 36, sy - 46); ctx.lineTo(sx - 24, sy - 46); ctx.lineTo(sx - 38, sy - 35);
        ctx.lineTo(sx - 24, sy - 24); ctx.lineTo(sx + 36, sy - 24);
      } else {
        ctx.moveTo(sx - 36, sy - 46); ctx.lineTo(sx + 24, sy - 46); ctx.lineTo(sx + 38, sy - 35);
        ctx.lineTo(sx + 24, sy - 24); ctx.lineTo(sx - 36, sy - 24);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2c180a';
      ctx.font = 'bold 11px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText(text, sx, sy - 31);
      ctx.restore();
    };
    drawSign(104, 326, 'CAVE', -1);
    drawSign(886, 326, 'HOME', 1);

    // Always-visible Golden Savannah Trail & Signpost on the hillside between the left palms!
    ctx.save();
    const sx = 252, sy = 286;
    // Winding warm sandy safari trail heading over the distant hill toward the Savannah
    const trG = ctx.createLinearGradient(sx, sy - 60, sx, sy + 56);
    trG.addColorStop(0, '#e3b26f');
    trG.addColorStop(1, '#b89a72');
    ctx.fillStyle = trG;
    ctx.beginPath();
    ctx.moveTo(sx - 12, sy - 52);
    ctx.quadraticCurveTo(sx - 24, sy - 10, sx - 28, sy + 56);
    ctx.lineTo(sx + 28, sy + 56);
    ctx.quadraticCurveTo(sx + 20, sy - 10, sx + 10, sy - 52);
    ctx.closePath();
    ctx.fill();

    // Distant tiny acacia silhouette on the Savannah horizon!
    drawAcaciaTree(ctx, sx, sy - 46, { scale: 0.28, time, isBg: true });

    // Golden glow pulse once the Evil Bunny sends you to the Savannah!
    if (state.flags.savannahOpen) {
      const pulse = 0.88 + Math.sin(time * 4.5) * 0.12;
      const sg = ctx.createRadialGradient(sx, sy - 26, 6, sx, sy - 26, 44 * pulse);
      sg.addColorStop(0, 'rgba(255, 250, 210, 0.88)');
      sg.addColorStop(0.45, 'rgba(245, 158, 11, 0.55)');
      sg.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy - 26, 44 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp wooden SAVANNAH signpost!
    drawSoftShadow(ctx, sx, sy + 4, 16, 5, 0.26);
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(sx - 4, sy - 38, 8, 40);
    const sbg = ctx.createLinearGradient(sx, sy - 40, sx, sy - 18);
    sbg.addColorStop(0, '#fde68a');
    sbg.addColorStop(1, '#d97706');
    ctx.fillStyle = sbg;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.8;
    roundRect(ctx, sx - 38, sy - 40, 76, 22, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#291406';
    ctx.font = 'bold 10px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('SAVANNAH', sx, sy - 25);
    ctx.restore();

    // Always-visible Emerald "TO THE FOREST" Trail & Signpost between Coconut Palm and House!
    ctx.save();
    const fx = 834, fy = 282;
    // Shaded mossy woodland trail heading up into distant evergreens
    const fTrG = ctx.createLinearGradient(fx, fy - 52, fx, fy + 56);
    fTrG.addColorStop(0, '#4d7c47');
    fTrG.addColorStop(1, '#9a845d');
    ctx.fillStyle = fTrG;
    ctx.beginPath();
    ctx.moveTo(fx - 10, fy - 46);
    ctx.quadraticCurveTo(fx - 18, fy - 8, fx - 22, fy + 52);
    ctx.lineTo(fx + 22, fy + 52);
    ctx.quadraticCurveTo(fx + 18, fy - 8, fx + 10, fy - 46);
    ctx.closePath();
    ctx.fill();
    // Distant evergreen pine silhouettes on the hill behind the sign
    for (const [px, py, ps] of [[fx - 14, fy - 40, 0.55], [fx + 10, fy - 44, 0.65]]) {
      ctx.fillStyle = '#1b4d2e';
      ctx.beginPath();
      ctx.moveTo(px, py - 38 * ps);
      ctx.lineTo(px - 18 * ps, py);
      ctx.lineTo(px + 18 * ps, py);
      ctx.closePath();
      ctx.fill();
    }
    if (state.flags.forestOpen) {
      const pulse = 0.88 + Math.sin(time * 4.5) * 0.12;
      const fg = ctx.createRadialGradient(fx, fy - 24, 6, fx, fy - 24, 42 * pulse);
      fg.addColorStop(0, 'rgba(220, 252, 231, 0.9)');
      fg.addColorStop(0.45, 'rgba(34, 197, 94, 0.55)');
      fg.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(fx, fy - 24, 42 * pulse, 0, Math.PI * 2); ctx.fill();
    }
    // Crisp Emerald Wooden Signpost: "TO THE FOREST"
    drawSoftShadow(ctx, fx, fy + 4, 16, 5, 0.26);
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(fx - 4, fy - 38, 8, 40);
    const fbg = ctx.createLinearGradient(fx, fy - 44, fx, fy - 16);
    fbg.addColorStop(0, '#86efac');
    fbg.addColorStop(1, '#15803d');
    ctx.fillStyle = fbg;
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 1.8;
    roundRect(ctx, fx - 44, fy - 44, 88, 28, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#052e16';
    ctx.font = 'bold 9.5px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('TO THE', fx, fy - 32);
    ctx.fillText('FOREST', fx, fy - 21);
    ctx.restore();

    // Interactive Palm Trees or Cut Stumps
    const drawStump = (sx, sy) => {
      ctx.save();
      drawSoftShadow(ctx, sx, sy + 3, 24, 7, 0.3);
      const stG = ctx.createLinearGradient(sx - 18, sy, sx + 18, sy);
      stG.addColorStop(0, '#4f3321');
      stG.addColorStop(0.55, '#8c5e3c');
      stG.addColorStop(1, '#3e2516');
      ctx.fillStyle = stG;
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy + 2); ctx.lineTo(sx - 14, sy - 22);
      ctx.lineTo(sx + 14, sy - 22); ctx.lineTo(sx + 18, sy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e5cfa8';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 22, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9c7248';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(sx, sy - 22, 8, 2.8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const shakes = state.treeShake || {};
    if (state.flags.cut_palm_left) drawStump(185, 315);
    else drawPalmTree(ctx, 185, 315, { height: 170, lean: -22, scale: 0.96, time, shake: shakes.palm_left || 0, hasSap: !state.flags.hit_palm_left });

    if (state.flags.cut_palm_slide) drawStump(322, 308);
    else drawPalmTree(ctx, 322, 308, { height: 192, lean: 24, scale: 1.04, time, shake: shakes.palm_slide || 0, hasSap: !state.flags.hit_palm_slide });

    drawSlide(ctx, 355, 316);

    if (state.flags.slideDungeonOpen) {
      ctx.save();
      const px = 492, py = 294;
      const pulse = 0.85 + Math.sin(time * 6) * 0.15;
      const pg = ctx.createRadialGradient(px, py, 4, px, py, 46 * pulse);
      pg.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      pg.addColorStop(0.28, 'rgba(244, 63, 94, 0.85)');
      pg.addColorStop(0.65, 'rgba(139, 92, 246, 0.45)');
      pg.addColorStop(1, 'rgba(139, 92, 246, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, 46 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.strokeStyle = '#1c1026';
      ctx.lineWidth = 3;
      ctx.font = 'bold 12px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.strokeText('SLIDE DUNGEON!', 455, 160);
      ctx.fillText('SLIDE DUNGEON!', 455, 160);
      ctx.restore();
    }

    if (state.flags.cut_palm_sunny) drawStump(622, 322);
    else drawPalmTree(ctx, 622, 322, { height: 175, lean: 18, scale: 0.95, time, shake: shakes.palm_sunny || 0, hasSap: !state.flags.hit_palm_sunny });

    drawPalmTree(ctx, 790, 315, { height: 185, lean: -16, scale: 1.0, time, shake: shakes.palm_coconut || 0, hasCoconuts: true });

    if (state.flags.woodDropped && !state.flags.gotWood) drawItemIcon(ctx, 'wood', state.woodDropX || 215, state.woodDropY || 332, 36);
    if (state.flags.eggCracked) drawEgg(ctx, 520, 322, { cracked: true });
    if (state.flags.hit_palm_left && !state.flags.got_sap_left) drawSapGlob(ctx, 198, 326, time);
    if (state.flags.hit_palm_slide && !state.flags.got_sap_slide) drawSapGlob(ctx, 310, 324, time);
    if (state.flags.hit_palm_sunny && !state.flags.got_sap_sunny) drawSapGlob(ctx, 640, 334, time);
    drawDustMotes(ctx, time, 18, 'rgba(255, 248, 215, 0.5)', 360);
    drawCinematicVignette(ctx, 0.16);
  }

  // ==================== REALISTIC HOUSE & LAB INTERIOR ====================
  function drawHouseRoom(ctx, state, time) {
    const houseDn = drawDayNightBg(ctx, 'bg_house', 'bg_house_night', state, time, { outdoor: false });
    if (houseDn) {

      const zapFlash = state.clonerFlash > 0;
      const nightClonerBuzz = houseDn.dn && houseDn.dn.isNight && state.flags.evilBunnySpawned;
      const activeBuzz = (state.flags.bunnyCloned && !state.flags.evilBunnySpawned) || nightClonerBuzz;
      if (activeBuzz || zapFlash) {
        ctx.save();
        const cmX = 285, cmY = 215;
        const g = ctx.createRadialGradient(cmX, cmY, 8, cmX, cmY, 92);
        g.addColorStop(0, zapFlash ? 'rgba(103, 232, 249, 0.85)' : 'rgba(34, 211, 238, 0.35)');
        g.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cmX, cmY, 92, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#a5f3fc'; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cmX - 30, cmY - 45);
        ctx.lineTo(cmX + Math.sin(time * 28) * 18, cmY);
        ctx.lineTo(cmX + 24, cmY + 42);
        ctx.stroke();
        ctx.restore();
      }

      // Taped Recipe Note on plaster wall next to Cloner
      ctx.save();
      ctx.translate(382, 160);
      ctx.rotate(-0.06);
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(-18, -22, 40, 48);
      ctx.fillStyle = '#fef3c7'; ctx.fillRect(-20, -24, 40, 48);
      ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.2;
      for (let ly = -12; ly <= 12; ly += 8) {
        ctx.beginPath(); ctx.moveTo(-12, ly); ctx.lineTo(12, ly); ctx.stroke();
      }
      ctx.restore();

      // Crafted ingredients placed neatly on top of the painted oak Workbench!
      const wbX = 660, wbY = 232;
      const wb = state.workbench || {};
      if (wb.glue) {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.ellipse(wbX, wbY + 2, 28, 7, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (wb.iron) drawItemIcon(ctx, 'iron', wbX - 24, wbY - 12, 26);
      if (wb.coal) drawItemIcon(ctx, 'coal', wbX, wbY - 14, 26);
      if (wb.electronics) drawItemIcon(ctx, 'electronics', wbX + 26, wbY - 12, 26);
      const swb = state.swordBench || {};
      if (swb.bat_goop) {
        ctx.fillStyle = '#7c3aed';
        ctx.beginPath(); ctx.ellipse(wbX, wbY + 2, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (swb.sharp_iron) drawItemIcon(ctx, 'sharp_iron', wbX - 28, wbY - 12, 26);
      if (swb.wood) drawItemIcon(ctx, 'wood', wbX - 2, wbY - 14, 26);
      if (swb.tape) drawItemIcon(ctx, 'tape', wbX + 26, wbY - 12, 26);

      // GLOWING MINIATURE WORKBENCH DUNGEON HATCH RIGHT UNDERNEATH THE WORKBENCH!
      ctx.save();
      const hx = 668, hy = 290;
      const pulse = 0.85 + Math.sin(time * 5.2) * 0.15;
      const hg = ctx.createRadialGradient(hx, hy - 8, 4, hx, hy - 8, 46 * pulse);
      hg.addColorStop(0, state.flags.workbenchDungeonOpen ? 'rgba(254, 240, 138, 0.92)' : 'rgba(251, 191, 36, 0.58)');
      hg.addColorStop(0.5, state.flags.workbenchDungeonOpen ? 'rgba(234, 88, 12, 0.55)' : 'rgba(217, 119, 6, 0.28)');
      hg.addColorStop(1, 'rgba(217, 119, 6, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(hx, hy - 8, 46 * pulse, 0, Math.PI * 2); ctx.fill();

      // Miniature carved stone dungeon archway tucked under the workbench!
      drawPaintedArchway(ctx, hx, hy + 16, 56, 58, {
        type: 'dark',
        glowColor: state.flags.workbenchDungeonOpen ? 'rgba(251, 191, 36, 0.65)' : 'rgba(217, 119, 6, 0.35)'
      });
      // Tiny glowing amber doorway light inside
      const inG = ctx.createRadialGradient(hx, hy + 4, 2, hx, hy + 2, 14);
      inG.addColorStop(0, 'rgba(254, 240, 138, 0.9)'); inG.addColorStop(0.6, 'rgba(234, 88, 12, 0.45)'); inG.addColorStop(1, 'rgba(28, 10, 2, 0)');
      ctx.fillStyle = inG;
      ctx.beginPath(); ctx.arc(hx, hy + 2, 14, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#1c0a02'; ctx.lineWidth = 3;
      ctx.font = 'bold 10.5px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.strokeText('WORKBENCH DUNGEON!', hx, hy - 44 + Math.sin(time * 4) * 2);
      ctx.fillText('WORKBENCH DUNGEON!', hx, hy - 44 + Math.sin(time * 4) * 2);
      ctx.restore();

      // Subtle door badge
      ctx.save();
      ctx.fillStyle = 'rgba(24, 16, 12, 0.72)';
      roundRect(ctx, 42, 112, 68, 20, 4); ctx.fill();
      ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 11px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.fillText('OUTSIDE', 76, 126);
      ctx.restore();

      drawDustMotes(ctx, time, 14, 'rgba(255, 246, 210, 0.45)', 360);
      drawCinematicVignette(ctx, 0.16);
      return;
    }

    // Architectural side walls
    ctx.fillStyle = '#2d263b';
    ctx.fillRect(0, 0, 960, 420);

    // Warm sunlit plaster & wainscoting back wall
    const wallG = ctx.createLinearGradient(96, 16, 875, 290);
    wallG.addColorStop(0, '#ded3c1');
    wallG.addColorStop(0.5, '#efe6d5');
    wallG.addColorStop(1, '#c9bda8');
    ctx.fillStyle = wallG;
    ctx.beginPath();
    ctx.moveTo(95, 16); ctx.lineTo(875, 24); ctx.lineTo(855, 290); ctx.lineTo(112, 286);
    ctx.closePath();
    ctx.fill();

    // Wainscoting wood trim on lower wall
    const trimG = ctx.createLinearGradient(0, 215, 0, 290);
    trimG.addColorStop(0, '#8c6244');
    trimG.addColorStop(1, '#5e3f2a');
    ctx.fillStyle = trimG;
    ctx.fillRect(110, 218, 748, 70);

    // Polished Hardwood Floor with satin sunlight reflection
    const floorG = ctx.createLinearGradient(0, 286, 0, 420);
    floorG.addColorStop(0, '#784c2c');
    floorG.addColorStop(0.45, '#9c683e');
    floorG.addColorStop(1, '#59361d');
    ctx.fillStyle = floorG;
    ctx.beginPath();
    ctx.moveTo(0, 298); ctx.lineTo(112, 286); ctx.lineTo(855, 290);
    ctx.lineTo(960, 304); ctx.lineTo(960, 420); ctx.lineTo(0, 420);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(42, 22, 10, 0.42)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const fx = 110 + i * 95;
      ctx.beginPath();
      ctx.moveTo(fx, 288);
      ctx.lineTo(fx + (fx - 480) * 0.42, 420);
      ctx.stroke();
    }

    // Woven Persian-style Area Rug
    const rugG = ctx.createRadialGradient(475, 362, 15, 475, 362, 165);
    rugG.addColorStop(0, '#b93829');
    rugG.addColorStop(0.75, '#8c2318');
    rugG.addColorStop(1, '#5c140d');
    ctx.fillStyle = rugG;
    ctx.beginPath();
    ctx.ellipse(475, 362, 166, 33, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4a353';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(475, 362, 144, 23, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Realistic Framed Window with Coastal View + Volumetric Sunbeam
    ctx.save();
    const skyW = ctx.createLinearGradient(438, 60, 438, 156);
    skyW.addColorStop(0, '#3b82c4');
    skyW.addColorStop(1, '#bae6fd');
    ctx.fillStyle = skyW;
    ctx.fillRect(438, 62, 108, 92);
    ctx.strokeStyle = '#5e3f2a';
    ctx.lineWidth = 6;
    ctx.strokeRect(438, 62, 108, 92);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(492, 62); ctx.lineTo(492, 154);
    ctx.moveTo(438, 108); ctx.lineTo(546, 108);
    ctx.stroke();
    // Soft sunbeam pouring onto the floor
    const beamG = ctx.createLinearGradient(490, 154, 420, 380);
    beamG.addColorStop(0, 'rgba(255, 248, 210, 0.2)');
    beamG.addColorStop(1, 'rgba(255, 248, 210, 0)');
    ctx.fillStyle = beamG;
    ctx.beginPath();
    ctx.moveTo(438, 154); ctx.lineTo(546, 154); ctx.lineTo(495, 395); ctx.lineTo(350, 385);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Realistic Paneled Front Door (Left)
    ctx.save();
    const dG = ctx.createLinearGradient(18, 125, 106, 320);
    dG.addColorStop(0, '#5a4668');
    dG.addColorStop(1, '#352640');
    ctx.fillStyle = dG;
    ctx.beginPath();
    ctx.moveTo(22, 130); ctx.lineTo(106, 122); ctx.lineTo(104, 308); ctx.lineTo(18, 326);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#24182e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#e5b84b';
    ctx.beginPath();
    ctx.arc(88, 224, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f5ff';
    ctx.font = 'bold 12px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('OUTSIDE', 62, 156);
    ctx.restore();

    // ==================== REALISTIC BRUSHED-STEEL CLONER 3000 ====================
    ctx.save();
    const cmX = 250, cmY = 294;
    const zapFlash = state.clonerFlash > 0;
    const activeBuzz = state.flags.bunnyCloned && !state.flags.evilBunnySpawned;

    drawSoftShadow(ctx, cmX, cmY + 4, 88, 14, 0.38);

    // Steel Base Pedestal
    const baseG = ctx.createLinearGradient(cmX - 78, cmY - 34, cmX + 78, cmY);
    baseG.addColorStop(0, '#334155');
    baseG.addColorStop(0.5, '#64748b');
    baseG.addColorStop(1, '#1e293b');
    ctx.fillStyle = baseG;
    roundRect(ctx, cmX - 78, cmY - 34, 156, 36, 8);
    ctx.fill();

    // Brushed Steel Top Dome
    const domeG = ctx.createRadialGradient(cmX - 18, cmY - 196, 8, cmX, cmY - 170, 66);
    domeG.addColorStop(0, '#e2e8f0');
    domeG.addColorStop(0.45, '#94a3b8');
    domeG.addColorStop(1, '#334155');
    ctx.fillStyle = domeG;
    ctx.beginPath();
    ctx.arc(cmX, cmY - 165, 62, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    // Copper Tesla Coil Antenna
    const antWob = Math.sin(time * (activeBuzz ? 16 : 2.5)) * 5;
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cmX, cmY - 226); ctx.lineTo(cmX + antWob, cmY - 258);
    ctx.stroke();
    const orbG = ctx.createRadialGradient(cmX + antWob - 2, cmY - 262, 1, cmX + antWob, cmY - 260, 10);
    orbG.addColorStop(0, '#ffffff');
    orbG.addColorStop(0.5, activeBuzz ? '#22d3ee' : '#f59e0b');
    orbG.addColorStop(1, activeBuzz ? '#0e7490' : '#92400e');
    ctx.fillStyle = orbG;
    ctx.beginPath();
    ctx.arc(cmX + antWob, cmY - 260, 9, 0, Math.PI * 2);
    ctx.fill();

    // Steel Pillars
    const pilG = ctx.createLinearGradient(cmX - 66, 0, cmX - 50, 0);
    pilG.addColorStop(0, '#334155'); pilG.addColorStop(0.5, '#cbd5e1'); pilG.addColorStop(1, '#1e293b');
    ctx.fillStyle = pilG;
    ctx.fillRect(cmX - 66, cmY - 165, 16, 132);
    ctx.fillRect(cmX + 50, cmY - 165, 16, 132);

    // Cylindrical Glass Chamber with Realistic Reflections
    const glassG = ctx.createLinearGradient(cmX - 50, 0, cmX + 50, 0);
    glassG.addColorStop(0, zapFlash ? 'rgba(34,211,238,0.9)' : 'rgba(186,230,253,0.48)');
    glassG.addColorStop(0.25, 'rgba(255,255,255,0.28)');
    glassG.addColorStop(0.55, activeBuzz ? 'rgba(45,212,191,0.34)' : 'rgba(125,211,252,0.16)');
    glassG.addColorStop(1, 'rgba(14,116,144,0.48)');
    ctx.fillStyle = glassG;
    ctx.fillRect(cmX - 50, cmY - 165, 100, 132);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cmX - 36, cmY - 154); ctx.lineTo(cmX - 36, cmY - 46);
    ctx.stroke();

    // Industrial Control Panel & Illuminated Red Button
    ctx.fillStyle = '#1e293b';
    roundRect(ctx, cmX + 66, cmY - 125, 36, 78, 5);
    ctx.fill();
    const btnG = ctx.createRadialGradient(cmX + 82, cmY - 101, 1, cmX + 84, cmY - 98, 10);
    btnG.addColorStop(0, '#fda4af'); btnG.addColorStop(0.5, '#e11d48'); btnG.addColorStop(1, '#881337');
    ctx.fillStyle = btnG;
    ctx.beginPath(); ctx.arc(cmX + 84, cmY - 98, 9.5, 0, Math.PI * 2); ctx.fill();

    // Brass Nameplate
    ctx.fillStyle = '#d97706';
    roundRect(ctx, cmX - 48, cmY - 26, 96, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#1e1b2e';
    ctx.font = 'bold 11px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('CLONER 3000', cmX, cmY - 13);

    if (activeBuzz || zapFlash) {
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cmX - 36, cmY - 140);
      ctx.lineTo(cmX - 8 + Math.sin(time * 30) * 14, cmY - 110);
      ctx.lineTo(cmX + 24, cmY - 82);
      ctx.stroke();
    }
    ctx.restore();

    // Taped Lab Recipe Note
    ctx.save();
    ctx.translate(382, 160);
    ctx.rotate(-0.06);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(-18, -22, 40, 48);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-20, -24, 40, 48);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.2;
    for (let ly = -12; ly <= 12; ly += 8) {
      ctx.beginPath(); ctx.moveTo(-12, ly); ctx.lineTo(12, ly); ctx.stroke();
    }
    ctx.restore();

    // ==================== REALISTIC WOODWORKER'S WORKBENCH ====================
    ctx.save();
    const wbX = 650, wbY = 300;
    drawSoftShadow(ctx, wbX, wbY + 3, 86, 13, 0.32);
    ctx.fillStyle = '#5c3820';
    ctx.fillRect(wbX - 66, wbY - 62, 14, 64);
    ctx.fillRect(wbX + 52, wbY - 62, 14, 64);
    const topG = ctx.createLinearGradient(wbX - 80, wbY - 82, wbX + 80, wbY - 60);
    topG.addColorStop(0, '#c29267');
    topG.addColorStop(0.5, '#a6764c');
    topG.addColorStop(1, '#7a5130');
    ctx.fillStyle = topG;
    ctx.beginPath();
    ctx.moveTo(wbX - 82, wbY - 60); ctx.lineTo(wbX - 70, wbY - 82);
    ctx.lineTo(wbX + 74, wbY - 82); ctx.lineTo(wbX + 84, wbY - 60);
    ctx.closePath();
    ctx.fill();

    // Steel Crafting Press Tray
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.ellipse(wbX, wbY - 72, 46, 11, 0, 0, Math.PI * 2); ctx.fill();

    const wb = state.workbench || {};
    if (wb.glue) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(wbX, wbY - 73, 32, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (wb.iron) drawItemIcon(ctx, 'iron', wbX - 24, wbY - 86, 26);
    if (wb.coal) drawItemIcon(ctx, 'coal', wbX, wbY - 88, 26);
    if (wb.electronics) drawItemIcon(ctx, 'electronics', wbX + 26, wbY - 86, 26);

    const swb = state.swordBench || {};
    if (swb.bat_goop) {
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath(); ctx.ellipse(wbX, wbY - 73, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (swb.sharp_iron) drawItemIcon(ctx, 'sharp_iron', wbX - 28, wbY - 86, 26);
    if (swb.wood) drawItemIcon(ctx, 'wood', wbX - 2, wbY - 88, 26);
    if (swb.tape) drawItemIcon(ctx, 'tape', wbX + 26, wbY - 86, 26);

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 11px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('WORKBENCH', wbX, wbY - 40);
    ctx.restore();

    // ==================== GLOSSY ENAMEL VINTAGE FRIDGE ====================
    ctx.save();
    const frX = 824, frY = 294;
    drawSoftShadow(ctx, frX, frY + 4, 46, 10, 0.34);
    const frG = ctx.createLinearGradient(frX - 38, frY - 150, frX + 38, frY);
    frG.addColorStop(0, '#e0f2fe');
    frG.addColorStop(0.55, '#bae6fd');
    frG.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = frG;
    roundRect(ctx, frX - 38, frY - 150, 76, 152, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 58, 95, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(frX - 38, frY - 96); ctx.lineTo(frX + 38, frY - 96); ctx.stroke();
    // Chrome handles
    ctx.fillStyle = '#cbd5e1';
    roundRect(ctx, frX - 28, frY - 130, 7, 22, 3); ctx.fill();
    roundRect(ctx, frX - 28, frY - 80, 7, 36, 3); ctx.fill();
    drawHeart(ctx, frX + 12, frY - 118, 12, true);
    ctx.restore();
    drawDustMotes(ctx, time, 14, 'rgba(255, 246, 210, 0.45)', 360);
    drawCinematicVignette(ctx, 0.2);
  }

  // ==================== REALISTIC CAVES ====================
  function drawOuterCaveRoom(ctx, state, time) {
    const caveBg = getSprite('bg_cave');
    if (caveBg) {
      ctx.drawImage(caveBg, 0, 0, 960, 420);
      ctx.fillStyle = 'rgba(12, 8, 24, 0.25)';
      ctx.fillRect(0, 0, 960, 420);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, 420);
      grad.addColorStop(0, '#12101c');
      grad.addColorStop(0.6, '#231e36');
      grad.addColorStop(1, '#312a47');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 960, 420);

      // Layered limestone cavern ceiling
      const ceilG = ctx.createLinearGradient(0, 0, 0, 145);
      ceilG.addColorStop(0, '#0a0812');
      ceilG.addColorStop(1, '#262038');
      ctx.fillStyle = ceilG;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(960, 0); ctx.lineTo(960, 125); ctx.lineTo(840, 85);
      ctx.lineTo(740, 118); ctx.lineTo(620, 72); ctx.lineTo(500, 108); ctx.lineTo(380, 65);
      ctx.lineTo(260, 115); ctx.lineTo(130, 80); ctx.lineTo(0, 145);
      ctx.closePath();
      ctx.fill();

      // Damp rocky cave floor
      const flG = ctx.createLinearGradient(0, 275, 0, 420);
      flG.addColorStop(0, '#3a3352');
      flG.addColorStop(0.5, '#2b253d');
      flG.addColorStop(1, '#1c1829');
      ctx.fillStyle = flG;
      ctx.beginPath();
      ctx.moveTo(0, 290); ctx.quadraticCurveTo(300, 272, 620, 286); ctx.quadraticCurveTo(810, 294, 960, 280);
      ctx.lineTo(960, 420); ctx.lineTo(0, 420);
      ctx.closePath();
      ctx.fill();
    }

    // Deep Cave Archway (Left) with crystal mist glow
    drawPaintedArchway(ctx, 92, 304, 128, 134, {
      type: 'dark',
      glowColor: 'rgba(45, 212, 191, 0.36)',
      label: '<- DEEP CAVE',
      labelColor: '#99f6e4',
      labelBorder: '#14b8a6'
    });

    // Sunlit / Moonlit Cave Exit (Right) reflecting Day vs Night outside!
    const caveDn = getDayNightInfo(state.dayNightTime);
    drawPaintedArchway(ctx, 880, 304, 136, 118, {
      type: 'sunlit',
      filter: caveDn.nightFactor > 0.05
        ? `brightness(${(1 - caveDn.nightFactor * 0.56).toFixed(2)}) saturate(${(1 - caveDn.nightFactor * 0.25).toFixed(2)}) hue-rotate(${Math.round(caveDn.nightFactor * 22)}deg)`
        : null,
      label: 'PLAYGROUND ->',
      labelColor: caveDn.isNight ? '#c7d2fe' : '#fef08a',
      labelBorder: caveDn.isNight ? '#818cf8' : '#f59e0b'
    });
    if (caveDn.nightFactor > 0.25) {
      ctx.save();
      for (const [sx, sy] of [[866, 224], [886, 218], [898, 232], [875, 240]]) {
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.8 + sx));
        ctx.fillStyle = `rgba(224, 242, 254, ${caveDn.nightFactor * tw * 0.9})`;
        ctx.beginPath(); ctx.arc(sx, sy, 1.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    const shaft = ctx.createLinearGradient(884, 240, 720, 400);
    if (caveDn.nightFactor > 0.45) {
      shaft.addColorStop(0, `rgba(165, 195, 255, ${0.18 * caveDn.nightFactor})`);
      shaft.addColorStop(1, 'rgba(165, 195, 255, 0)');
    } else {
      shaft.addColorStop(0, 'rgba(255, 248, 220, 0.22)');
      shaft.addColorStop(1, 'rgba(255, 248, 220, 0)');
    }
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(835, 200); ctx.lineTo(935, 296); ctx.lineTo(740, 415); ctx.lineTo(660, 320);
    ctx.closePath();
    ctx.fill();

    // Bioluminescent Cave Mushrooms
    const drawMush = (mx, my, s) => {
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(s, s);
      const mg = ctx.createRadialGradient(0, -14, 2, 0, -14, 26);
      mg.addColorStop(0, 'rgba(45, 212, 191, 0.4)');
      mg.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(0, -14, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-3.5, -14, 7, 16);
      const capG = ctx.createRadialGradient(-3, -20, 1, 0, -16, 15);
      capG.addColorStop(0, '#ccfbf1'); capG.addColorStop(0.5, '#14b8a6'); capG.addColorStop(1, '#115e59');
      ctx.fillStyle = capG;
      ctx.beginPath(); ctx.ellipse(0, -16, 15, 9, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    };
    drawMush(195, 294, 0.9);
    drawMush(218, 300, 0.65);
    drawMush(782, 298, 0.85);

    // Craggy Layered Limestone Stalactite hanging from ceiling
    const stalWob = Math.sin(time * 5) * 1.4;
    ctx.save();
    ctx.translate(500 + stalWob, 64);
    const stG = ctx.createLinearGradient(-22, 0, 22, 0);
    stG.addColorStop(0, '#1e192b'); stG.addColorStop(0.35, '#4b4263'); stG.addColorStop(0.65, '#6b6085'); stG.addColorStop(1, '#1a1526');
    ctx.fillStyle = stG;
    ctx.beginPath();
    ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.lineTo(16, 36); ctx.lineTo(11, 56); ctx.lineTo(2, 98);
    ctx.lineTo(-7, 64); ctx.lineTo(-14, 42);
    ctx.closePath(); ctx.fill();
    // Lit crystal-drip ridge highlight + shadow crevice
    ctx.fillStyle = 'rgba(203, 213, 225, 0.25)';
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(8, 0); ctx.lineTo(4, 72); ctx.lineTo(1, 96); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(15, 10, 28, 0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-9, 10); ctx.lineTo(-4, 58); ctx.moveTo(10, 12); ctx.lineTo(6, 54); ctx.stroke();
    ctx.restore();

    // Realistic Hanging Cave Bat (painted sprite with veined leathery wings!)
    if (!state.flags.batDefeated) {
      ctx.save();
      const batY = 124 + (state.batSwoop > 0 ? Math.sin(state.batSwoop * Math.PI) * 140 : Math.sin(time * 3) * 3);
      ctx.translate(350, batY);
      const batSprite = getSprite('sprite_bat');
      if (batSprite) {
        const wingScaleY = state.batSwoop > 0 ? 0.8 + Math.abs(Math.sin(time * 28)) * 0.36 : 0.96 + Math.sin(time * 4) * 0.04;
        const bw = 90;
        const bh = bw * (batSprite.naturalHeight / Math.max(1, batSprite.naturalWidth));
        ctx.scale(1, wingScaleY);
        ctx.drawImage(batSprite, -bw * 0.5, -bh * 0.5, bw, bh);
      } else {
        const flap = state.batSwoop > 0 ? Math.sin(time * 32) * 16 : 0;
        ctx.fillStyle = '#2b2038';
        ctx.beginPath();
        ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-28, -14 + flap, -35, 8 + flap); ctx.quadraticCurveTo(-20, 6, -10, 10);
        ctx.moveTo(10, 0); ctx.quadraticCurveTo(28, -14 + flap, 35, 8 + flap); ctx.quadraticCurveTo(20, 6, 10, 10);
        ctx.fill();
        const batG = ctx.createRadialGradient(-2, 2, 2, 0, 4, 15);
        batG.addColorStop(0, '#6b5578'); batG.addColorStop(1, '#261a30');
        ctx.fillStyle = batG;
        ctx.beginPath(); ctx.ellipse(0, 4, 12, 15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(-4, 7, 2.3, 0, Math.PI * 2); ctx.arc(4, 7, 2.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (!state.flags.gotBatGoop) {
      drawItemIcon(ctx, 'bat_goop', 355, 316, 36);
    }

    // Realistic Faceted Anthracite Coal Deposit
    ctx.save();
    const cX = 290, cY = 286;
    const coalSprite = getSprite('sprite_coal_vein');
    if (coalSprite) {
      drawSoftShadow(ctx, cX, cY + 18, 52, 11, 0.48);
      const cw = 112;
      const ch = cw * (coalSprite.naturalHeight / Math.max(1, coalSprite.naturalWidth));
      ctx.drawImage(coalSprite, cX - cw * 0.5, cY + 20 - ch, cw, ch);
    } else {
      const rockG = ctx.createLinearGradient(cX - 48, cY - 62, cX + 46, cY + 14);
      rockG.addColorStop(0, '#5a5270'); rockG.addColorStop(1, '#2d273d');
      ctx.fillStyle = rockG;
      ctx.beginPath();
      ctx.moveTo(cX - 48, cY + 14); ctx.lineTo(cX - 36, cY - 56);
      ctx.lineTo(cX + 26, cY - 62); ctx.lineTo(cX + 46, cY + 14);
      ctx.closePath(); ctx.fill();
      const coalPolys = [
        [[-24, -40], [-4, -48], [6, -28], [-18, -20]],
        [[4, -22], [28, -32], [32, -8], [8, -4]],
        [[-28, -12], [-2, -16], [0, 4], [-24, 6]]
      ];
      for (const poly of coalPolys) {
        const cg = ctx.createLinearGradient(cX - 24, cY - 48, cX + 28, cY + 8);
        cg.addColorStop(0, '#475569'); cg.addColorStop(0.45, '#1e293b'); cg.addColorStop(1, '#090d16');
        ctx.fillStyle = cg;
        ctx.beginPath();
        poly.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(cX + px, cY + py) : ctx.lineTo(cX + px, cY + py)));
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();

    if (state.flags.coalKnocked && !state.flags.gotCoal) drawItemIcon(ctx, 'coal', 316, 318, 34);

    // NO LITTERING Metal Sign & Weathered E-Waste Cardboard Box
    ctx.save();
    ctx.fillStyle = '#64748b';
    ctx.fillRect(584, 212, 6, 74);
    ctx.fillStyle = '#f1f5f9';
    roundRect(ctx, 552, 180, 72, 36, 3);
    ctx.fill();
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 10px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('NO', 588, 195);
    ctx.fillText('LITTERING!', 588, 208);

    const lX = 668, lY = 304;
    drawSoftShadow(ctx, lX, lY + 14, 50, 10, 0.45);
    // Shaded 3D Corrugated Cardboard Box with packing tape & creases
    const boxFrontG = ctx.createLinearGradient(lX - 42, lY - 28, lX + 44, lY + 14);
    boxFrontG.addColorStop(0, '#9c7348'); boxFrontG.addColorStop(0.55, '#7c5834'); boxFrontG.addColorStop(1, '#4f351c');
    ctx.fillStyle = boxFrontG;
    ctx.beginPath();
    ctx.moveTo(lX - 42, lY + 14); ctx.lineTo(lX - 38, lY - 26); ctx.lineTo(lX + 38, lY - 28); ctx.lineTo(lX + 44, lY + 14);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3b2410'; ctx.lineWidth = 2; ctx.stroke();
    // Side crease & packing tape strip
    ctx.fillStyle = 'rgba(255, 232, 185, 0.25)';
    ctx.fillRect(lX - 8, lY - 27, 16, 41);
    ctx.strokeStyle = 'rgba(42, 24, 10, 0.45)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(lX - 30, lY + 4); ctx.lineTo(lX + 34, lY + 4); ctx.stroke();
    if (!state.flags.litterOpened) {
      const lidG = ctx.createLinearGradient(lX - 44, lY - 40, lX + 42, lY - 24);
      lidG.addColorStop(0, '#c79e6f'); lidG.addColorStop(1, '#8c663e');
      ctx.fillStyle = lidG;
      ctx.beginPath();
      ctx.moveTo(lX - 44, lY - 24); ctx.lineTo(lX - 30, lY - 40); ctx.lineTo(lX + 42, lY - 40); ctx.lineTo(lX + 42, lY - 24);
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3b2410'; ctx.lineWidth = 1.8; ctx.stroke();
      // Yellow hazard label on front of E-Waste box
      ctx.fillStyle = '#eab308';
      roundRect(ctx, lX - 28, lY - 17, 56, 18, 2); ctx.fill();
      ctx.strokeStyle = '#422006'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#1c1005';
      ctx.font = 'bold 9.5px Trebuchet MS';
      ctx.fillText('E-WASTE', lX, lY - 5);
    } else {
      ctx.fillStyle = '#b88e5e';
      ctx.beginPath();
      ctx.moveTo(lX - 38, lY - 26); ctx.lineTo(lX - 58, lY - 56); ctx.lineTo(lX + 12, lY - 58); ctx.lineTo(lX + 34, lY - 28);
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3b2410'; ctx.lineWidth = 1.8; ctx.stroke();
      if (!state.flags.gotElectronics) {
        drawItemIcon(ctx, 'electronics', lX + 4, lY - 30, 36);
        if (Math.sin(time * 9) > 0) {
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath(); ctx.arc(lX + 14, lY - 36, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function drawDeepCaveRoom(ctx, state, time) {
    const caveBg = getSprite('bg_cave');
    if (caveBg) {
      ctx.drawImage(caveBg, 0, 0, 960, 420);
      ctx.fillStyle = 'rgba(18, 10, 38, 0.34)';
      ctx.fillRect(0, 0, 960, 420);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, 420);
      grad.addColorStop(0, '#0c0a18');
      grad.addColorStop(0.6, '#1c1833');
      grad.addColorStop(1, '#2a2245');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 960, 420);

      ctx.fillStyle = '#090712';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(960, 0); ctx.lineTo(960, 120); ctx.lineTo(780, 74);
      ctx.lineTo(600, 114); ctx.lineTo(410, 62); ctx.lineTo(220, 108); ctx.lineTo(0, 130);
      ctx.closePath(); ctx.fill();

      const flG = ctx.createLinearGradient(0, 285, 0, 420);
      flG.addColorStop(0, '#322b4d'); flG.addColorStop(1, '#1a152b');
      ctx.fillStyle = flG;
      ctx.fillRect(0, 286, 960, 134);
    }

    // Cave Dungeon Gate (Far Left)
    const dGateOpen = state.flags.evilBunnySpawned;
    drawPaintedArchway(ctx, 56, 300, 108, 128, {
      type: dGateOpen ? 'dark' : 'sealed',
      glowColor: dGateOpen ? 'rgba(244, 63, 94, 0.45)' : null,
      label: dGateOpen ? '<- DUNGEON' : 'SEALED',
      labelColor: dGateOpen ? '#fda4af' : '#cbd5e1',
      labelBorder: dGateOpen ? '#f43f5e' : '#64748b'
    });

    // Faceted Translucent Crystal Cluster (multi-facet shading & subtle cavern glow)
    const drawCrystal = (cx, cy, w, h, rot, c1, c2, cDark) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      const cg = ctx.createLinearGradient(-w / 2, -h, w / 2, 0);
      cg.addColorStop(0, c1); cg.addColorStop(0.55, c2); cg.addColorStop(1, cDark);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-w * 0.48, 0); ctx.lineTo(-w * 0.52, -h * 0.72); ctx.lineTo(0, -h); ctx.lineTo(w * 0.52, -h * 0.72); ctx.lineTo(w * 0.44, 0);
      ctx.closePath(); ctx.fill();
      // Right shadow facet
      ctx.fillStyle = 'rgba(10, 14, 34, 0.34)';
      ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(w * 0.52, -h * 0.72); ctx.lineTo(w * 0.44, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      // Crisp specular highlight ridge
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(-w * 0.16, -h * 0.68); ctx.lineTo(0, -h * 0.12); ctx.lineTo(w * 0.14, -h * 0.68); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(-w * 0.52, -h * 0.72); ctx.moveTo(0, -h); ctx.lineTo(w * 0.52, -h * 0.72); ctx.stroke();
      ctx.restore();
    };
    const cg = ctx.createRadialGradient(170, 260, 8, 170, 260, 84);
    cg.addColorStop(0, 'rgba(94, 234, 212, 0.28)'); cg.addColorStop(1, 'rgba(94, 234, 212, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(170, 260, 84, 0, Math.PI * 2); ctx.fill();
    drawSoftShadow(ctx, 172, 304, 42, 9, 0.42);
    drawCrystal(148, 302, 22, 82, -0.2, '#bae6fd', '#0284c7', '#082f49');
    drawCrystal(175, 305, 25, 98, 0.06, '#ccfbf1', '#0d9488', '#042f2e');
    drawCrystal(197, 303, 17, 62, 0.26, '#f5d0fe', '#a21caf', '#4a044e');

    // Realistic Sparkling Granite Diamond Vein
    ctx.save();
    const dX = 416, dY = 288;
    const diaSprite = getSprite('sprite_diamond_vein');
    if (diaSprite) {
      drawSoftShadow(ctx, dX, dY + 14, 48, 10, 0.46);
      const dw = 108;
      const dh = dw * (diaSprite.naturalHeight / Math.max(1, diaSprite.naturalWidth));
      if (state.flags.diamondsMined) {
        ctx.filter = 'grayscale(0.85) brightness(0.62)';
      }
      ctx.drawImage(diaSprite, dX - dw * 0.5, dY + 16 - dh, dw, dh);
      ctx.filter = 'none';
      if (!state.flags.diamondsMined) {
        drawStar(ctx, dX + 20, dY - 46, 5.5 + Math.sin(time * 6) * 1.6, '#e0f2fe');
        drawStar(ctx, dX - 18, dY - 26, 4 + Math.cos(time * 5) * 1.2, '#bae6fd');
      }
    } else {
      const drG = ctx.createLinearGradient(dX - 42, dY - 58, dX + 44, dY + 12);
      drG.addColorStop(0, '#4f4869'); drG.addColorStop(1, '#241f36');
      ctx.fillStyle = drG;
      ctx.beginPath();
      ctx.moveTo(dX - 42, dY + 12); ctx.lineTo(dX - 30, dY - 58); ctx.lineTo(dX + 32, dY - 52); ctx.lineTo(dX + 44, dY + 12);
      ctx.closePath(); ctx.fill();
      if (!state.flags.diamondsMined) {
        for (const [gx, gy] of [[-14, -32], [12, -26], [-2, -10]]) {
          const dg = ctx.createLinearGradient(dX + gx - 8, dY + gy - 10, dX + gx + 8, dY + gy + 10);
          dg.addColorStop(0, '#ecfeff'); dg.addColorStop(0.5, '#38bdf8'); dg.addColorStop(1, '#0284c7');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.moveTo(dX + gx, dY + gy - 10); ctx.lineTo(dX + gx + 9, dY + gy);
          ctx.lineTo(dX + gx, dY + gy + 10); ctx.lineTo(dX + gx - 9, dY + gy);
          ctx.closePath(); ctx.fill();
        }
        drawStar(ctx, dX + 18, dY - 40, 5 + Math.sin(time * 6) * 1.5, '#e0f2fe');
      }
    }
    ctx.restore();
    if (state.flags.diamondsMined && !state.flags.gotDiamonds) drawItemIcon(ctx, 'diamonds', 420, 314, 34);

    // Exit Archway back to Outer Cave
    drawPaintedArchway(ctx, 878, 300, 122, 128, {
      type: 'dark',
      label: 'OUTER CAVE ->',
      labelColor: '#fde68a',
      labelBorder: '#f59e0b'
    });

    // Steel Rails & Timber Ties
    for (let tx = 225; tx < 685; tx += 36) {
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(tx, 310, 14, 8);
    }
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(215, 306, 480, 6);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(212, 266, 18, 44);

    // Realistic Metallic Iron Vein
    ctx.save();
    const ironSprite = getSprite('sprite_iron_vein');
    if (ironSprite) {
      drawSoftShadow(ctx, 575, 293, 52, 10, 0.42);
      const iw = 114;
      const ih = iw * (ironSprite.naturalHeight / Math.max(1, ironSprite.naturalWidth));
      ctx.drawImage(ironSprite, 575 - iw * 0.5, 296 - ih, iw, ih);
    } else {
      const ivG = ctx.createLinearGradient(525, 220, 626, 292);
      ivG.addColorStop(0, '#525b70'); ivG.addColorStop(1, '#262b38');
      ctx.fillStyle = ivG;
      ctx.beginPath();
      ctx.moveTo(525, 292); ctx.lineTo(540, 224); ctx.lineTo(612, 220); ctx.lineTo(626, 292);
      ctx.closePath(); ctx.fill();
      const oreG = ctx.createLinearGradient(548, 240, 600, 274);
      oreG.addColorStop(0, '#e2e8f0'); oreG.addColorStop(0.5, '#94a3b8'); oreG.addColorStop(1, '#475569');
      ctx.fillStyle = oreG;
      ctx.fillRect(548, 240, 28, 14);
      ctx.fillRect(576, 260, 26, 14);
    }
    if (state.flags.evilBunnySpawned && !state.flags.gotSharpIron) drawStar(ctx, 566, 244, 5.5 + Math.sin(time * 8) * 1.5, '#ffffff');
    ctx.restore();

    if (state.flags.minecartPushed && !state.flags.gotIron) drawItemIcon(ctx, 'iron', 574, 312, 36);
    if (state.flags.sharpIronMined && !state.flags.gotSharpIron) drawItemIcon(ctx, 'sharp_iron', 576, 316, 36);

    // Realistic Rusted Timber & Iron Minecart
    const cartX = state.minecartX !== undefined ? state.minecartX : 565;
    ctx.save();
    ctx.translate(cartX, 306);
    drawSoftShadow(ctx, 0, 5, 50, 8, 0.38);
    const cartSprite = getSprite('sprite_minecart');
    if (cartSprite) {
      const mw = 108;
      const mh = mw * (cartSprite.naturalHeight / Math.max(1, cartSprite.naturalWidth));
      ctx.drawImage(cartSprite, -mw * 0.5, -mh + 4, mw, mh);
    } else {
      const cartG = ctx.createLinearGradient(-46, -54, 46, -12);
      cartG.addColorStop(0, '#9a5837'); cartG.addColorStop(0.5, '#7c3f23'); cartG.addColorStop(1, '#4a2312');
      ctx.fillStyle = cartG;
      ctx.beginPath();
      ctx.moveTo(-48, -54); ctx.lineTo(48, -54); ctx.lineTo(36, -12); ctx.lineTo(-36, -12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(-26, -54, 10, 42); ctx.fillRect(16, -54, 10, 42);
      for (const wx of [-24, 24]) {
        ctx.fillStyle = '#334155';
        ctx.beginPath(); ctx.arc(wx, -4, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(wx, -4, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // ==================== REALISTIC SHOP INTERIOR ====================
  function drawShopRoom(ctx, state, time) {
    const shopBg = getSprite('bg_shop');
    const shopDn = getDayNightInfo(state.dayNightTime);
    if (shopBg) {
      ctx.drawImage(shopBg, 0, 0, 960, 420);
      if (shopDn.nightFactor > 0.05) {
        // Cozy dimmed nighttime lamplight ambiance inside Rocky's shop
        ctx.fillStyle = `rgba(14, 10, 28, ${shopDn.nightFactor * 0.26})`;
        ctx.fillRect(0, 0, 960, 420);
        const lanternG = ctx.createRadialGradient(480, 120, 12, 480, 165, 340);
        lanternG.addColorStop(0, `rgba(255, 214, 120, ${shopDn.nightFactor * 0.22})`);
        lanternG.addColorStop(1, 'rgba(255, 214, 120, 0)');
        ctx.fillStyle = lanternG;
        ctx.fillRect(0, 0, 960, 420);
      }
      // Warm banner plaque at top center
      ctx.fillStyle = 'rgba(72, 16, 16, 0.88)';
      roundRect(ctx, 325, 16, 310, 36, 8); ctx.fill();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 18px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.fillText("ROCKY'S ADVENTURE SHOP", 480, 40);

      // Left exit sign badge
      ctx.fillStyle = 'rgba(20, 42, 52, 0.86)';
      roundRect(ctx, 16, 140, 92, 26, 6); ctx.fill();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 11px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.fillText('<- PLAYGROUND', 62, 157);
    } else {
      ctx.fillStyle = '#29170d';
      ctx.fillRect(0, 0, 960, 420);

      // Warm Timber Shop Wall
      const wallG = ctx.createLinearGradient(96, 18, 870, 290);
      wallG.addColorStop(0, '#b58450');
      wallG.addColorStop(0.5, '#d4a36a');
      wallG.addColorStop(1, '#8c5e35');
      ctx.fillStyle = wallG;
      ctx.beginPath();
      ctx.moveTo(96, 18); ctx.lineTo(870, 24); ctx.lineTo(855, 290); ctx.lineTo(110, 286);
      ctx.closePath(); ctx.fill();

      // Warm Hanging Lantern Overhead Glow
      const lampG = ctx.createRadialGradient(480, 90, 10, 480, 140, 320);
      lampG.addColorStop(0, 'rgba(255, 243, 186, 0.34)');
      lampG.addColorStop(1, 'rgba(255, 243, 186, 0)');
      ctx.fillStyle = lampG;
      ctx.fillRect(96, 18, 774, 272);

      // Hardwood Shop Floor
      const flG = ctx.createLinearGradient(0, 286, 0, 420);
      flG.addColorStop(0, '#784c2c'); flG.addColorStop(1, '#4a2b17');
      ctx.fillStyle = flG;
      ctx.fillRect(0, 286, 960, 134);

      // Carved Wooden Banner
      ctx.fillStyle = '#7f1d1d';
      roundRect(ctx, 325, 36, 310, 46, 8);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 21px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText("ROCKY'S ADVENTURE SHOP", 480, 66);

      // Exit Door
      ctx.fillStyle = '#335c67';
      ctx.beginPath();
      ctx.moveTo(22, 130); ctx.lineTo(106, 122); ctx.lineTo(104, 308); ctx.lineTo(18, 326);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(88, 224, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px Trebuchet MS';
      ctx.fillText('PLAYGROUND', 62, 156);

      // Timber Shelves & Glass Apothecary Jars
      ctx.fillStyle = '#5c3820';
      ctx.fillRect(160, 125, 160, 12);
      ctx.fillRect(640, 125, 160, 12);
      ['#e11d48', '#0d9488', '#d97706', '#7c3aed'].forEach((c, idx) => {
        ctx.fillStyle = c;
        roundRect(ctx, 175 + idx * 36, 98, 22, 27, 5);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(179 + idx * 36, 102, 4, 18);
      });
    }

    // Realistic Furry Raccoon Shopkeeper ("Rocky")
    ctx.save();
    const rockySprite = getSprite('sprite_shopkeeper');
    if (rockySprite) {
      const bob = Math.sin(time * 2.6) * 2;
      const rh = 110;
      const rw = rh * (rockySprite.naturalWidth / Math.max(1, rockySprite.naturalHeight));
      ctx.drawImage(rockySprite, 480 - rw * 0.5, 224 - rh + bob, rw, rh);
    } else {
      ctx.translate(480, 205 + Math.sin(time * 2.6) * 2);
      // Leather Apron & Tunic
      const vesG = ctx.createLinearGradient(-34, -10, 34, 48);
      vesG.addColorStop(0, '#0f766e'); vesG.addColorStop(1, '#115e59');
      ctx.fillStyle = vesG;
      ctx.beginPath(); ctx.ellipse(0, 18, 34, 34, 0, 0, Math.PI * 2); ctx.fill();
      // Furry Head
      const rkG = ctx.createRadialGradient(-4, -26, 4, 0, -20, 28);
      rkG.addColorStop(0, '#cbd5e1'); rkG.addColorStop(0.6, '#64748b'); rkG.addColorStop(1, '#334155');
      ctx.fillStyle = rkG;
      ctx.beginPath(); ctx.arc(0, -20, 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-18, -42, 9, 0, Math.PI * 2); ctx.arc(18, -42, 9, 0, Math.PI * 2); ctx.fill();
      // Dark raccoon bandit mask + amber tinted glasses
      ctx.fillStyle = '#1e293b';
      roundRect(ctx, -21, -29, 42, 14, 6); ctx.fill();
      const glG = ctx.createLinearGradient(0, -26, 0, -18);
      glG.addColorStop(0, '#fde68a'); glG.addColorStop(1, '#d97706');
      ctx.fillStyle = glG;
      roundRect(ctx, -15, -26, 12, 8, 2); ctx.fill();
      roundRect(ctx, 3, -26, 12, 8, 2); ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath(); ctx.ellipse(0, -14, 4.5, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Hand-Painted Carved Wooden & Riveted-Iron Shop Counter!
    const counterSprite = getSprite('sprite_shop_counter');
    if (counterSprite) {
      drawSoftShadow(ctx, 486, 304, 260, 14, 0.44);
      ctx.drawImage(counterSprite, 224, 206, 524, 104);
    } else {
      const cntG = ctx.createLinearGradient(226, 220, 750, 294);
      cntG.addColorStop(0, '#8c5a34'); cntG.addColorStop(0.5, '#6e4223'); cntG.addColorStop(1, '#4a2b15');
      ctx.fillStyle = cntG;
      ctx.beginPath();
      ctx.moveTo(240, 224); ctx.lineTo(735, 220); ctx.lineTo(750, 294); ctx.lineTo(226, 294);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c49262';
      roundRect(ctx, 230, 212, 514, 16, 4); ctx.fill();
    }

    if (!state.flags.gotTape) {
      drawItemIcon(ctx, 'tape', 320, 200, 38);
      ctx.fillStyle = 'rgba(28, 14, 6, 0.8)';
      roundRect(ctx, 282, 235, 76, 18, 4); ctx.fill();
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 10.5px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('DUCT TAPE', 320, 248);
    }

    // Hand-Painted Glass Carrot & Bunny-Cracker Snack Jar!
    const jarSprite = getSprite('sprite_snack_jar');
    if (jarSprite) {
      const jh = 56;
      const jw = jh * (jarSprite.naturalWidth / Math.max(1, jarSprite.naturalHeight));
      drawSoftShadow(ctx, 660, 218, 18, 5, 0.35);
      ctx.drawImage(jarSprite, 660 - jw * 0.5, 218 - jh, jw, jh);
    } else {
      const jarG = ctx.createLinearGradient(646, 178, 674, 214);
      jarG.addColorStop(0, '#fb923c'); jarG.addColorStop(1, '#c2410c');
      ctx.fillStyle = jarG;
      roundRect(ctx, 646, 178, 28, 36, 6); ctx.fill();
      drawHeart(ctx, 660, 198, 12, true);
    }
    ctx.fillStyle = 'rgba(28, 14, 6, 0.8)';
    roundRect(ctx, 630, 235, 60, 18, 4); ctx.fill();
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 10px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('SNACKS', 660, 248);

    // Hand-Painted Ornate Carved Wood & Royal Purple Velvet Shield Pedestal!
    const pedSprite = getSprite('sprite_pedestal');
    if (pedSprite) {
      drawSoftShadow(ctx, 804, 304, 46, 10, 0.45);
      const ph = 98;
      const pw = ph * (pedSprite.naturalWidth / Math.max(1, pedSprite.naturalHeight));
      ctx.drawImage(pedSprite, 804 - pw * 0.5, 306 - ph, pw, ph);
    } else {
      const pedG = ctx.createLinearGradient(764, 232, 844, 294);
      pedG.addColorStop(0, '#6b21a8'); pedG.addColorStop(1, '#3b0764');
      ctx.fillStyle = pedG;
      roundRect(ctx, 764, 232, 80, 62, 6); ctx.fill();
    }
    if (!state.flags.gotShield) {
      drawItemIcon(ctx, 'shield', 804, 194 + Math.sin(time * 3.5) * 3, 52);
      ctx.fillStyle = 'rgba(26, 12, 46, 0.86)';
      roundRect(ctx, 768, 272, 72, 28, 5); ctx.fill();
      ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 10px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('DIAMONDS', 804, 284);
      ctx.fillText('ONLY!', 804, 295);
    } else {
      ctx.fillStyle = 'rgba(26, 12, 46, 0.86)';
      roundRect(ctx, 774, 276, 60, 20, 5); ctx.fill();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 11px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('SOLD!', 804, 290);
    }
  }

  // ==================== REALISTIC DUNGEONS ====================
  function drawDungeonRoom(ctx, state, time) {
    const roomId = state.room;
    const isBoss = roomId === 'dungeon_3';

    const caveBg = getSprite('bg_cave');
    if (caveBg) {
      ctx.drawImage(caveBg, 0, 0, 960, 420);
      ctx.fillStyle = isBoss ? 'rgba(38, 10, 28, 0.45)' : 'rgba(14, 10, 28, 0.42)';
      ctx.fillRect(0, 0, 960, 420);
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, 420);
      bg.addColorStop(0, isBoss ? '#170a14' : '#0f0d1a');
      bg.addColorStop(0.65, isBoss ? '#2c1324' : '#211c33');
      bg.addColorStop(1, '#1a1626');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 420);

      // Beveled Stone Masonry Wall
      for (let by = 20; by < 272; by += 36) {
        for (let bx = (by % 72 === 20 ? 0 : -32); bx < 960; bx += 72) {
          const shade = ((bx * 13 + by * 7) % 18) - 9;
          ctx.fillStyle = `rgb(${38 + shade}, ${32 + shade}, ${54 + shade})`;
          ctx.fillRect(bx + 2, by + 2, 68, 32);
          ctx.strokeStyle = 'rgba(255,255,255,0.06)';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx + 2, by + 2, 68, 32);
        }
      }
    }

    if (roomId === 'dungeon_1') {
      // Hanging Jungle Moss & Vines
      ctx.strokeStyle = '#2d6a3e';
      ctx.lineWidth = 5;
      for (let vx = 160; vx < 820; vx += 140) {
        ctx.beginPath(); ctx.moveTo(vx, 0); ctx.quadraticCurveTo(vx + 22, 60, vx - 8, 124); ctx.stroke();
      }
    } else if (roomId === 'dungeon_2') {
      // Volumetric Silvery Moonbeam Shaft
      const mbG = ctx.createLinearGradient(475, 0, 475, 325);
      mbG.addColorStop(0, 'rgba(203, 213, 225, 0.24)');
      mbG.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = mbG;
      ctx.beginPath(); ctx.moveTo(410, 0); ctx.lineTo(540, 0); ctx.lineTo(645, 325); ctx.lineTo(305, 325); ctx.closePath(); ctx.fill();
    } else if (roomId === 'dungeon_spider') {
      // Fine Silky Translucent Cobwebs
      const drawWeb = (wx, wy, flip) => {
        ctx.save(); ctx.translate(wx, wy); ctx.scale(flip, 1);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i <= 5; i++) {
          const a = (i * Math.PI) / 10;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 170, Math.sin(a) * 170); ctx.stroke();
        }
        for (let r = 30; r <= 150; r += 30) {
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI / 2); ctx.stroke();
        }
        ctx.restore();
      };
      drawWeb(0, 0, 1); drawWeb(960, 0, -1);
    } else if (isBoss) {
      // Cracked Empty Stone Throne
      const thG = ctx.createLinearGradient(415, 118, 545, 198);
      thG.addColorStop(0, '#5c3b57'); thG.addColorStop(1, '#2b1829');
      ctx.fillStyle = thG;
      roundRect(ctx, 415, 118, 130, 80, 8); ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 10px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('EMPTY THRONE', 480, 162);

      if (state.flags.bossDefeated && state.flags.slideDungeonOpen) {
        const pg = ctx.createRadialGradient(740, 232, 6, 740, 232, 50);
        pg.addColorStop(0, '#ecfeff');
        pg.addColorStop(0.35, 'rgba(34, 211, 238, 0.85)');
        pg.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(740, 232, 50, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a5f3fc';
        ctx.font = 'bold 11px Trebuchet MS';
        ctx.fillText('WARP TO', 740, 176);
        ctx.fillText('PLAYGROUND', 740, 190);
      }
    }

    // Dynamic Flickering Wall Torches
    const drawTorch = (tx, ty) => {
      ctx.save();
      const flick = Math.sin(time * 18 + tx) * 3;
      const g = ctx.createRadialGradient(tx, ty - 14, 4, tx, ty - 14, 88 + flick);
      g.addColorStop(0, 'rgba(255, 200, 80, 0.55)');
      g.addColorStop(0.45, 'rgba(234, 88, 12, 0.22)');
      g.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(tx, ty - 14, 90, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.fillRect(tx - 4, ty - 8, 8, 28);
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.ellipse(tx, ty - 16, 8, 14 + flick * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.ellipse(tx, ty - 14, 4.5, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    drawTorch(235, 142); drawTorch(725, 142);

    // Flagstone Dungeon Floor with realistic stone joints & warm torch reflections
    const flG = ctx.createLinearGradient(0, 272, 0, 420);
    flG.addColorStop(0, isBoss ? '#3b2038' : '#332b47');
    flG.addColorStop(1, '#1a1426');
    ctx.fillStyle = flG;
    ctx.fillRect(0, 272, 960, 148);
    ctx.strokeStyle = 'rgba(12, 8, 22, 0.42)';
    ctx.lineWidth = 1.4;
    for (let fy = 304; fy < 420; fy += 32) {
      ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(960, fy); ctx.stroke();
    }
    for (const tx of [235, 725]) {
      const trG = ctx.createRadialGradient(tx, 310, 8, tx, 310, 130);
      trG.addColorStop(0, 'rgba(251, 146, 60, 0.16)');
      trG.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = trG;
      ctx.beginPath(); ctx.ellipse(tx, 310, 130, 42, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Right Door (Back)
    drawPaintedArchway(ctx, 895, 280, 108, 122, {
      type: 'dark',
      label: 'BACK ->',
      labelColor: '#fde68a',
      labelBorder: '#f59e0b'
    });

    // Left Gate (Next Room)
    if (!isBoss) {
      const cleared = state.dungeonCleared && state.dungeonCleared[roomId];
      drawPaintedArchway(ctx, 68, 280, 108, 122, {
        type: cleared ? 'dark' : 'sealed',
        glowColor: cleared ? 'rgba(56, 189, 248, 0.25)' : null,
        label: !cleared ? 'CLEAR ROOM!' : (roomId === 'dungeon_1' ? '<- WEREWOLVES' : roomId === 'dungeon_2' ? '<- SPIDER NEST' : '<- BOSS LAIR'),
        labelColor: cleared ? '#86efac' : '#fda4af',
        labelBorder: cleared ? '#22c55e' : '#f43f5e'
      });
    }
    drawDustMotes(ctx, time, 16, 'rgba(255, 220, 160, 0.35)', 390);
    drawCinematicVignette(ctx, 0.34);
  }

  function drawSlideDungeonRoom(ctx, state, time) {
    const roomId = state.room;
    const isBoss = roomId === 'slide_4';

    // Realistic Curved Molded Fiberglass Slide Tunnel Interior
    const bg = ctx.createLinearGradient(0, 0, 0, 420);
    bg.addColorStop(0, isBoss ? '#2c0b1c' : '#26142e');
    bg.addColorStop(0.5, isBoss ? '#591834' : '#4a2342');
    bg.addColorStop(1, '#1f1229');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 960, 420);

    // Specular Fiberglass Ribbed Arches
    for (let ax = 60; ax <= 900; ax += 140) {
      ctx.strokeStyle = isBoss ? 'rgba(244, 63, 94, 0.3)' : 'rgba(250, 204, 21, 0.28)';
      ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(ax, 275, 210, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ax, 275, 202, Math.PI, 0); ctx.stroke();
    }

    if (roomId === 'slide_1') {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.1)';
      ctx.beginPath(); ctx.ellipse(320, 260, 190, 34, 0, 0, Math.PI * 2); ctx.ellipse(660, 268, 170, 30, 0, 0, Math.PI * 2); ctx.fill();
    } else if (roomId === 'slide_2') {
      for (const bx of [320, 640]) {
        ctx.fillStyle = '#291f38';
        ctx.fillRect(bx - 26, 48, 52, 74);
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.arc(bx, 78, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(bx - 4.5, 76, 2.8, 0, Math.PI * 2); ctx.arc(bx + 4.5, 76, 2.8, 0, Math.PI * 2); ctx.fill();
      }
    } else if (roomId === 'slide_3') {
      const slG = ctx.createRadialGradient(270, 355, 8, 270, 355, 72);
      slG.addColorStop(0, 'rgba(74, 222, 128, 0.45)'); slG.addColorStop(1, 'rgba(22, 163, 74, 0.05)');
      ctx.fillStyle = slG;
      ctx.beginPath(); ctx.ellipse(270, 355, 72, 16, 0, 0, Math.PI * 2); ctx.ellipse(610, 340, 82, 18, 0, 0, Math.PI * 2); ctx.fill();
    } else if (isBoss) {
      const bG = ctx.createLinearGradient(330, 86, 630, 120);
      bG.addColorStop(0, '#facc15'); bG.addColorStop(1, '#d97706');
      ctx.fillStyle = bG;
      roundRect(ctx, 330, 86, 300, 34, 8); ctx.fill();
      ctx.fillStyle = '#7f1d1d';
      ctx.font = 'bold 16px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('★ THE SLIDE BOSS ARENA ★', 480, 109);

      // Golden Warp Portal to The Savannah (appears after Slide Boss & Giant Bunny taunt!)
      if (state.flags.slideBossDefeated && state.flags.savannahOpen) {
        const pulse = 0.9 + Math.sin(time * 5) * 0.1;
        const pg = ctx.createRadialGradient(740, 232, 6, 740, 232, 52 * pulse);
        pg.addColorStop(0, '#fffbeb');
        pg.addColorStop(0.35, 'rgba(245, 158, 11, 0.88)');
        pg.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(740, 232, 52 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px Trebuchet MS';
        ctx.fillText('WARP TO', 740, 174);
        ctx.fillText('THE SAVANNAH', 740, 188);
      }
    }

    const flG = ctx.createLinearGradient(0, 272, 0, 420);
    flG.addColorStop(0, isBoss ? '#4c1d30' : '#3d2847');
    flG.addColorStop(1, '#1d1226');
    ctx.fillStyle = flG;
    ctx.fillRect(0, 272, 960, 148);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 270, 960, 8);

    // Doors
    drawPaintedArchway(ctx, 895, 280, 108, 122, {
      type: 'dark',
      label: roomId === 'slide_1' ? 'PLAYGROUND ->' : 'BACK ->',
      labelColor: '#fde68a',
      labelBorder: '#f59e0b'
    });

    if (!isBoss) {
      const cleared = state.dungeonCleared && state.dungeonCleared[roomId];
      drawPaintedArchway(ctx, 68, 280, 108, 122, {
        type: cleared ? 'dark' : 'sealed',
        glowColor: cleared ? 'rgba(250, 204, 21, 0.22)' : null,
        label: !cleared ? 'CLEAR ROOM!' : (roomId === 'slide_1' ? '<- SKELETONS' : roomId === 'slide_2' ? '<- SLIME BOSSES' : '<- SLIDE BOSS'),
        labelColor: cleared ? '#86efac' : '#fda4af',
        labelBorder: cleared ? '#22c55e' : '#eab308'
      });
    }

    if (roomId === 'slide_3' && state.dungeonCleared.slide_3) {
      drawTreasureChest(ctx, 460, 326, state.flags.openedSlideChest, time);
    }
    drawDustMotes(ctx, time, 14, 'rgba(254, 240, 138, 0.32)', 390);
    drawCinematicVignette(ctx, 0.3);
  }

  // ==================== HYPER-REALISTIC AFRICAN SAVANNAH ====================
  function drawSavannahRoom(ctx, state, time) {
    const savDn = drawDayNightBg(ctx, 'bg_savannah', 'bg_savannah_night', state, time, {
      outdoor: true,
      starMaxY: 165,
      fireflies: 10
    });
    if (savDn) {
      drawPaintedSignpost(ctx, 88, 342, 'PLAYGROUND', { dir: -1, scale: 1.0, fontSize: 9.2 });
      drawPaintedSignpost(ctx, 874, 338, 'VILLAGE', { dir: 1, scale: 1.0, fontSize: 10.5, labelColor: '#fef08a' });
      drawDustMotes(ctx, time, 22, savDn.nf > 0.5 ? 'rgba(199, 210, 254, 0.42)' : 'rgba(255, 232, 175, 0.52)', 380);
      drawCinematicVignette(ctx, savDn.nf > 0.5 ? 0.26 : 0.16);
      return;
    }

    // Warm Golden-Hour Equatorial Sky
    const sky = ctx.createLinearGradient(0, 0, 0, 265);
    sky.addColorStop(0, '#2d5c8f');
    sky.addColorStop(0.38, '#7aa0b8');
    sky.addColorStop(0.74, '#f0b875');
    sky.addColorStop(1, '#fde3a7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 420);

    // Blazing Low Golden Sun + Atmospheric Haze
    const sunG = ctx.createRadialGradient(730, 138, 12, 730, 138, 190);
    sunG.addColorStop(0, '#fffef2');
    sunG.addColorStop(0.18, 'rgba(255, 224, 130, 0.92)');
    sunG.addColorStop(0.5, 'rgba(245, 158, 11, 0.25)');
    sunG.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = sunG;
    ctx.beginPath(); ctx.arc(730, 138, 190, 0, Math.PI * 2); ctx.fill();

    // Distant Flat-Topped Sandstone Mesas & Kilimanjaro Peak
    const mtG = ctx.createLinearGradient(0, 145, 0, 255);
    mtG.addColorStop(0, '#8d6c75');
    mtG.addColorStop(1, '#cfa17a');
    ctx.fillStyle = mtG;
    ctx.beginPath();
    ctx.moveTo(0, 252);
    ctx.lineTo(120, 212); ctx.lineTo(245, 210); ctx.lineTo(295, 236);
    ctx.lineTo(445, 174); ctx.lineTo(540, 174); ctx.lineTo(615, 228);
    ctx.lineTo(790, 205); ctx.lineTo(960, 228); ctx.lineTo(960, 275); ctx.lineTo(0, 275);
    ctx.closePath();
    ctx.fill();
    // Sunlit snow-dusted high ridge highlight
    ctx.fillStyle = 'rgba(255, 245, 230, 0.35)';
    ctx.beginPath();
    ctx.moveTo(445, 174); ctx.lineTo(540, 174); ctx.lineTo(560, 188); ctx.lineTo(430, 188);
    ctx.closePath(); ctx.fill();

    // Rolling Golden Savannah Plains
    const plainG = ctx.createLinearGradient(0, 225, 0, 290);
    plainG.addColorStop(0, '#c29246');
    plainG.addColorStop(1, '#9c6e2d');
    ctx.fillStyle = plainG;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.quadraticCurveTo(260, 222, 520, 246);
    ctx.quadraticCurveTo(780, 220, 960, 248);
    ctx.lineTo(960, 420); ctx.lineTo(0, 420);
    ctx.closePath(); ctx.fill();

    // Distant Acacia Silhouettes & Grazing Horizon
    drawAcaciaTree(ctx, 210, 248, { scale: 0.45, time, isBg: true });
    drawAcaciaTree(ctx, 410, 246, { scale: 0.42, time, isBg: true });
    drawAcaciaTree(ctx, 645, 242, { scale: 0.48, time, isBg: true });

    // Distant Village Thatched Roofs peeking on the far right horizon!
    ctx.save();
    for (const [hx, hy, hs] of [[848, 252, 0.62], [898, 258, 0.72]]) {
      ctx.fillStyle = '#a87c54';
      ctx.fillRect(hx - 20 * hs, hy - 22 * hs, 40 * hs, 24 * hs);
      ctx.fillStyle = '#7c5329';
      ctx.beginPath();
      ctx.moveTo(hx - 28 * hs, hy - 20 * hs);
      ctx.lineTo(hx, hy - 44 * hs);
      ctx.lineTo(hx + 28 * hs, hy - 20 * hs);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // Warm Sun-Baked Foreground Grassland
    const fgG = ctx.createLinearGradient(0, 266, 0, 420);
    fgG.addColorStop(0, '#b8863b');
    fgG.addColorStop(0.5, '#9e6d2c');
    fgG.addColorStop(1, '#6e471a');
    ctx.fillStyle = fgG;
    ctx.fillRect(0, 268, 960, 152);

    // Natural Organic Savannah Watering Hole with Sky Reflection, Mud Bank & Reeds!
    ctx.save();
    // Damp earthen shoreline mud bank
    ctx.fillStyle = '#6e4c29';
    ctx.beginPath();
    ctx.moveTo(352, 308);
    ctx.bezierCurveTo(374, 282, 470, 274, 562, 286);
    ctx.bezierCurveTo(632, 294, 626, 326, 548, 334);
    ctx.bezierCurveTo(458, 342, 356, 330, 352, 308);
    ctx.closePath(); ctx.fill();
    // Golden-hour reflected water surface
    const wG = ctx.createLinearGradient(485, 282, 485, 330);
    wG.addColorStop(0, '#7898b0');
    wG.addColorStop(0.45, '#d9b57e');
    wG.addColorStop(0.8, '#527082');
    wG.addColorStop(1, '#3b4a4d');
    ctx.fillStyle = wG;
    ctx.beginPath();
    ctx.moveTo(364, 308);
    ctx.bezierCurveTo(384, 286, 472, 280, 556, 290);
    ctx.bezierCurveTo(616, 296, 612, 322, 542, 328);
    ctx.bezierCurveTo(460, 334, 368, 324, 364, 308);
    ctx.closePath(); ctx.fill();
    // Warm sun-glint reflection shimmering across ripples
    const glG = ctx.createRadialGradient(545, 304, 4, 545, 304, 56);
    glG.addColorStop(0, 'rgba(255, 248, 215, 0.78)');
    glG.addColorStop(0.55, 'rgba(253, 224, 130, 0.28)');
    glG.addColorStop(1, 'rgba(253, 224, 130, 0)');
    ctx.fillStyle = glG;
    ctx.beginPath(); ctx.ellipse(545, 305, 56, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 250, 225, 0.45)';
    ctx.lineWidth = 1.2;
    const rip = Math.sin(time * 2.4) * 5;
    for (const [rx, ry, rw] of [[440, 304, 34], [525, 310, 42], [485, 297, 28]]) {
      ctx.beginPath();
      ctx.moveTo(rx - rw + rip, ry); ctx.lineTo(rx + rw + rip, ry);
      ctx.stroke();
    }
    // Shoreline cattail reeds & marsh grasses
    ctx.strokeStyle = '#4f6327';
    ctx.lineWidth = 1.8;
    for (const [rx, ry] of [[364, 304], [374, 296], [386, 292], [596, 298], [608, 305]]) {
      const sway = Math.sin(time * 2.5 + rx) * 3;
      ctx.beginPath();
      ctx.moveTo(rx, ry + 4); ctx.quadraticCurveTo(rx + sway * 0.5, ry - 12, rx + sway, ry - 26);
      ctx.stroke();
      ctx.fillStyle = '#5c3416';
      ctx.beginPath(); ctx.ellipse(rx + sway, ry - 20, 2.2, 5.5, 0.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Red-Ochre Dirt Safari Footpath
    const pathG = ctx.createLinearGradient(0, 345, 0, 412);
    pathG.addColorStop(0, '#d69d63');
    pathG.addColorStop(1, '#9c6234');
    ctx.fillStyle = pathG;
    ctx.beginPath();
    ctx.moveTo(0, 352);
    ctx.quadraticCurveTo(260, 372, 480, 360);
    ctx.quadraticCurveTo(730, 348, 960, 336);
    ctx.lineTo(960, 392);
    ctx.quadraticCurveTo(720, 408, 460, 412);
    ctx.quadraticCurveTo(220, 414, 0, 396);
    ctx.closePath(); ctx.fill();

    // Wind-rippled Golden Savannah Tall Grass Blades
    ctx.save();
    for (let gx = 20; gx < 945; gx += 26) {
      if (gx > 355 && gx < 615) continue;
      const gy = 330 + Math.sin(gx * 0.08) * 14;
      const bend = Math.sin(time * 2.8 + gx * 0.04) * 5;
      ctx.strokeStyle = gx % 52 === 20 ? '#d9a441' : '#855c1f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + bend * 0.5, gy - 12, gx - 4 + bend, gy - 22);
      ctx.moveTo(gx + 4, gy); ctx.quadraticCurveTo(gx + 5 + bend * 0.5, gy - 14, gx + 7 + bend, gy - 25);
      ctx.stroke();
    }
    ctx.restore();

    // Iconic Foreground Umbrella Acacia Trees
    drawAcaciaTree(ctx, 185, 326, { scale: 0.96, time });
    drawAcaciaTree(ctx, 735, 316, { scale: 0.92, time });

    // Weathered Safari Trail Signs
    const drawSavSign = (sx, sy, label, dir) => {
      ctx.save();
      drawSoftShadow(ctx, sx, sy + 2, 18, 5, 0.3);
      ctx.fillStyle = '#4a2c16';
      ctx.fillRect(sx - 4, sy - 48, 8, 48);
      ctx.fillStyle = '#d4a36a';
      ctx.strokeStyle = '#3b210e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (dir < 0) {
        ctx.moveTo(sx + 44, sy - 48); ctx.lineTo(sx - 30, sy - 48); ctx.lineTo(sx - 44, sy - 37);
        ctx.lineTo(sx - 30, sy - 26); ctx.lineTo(sx + 44, sy - 26);
      } else {
        ctx.moveTo(sx - 44, sy - 48); ctx.lineTo(sx + 30, sy - 48); ctx.lineTo(sx + 44, sy - 37);
        ctx.lineTo(sx + 30, sy - 26); ctx.lineTo(sx - 44, sy - 26);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#291406';
      ctx.font = 'bold 10px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText(label, sx, sy - 33);
      ctx.restore();
    };
    drawSavSign(88, 336, 'PLAYGROUND', -1);
    drawSavSign(874, 332, 'VILLAGE', 1);

    drawDustMotes(ctx, time, 26, 'rgba(255, 232, 175, 0.55)', 380);
    drawCinematicVignette(ctx, 0.22);
  }

  // ==================== HYPER-REALISTIC SAVANNAH VILLAGE (WITH BED & SECRET OPENING!) ====================
  function drawSavannahVillageRoom(ctx, state, time) {
    const sleeping = state.mode === 'sleep_cutscene';
    const vilDn = drawDayNightBg(ctx, 'bg_savannah_village', 'bg_savannah_village_night', state, time, {
      outdoor: true,
      starMaxY: 150,
      fireflies: 8,
      forceNight: sleeping ? 0.96 : 0,
      warmLights: [
        { x: 368, y: 292, r: 82 },
        { x: 92, y: 222, r: 54 },
        { x: 584, y: 230, r: 48 },
        { x: 878, y: 256, r: 58 }
      ]
    });
    if (vilDn) {
      if (sleeping) {
        ctx.fillStyle = 'rgba(10, 14, 38, 0.25)';
        ctx.fillRect(0, 0, 960, 420);
      }

      // Realistic Village Elder standing near the campfire
      ctx.save();
      const ex = 342, ey = 314;
      drawSoftShadow(ctx, ex, ey + 3, 24, 7, 0.38);
      const elderSprite = getSprite('sprite_elder');
      if (elderSprite) {
        const eh = 112;
        const ew = eh * (elderSprite.naturalWidth / Math.max(1, elderSprite.naturalHeight));
        const bob = Math.sin(time * 2.2) * 1.2;
        ctx.drawImage(elderSprite, ex - ew * 0.5, ey - eh + 3 + bob, ew, eh);
      } else {
        const robeG = ctx.createLinearGradient(ex - 16, ey - 68, ex + 16, ey);
        robeG.addColorStop(0, '#1e3a8a'); robeG.addColorStop(0.55, '#1d4ed8'); robeG.addColorStop(1, '#0f172a');
        ctx.fillStyle = robeG;
        ctx.beginPath(); ctx.moveTo(ex - 13, ey - 64); ctx.lineTo(ex + 13, ey - 64); ctx.lineTo(ex + 19, ey); ctx.lineTo(ex - 19, ey); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f59e0b'; ctx.fillRect(ex - 14, ey - 58, 28, 8);
        const eSkin = ctx.createRadialGradient(ex + 2, ey - 80, 2, ex, ey - 77, 15);
        eSkin.addColorStop(0, '#9a5b3c'); eSkin.addColorStop(1, '#4a2511');
        ctx.fillStyle = eSkin; ctx.beginPath(); ctx.arc(ex, ey - 78, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.ellipse(ex + 2, ey - 68, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b45309'; roundRect(ctx, ex - 12, ey - 94, 24, 10, 4); ctx.fill();
        ctx.strokeStyle = '#5c3a21'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(ex + 21, ey); ctx.lineTo(ex + 24, ey - 84); ctx.stroke();
      }
      ctx.restore();

      // Village Bed badge & sleeping animation over the painted canopy bed on the right!
      const bX = 835, bY = 278;
      if (sleeping) {
        ctx.fillStyle = '#fde68a'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
        ctx.font = 'bold 18px Trebuchet MS'; ctx.textAlign = 'center';
        const zFloat = (time * 18) % 28;
        ctx.strokeText('Zzz...', bX + Math.sin(time * 4) * 5, bY - 40 - zFloat);
        ctx.fillText('Zzz...', bX + Math.sin(time * 4) * 5, bY - 40 - zFloat);
      } else if (!state.flags.savannahSecretOpen) {
        ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#291406'; ctx.lineWidth = 3;
        ctx.font = 'bold 12px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('VILLAGE BED (SLEEP!)', bX, bY - 68 + Math.sin(time * 4) * 2);
        ctx.fillText('VILLAGE BED (SLEEP!)', bX, bY - 68 + Math.sin(time * 4) * 2);
      }

      // Hand-Painted Carved Sandstone Secret Dungeon Stairs (appears after sleeping in the bed!)
      if (state.flags.savannahSecretOpen) {
        ctx.save();
        const ox = 665, oy = 334;
        const pulse = 0.88 + Math.sin(time * 5) * 0.12;
        const og = ctx.createRadialGradient(ox, oy - 4, 8, ox, oy - 4, 68 * pulse);
        og.addColorStop(0, 'rgba(254, 240, 138, 0.85)'); og.addColorStop(0.45, 'rgba(245, 158, 11, 0.45)'); og.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = og; ctx.beginPath(); ctx.arc(ox, oy - 4, 68 * pulse, 0, Math.PI * 2); ctx.fill();
        const stairsSprite = getSprite('sprite_secret_stairs');
        if (stairsSprite) {
          const sw = 108;
          const sh = sw * (stairsSprite.naturalHeight / Math.max(1, stairsSprite.naturalWidth));
          ctx.drawImage(stairsSprite, ox - sw * 0.5, oy - sh * 0.62, sw, sh);
        } else {
          ctx.fillStyle = '#473626'; roundRect(ctx, ox - 46, oy - 24, 92, 42, 8); ctx.fill();
          ctx.fillStyle = '#0d0705'; roundRect(ctx, ox - 38, oy - 18, 76, 30, 5); ctx.fill();
        }
        ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#1c100a'; ctx.lineWidth = 3;
        ctx.font = 'bold 12px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('SECRET DUNGEON!', ox, oy - 56);
        ctx.fillText('SECRET DUNGEON!', ox, oy - 56);
        ctx.restore();
      }

      // FINAL SECRET EVIL BUNNY LAIR STAIRS DIRECTLY BELOW THE SAVANNAH VILLAGE BED!
      ctx.save();
      const bx = 820, by = 330;
      if (state.flags.dragonBossDefeated) {
        const pulse = 0.85 + Math.sin(time * 5.8) * 0.15;
        const eg = ctx.createRadialGradient(bx, by - 4, 8, bx, by - 4, 70 * pulse);
        eg.addColorStop(0, 'rgba(251, 113, 133, 0.88)');
        eg.addColorStop(0.45, 'rgba(147, 51, 234, 0.55)');
        eg.addColorStop(1, 'rgba(147, 51, 234, 0)');
        ctx.fillStyle = eg;
        ctx.beginPath(); ctx.arc(bx, by - 4, 70 * pulse, 0, Math.PI * 2); ctx.fill();

        const evilStairs = getSprite('sprite_evil_stairs');
        if (evilStairs) {
          const ew = 114;
          const eh = ew * (evilStairs.naturalHeight / Math.max(1, evilStairs.naturalWidth));
          ctx.drawImage(evilStairs, bx - ew * 0.5, by - eh * 0.58, ew, eh);
        } else {
          ctx.fillStyle = '#3b0764';
          roundRect(ctx, bx - 50, by - 20, 100, 36, 8); ctx.fill();
        }
        ctx.fillStyle = '#fda4af'; ctx.strokeStyle = '#1c0524'; ctx.lineWidth = 3;
        ctx.font = 'bold 11px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('EVIL BUNNY LAIR (BELOW BED)!', bx, by - 46 + Math.sin(time * 5) * 2);
        ctx.fillText('EVIL BUNNY LAIR (BELOW BED)!', bx, by - 46 + Math.sin(time * 5) * 2);
      } else {
        // Subtle sealed stone & iron floor hatch tucked right below the bed until Workbench Dragon is defeated
        ctx.fillStyle = 'rgba(28, 16, 36, 0.86)';
        roundRect(ctx, bx - 38, by - 10, 76, 22, 5); ctx.fill();
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 8.5px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.fillText('SEALED HATCH', bx, by + 4);
      }
      ctx.restore();

      // Left Exit Sign back to Savannah Plains
      drawPaintedSignpost(ctx, 64, 344, 'SAVANNAH', { dir: -1, scale: 0.96, fontSize: 9.8 });

      drawDustMotes(ctx, time, 18, sleeping ? 'rgba(255, 240, 180, 0.35)' : 'rgba(255, 224, 150, 0.5)', 380);
      drawCinematicVignette(ctx, sleeping ? 0.34 : 0.16);
      return;
    }

    // Warm Amber Sunset Sky (dims into starry twilight during Sleep Cutscene!)
    const sky = ctx.createLinearGradient(0, 0, 0, 260);
    if (sleeping) {
      sky.addColorStop(0, '#0f172a');
      sky.addColorStop(0.55, '#312e81');
      sky.addColorStop(1, '#7c2d12');
    } else {
      sky.addColorStop(0, '#3a6291');
      sky.addColorStop(0.45, '#d98a5b');
      sky.addColorStop(1, '#fbd38d');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 420);

    if (sleeping) {
      for (let i = 0; i < 32; i++) {
        const sx = (i * 137) % 940 + 10;
        const sy = (i * 53) % 150 + 12;
        ctx.fillStyle = `rgba(255, 253, 235, ${0.4 + Math.abs(Math.sin(time * 3 + i)) * 0.6})`;
        ctx.beginPath(); ctx.arc(sx, sy, 1.4 + (i % 2) * 0.7, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Distant Warm Savannah Ridge & Background Acacias
    ctx.fillStyle = sleeping ? '#3b242a' : '#b57b52';
    ctx.beginPath();
    ctx.moveTo(0, 250); ctx.quadraticCurveTo(320, 206, 640, 238); ctx.quadraticCurveTo(820, 218, 960, 240);
    ctx.lineTo(960, 420); ctx.lineTo(0, 420); ctx.closePath(); ctx.fill();
    drawAcaciaTree(ctx, 130, 256, { scale: 0.62, time, isBg: true });
    drawAcaciaTree(ctx, 845, 254, { scale: 0.65, time, isBg: true });

    // Packed Terracotta Village Plaza Ground
    const grG = ctx.createLinearGradient(0, 266, 0, 420);
    grG.addColorStop(0, sleeping ? '#573623' : '#b87d4b');
    grG.addColorStop(0.6, sleeping ? '#422618' : '#965f36');
    grG.addColorStop(1, sleeping ? '#26140c' : '#6b4021');
    ctx.fillStyle = grG;
    ctx.fillRect(0, 266, 960, 154);

    // Helper: Realistic Round Mud-Plaster Thatched Hut
    const drawHut = (hx, hy, s) => {
      ctx.save();
      drawSoftShadow(ctx, hx, hy + 5, 76 * s, 14 * s, 0.36);
      const wallG = ctx.createLinearGradient(hx - 62 * s, hy - 86 * s, hx + 62 * s, hy);
      wallG.addColorStop(0, '#c28b5e');
      wallG.addColorStop(0.55, '#e0b082');
      wallG.addColorStop(1, '#8c5a35');
      ctx.fillStyle = wallG;
      ctx.fillRect(hx - 58 * s, hy - 84 * s, 116 * s, 84 * s);
      // Decorative terracotta geometric band
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(hx - 58 * s, hy - 22 * s, 116 * s, 8 * s);
      // Arched dark doorway
      ctx.fillStyle = '#1c100a';
      ctx.beginPath();
      ctx.ellipse(hx, hy - 24 * s, 18 * s, 32 * s, 0, Math.PI, 0);
      ctx.lineTo(hx + 18 * s, hy); ctx.lineTo(hx - 18 * s, hy); ctx.closePath(); ctx.fill();
      // Layered Conical Thatched Roof with realistic grass-reed striations
      const roofG = ctx.createLinearGradient(hx, hy - 156 * s, hx, hy - 72 * s);
      roofG.addColorStop(0, '#d4a353');
      roofG.addColorStop(0.6, '#9c6b27');
      roofG.addColorStop(1, '#5c3b12');
      ctx.fillStyle = roofG;
      ctx.beginPath();
      ctx.moveTo(hx - 78 * s, hy - 76 * s);
      ctx.quadraticCurveTo(hx - 28 * s, hy - 134 * s, hx, hy - 158 * s);
      ctx.quadraticCurveTo(hx + 28 * s, hy - 134 * s, hx + 78 * s, hy - 76 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(60, 36, 10, 0.38)';
      ctx.lineWidth = 1.2;
      for (let ri = -6; ri <= 6; ri++) {
        ctx.beginPath();
        ctx.moveTo(hx, hy - 155 * s);
        ctx.lineTo(hx + ri * 12 * s, hy - 76 * s);
        ctx.stroke();
      }
      ctx.restore();
    };

    drawHut(218, 294, 0.96);
    drawHut(812, 296, 0.92);

    // Painted Clay Amphorae & Woven Baskets
    for (const [px, py] of [[146, 300], [164, 304], [744, 300]]) {
      const potG = ctx.createRadialGradient(px - 3, py - 12, 2, px, py - 8, 12);
      potG.addColorStop(0, '#e07a5f'); potG.addColorStop(1, '#7c2d12');
      ctx.fillStyle = potG;
      ctx.beginPath(); ctx.ellipse(px, py - 8, 9.5, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(px - 5, py - 22, 10, 5);
    }

    // ==================== COZY OPEN-AIR VILLAGE SLEEPING PAVILION & BED! ====================
    ctx.save();
    const bX = 588, bY = 304;
    // Timber canopy posts & woven thatch awning overhead
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(bX - 74, bY - 126, 9, 126);
    ctx.fillRect(bX + 65, bY - 126, 9, 126);
    const awnG = ctx.createLinearGradient(bX, bY - 156, bX, bY - 114);
    awnG.addColorStop(0, '#d4a353'); awnG.addColorStop(1, '#7c5321');
    ctx.fillStyle = awnG;
    ctx.beginPath();
    ctx.moveTo(bX - 88, bY - 118); ctx.lineTo(bX, bY - 158); ctx.lineTo(bX + 88, bY - 118);
    ctx.closePath(); ctx.fill();

    // Carved Acacia Wooden Bed Frame + Woven Savannah Blanket + Pillow!
    drawSoftShadow(ctx, bX, bY + 6, 66, 12, 0.38);
    ctx.fillStyle = '#6b3e1f';
    roundRect(ctx, bX - 58, bY - 46, 11, 50, 3); ctx.fill(); // headboard post
    roundRect(ctx, bX + 47, bY - 34, 10, 38, 3); ctx.fill(); // footboard post
    ctx.fillStyle = '#8c552b';
    roundRect(ctx, bX - 52, bY - 22, 104, 16, 4); ctx.fill();
    // Soft white linen mattress
    ctx.fillStyle = '#fef9c3';
    roundRect(ctx, bX - 48, bY - 34, 96, 16, 5); ctx.fill();
    // Plump pillow
    const pilG = ctx.createRadialGradient(bX - 34, bY - 36, 2, bX - 32, bY - 33, 18);
    pilG.addColorStop(0, '#ffffff'); pilG.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = pilG;
    ctx.beginPath(); ctx.ellipse(bX - 30, bY - 33, 17, 9, -0.1, 0, Math.PI * 2); ctx.fill();
    // Colorful Terracotta & Gold Woven Savannah Quilt
    const qG = ctx.createLinearGradient(bX - 18, bY - 36, bX + 48, bY - 12);
    qG.addColorStop(0, '#dc2626'); qG.addColorStop(0.5, '#d97706'); qG.addColorStop(1, '#991b1b');
    ctx.fillStyle = qG;
    roundRect(ctx, bX - 18, bY - 35, 68, 22, 6); ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bX - 12, bY - 24); ctx.lineTo(bX + 44, bY - 24);
    ctx.stroke();

    // If currently in Sleep Cutscene, draw the grownup peacefully sleeping tucked into the bed!
    if (sleeping) {
      ctx.fillStyle = '#f2bfa4';
      ctx.beginPath(); ctx.arc(bX - 28, bY - 36, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3b211a';
      ctx.beginPath(); ctx.arc(bX - 32, bY - 40, 10, Math.PI * 0.8, Math.PI * 2.05); ctx.fill();
      ctx.strokeStyle = '#241411'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(bX - 24, bY - 35, 3, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 16px Trebuchet MS';
      ctx.textAlign = 'center';
      const zFloat = (time * 18) % 28;
      ctx.fillText('Zzz...', bX - 22 + Math.sin(time * 4) * 5, bY - 56 - zFloat);
    }

    if (!state.flags.savannahSecretOpen) {
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#291406';
      ctx.lineWidth = 3;
      ctx.font = 'bold 11px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.strokeText('VILLAGE BED (SLEEP!)', bX, bY - 102 + Math.sin(time * 4) * 2);
      ctx.fillText('VILLAGE BED (SLEEP!)', bX, bY - 102 + Math.sin(time * 4) * 2);
    }
    ctx.restore();

    // ==================== VILLAGE ELDER (FRIENDLY GUIDE & HEALER) ====================
    ctx.save();
    const ex = 342, ey = 308;
    drawSoftShadow(ctx, ex, ey + 3, 20, 6, 0.34);
    // Woven indigo & ochre robe
    const robeG = ctx.createLinearGradient(ex - 16, ey - 68, ex + 16, ey);
    robeG.addColorStop(0, '#1e3a8a'); robeG.addColorStop(0.55, '#1d4ed8'); robeG.addColorStop(1, '#0f172a');
    ctx.fillStyle = robeG;
    ctx.beginPath();
    ctx.moveTo(ex - 13, ey - 64); ctx.lineTo(ex + 13, ey - 64); ctx.lineTo(ex + 19, ey); ctx.lineTo(ex - 19, ey);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(ex - 14, ey - 58, 28, 8);
    // Elder head, silver beard & woven cap
    const eSkin = ctx.createRadialGradient(ex + 2, ey - 80, 2, ex, ey - 77, 15);
    eSkin.addColorStop(0, '#9a5b3c'); eSkin.addColorStop(1, '#4a2511');
    ctx.fillStyle = eSkin;
    ctx.beginPath(); ctx.arc(ex, ey - 78, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.ellipse(ex + 2, ey - 68, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b45309';
    roundRect(ctx, ex - 12, ey - 94, 24, 10, 4); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex + 4, ey - 80, 2, 0, Math.PI * 2); ctx.arc(ex - 3, ey - 80, 2, 0, Math.PI * 2); ctx.fill();
    // Carved wooden walking staff
    ctx.strokeStyle = '#5c3a21'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(ex + 21, ey); ctx.lineTo(ex + 24, ey - 84); ctx.stroke();
    ctx.restore();

    // ==================== CRACKLING VILLAGE CAMPFIRE ====================
    ctx.save();
    const fx = 426, fy = 324;
    const fFlick = Math.sin(time * 22) * 3;
    const fGlow = ctx.createRadialGradient(fx, fy - 12, 4, fx, fy - 12, 92 + fFlick);
    fGlow.addColorStop(0, 'rgba(255, 200, 75, 0.55)');
    fGlow.addColorStop(0.45, 'rgba(234, 88, 12, 0.22)');
    fGlow.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = fGlow;
    ctx.beginPath(); ctx.arc(fx, fy - 12, 95, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#475569';
    for (let si = 0; si < 6; si++) {
      const a = (si * Math.PI) / 3;
      ctx.beginPath(); ctx.ellipse(fx + Math.cos(a) * 16, fy + Math.sin(a) * 6, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ea580c';
    ctx.beginPath(); ctx.moveTo(fx - 12, fy); ctx.quadraticCurveTo(fx - 4, fy - 30 - fFlick, fx + 2, fy - 24); ctx.quadraticCurveTo(fx + 10, fy - 34 + fFlick, fx + 12, fy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.ellipse(fx, fy - 10, 6, 11 + fFlick * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // ==================== SECRET DUNGEON OPENING (TRIGGERED BY SLEEPING IN BED!) ====================
    if (state.flags.savannahSecretOpen) {
      ctx.save();
      const ox = 716, oy = 336;
      const pulse = 0.88 + Math.sin(time * 5) * 0.12;
      // Glowing golden underground temple light pouring out of the secret staircase!
      const og = ctx.createRadialGradient(ox, oy - 4, 6, ox, oy - 4, 62 * pulse);
      og.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
      og.addColorStop(0.45, 'rgba(245, 158, 11, 0.52)');
      og.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(ox, oy - 4, 62 * pulse, 0, Math.PI * 2); ctx.fill();

      // Cracked sandstone trapdoor rim & descending stone steps
      ctx.fillStyle = '#473626';
      roundRect(ctx, ox - 46, oy - 24, 92, 42, 8); ctx.fill();
      ctx.fillStyle = '#0d0705';
      roundRect(ctx, ox - 38, oy - 18, 76, 30, 5); ctx.fill();
      // Descending lit sandstone steps
      for (let st = 0; st < 4; st++) {
        ctx.fillStyle = st % 2 === 0 ? '#b47b44' : '#8c5a2b';
        ctx.fillRect(ox - 34 + st * 4, oy - 14 + st * 6, 68 - st * 8, 4.5);
      }
      // Pushed-aside ancient stone cover slab
      ctx.fillStyle = '#785d45';
      roundRect(ctx, ox + 36, oy - 36, 30, 16, 4); ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#1c100a';
      ctx.lineWidth = 3;
      ctx.font = 'bold 12px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.strokeText('SECRET DUNGEON!', ox, oy - 34);
      ctx.fillText('SECRET DUNGEON!', ox, oy - 34);
      ctx.restore();
    }

    // Left Exit Sign back to Savannah Plains
    ctx.fillStyle = '#4a2c16';
    ctx.fillRect(54, 290, 8, 48);
    ctx.fillStyle = '#d4a36a';
    roundRect(ctx, 18, 292, 82, 22, 4); ctx.fill();
    ctx.fillStyle = '#291406';
    ctx.font = 'bold 10px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('<- SAVANNAH', 59, 307);

    drawDustMotes(ctx, time, 20, sleeping ? 'rgba(255, 240, 180, 0.35)' : 'rgba(255, 224, 150, 0.5)', 380);
    drawCinematicVignette(ctx, sleeping ? 0.42 : 0.22);
  }

  // ==================== REALISTIC SAVANNAH SANDSTONE TEMPLE DUNGEON ====================
  function drawSavannahDungeonRoom(ctx, state, time) {
    const roomId = state.room;
    const isBoss = roomId === 'savannah_3';
    const isFox = roomId === 'savannah_fox';

    const bg = ctx.createLinearGradient(0, 0, 0, 420);
    if (isFox) {
      bg.addColorStop(0, '#0f2236');
      bg.addColorStop(0.55, '#1e3a5f');
      bg.addColorStop(1, '#152538');
    } else {
      bg.addColorStop(0, isBoss ? '#29140a' : '#24160e');
      bg.addColorStop(0.55, isBoss ? '#592d14' : '#4a2e19');
      bg.addColorStop(1, '#26150b');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 960, 420);

    // Carved Sandstone (or Frost-Crusted Sandstone in Arctic Fox Chamber!) Temple Blocks
    for (let by = 18; by < 274; by += 36) {
      for (let bx = (by % 72 === 18 ? 0 : -34); bx < 960; bx += 76) {
        const s = ((bx * 11 + by * 5) % 20) - 10;
        ctx.fillStyle = isFox
          ? `rgb(${48 + s}, ${78 + Math.floor(s * 0.8)}, ${112 + Math.floor(s * 0.8)})`
          : `rgb(${112 + s}, ${72 + Math.floor(s * 0.7)}, ${42 + Math.floor(s * 0.5)})`;
        ctx.fillRect(bx + 2, by + 2, 72, 32);
        ctx.strokeStyle = isFox ? 'rgba(186, 230, 253, 0.14)' : 'rgba(255, 232, 180, 0.08)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 2, by + 2, 72, 32);
      }
    }

    // Hanging Crystalline Icicles & Frost Mist in Arctic Fox Chamber!
    if (isFox) {
      for (let ix = 90; ix <= 870; ix += 78) {
        const ih = 28 + ((ix * 7) % 34);
        const ig = ctx.createLinearGradient(ix, 0, ix, ih);
        ig.addColorStop(0, '#e0f2fe');
        ig.addColorStop(0.6, '#7dd3fc');
        ig.addColorStop(1, 'rgba(56, 189, 248, 0.25)');
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.moveTo(ix - 9, 0); ctx.lineTo(ix + 9, 0); ctx.lineTo(ix, ih); ctx.closePath(); ctx.fill();
      }
    }

    // Fluted Sandstone Columns
    for (const cx of [176, 784]) {
      const colG = ctx.createLinearGradient(cx - 24, 0, cx + 24, 0);
      colG.addColorStop(0, '#59361c'); colG.addColorStop(0.45, '#c9935b'); colG.addColorStop(1, '#3d2210');
      ctx.fillStyle = colG;
      ctx.fillRect(cx - 22, 14, 44, 260);
      ctx.fillStyle = '#8c5a2b';
      ctx.fillRect(cx - 28, 258, 56, 16);
    }

    // Slanting Desert Sunbeam from Ceiling Cracks
    const beam = ctx.createLinearGradient(480, 0, 480, 340);
    beam.addColorStop(0, 'rgba(255, 238, 173, 0.25)');
    beam.addColorStop(1, 'rgba(255, 238, 173, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(410, 0); ctx.lineTo(550, 0); ctx.lineTo(660, 340); ctx.lineTo(300, 340); ctx.closePath(); ctx.fill();

    if (isBoss) {
      // Colossal Golden Sun Disc Relief on Sanctum Wall!
      const sg = ctx.createRadialGradient(480, 155, 10, 480, 155, 76);
      sg.addColorStop(0, '#fef08a'); sg.addColorStop(0.6, '#d97706'); sg.addColorStop(1, 'rgba(180, 83, 9, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(480, 155, 76, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#78350f';
      roundRect(ctx, 325, 86, 310, 34, 8); ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 15px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('☀ THE SAVANNAH BOSS SANCTUM ☀', 480, 108);

      // Glowing Emerald Warp Portal to The Forest (appears after Savannah Boss & Evil Bunny taunt!)
      if (state.flags.savannahBossDefeated && state.flags.forestOpen) {
        const pulse = 0.9 + Math.sin(time * 5) * 0.1;
        const pg = ctx.createRadialGradient(740, 232, 6, 740, 232, 52 * pulse);
        pg.addColorStop(0, '#ecfdf5');
        pg.addColorStop(0.38, 'rgba(34, 197, 94, 0.88)');
        pg.addColorStop(1, 'rgba(34, 197, 94, 0)');
        ctx.fillStyle = pg;
        ctx.beginPath(); ctx.arc(740, 232, 52 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#bbf7d0';
        ctx.font = 'bold 11px Trebuchet MS';
        ctx.fillText('WARP TO', 740, 174);
        ctx.fillText('THE FOREST', 740, 188);
      }
    }

    // Flickering Amber Braziers
    for (const bx of [268, 692]) {
      const fl = Math.sin(time * 20 + bx) * 3;
      const g = ctx.createRadialGradient(bx, 180, 4, bx, 180, 82 + fl);
      g.addColorStop(0, 'rgba(255, 210, 80, 0.55)'); g.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, 180, 84, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(bx - 12, 192, 24, 82);
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.ellipse(bx, 182, 12, 16 + fl * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.ellipse(bx, 184, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Sand-dusted Temple Flagstone Floor
    const flG = ctx.createLinearGradient(0, 272, 0, 420);
    flG.addColorStop(0, '#8c5e35'); flG.addColorStop(0.5, '#6e4724'); flG.addColorStop(1, '#3d2410');
    ctx.fillStyle = flG;
    ctx.fillRect(0, 272, 960, 148);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(0, 270, 960, 6);

    // Right Door (Back)
    drawPaintedArchway(ctx, 895, 280, 108, 122, {
      type: 'dark',
      filter: 'sepia(0.35) saturate(1.15)',
      label: roomId === 'savannah_1' ? 'VILLAGE ->' : 'BACK ->',
      labelColor: '#fde68a',
      labelBorder: '#f59e0b'
    });

    // Left Gate (Next Room)
    if (!isBoss) {
      const cleared = state.dungeonCleared && state.dungeonCleared[roomId];
      drawPaintedArchway(ctx, 68, 280, 108, 122, {
        type: cleared ? 'dark' : 'sealed',
        filter: 'sepia(0.35) saturate(1.15)',
        glowColor: cleared ? 'rgba(245, 158, 11, 0.28)' : null,
        label: !cleared
          ? 'CLEAR ROOM!'
          : (roomId === 'savannah_1' ? '<- SCORPIONS' : roomId === 'savannah_2' ? '<- ARCTIC FOXES' : '<- SAVANNAH BOSS'),
        labelColor: cleared ? '#86efac' : '#fda4af',
        labelBorder: cleared ? '#22c55e' : '#d97706'
      });
    }
    drawDustMotes(ctx, time, 22, isFox ? 'rgba(224, 242, 254, 0.58)' : 'rgba(255, 228, 165, 0.42)', 390);
    drawCinematicVignette(ctx, 0.3);
  }

  // ==================== HYPER-REALISTIC DEEP EMERALD FOREST (WITH CHOPPABLE TREE BASE!) ====================
  function drawForestRoom(ctx, state, time) {
    const forDn = drawDayNightBg(ctx, 'bg_forest', 'bg_forest_night', state, time, {
      outdoor: true,
      starMaxY: 110,
      fireflies: 22
    });
    if (forDn) {
      const tx = 708, ty = 310;
      ctx.save();
      if (!state.flags.forestSecretOpen) {
        const glow = 0.78 + Math.sin(time * 5) * 0.22;
        ctx.strokeStyle = `rgba(134, 239, 172, ${glow})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(tx - 46, ty - 14); ctx.lineTo(tx - 16, ty - 44); ctx.lineTo(tx + 14, ty - 28); ctx.lineTo(tx + 46, ty - 48);
        ctx.stroke();
        ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 3;
        ctx.font = 'bold 12px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('CHOP BOTTOM OF TREE!', tx, ty - 68 + Math.sin(time * 4) * 2);
        ctx.fillText('CHOP BOTTOM OF TREE!', tx, ty - 68 + Math.sin(time * 4) * 2);
      } else {
        const pulse = 0.88 + Math.sin(time * 5) * 0.12;
        const dg = ctx.createRadialGradient(tx, ty - 34, 6, tx, ty - 34, 72 * pulse);
        dg.addColorStop(0, 'rgba(187, 247, 208, 0.92)'); dg.addColorStop(0.45, 'rgba(34, 197, 94, 0.55)'); dg.addColorStop(1, 'rgba(34, 197, 94, 0)');
        ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(tx, ty - 34, 72 * pulse, 0, Math.PI * 2); ctx.fill();
        drawPaintedArchway(ctx, tx, ty + 10, 96, 98, {
          type: 'dark',
          glowColor: 'rgba(34, 197, 94, 0.4)',
          label: 'SECRET FOREST DUNGEON!',
          labelColor: '#bbf7d0',
          labelBorder: '#22c55e'
        });
      }
      ctx.restore();

      // Left Exit Sign back to Playground
      drawPaintedSignpost(ctx, 68, 344, 'PLAYGROUND', { dir: -1, scale: 0.96, fontSize: 9.2 });

      drawDustMotes(ctx, time, 20, 'rgba(220, 252, 231, 0.58)', 380);
      drawCinematicVignette(ctx, 0.18);
      return;
    }

    // Filtered Sunlit Woodland Canopy Sky
    const sky = ctx.createLinearGradient(0, 0, 0, 280);
    sky.addColorStop(0, '#133829');
    sky.addColorStop(0.45, '#256041');
    sky.addColorStop(0.85, '#68a678');
    sky.addColorStop(1, '#c4e3b8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 420);

    // Volumetric Forest Sunbeams slanting through canopy
    ctx.save();
    for (let r = 0; r < 4; r++) {
      const rx = 180 + r * 200;
      const beam = ctx.createLinearGradient(rx, 0, rx - 90, 380);
      beam.addColorStop(0, 'rgba(235, 255, 210, 0.18)');
      beam.addColorStop(1, 'rgba(235, 255, 210, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(rx - 20, 0); ctx.lineTo(rx + 42, 0); ctx.lineTo(rx - 30, 380); ctx.lineTo(rx - 115, 380);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // Distant Layered Misty Pine & Oak Silhouettes
    const drawPine = (px, py, s, col) => {
      ctx.fillStyle = '#3b2414';
      ctx.fillRect(px - 6 * s, py - 35 * s, 12 * s, 40 * s);
      ctx.fillStyle = col;
      for (let t = 0; t < 3; t++) {
        ctx.beginPath();
        ctx.moveTo(px, py - (125 - t * 24) * s);
        ctx.lineTo(px - (36 + t * 10) * s, py - (52 - t * 18) * s);
        ctx.lineTo(px + (36 + t * 10) * s, py - (52 - t * 18) * s);
        ctx.closePath(); ctx.fill();
      }
    };
    for (const [px, py, ps, col] of [
      [75, 284, 1.05, '#19452f'], [185, 278, 0.9, '#1f5438'], [305, 282, 0.82, '#245e3f'],
      [445, 276, 0.78, '#205739'], [755, 280, 0.92, '#1d4f34'], [885, 286, 1.12, '#143825']
    ]) {
      drawPine(px, py, ps, col);
    }

    // Lush Mossy Woodland Floor & Packed Earth Path
    const grG = ctx.createLinearGradient(0, 266, 0, 420);
    grG.addColorStop(0, '#366936');
    grG.addColorStop(0.55, '#275229');
    grG.addColorStop(1, '#163318');
    ctx.fillStyle = grG;
    ctx.fillRect(0, 266, 960, 154);

    const pG = ctx.createLinearGradient(0, 336, 0, 412);
    pG.addColorStop(0, '#8c6b48');
    pG.addColorStop(1, '#5e4328');
    ctx.fillStyle = pG;
    ctx.beginPath();
    ctx.moveTo(0, 352);
    ctx.quadraticCurveTo(260, 372, 580, 344);
    ctx.quadraticCurveTo(780, 336, 960, 360);
    ctx.lineTo(960, 405);
    ctx.quadraticCurveTo(560, 414, 0, 396);
    ctx.closePath(); ctx.fill();

    // Forest Ferns & Wild Mushrooms
    for (const [fx, fy] of [[140, 314], [250, 326], [385, 318], [768, 320], [870, 334]]) {
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      for (let a = -0.9; a <= 0.9; a += 0.45) {
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(fx + Math.sin(a) * 16, fy - 14, fx + Math.sin(a) * 26, fy - 4);
        ctx.stroke();
      }
    }

    // ==================== COLOSSAL HOLLOW FOREST TREE (CHOP THE BOTTOM DOWN!) ====================
    ctx.save();
    const tx = 595, ty = 322;
    drawSoftShadow(ctx, tx, ty + 8, 118, 22, 0.44);

    // Massive Gnarled Oak Roots & Trunk
    const barkG = ctx.createLinearGradient(tx - 88, ty - 240, tx + 92, ty);
    barkG.addColorStop(0, '#2e1a0e');
    barkG.addColorStop(0.42, '#5c3820');
    barkG.addColorStop(0.75, '#7c4d2d');
    barkG.addColorStop(1, '#26140a');
    ctx.fillStyle = barkG;
    ctx.beginPath();
    ctx.moveTo(tx - 105, ty + 6);
    ctx.quadraticCurveTo(tx - 78, ty - 34, tx - 68, ty - 230);
    ctx.lineTo(tx + 68, ty - 230);
    ctx.quadraticCurveTo(tx + 78, ty - 34, tx + 108, ty + 6);
    ctx.closePath();
    ctx.fill();

    // Deep vertical bark crevices
    ctx.strokeStyle = 'rgba(20, 10, 4, 0.55)';
    ctx.lineWidth = 2.4;
    for (let bx = -46; bx <= 46; bx += 22) {
      ctx.beginPath();
      ctx.moveTo(tx + bx, ty - 215);
      ctx.quadraticCurveTo(tx + bx + 6, ty - 120, tx + bx - 4, ty - 28);
      ctx.stroke();
    }

    // Lush Layered Overhead Oak Canopy
    const leaves = [
      { ox: -84, oy: -215, rx: 86, ry: 48, c1: '#2d7a42', c2: '#133d20' },
      { ox: 76, oy: -210, rx: 90, ry: 48, c1: '#2b733e', c2: '#11361c' },
      { ox: 0, oy: -252, rx: 122, ry: 58, c1: '#429e53', c2: '#184a26' }
    ];
    for (const lf of leaves) {
      const lg = ctx.createRadialGradient(tx + lf.ox - 12, ty + lf.oy - 14, 10, tx + lf.ox, ty + lf.oy, lf.rx);
      lg.addColorStop(0, lf.c1); lg.addColorStop(1, lf.c2);
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.ellipse(tx + lf.ox, ty + lf.oy, lf.rx, lf.ry, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Bottom of the Tree Trunk: Before Chopping (cracked glowing seam!) vs After Chopping (Secret Dungeon Opening!)
    if (!state.flags.forestSecretOpen) {
      // Glowing mossy crack & chop-marks right at the bottom of the trunk!
      const glow = 0.75 + Math.sin(time * 5) * 0.25;
      ctx.strokeStyle = `rgba(134, 239, 172, ${glow})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx - 44, ty - 14); ctx.lineTo(tx - 16, ty - 42); ctx.lineTo(tx + 12, ty - 28); ctx.lineTo(tx + 44, ty - 48);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      ctx.font = 'bold 12px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.strokeText('CHOP BOTTOM OF TREE!', tx, ty - 68 + Math.sin(time * 4) * 2);
      ctx.fillText('CHOP BOTTOM OF TREE!', tx, ty - 68 + Math.sin(time * 4) * 2);
    } else {
      // Chopped-open hollow secret dungeon archway inside the bottom of the tree!
      const pulse = 0.88 + Math.sin(time * 5) * 0.12;
      const dg = ctx.createRadialGradient(tx, ty - 34, 6, tx, ty - 34, 66 * pulse);
      dg.addColorStop(0, 'rgba(187, 247, 208, 0.92)');
      dg.addColorStop(0.45, 'rgba(34, 197, 94, 0.55)');
      dg.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.arc(tx, ty - 34, 66 * pulse, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#07140d';
      ctx.beginPath();
      ctx.ellipse(tx, ty - 18, 46, 56, 0, Math.PI, 0);
      ctx.lineTo(tx + 46, ty + 4); ctx.lineTo(tx - 46, ty + 4); ctx.closePath(); ctx.fill();

      // Splintered wood chips on ground beside the chopped opening
      ctx.fillStyle = '#d4a36a';
      for (const [cx, cy] of [[tx - 68, ty + 4], [tx - 54, ty + 10], [tx + 62, ty + 6]]) {
        ctx.fillRect(cx, cy, 14, 5);
      }

      ctx.fillStyle = '#bbf7d0';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      ctx.font = 'bold 12px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.strokeText('SECRET FOREST DUNGEON!', tx, ty - 84);
      ctx.fillText('SECRET FOREST DUNGEON!', tx, ty - 84);
    }
    ctx.restore();

    // Left Exit Sign back to Playground
    ctx.fillStyle = '#3b2414';
    ctx.fillRect(62, 290, 8, 48);
    ctx.fillStyle = '#d4a36a';
    roundRect(ctx, 18, 292, 96, 22, 4); ctx.fill();
    ctx.fillStyle = '#291406';
    ctx.font = 'bold 10px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('<- PLAYGROUND', 66, 307);

    drawDustMotes(ctx, time, 24, 'rgba(220, 252, 231, 0.6)', 380);
    drawCinematicVignette(ctx, 0.24);
  }

  // ==================== REALISTIC FOREST SECRET DUNGEON (APPLE TREE & ROLLING POISON BOSS!) ====================
  function drawForestDungeonRoom(ctx, state, time) {
    const roomId = state.room;
    const isBoss = roomId === 'forest_2';

    const bg = ctx.createLinearGradient(0, 0, 0, 420);
    bg.addColorStop(0, isBoss ? '#0e1f18' : '#10241a');
    bg.addColorStop(0.55, isBoss ? '#1c3b2c' : '#1f402e');
    bg.addColorStop(1, '#0d1a13');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 960, 420);

    // Mossy Underground Root-Carved Masonry Wall
    for (let by = 18; by < 274; by += 36) {
      for (let bx = (by % 72 === 18 ? 0 : -34); bx < 960; bx += 76) {
        const s = ((bx * 13 + by * 7) % 16) - 8;
        ctx.fillStyle = `rgb(${30 + s}, ${56 + s}, ${42 + s})`;
        ctx.fillRect(bx + 2, by + 2, 72, 32);
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.08)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 2, by + 2, 72, 32);
      }
    }

    // Thick gnarled overhead roots clinging to the cavern ceiling!
    ctx.strokeStyle = '#3b2414';
    ctx.lineWidth = 9;
    for (let rx = 80; rx <= 880; rx += 160) {
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.quadraticCurveTo(rx + 28, 48, rx - 14, 96);
      ctx.stroke();
    }

    // Glowing Emerald Forest Lanterns
    for (const lx of [240, 720]) {
      const fl = Math.sin(time * 14 + lx) * 3;
      const g = ctx.createRadialGradient(lx, 148, 4, lx, 148, 84 + fl);
      g.addColorStop(0, 'rgba(134, 239, 172, 0.52)'); g.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, 148, 86, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.arc(lx, 148, 8, 0, Math.PI * 2); ctx.fill();
    }

    // Mossy Cavern Arena Floor
    const flG = ctx.createLinearGradient(0, 272, 0, 420);
    flG.addColorStop(0, '#2c4a35');
    flG.addColorStop(0.55, '#203827');
    flG.addColorStop(1, '#122117');
    ctx.fillStyle = flG;
    ctx.fillRect(0, 272, 960, 148);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(0, 270, 960, 4);

    if (isBoss) {
      // Safe-Corner Stone Pads (subtle hint for dodging into the corners!)
      ctx.fillStyle = 'rgba(203, 213, 225, 0.14)';
      for (const [cx, cy] of [[112, 306], [112, 392], [848, 306], [848, 392]]) {
        ctx.beginPath(); ctx.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2); ctx.fill();
      }
      // Faint rolling track ring around the central poison area
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.18)';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.ellipse(480, 348, 235, 44, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // BUBBLING TOXIC POISON AREA IN THE MIDDLE!
      ctx.save();
      const pG = ctx.createRadialGradient(480, 348, 12, 480, 348, 142);
      pG.addColorStop(0, '#a855f7');
      pG.addColorStop(0.45, '#7e22ce');
      pG.addColorStop(0.82, '#4c1d95');
      pG.addColorStop(1, '#1e1030');
      ctx.fillStyle = pG;
      ctx.beginPath(); ctx.ellipse(480, 348, 138, 32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Rising glowing poison bubbles
      for (let bi = 0; bi < 7; bi++) {
        const bx = 385 + bi * 32 + Math.sin(time * 2 + bi) * 6;
        const by = 348 + Math.cos(bi * 2.1) * 14 - ((time * 18 + bi * 13) % 18);
        const br = 3 + ((bi + Math.floor(time * 3)) % 3);
        ctx.fillStyle = 'rgba(216, 180, 254, 0.72)';
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f3e8ff';
      ctx.font = 'bold 11px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('☠ POISON — DODGE IN CORNERS! ☠', 480, 352);
      ctx.restore();

      // Arena Banner (subtle plaque lower on back wall so ceiling boss never overlaps it!)
      const bG = ctx.createLinearGradient(320, 174, 640, 206);
      bG.addColorStop(0, '#16a34a'); bG.addColorStop(1, '#14532d');
      ctx.fillStyle = bG;
      roundRect(ctx, 320, 174, 320, 32, 8); ctx.fill();
      ctx.strokeStyle = '#86efac'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ecfdf5';
      ctx.font = 'bold 14px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('🌿 ROLLING FOREST BOSS LAIR 🌿', 480, 195);
    }

    // Right Door (Back)
    drawPaintedArchway(ctx, 895, 280, 108, 122, {
      type: 'dark',
      label: roomId === 'forest_1' ? 'FOREST ->' : 'BACK ->',
      labelColor: '#bbf7d0',
      labelBorder: '#22c55e'
    });

    // Left Gate (Next Room)
    if (!isBoss) {
      const cleared = state.dungeonCleared && state.dungeonCleared[roomId];
      drawPaintedArchway(ctx, 68, 280, 108, 122, {
        type: cleared ? 'dark' : 'sealed',
        glowColor: cleared ? 'rgba(34, 197, 94, 0.32)' : null,
        label: cleared ? '<- FOREST BOSS' : 'CLEAR ROOM!',
        labelColor: cleared ? '#86efac' : '#fda4af',
        labelBorder: cleared ? '#22c55e' : '#f43f5e'
      });
    }

    // Golden Warp Portal to House Workbench after beating the Rolling Forest Boss!
    if (isBoss && state.flags.forestBossDefeated && state.flags.workbenchDungeonOpen) {
      ctx.save();
      const px = 740, py = 236;
      const pulse = 0.88 + Math.sin(time * 5.2) * 0.12;
      const wg = ctx.createRadialGradient(px, py, 6, px, py, 54 * pulse);
      wg.addColorStop(0, '#fef9c3');
      wg.addColorStop(0.45, 'rgba(245, 158, 11, 0.72)');
      wg.addColorStop(1, 'rgba(217, 119, 6, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.arc(px, py, 54 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#1c0a02'; ctx.lineWidth = 3;
      ctx.font = 'bold 11.5px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.strokeText('WARP TO WORKBENCH!', px, py - 56);
      ctx.fillText('WARP TO WORKBENCH!', px, py - 56);
      ctx.restore();
    }

    drawDustMotes(ctx, time, 20, 'rgba(187, 247, 208, 0.45)', 390);
    drawCinematicVignette(ctx, 0.3);
  }

  // ==================== REALISTIC WORKBENCH MINIATURE DUNGEON (BED BUGS & FLYING DRAGON!) ====================
  function drawWorkbenchDungeonRoom(ctx, state, time) {
    const roomId = state.room;
    const isBoss = roomId === 'wb_2';
    const wbBg = getSprite('bg_workbench_dungeon');

    if (wbBg) {
      ctx.drawImage(wbBg, 0, 0, 960, 420);
      if (isBoss) {
        const fg = ctx.createRadialGradient(480, 120, 20, 480, 160, 380);
        fg.addColorStop(0, 'rgba(251, 146, 60, 0.24)');
        fg.addColorStop(0.6, 'rgba(185, 28, 28, 0.12)');
        fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, 960, 420);
      }
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, 420);
      bg.addColorStop(0, '#2b180b');
      bg.addColorStop(0.65, '#4a2b15');
      bg.addColorStop(1, '#261409');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 420);
    }

    if (isBoss) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.26)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(480, 344, 110, 28, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Right Archway Badge (Back to House / Back to Bed Bug Crawlspace)
    ctx.save();
    ctx.fillStyle = 'rgba(28, 14, 6, 0.84)';
    roundRect(ctx, 848, 152, 96, 22, 5); ctx.fill();
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 10.5px Trebuchet MS'; ctx.textAlign = 'center';
    ctx.fillText(roomId === 'wb_1' ? 'HOUSE ->' : 'BACK ->', 896, 167);
    ctx.restore();

    // Left Archway Badge (Locked / Dragon Boss Lair!)
    if (!isBoss) {
      const cleared = state.dungeonCleared && state.dungeonCleared.wb_1 && state.inventory && state.inventory.includes('water_gun');
      ctx.save();
      if (!cleared) {
        ctx.strokeStyle = '#b45309'; ctx.lineWidth = 4.5;
        for (let bx = 72; bx <= 126; bx += 18) {
          ctx.beginPath(); ctx.moveTo(bx, 198); ctx.lineTo(bx, 344); ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(28, 14, 6, 0.86)';
      roundRect(ctx, 44, 152, 108, 22, 5); ctx.fill();
      ctx.strokeStyle = cleared ? '#38bdf8' : '#f43f5e'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = cleared ? '#bae6fd' : '#fda4af';
      ctx.font = 'bold 10.5px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.fillText(cleared ? '<- DRAGON LAIR!' : 'CLEAR BED BUGS!', 98, 167);
      ctx.restore();
    }

    // Crimson-Violet Warp Portal straight to the Savannah Village Bed after beating the Flying Dragon!
    if (isBoss && state.flags.dragonBossDefeated && state.flags.finalLairOpen) {
      ctx.save();
      const px = 742, py = 232;
      const pulse = 0.88 + Math.sin(time * 5.6) * 0.12;
      const wg = ctx.createRadialGradient(px, py, 6, px, py, 56 * pulse);
      wg.addColorStop(0, '#ffe4e6');
      wg.addColorStop(0.45, 'rgba(225, 29, 72, 0.78)');
      wg.addColorStop(0.75, 'rgba(147, 51, 234, 0.5)');
      wg.addColorStop(1, 'rgba(147, 51, 234, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.arc(px, py, 56 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fda4af'; ctx.strokeStyle = '#1c0524'; ctx.lineWidth = 3;
      ctx.font = 'bold 11.5px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.strokeText('WARP TO VILLAGE BED!', px, py - 58);
      ctx.fillText('WARP TO VILLAGE BED!', px, py - 58);
      ctx.restore();
    }

    drawDustMotes(ctx, time, 22, 'rgba(254, 240, 138, 0.5)', 390);
    drawCinematicVignette(ctx, 0.22);
  }

  // ==================== FINAL SECRET LAIR BELOW THE SAVANNAH VILLAGE BED (3-PLATFORM KILLER BUNNY ARENA!) ====================
  function drawEvilBunnyLairRoom(ctx, state, time) {
    const caveBg = getSprite('bg_cave');
    if (caveBg) {
      ctx.drawImage(caveBg, 0, 0, 960, 420);
      ctx.fillStyle = 'rgba(24, 6, 30, 0.72)';
      ctx.fillRect(0, 0, 960, 420);
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, 420);
      bg.addColorStop(0, '#12041a');
      bg.addColorStop(0.65, '#2b0938');
      bg.addColorStop(1, '#1c0512');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 960, 420);
    }

    // Glowing molten magma chasm floor underneath the 3 suspended stone platforms!
    const lavaG = ctx.createLinearGradient(0, 190, 0, 420);
    lavaG.addColorStop(0, 'rgba(127, 29, 29, 0.25)');
    lavaG.addColorStop(0.55, 'rgba(185, 28, 28, 0.42)');
    lavaG.addColorStop(1, 'rgba(234, 88, 12, 0.58)');
    ctx.fillStyle = lavaG;
    ctx.fillRect(0, 195, 960, 225);

    // Subtle simmering magma veins in the chasm
    ctx.save();
    ctx.strokeStyle = `rgba(251, 146, 60, ${0.32 + Math.sin(time * 3.5) * 0.14})`;
    ctx.lineWidth = 2.4;
    for (let li = 0; li < 6; li++) {
      const ly = 230 + li * 34;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.quadraticCurveTo(240, ly + Math.sin(time * 2 + li) * 14, 480, ly);
      ctx.quadraticCurveTo(720, ly - Math.sin(time * 2 + li) * 14, 960, ly);
      ctx.stroke();
    }
    ctx.restore();

    // Helper: Chiseled 3D Stone Platform with beveled rim and deep shadow cliff underneath
    const drawPlatform = (px, py, pw, ph, label, accent) => {
      ctx.save();
      // Deep drop cliff face under platform
      const cliffG = ctx.createLinearGradient(px, py + ph, px, py + ph + 18);
      cliffG.addColorStop(0, '#3b2c4a');
      cliffG.addColorStop(1, '#12081c');
      ctx.fillStyle = cliffG;
      roundRect(ctx, px + 2, py + 6, pw - 4, ph + 12, 10);
      ctx.fill();

      // Top chiseled stone surface
      const topG = ctx.createLinearGradient(px, py, px, py + ph);
      topG.addColorStop(0, '#645478');
      topG.addColorStop(0.55, '#473959');
      topG.addColorStop(1, '#2f243d');
      ctx.fillStyle = topG;
      roundRect(ctx, px, py, pw, ph, 10);
      ctx.fill();

      ctx.strokeStyle = accent || '#c084fc';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Subtle stone tile grooves
      ctx.strokeStyle = 'rgba(15, 8, 28, 0.35)';
      ctx.lineWidth = 1.2;
      for (let sx = px + 44; sx < px + pw - 20; sx += 44) {
        ctx.beginPath(); ctx.moveTo(sx, py + 4); ctx.lineTo(sx, py + ph - 4); ctx.stroke();
      }
      if (label) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
        ctx.font = 'bold 10px Trebuchet MS';
        ctx.textAlign = 'center';
        ctx.fillText(label, px + pw / 2, py + ph - 7);
      }
      ctx.restore();
    };

    // 3) BIG PLATFORM (Killer Bunny's Fire-Patrol Arena, directly in front of Second Pad!)
    drawPlatform(196, 138, 568, 134, '', '#f43f5e');

    // Subtle dotted perimeter track around the 4 corners of the Big Platform + Glowing MIDDLE strike zone!
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.34)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    roundRect(ctx, 232, 152, 496, 106, 12);
    ctx.stroke();
    ctx.setLineDash([]);

    // Corner flame-braziers on the 4 corners of the Big Platform
    for (const [cx, cy] of [[212, 150], [748, 150], [212, 260], [748, 260]]) {
      const fg = ctx.createRadialGradient(cx, cy - 4, 2, cx, cy - 4, 18);
      fg.addColorStop(0, '#fef08a'); fg.addColorStop(0.5, 'rgba(249, 115, 22, 0.65)'); fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(cx, cy - 4, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#291726';
      ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    }

    // Glowing MIDDLE Strike Zone right in the center of the Big Platform!
    const pulse = 0.88 + Math.sin(time * 4.5) * 0.12;
    const mg = ctx.createRadialGradient(480, 206, 6, 480, 206, 74 * pulse);
    mg.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    mg.addColorStop(0.7, 'rgba(192, 132, 252, 0.14)');
    mg.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.ellipse(480, 206, 74 * pulse, 28 * pulse, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(480, 206, 62, 22, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
    ctx.font = 'bold 10px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.fillText('MIDDLE — SLASH HERE!', 480, 210);
    ctx.restore();

    // 2) SECOND LITTLE PLATFORM (Right in front of your starting pad, directly in front of Killer Bunny's start!)
    drawPlatform(414, 274, 132, 42, 'SECOND PAD (FIRE!)', '#fb923c');

    // 1) STARTING LITTLE PLATFORM (Your safe starting pad — cleanly above bottom combat buttons!)
    drawPlatform(414, 318, 132, 46, 'START PAD (SAFE)', '#38bdf8');

    // Rustic Signpost in the bottom-right corner back up to Savannah Village!
    drawPaintedSignpost(ctx, 880, 408, 'VILLAGE', { dir: 1, scale: 0.9, fontSize: 10.5, labelColor: '#ffe4e6' });

    drawDustMotes(ctx, time, 28, 'rgba(251, 146, 60, 0.55)', 395);
    drawCinematicVignette(ctx, 0.25);
  }

  // ==================== REALISTIC ENEMIES & BOSSES ====================
  function drawEnemyHpBar(ctx, x, y, hp, maxHp, w) {
    const bw = w || 52;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 10, 24, 0.85)';
    roundRect(ctx, x - bw / 2, y, bw, 8, 3);
    ctx.fill();
    const hpG = ctx.createLinearGradient(x - bw / 2, y, x - bw / 2, y + 8);
    hpG.addColorStop(0, '#fb7185'); hpG.addColorStop(1, '#be123c');
    ctx.fillStyle = hpG;
    roundRect(ctx, x - bw / 2 + 1, y + 1, (bw - 2) * Math.max(0, hp / maxHp), 6, 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlantEnemy(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    drawSoftShadow(ctx, 0, 4, 28, 8, 0.36);

    const plantSprite = getSprite('sprite_plant');
    if (plantSprite) {
      const dir = e.facing || -1;
      const sway = Math.sin(time * 4.2 + e.x) * 0.05;
      const lunge = e.state === 'windup' ? -7 : e.state === 'attack' ? 14 : 0;
      ctx.translate(lunge * dir, 0);
      ctx.scale(dir, 1);
      ctx.rotate(sway);
      const th = 96;
      const tw = th * (plantSprite.naturalWidth / Math.max(1, plantSprite.naturalHeight));
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(plantSprite, -tw * 0.5, -th + 6, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      if (e.state === 'windup') {
        ctx.fillStyle = '#fb7185'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.font = 'bold 22px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('!', e.x, e.y - 98); ctx.fillText('!', e.x, e.y - 98);
      }
      drawEnemyHpBar(ctx, e.x, e.y - 102, e.hp, e.maxHp, 50);
      return;
    }

    const sway = Math.sin(time * 4.5 + e.x) * 7;
    const lunge = e.state === 'windup' ? -10 : e.state === 'attack' ? 18 : 0;
    const dir = e.facing || -1;

    // Fibrous thorny organic vine stem
    ctx.strokeStyle = hit ? '#ffffff' : '#1b5e2e';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway, -28, lunge * dir, -54); ctx.stroke();
    ctx.strokeStyle = hit ? '#fff' : '#4ade80';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-2, 0); ctx.quadraticCurveTo(sway - 2, -28, lunge * dir - 2, -54); ctx.stroke();

    // Shaded tropical base leaves
    const leafG = ctx.createLinearGradient(-28, -10, 28, 2);
    leafG.addColorStop(0, '#14532d'); leafG.addColorStop(0.5, '#22c55e'); leafG.addColorStop(1, '#14532d');
    ctx.fillStyle = hit ? '#ffffff' : leafG;
    ctx.beginPath();
    ctx.ellipse(-18, -4, 17, 7, -0.3, 0, Math.PI * 2);
    ctx.ellipse(18, -4, 17, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Organic Carnivorous Flytrap Maw
    ctx.save();
    ctx.translate(lunge * dir, -58);
    ctx.scale(dir, 1);
    const chomp = e.state === 'attack' ? 0.55 : 0.24 + Math.abs(Math.sin(time * 5.5)) * 0.18;
    const mawG = ctx.createRadialGradient(-4, -8, 4, 0, 0, 26);
    mawG.addColorStop(0, hit ? '#fef08a' : '#f43f5e');
    mawG.addColorStop(0.65, hit ? '#fff' : '#9f1239');
    mawG.addColorStop(1, '#4c0519');
    ctx.fillStyle = mawG;
    ctx.beginPath(); ctx.arc(0, 0, 24, Math.PI + chomp, -chomp); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 24, chomp, Math.PI - chomp); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    // Ivory serrated teeth
    ctx.fillStyle = '#fefce8';
    ctx.beginPath();
    ctx.moveTo(6, -10); ctx.lineTo(12, -1); ctx.lineTo(17, -10);
    ctx.moveTo(6, 10); ctx.lineTo(12, 1); ctx.lineTo(17, 10);
    ctx.fill();
    // Glowing amber eye
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(-4, -12, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(-2.5, -12, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (e.state === 'windup') {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 22px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -92);
    }
    ctx.restore();
    drawEnemyHpBar(ctx, e.x, e.y - 98, e.hp, e.maxHp, 50);
  }

  function drawWerewolfEnemy(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    drawSoftShadow(ctx, 0, 4, 30, 8, 0.36);

    ctx.scale(e.facing || -1, 1);
    const wwSprite = getSprite('sprite_werewolf');
    if (wwSprite) {
      const bob = Math.abs(Math.sin(time * 10 + e.x)) * 5;
      const lunge = e.state === 'attack' ? 14 : e.state === 'windup' ? -6 : 0;
      const th = 114;
      const tw = th * (wwSprite.naturalWidth / Math.max(1, wwSprite.naturalHeight));
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(wwSprite, -tw * 0.5 + lunge, -th + 6 - bob, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      if (e.state === 'windup') {
        ctx.fillStyle = '#fb7185'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.font = 'bold 24px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('!', e.x, e.y - 120); ctx.fillText('!', e.x, e.y - 120);
      }
      drawEnemyHpBar(ctx, e.x, e.y - 118, e.hp, e.maxHp, 56);
      return;
    }

    const run = Math.sin(time * 11 + e.x) * 10;

    const furG = ctx.createRadialGradient(4, -56, 6, 0, -48, 36);
    furG.addColorStop(0, hit ? '#ffffff' : '#64748b');
    furG.addColorStop(0.55, hit ? '#fef08a' : '#334155');
    furG.addColorStop(1, '#0f172a');

    // Muscular legs & bushy tail
    ctx.fillStyle = furG;
    ctx.fillRect(-14 - run * 0.5, -32, 10, 32);
    ctx.fillRect(4 + run * 0.5, -32, 10, 32);
    ctx.beginPath(); ctx.ellipse(-24, -36, 15, 7, -0.4, 0, Math.PI * 2); ctx.fill();

    // Hunched shaggy torso
    ctx.beginPath(); ctx.ellipse(0, -50, 22, 24, 0.14, 0, Math.PI * 2); ctx.fill();
    // Torn fabric
    ctx.fillStyle = hit ? '#fef08a' : '#4c1d95';
    ctx.fillRect(-16, -42, 32, 15);

    // Clawed Arm
    const slash = e.state === 'attack' ? 20 : 0;
    ctx.fillStyle = furG;
    ctx.beginPath();
    ctx.moveTo(8, -58); ctx.lineTo(29 + slash, -42); ctx.lineTo(20 + slash, -34); ctx.lineTo(2, -48);
    ctx.closePath(); ctx.fill();

    // Wolf Head, Snout & Pointed Ears
    ctx.beginPath(); ctx.arc(6, -80, 17, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, -75, 12, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, -92); ctx.lineTo(-10, -110); ctx.lineTo(4, -96);
    ctx.moveTo(8, -94); ctx.lineTo(14, -112); ctx.lineTo(20, -92);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(14, -83, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fefce8';
    ctx.beginPath(); ctx.moveTo(20, -69); ctx.lineTo(23, -62); ctx.lineTo(26, -69); ctx.fill();

    ctx.restore();
    if (e.state === 'windup') {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 24px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - 118);
    }
    drawEnemyHpBar(ctx, e.x, e.y - 116, e.hp, e.maxHp, 56);
  }

  function drawSpiderEnemy(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    const scuttle = Math.sin(time * 20 + e.x) * 4;
    drawSoftShadow(ctx, 0, 4, 28, 7, 0.36);

    const spSprite = getSprite('sprite_spider');
    if (spSprite) {
      ctx.scale(e.facing || 1, 1);
      ctx.rotate(Math.sin(time * 16 + e.x) * 0.05);
      const tw = 74;
      const th = tw * (spSprite.naturalHeight / Math.max(1, spSprite.naturalWidth));
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(spSprite, -tw * 0.5, -th + 5 - Math.abs(scuttle) * 0.5, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      if (e.state === 'windup') {
        ctx.fillStyle = '#fb7185'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.font = 'bold 20px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('!', e.x, e.y - 54); ctx.fillText('!', e.x, e.y - 54);
      }
      drawEnemyHpBar(ctx, e.x, e.y - 56, e.hp, e.maxHp, 44);
      return;
    }

    // 8 Jointed Chitinous Legs
    ctx.strokeStyle = hit ? '#ffffff' : '#1e1b2e';
    ctx.lineWidth = 2.8;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const legOff = (i - 1.5) * 7;
        const lift = (i % 2 === 0 ? 1 : -1) * scuttle;
        ctx.beginPath();
        ctx.moveTo(side * 9, -14);
        ctx.lineTo(side * (24 + i * 2), -25 + lift);
        ctx.lineTo(side * (31 + i * 2), -2 + legOff * 0.3);
        ctx.stroke();
      }
    }

    // Glossy Segmented Arachnid Abdomen
    const abG = ctx.createRadialGradient(-9, -22, 2, -6, -18, 15);
    abG.addColorStop(0, hit ? '#fef08a' : '#581c87');
    abG.addColorStop(0.55, hit ? '#fff' : '#2e1065');
    abG.addColorStop(1, '#090614');
    ctx.fillStyle = abG;
    ctx.beginPath(); ctx.ellipse(-6, -18, 14.5, 11.5, 0, 0, Math.PI * 2); ctx.fill();

    // Cephalothorax
    ctx.beginPath(); ctx.arc(8 * (e.facing || 1), -15, 9.5, 0, Math.PI * 2); ctx.fill();

    // Reflective Ruby Spider Eyes
    ctx.fillStyle = '#f43f5e';
    const ex = 11 * (e.facing || 1);
    ctx.beginPath();
    ctx.arc(ex - 3, -18, 2.2, 0, Math.PI * 2); ctx.arc(ex + 3, -18, 2.2, 0, Math.PI * 2);
    ctx.arc(ex - 2, -13, 1.7, 0, Math.PI * 2); ctx.arc(ex + 2, -13, 1.7, 0, Math.PI * 2);
    ctx.fill();

    if (e.state === 'windup') {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 20px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -40);
    }
    ctx.restore();
    drawEnemyHpBar(ctx, e.x, e.y - 46, e.hp, e.maxHp, 40);
  }

  function drawCaveMonsterBoss(ctx, e, time) {
    ctx.save();
    const frozen = e.frozenTimer > 0;
    const shiverX = frozen ? Math.sin(time * 48) * 4 : 0;
    ctx.translate(e.x + shiverX, e.y);
    const hit = e.hitFlash > 0;
    drawSoftShadow(ctx, 0, 6, 58, 16, 0.44);

    ctx.scale(e.facing || -1, 1);
    const stomp = frozen ? 0 : e.state === 'windup' ? -14 : Math.sin(time * 5) * 3;
    ctx.translate(0, stomp);

    const caveBossSprite = getSprite('sprite_cave_boss');
    if (caveBossSprite) {
      const targetH = 178;
      const targetW = targetH * (caveBossSprite.naturalWidth / Math.max(1, caveBossSprite.naturalHeight));
      ctx.save();
      if (hit) ctx.filter = 'brightness(2.1)';
      ctx.drawImage(caveBossSprite, -targetW * 0.5, -targetH + 6, targetW, targetH);
      ctx.restore();

      if (frozen) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.36)';
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
        ctx.lineWidth = 2.8;
        roundRect(ctx, -targetW * 0.48, -targetH + 4, targetW * 0.96, targetH - 2, 14);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(26, -96); ctx.lineTo(66, -104); ctx.stroke();
      }
      ctx.restore();
      if (frozen) {
        ctx.fillStyle = '#7dd3fc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
        ctx.font = 'bold 17px Trebuchet MS'; ctx.textAlign = 'center';
        const txt = `FROZEN IN FEAR! (${e.frozenHitsLeft} SWORD STRIKE${e.frozenHitsLeft === 1 ? '' : 'S'} LEFT!)`;
        ctx.strokeText(txt, e.x, e.y - 188); ctx.fillText(txt, e.x, e.y - 188);
      } else if (e.state === 'windup') {
        ctx.fillStyle = '#fb7185'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
        ctx.font = 'bold 25px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('SMASH!! DODGE!', e.x, e.y - 190); ctx.fillText('SMASH!! DODGE!', e.x, e.y - 190);
      }
      return;
    }

    // Chiseled Obsidian-Granite Golem Legs & Torso
    const stoneG = ctx.createRadialGradient(8, -104, 10, 0, -86, 66);
    if (hit) { stoneG.addColorStop(0, '#ffffff'); stoneG.addColorStop(1, '#fde68a'); }
    else if (frozen) { stoneG.addColorStop(0, '#ecfeff'); stoneG.addColorStop(0.55, '#38bdf8'); stoneG.addColorStop(1, '#0369a1'); }
    else { stoneG.addColorStop(0, '#6b4e7a'); stoneG.addColorStop(0.55, '#3b244a'); stoneG.addColorStop(1, '#170b21'); }

    ctx.fillStyle = stoneG;
    roundRect(ctx, -38, -46, 26, 48, 8); ctx.fill();
    roundRect(ctx, 12, -46, 26, 48, 8); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -86, 54, 56, 0, 0, Math.PI * 2); ctx.fill();

    // Crystalline Shoulder Spikes
    const spG = ctx.createLinearGradient(-56, -152, 52, -112);
    spG.addColorStop(0, frozen ? '#e0f2fe' : '#fb7185');
    spG.addColorStop(1, frozen ? '#0284c7' : '#881337');
    ctx.fillStyle = spG;
    ctx.beginPath(); ctx.moveTo(-42, -118); ctx.lineTo(-56, -148); ctx.lineTo(-22, -128); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(32, -124); ctx.lineTo(52, -152); ctx.lineTo(48, -112); ctx.closePath(); ctx.fill();

    // Weathered Ivory Horns
    const hornG = ctx.createLinearGradient(0, -176, 0, -134);
    hornG.addColorStop(0, '#fefce8'); hornG.addColorStop(1, '#9a8c78');
    ctx.fillStyle = hornG;
    ctx.beginPath(); ctx.moveTo(-20, -134); ctx.quadraticCurveTo(-45, -172, -12, -176); ctx.quadraticCurveTo(-22, -158, -4, -138); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(20, -134); ctx.quadraticCurveTo(45, -172, 12, -176); ctx.quadraticCurveTo(22, -158, 4, -138); ctx.closePath(); ctx.fill();

    // Eyes
    if (frozen) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(10, -108, 10, 0, Math.PI * 2); ctx.arc(32, -108, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(12, -108, 3, 0, Math.PI * 2); ctx.arc(34, -108, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.ellipse(10, -108, 9, 6.5, -0.2, 0, Math.PI * 2); ctx.ellipse(32, -108, 8, 6.5, 0.2, 0, Math.PI * 2); ctx.fill();
    }

    // Mouth & Fangs
    ctx.fillStyle = '#120514';
    ctx.beginPath();
    if (frozen) ctx.ellipse(22, -78, 12, 16, 0, 0, Math.PI * 2);
    else ctx.ellipse(22, -80, 22, e.state === 'windup' ? 16 : 10, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!frozen) {
      ctx.fillStyle = '#fefce8';
      for (let tx = 8; tx <= 34; tx += 9) {
        ctx.beginPath(); ctx.moveTo(tx, -88); ctx.lineTo(tx + 4, -78); ctx.lineTo(tx + 8, -88); ctx.fill();
      }
    }

    // Massive Granite Fist
    const swing = !frozen && e.state === 'attack' ? 32 : 0;
    ctx.fillStyle = stoneG;
    ctx.beginPath(); ctx.arc(46 + swing, -62, 22, 0, Math.PI * 2); ctx.fill();

    if (frozen) {
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(42, -96); ctx.lineTo(74, -104); ctx.stroke();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.moveTo(78, -105); ctx.lineTo(68, -112); ctx.lineTo(70, -98); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    if (frozen) {
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.font = 'bold 17px Trebuchet MS';
      ctx.textAlign = 'center';
      const txt = `FROZEN IN FEAR! (${e.frozenHitsLeft} SWORD STRIKE${e.frozenHitsLeft === 1 ? '' : 'S'} LEFT!)`;
      ctx.strokeText(txt, e.x, e.y - 188);
      ctx.fillText(txt, e.x, e.y - 188);
    } else if (e.state === 'windup') {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 25px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('SMASH!! DODGE!', e.x, e.y - 190);
    }
  }

  function drawZombieEnemy(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    const shamble = Math.sin(time * 7 + e.x) * 6;
    drawSoftShadow(ctx, 0, 4, 24, 7, 0.36);

    ctx.scale(e.facing || -1, 1);
    const zSprite = getSprite('sprite_zombie');
    if (zSprite) {
      const lunge = e.state === 'attack' ? 12 : 0;
      const th = 104;
      const tw = th * (zSprite.naturalWidth / Math.max(1, zSprite.naturalHeight));
      ctx.rotate(Math.sin(time * 6 + e.x) * 0.045);
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(zSprite, -tw * 0.5 + lunge, -th + 6 - Math.abs(shamble) * 0.4, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      if (e.state === 'windup') {
        ctx.fillStyle = '#fb7185'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.font = 'bold 22px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('!', e.x, e.y - 112); ctx.fillText('!', e.x, e.y - 112);
      }
      drawEnemyHpBar(ctx, e.x, e.y - 110, e.hp, e.maxHp, 48);
      return;
    }
    ctx.fillStyle = hit ? '#ffffff' : '#2c4232';
    ctx.fillRect(-10 - shamble * 0.4, -32, 9, 32);
    ctx.fillRect(2 + shamble * 0.4, -32, 9, 32);

    const coatG = ctx.createLinearGradient(-14, -68, 14, -30);
    coatG.addColorStop(0, hit ? '#fef08a' : '#4a614d');
    coatG.addColorStop(1, '#233025');
    ctx.fillStyle = coatG;
    roundRect(ctx, -14, -68, 28, 38, 6); ctx.fill();

    const skinG = ctx.createRadialGradient(4, -88, 2, 2, -84, 17);
    skinG.addColorStop(0, hit ? '#ffffff' : '#86c48c');
    skinG.addColorStop(0.65, '#4d8255');
    skinG.addColorStop(1, '#26472c');
    const lunge = e.state === 'attack' ? 16 : 0;
    ctx.fillStyle = skinG;
    ctx.fillRect(6, -60, 26 + lunge, 7.5);
    ctx.beginPath(); ctx.arc(2, -84, 15.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(9, -86, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(4, -76, 10, 3.5);

    ctx.restore();
    if (e.state === 'windup') {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 22px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - 110);
    }
    drawEnemyHpBar(ctx, e.x, e.y - 108, e.hp, e.maxHp, 48);
  }

  function drawSkeletonEnemy(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    const rattle = Math.sin(time * 12 + e.x) * 4;
    drawSoftShadow(ctx, 0, 4, 22, 6, 0.36);

    ctx.scale(e.facing || -1, 1);
    const skSprite = getSprite('sprite_skeleton');
    if (skSprite) {
      const lunge = e.state === 'attack' ? 10 : 0;
      const th = 104;
      const tw = th * (skSprite.naturalWidth / Math.max(1, skSprite.naturalHeight));
      ctx.rotate(Math.sin(time * 10 + e.x) * 0.04);
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(skSprite, -tw * 0.5 + lunge, -th + 6 - Math.abs(rattle) * 0.4, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      if (e.state === 'windup') {
        ctx.fillStyle = '#fb7185'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.font = 'bold 22px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('!', e.x, e.y - 112); ctx.fillText('!', e.x, e.y - 112);
      }
      drawEnemyHpBar(ctx, e.x, e.y - 110, e.hp, e.maxHp, 48);
      return;
    }
    const boneG = ctx.createLinearGradient(-12, -96, 14, 0);
    boneG.addColorStop(0, hit ? '#fde68a' : '#f8fafc');
    boneG.addColorStop(0.6, '#cbd5e1');
    boneG.addColorStop(1, '#94a3b8');
    ctx.fillStyle = boneG;

    ctx.fillRect(-9 - rattle * 0.4, -32, 5.5, 32);
    ctx.fillRect(3 + rattle * 0.4, -32, 5.5, 32);
    ctx.fillRect(-3.5, -68, 7, 36);
    for (let ry = -62; ry <= -44; ry += 8) ctx.fillRect(-13, ry, 26, 4);
    const throwOff = e.state === 'attack' ? 14 : 0;
    ctx.fillRect(8, -60, 20 + throwOff, 4.5);

    // Sculpted Ivory Skull
    ctx.beginPath(); ctx.arc(2, -84, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-5, -74, 14, 7);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(6, -85, 4, 0, Math.PI * 2); ctx.arc(13, -85, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath(); ctx.arc(6, -85, 1.6, 0, Math.PI * 2); ctx.arc(13, -85, 1.4, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
    if (e.state === 'windup') {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 22px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - 110);
    }
    drawEnemyHpBar(ctx, e.x, e.y - 108, e.hp, e.maxHp, 48);
  }

  function drawSlimeBossEnemy(ctx, e, time) {
    ctx.save();
    const hop = Math.abs(Math.sin(time * 6 + e.x)) * 12;
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    drawSoftShadow(ctx, 0, 4, 32, 8, 0.36);

    ctx.translate(0, -hop);
    const squish = hop > 4 ? 0.92 : 1.08;
    const slimeSprite = getSprite('sprite_slime');
    if (slimeSprite) {
      ctx.scale((e.facing || 1) * squish, 2 - squish);
      const th = 72;
      const tw = th * (slimeSprite.naturalWidth / Math.max(1, slimeSprite.naturalHeight));
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(slimeSprite, -tw * 0.5, -th + 4, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      if (e.state === 'windup') {
        ctx.fillStyle = '#fb7185'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.font = 'bold 22px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('!', e.x, e.y - 84); ctx.fillText('!', e.x, e.y - 84);
      }
      drawEnemyHpBar(ctx, e.x, e.y - 82, e.hp, e.maxHp, 52);
      return;
    }
    // Translucent Gelatinous Emerald Dome
    const slG = ctx.createRadialGradient(-8, -32, 4, 0, -22, 34);
    slG.addColorStop(0, hit ? '#ffffff' : 'rgba(187, 247, 208, 0.95)');
    slG.addColorStop(0.45, hit ? '#fef08a' : 'rgba(34, 197, 94, 0.88)');
    slG.addColorStop(1, 'rgba(20, 83, 45, 0.94)');
    ctx.fillStyle = slG;
    ctx.beginPath();
    ctx.moveTo(-28 * squish, 0);
    ctx.quadraticCurveTo(-30 * squish, -44, 0, -48);
    ctx.quadraticCurveTo(30 * squish, -44, 28 * squish, 0);
    ctx.closePath(); ctx.fill();

    // Glossy refraction & internal bubbles
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-10, -32, 7.5, 3.8, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, -14, 3.5, 0, Math.PI * 2); ctx.arc(-6, -10, 2.5, 0, Math.PI * 2); ctx.fill();

    // Jeweled Golden Crown
    const crG = ctx.createLinearGradient(-12, -64, 12, -46);
    crG.addColorStop(0, '#fef08a'); crG.addColorStop(1, '#b45309');
    ctx.fillStyle = crG;
    ctx.beginPath();
    ctx.moveTo(-12, -46); ctx.lineTo(-14, -60); ctx.lineTo(-5, -52); ctx.lineTo(0, -64);
    ctx.lineTo(5, -52); ctx.lineTo(14, -60); ctx.lineTo(12, -46); ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#052e16';
    ctx.beginPath();
    ctx.arc(-8 + (e.facing || 1) * 4, -22, 3.4, 0, Math.PI * 2);
    ctx.arc(8 + (e.facing || 1) * 4, -22, 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    if (e.state === 'windup') {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 22px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - 78);
    }
    drawEnemyHpBar(ctx, e.x, e.y - 76, e.hp, e.maxHp, 52);
  }

  function drawSlideBoss(ctx, e, time) {
    ctx.save();
    const stunned = e.dartStunTimer > 0;
    const wobX = stunned ? Math.sin(time * 36) * 4 : 0;
    ctx.translate(e.x + wobX, e.y);
    const hit = e.hitFlash > 0;
    drawSoftShadow(ctx, 0, 6, 64, 16, 0.46);

    ctx.scale(e.facing || -1, 1);
    ctx.translate(0, stunned ? 0 : Math.sin(time * 6) * 4);

    const sbSprite = getSprite('sprite_slide_boss');
    if (sbSprite) {
      const th = 182;
      const tw = th * (sbSprite.naturalWidth / Math.max(1, sbSprite.naturalHeight));
      ctx.save();
      if (hit) ctx.filter = 'brightness(2.1)';
      else if (stunned) ctx.filter = 'brightness(1.25) saturate(1.2)';
      ctx.drawImage(sbSprite, -tw * 0.5, -th + 8, tw, th);
      ctx.restore();
      if (stunned) {
        ctx.fillStyle = '#e11d48';
        ctx.beginPath(); ctx.moveTo(26, -104); ctx.lineTo(66, -116); ctx.lineTo(60, -100); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      if (stunned) {
        for (let i = 0; i < 3; i++) {
          const a = time * 6 + i * ((Math.PI * 2) / 3);
          drawStar(ctx, e.x + Math.cos(a) * 34, e.y - 184 + Math.sin(a) * 8, 6.5, '#fde68a');
        }
        ctx.fillStyle = '#86efac'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
        ctx.font = 'bold 17px Trebuchet MS'; ctx.textAlign = 'center';
        const txt = `DART HIT! STRIKE WITH SWORD (${e.dartHitsLeft} LEFT)!`;
        ctx.strokeText(txt, e.x, e.y - 202); ctx.fillText(txt, e.x, e.y - 202);
      } else if (e.state === 'windup') {
        ctx.fillStyle = '#fb7185'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
        ctx.font = 'bold 24px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('HOLD SHIELD!!', e.x, e.y - 194); ctx.fillText('HOLD SHIELD!!', e.x, e.y - 194);
      }
      return;
    }

    // Painted Steel Ladder Legs
    const legG = ctx.createLinearGradient(-36, -48, 36, 0);
    legG.addColorStop(0, hit ? '#fff' : '#dc2626'); legG.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = legG;
    roundRect(ctx, -36, -48, 22, 50, 6); ctx.fill();
    roundRect(ctx, 14, -48, 22, 50, 6); ctx.fill();

    // Heavy Molded Glossy Fiberglass Slide-Golem Torso
    const bodyG = ctx.createRadialGradient(8, -110, 10, 0, -90, 74);
    bodyG.addColorStop(0, hit ? '#ffffff' : '#fef08a');
    bodyG.addColorStop(0.55, stunned ? '#fde047' : '#eab308');
    bodyG.addColorStop(1, '#a16207');
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.moveTo(-48, -40); ctx.quadraticCurveTo(-58, -140, 0, -152); ctx.quadraticCurveTo(58, -140, 48, -40);
    ctx.closePath(); ctx.fill();

    // Steel Handrail Crest & Brushed Metal Chest Rungs
    ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, -144, 30, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#fca5a5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -146, 30, Math.PI + 0.2, -0.2); ctx.stroke();

    const rungG = ctx.createLinearGradient(-26, -78, 26, -52);
    rungG.addColorStop(0, '#94a3b8'); rungG.addColorStop(0.5, '#475569'); rungG.addColorStop(1, '#1e293b');
    ctx.fillStyle = rungG;
    for (let ry = -78; ry <= -52; ry += 13) ctx.fillRect(-26, ry, 52, 8);

    if (stunned) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(10, -112, 10, 0, Math.PI * 2); ctx.arc(32, -112, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(10, -112, 3, 0, Math.PI * 2); ctx.arc(32, -112, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.ellipse(10, -112, 9, 6.5, -0.2, 0, Math.PI * 2); ctx.ellipse(32, -112, 8, 6.5, 0.2, 0, Math.PI * 2); ctx.fill();
    }

    const swing = !stunned && e.state === 'attack' ? 32 : 0;
    const fistG = ctx.createRadialGradient(42 + swing, -76, 4, 46 + swing, -70, 22);
    fistG.addColorStop(0, '#fdba74'); fistG.addColorStop(1, '#c2410c');
    ctx.fillStyle = fistG;
    ctx.beginPath(); ctx.arc(46 + swing, -70, 22, 0, Math.PI * 2); ctx.fill();

    if (stunned) {
      ctx.fillStyle = '#e11d48';
      ctx.beginPath(); ctx.moveTo(42, -96); ctx.lineTo(74, -106); ctx.lineTo(70, -92); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    if (stunned) {
      for (let i = 0; i < 3; i++) {
        const a = time * 6 + i * ((Math.PI * 2) / 3);
        drawStar(ctx, e.x + Math.cos(a) * 32, e.y - 178 + Math.sin(a) * 8, 6.5, '#fde68a');
      }
      ctx.fillStyle = '#86efac';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.font = 'bold 17px Trebuchet MS';
      ctx.textAlign = 'center';
      const txt = `DART HIT! STRIKE WITH SWORD (${e.dartHitsLeft} LEFT)!`;
      ctx.strokeText(txt, e.x, e.y - 196);
      ctx.fillText(txt, e.x, e.y - 196);
    } else if (e.state === 'windup') {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 24px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('HOLD SHIELD!!', e.x, e.y - 188);
    }
  }

  function drawGiantAngryBunny(ctx, x, y, opts) {
    const { facing = 1, hopHeight = 0, time = 0, scale = 2.6, isTalking = false } = opts || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    drawBunny(ctx, 0, 0, { facing, hopHeight: hopHeight / scale, time, isClone: true, isEvil: true, isTalking });
    const puff = Math.sin(time * 12) * 3;
    ctx.fillStyle = 'rgba(244, 63, 94, 0.55)';
    ctx.beginPath(); ctx.arc(-18, -38 + puff, 5, 0, Math.PI * 2); ctx.arc(22, -40 - puff, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ==================== REALISTIC SAVANNAH ENEMIES & BOSS ====================
  function drawHyenaEnemy(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    const stride = Math.sin(time * 12 + e.x) * 8;
    drawSoftShadow(ctx, 0, 4, 32, 8, 0.36);
    ctx.scale(e.facing || -1, 1);

    const hySprite = getSprite('sprite_hyena');
    if (hySprite) {
      const lunge = e.state === 'attack' ? 14 : 0;
      const tw = 96;
      const th = tw * (hySprite.naturalHeight / Math.max(1, hySprite.naturalWidth));
      ctx.rotate(Math.sin(time * 12 + e.x) * 0.04);
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(hySprite, -tw * 0.5 + lunge, -th + 6 - Math.abs(stride) * 0.4, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      if (e.state === 'windup') {
        ctx.fillStyle = '#fb7185'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.font = 'bold 22px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('!', e.x, e.y - 76); ctx.fillText('!', e.x, e.y - 76);
      }
      drawEnemyHpBar(ctx, e.x, e.y - 74, e.hp, e.maxHp, 52);
      return;
    }

    const furG = ctx.createLinearGradient(-24, -56, 26, -12);
    furG.addColorStop(0, hit ? '#ffffff' : '#d4a36a');
    furG.addColorStop(0.55, hit ? '#fef08a' : '#a67644');
    furG.addColorStop(1, '#5c3b1e');
    ctx.fillStyle = furG;

    // Legs
    ctx.fillRect(-18 - stride * 0.5, -26, 7.5, 26);
    ctx.fillRect(-6 + stride * 0.5, -26, 7.5, 26);
    ctx.fillRect(8 - stride * 0.5, -30, 8, 30);
    ctx.fillRect(18 + stride * 0.5, -30, 8, 30);

    // Sloped muscular hyena torso
    ctx.beginPath();
    ctx.ellipse(2, -36, 24, 15, -0.18, 0, Math.PI * 2);
    ctx.fill();
    // Dark dorsal mane & spots
    ctx.fillStyle = hit ? '#fde68a' : '#3b2414';
    ctx.beginPath();
    ctx.moveTo(-14, -44); ctx.lineTo(14, -55); ctx.lineTo(16, -46); ctx.lineTo(-10, -38);
    ctx.closePath(); ctx.fill();
    for (const [sx, sy] of [[-10, -34], [-2, -39], [6, -32], [-5, -28], [10, -40]]) {
      ctx.beginPath(); ctx.arc(sx, sy, 2.7, 0, Math.PI * 2); ctx.fill();
    }

    // Head, dark snout & rounded ears
    const lunge = e.state === 'attack' ? 12 : 0;
    ctx.fillStyle = furG;
    ctx.beginPath(); ctx.arc(22 + lunge, -50, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(15 + lunge, -62, 5, 0, Math.PI * 2); ctx.arc(25 + lunge, -62, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#29180d';
    ctx.beginPath(); ctx.ellipse(33 + lunge, -47, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(26 + lunge, -52, 2.4, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
    if (e.state === 'windup') {
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 22px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - 78);
    }
    drawEnemyHpBar(ctx, e.x, e.y - 76, e.hp, e.maxHp, 52);
  }

  function drawScorpionEnemy(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    const scut = Math.sin(time * 16 + e.x) * 4;
    drawSoftShadow(ctx, 0, 4, 34, 8, 0.36);
    ctx.scale(e.facing || -1, 1);

    const scSprite = getSprite('sprite_scorpion');
    if (scSprite) {
      const snap = e.state === 'attack' ? 12 : 0;
      const tw = 94;
      const th = tw * (scSprite.naturalHeight / Math.max(1, scSprite.naturalWidth));
      ctx.rotate(Math.sin(time * 14 + e.x) * 0.04);
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(scSprite, -tw * 0.5 + snap, -th + 7 - Math.abs(scut) * 0.4, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      if (e.state === 'windup') {
        ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.font = 'bold 22px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('!', e.x, e.y - 80); ctx.fillText('!', e.x, e.y - 80);
      }
      drawEnemyHpBar(ctx, e.x, e.y - 78, e.hp, e.maxHp, 52);
      return;
    }

    // Chitinous legs
    ctx.strokeStyle = hit ? '#ffffff' : '#451a03';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const lx = -14 + i * 9;
      ctx.beginPath();
      ctx.moveTo(lx, -16);
      ctx.lineTo(lx - 6, -24 + (i % 2 === 0 ? scut : -scut));
      ctx.lineTo(lx - 10, -2);
      ctx.stroke();
    }

    // Glossy armored desert carapace
    const chG = ctx.createRadialGradient(4, -24, 3, 0, -18, 28);
    chG.addColorStop(0, hit ? '#ffffff' : '#d97706');
    chG.addColorStop(0.55, hit ? '#fef08a' : '#7c2d12');
    chG.addColorStop(1, '#290f05');
    ctx.fillStyle = chG;
    ctx.beginPath(); ctx.ellipse(0, -18, 22, 12, 0, 0, Math.PI * 2); ctx.fill();

    // Curved Segmented Venom Tail arcing overhead!
    const tailWag = Math.sin(time * 8 + e.x) * 4;
    const segs = [[-20, -22, 7], [-28, -32, 6.5], [-26, -45, 6], [-16, -54 + tailWag * 0.4, 5.5], [-2, -56 + tailWag, 6]];
    for (const [tx, ty, tr] of segs) {
      ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2); ctx.fill();
    }
    // Glowing emerald venom stinger tip
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(2, -58 + tailWag); ctx.lineTo(15, -50 + tailWag); ctx.lineTo(4, -50 + tailWag);
    ctx.closePath(); ctx.fill();

    // Heavy Snapping Pincers
    const snap = e.state === 'attack' ? 14 : 0;
    ctx.fillStyle = chG;
    ctx.beginPath(); ctx.ellipse(26 + snap, -18, 12, 7, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c0a04';
    ctx.beginPath(); ctx.moveTo(30 + snap, -18); ctx.lineTo(39 + snap, -22); ctx.lineTo(39 + snap, -14); ctx.closePath(); ctx.fill();

    ctx.restore();
    if (e.state === 'windup') {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 22px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - 74);
    }
    drawEnemyHpBar(ctx, e.x, e.y - 72, e.hp, e.maxHp, 52);
  }

  function drawArcticFoxEnemy(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    const stride = Math.sin(time * 15 + e.x) * 9;
    drawSoftShadow(ctx, 0, 4, 32, 7, 0.34);
    ctx.scale(e.facing || -1, 1);

    const foxSprite = getSprite('sprite_arctic_fox');
    if (foxSprite) {
      const lunge = e.state === 'attack' ? 14 : 0;
      const tw = 104;
      const th = tw * (foxSprite.naturalHeight / Math.max(1, foxSprite.naturalWidth));
      ctx.rotate(Math.sin(time * 13 + e.x) * 0.04);
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(foxSprite, -tw * 0.5 + lunge, -th + 5 - Math.abs(stride) * 0.4, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      if (e.state === 'windup') {
        ctx.fillStyle = '#7dd3fc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.font = 'bold 22px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('!', e.x, e.y - 62); ctx.fillText('!', e.x, e.y - 62);
      }
      drawEnemyHpBar(ctx, e.x, e.y - 60, e.hp, e.maxHp, 48);
      return;
    }

    // Fluffy Snow-White Bushy Arctic Fox Tail!
    const wag = Math.sin(time * 9 + e.x) * 5;
    const tailG = ctx.createRadialGradient(-28, -32 + wag, 3, -24, -26 + wag, 20);
    tailG.addColorStop(0, '#ffffff');
    tailG.addColorStop(0.65, hit ? '#fef08a' : '#e0f2fe');
    tailG.addColorStop(1, '#94a3b8');
    ctx.fillStyle = tailG;
    ctx.beginPath();
    ctx.ellipse(-26, -28 + wag, 19, 9.5, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Quick Snowy Legs
    ctx.fillStyle = hit ? '#ffffff' : '#cbd5e1';
    ctx.fillRect(-15 - stride * 0.5, -22, 6, 22);
    ctx.fillRect(-4 + stride * 0.5, -22, 6, 22);
    ctx.fillRect(8 - stride * 0.5, -24, 6.5, 24);
    ctx.fillRect(16 + stride * 0.5, -24, 6.5, 24);

    // Sleek Plush White Winter Coat Body
    const coatG = ctx.createRadialGradient(4, -34, 4, 0, -28, 28);
    coatG.addColorStop(0, '#ffffff');
    coatG.addColorStop(0.65, hit ? '#fef08a' : '#e2e8f0');
    coatG.addColorStop(1, '#94a3b8');
    ctx.fillStyle = coatG;
    ctx.beginPath();
    ctx.ellipse(2, -28, 22, 13, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted Fox Head, Pointed Snout & Perked Triangular Ears
    const lunge = e.state === 'attack' ? 14 : 0;
    ctx.beginPath();
    ctx.ellipse(21 + lunge, -40, 12.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pointed muzzle
    ctx.beginPath();
    ctx.moveTo(28 + lunge, -43); ctx.lineTo(40 + lunge, -37); ctx.lineTo(28 + lunge, -33);
    ctx.closePath(); ctx.fill();
    // Perked Ears with icy-pink inner fuzz
    ctx.beginPath();
    ctx.moveTo(12 + lunge, -48); ctx.lineTo(15 + lunge, -62); ctx.lineTo(22 + lunge, -48);
    ctx.moveTo(20 + lunge, -48); ctx.lineTo(26 + lunge, -62); ctx.lineTo(29 + lunge, -47);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(15 + lunge, -49); ctx.lineTo(16 + lunge, -57); ctx.lineTo(20 + lunge, -49);
    ctx.fill();
    // Glossy Black Nose & Sharp Ice-Amber Eye
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(40 + lunge, -37.5, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath(); ctx.arc(26 + lunge, -42, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(25.3 + lunge, -42.7, 0.9, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
    if (e.state === 'windup') {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 22px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - 72);
    }
    drawEnemyHpBar(ctx, e.x, e.y - 70, e.hp, e.maxHp, 48);
  }

  function drawSavannahBoss(ctx, e, time) {
    ctx.save();
    const frozen = e.frozenTimer > 0;
    const wobX = frozen ? Math.sin(time * 44) * 4 : 0;
    ctx.translate(e.x + wobX, e.y);
    const hit = e.hitFlash > 0;
    drawSoftShadow(ctx, 0, 6, 66, 17, 0.46);
    ctx.scale(e.facing || -1, 1);
    ctx.translate(0, frozen ? 0 : Math.sin(time * 5.5) * 4);

    const lionSprite = getSprite('sprite_lion_boss');
    if (lionSprite) {
      const targetH = 174;
      const targetW = targetH * (lionSprite.naturalWidth / Math.max(1, lionSprite.naturalHeight));
      ctx.save();
      if (hit) ctx.filter = 'brightness(2.1)';
      ctx.drawImage(lionSprite, -targetW * 0.5, -targetH + 6, targetW, targetH);
      ctx.restore();

      if (frozen) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.38)';
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
        ctx.lineWidth = 2.8;
        roundRect(ctx, -targetW * 0.48, -targetH + 4, targetW * 0.96, targetH - 2, 14);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      if (frozen) {
        ctx.fillStyle = '#7dd3fc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
        ctx.font = 'bold 17px Trebuchet MS'; ctx.textAlign = 'center';
        const txt = `FROZEN SOLID! STRIKE WITH SWORD (${e.frozenHitsLeft} LEFT)!`;
        ctx.strokeText(txt, e.x, e.y - 196); ctx.fillText(txt, e.x, e.y - 196);
      } else if (e.state === 'windup') {
        ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
        ctx.font = 'bold 23px Trebuchet MS'; ctx.textAlign = 'center';
        const txt = 'SLIMEBALL!! REFLECT IT!';
        ctx.strokeText(txt, e.x, e.y - 192); ctx.fillText(txt, e.x, e.y - 192);
      }
      return;
    }

    // Tufted Lion Tail whipping behind torso
    const tailWag = frozen ? 0 : Math.sin(time * 6) * 10;
    ctx.strokeStyle = frozen ? '#38bdf8' : '#b45309';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, -74);
    ctx.quadraticCurveTo(-74, -84 + tailWag, -66, -118 + tailWag);
    ctx.stroke();
    ctx.fillStyle = frozen ? '#0369a1' : '#451a03';
    ctx.beginPath(); ctx.ellipse(-66, -122 + tailWag, 9, 13, 0.3, 0, Math.PI * 2); ctx.fill();

    // Muscular Golden Savannah Lion Legs, Knees & Clawed Paws (or Frozen Ice-Blue!)
    const furG = ctx.createRadialGradient(8, -104, 12, 0, -86, 72);
    if (hit) {
      furG.addColorStop(0, '#ffffff'); furG.addColorStop(1, '#fef08a');
    } else if (frozen) {
      furG.addColorStop(0, '#f0f9ff'); furG.addColorStop(0.5, '#7dd3fc'); furG.addColorStop(1, '#0284c7');
    } else {
      furG.addColorStop(0, '#fde68a'); furG.addColorStop(0.55, '#d97706'); furG.addColorStop(1, '#78350f');
    }
    ctx.fillStyle = furG;
    roundRect(ctx, -40, -52, 26, 52, 9); ctx.fill();
    roundRect(ctx, 14, -52, 26, 52, 9); ctx.fill();
    // Feline Paws with Ivory Claws
    ctx.fillStyle = '#fefce8';
    for (const px of [-36, -27, -18, 18, 27, 36]) {
      ctx.beginPath(); ctx.moveTo(px, -3); ctx.lineTo(px + 3, 4); ctx.lineTo(px + 6, -3); ctx.fill();
    }
    ctx.fillStyle = furG;
    ctx.beginPath(); ctx.ellipse(0, -86, 52, 52, 0, 0, Math.PI * 2); ctx.fill();

    // Lush Multi-Layered Jagged Royal Lion Mane (frost-encrusted when frozen!)
    const maneG = ctx.createRadialGradient(8, -118, 12, 8, -112, 62);
    if (frozen) {
      maneG.addColorStop(0, '#bae6fd'); maneG.addColorStop(0.55, '#0284c7'); maneG.addColorStop(1, '#0c4a6e');
    } else {
      maneG.addColorStop(0, hit ? '#fef08a' : '#b45309');
      maneG.addColorStop(0.55, '#5c2408');
      maneG.addColorStop(1, '#1f0b02');
    }
    ctx.fillStyle = maneG;
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      const rad = i % 2 === 0 ? 60 + (i % 4) * 2 : 44;
      const mx = 6 + Math.cos(a) * rad;
      const my = -114 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
    }
    ctx.closePath(); ctx.fill();

    // Rounded Lion Ears peeking from the mane
    ctx.fillStyle = frozen ? '#38bdf8' : '#b45309';
    ctx.beginPath(); ctx.arc(-10, -142, 9, 0, Math.PI * 2); ctx.arc(34, -142, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = frozen ? '#0c4a6e' : '#451a03';
    ctx.beginPath(); ctx.arc(-10, -142, 4.5, 0, Math.PI * 2); ctx.arc(34, -142, 4.5, 0, Math.PI * 2); ctx.fill();

    // Sculpted Lion Face, Cheekbone Fur & Golden Sun-King Crown
    ctx.fillStyle = furG;
    ctx.beginPath(); ctx.ellipse(14, -114, 30, 27, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = frozen ? '#e0f2fe' : '#fef3c7';
    ctx.beginPath(); ctx.ellipse(11, -104, 10, 7, 0, 0, Math.PI * 2); ctx.ellipse(27, -104, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 250, 230, 0.7)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(3, -104); ctx.lineTo(-14, -108); ctx.moveTo(3, -101); ctx.lineTo(-14, -100);
    ctx.moveTo(35, -104); ctx.lineTo(52, -108); ctx.moveTo(35, -101); ctx.lineTo(52, -100);
    ctx.stroke();

    // Jeweled Sun-King Crown
    const crG = ctx.createLinearGradient(-10, -172, 36, -142);
    crG.addColorStop(0, '#fef08a'); crG.addColorStop(0.5, '#f59e0b'); crG.addColorStop(1, '#b45309');
    ctx.fillStyle = crG;
    ctx.beginPath();
    ctx.moveTo(-6, -142); ctx.lineTo(-10, -166); ctx.lineTo(4, -152); ctx.lineTo(14, -172);
    ctx.lineTo(24, -152); ctx.lineTo(36, -166); ctx.lineTo(32, -142);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath(); ctx.arc(14, -150, 4, 0, Math.PI * 2); ctx.fill();

    // Fierce Feline Amber Eyes with Slit Pupils (or Frozen Shivering Wide Eyes)
    if (frozen) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(8, -120, 8, 0, Math.PI * 2); ctx.arc(28, -120, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(9, -120, 2.8, 0, Math.PI * 2); ctx.arc(29, -120, 2.8, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.ellipse(8, -120, 7.5, 5, -0.2, 0, Math.PI * 2); ctx.ellipse(28, -120, 7, 5, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#140802';
      ctx.fillRect(7, -124, 2.2, 8); ctx.fillRect(27, -124, 2.2, 8);
      ctx.strokeStyle = '#3b1504'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, -127); ctx.lineTo(14, -123); ctx.moveTo(36, -127); ctx.lineTo(22, -123); ctx.stroke();
    }

    // Lion Snout, Nose & Roaring Fangs
    ctx.fillStyle = '#291406';
    ctx.beginPath(); ctx.moveTo(14, -112); ctx.lineTo(26, -112); ctx.lineTo(20, -104); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#450a0a';
    ctx.beginPath(); ctx.ellipse(20, -94, 16, e.state === 'windup' ? 14 : 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fefce8';
    ctx.beginPath();
    ctx.moveTo(8, -100); ctx.lineTo(12, -88); ctx.lineTo(16, -100);
    ctx.moveTo(24, -100); ctx.lineTo(28, -88); ctx.lineTo(32, -100);
    ctx.fill();

    // Heavy Clawed Swipe Paw
    const swing = !frozen && e.state === 'attack' ? 34 : 0;
    ctx.fillStyle = furG;
    ctx.beginPath(); ctx.arc(46 + swing, -68, 22, 0, Math.PI * 2); ctx.fill();

    // Translucent Ice Block Casing when Frozen by Reflected Slimeball!
    if (frozen) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.32)';
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 2.5;
      roundRect(ctx, -58, -168, 122, 172, 14);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    if (frozen) {
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.font = 'bold 17px Trebuchet MS';
      ctx.textAlign = 'center';
      const txt = `FROZEN SOLID! STRIKE WITH SWORD (${e.frozenHitsLeft} LEFT)!`;
      ctx.strokeText(txt, e.x, e.y - 196);
      ctx.fillText(txt, e.x, e.y - 196);
    } else if (e.state === 'windup') {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 23px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText(e.rangedSlime ? 'SLIMEBALL!! REFLECT IT!' : 'CLAW SWIPE!! HOLD SHIELD!', e.x, e.y - 192);
    }
  }

  // ==================== FOREST DUNGEON ENEMIES & 5-CYCLE ROLLING BOSS ====================
  function drawAppleTreeEnemy(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    const shake = e.state === 'windup' ? Math.sin(time * 40) * 5 : Math.sin(time * 2.5) * 1.5;
    drawSoftShadow(ctx, 0, 6, 72, 16, 0.44);
    ctx.translate(shake, 0);

    const treeSprite = getSprite('sprite_apple_tree');
    if (treeSprite) {
      const th = 200;
      const tw = th * (treeSprite.naturalWidth / Math.max(1, treeSprite.naturalHeight));
      if (hit) ctx.filter = 'brightness(2.1)';
      ctx.drawImage(treeSprite, -tw * 0.5, -th + 10, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      if (e.state === 'windup') {
        ctx.fillStyle = '#f87171'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 3;
        ctx.font = 'bold 21px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('APPLE BARRAGE!! DODGE!', e.x, e.y - 208);
        ctx.fillText('APPLE BARRAGE!! DODGE!', e.x, e.y - 208);
      }
      drawEnemyHpBar(ctx, e.x, e.y - 200, e.hp, e.maxHp, 96);
      return;
    }

    // Gnarled Haunted Trunk & Clawing Root Legs
    const barkG = ctx.createLinearGradient(-46, -135, 48, 0);
    barkG.addColorStop(0, hit ? '#ffffff' : '#3b2110');
    barkG.addColorStop(0.5, hit ? '#fef08a' : '#6e4223');
    barkG.addColorStop(1, '#261409');
    ctx.fillStyle = barkG;
    ctx.beginPath();
    ctx.moveTo(-54, 4); ctx.quadraticCurveTo(-36, -34, -32, -118);
    ctx.lineTo(32, -118); ctx.quadraticCurveTo(36, -34, 54, 4);
    ctx.closePath(); ctx.fill();

    // Lush Apple-Loaded Leaf Canopy
    const leaves = [[-44, -128, 44, 34], [44, -126, 44, 34], [0, -156, 62, 40]];
    for (const [lx, ly, rx, ry] of leaves) {
      const lg = ctx.createRadialGradient(lx - 8, ly - 10, 6, lx, ly, rx);
      lg.addColorStop(0, hit ? '#fef08a' : '#4ade80');
      lg.addColorStop(0.6, '#15803d');
      lg.addColorStop(1, '#052e16');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Hanging Red Apples in Branches!
    for (const [ax, ay] of [[-48, -124], [-18, -162], [20, -158], [48, -120], [2, -136]]) {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.arc(ax, ay, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(ax - 2.5, ay - 2.5, 2, 0, Math.PI * 2); ctx.fill();
    }

    // Fierce Glowing Eyes & Snarling Bark Mouth
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.ellipse(-12, -74, 7, 5, -0.2, 0, Math.PI * 2); ctx.ellipse(14, -74, 7, 5, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#140802';
    ctx.beginPath(); ctx.ellipse(1, -48, 16, e.state === 'windup' ? 14 : 8, 0, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
    if (e.state === 'windup') {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 21px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('APPLE BARRAGE!! DODGE!', e.x, e.y - 204);
    }
    drawEnemyHpBar(ctx, e.x, e.y - 196, e.hp, e.maxHp, 96);
  }

  function drawForestMiniEnemy(ctx, e, time) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const hit = e.hitFlash > 0;
    const hop = Math.abs(Math.sin(time * 9 + e.x)) * 10;
    drawSoftShadow(ctx, 0, 4, 24, 6, 0.34);
    ctx.translate(0, -hop);
    ctx.scale(e.facing || -1, 1);

    const fbSprite = getSprite('sprite_forest_boss');
    if (fbSprite) {
      const th = 58;
      const tw = th * (fbSprite.naturalWidth / Math.max(1, fbSprite.naturalHeight));
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(fbSprite, -tw * 0.5, -th + 4, tw, th);
      ctx.filter = 'none';
      // Little golden mini-boss crown on top!
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-9, -th + 4); ctx.lineTo(-11, -th - 7); ctx.lineTo(-3, -th); ctx.lineTo(0, -th - 10);
      ctx.lineTo(3, -th); ctx.lineTo(11, -th - 7); ctx.lineTo(9, -th + 4); ctx.closePath(); ctx.fill();
      ctx.restore();
      drawEnemyHpBar(ctx, e.x, e.y - 72, e.hp, e.maxHp, 42);
      return;
    }

    // Armored Spiky Moss-Beetle Mini Boss with Tiny Crown!
    const bg = ctx.createRadialGradient(-4, -26, 3, 0, -20, 26);
    bg.addColorStop(0, hit ? '#ffffff' : '#86efac');
    bg.addColorStop(0.55, hit ? '#fef08a' : '#15803d');
    bg.addColorStop(1, '#052e16');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, -20, 22, 17, 0, 0, Math.PI * 2); ctx.fill();
    // Little golden mini-boss crown
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-9, -36); ctx.lineTo(-11, -46); ctx.lineTo(-3, -40); ctx.lineTo(0, -49);
    ctx.lineTo(3, -40); ctx.lineTo(11, -46); ctx.lineTo(9, -36); ctx.closePath(); ctx.fill();
    // Glowing angry eyes
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(8, -22, 3.2, 0, Math.PI * 2); ctx.arc(16, -22, 3, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
    drawEnemyHpBar(ctx, e.x, e.y - 62, e.hp, e.maxHp, 42);
  }

  function drawForestBoss(ctx, e, time) {
    ctx.save();
    const hit = e.hitFlash > 0;
    const onCeiling = e.state === 'ceiling' || e.state === 'spitting';
    const rolling = e.state === 'rolling';

    ctx.translate(e.x, e.y);
    if (!onCeiling && e.state !== 'climbing') {
      drawSoftShadow(ctx, 0, 8, 56, 15, 0.44);
    }

    if (rolling) {
      // Curled into a massive spinning armored moss-and-stone boulder rolling around the poison pool!
      ctx.save();
      ctx.translate(0, -48);
      ctx.rotate(time * 13);
      const rg = ctx.createRadialGradient(-10, -10, 8, 0, 0, 50);
      rg.addColorStop(0, hit ? '#ffffff' : '#86efac');
      rg.addColorStop(0.45, hit ? '#fef08a' : '#166534');
      rg.addColorStop(1, '#052e16');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();
      // Armored spikes around rolling shell
      ctx.fillStyle = '#a3e635';
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI * 2) / 10;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.18) * 44, Math.sin(a - 0.18) * 44);
        ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 60);
        ctx.lineTo(Math.cos(a + 0.18) * 44, Math.sin(a + 0.18) * 44);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = '#052e16'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 1.4); ctx.stroke();
      ctx.restore();
      ctx.restore();

      ctx.fillStyle = '#fde68a';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      ctx.font = 'bold 16px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.strokeText('ROLLING!! THROW BOOMERANG (T)!', e.x, e.y - 118);
      ctx.fillText('ROLLING!! THROW BOOMERANG (T)!', e.x, e.y - 118);
      return;
    }

    // Uncurled Giant Forest Beetle-Golem Boss (climbing or clinging upside-down on the ceiling!)
    ctx.save();
    const fbSprite = getSprite('sprite_forest_boss');
    if (fbSprite) {
      if (onCeiling) {
        ctx.translate(0, -40);
        ctx.scale(1, -1); // Clinging upside-down on the ceiling!
      } else {
        ctx.translate(0, -58);
      }
      const th = 148;
      const tw = th * (fbSprite.naturalWidth / Math.max(1, fbSprite.naturalHeight));
      if (hit) ctx.filter = 'brightness(2.1)';
      ctx.drawImage(fbSprite, -tw * 0.5, -th * 0.5, tw, th);
      ctx.filter = 'none';
      ctx.restore();
      ctx.restore();
      if (onCeiling) {
        ctx.fillStyle = '#bbf7d0'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 3;
        ctx.font = 'bold 16px Trebuchet MS'; ctx.textAlign = 'center';
        ctx.strokeText('ON CEILING! DEFEAT THE MINI BOSSES!', e.x, e.y + 42);
        ctx.fillText('ON CEILING! DEFEAT THE MINI BOSSES!', e.x, e.y + 42);
      }
      return;
    }

    if (onCeiling) {
      ctx.translate(0, -40);
      ctx.scale(1, -1); // Clinging upside-down on the ceiling!
    } else {
      ctx.translate(0, -54);
    }
    const bg = ctx.createRadialGradient(-8, -16, 8, 0, 0, 56);
    bg.addColorStop(0, hit ? '#ffffff' : '#86efac');
    bg.addColorStop(0.55, hit ? '#fef08a' : '#15803d');
    bg.addColorStop(1, '#052e16');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 0, 54, 44, 0, 0, Math.PI * 2); ctx.fill();
    // Climbing claws gripping ceiling
    ctx.strokeStyle = '#14532d'; ctx.lineWidth = 6;
    for (const sx of [-42, -24, 24, 42]) {
      ctx.beginPath(); ctx.moveTo(sx, 28); ctx.lineTo(sx * 1.25, 48); ctx.stroke();
    }
    // Glowing fierce crimson eyes & wide spitting maw
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(-18, -8, 8, 0, Math.PI * 2); ctx.arc(18, -8, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e1030';
    ctx.beginPath(); ctx.ellipse(0, 14, 22, e.state === 'spitting' ? 18 : 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();

    if (onCeiling) {
      ctx.fillStyle = '#bbf7d0';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      ctx.font = 'bold 16px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.strokeText('ON CEILING! DEFEAT THE MINI BOSSES!', e.x, e.y + 30);
      ctx.fillText('ON CEILING! DEFEAT THE MINI BOSSES!', e.x, e.y + 30);
    }
  }

  function drawBoomerangProjectile(ctx, p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(time * 22);
    const g = ctx.createLinearGradient(-18, -14, 18, 14);
    g.addColorStop(0, '#fde68a'); g.addColorStop(0.5, '#d97706'); g.addColorStop(1, '#78350f');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.quadraticCurveTo(6, -10, 18, 10);
    ctx.quadraticCurveTo(4, 14, 0, 2);
    ctx.quadraticCurveTo(-8, -2, -16, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ==================== WORKBENCH DUNGEON ENEMIES & FLYING DRAGON BOSS ====================
  function drawBedbugEnemy(ctx, e, time) {
    ctx.save();
    const scurry = Math.sin(time * 26 + e.x * 0.2) * 2.5;
    ctx.translate(e.x, e.y + Math.abs(scurry) * 0.4);
    const hit = e.hitFlash > 0;
    drawSoftShadow(ctx, 0, 3, 26, 6, 0.4);
    ctx.scale(e.facing || -1, 1);

    const bbSprite = getSprite('sprite_bedbug');
    if (bbSprite) {
      const targetH = 34; // Very short & flat so they scurry right under your Shield!
      const targetW = targetH * (bbSprite.naturalWidth / Math.max(1, bbSprite.naturalHeight));
      ctx.save();
      ctx.rotate(scurry * 0.025);
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(bbSprite, -targetW * 0.5, -targetH + 3, targetW, targetH);
      ctx.restore();
    } else {
      ctx.fillStyle = hit ? '#ffffff' : '#7c2d12';
      ctx.beginPath(); ctx.ellipse(0, -14, 24, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(16, -15, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    if (e.state === 'windup') {
      ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#1c0a02'; ctx.lineWidth = 2.6;
      ctx.font = 'bold 11.5px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.strokeText('UNDER SHIELD!', e.x, e.y - 46);
      ctx.fillText('UNDER SHIELD!', e.x, e.y - 46);
    }
    drawEnemyHpBar(ctx, e.x, e.y - 42, e.hp, e.maxHp, 42);
  }

  function drawDragonBoss(ctx, e, time) {
    const frozen = e.frozenTimer > 0;
    const flap = frozen ? 0 : Math.sin(time * 9.5);
    const hoverY = frozen ? 0 : flap * 9;
    const wobX = frozen ? Math.sin(time * 48) * 4 : 0;

    // Ground shadow on the timber floor down at y = 362 to communicate flying height
    const shadowScale = Math.max(0.42, 1 - (362 - e.y) / 340);
    drawSoftShadow(ctx, e.x, 362, 74 * shadowScale, 15 * shadowScale, 0.36 * shadowScale);

    ctx.save();
    ctx.translate(e.x + wobX, e.y + hoverY);
    const hit = e.hitFlash > 0;

    if (!frozen && e.state === 'swoop_middle') {
      const fg = ctx.createRadialGradient(0, -68, 12, 0, -68, 96);
      fg.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
      fg.addColorStop(0.6, 'rgba(220, 38, 38, 0.25)');
      fg.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(0, -68, 96, 0, Math.PI * 2); ctx.fill();
    }

    ctx.scale(e.facing || -1, 1);
    const dragonSprite = getSprite('sprite_dragon');
    if (dragonSprite) {
      const targetH = 166;
      const targetW = targetH * (dragonSprite.naturalWidth / Math.max(1, dragonSprite.naturalHeight));
      ctx.save();
      if (!frozen) {
        ctx.rotate(flap * 0.045);
        ctx.scale(1 + flap * 0.03, 1 - flap * 0.04);
      }
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(dragonSprite, -targetW * 0.5, -targetH * 0.85, targetW, targetH);
      ctx.restore();

      if (frozen) {
        const iceG = ctx.createLinearGradient(-targetW * 0.45, -targetH * 0.85, targetW * 0.45, targetH * 0.15);
        iceG.addColorStop(0, 'rgba(224, 242, 254, 0.52)');
        iceG.addColorStop(0.5, 'rgba(56, 189, 248, 0.36)');
        iceG.addColorStop(1, 'rgba(2, 132, 199, 0.52)');
        ctx.fillStyle = iceG;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 3.2;
        roundRect(ctx, -targetW * 0.46, -targetH * 0.84, targetW * 0.92, targetH * 0.98, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.moveTo(-targetW * 0.3, -targetH * 0.82);
        ctx.lineTo(-targetW * 0.05, -targetH * 0.82);
        ctx.lineTo(-targetW * 0.35, -targetH * 0.1);
        ctx.lineTo(-targetW * 0.44, -targetH * 0.1);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.fillStyle = hit ? '#ffffff' : frozen ? '#38bdf8' : '#b91c1c';
      ctx.beginPath(); ctx.ellipse(0, -68, 64, 38, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0f172a';
    if (frozen) {
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 16px Trebuchet MS';
      const txt = 'FROZEN!! HIT ONCE WITH A DART (R)!!';
      ctx.strokeText(txt, e.x, e.y - 150);
      ctx.fillText(txt, e.x, e.y - 150);
    } else if (e.state === 'swoop_middle') {
      ctx.fillStyle = '#fb923c';
      ctx.font = 'bold 15px Trebuchet MS';
      const txt = 'SWOOPING MIDDLE!! SQUIRT WATER GUN (G)!';
      ctx.strokeText(txt, e.x, e.y - 150);
      ctx.fillText(txt, e.x, e.y - 150);
    }
    ctx.restore();
  }

  function drawEvilBunnyBoss(ctx, e, time) {
    const hopY = e.hopY || 0;
    const hit = e.hitFlash > 0;
    const noticed = e.state === 'noticed_warn' || e.state === 'noticed_attack';
    const breathingFire = e.fireActive !== false;
    drawSoftShadow(ctx, e.x, e.y + 4, 42, 11, 0.44);

    // Draw Blazing Live FIRE BREATH Stream streaming out from Killer Bunny's mouth along e.fireAngle!
    if (breathingFire && e.fireRange > 10) {
      ctx.save();
      const mouthX = e.x + Math.cos(e.fireAngle || 0) * 18;
      const mouthY = e.y - hopY - 58;
      ctx.translate(mouthX, mouthY);
      ctx.rotate(e.fireAngle || 0);
      const len = e.fireRange || 115;
      const spread = e.fireSpread || 32;
      const flick = Math.sin(time * 32) * 7;

      // Outer orange-red roaring flame cone
      const flG = ctx.createLinearGradient(0, 0, len, 0);
      flG.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
      flG.addColorStop(0.28, 'rgba(250, 204, 21, 0.92)');
      flG.addColorStop(0.68, 'rgba(234, 88, 12, 0.78)');
      flG.addColorStop(1, 'rgba(153, 27, 27, 0)');
      ctx.fillStyle = flG;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(len * 0.55, -spread * 0.85 + flick * 0.5, len + flick, -spread * 0.45);
      ctx.quadraticCurveTo(len + 16 + flick, 0, len + flick, spread * 0.45);
      ctx.quadraticCurveTo(len * 0.55, spread * 0.85 - flick * 0.5, 0, 6);
      ctx.closePath();
      ctx.fill();

      // Glowing white-yellow core tongue + animated ember sparks
      ctx.fillStyle = 'rgba(255, 253, 230, 0.82)';
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.quadraticCurveTo(len * 0.42, -spread * 0.35, len * 0.65 + flick * 0.5, 0);
      ctx.quadraticCurveTo(len * 0.42, spread * 0.35, 0, 3);
      ctx.closePath();
      ctx.fill();
      for (let ei = 0; ei < 5; ei++) {
        const t = ((time * 3.5 + ei * 0.21) % 1);
        const ex = t * len;
        const ey = Math.sin(time * 18 + ei * 2.1) * spread * 0.45 * t;
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(ex, ey, 2.5 + (1 - t) * 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(e.x, e.y - hopY);

    // Villainous fiery crimson-purple energy aura
    const aura = ctx.createRadialGradient(0, -56, 8, 0, -56, 68);
    aura.addColorStop(0, noticed ? 'rgba(250, 204, 21, 0.55)' : 'rgba(225, 29, 72, 0.42)');
    aura.addColorStop(0.6, 'rgba(234, 88, 12, 0.2)');
    aura.addColorStop(1, 'rgba(147, 51, 234, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(0, -56, 68, 0, Math.PI * 2); ctx.fill();

    ctx.scale(e.facing || -1, 1);
    const ebSprite = getSprite('sprite_evil_bunny');
    if (ebSprite) {
      const targetH = 118;
      const targetW = targetH * (ebSprite.naturalWidth / Math.max(1, ebSprite.naturalHeight));
      const squash = 1 + Math.sin(time * 14) * 0.03;
      ctx.save();
      ctx.scale(squash, 2 - squash);
      if (hit) ctx.filter = 'brightness(2.2)';
      ctx.drawImage(ebSprite, -targetW * 0.5, -targetH + 4, targetW, targetH);
      ctx.restore();
    } else {
      drawGiantAngryBunny(ctx, 0, 0, { facing: 1, hopHeight: 0, time, scale: 1.7 });
    }
    ctx.restore();

    // Clear visual alerts for the Killer Bunny states!
    ctx.save();
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0f172a';
    if (e.state === 'noticed_warn' || e.state === 'noticed_attack') {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 17px Trebuchet MS';
      const txt = e.state === 'noticed_warn' ? '! HE NOTICED YOU — GET OUT OF THE WAY!!' : '🔥 FIRE BLAST — DODGE!!';
      ctx.strokeText(txt, e.x, e.y - hopY - 128);
      ctx.fillText(txt, e.x, e.y - hopY - 128);
    } else if (e.cornerSweep) {
      ctx.fillStyle = '#fb923c';
      ctx.font = 'bold 15px Trebuchet MS';
      ctx.strokeText('🔥 TURNING FRONT — WATCH THE FIRE!!', e.x, e.y - hopY - 126);
      ctx.fillText('🔥 TURNING FRONT — WATCH THE FIRE!!', e.x, e.y - hopY - 126);
    } else if (e.onFarSide) {
      ctx.fillStyle = '#86efac';
      ctx.font = 'bold 14px Trebuchet MS';
      ctx.strokeText('OTHER SIDE! RUN TO MIDDLE & SLASH!', e.x, e.y - hopY - 126);
      ctx.fillText('OTHER SIDE! RUN TO MIDDLE & SLASH!', e.x, e.y - hopY - 126);
    }
    ctx.restore();
  }

  function drawWaterProjectile(ctx, p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    const wg = ctx.createLinearGradient(-22, 0, 14, 0);
    wg.addColorStop(0, 'rgba(186, 230, 253, 0)');
    wg.addColorStop(0.55, 'rgba(56, 189, 248, 0.92)');
    wg.addColorStop(1, '#ffffff');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(0, -10, 15, 0);
    ctx.quadraticCurveTo(0, 10, -22, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(8, -2 + Math.sin(time * 24) * 2, 3.2, 0, Math.PI * 2);
    ctx.arc(-6, 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWaterGunPickup(ctx, x, y, time) {
    const bob = Math.sin(time * 5.2) * 5;
    ctx.save();
    const g = ctx.createRadialGradient(x, y + bob, 4, x, y + bob, 36);
    g.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
    g.addColorStop(0.55, 'rgba(56, 189, 248, 0.45)');
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y + bob, 36, 0, Math.PI * 2); ctx.fill();
    drawItemIcon(ctx, 'water_gun', x, y + bob, 46);
    ctx.fillStyle = '#bae6fd'; ctx.strokeStyle = '#0c4a6e'; ctx.lineWidth = 3;
    ctx.font = 'bold 12px Trebuchet MS'; ctx.textAlign = 'center';
    ctx.strokeText('WATER GUN!', x, y - 30 + bob);
    ctx.fillText('WATER GUN!', x, y - 30 + bob);
    ctx.restore();
  }

  // ==================== PROJECTILES, PICKUPS & REALISTIC ICONS ====================
  function drawArrowProjectile(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(14, 0); ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(10, -5); ctx.lineTo(10, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-12, -5.5); ctx.lineTo(-15, 0); ctx.lineTo(-12, 5.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawDartProjectile(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-8, -2.6, 16, 5.2);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(8, -2.6); ctx.lineTo(22, 0); ctx.lineTo(8, 2.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath(); ctx.moveTo(-20, -6.5); ctx.lineTo(-6, -2.6); ctx.lineTo(-6, 2.6); ctx.lineTo(-20, 6.5); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawProjectile(ctx, p, time) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(time * 10);
    if (p.kind === 'bone') {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(-10, -3.2, 20, 6.4);
      ctx.beginPath(); ctx.arc(-11, -3.5, 3.8, 0, Math.PI * 2); ctx.arc(-11, 3.5, 3.8, 0, Math.PI * 2);
      ctx.arc(11, -3.5, 3.8, 0, Math.PI * 2); ctx.arc(11, 3.5, 3.8, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'slide_ball') {
      const bg = ctx.createRadialGradient(-4, -4, 2, 0, 0, p.r || 13);
      bg.addColorStop(0, '#fda4af'); bg.addColorStop(0.5, '#e11d48'); bg.addColorStop(1, '#881337');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(0, 0, p.r || 13, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'venom') {
      const vg = ctx.createRadialGradient(-2, -2, 1, 0, 0, p.r || 11);
      vg.addColorStop(0, '#dcfce7'); vg.addColorStop(0.5, '#22c55e'); vg.addColorStop(1, '#14532d');
      ctx.fillStyle = vg;
      ctx.beginPath(); ctx.arc(0, 0, p.r || 11, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'apple') {
      const r = p.r || 12;
      const ag = ctx.createRadialGradient(-3, -3, 2, 0, 0, r);
      ag.addColorStop(0, '#fca5a5'); ag.addColorStop(0.45, '#dc2626'); ag.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.ellipse(4, -r, 5, 2.5, -0.4, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'boss_slimeball') {
      const r = p.r || 16;
      const sg = ctx.createRadialGradient(-4, -4, 2, 0, 0, r);
      if (p.reflected) {
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.45, '#38bdf8');
        sg.addColorStop(0.85, '#10b981');
        sg.addColorStop(1, '#0c4a6e');
      } else {
        sg.addColorStop(0, '#ecfccb');
        sg.addColorStop(0.45, '#4ade80');
        sg.addColorStop(0.85, '#16a34a');
        sg.addColorStop(1, '#14532d');
      }
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      // Glossy slime sheen + icy ring if reflected!
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.ellipse(-5, -5, 5, 3, -0.4, 0, Math.PI * 2); ctx.fill();
      if (p.reflected) {
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (p.kind === 'evil_orb') {
      const r = p.r || 15;
      const og = ctx.createRadialGradient(-3, -3, 2, 0, 0, r + 4);
      if (p.reflected) {
        og.addColorStop(0, '#ffffff');
        og.addColorStop(0.45, '#38bdf8');
        og.addColorStop(0.85, '#818cf8');
        og.addColorStop(1, 'rgba(56, 189, 248, 0)');
      } else {
        og.addColorStop(0, '#ffe4e6');
        og.addColorStop(0.4, '#f43f5e');
        og.addColorStop(0.75, '#7e22ce');
        og.addColorStop(1, 'rgba(88, 28, 135, 0)');
      }
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'fireball') {
      const r = p.r || 14;
      const fg = ctx.createRadialGradient(-3, -3, 2, 0, 0, r + 4);
      fg.addColorStop(0, '#fffbeb');
      fg.addColorStop(0.4, '#facc15');
      fg.addColorStop(0.75, '#ea580c');
      fg.addColorStop(1, 'rgba(153, 27, 27, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'roar_wave') {
      const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, p.r || 16);
      rg.addColorStop(0, '#fffbeb'); rg.addColorStop(0.5, '#f59e0b'); rg.addColorStop(1, '#b45309');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, p.r || 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, (p.r || 16) + 3, 0, Math.PI * 2); ctx.stroke();
    } else if (p.kind === 'rock') {
      const rg = ctx.createRadialGradient(-4, -4, 2, 0, 0, p.r || 14);
      rg.addColorStop(0, '#94a3b8'); rg.addColorStop(0.55, '#475569'); rg.addColorStop(1, '#1e293b');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(0, 0, p.r || 14, 0, Math.PI * 2); ctx.fill();
    } else {
      const tg = ctx.createRadialGradient(-2, -2, 1, 0, 0, p.r || 10);
      tg.addColorStop(0, '#bbf7d0'); tg.addColorStop(0.6, '#22c55e'); tg.addColorStop(1, '#14532d');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.arc(0, 0, p.r || 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#14532d'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawTreasureChest(ctx, x, y, opened, time) {
    ctx.save();
    ctx.translate(x, y);
    drawSoftShadow(ctx, 0, 5, 36, 8, 0.36);
    if (!opened) {
      const g = ctx.createRadialGradient(0, -18, 6, 0, -18, 48);
      g.addColorStop(0, 'rgba(253, 224, 71, 0.65)'); g.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -18, 48, 0, Math.PI * 2); ctx.fill();
    }
    const chG = ctx.createLinearGradient(-30, -28, 30, 4);
    chG.addColorStop(0, '#9a5b2c'); chG.addColorStop(1, '#542c11');
    ctx.fillStyle = chG;
    roundRect(ctx, -30, -28, 60, 32, 5); ctx.fill();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-20, -28, 7, 32); ctx.fillRect(13, -28, 7, 32);
    if (!opened) {
      ctx.fillStyle = '#b46f38';
      roundRect(ctx, -33, -44, 66, 18, 7); ctx.fill();
      ctx.fillStyle = '#fde047';
      roundRect(ctx, -7, -34, 14, 14, 3); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 12px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('OPEN CHEST!', 0, -54 + Math.sin(time * 6) * 3);
    } else {
      ctx.fillStyle = '#6e3d19';
      roundRect(ctx, -32, -62, 64, 24, 5); ctx.fill();
      ctx.fillStyle = '#1e1024';
      ctx.fillRect(-26, -34, 52, 10);
    }
    ctx.restore();
  }

  function drawBowPickup(ctx, x, y, time) {
    const bob = Math.sin(time * 5) * 5;
    ctx.save();
    const g = ctx.createRadialGradient(x, y + bob, 4, x, y + bob, 32);
    g.addColorStop(0, 'rgba(253, 224, 71, 0.5)'); g.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y + bob, 32, 0, Math.PI * 2); ctx.fill();
    drawItemIcon(ctx, 'bow', x, y + bob, 44);
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.font = 'bold 12px Trebuchet MS';
    ctx.textAlign = 'center';
    ctx.strokeText('BOW & ARROWS!', x, y - 28 + bob);
    ctx.fillText('BOW & ARROWS!', x, y - 28 + bob);
    ctx.restore();
  }

  function drawReflectShieldPickup(ctx, x, y, time, falling) {
    const bob = falling ? 0 : Math.sin(time * 5) * 5;
    ctx.save();
    if (falling) {
      // Shimmering vertical fall streak from the ceiling!
      const stG = ctx.createLinearGradient(x, Math.max(0, y - 140), x, y);
      stG.addColorStop(0, 'rgba(186, 230, 253, 0)');
      stG.addColorStop(1, 'rgba(186, 230, 253, 0.72)');
      ctx.fillStyle = stG;
      ctx.fillRect(x - 14, Math.max(0, y - 140), 28, Math.min(140, y));
    }
    const g = ctx.createRadialGradient(x, y + bob, 5, x, y + bob, 38);
    g.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
    g.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y + bob, 38, 0, Math.PI * 2); ctx.fill();
    drawItemIcon(ctx, 'reflect_shield', x, y + bob, 48);
    if (!falling) {
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 3;
      ctx.font = 'bold 12px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.strokeText('REFLECT SHIELD!', x, y - 30 + bob);
      ctx.fillText('REFLECT SHIELD!', x, y - 30 + bob);
    }
    ctx.restore();
  }

  function drawHeartPickup(ctx, x, y, time) {
    drawHeart(ctx, x, y + Math.sin(time * 5) * 4, 18, true);
  }

  function drawItemIcon(ctx, itemId, cx, cy, size) {
    const s = (size || 40) / 40;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);

    if (itemId === 'sap_1' || itemId === 'sap_2') {
      const g = ctx.createRadialGradient(-4, -3, 1.5, 0, 2, 14);
      g.addColorStop(0, '#fef08a'); g.addColorStop(0.5, '#f59e0b'); g.addColorStop(1, '#92400e');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 2, 13, 0, Math.PI * 2); ctx.fill();
      if (itemId === 'sap_2') {
        ctx.beginPath(); ctx.arc(9, -6, 6.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (itemId === 'glue') {
      const g = ctx.createLinearGradient(-12, -10, 12, 14);
      g.addColorStop(0, '#fde047'); g.addColorStop(0.6, '#f59e0b'); g.addColorStop(1, '#b45309');
      ctx.fillStyle = g;
      roundRect(ctx, -12, -10, 24, 24, 6); ctx.fill();
      ctx.fillStyle = '#b91c1c';
      roundRect(ctx, -10, -17, 20, 8, 3); ctx.fill();
      ctx.fillStyle = '#fefce8';
      ctx.fillRect(-10, -2, 20, 10);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 8px Trebuchet MS';
      ctx.textAlign = 'center';
      ctx.fillText('GLUE', 0, 6);
    } else if (itemId === 'iron') {
      const g = ctx.createLinearGradient(-15, -14, 16, 14);
      g.addColorStop(0, '#f1f5f9'); g.addColorStop(0.5, '#94a3b8'); g.addColorStop(1, '#334155');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-15, 8); ctx.lineTo(-10, -12); ctx.lineTo(8, -14); ctx.lineTo(16, 2); ctx.lineTo(4, 14); ctx.closePath(); ctx.fill();
    } else if (itemId === 'coal') {
      const g = ctx.createLinearGradient(-14, -14, 15, 14);
      g.addColorStop(0, '#64748b'); g.addColorStop(0.45, '#1e293b'); g.addColorStop(1, '#020617');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(-12, -8); ctx.lineTo(2, -14); ctx.lineTo(15, -4); ctx.lineTo(12, 12); ctx.lineTo(-4, 14); ctx.closePath(); ctx.fill();
    } else if (itemId === 'electronics') {
      const g = ctx.createLinearGradient(-15, -11, 15, 11);
      g.addColorStop(0, '#15803d'); g.addColorStop(1, '#14532d');
      ctx.fillStyle = g;
      roundRect(ctx, -15, -11, 30, 22, 3); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-11, -5); ctx.lineTo(-3, -5); ctx.moveTo(4, 5); ctx.lineTo(12, 5); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-5, -6, 10, 12);
      ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(8, -11); ctx.lineTo(14, -18); ctx.stroke();
    } else if (itemId === 'potion') {
      const g = ctx.createRadialGradient(-4, 2, 2, 0, 5, 14);
      g.addColorStop(0, '#5eead4'); g.addColorStop(0.55, '#9333ea'); g.addColorStop(1, '#3b0764');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 5, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-4, -13, 8, 9);
      ctx.fillStyle = '#92400e'; ctx.fillRect(-5, -18, 10, 6);
      drawStar(ctx, 10, -9, 4.5, '#fef08a');
    } else if (itemId === 'sharp_iron') {
      const g = ctx.createLinearGradient(-14, 14, 14, -15);
      g.addColorStop(0, '#475569'); g.addColorStop(0.55, '#cbd5e1'); g.addColorStop(1, '#ffffff');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-14, 12); ctx.lineTo(-4, -2); ctx.lineTo(14, -15); ctx.lineTo(8, 6); ctx.lineTo(-4, 14); ctx.closePath(); ctx.fill();
    } else if (itemId === 'wood') {
      const g = ctx.createLinearGradient(-15, -9, 15, 9);
      g.addColorStop(0, '#9c6644'); g.addColorStop(1, '#583101');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 9, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e5cfa8';
      ctx.beginPath(); ctx.ellipse(-11, 4, 5, 7, -0.3, 0, Math.PI * 2); ctx.fill();
    } else if (itemId === 'bat_goop') {
      const g = ctx.createRadialGradient(-4, -2, 2, 0, 2, 13);
      g.addColorStop(0, '#86efac'); g.addColorStop(0.55, '#7c3aed'); g.addColorStop(1, '#3b0764');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 2, 13, 0, Math.PI * 2); ctx.fill();
    } else if (itemId === 'tape') {
      const g = ctx.createRadialGradient(-4, -4, 3, 0, 0, 14);
      g.addColorStop(0, '#f1f5f9'); g.addColorStop(0.6, '#94a3b8'); g.addColorStop(1, '#475569');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(8, 4, 9, 5.5);
    } else if (itemId === 'sword') {
      ctx.rotate(-0.65);
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(-3, 6, 6, 11);
      ctx.fillStyle = '#d97706'; ctx.fillRect(-10, 3, 20, 4);
      const blG = ctx.createLinearGradient(-4, 0, 4, 0);
      blG.addColorStop(0, '#94a3b8'); blG.addColorStop(0.5, '#ffffff'); blG.addColorStop(1, '#64748b');
      ctx.fillStyle = blG;
      ctx.beginPath(); ctx.moveTo(-4, 3); ctx.lineTo(-3, -14); ctx.lineTo(0, -20); ctx.lineTo(3, -14); ctx.lineTo(4, 3); ctx.closePath(); ctx.fill();
    } else if (itemId === 'diamonds') {
      const g = ctx.createLinearGradient(-12, -15, 12, 15);
      g.addColorStop(0, '#ecfeff'); g.addColorStop(0.45, '#38bdf8'); g.addColorStop(1, '#0369a1');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(14, -3); ctx.lineTo(0, 15); ctx.lineTo(-14, -3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(7, -3); ctx.lineTo(0, 2); ctx.lineTo(-7, -3); ctx.closePath(); ctx.fill();
    } else if (itemId === 'shield') {
      const g = ctx.createLinearGradient(-12, -14, 12, 17);
      g.addColorStop(0, '#3b82f6'); g.addColorStop(0.55, '#1d4ed8'); g.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-12, -14); ctx.lineTo(12, -14); ctx.lineTo(12, 2);
      ctx.quadraticCurveTo(0, 17, 0, 17); ctx.quadraticCurveTo(-12, 2, -12, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      drawStar(ctx, 0, -2, 5, '#fde68a');
    } else if (itemId === 'reflect_shield') {
      const g = ctx.createLinearGradient(-13, -15, 13, 17);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#bae6fd'); g.addColorStop(0.75, '#38bdf8'); g.addColorStop(1, '#0284c7');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(-13, -15); ctx.lineTo(13, -15); ctx.lineTo(13, 2);
      ctx.quadraticCurveTo(0, 18, 0, 18); ctx.quadraticCurveTo(-13, 2, -13, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(1, -12); ctx.lineTo(-4, 10); ctx.lineTo(-9, 1); ctx.closePath(); ctx.fill();
      drawStar(ctx, 1, -2, 6, '#ffffff');
    } else if (itemId === 'bow') {
      ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(-4, 0, 15, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(1, -14); ctx.lineTo(1, 14); ctx.stroke();
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(15, 0); ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(10, -4.5); ctx.lineTo(10, 4.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-10, -4.5); ctx.lineTo(-12, 0); ctx.lineTo(-10, 4.5); ctx.closePath(); ctx.fill();
    } else if (itemId === 'dart') {
      ctx.rotate(-0.55);
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(-6, -2.8, 14, 5.6);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.moveTo(8, -2.8); ctx.lineTo(20, 0); ctx.lineTo(8, 2.8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath(); ctx.moveTo(-18, -7.5); ctx.lineTo(-5, -2.8); ctx.lineTo(-5, 2.8); ctx.lineTo(-18, 7.5); ctx.lineTo(-13, 0); ctx.closePath(); ctx.fill();
    } else if (itemId === 'boomerang') {
      const g = ctx.createLinearGradient(-15, -12, 15, 12);
      g.addColorStop(0, '#fde68a'); g.addColorStop(0.55, '#d97706'); g.addColorStop(1, '#78350f');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-15, -11);
      ctx.quadraticCurveTo(6, -10, 16, 11);
      ctx.quadraticCurveTo(4, 15, 0, 2);
      ctx.quadraticCurveTo(-8, -2, -15, -3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (itemId === 'water_gun') {
      ctx.fillStyle = '#0284c7';
      roundRect(ctx, -14, -4, 24, 9, 3); ctx.fill();
      const tg = ctx.createLinearGradient(-12, -14, 6, -4);
      tg.addColorStop(0, '#e0f2fe'); tg.addColorStop(0.5, '#38bdf8'); tg.addColorStop(1, '#0369a1');
      ctx.fillStyle = tg;
      roundRect(ctx, -12, -14, 17, 10, 4); ctx.fill();
      ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#facc15';
      roundRect(ctx, -11, 4, 7, 11, 2); ctx.fill();
      roundRect(ctx, 2, 4, 9, 5, 2); ctx.fill();
      ctx.fillStyle = '#f97316';
      roundRect(ctx, 10, -3, 7, 7, 2); ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.arc(18, 0.5, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  window.BunnyArt = {
    INK,
    roundRect,
    drawPalmTree,
    drawSlide,
    drawEgg,
    drawSapGlob,
    drawGrownup,
    drawBunny,
    drawHeart,
    drawStar,
    drawItemIcon,
    drawPlaygroundRoom,
    drawHouseRoom,
    drawOuterCaveRoom,
    drawDeepCaveRoom,
    drawShopRoom,
    drawDungeonRoom,
    drawSlideDungeonRoom,
    drawSavannahRoom,
    drawSavannahVillageRoom,
    drawSavannahDungeonRoom,
    drawForestRoom,
    drawForestDungeonRoom,
    drawWorkbenchDungeonRoom,
    drawEvilBunnyLairRoom,
    drawPlantEnemy,
    drawWerewolfEnemy,
    drawSpiderEnemy,
    drawCaveMonsterBoss,
    drawZombieEnemy,
    drawSkeletonEnemy,
    drawSlimeBossEnemy,
    drawSlideBoss,
    drawHyenaEnemy,
    drawScorpionEnemy,
    drawArcticFoxEnemy,
    drawSavannahBoss,
    drawAppleTreeEnemy,
    drawForestMiniEnemy,
    drawForestBoss,
    drawBedbugEnemy,
    drawDragonBoss,
    drawEvilBunnyBoss,
    drawProjectile,
    drawArrowProjectile,
    drawDartProjectile,
    drawBoomerangProjectile,
    drawWaterProjectile,
    drawTreasureChest,
    drawHeartPickup,
    drawBowPickup,
    drawReflectShieldPickup,
    drawWaterGunPickup,
    drawGiantAngryBunny,
    getDayNightInfo,
    drawNightActorAtmosphere
  };
})();
