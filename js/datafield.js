/* ============================================================
   DataField — "Everything is Data"
   A full-page canvas of drifting machine characters
   (binary / octal / decimal / hex) living in the void.
   The field is alive and interactive:
     · glyphs heat up and scatter away from the cursor
     · hold the mouse down to pull them into a swirling vortex
     · release / click to fire a shockwave ripple through them
     · comets of bright data streak across occasionally
     · the whole field drifts with scroll (parallax)
   Single canvas, glyph-atlas rendering, zero per-particle DOM.
   ============================================================ */

const DataField = (() => {
  "use strict";

  /* ---------------- configuration ---------------- */

  const GLYPHS = "0123456789ABCDEF";          // superset: binary/octal/decimal/hex
  const FONT = '"JetBrains Mono", monospace';
  const DIM_WHITE = "rgba(245,245,240,0.16)";
  const DIM_YELLOW = "rgba(255,214,10,0.20)";
  const BRIGHT = "#ffd60a";
  const ATLAS_CELL = 32;                      // px per glyph cell in the atlas
  const ATLAS_FONT = 22;                      // glyph render size inside a cell
  const EDGE_SPAWN_PER_FRAME = 5;             // replenish rate

  const HOVER_R = 140;                        // cursor repulsion radius
  const VORTEX_R = 250;                       // hold-to-swirl radius
  const WAVE_SPEED = 640;                     // shockwave expansion px/s
  const WAVE_BAND = 70;                       // shockwave influence band

  /* particle states */
  const AMBIENT = 0, DYING = 4;

  /* ---------------- module state ---------------- */

  let canvas, ctx, W, H;
  let atlas;
  let particles = [];
  let targetAmbient = 0;      // desired ambient population
  let densityScale = 1;       // shrinks on weak devices
  let lastTime = 0;
  let fpsAvg = 60;
  let running = false;
  let reduced = false;
  let lastScrollY = 0;

  const mouse = { x: -9999, y: -9999, down: false, sx: 0, sy: 0 };
  const waves = [];   // { x, y, r, power }
  const comets = [];  // { x, y, vx, vy, char, swap }
  let nextComet = 3;  // seconds until the first streak

  /* ---------------- glyph atlas ---------------- */
  /* 3 rows: dim white / dim yellow / bright yellow */

  function buildAtlas() {
    atlas = document.createElement("canvas");
    atlas.width = ATLAS_CELL * GLYPHS.length;
    atlas.height = ATLAS_CELL * 3;
    const a = atlas.getContext("2d");
    a.font = `600 ${ATLAS_FONT}px ${FONT}`;
    a.textAlign = "center";
    a.textBaseline = "middle";
    [DIM_WHITE, DIM_YELLOW, BRIGHT].forEach((color, row) => {
      a.fillStyle = color;
      for (let i = 0; i < GLYPHS.length; i++) {
        a.fillText(GLYPHS[i], i * ATLAS_CELL + ATLAS_CELL / 2, row * ATLAS_CELL + ATLAS_CELL / 2);
      }
    });
  }

  /* ---------------- particles ---------------- */

  function randChar() {
    /* weighted toward binary so the stream reads as machine data */
    const r = Math.random();
    if (r < 0.45) return Math.random() < 0.5 ? 0 : 1;        // '0' | '1'
    if (r < 0.70) return (Math.random() * 10) | 0;           // decimal
    if (r < 0.85) return (Math.random() * 8) | 0;            // octal
    return (Math.random() * 16) | 0;                         // hex
  }

  function makeParticle(x, y, burst) {
    const angle = Math.random() * Math.PI * 2;
    const speed = burst ? 2 + Math.random() * 5 : 0.06 + Math.random() * 0.22;
    return {
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      drift: Math.random() * Math.PI * 2,          // phase for gentle sway
      char: randChar(),
      row: Math.random() < 0.07 ? 1 : 0,           // few faint yellow ones
      size: 6 + Math.random() * 6,
      alpha: 0,
      alphaTarget: 0.5 + Math.random() * 0.5,
      state: AMBIENT,
      settle: burst ? 60 : 0,                      // frames of deceleration
      heat: 0,                                     // 0..1 interaction glow
    };
  }

  function spawnEdge() {
    const side = (Math.random() * 4) | 0;
    let x, y;
    if (side === 0) { x = -10; y = Math.random() * H; }
    else if (side === 1) { x = W + 10; y = Math.random() * H; }
    else if (side === 2) { x = Math.random() * W; y = -10; }
    else { x = Math.random() * W; y = H + 10; }
    const p = makeParticle(x, y, false);
    p.vx = (W / 2 - x) * 0.0004 + (Math.random() - 0.5) * 0.15;
    p.vy = (H / 2 - y) * 0.0004 + (Math.random() - 0.5) * 0.15;
    particles.push(p);
  }

  function computeTargetAmbient() {
    const area = W * H;
    targetAmbient = Math.round(Math.min(2000, Math.max(320, area / 950)) * densityScale);
  }

  /* ---------------- comets: bright data streaks ---------------- */

  function spawnComet() {
    const fromLeft = Math.random() < 0.5;
    const speed = 420 + Math.random() * 320;
    comets.push({
      x: fromLeft ? -30 : W + 30,
      y: H * (0.08 + Math.random() * 0.84),
      vx: fromLeft ? speed : -speed,
      vy: (Math.random() - 0.5) * speed * 0.3,
      char: randChar(),
      swap: 0,
    });
  }

  /* ---------------- render loop ---------------- */

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;

    /* fps watchdog → degrade density gracefully */
    fpsAvg += ((1 / dt) - fpsAvg) * 0.02;
    if (fpsAvg < 40 && targetAmbient > 300) {
      densityScale = Math.max(0.35, densityScale * 0.9);
      computeTargetAmbient();
      fpsAvg = 60;
    }

    ctx.clearRect(0, 0, W, H);

    /* scroll parallax: the stream lags behind the page slightly */
    const sy = window.scrollY;
    const scrollShift = Math.max(-60, Math.min(60, sy - lastScrollY)) * -0.06;
    lastScrollY = sy;

    let ambientCount = 0;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];

      if (p.state === AMBIENT) {
        ambientCount++;
        if (p.settle > 0) { p.settle--; p.vx *= 0.94; p.vy *= 0.94; }
        p.drift += dt * 0.4;
        p.x += p.vx + Math.sin(p.drift) * 0.05;
        p.y += p.vy + Math.cos(p.drift * 0.8) * 0.04 + scrollShift;
        if (p.x < -14) p.x = W + 12; else if (p.x > W + 14) p.x = -12;
        if (p.y < -14) p.y = H + 12; else if (p.y > H + 14) p.y = -12;
        if (p.alpha < p.alphaTarget) p.alpha = Math.min(p.alphaTarget, p.alpha + dt * 0.8);

        /* --- cursor interaction --- */
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const d2 = dx * dx + dy * dy;

        if (mouse.down && d2 < VORTEX_R * VORTEX_R) {
          /* held: pull glyphs into an orbiting ring around the cursor */
          const d = Math.sqrt(d2) || 1;
          const pull = (d - 70) * 0.0018;
          p.vx += (-dx / d) * pull + (-dy / d) * 0.05;
          p.vy += (-dy / d) * pull + (dx / d) * 0.05;
          p.settle = 26;
          p.heat = Math.min(1, p.heat + dt * 3);
        } else if (d2 < HOVER_R * HOVER_R) {
          /* hover: glyphs heat up and scatter out of the way */
          const d = Math.sqrt(d2) || 1;
          const f = 1 - d / HOVER_R;
          p.vx += (dx / d) * f * 0.5;
          p.vy += (dy / d) * f * 0.5;
          p.settle = Math.max(p.settle, 24);
          p.heat = Math.max(p.heat, f);
        }

        /* --- shockwave push --- */
        for (let w = 0; w < waves.length; w++) {
          const wv = waves[w];
          const wx = p.x - wv.x, wy = p.y - wv.y;
          const dist = Math.sqrt(wx * wx + wy * wy) || 1;
          const dd = Math.abs(dist - wv.r);
          if (dd < WAVE_BAND) {
            const imp = wv.power * (1 - dd / WAVE_BAND) * 2.4;
            p.vx += (wx / dist) * imp;
            p.vy += (wy / dist) * imp;
            p.settle = 42;
            p.heat = 1;
          }
        }

        /* hot glyphs flicker through characters rapidly */
        if (Math.random() < 0.002 + p.heat * 0.09) p.char = randChar();
        p.heat = Math.max(0, p.heat - dt * 1.5);

      } else { /* DYING */
        p.alpha -= dt * 1.4;
        if (p.alpha <= 0) { particles.splice(i, 1); continue; }
        p.x += p.vx; p.y += p.vy;
      }

      /* draw from atlas — heated glyphs use the bright row, grow, glow */
      const row = p.heat > 0.15 ? 2 : p.row;
      const s = p.size * (1 + p.heat * 0.7);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha + p.heat * 0.6));
      ctx.drawImage(
        atlas,
        p.char * ATLAS_CELL, row * ATLAS_CELL, ATLAS_CELL, ATLAS_CELL,
        p.x - s / 2, p.y - s / 2, s, s
      );
    }
    ctx.globalAlpha = 1;

    /* --- shockwave rings --- */
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.r += WAVE_SPEED * dt;
      w.power -= dt * 1.4;
      if (w.power <= 0 || w.r > Math.max(W, H) * 1.3) { waves.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.strokeStyle = `rgba(255,214,10,${(w.power * 0.28).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    /* --- comets --- */
    nextComet -= dt;
    if (nextComet <= 0 && comets.length < 2) {
      spawnComet();
      nextComet = 5 + Math.random() * 8;
    }
    for (let i = comets.length - 1; i >= 0; i--) {
      const c = comets[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.swap -= dt;
      if (c.swap <= 0) { c.char = randChar(); c.swap = 0.05; }
      if (c.x < -60 || c.x > W + 60 || c.y < -60 || c.y > H + 60) { comets.splice(i, 1); continue; }
      /* fading glyph trail */
      const ghost = makeParticle(c.x, c.y, false);
      ghost.state = DYING;
      ghost.alpha = 0.35;
      ghost.size = 7;
      ghost.char = c.char;
      ghost.vx = 0; ghost.vy = 0;
      particles.push(ghost);
      /* the head, bright */
      ctx.globalAlpha = 0.95;
      ctx.drawImage(
        atlas,
        c.char * ATLAS_CELL, 2 * ATLAS_CELL, ATLAS_CELL, ATLAS_CELL,
        c.x - 6, c.y - 6, 12, 12
      );
      ctx.globalAlpha = 1;
    }

    /* replenish: new data streams in from the edges */
    if (ambientCount < targetAmbient) {
      const n = Math.min(EDGE_SPAWN_PER_FRAME, targetAmbient - ambientCount);
      for (let i = 0; i < n; i++) spawnEdge();
    }
    /* trim overpopulation from bursts */
    if (particles.length > targetAmbient * 1.7) {
      let excess = particles.length - Math.round(targetAmbient * 1.5);
      for (const p of particles) {
        if (excess <= 0) break;
        if (p.state === AMBIENT) { p.state = DYING; excess--; }
      }
    }

    requestAnimationFrame(frame);
  }

  /* ---------------- input ---------------- */

  function bindInput() {
    window.addEventListener("pointermove", (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }, { passive: true });

    window.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      if (e.target.closest("a, button, input, textarea, select, .terminal")) return;
      mouse.sx = e.clientX;
      mouse.sy = e.clientY;
      /* the hold-vortex only for a real mouse; touch users still get taps */
      if (e.pointerType === "mouse") mouse.down = true;
    });

    const release = (e) => {
      const wasDown = mouse.down;
      mouse.down = false;
      if (e.target && e.target.closest &&
          e.target.closest("a, button, input, textarea, select, .terminal")) return;
      const moved = Math.hypot(e.clientX - mouse.sx, e.clientY - mouse.sy);
      /* tap / click / vortex-release → shockwave */
      if (wasDown || moved < 12) ripple(e.clientX, e.clientY);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", () => { mouse.down = false; });
    window.addEventListener("blur", () => { mouse.down = false; });
    document.addEventListener("mouseleave", () => { mouse.x = -9999; mouse.y = -9999; });
  }

  /* ---------------- public API ---------------- */

  function init() {
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    canvas = document.getElementById("datafield");
    if (!canvas) return;
    ctx = canvas.getContext("2d");

    const size = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W;
      canvas.height = H;
      computeTargetAmbient();
    };
    size();
    buildAtlas();

    /* once the real web font arrives, rebuild glyphs */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(buildAtlas);
    }

    /* seed the initial pool scattered across the viewport */
    for (let i = 0; i < targetAmbient; i++) {
      const p = makeParticle(Math.random() * W, Math.random() * H, false);
      p.alpha = p.alphaTarget * Math.random(); /* staggered fade-in */
      particles.push(p);
    }

    let rt;
    window.addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(size, 200);
    });

    if (!reduced) {
      lastScrollY = window.scrollY;
      bindInput();
      running = true;
      lastTime = performance.now();
      requestAnimationFrame(frame);
    }
  }

  /* the hero's name shatters into data — burst feeds the pool */
  function burst(x, y, count) {
    if (!running) return;
    for (let i = 0; i < count; i++) {
      const p = makeParticle(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 60, true);
      p.alpha = p.alphaTarget;
      p.heat = 1;
      particles.push(p);
    }
  }

  /* a shockwave ripple through the field */
  function ripple(x, y) {
    if (!running) return;
    waves.push({ x, y, r: 8, power: 1 });
    burst(x, y, 10);
  }

  return { init, burst, ripple };
})();

window.DataField = DataField;
document.addEventListener("DOMContentLoaded", DataField.init);
