"""Yardım ekranındaki düşman portreleri: oyunun kendi motorundan, vadinin içinde çekilir.

    npx vite --port 3000        (ayrı pencerede)
    py -3 tools/dev/portraits.py
"""
import io, os
from PIL import Image
from playwright.sync_api import sync_playwright

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'portraits')
# tür: (günün saati, bakılan yükseklik oranı, uzaklık, yandan açı, görüş açısı, yürüyüş anı)
SHOTS = {
    'koncolos': (.55, .64, 5.6, .42, 26, .55),
    'cin': (2.9, .62, 6.6, -.40, 26, .9),
    'hortlak': (2.55, .82, 5.2, .36, 24, .7),
    'gulyabani': (2.25, .74, 8.6, -.36, 26, .6),
    'tepegoz': (.25, .70, 15.5, .34, 26, .5),
}
JS = '''([kind, tod, hk, dist, ang, fov]) => { const w = window.world
  w.enemies.clear(); w.labels.clear(); w.tod.cur = w.tod.target = tod; w._clock = () => {}; w.archer.group && (w.archer.group.visible = false)
  w.enemies.spawn({ id: 1, kind, dist: 13, lane: 0, slowMs: 0, boss: kind === 'tepegoz' })
  w.post.on = kind !== 'cin' // alev yakından patlamasın
  const v = [...w.enemies.live.values()][0], H = v.look.head
  w._camera = () => { const p = v.group.position, c = w.camera
    c.position.set(p.x + Math.sin(ang) * dist, p.y + H * hk + .25, p.z + Math.cos(ang) * dist)
    c.fov = fov; c.aspect = 1; c.lookAt(p.x, p.y + H * hk, p.z); c.updateProjectionMatrix(); c.updateMatrixWorld() } }'''

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, channel='chromium', args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 640, 'height': 640})
    pg.goto('http://localhost:3000/tools/dev/scene.html?view=play&tod=1')
    pg.wait_for_function('window.ready===true', timeout=25000)
    os.makedirs(OUT, exist_ok=True)
    for kind, (tod, hk, dist, ang, fov, t) in SHOTS.items():
        pg.evaluate(JS, [kind, tod, hk, dist, ang, fov])
        pg.wait_for_timeout(int(500 + t * 1000))
        im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((288, 288), Image.LANCZOS)
        f = os.path.join(OUT, kind + '.webp')
        im.save(f, quality=84, method=6)
        print(kind, os.path.getsize(f) // 1024, 'KB')
    b.close()
