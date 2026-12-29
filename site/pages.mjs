// Turns site/data.mjs into static HTML. Runs from vite.config.js before every build and dev start.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { SITE, EMAIL, GITHUB, LINKEDIN, RESUME, projects, roles, items, groups, wins, also, tools } from './data.mjs';

const P = Object.entries(projects).map(([id, p]) => ({ id, ...p }));
const clients = P.filter((p) => p.kind === 'client');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ext = (href, text, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${href}" target="_blank" rel="noopener">${text}</a>`;

/* ---------- structured data ---------- */
const PERSON = `${SITE}/#person`;
const person = {
  '@type': 'Person', '@id': PERSON, name: 'Abhishek Patil', url: `${SITE}/`, image: `${SITE}/img/me/portrait.webp`,
  jobTitle: 'Full Stack Engineer', description: 'Full stack engineer in Mumbai who builds web products and real-time 3D websites.',
  worksFor: { '@type': 'Organization', name: 'DigiVeritaz', url: 'https://digiveritaz.com/' },
  affiliation: { '@type': 'CollegeOrUniversity', name: 'Shah and Anchor Kutchhi Engineering College' },
  alumniOf: { '@type': 'EducationalOrganization', name: 'Vidyalankar Polytechnic' },
  address: { '@type': 'PostalAddress', addressLocality: 'Mumbai', addressRegion: 'Maharashtra', addressCountry: 'IN' },
  award: ['Winner, VP Techshala Hackathon', 'National Finalist, Ideathon', 'Runner-up, State Tech Competition'],
  knowsAbout: ['React', 'Node.js', 'MongoDB', 'three.js', 'Shopify', 'Next.js'], sameAs: [GITHUB, LINKEDIN.replace(/\/$/, '')],
};
const stub = { '@type': 'Person', '@id': PERSON, name: 'Abhishek Patil', url: `${SITE}/` };
const crumbs = (...items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'], ...items].map(([name, path], i, a) => ({ '@type': 'ListItem', position: i + 1, name, ...(i < a.length - 1 ? { item: SITE + path } : {}) })),
});
const work = (p, path, description) => ({ '@type': 'CreativeWork', name: p.name, url: SITE + path, description, sameAs: p.live, image: `${SITE}${p.img}`, creator: stub });

/* ---------- shell ---------- */
const shell = ({ path, title, desc, og = 'home', ld, body, cls = '', script, head = '', theme = '#17643E' }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Abhishek Patil">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}/img/og/${og}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${theme}">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/anybody.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/src/site.css">
<script>document.documentElement.classList.add('js')</script>
${head}<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld })}</script>
</head>
<body class="${cls}">
<a class="skip" href="#main">Skip to content</a>${path === '/' ? '<a class="skip" href="/?flat">Simple version, no 3D</a>' : ''}
<header class="bar">
  <a class="me" href="/">Abhishek Patil</a>
  <button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav" aria-label="Main">${[['/projects/', 'Projects'], ['/experience/', 'Experience'], ['/achievements/', 'Wins'], ['/about/', 'About']].map(([u, t]) => `<a href="${u}"${path.startsWith(u) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<a class="hire" href="${path === '/' ? '' : '/'}#contact">Hire me</a></nav>
</header>
${body}
<script type="module" src="${script}"></script>
</body>
</html>
`;

const foot = `<footer class="foot">
  <p class="big">Your move.</p>
  <p><a class="btn" href="/#contact">Hire me</a> <a href="mailto:${EMAIL}">${EMAIL}</a> ${ext(LINKEDIN, 'LinkedIn')} ${ext(GITHUB, 'GitHub')} <a href="${RESUME}">Résumé</a></p>
