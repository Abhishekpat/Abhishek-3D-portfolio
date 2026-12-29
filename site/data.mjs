// Every fact on the site lives here. Change words here, not in the templates.

export const SITE = 'https://www.abhishek-patil.in';
export const EMAIL = 'abhi.patil19102233@gmail.com';
export const GITHUB = 'https://github.com/Abhishekpat';
export const LINKEDIN = 'https://www.linkedin.com/in/abhishek-patil-175a49243/';
export const RESUME = '/abhishek-patil-resume.pdf';

export const projects = {
  oriel: {
    name: 'Oriel', kind: 'world', page: '/projects/oriel/', live: 'https://oriel-tower.vercel.app', liveText: 'Open the tower',
    say: 'Fly up a seafront tower until the roof lifts away.', drag: 'Drag to fly up the tower',
    made: 'A tower that doesn’t exist, lit in Blender and walked in real-time three.js.',
    film: ['/film/oriel/', 48], img: '/film/oriel/00.webp', alt: 'Oriel, a slim glass tower on a palm-lined seafront at sunset',
  },
  thousand: {
    name: 'Thousand', kind: 'world', page: '/projects/thousand/', live: 'https://thousand-gym.vercel.app', liveText: 'Walk the gym',
    say: 'A whole gym in 1,000 square feet. The roof comes off, then you walk in.', drag: 'Drag to lift the roof off',
    made: 'Eight areas, live mirrors and a working 1,000-second timer. Three.js and Blender.',
    film: ['/film/thousand/', 48], img: '/film/thousand/00.webp', alt: 'The lit blue shopfront of the Thousand gym on a wet street at dusk',
  },
  bebinca: {
    name: 'Bebinca', kind: 'world', note: 'Not online yet',
    say: 'A garden café that opens at breakfast and closes under lamplight.', drag: 'Drag from breakfast to closing time',
    made: 'Two floors, a cake counter and a time slider that moves the sun. Three.js and Blender.',
    film: ['/film/bebinca/', 8], img: '/film/bebinca/03.webp', alt: 'The lamp room of the Bebinca café, with coloured glass lamps over iron tables',
  },
  voicetrace: {
    name: 'VoiceTrace', kind: 'product', page: '/projects/voicetrace/', live: 'https://voicetracee.netlify.app', liveText: 'Open VoiceTrace',
    say: 'Street vendors talk. The account book writes itself.',
    made: 'Speech in many Indian languages becomes item, quantity and amount. React, Node.js, MongoDB, Gemini.',
    img: '/img/work/voicetrace.webp', alt: 'VoiceTrace showing a ledger of chai, samosa and vada pav sales beside a chat with its assistant',
  },
  healthai: {
    name: 'HealthAI', kind: 'product', live: 'https://bright-babka-520bb4.netlify.app', liveText: 'Open HealthAI',
    say: 'Describe a symptom in your own language. Get a clear next step.',
    made: 'Multilingual symptom guidance with its backend on AWS EC2. React, Node.js, Express.',
    img: '/img/work/healthai.webp', alt: 'HealthAI assistant answering a health question in a chat window',
  },
  chat: {
    name: 'Secured Chat App', kind: 'product', note: 'Hackathon project',
    say: 'The group chat that won a hackathon.',
    made: 'Real-time group messaging in React, Node.js, Socket.io and MongoDB. First place, VP Techshala Hackathon.',
    img: '/img/work/chat.webp', alt: 'The Secured Chat App team receiving medals on stage at the VP Techshala Hackathon',
  },
  libre: {
    name: 'Libre', kind: 'client', live: 'https://www.drinklibre.in/', stack: 'Next.js, GSAP, Three.js', bg: '#5A1A30',
    say: 'Alcohol-free wine, sold around a 3D bottle you scroll.', what: 'Sparkling wine without alcohol, from Extremadura in Spain. The storefront is driven by scroll and built around its 3D bottles.',
    img: '/img/work/libre.webp', alt: 'Libre home page with a bottle of alcohol-free Merlot in front of coloured circles',
  },
  watch: {
    name: 'The Watch Scanner', kind: 'client', live: 'https://thewatchscanner.vercel.app', stack: 'Next.js, Shopify', bg: '#0B2A78',
    say: 'Luxury watches from Dubai, every price and photo synced from the live catalogue.', what: 'Pre-owned and unworn luxury watches in Dubai. Prices are charged in dirhams, with dollars and euros shown alongside, and checkout goes straight to the real Shopify cart.',
    img: '/img/work/watch.webp', alt: 'The Watch Scanner home page showing a rose gold Royal Oak on deep blue',
  },
  aeroplane: {
    name: 'Aeroplane Rice', kind: 'client', live: 'https://aeroplanerice.com/', stack: 'Shopify', bg: '#2E2670',
    say: 'A basmati name from Indian kitchens, now with its own online shop.', what: 'Heritage and a complete shop in one site, with separate pages for home cooks comparing varieties and trade buyers choosing a supplier.',
    img: '/img/work/aeroplane.webp', alt: 'Aeroplane Rice home page with bags of La-Taste basmati in a warm kitchen',
  },
  quint: {
    name: 'Quint Home', kind: 'client', live: 'https://www.quinthome.in/', stack: 'Next.js, Shopify, Redis', bg: '#1E2622',
    say: 'Home fragrance out front. Invoices, payments and lost carts at the desk behind.', what: 'A headless storefront over Shopify with PayU and Shiprocket wired in, and a staff desk for GST invoices, payments and abandoned checkouts.',
    img: '/img/work/quint.webp', alt: 'Quint Home page with a glass diffuser lit against black',
  },
  cubbie: {
    name: 'Little Cubbie', kind: 'client', live: 'https://campaign.littlecubbie.com/', stack: 'HTML, Shopify', bg: '#2F7FD6',
    say: 'Tap a toy on a phone and it tells your child a story.', what: 'Story toys with a tiny chip inside. The previews are cut from the real recordings, with captions, and every Buy button goes to the right toy.',
    img: '/img/work/cubbie.webp', alt: 'Little Cubbie page selling a felt Lord Ganesh story toy',
  },
  naari: {
    name: 'Stylish Naari', kind: 'client', live: 'https://stylish-naari.vercel.app/', stack: 'Shopify', bg: '#7B2032',
    say: 'Banarasi sarees from old looms, shown the way they’re worn now.', what: 'Brand guidelines came first and settled every template, so the catalogue can grow by a hundred sarees without the design drifting.',
    img: '/img/work/naari.webp', alt: 'Stylish Naari home page: a woman in a magenta Banarasi saree seated under a red sun',
  },
  sasva: {
    name: 'Sasva', kind: 'client', live: 'https://sasva-parfums.vercel.app/', stack: 'Astro', bg: '#5B5130',
    say: 'A perfume house where every scent arrives with a story.', what: 'An Indian perfume house launching in Dubai and the United States. Campaign film and photography, in a fast static build.',
    img: '/img/work/sasva.webp', alt: 'Sasva Parfums home page with a perfume bottle beside an open book',
  },
  infinity: {
    name: 'Infinity Services', kind: 'client', live: 'https://www.infinitywater.in/', stack: 'Next.js', bg: '#0C5563',
    say: 'Water engineering that begins as a pencil sketch, then fills with colour.', what: 'Water treatment and laboratory equipment from Navi Mumbai, laid out for engineers and procurement teams. Enquiries arrive on WhatsApp already written out.',
    img: '/img/work/infinity.webp', alt: 'Infinity Services home page: a pencil sketch of the Bandra-Worli Sea Link turning into colour',
  },
  shiorra: {
    name: 'Shiorra', kind: 'client', live: 'https://shiorra.com/', stack: 'Node.js, Express, PostgreSQL, Razorpay', bg: '#A8432F',
    say: 'A shop with no platform underneath. Its own cart, payments and admin.', what: 'A wellness store on a server the brand controls. Guest and member carts merge at sign-in, and payments are confirmed by the gateway, never by the browser.',
    img: '/img/work/shiorra.webp', alt: 'Shiorra home page for a joint-care supplement',
  },
  tatvyra: {
    name: 'Tatvyra', kind: 'client', live: 'https://www.tatvyra.com/', stack: 'React, Shopify', bg: '#4B2A7B',
    say: 'Nut butters and honey, with the page and the jar always in agreement.', what: '13 products, 4 ranges and 22 pack sizes, transcribed from the printed catalogue. Only three runtime dependencies, so it stays light.',
    img: '/img/work/tatvyra.webp', alt: 'Tatvyra home page with peanut butter, moringa gummies and honey',
  },
  yobo: {
    name: 'YOBO', kind: 'client', live: 'https://www.yobolovesit.com/', stack: 'Shopify, Node.js', bg: '#8E1236',
    say: 'Redesigned while the shop stayed open.', what: '96 pages generated from the store’s own product data, delivered as a drop-in pack for the live Shopify theme.',
    img: '/img/work/yobo.webp', alt: 'YOBO page headline: The body doesn’t need an occasion',
  },
};

