<div align="center">

# Ishwari Ugale — Interactive Portfolio

**Technology · Development · Innovation**

A hand-built, scroll-driven portfolio with a WebGL ink background, a scrapbook-style desk, light and dark themes, and a data-driven project showcase with full case-study pages.

![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-88CE02?logo=greensock&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)

</div>

---

## Table of contents

1. [About me](#about-me)
2. [About this portfolio](#about-this-portfolio)
3. [What is on the page](#what-is-on-the-page)
4. [Tech stack](#tech-stack)
5. [How it was developed](#how-it-was-developed)
6. [The Projects experience](#the-projects-experience)
7. [Project structure](#project-structure)
8. [Getting started](#getting-started)
9. [Adding a new project](#adding-a-new-project)
10. [Customising the site](#customising-the-site)
11. [Accessibility, performance and quality](#accessibility-performance-and-quality)
12. [Deployment](#deployment)
13. [Contact](#contact)

---

## About me

I'm **Ishwari Ugale**, a third-year **B.Tech student in Artificial Intelligence and Data Science** at Prof. Ram Meghe Institute of Technology & Research, Badnera, with a diploma in Computer Engineering behind me.

I'm curious about what technology can do and I enjoy turning ideas into things people can use. I'm aiming to become an **ML / AI engineer**, and I'm looking for opportunities where I can build useful products, work with a team and keep learning.

| Area | What I work with |
| --- | --- |
| **Web** | HTML, CSS, JavaScript, React, Tailwind CSS, Node.js, Express, REST APIs |
| **Data** | Python, NumPy, Pandas, Matplotlib, Seaborn, data analysis, ML fundamentals |
| **Databases** | MongoDB, SQL, Firebase |
| **Languages** | Python, Java, C, C++, JavaScript |
| **Tools** | Git, GitHub, VS Code, Postman, Jupyter Notebook, Power BI |

**Recognition:** selected in my college's internal round for Smart India Hackathon 2026, and a participant in college-level hackathons and team projects.

---

## About this portfolio

This is my personal portfolio and also a project in its own right. I wanted something that feels designed rather than templated, so I built it from scratch with **no UI framework**: plain HTML, CSS and JavaScript (ES modules), with **Three.js** for the WebGL background and **GSAP + ScrollTrigger** for animation.

The visual idea is a quiet, editorial "paper and ink" world: a paper-toned light theme, a deep dark theme, thin rules, large light typography, and one warm orange accent. Each section tells a small story as you scroll instead of just stacking content.

---

## What is on the page

| Section | What it does |
| --- | --- |
| **Hero** | A custom GLSL fluid-ink and ribbon background in Three.js, with GSAP editorial typography on top. |
| **About** | An interactive monochrome portrait (a different portrait treatment per theme), the introduction, and a small network graphic of my three areas: web, data and ML. |
| **Desk** | An interactive creative desk. Objects on it open my projects, LinkedIn, contact details, tools and about page. |
| **Education** | A timeline with a flowing blue ink line that runs down from the desk. |
| **Recognition** | Hackathon and technical activity. |
| **Skills** | A scrapbook scene: crumpled-paper desk, a sticky note, and a notebook that opens as you scroll to reveal the skills. |
| **Work** | A pinned **horizontal project showcase** with a stable project bar and a dedicated **case-study page** for every project. |
| **Contact** | A "conversation waiting to happen" scene with email, GitHub, LinkedIn and résumé links, plus copy-to-clipboard. |

Across the whole site: a custom dual-layer cursor (fine pointers only), a light/dark theme switch, a compact pill menu, and reduced-motion fallbacks.

---

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Build tool | **Vite** | Fast dev server and a small, simple production build. |
| Language | **Vanilla JavaScript (ES modules)** | Full control, no framework overhead, and every effect is easy to trace. |
| Markup and style | **HTML5 + modular CSS** | Separate stylesheets per section, driven by shared design tokens. |
| 3D / shaders | **Three.js** | The hero ink background and other canvas scenes. |
| Animation | **GSAP + ScrollTrigger** | Scroll-driven choreography, pinning and the page transitions. |

Only two runtime dependencies: `gsap` and `three`. Vite is the only dev dependency.

---

## How it was developed

I built it in layers, so each step was testable before the next one went on top.

**1. Foundation and design tokens.** Colours, type scale, spacing, z-index layers and motion timings live in `variables.css`. Everything else reads from those variables, which is what makes the light and dark themes a single attribute switch (`data-theme`) instead of two stylesheets.

**2. Structure and semantic HTML.** One page, one `<main>`, and a `<section>` per chapter, each with a proper heading and an `aria-labelledby`. The page is readable with JavaScript off, and the scenes are an enhancement on top.

**3. The hero.** A custom GLSL shader for the ink-and-ribbon background (`scene.js`), orchestrated with GSAP typography (`hero.js`).

**4. Section scenes.** Each chapter got its own module, so no single file knows about the whole page: the portrait, the network graphic, the desk, the ink line through Education, the skills notebook and the contact scene.

**5. Page chrome.** Theme switch, pill menu, header state on scroll and section tracking (`navigation.js`), plus the cursor (`cursor.js`) and shared scroll reveals (`animations.js`).

**6. Redesigning the Projects section.** The first version was a list of cards with category filters and a progress line that drifted with the content. I rebuilt it as a data-driven system: a horizontal pinned showcase, a project bar that is separate from the moving content, real case-study pages with their own URLs, and a "Go Back" that returns to the exact project. The next section explains how.

**7. Polish and testing.** Production builds, keyboard and screen-reader checks, reduced-motion behaviour, light and dark checks, and testing the scroll sequence and routing in a real browser at desktop and phone sizes.

### Principles I followed

- **One source of truth.** Personal settings live in `config.js` and project content in `projects-data.js`, so most edits never touch the HTML.
- **No duplicated systems.** One animation library, one theme system, one set of tokens.
- **Honest content.** Nothing on the page is invented. Missing links and screenshots are simply not shown, and unfinished work is labelled as such.
- **Respect the user.** Reduced-motion support, keyboard access, no scroll-hijacking beyond one clearly pinned section.

---

## The Projects experience

### Horizontal showcase

On wide screens, the Work section pins to the screen and **vertical scrolling moves a sideways track**: the current project slides left and the next one arrives from the right. Parallax, text staggering and the picture reveal are all calculated from one number, how far the track has travelled, so the motion plays smoothly forwards and backwards.

- The scroll distance is **measured from the real track**, so adding a project never needs a code change.
- The **project bar** (project names, counter and the moving orange line) lives outside the track, so it never drifts or overlaps.
- After the last project the pin **releases** and the page continues normally. There is no blank slide and no placeholder.
- On phones, tablets and with reduced motion, it becomes a normal **vertical list** with a tappable project bar.

### Case-study pages

Each project has its own page at `/projects/<id>`, built from one reusable template: header with project number and **Go Back**, hero, problem, solution, features and an interactive step explorer, technologies grouped by area, links, and a **Next project** footer.

- Sections with no data are not drawn, and **GitHub / Live demo buttons appear only if the link exists**.
- Pages work as **direct links and after a refresh**.
- Browser back and forward work, because every step is a real History API entry.

### Go Back

The home page is never unloaded. A case study opens in a full-screen layer on top of it, so the showcase underneath keeps its exact state. Go Back puts the showcase back on that project and shrinks the layer onto its picture. The page behind is made `inert` while a case is open, focus moves to the case title, and `Esc` goes back.

---

## Project structure

```text
ishwari-portfolio/
├── index.html                 # the single page: all sections' markup
├── vite.config.js
├── vercel.json                # rewrites /projects/* to index.html (Vercel)
├── public/
│   ├── _redirects             # same rewrite for Netlify
│   ├── favicon.svg
│   ├── resume/Resume.pdf
│   └── images/
│       ├── ishwari-portrait.png
│       ├── desk/              # desk scene images
│       └── projects/          # project screenshots
└── src/
    ├── main.js                # imports styles, starts every module
    ├── js/
    │   ├── config.js          # personal links and settings
    │   ├── projects-data.js   # ★ all project content
    │   ├── project-store.js   # validation + shared helpers
    │   ├── projects.js        # renders the showcase and project bar
    │   ├── work-scene.js      # pinned horizontal ScrollTrigger scene
    │   ├── case-study.js      # reusable case-study template
    │   ├── project-pages.js   # routing, transitions, Go Back
    │   ├── project-mockups.js # built-in CSS interface illustrations
    │   ├── scene.js, hero.js  # WebGL ink background + hero typography
    │   ├── portrait.js, about-field.js
    │   ├── desk.js, ink-journey.js, skills.js
    │   ├── contact.js, contact-scene.js
    │   └── navigation.js, cursor.js, animations.js, name-gradient.js
    └── styles/
        ├── variables.css      # design tokens (both themes)
        ├── reset.css, global.css, layout.css, components.css, responsive.css
        ├── desk.css, journey.css, skills.css, contact.css, tear.css
        └── work.css, mockups.css, case-study.css
```

---

## Getting started

**Requirements:** Node.js 18 or newer.

```bash
# 1. install dependencies
npm install

# 2. start the dev server
npm run dev

# 3. build for production
npm run build

# 4. preview the production build locally
npm run preview
```

`npm run dev` and `npm run preview` already serve `index.html` for `/projects/*`, so project pages work locally.

---


## Deployment

Case-study URLs are real paths (`/projects/<id>`), so the host must return `index.html` for them.

| Host | What to do |
| --- | --- |
| **Vercel** | Nothing extra. `vercel.json` is included. |
| **Netlify** | Nothing extra. `public/_redirects` is included. |
| **GitHub Pages** | Copy `index.html` to `404.html` after the build, since Pages has no rewrite rules. |

Build command: `npm run build`. Output folder: `dist`.

---

## Contact

- **Email:** thishwariugale@gmail.com
- **GitHub:** [github.com/IshwariUgale-hub](https://github.com/IshwariUgale-hub)
- **LinkedIn:** [Ishwari Ugale](https://www.linkedin.com/in/ishwari-ugale-b4003b350/)

---

<div align="center">

Designed and built by **Ishwari Ugale** · Amravati, India

</div>