</footer>`;

/* ---------- home ---------- */
const links = (p) => [p.page ? `<a class="btn" href="${p.page}">How I built it</a>` : '', p.live ? ext(p.live, p.liveText || 'Visit the site', p.page ? '' : 'btn') : '', p.note ? `<span class="note">${p.note}</span>` : ''].filter(Boolean).join(' ');
const flat = (src, alt) => `<img class="flat" src="${src}" alt="${esc(alt)}" width="1120" height="700" loading="lazy" decoding="async">`;

const stopHTML = (s) => {
  const sq = `<p class="sq">${s.sq}</p>`, wrap = (cls, inner, img = '') => `<section class="stop ${cls}" id="${s.id}"><div class="panel">${sq}${inner}</div>${img}</section>`;
  if (s.project) {
    const p = s.project;
    return wrap(p.kind, `<h2 tabindex="-1">${p.name}</h2><p class="say">${p.say}</p>${p.film ? `<label class="drag">${p.drag}<input type="range" min="0" max="1000" value="0"></label>` : ''}<p class="made">${p.made || `Built at DigiVeritaz. ${p.stack}`}</p><p class="go">${links(p)}</p>`, flat(p.img, p.alt));
  }
  if (s.role) { const r = s.role; return wrap('role', `<h2 tabindex="-1">${r.name}</h2><p class="say">${r.say}</p><p class="made">${r.role}, ${r.place}<br>${r.when}</p><p class="go"><a class="btn" href="/experience/#${r.id}">${r.toy}</a></p>`); }
  if (s.id === 'sport') return wrap('win', `<h2 tabindex="-1">State level, twice.</h2><p class="say">Chess taught me to see it coming. Basketball taught me to do it anyway.</p><p class="go"><button class="btn" type="button" data-go="shot">Take a shot</button> <a href="/achievements/">All my wins</a></p>`, flat('/img/work/court.webp', 'Abhishek’s college basketball team with their trophy at IEDSSA 2024'));
  if (s.id === 'shot') return wrap('win shot', `<h2 tabindex="-1">Five shots. Five wins.</h2><p class="say" id="tip">Pull the ball back, line the dots up with the ring, let go.</p><div id="card" aria-live="polite"></div><p class="go"><button class="btn" type="button" id="auto">Shoot for me</button> <a href="/achievements/">Just show me the wins</a></p>`);
  if (s.id === 'me') return wrap('me', `<h2 tabindex="-1">I’m Abhishek.</h2><p class="say">Final-year computer engineering student in Mumbai. I’ve worked in four teams while studying.</p><p class="made">I like the whole board: the database, the API, the shop, and the 3D scene that makes someone stop and send the link to a friend.</p><p class="go"><a class="btn" href="/about/">More about me</a> <a href="${RESUME}">Résumé</a></p>`, '');
  return wrap('end', `<h2 class="big" tabindex="-1">Your move.</h2><p class="say">If you have a job, a project or a strange idea, tell me.</p><p class="go"><button class="btn" id="write" type="button">Write to me</button> <a href="mailto:${EMAIL}">${EMAIL}</a></p><p class="go">${ext(LINKEDIN, 'LinkedIn')} ${ext(GITHUB, 'GitHub')} <a href="${RESUME}">Résumé</a></p>`);
};

const form = `<form id="form" novalidate>
      <label>Your name<input name="from_name" autocomplete="name" required></label>
      <label>Your email<input name="from_email" type="email" autocomplete="email" required></label>
      <label>What are you building?<textarea name="message" rows="4" required minlength="10"></textarea></label>
      <button class="btn dark" type="submit">Send it</button>
      <p class="status" role="status"></p>
    </form>`;

const home = () => shell({
  path: '/', cls: 'home', og: 'home', script: '/src/home.js', theme: '#E8551C',
  title: 'Abhishek Patil | Full Stack & Three.js Developer, Mumbai',
  desc: 'Abhishek Patil is a full stack engineer in Mumbai building React and Node.js products, online stores and real-time 3D websites in three.js.',
  ld: [{ '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'Abhishek Patil', alternateName: ['Abhishek Patil Portfolio', 'abhishek-patil.in'], publisher: { '@id': PERSON } }, person],
  head: `<script>if(window.WebGL2RenderingContext&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!/[?&]flat/.test(location.search))document.documentElement.classList.add('live')</script>\n`,
  body: `<canvas id="world" aria-hidden="true"></canvas>
