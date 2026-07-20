/* ============================================
   Landing sequence:
   1. INTRO (auto, on load) — a laptop flips open,
      the screen boots, </> appears, the brackets
      part, the "/" multiplies into slashes and
      they morph into the name.
   2. SCROLL (pinned, scrubbed) — the camera zooms
      into the screen, the laptop chrome dissolves,
      and the name shatters into the data stream.
   3. MACHINE (pinned, scrubbed) — PC parts fly in
      and assemble on a motherboard, one per skill.
   ============================================ */

gsap.registerPlugin(ScrollTrigger);

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.scrollTo(0, 0);

const scene = document.querySelector(".laptop-scene");
const laptop = document.querySelector(".laptop");
const lid = document.querySelector(".lid");
const screen = document.querySelector(".screen");
const screenOff = document.querySelector(".screen-off");
const base = document.querySelector(".base");
const nameEl = document.querySelector(".name");
const markEl = document.querySelector(".mark");
const markSlash = document.querySelector(".mark-slash");
const markLeft = document.querySelector(".mark-left");
const markRight = document.querySelector(".mark-right");
const heroSub = document.querySelector(".hero-sub");
const heroMeta = document.querySelector(".hero-meta");
const scrollHint = document.querySelector(".scroll-hint");

/* ---- split the name into word/char spans ---- */

function splitName() {
  const text = nameEl.dataset.name || nameEl.textContent.trim();
  nameEl.textContent = "";
  text.split(" ").forEach((word) => {
    const wordEl = document.createElement("span");
    wordEl.className = "word";
    [...word].forEach((letter) => {
      const char = document.createElement("span");
      char.className = "char";
      char.innerHTML =
        '<span class="glyph">' + letter + "</span>" +
        '<span class="slash">/</span>';
      wordEl.appendChild(char);
    });
    nameEl.appendChild(wordEl);
  });
}

splitName();

const chars = gsap.utils.toArray(".name .char");
const glyphs = gsap.utils.toArray(".name .glyph");
const slashes = gsap.utils.toArray(".name .slash");

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (reduced) {
  /* final state, no motion: laptop open, name readable */
  gsap.set([markEl, scrollHint, screenOff, ".code-boot"], { autoAlpha: 0 });
  gsap.set(slashes, { autoAlpha: 0 });
  gsap.set([heroSub, heroMeta], { opacity: 1 });
} else {
  initHero();
  buildMachine();
}

function initHero() {
  /* measure while the lid is open (CSS default) so every
     flying slash starts exactly on the big "/" */
  const origin = markSlash.getBoundingClientRect();
  const originX = origin.left + origin.width / 2;
  const originY = origin.top + origin.height / 2;

  chars.forEach((char) => {
    const r = char.getBoundingClientRect();
    char.dataset.dx = originX - (r.left + r.width / 2);
    char.dataset.dy = originY - (r.top + r.height / 2);
  });

  /* landing state: lid shut, screen dead, everything hidden */
  gsap.set(lid, { rotationX: -92 });
  gsap.set(markEl, { autoAlpha: 0 });
  gsap.set(glyphs, { autoAlpha: 0, yPercent: 30 });
  gsap.set(slashes, {
    autoAlpha: 0,
    x: (i) => +chars[i].dataset.dx,
    y: (i) => +chars[i].dataset.dy,
    scale: 3,
    rotation: 0,
  });
  gsap.set(scene, { transformOrigin: "50% 42%" });

  buildHeroTimeline();
}

/* ---------- the whole hero rides the scroll ----------
   flip open → boot → code types out → </> → name → zoom in */