export const roles = [
  { id: 'advizy', q: 'Q1', toy: 'Speed up a slow search', name: 'Advizy.in', role: 'Full Stack Developer', place: 'Mumbai', when: 'Oct 2024 to Jun 2025', from: '2024-10', bg: '#EFE7C9', ink: '#14261D',
    say: 'Reports were slow. I rewrote the queries and added the indexes.',
    points: ['Rewrote slow reporting queries and added MongoDB indexes, so pages load faster for live clients.', 'Turned Figma designs into a reusable React component library for the dashboard.'] },
  { id: 'tcs', q: 'Q2', toy: 'Hunt a bug', name: 'Tata Consultancy Services', short: 'TCS', role: 'Software Engineering Intern', place: 'Mumbai', when: 'Jun to Aug 2025', from: '2025-06', bg: '#123D8C', ink: '#FFFFFF',
    say: 'React and Node.js modules for an enterprise system already in production.',
    points: ['Built React.js and Node.js modules with REST APIs over MongoDB for an enterprise production system.', 'Traced production defects reported by QA to their root cause, inside Agile sprints and code reviews.'] },
  { id: 'deepcytes', q: 'Q3', toy: 'Try the locks', name: 'Deepcytes CyberLabs', short: 'Deepcytes', role: 'Full Stack Developer Intern', place: 'United Kingdom, remote', when: 'Feb to May 2026', from: '2026-02', bg: '#101614', ink: '#7CF0B4',
    say: 'A security product, so every door got a lock: signed-in APIs, access by role.',
    points: ['Shipped MERN modules for a cybersecurity product, including authenticated Express APIs with role-based access control.'] },
  { id: 'digiveritaz', q: 'Q4', toy: 'Get past a rate limit', name: 'DigiVeritaz', role: 'Full Stack Engineer Intern, AI Automation', place: 'Mumbai', when: 'Jun 2026 to now', from: '2026-06', bg: '#E8551C', ink: '#14110F',
    say: 'Nightly crawls kept failing on rate limits. Now each source waits, doubles the wait, and tries again.',
    points: ['Built the ingestion layer of a reputation tool that merges Instagram, Facebook, LinkedIn and Google Search data into one schema, with AI sentiment analysis.', 'Fixed nightly crawl failures caused by API rate limits with exponential backoff and a retry queue for each source.', 'Built AI automation tools and an in-house CRM for the sales team.', 'Built eleven client websites and stores.'] },
];