<div id="shade" aria-hidden="true"></div>
<div id="tags" aria-hidden="true"></div>
<main id="main">
  <section class="hero" id="start">
    <div class="panel">
      <h1>Abhishek Patil, full stack engineer and 3D web developer in Mumbai</h1>
      <p class="big">Most portfolios scroll straight down.</p>
      <p class="go"><button class="btn" id="play" type="button">Play</button> <a class="seeall" href="/projects/">See all the work</a> <a href="${RESUME}">Résumé</a></p>
    </div>
    <p class="big turn" id="turn">Knights don’t.</p>
  </section>
  <section class="lobby" id="lobby" aria-label="The board">
    <h2 tabindex="-1">Pick a piece.</h2>
    <p class="say">Everything I’ve made is standing on this board. Choose a piece and the knight will go and capture it.</p>
    <ul class="groups">${groups.map(([g, name]) => { const in_ = items.filter((i) => i.group === g); return `<li><button type="button" data-group="${g}" aria-expanded="false">${name} <span>${in_.length}</span></button><ul class="names">${in_.map((i) => `<li><a href="#${i.id}">${esc(i.name)}</a></li>`).join('')}</ul></li>`; }).join('')}</ul>
    <p class="count" id="count"></p>
  </section>
  ${items.map(stopHTML).join('\n  ')}
</main>
<nav class="next" id="next" aria-label="Next move"><button class="btn line" type="button" id="back">Back to the board</button><p>From here a knight can reach</p><ul></ul></nav>
<div class="dock"><label class="sun">Time of day<input type="range" id="sun" min="0" max="210" value="70"></label><button class="sound" id="sound" type="button" aria-pressed="false">Sound off</button></div>
<dialog id="letter" aria-labelledby="letter-h"><div class="sheet">
  <button class="close" type="button" aria-label="Close">Close</button>
  <h2 id="letter-h">What are we making?</h2>
  ${form}
</div></dialog>`,
});

/* ---------- projects ---------- */
const mosaic = () => {
  const order = ['oriel', 'libre', 'thousand', 'watch', 'voicetrace', 'aeroplane', 'bebinca', 'quint', 'healthai', 'infinity', 'cubbie', 'naari', 'chat', 'sasva', 'shiorra', 'tatvyra', 'yobo'];
  return order.map((id) => {
    const p = projects[id]; const href = p.page || p.live; const out = !p.page && p.live;
    const pic = `<span class="pic"><img src="${p.img}" alt="${esc(p.alt)}" width="1120" height="700" loading="lazy" decoding="async"></span>`;
    const txt = `<span class="txt"><strong>${p.name}</strong><span>${p.say}</span><em>${p.page ? 'How I built it' : p.live ? (p.liveText || 'Visit the site') : p.note}</em></span>`;
    return `<li data-id="${id}">${href ? `<a href="${href}"${out ? ' target="_blank" rel="noopener"' : ''}>` : '<div>'}${pic}${txt}${href ? '</a>' : '</div>'}</li>`;
  }).join('\n');
};
const projectsPage = () => shell({
  path: '/projects/', cls: 'projects', og: 'projects', script: '/src/projects.js', theme: '#0a2418',
  title: 'Projects by Abhishek Patil | 3D Websites & Web Apps',
  desc: 'Real-time 3D walkthroughs, a voice bookkeeping app for street vendors, and brand sites built with three.js, React, Node.js and Shopify.',
  ld: [{ '@type': 'CollectionPage', name: 'Projects', url: `${SITE}/projects/`, author: stub }, crumbs(['Projects', '/projects/'])],
  body: `<main id="main">
  <section class="top"><h1 class="big">Projects</h1><p class="lede"><span class="flatonly">Three 3D worlds, three products and eleven client sites. </span><span class="hint">Roll it in any direction. Open any square.</span></p></section>
  <ol class="mosaic">${mosaic()}</ol>
  <div class="finder" role="group" aria-label="Show only">${[['', 'Everything', P.length], ...groups.slice(0, 3).map(([g, n]) => [g, n, P.filter((p) => p.kind === g).length])].map(([g, n, c], i) => `<button type="button" data-kind="${g}" aria-pressed="${!i}">${n}<span>${c}</span></button>`).join('')}</div>
  <dialog id="look" aria-labelledby="look-h"></dialog>
