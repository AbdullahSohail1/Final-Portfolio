# Abdullah Sohail — Portfolio

Interactive personal portfolio for **Abdullah Sohail**, Senior Software Engineer (.NET Core · Microservices · SQL Server).

**Theme:** *everything is data* — a dark, terminal-inspired site where text decodes like machine output and a live character field fills the void behind the page.

🌐 **Live site:** https://final-portfolio-gamma-nine.vercel.app/

---

## Features

- **Laptop boot hero** — scroll-driven GSAP sequence: lid opens, code types out, name forms
- **Data field background** — interactive canvas of binary/hex glyphs (hover, hold, click shockwaves)
- **Coding-style text reveal** — sections decode through machine characters as you scroll
- **The Machine** — skills mapped to PC parts (CPU / RAM / SSD / NIC / GPU) that assemble on view
- **Interactive terminal** — press `` ` `` or the `>_` button (`help`, `whoami`, `skills`, `projects`, `contact`, `goto`, `storm`)
- **Extras** — section nav, scroll progress, 3D project-card tilt, click-to-copy email

## Tech stack

| Layer | Tools |
| --- | --- |
| Markup / style | HTML5, CSS3 |
| Animation | GSAP 3 + ScrollTrigger |
| Canvas | Custom `DataField` particle engine |
| Deploy | Vercel (static) |

No framework, no bundler — open `index.html` or deploy the folder as a static site.

## Project structure

```
portfolio/
├── index.html          # Single-page site
├── css/style.css       # Theme + layout
├── js/
│   ├── datafield.js    # Interactive background
│   ├── decode.js       # Text decode reveal
│   ├── main.js         # Hero + machine (GSAP)
│   └── interactions.js # Terminal, nav, tilt, etc.
├── vercel.json
└── README.md
```

## Local preview

Open `index.html` in a browser, or serve the folder:


## Contact

- **Email:** abdullahsohail810@gmail.com  
- **LinkedIn:** [abdullah-sohail-06002017b](https://www.linkedin.com/in/abdullah-sohail-06002017b/)  
- **Location:** Karachi, Pakistan  

---

© 2026 Abdullah Sohail
