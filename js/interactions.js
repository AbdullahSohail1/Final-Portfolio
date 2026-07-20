/* ============================================================
   Interactions — everything that makes the page feel alive:
     · scroll progress bar (top of page)
     · section nav with live active highlighting
     · hover glitch: badges / links re-decode under the cursor
     · 3D tilt + glare on project cards
     · click-to-copy on the email contact
     · a working terminal (the ` key or the ">_" button)
     · konami code easter egg → data storm
   ============================================================ */

(() => {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ================= scroll progress ================= */

  const progress = document.querySelector(".progress-bar");
  if (progress) {
    let ticking = false;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ================= section nav highlighting ================= */

  const navLinks = [...document.querySelectorAll(".nav-links a")];
  if (navLinks.length) {
    const byId = new Map(navLinks.map((a) => [a.getAttribute("href").slice(1), a]));
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const link = byId.get(e.target.id);
          if (!link) return;
          if (e.isIntersecting) {
            navLinks.forEach((a) => a.classList.remove("active"));
            link.classList.add("active");
          }
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    byId.forEach((_, id) => {
      const sec = document.getElementById(id);
      if (sec) spy.observe(sec);
    });
  }

  /* ================= hover glitch ================= */
  /* small text pieces re-decode when the cursor touches them */

  if (!reduced && window.Decode) {
    document
      .querySelectorAll(".badge, .contact-item, .section-label, .stat-num, .project-tags")
      .forEach((el) => {
        let cool = 0;
        el.addEventListener("pointerenter", () => {
          const now = performance.now();
          if (now - cool < 900) return;
          cool = now;
          Decode.scramble(el);
        });
      });
  }

  /* ================= 3D tilt on project cards ================= */

  if (!reduced && matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".project").forEach((card) => {
      card.classList.add("tiltable");
      const glare = document.createElement("i");
      glare.className = "card-glare";
      card.appendChild(glare);

      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;   // 0..1
        const py = (e.clientY - r.top) / r.height;
        card.style.transform =
          `perspective(900px) rotateY(${(px - 0.5) * 10}deg) rotateX(${(0.5 - py) * 8}deg) translateY(-4px)`;
        glare.style.background =
          `radial-gradient(circle at ${px * 100}% ${py * 100}%, rgba(255,214,10,0.08), transparent 55%)`;
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
        glare.style.background = "none";
      });
    });
  }

  /* ================= click-to-copy email ================= */

  const email = document.querySelector('a[href^="mailto:"]');
  if (email && navigator.clipboard) {
    const address = email.textContent.trim();
    /* wrapper keeps the hint out of the anchor, whose innerHTML
       is rewritten by the decode effect */
    const wrap = document.createElement("span");
    wrap.className = "contact-copy-wrap";
    email.replaceWith(wrap);
    wrap.appendChild(email);
    const hint = document.createElement("span");
    hint.className = "copy-hint";
    hint.textContent = "[ click to copy ]";
    wrap.appendChild(hint);
    email.addEventListener("click", (e) => {
      e.preventDefault();
      navigator.clipboard.writeText(address).then(() => {
        hint.textContent = "[ copied ✓ ]";
        hint.classList.add("copied");
        setTimeout(() => {
          hint.textContent = "[ click to copy ]";
          hint.classList.remove("copied");
        }, 1800);
      });
    });
  }

  /* ================= the terminal ================= */

  const term = document.querySelector(".terminal");
  const termToggle = document.querySelector(".term-toggle");
  const termBody = document.querySelector(".term-body");
  const termInput = document.querySelector(".term-input");

  const DATA = {
    skills: {
      backend: ".NET Core · ASP.NET MVC · Web API · EF Core · LINQ · ADO.NET · WebForms",
      architecture: "Microservices · Clean Architecture · RabbitMQ · Redis · Ocelot · SignalR",
      databases: "SQL Server · Oracle · PostgreSQL · MySQL · MariaDB · MongoDB",
      frontend: "JavaScript · jQuery · Tailwind CSS · HTML / CSS",
    },
    projects: [
      "Port Community System — .NET 8 microservices for Pakistan Single Window",
      "Bill Payments & RTM  — fintech APIs @ TPS Worldwide",
      "E-Rishta            — full backend + DB built from scratch",
      "Edusmartz/Ebizsmartz — SaaS CMS + ERP for universities",
    ],
    experience: [
      "2025—now   Senior Software Engineer @ Pakistan Single Window",
      "2024—2025  Software Engineer (.NET) @ TPS Worldwide",
      "2022—2024  Backend Developer @ Optimfirst",
      "2022       Associate Software Engineer @ E-Creatorz",
    ],
  };

  const COMMANDS = {
    help: () => [
      "available commands:",
      "  whoami        who is this guy",
      "  skills        the instruction set",
      "  experience    the timeline",
      "  projects      compiled work",
      "  contact       reach out",
      "  goto <id>     jump to a section (about, skills, projects, contact...)",
      "  storm         unleash the data field",
      "  sudo hire     do it",
      "  clear         wipe the screen",
    ],
    whoami: () => [
      "Abdullah Sohail — Senior Software Engineer",
      ".NET Core · Microservices · SQL Server · Karachi, PK",
      "4+ years turning raw data into meaningful systems.",
    ],
    skills: () =>
      Object.entries(DATA.skills).map(([k, v]) => `  ${k.padEnd(13)} ${v}`),
    experience: () => DATA.experience.map((l) => "  " + l),
    projects: () => DATA.projects.map((l) => "  " + l),
    contact: () => [
      "  email     abdullahsohail810@gmail.com",
      "  phone     +92 334 2937492",
      "  linkedin  https://www.linkedin.com/in/abdullah-sohail-06002017b/",
    ],
    storm: () => {
      if (window.DataField) {
        for (let i = 0; i < 6; i++) {
          setTimeout(() => DataField.ripple(
            Math.random() * innerWidth,
            Math.random() * innerHeight
          ), i * 180);
        }
      }
      return ["⚡ data storm released"];
    },
    clear: () => {
      termBody.querySelectorAll(".term-line").forEach((l) => l.remove());
      return [];
    },
  };

  function print(lines, cls) {
    lines.forEach((text) => {
      const div = document.createElement("div");
      div.className = "term-line" + (cls ? " " + cls : "");
      div.textContent = text;
      termBody.insertBefore(div, termBody.lastElementChild);
    });
    termBody.scrollTop = termBody.scrollHeight;
  }

  function run(raw) {
    const input = raw.trim();
    print(["visitor@portfolio:~$ " + input], "term-echo");
    if (!input) return;

    const [cmd, ...args] = input.toLowerCase().split(/\s+/);

    if (cmd === "goto") {
      const target = document.getElementById(args[0] || "");
      if (target) {
        print([`→ navigating to #${args[0]}`]);
        setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 250);
      } else {
        print([`section not found: ${args[0] || "(none)"} — try about, skills, projects, contact`], "term-err");
      }
      return;
    }
    if (cmd === "sudo" && args[0] === "hire") {
      print([
        "[sudo] password for visitor: ********",
        "access granted.",
        "→ opening mail client...",
      ]);
      setTimeout(() => { location.href = "mailto:abdullahsohail810@gmail.com?subject=Let's%20work%20together"; }, 900);
      return;
    }
    const fn = COMMANDS[cmd];
    if (fn) print(fn());
    else print([`command not found: ${cmd} — type 'help'`], "term-err");
  }

  if (term && termToggle && termInput) {
    const open = () => {
      term.classList.add("open");
      termToggle.classList.add("hidden");
      termInput.focus();
    };
    const close = () => {
      term.classList.remove("open");
      termToggle.classList.remove("hidden");
      termInput.blur();
    };

    termToggle.addEventListener("click", open);
    term.querySelector(".term-close").addEventListener("click", close);

    termInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        run(termInput.value);
        termInput.value = "";
      } else if (e.key === "Escape") {
        close();
      }
    });

    /* backtick opens it from anywhere */
    window.addEventListener("keydown", (e) => {
      if (e.key === "`" && !e.target.closest("input, textarea")) {
        e.preventDefault();
        term.classList.contains("open") ? close() : open();
      }
    });

    /* clicking the shell body focuses the prompt */
    termBody.addEventListener("click", () => termInput.focus());
  }

  /* ================= konami: ↑↑↓↓←→←→BA ================= */

  const KONAMI = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
  let kIdx = 0;
  window.addEventListener("keydown", (e) => {
    kIdx = e.key === KONAMI[kIdx] ? kIdx + 1 : (e.key === KONAMI[0] ? 1 : 0);
    if (kIdx === KONAMI.length) {
      kIdx = 0;
      if (window.DataField) {
        for (let i = 0; i < 10; i++) {
          setTimeout(() => DataField.ripple(
            Math.random() * innerWidth,
            Math.random() * innerHeight
          ), i * 120);
        }
      }
      document.body.classList.add("overclock");
      setTimeout(() => document.body.classList.remove("overclock"), 4000);
    }
  });
})();