</main>${foot}`,
});

/* ---------- film case studies ---------- */
const filmPage = ({ id, title, desc, h1, lede, captions, body }) => {
  const p = projects[id];
  return shell({
    path: p.page, cls: `film ${id}`, og: id, script: '/src/page.js', theme: '#0B1B16', title, desc,
    ld: [work(p, p.page, desc), crumbs(['Projects', '/projects/'], [p.name, p.page])],
    head: `<link rel="preload" as="image" href="${p.film[0]}00.webp">\n`,
    body: `<main id="main">
  <section class="reel" data-film="${p.film[0]}" data-count="${p.film[1]}" style="--len:${captions.length + 1}">
    <div class="stick"><img src="${p.film[0]}00.webp" alt="${esc(p.alt)}" width="1200" height="675" fetchpriority="high"><canvas aria-hidden="true"></canvas>
      <div class="title"><h1 class="big">${h1}</h1><p class="lede">${lede}</p></div></div>
    <ol class="caps">${captions.map((c, i) => `<li><img src="${p.film[0]}${String([17, 31, 47][i]).padStart(2, '0')}.webp" alt="" width="1200" height="675" loading="lazy" decoding="async"><p>${c}</p></li>`).join('')}</ol>
  </section>
  ${body(p)}
</main>${foot}`,
  });
};

const oriel = () => filmPage({
  id: 'oriel', title: 'Oriel: Scroll-Driven 3D Tower Walkthrough in Three.js', h1: 'Oriel: a scroll-driven 3D tower walkthrough',
  desc: 'How a 71-frame prerendered approach film hands over to a live three.js walkthrough of a fictional seafront tower, with lighting baked in Blender.',
  lede: 'A seafront tower that doesn’t exist. Keep scrolling and you fly up it.',
  captions: ['The approach is a film: 71 pictures rendered in advance. Scrolling turns them like a flip book, so it looks photographic on any phone.', 'The floors above lift away and level 18 is open to the sky.', 'The last picture and the first live 3D view share one camera position. One fades into the other, and nobody sees the cut.'],
  body: (p) => `<section class="split"><h2>The trick is the light</h2><div><p>Rooms look real because of light bouncing off floors, curtains and ceilings. Working that out live would choke a phone. So the sunlight, shadows and lamp glow are calculated once in Blender and saved into the model. The browser only has to display them.</p><p>That’s why it runs on a laptop without a gaming card.</p></div></section>
  <section class="ledger"><h2>What’s inside</h2><dl>
    <div><dt>The film</dt><dd>71 rendered frames, from the street to the open roof of level 18</dd></div>
    <div><dt>The rooms</dt><dd>One full residence in live three.js, with drag to look around</dd></div>
    <div><dt>The path</dt><dd>A camera on a line through the home. It slows at each stop and a card describes the room</dd></div>
    <div><dt>The controls</dt><dd>A clickable floor plan, a level picker, arrows and a Play button</dd></div>
    <div><dt>The pipeline</dt><dd>Python scripts that build the home, bake the light and export the model, start to finish</dd></div>
  </dl></section>
  <section class="split"><h2>One file changes the client</h2><div><p>Names, prices, sold levels and every camera stop live in a single settings file. A new property means new walls and furniture, not a new website. The same engine already runs a gym and a café.</p><p class="go">${ext(p.live, 'Open the tower', 'btn')} <a href="/projects/thousand/">See the gym</a></p><p class="note">Oriel is a fictional building, made as a demonstration.</p></div></section>`,
});

const thousand = () => filmPage({
  id: 'thousand', title: 'Thousand: 3D Gym Walkthrough Built in Three.js', h1: 'Thousand: a 1,000 sq ft gym in 3D',
  desc: 'A fictional 1,000 sq ft gym in real-time 3D: the roof lifts off, eight areas open up, mirrors reflect live and a 1,000-second timer runs.',
  lede: 'Dusk, a wet street, one lit window. Scroll to take the roof off.',
  captions: ['You arrive the way a member would: from across the road, at the end of the day.', 'The roof lifts, and the whole floor is one picture.', 'Then the camera drops inside and the gym is live. Eight areas, and mirrors that really reflect.'],
  body: (p) => `<section class="clock"><h2>You’ve been here for</h2><p class="led" id="led" role="timer" aria-live="off"><b>0</b> of 1,000 seconds</p><p>The gym runs a working 1,000-second session timer. So does this page, since you opened it.</p></section>
  <section class="strip" aria-label="Six of the eight areas">${[['lane', 'The sled lane'], ['rack', 'The rack'], ['cardio', 'Cardio, facing the street'], ['weights', 'Free weights'], ['change', 'Showers and lockers'], ['desk', 'The front desk']].map(([k, t]) => `<figure><img src="/img/work/thousand-${k}.webp" alt="${t} in the Thousand gym" width="1280" height="720" loading="lazy" decoding="async"><figcaption>${t}</figcaption></figure>`).join('')}</section>
  <section class="split"><h2>Everything is to scale</h2><div><p>A thousand square feet is small. The site lets people see every corner before they join, so the floor plan is measured and every piece of equipment sits where it would really go. Tap a treadmill or a rack and the page tells you what it is.</p><p>The mirrors reflect the live room, not a picture of it.</p><p class="go">${ext(p.live, 'Walk the gym', 'btn')} <a href="/projects/oriel/">See the tower</a></p><p class="note">Thousand is a fictional gym, made as a demonstration.</p></div></section>`,
});

/* ---------- voicetrace ---------- */
const SAY = [
  ['Hindi', 'hi', 'बीस वड़ा पाव बेचे, चार सौ रुपये'], ['Marathi', 'mr', 'वीस वडापाव विकले, चारशे रुपये'], ['Gujarati', 'gu', 'વીસ વડાપાવ વેચ્યા, ચારસો રૂપિયા'],
  ['Kannada', 'kn', 'ಇಪ್ಪತ್ತು ವಡಾ ಪಾವ್ ಮಾರಿದೆ, ನಾನೂರು ರೂಪಾಯಿ'], ['Tamil', 'ta', 'இருபது வடா பாவ் விற்றேன், நானூறு ரூபாய்'], ['Telugu', 'te', 'ఇరవై వడా పావ్ అమ్మాను, నాలుగు వందల రూపాయలు'], ['English', 'en', 'Sold twenty vada pav, four hundred rupees'],
];
const voicetrace = () => {
  const p = projects.voicetrace; const desc = 'VoiceTrace turns speech in Indian languages into structured financial records for street vendors. Built with React, Node.js, MongoDB and Gemini.';
  return shell({
    path: p.page, cls: 'voice', og: 'voicetrace', script: '/src/page.js', theme: '#0B1B16', title: 'VoiceTrace: Voice Bookkeeping for Street Vendors', desc,
    ld: [work(p, p.page, desc), crumbs(['Projects', '/projects/'], [p.name, p.page])],
    body: `<main id="main">
  <section class="talk">
    <h1 class="big">VoiceTrace: bookkeeping by voice for street vendors</h1>
    <p class="lede">Your hands are in the batter. Your customers are waiting. You can still talk.</p>
    <div class="stage" id="stage"><canvas id="wave" aria-hidden="true"></canvas>
      <p class="spoken" id="spoken" lang="hi">${SAY[0][2]}</p>
      <table class="book"><caption>What gets written down</caption><thead><tr><th scope="col">Item</th><th scope="col">Quantity</th><th scope="col">Amount</th><th scope="col">Category</th></tr></thead><tbody><tr><td>Vada pav</td><td>20</td><td>₹400</td><td>Sale</td></tr></tbody></table>
    </div>
    <div class="tongues" role="group" aria-label="Show the sentence in another language">${SAY.map(([n, l, t], i) => `<button type="button" data-lang="${l}" data-text="${esc(t)}" aria-pressed="${!i}">${n}</button>`).join('')}</div>
    <p class="note">An illustration of the idea. The real app listens to your own voice.</p>
  </section>
  <section class="split"><h2>Speech is messy. Accounts can’t be.</h2><div><p>A vendor doesn’t talk in rows and columns. They say it once, quickly, in whichever language comes first. The hard part isn’t hearing the words. It’s turning a loose sentence into a row that adds up at the end of the day.</p><p>VoiceTrace sends the speech through a Gemini pipeline that must answer in a fixed structure: item, quantity, amount, category. Anything that comes back goes in as a record, not as a paragraph.</p></div></section>
  <section class="ledger"><h2>How it runs</h2><dl>
    <div><dt>Listening</dt><dd>Speech in many Indian languages, in the vendor’s own words</dd></div>
    <div><dt>Understanding</dt><dd>Google Gemini, with structured output</dd></div>
    <div><dt>Keeping</dt><dd>Node.js, Express and MongoDB</dd></div>
    <div><dt>Closing up</dt><dd>Scheduled jobs write the day’s financial report every night</dd></div>
    <div><dt>Showing</dt><dd>A React front end</dd></div>
    <div><dt>Making</dt><dd>A team project. <a href="https://github.com/Abhishekpat/Voicetrace/graphs/contributors" target="_blank" rel="noopener">See who built it</a></dd></div>
  </dl><p class="go">${ext(p.live, 'Open VoiceTrace', 'btn dark')} ${ext('https://github.com/Abhishekpat/Voicetrace', 'Read the code')}</p></section>
