# Share images, 1200 x 630. Run "npm run build" and "npm run preview" first, then this.
import time
from playwright.sync_api import sync_playwright
U = 'http://localhost:4173'
CSS = "@font-face{font-family:Anybody;src:url(/fonts/anybody.woff2);font-weight:100 900;font-stretch:50% 150%}@font-face{font-family:Anek;src:url(/fonts/anek.woff2);font-weight:100 800}"
HIDE = '.bar,.lobby,.dock,.next,#tags,.finder,.tray,.pitbar,.globe-on .top,.bio .go,.bio dl,.quarters{display:none!important}.ogx{position:fixed;z-index:9;left:52px;top:44px;color:#fff8e6}.ogx b{display:block;font-family:Anybody;font-weight:900;font-size:104px;line-height:.88;font-stretch:112%;letter-spacing:-.022em}.ogx p{font:600 33px/1.25 Anek;margin-top:22px}'
def card(img, t, s): return f'''<style>{CSS}*{{margin:0}}body{{width:1200px;height:630px;overflow:hidden;background:#0b1b16 url({img}) center/cover;color:#fff8e6;position:relative}}body::after{{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(5,14,12,.88),transparent 66%)}}div{{position:absolute;z-index:2;left:56px;right:56px;bottom:46px}}b{{display:block;font:900 92px/.9 Anybody;font-stretch:112%;letter-spacing:-.02em}}p{{font:600 32px/1.2 Anek;margin-top:20px}}</style><div><b>{t}</b><p>{s}</p></div>'''
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 1200, 'height': 630})
    snap = lambda n: g.screenshot(path=f'public/img/og/{n}.jpg', type='jpeg', quality=86)
    def words(t, s): g.evaluate("([t,s])=>{const d=document.createElement('div');d.className='ogx';d.innerHTML=`<b>${t}</b><p>${s}</p>`;document.body.append(d)}", [t, s])
    g.goto(U + '/robots.txt'); g.evaluate("sessionStorage.board = JSON.stringify({ seen: [], here: 'g4' })")
    g.goto(U + '/?debug'); g.wait_for_function('window.__w'); g.add_style_tag(content=HIDE); g.evaluate('__w.W.sun(12.5)'); time.sleep(4); g.evaluate('__w.W.zoom(1.12)'); time.sleep(1.2); words('Abhishek<br>Patil', 'Full stack engineer and<br>3D web developer, Mumbai'); snap('home')
    g.goto(U + '/projects/'); g.add_style_tag(content=HIDE); time.sleep(1.6); words('Projects', '3D worlds, products<br>and client sites'); snap('projects')
    g.goto(U + '/achievements/'); time.sleep(4.5); g.click('#throw'); g.mouse.move(5, 5); time.sleep(3.2); g.add_style_tag(content=HIDE); snap('wins')
    g.goto(U + '/about/'); time.sleep(5); g.add_style_tag(content=HIDE); snap('about')
    g.goto(U + '/experience/#deepcytes'); g.click('[data-r="2"]'); g.click('#knock'); time.sleep(1.6); g.add_style_tag(content=HIDE + '.work main{grid-template-rows:1fr!important}'); snap('experience')
    for n, i, t, s in [('oriel', '/film/oriel/00.webp', 'Oriel', 'A scroll-driven 3D tower walkthrough by Abhishek Patil'), ('thousand', '/film/thousand/00.webp', 'Thousand', 'A 1,000 sq ft gym in 3D, by Abhishek Patil'), ('voicetrace', '/img/work/voicetrace.webp', 'VoiceTrace', 'Bookkeeping by voice for street vendors'), ('client-sites', '', 'Client sites', 'Eleven brands, built at DigiVeritaz')]:
        g.goto(U + '/robots.txt'); g.set_content(card(i, t, s) if i else card('/img/work/watch.webp', t, s) + '<style>body{background:#0b1b16!important}section{display:grid;grid-template-columns:repeat(3,1fr);position:absolute;inset:0 0 auto}img{width:400px;height:230px;object-fit:cover;display:block}</style><section>' + ''.join(f'<img src=/img/work/{x}.webp>' for x in 'libre aeroplane watch cubbie tatvyra infinity'.split()) + '</section>'); g.wait_for_load_state('networkidle'); g.evaluate('document.fonts.ready'); time.sleep(.4); snap(n)
    b.close()
