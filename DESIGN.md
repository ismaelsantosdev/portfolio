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
- Order: Apresentação (headline + lead + actions, 3D avatar stage on the right, giant "Ismael Santos" across the bottom) → Sobre (real photo + who he is + kit) → Google search demo → Projetos (React filter, 2-col grid, invitation tile when count is odd) → Serviços + Como eu trabalho → Contato.
- Breakpoints: 960px (services/about stack), 760px (single column, menu button), 480px (steps single column).

## Components

- Buttons: lime pill for the single primary action (WhatsApp); everything else is a lime text link with chevron.
- Project: image (radius 16) → status dot + label → title → description → stack line → optional "Abrir o site" text link (`.project-link`, only for projects that are online). No card chrome.
- Avatar stage: 4:5, radius 20, background #101012 (same as the portrait's, so it floats). AI-generated 3D-style portrait (`img/avatar.webp`) split into layers: `avatar-base.webp` (irises removed), `avatar-iris.webp`, `avatar-maps.png` (R depth, G eye openings). Depth parallax turns the face slightly toward the cursor; irises move inside the eye openings. The cursor leaves a liquid trail that lays a translucent brand-lime veil (34%) over the portrait, with noisy edge, lens bend of the portrait at the edge and a faint rim. No hint label. Touch: tap/drag reveals. `avatar.webp` is the no-WebGL fallback.
- Hero name: Geist 600 like the logo, tracking -0.02em, centered, sized by JS to 90% of the container width (`NAME_WIDTH` in dust.js). Crisp DOM text at rest; on scroll a canvas takes over and cuts the name into fragments that blow away left to right (~12% lime). Static under reduced motion.
- Sobre: real photo only (`img/ismael-foto.webp`, 3:4, radius 16). No caricatures anywhere on the page.
- Motion: hero entrance (GSAP), search demo (typing, then results un-blur), section reveals on scroll (ScrollTrigger, once), Lenis smooth scroll. Everything static under reduced motion.

## Libraries (no build, ES modules via import map in index.html)

- React 18.3.1 + htm (esm.sh): `js/projects.js` reads the static `<article class="project">` markup and adds the filter. Static list is the no-JS fallback; edit projects in the HTML only.
- `js/avatar.js` (raw WebGL, no dependencies): one fragment shader composites depth parallax, iris layer, the lime underlay and a 2D-canvas trail mask. Layer paths come from `data-*` on `.hero-stage`. Pauses offscreen.
- `js/dust.js` (no dependencies): name fit + scroll disintegration on a 2D canvas.
- Lenis 1.1.13 + GSAP 3.12.5 ScrollTrigger: `js/main.js`. Core (menu, header, search demo) has no external imports so it works if a CDN fails.