</main>${foot}`,
  });
};

/* ---------- client sites ---------- */
const clientSites = () => shell({
  path: '/projects/client-sites/', cls: 'clients', og: 'client-sites', script: '/src/ring.js', theme: clients[0].bg,
  title: 'Client Websites Built at DigiVeritaz | Abhishek Patil',
  desc: 'Eleven brand and store sites built during an internship at DigiVeritaz, Mumbai: Next.js, headless Shopify, Astro, Node.js and three.js.',
  ld: [{ '@type': 'CollectionPage', name: 'Client sites built at DigiVeritaz', url: `${SITE}/projects/client-sites/`, author: stub }, crumbs(['Projects', '/projects/'], ['Client sites', ''])],
  body: `<main id="main">
  <section class="top"><h1 class="big">Client sites built at DigiVeritaz</h1><p class="lede">Eleven brands, from a Dubai watch counter to a toy that talks.</p></section>
  <div class="deck">${clients.map((p, i) => `<article class="tile" style="--bg:${p.bg};--i:${i}"><div class="face"><div class="words"><h2>${p.name}</h2><p>${p.what}</p><p class="made">${p.stack}</p><p class="go">${ext(p.live, 'Visit the site', 'btn')}</p></div>${`<img src="${p.img}" alt="${esc(p.alt)}" width="1120" height="700"${i > 1 ? ' loading="lazy"' : ''} decoding="async">`}</div></article>`).join('\n')}</div>
  <div class="ringbar"><button class="btn line" type="button" id="prev" aria-label="Previous site">Back</button><p id="where" role="status"></p><button class="btn line" type="button" id="next1" aria-label="Next site">Next</button><button class="btn" type="button" id="spin">Spin it</button></div>
