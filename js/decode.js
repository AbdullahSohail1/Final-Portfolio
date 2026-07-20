/* ============================================================
   Decode — coding-style text reveal.
   Every [data-assemble] element arrives like output being
   decoded in a terminal: a cursor sweeps left → right, the
   characters flicker through machine glyphs, then lock into
   the real text one by one. Runs once per element, on scroll.
   Also exposes Decode.scramble(el) for hover micro-glitches.
   ============================================================ */

const Decode = (() => {
  "use strict";

  const SCRAMBLE = "01<>/{}[]=+*#$%&;:_ABCDEF";
  const FRAME = 1000 / 30;              // decode ticks at 30fps

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const active = new WeakSet();         // elements currently animating

  const randGlyph = () => SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0];

  const esc = (s) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  /* ---- core scramble-decode on one element ---- */

  function decode(el, opts = {}) {
    if (active.has(el)) return;
    const text = el.dataset.decodeText || el.textContent;
    if (!el.dataset.decodeText) el.dataset.decodeText = text;
    const chars = [...text];
    const n = chars.length;
    if (!n) { el.classList.add("assembled"); return; }

    /* sweep: each char starts decoding at an offset that grows
       with its index, so the resolve front moves like a cursor */
    const speed = opts.fast ? 0.35 : 1;
    const perChar = Math.min(1.6, Math.max(0.45, n * 0.014)) / n * speed;
    const plan = chars.map((c, i) => {
      if (c === " ") return { start: 0, end: 0 };           // spaces never scramble
      const start = i * perChar * (0.75 + Math.random() * 0.5);
      return { start, end: start + 0.12 + Math.random() * 0.22 * speed };
    });
    const total = plan.reduce((m, p) => Math.max(m, p.end), 0);

    active.add(el);
    el.classList.add("assembled");

    const t0 = performance.now();
    let lastTick = 0;
    let cache = null;

    function tick(now) {
      if (now - lastTick < FRAME) { requestAnimationFrame(tick); return; }
      lastTick = now;
      const t = (now - t0) / 1000;

      let html = "";
      let done = true;
      let run = "";                     // batch resolved chars into one text run
      for (let i = 0; i < n; i++) {
        const c = chars[i];
        const p = plan[i];
        if (c === " " || t >= p.end) {
          run += esc(c);
        } else if (t >= p.start) {
          done = false;
          html += run; run = "";
          html += '<span class="dx-hot">' + esc(randGlyph()) + "</span>";
        } else {
          done = false;
          html += run; run = "";
          html += '<span class="dx-dim">' + esc(randGlyph()) + "</span>";
        }
      }
      html += run;

      if (done || t > total + 0.5) {
        el.textContent = text;
        active.delete(el);
        return;
      }
      if (html !== cache) { el.innerHTML = html; cache = html; }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* quick glitch for hover interactions */
  function scramble(el) {
    if (reduced || active.has(el)) return;
    decode(el, { fast: true });
  }

  /* ---- reveal on scroll ---- */

  function init() {
    const els = document.querySelectorAll("[data-assemble]");

    if (reduced) {
      els.forEach((el) => el.classList.add("assembled"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          /* slight per-element stagger so a section feels like a
             cascade of decodes rather than one simultaneous pop */
          const delay = (e.target.dataset.decodeDelay
            ? +e.target.dataset.decodeDelay
            : Math.random() * 180) | 0;
          setTimeout(() => decode(e.target), delay);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    els.forEach((el) => io.observe(el));
  }

  document.addEventListener("DOMContentLoaded", init);

  return { scramble, decode };
})();

window.Decode = Decode;
