# KungFu Huang: The Last Fist of Sillicon

An original NES-era-inspired arcade martial arts game built with HTML5 Canvas, CSS, and vanilla JavaScript. A fictional, retro-styled prototype with pixel-art character sprites, three stages, and a virtual insert-coin system.

![Title screen](screenshots/title-screen.webp)

## Play

Open `index.html` in a modern browser, or serve the project folder with a local static server. No build tools, dependencies, account, or network connection are required for local play.

Press **5** to insert a virtual coin, then **Enter** to start. On touchscreens, tap the game screen twice or use the coin/start button. The existing game audio begins after a user interaction; use the sound toggle to mute it.

## Controls

| Keyboard | Action |
| --- | --- |
| 5 | Insert virtual coin |
| Enter | Start / retry |
| Left / Right | Move |
| Up | Jump |
| Z | Punch |
| X | Kick |
| C | Block |
| P / Esc | Pause or resume |

On-screen buttons support touch play.

## Campaign

| Stage | Arena | Challenge |
| --- | --- | --- |
| 1 | Lantern Street | Five Alice fighters |
| 2 | Neon Rooftop | Seven tougher Alice fighters |
| 3 | Jade Court | Lori boss encounter |

### Gameplay previews

**Stage 1 — Lantern Street** (staged render from game code)

![Stage 1 battle](screenshots/stage-1.png)

**Stage 2 — Neon Rooftop** (user-provided screenshot)

![Stage 2 rooftop battle](screenshots/stage-2.webp)

**Stage 3 — Jade Court** (user-provided screenshot)

![Final boss battle](screenshots/final-boss.webp)

## Project layout

```text
index.html             Browser entry point
src/style.css          Arcade interface styles
src/game.js            Game logic, controls, rendering and existing audio
assets/sprites/        Jensen, Alice and Lori character sprite sheets
screenshots/           README preview images
.nojekyll              Static GitHub Pages configuration
README.md              Project overview and setup
PUBLISHING.md          GitHub upload and hosting instructions
```

## Hosting on GitHub Pages

See [PUBLISHING.md](PUBLISHING.md) for publishing instructions.

## Project status and attribution

Version 1.2 is a playable browser-game prototype. Sprite assets are AI-generated; screenshots include user-provided captures and one game render. This fictional project is not associated with or endorsed by the people depicted, NVIDIA, Nintendo, or any other publisher. The characters and scenarios are fictional portrayals, not claims about real events or individuals.

No open-source license is assigned in this package. Review relevant rights and permissions, including the use of real people's names and likenesses, before making the repository or game public.