</main>${foot}`,
});

/* ---------- experience: four jobs, four things to operate ---------- */
const TOYS = {
  advizy: `<h3>Speed up a slow search</h3><p class="how">Pick any square. That’s the record a client is asking for.</p>
    <canvas id="grid" role="img" aria-label="A thousand records as small squares"></canvas>
    <p class="go"><button class="btn dark" type="button" id="find">Find it</button><button class="btn dark line" type="button" id="index" aria-pressed="false">Add an index</button><span class="read" id="looked" role="status"></span></p>`,
  tcs: `<h3>Hunt a bug</h3><p class="how" id="qa">Three desks at ₹12,500 should come to ₹37,500. Test a step to see what comes out of it.</p>
    <ol class="wire" id="wire">${['Form', 'API', 'Service', 'Database', 'Report'].map((n, i) => `<li><button type="button" data-i="${i}"><b>${n}</b><span></span></button></li>`).join('')}</ol>
    <p class="go"><button class="btn" type="button" id="fix" disabled>Fix it</button><button class="btn line" type="button" id="newbug">New bug</button><span class="read" id="tests" role="status"></span></p>`,
  deepcytes: `<h3>Try the locks</h3><p class="how">Choose who you are, then knock on a door.</p>
    <div class="who" role="group" aria-label="Who are you?">${['Nobody', 'Viewer', 'Analyst', 'Admin'].map((n, i) => `<button type="button" data-r="${i}" aria-pressed="${i === 1}">${n}</button>`).join('')}</div>
    <div class="doors" id="doors">${[['GET', '/reports', 1], ['GET', '/scans', 1], ['POST', '/scans', 2], ['GET', '/audit-log', 2], ['GET', '/users', 3], ['POST', '/users', 3], ['DELETE', '/users/7', 3], ['PUT', '/settings', 3]].map(([m, p, n]) => `<button type="button" class="door" data-n="${n}"><i></i><span class="leaf"><b>${m}</b>${p}</span></button>`).join('')}</div>
    <p class="go"><button class="btn" type="button" id="knock">Knock on every door</button><span class="read" id="lock" role="status"></span></p>`,
  digiveritaz: `<h3>Get past a rate limit</h3><p class="how">Four sites, one table. Ask too fast and they shut the gate. Click a lane to rush it.</p>
    <canvas id="lanes" role="img" aria-label="Requests flying from four sources through gates into one table"></canvas>
    <p class="go"><button class="btn dark" type="button" id="hammer" aria-pressed="true">Keep hammering</button><button class="btn dark line" type="button" id="backoff" aria-pressed="false">Wait, then double the wait</button><span class="read" id="rows" role="status"></span></p>`,
};
const experience = () => shell({
  path: '/experience/', cls: 'work', og: 'experience', script: '/src/experience.js', theme: roles[3].bg,
  title: 'Experience: TCS, Deepcytes, DigiVeritaz | Abhishek Patil',
  desc: 'Four roles while studying: DigiVeritaz, Deepcytes CyberLabs, Tata Consultancy Services and Advizy.in. Each one has a small working toy of the job.',
  ld: [{ '@type': 'ProfilePage', url: `${SITE}/experience/`, mainEntity: person }, crumbs(['Experience', '/experience/'])],
  body: `<main id="main"><h1 class="hush">Experience</h1>
  <nav class="quarters" aria-label="Choose a job">${roles.map((r) => `<a href="#${r.id}" style="--bg:${r.bg};--ink:${r.ink}"><b>${r.q}</b> <span>${r.short || r.name}</span></a>`).join('')}</nav>
  <div class="floor">${roles.map((r) => `<section class="shift" id="${r.id}" style="--bg:${r.bg};--ink:${r.ink}"><div class="job"><p class="when">${r.when}</p><h2>${r.name}</h2><p class="role">${r.role}, ${r.place}</p><ul>${r.points.map((x) => `<li>${x}</li>`).join('')}</ul>${r.id === 'digiveritaz' ? '<p class="go"><a href="/projects/client-sites/">See the eleven sites</a></p>' : ''}</div><div class="toy" data-toy="${r.id}">${TOYS[r.id]}<p class="note">A toy version of the real job, with made-up data.</p></div></section>`).join('\n')}</div>