// The board. In this order every step is a legal knight move, so "Next" always works.
const TOUR = 'oriel f6 thousand d7 bebinca b8 voicetrace a6 healthai b4 chat c2 libre e1 watch g2 aeroplane f4 quint e6 cubbie c7 naari b5 sasva c3 infinity e2 shiorra g1 tatvyra h3 yobo g5 advizy f7 tcs d8 deepcytes b7 digiveritaz a5 sport b3 shot c1 me d3 contact e5'.split(' ');
const EXTRA = { sport: ['win', 'Chess and basketball'], shot: ['win', 'The hoop'], me: ['me', 'About me'], contact: ['me', 'Write to me'] };
export const START = 'g4';
export const items = Array.from({ length: TOUR.length / 2 }, (_, i) => {
  const id = TOUR[i * 2], sq = TOUR[i * 2 + 1], project = projects[id], role = roles.find((r) => r.id === id);
  return { id, sq, project, role, group: project?.kind || (role ? 'role' : EXTRA[id][0]), name: project?.name || role?.short || role?.name || EXTRA[id][1] };
});
export const groups = [['world', '3D worlds'], ['product', 'Products'], ['client', 'Client sites'], ['role', 'Experience'], ['win', 'Wins'], ['me', 'Me']];
export const leap = (a, b) => Math.abs((a.charCodeAt(0) - b.charCodeAt(0)) * (+a[1] - +b[1])) === 2;