function buildHeroTimeline() {
  const codeLines = gsap.utils.toArray(".code-line");
  gsap.set(codeLines, { clipPath: "inset(0 100% 0 0)" });

  let burstDone = false;

  const tl = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: {
      trigger: ".hero",
      start: "top top",
      end: "+=460%",
      scrub: 1,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate(self) {
        /* the screen content shatters into the data stream */
        if (!burstDone && self.progress > 0.82 && self.direction === 1) {
          burstDone = true;
          if (window.DataField) {
            DataField.burst(window.innerWidth / 2, window.innerHeight / 2, 220);
          }
        } else if (burstDone && self.progress < 0.7) {
          burstDone = false;
        }
      },
    },
  });

  /* phase 1 — the lid flips up and the screen boots */
  tl.to(scrollHint, { autoAlpha: 0, duration: 0.35 }, 0)
    .to(lid, { rotationX: 0, duration: 1.1, ease: "power3.out" }, 0.05)
    .to(screenOff, { autoAlpha: 0.25, duration: 0.07, repeat: 3, yoyo: true }, 0.95)
    .to(screenOff, { autoAlpha: 0, duration: 0.2 }, 1.25)

    /* phase 2 — coding begins: lines type out one by one */
    .to(".code-boot", { autoAlpha: 1, duration: 0.2 }, 1.35);

  codeLines.forEach((line, i) => {
    const len = line.textContent.length;
    tl.to(
      line,
      { clipPath: "inset(0 -2% 0 0)", duration: 0.45, ease: `steps(${len})` },
      1.55 + i * 0.5
    );
  });

  const afterCode = 1.55 + codeLines.length * 0.5 + 0.25;

  /* phase 3 — the program runs: code clears, </> appears */
  tl.to(".code-boot", { autoAlpha: 0, scale: 0.96, duration: 0.35 }, afterCode)
    .fromTo(
      markEl,
      { autoAlpha: 0, scale: 0.72 },
      { autoAlpha: 1, scale: 1, duration: 0.45, ease: "back.out(2)" },
      afterCode + 0.3
    )

    /* phase 4 — brackets part, the "/" multiplies into the name */
    .to(markLeft, { xPercent: -280, autoAlpha: 0, duration: 0.7 }, afterCode + 1.0)
    .to(markRight, { xPercent: 280, autoAlpha: 0, duration: 0.7 }, "<")
    .to(markSlash, { rotation: 360, scale: 1.12, duration: 0.7 }, "<")
    .to(
      slashes,
      {
        autoAlpha: 1,
        x: 0,
        y: 0,
        scale: 1,
        rotation: 720,
        duration: 1.0,
        ease: "power3.out",
        stagger: { each: 0.04, from: "center" },
      },
      afterCode + 1.5
    )
    .to(markSlash, { autoAlpha: 0, scale: 0.35, duration: 0.4 }, afterCode + 1.7)
    .to(
      slashes,
      {
        autoAlpha: 0,
        rotation: "+=90",
        scale: 0.5,
        duration: 0.55,
        stagger: { each: 0.025, from: "center" },
      },
      afterCode + 2.6
    )
    .to(
      glyphs,
      {
        autoAlpha: 1,
        yPercent: 0,
        duration: 0.55,
        ease: "back.out(1.7)",
        stagger: { each: 0.025, from: "center" },
      },
      afterCode + 2.7
    )
    .to(heroSub, { opacity: 1, letterSpacing: "0.35em", duration: 0.6 }, afterCode + 3.3)
    .to(heroMeta, { opacity: 1, duration: 0.5 }, afterCode + 3.5)
    .to({}, { duration: 0.7 }); /* let the name breathe */

  const zoom = afterCode + 4.5;

  /* phase 5 — camera pushes into the screen, chrome melts away */
  tl.to(scene, { scale: 2.7, duration: 2.0 }, zoom)
    .to(base, { autoAlpha: 0, duration: 0.6 }, zoom + 0.45)
    .to(
      lid,
      {
        borderColor: "rgba(42,42,42,0)",
        backgroundColor: "rgba(11,11,11,0)",
        boxShadow: "0 0 0 rgba(0,0,0,0)",
        duration: 0.8,
      },
      zoom + 0.5
    )
    .to(screen, { backgroundColor: "rgba(5,5,5,0)", duration: 0.8 }, zoom + 0.5)

    /* the name dissolves back into raw data */
    .to(
      chars,
      {
        x: () => gsap.utils.random(-340, 340),
        y: () => gsap.utils.random(-260, 260),
        rotation: () => gsap.utils.random(-120, 120),
        autoAlpha: 0,
        duration: 1.0,
        ease: "power2.in",
        stagger: { each: 0.012, from: "random" },
      },
      zoom + 1.15
    )
    .to([heroSub, heroMeta], { autoAlpha: 0, duration: 0.45 }, zoom + 1.25)
    .to({}, { duration: 0.5 }); /* hold before unpinning */
}

/* ---------- 3. the machine: pc parts assemble ---------- */

function buildMachine() {
  /* One-shot assemble (not scrubbed): once the section pins into
     view the chips fly onto the board and STAY there. Scrubbed
     .from() was leaving an empty motherboard when scroll progress
     / refresh got out of sync. */
  gsap.set([".m-label", ".m-heading", ".board"], { autoAlpha: 1 });
  gsap.set(".part-label", { autoAlpha: 0 });
  gsap.set(".cpu", { y: "-90vh", rotation: -160, autoAlpha: 1 });
  gsap.set(".ram1", { x: "90vw", rotation: 28, autoAlpha: 1 });
  gsap.set(".ram2", { x: "100vw", rotation: 28, autoAlpha: 1 });
  gsap.set(".ssd", { x: "-90vw", rotation: -90, autoAlpha: 1 });
  gsap.set(".nic", { y: "-80vh", rotation: 120, autoAlpha: 1 });
  gsap.set(".gpu", { y: "90vh", rotation: -40, autoAlpha: 1 });

  const tl = gsap.timeline({
    defaults: { ease: "power3.out" },
    scrollTrigger: {
      trigger: ".machine",
      start: "top 55%",
      once: true,
    },
  });

  tl.to(".cpu", { y: 0, rotation: 0, duration: 0.9, ease: "power2.out" }, 0)
    .to(".cpu", { scale: 0.94, duration: 0.1, yoyo: true, repeat: 1 }, 0.85)
    .to(".lbl-cpu", { autoAlpha: 1, duration: 0.4 }, 0.9)

    .to(".ram1", { x: 0, rotation: 0, duration: 0.75 }, 0.35)
    .to(".ram2", { x: 0, rotation: 0, duration: 0.75 }, 0.45)
    .to(".lbl-ram", { autoAlpha: 1, duration: 0.4 }, 1.0)

    .to(".ssd", { x: 0, rotation: 0, duration: 0.75 }, 0.7)
    .to(".lbl-ssd", { autoAlpha: 1, duration: 0.4 }, 1.25)

    .to(".nic", { y: 0, rotation: 0, duration: 0.75 }, 1.05)
    .to(".lbl-nic", { autoAlpha: 1, duration: 0.4 }, 1.55)

    .to(".gpu", { y: 0, rotation: 0, duration: 0.9, ease: "power2.out" }, 1.35)
    .to(".lbl-gpu", { autoAlpha: 1, duration: 0.4 }, 2.0)

    .to(".board", {
      boxShadow: "0 34px 90px rgba(0,0,0,0.55), 0 0 90px rgba(255,214,10,0.14)",
      duration: 0.6,
    }, 2.1);
}

/* section reveals are handled by the Decode engine (js/decode.js) —
   every [data-assemble] element is typed out coding-style, flickering
   through machine glyphs before locking into the real text. */