</main>`,
});

/* ---------- wins: photographs on a court ---------- */
const achievements = () => shell({
  path: '/achievements/', cls: 'wins', og: 'wins', script: '/src/wins.js', theme: '#C98F4E',
  title: 'Achievements: Hackathon Winner | Abhishek Patil',
  desc: 'Winner of the VP Techshala Hackathon, national Ideathon finalist, and a state-level player in both chess and basketball.',
  ld: [{ '@type': 'ProfilePage', url: `${SITE}/achievements/`, mainEntity: person }, crumbs(['Achievements', '/achievements/'])],
  body: `<main id="main"><canvas id="court" aria-hidden="true"></canvas><h1 class="big">Wins</h1>
  <ul class="prints">${wins.map((w, i) => `<li><i class="shade"></i><div class="card"><button class="snap" type="button" data-id="${w.id}"><img src="/img/me/${w.id}.webp" alt="${esc(w.alt)}" width="${w.w}" height="${w.h}"${i > 2 ? ' loading="lazy"' : ''} decoding="async" draggable="false"><b>${w.big}</b><span>${w.name}</span></button><i class="back"></i></div></li>`).join('\n  ')}
  <li class="noted"><i class="shade"></i><div class="card"><div class="snap"><b>${also.big}</b><span>${also.name}</span></div><i class="back"></i></div></li></ul>
  <i id="ballshade" aria-hidden="true"></i><canvas id="ball" aria-hidden="true"></canvas>
  <div class="tray"><p>Throw the ball at them. Click a photo to see it up close.</p><button class="btn dark" type="button" id="throw">Throw them all</button><button class="btn dark" type="button" id="tidy">Tidy up</button></div>
  <dialog id="look" aria-labelledby="look-h"></dialog>