// Five photographs, one for each basket.
export const wins = [
  { id: 'hackathon', big: 'Winner', name: 'VP Techshala Hackathon', what: 'First place for the Secured Chat App, a real-time group chat.', w: 1200, h: 800, alt: 'Abhishek’s team on stage receiving medals for their Secured Chat App' },
  { id: 'ideathon', big: 'National finalist', name: 'Ideathon', what: 'One of the teams that made it to the national final, September 2025.', w: 1200, h: 675, alt: 'Abhishek and two teammates at the national Ideathon in September 2025' },
  { id: 'basketball', big: 'State level', name: 'Basketball', what: 'With the college team and their trophy at IEDSSA 2024.', w: 968, h: 714, alt: 'The college basketball team with their trophy at IEDSSA 2024' },
  { id: 'chess', big: 'State level', name: 'Chess', what: 'Picking up a certificate at the IEDSSA sports meet.', w: 1100, h: 825, alt: 'Abhishek receiving a chess certificate at the IEDSSA sports meet' },
  { id: 'prize', big: 'Runner-up', name: 'Final-year project exhibition', what: 'V‑Technovation 2024.', w: 1100, h: 733, alt: 'Abhishek’s team receiving a prize at V-Technovation 2024' },
];
export const also = { big: 'Runner-up', name: 'State Tech Competition' }; // no photograph of this one

// Tools: name, team colour, and where each one was really used. An empty list means everyday kit.
export const tools = [
  ['React', 'front', ['voicetrace', 'healthai', 'chat', 'tatvyra', 'advizy', 'tcs', 'deepcytes']], ['Next.js', 'front', ['libre', 'watch', 'quint', 'infinity']], ['TypeScript', 'front', []], ['JavaScript', 'front', []], ['Tailwind', 'front', []], ['GSAP', 'front', ['libre']], ['Astro', 'front', ['sasva']], ['Figma', 'front', ['advizy']],
  ['three.js', 'dark', ['oriel', 'thousand', 'bebinca', 'libre', 'site']], ['Blender', 'dark', ['oriel', 'thousand', 'bebinca']], ['Gemini', 'dark', ['voicetrace']],
  ['Node.js', 'back', ['voicetrace', 'healthai', 'chat', 'shiorra', 'yobo', 'tcs', 'deepcytes']], ['Express', 'back', ['voicetrace', 'healthai', 'shiorra', 'deepcytes']], ['MongoDB', 'back', ['voicetrace', 'chat', 'advizy', 'tcs', 'deepcytes']], ['PostgreSQL', 'back', ['shiorra']], ['MS SQL', 'back', []], ['Redis', 'back', ['quint']], ['Socket.io', 'back', ['chat']],
  ['Shopify', 'ship', ['watch', 'aeroplane', 'quint', 'cubbie', 'naari', 'tatvyra', 'yobo']], ['Razorpay', 'ship', ['shiorra']], ['AWS', 'ship', ['healthai']], ['Docker', 'ship', []], ['Linux', 'ship', []], ['Git', 'ship', []], ['Vercel', 'ship', ['oriel', 'thousand', 'watch', 'naari', 'sasva']], ['Netlify', 'ship', ['voicetrace', 'healthai', 'site']],
];
