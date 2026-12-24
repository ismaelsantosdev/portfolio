# Design

Minimal dark portfolio, Apple-like restraint. Content (project screenshots) carries the color; the interface stays quiet.

## Tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | #101112 | Page background (brand Carbon Black) |
| `--surface` | #18191b | Raised panels (portrait) |
| `--line` | #2a2c2e | Hairline separators |
| `--ink` | #f5f5f0 | Primary text (brand off-white) |
| `--ink-2` | #b4b7b0 | Body copy |
| `--mute` | #8e918b | Meta, captions |
| `--lime` | #b9ff36 | Primary button, one headline word, focus ring, selection, step numbers. Never section backgrounds. |
| `--amber` | #ffc45c | "Em desenvolvimento" status dot only |

## Type

Geist 400/500/600 (Google Fonts), system fallback. Display: 600, tracking -0.03 to -0.04em, max 6rem. Body 17px/1.6.

## Layout

- Container 1180px + fluid gutter `clamp(16px,5vw,48px)`.
- Section padding `clamp(96px,13vw,168px)`, separated by 1px hairlines.
- Order: Apresentação (giant lime "PORTFÓLIO" running behind the illustrated Ismael in the center, headline "Sites que fazem o seu negócio aparecer." + WhatsApp on the lower left, projects link lower right; no intro copy, the introduction lives only in Sobre) → Sobre (real photo + who he is + kit) → Google search demo → Projetos (React filter, 2-col grid, invitation tile when count is odd) → Serviços + Como eu trabalho → Contato.
- Breakpoints: 960px (services/about stack), 760px (single column, menu button), 480px (steps single column).

## Components

- Buttons: lime pill for the single primary action (WhatsApp); everything else is a lime text link with chevron.
- Project: image (radius 16) → status dot + label → title → description → stack line → optional "Abrir o site" text link (`.project-link`, only for projects that are online). No card chrome.
- Hero character (`.palco`, `js/desenho.js`, `img/hero/`): the illustrated Ismael from the posts, arms crossed, no white sticker outline (he rejected it), no puppet-like limb motion (rejected too). On entry his line art draws itself in lime, then color rises from the bottom; plays once and rests. Reduced motion / no JS / failure: finished art, static.
- Link preview: `img/previa-portfolio.jpg` (1200x630), rendered from the hero without nav and buttons; redo it if the hero changes.
- Hero word (`.hero-name`, "PORTFÓLIO"; appears in sync with the figure, outline then color): Geist 600 in lime, behind the figure, sized by JS to the available width (`NAME_WIDTH` in dust.js). Crisp DOM text at rest; on scroll a canvas takes over and cuts the name into fragments that blow away left to right (~12% lime). Static under reduced motion.
- Sobre: real photo only (`img/ismael-foto.webp`, 3:4, radius 16). The illustrated character stays in the hero.
- Motion: hero entrance (CSS; "aparecer." comes into focus last, from blur), search demo (typing, then results un-blur), section reveals on scroll (ScrollTrigger, once), Lenis smooth scroll. Everything static under reduced motion.

## Libraries (no build, ES modules via import map in index.html)

- React 18.3.1 + htm (esm.sh): `js/projects.js` reads the static `<article class="project">` markup and adds the filter. Static list is the no-JS fallback; edit projects in the HTML only.
- `js/dust.js` (no dependencies): name fit + scroll disintegration on a 2D canvas.
- Lenis 1.1.13 + GSAP 3.12.5 ScrollTrigger: `js/main.js`. Core (menu, header, search demo) has no external imports so it works if a CDN fails.
