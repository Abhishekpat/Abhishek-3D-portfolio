# abhishek-patil.in

Abhishek Patil's portfolio. The home page is a chessboard floating off Mumbai with a piece on it for every project, job and win. Pick a piece and a knight goes and captures it, one legal move at a time.

Most pages are played, not scrolled:

- **Projects**: squares on a ball you can roll in any direction
- **Client sites**: a turntable
- **Experience**: four jobs, each with a small working model of the work
- **Wins**: photographs on a basketball court, and a ball to throw at them
- **About**: a pit of balls, one for each tool
- **Oriel, Thousand, VoiceTrace**: case studies that do scroll

Live at [www.abhishek-patil.in](https://www.abhishek-patil.in).

## Run it

```bash
npm install
npm run dev       # local server
npm run build     # static site in dist/
npm run preview   # serve the build
```

Node 22 or newer. The contact form needs three values in `.env`, and in the Netlify environment settings:

```
VITE_APP_EMAILJS_SERVICE_ID=
VITE_APP_EMAILJS_TEMPLATE_ID=
VITE_APP_EMAILJS_PUBLIC_KEY=
```

Without them, the form offers to open the visitor's own email app instead.

## Change something

| To change | Edit |
|---|---|
| Projects, jobs, links, wording on the board | `site/data.mjs` |
| Page layouts, case studies, titles, structured data | `site/pages.mjs` |
| Colours, type, spacing | `src/site.css` |
| The board: clicks, keys, labels | `src/home.js` |
| The 3D scene, camera and hoop game | `src/world/world.js` |
| The pieces | `src/world/toys.js` |
| Light, sea, sky, leather | `src/world/glsl.js` |
| Projects, client sites, experience, wins, about | `src/projects.js`, `ring.js`, `experience.js`, `wins.js`, `about.js` |
| Case study films and the 404 page | `src/page.js` |
| Share images | `tools/og.py` |

The HTML files and the sitemap are generated from `site/` each time Vite starts, so don't edit them by hand.

To add a project, add it to `projects` in `site/data.mjs` and give it a free square in `TOUR`. Neighbours in `TOUR` must be one legal knight move apart. It also needs a piece in `src/world/toys.js`.

## How it stays fast

- three.js loads on the home page only. All 25 pieces are one mesh, with no shadow maps and no post-processing.
- Shadows are the shapes themselves, pressed flat along the light. Reflections are worked out in the board's shader.
- three.js arrives after the headline is on screen. Pictures decode off the main thread and upload one per frame.
- If frames get slow, the canvas drops its resolution by itself. The wins and about pages stop drawing when nothing moves.
- With reduced motion or no WebGL, the same page shows as a normal flat layout. Add `?flat` to the address to see it.
