// The menu on small screens.
const bar = document.querySelector('.bar'), btn = bar.querySelector('.menu'), nav = bar.querySelector('nav'), set = (on) => { bar.classList.toggle('open', on); btn.setAttribute('aria-expanded', on); btn.textContent = on ? 'Close' : 'Menu'; };
btn.addEventListener('click', () => set(!bar.classList.contains('open')));
nav.addEventListener('click', () => set(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('open')) { e.stopImmediatePropagation(); set(false); btn.focus(); } });