</main>`,
});

/* ---------- about: the tools are balls ---------- */
const where = (id) => projects[id]?.name || roles.find((r) => r.id === id)?.name || 'this website';
const about = () => shell({
  path: '/about/', cls: 'about', og: 'about', script: '/src/about.js', theme: '#EFE7C9',
  title: 'About Abhishek Patil | Full Stack Engineer in Mumbai',
  desc: 'Full stack engineer intern at DigiVeritaz, Mumbai, and a final-year computer engineering student. Education, tools, and where each tool was used.',
  ld: [{ '@type': 'ProfilePage', url: `${SITE}/about/`, mainEntity: person }, crumbs(['About', '/about/'])],
  body: `<main id="main">
  <section class="player" id="tools"><div class="bio"><h1 class="big">About Abhishek Patil</h1>
    <p class="lede">I’m a full stack engineer in Chembur, Mumbai, in the last year of a computer engineering degree. I’ve <a href="/experience/">worked in four teams</a> while studying, over more than twenty months.</p>
    <dl id="education"><div><dt>B.Tech, Computer Engineering</dt><dd>Shah and Anchor Kutchhi Engineering College, 2024 to 2027. CGPA 8.71</dd></div><div><dt>Diploma, Computer Engineering</dt><dd>Vidyalankar Polytechnic, 2021 to 2024. 90.57%</dd></div></dl>
    <p class="go"><a class="btn dark" href="/#contact">Hire me</a> <a href="${RESUME}">Résumé</a> ${ext(LINKEDIN, 'LinkedIn')} ${ext(GITHUB, 'GitHub')} <a href="mailto:${EMAIL}">Email</a></p></div>
    <div class="jig"><img src="/img/me/portrait.webp" alt="Abhishek Patil" width="394" height="449" fetchpriority="high"></div>
    <div class="pitbar" id="pitline"><button class="btn dark" type="button" id="shake">Shake them</button><p id="used" role="status">Each ball is a tool I work with. Pick one to see where I used it, or throw it.</p></div>
    <ul class="tools" aria-label="Tools">${tools.map(([n, k, u]) => `<li class="${k}"><button type="button" aria-pressed="false"><span><b>${n}</b></span></button><p>${u.length ? u.map(where).join(', ') : 'Everyday kit'}</p></li>`).join('')}</ul></section>
</main>`,
});

/* ---------- 404 ---------- */
const notFound = () => shell({
  path: '/404.html', cls: 'lost', og: 'home', script: '/src/page.js', title: 'Empty square | Abhishek Patil', desc: 'There is nothing on this square.', ld: [stub],
  head: '<meta name="robots" content="noindex">\n',
  body: `<main id="main"><canvas id="rice" aria-hidden="true"></canvas><section class="top"><h1 class="big">This square is empty.</h1><p class="lede">An old story says a chess player asked a king for rice: one grain on the first square, and double on every square after. While you’re here:</p><p class="go"><button class="btn" id="double" type="button">Double it</button> <a href="/">Back to the board</a></p><p class="count" id="count" role="status">1 grain, square 1 of 64</p></section></main>`,
});

/* ---------- write ---------- */
export const pages = {
  'index.html': home, 'projects/index.html': projectsPage, 'projects/oriel/index.html': oriel, 'projects/thousand/index.html': thousand,
  'projects/voicetrace/index.html': voicetrace, 'projects/client-sites/index.html': clientSites, 'experience/index.html': experience, 'achievements/index.html': achievements, 'about/index.html': about, '404.html': notFound,
};
export function generate(root) {
  for (const [file, render] of Object.entries(pages)) { const f = join(root, file); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, render()); }
  const day = new Date().toISOString().slice(0, 10);
  const urls = Object.keys(pages).filter((f) => f !== '404.html').map((f) => `  <url><loc>${SITE}/${f.replace(/index\.html$/, '')}</loc><lastmod>${day}</lastmod></url>`);
  writeFileSync(join(root, 'public/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
  return Object.keys(pages).map((f) => join(root, f));
}
