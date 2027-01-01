#!/usr/bin/env python3
"""يبني لعبة الدرس في جذر المستودع من ملفات الساحة المشتركة (../saha/src) وملفات الدرس (src)."""
import json, os, re, shutil, time
H = os.path.dirname(os.path.abspath(__file__)); S = f'{H}/../saha/src'; OUT = f'{H}/../..'
rd = lambda p: open(p, encoding='utf-8').read()
def sub(t, a, b, n=1):
    assert t.count(a) >= 1, a[:80]
    return t.replace(a, b) if n == 0 else t.replace(a, b, n)
ver = time.strftime('%y%m%d%H%M')
cfg = rd(f'{S}/00_config.js')
hud = rd(f'{S}/11_hud.js')
pl = rd(f'{S}/07_player.js')
# أول حركة بعد حجز المؤشر تأتي أحياناً قفزة كبيرة فينقلب النظر إلى أعلى: نتجاهل ربع الثانية الأول
pl = sub(pl, "if (this.locked) this.lockErrors = 0;", "if (this.locked) { this.lockErrors = 0; this.lockAt = performance.now(); this.mx = this.my = 0; }")
pl = sub(pl, "const mx = e.movementX || 0, my = e.movementY || 0;", "if (performance.now() - (this.lockAt || 0) < 250) return;\n      const mx = e.movementX || 0, my = e.movementY || 0;")
hud = sub(hud, "arrows: new Map(),", "arrows: new Map(), cards: new Map(),")
hud = sub(hud, "const q = $('#qcards'); if (q) q.style.display = 'none';", "this.qWrap = $('#qcards');")
hud = sub(hud, "this.arrowWrap.innerHTML = ''; this.arrows.clear();", "this.arrowWrap.innerHTML = ''; this.arrows.clear(); this.qWrap.innerHTML = ''; this.cards.clear();")
a = hud.index("    const n = Game.required, c = Game.kills;"); b = hud.index("    this.prog.innerHTML = html;")
hud = hud[:a] + """    let html = '<div class="plabel">الأسئلة</div><div class="dots">';
    for (let i = 0; i < Game.required; i++) html += `<i class="${Game.res[i] === true ? 'on' : Game.res[i] === false ? 'no' : i === Game.k ? 'cur' : ''}"></i>`;
    html += '</div>'; if (Game.required > 12) html = `<div class="plabel">الأسئلة</div><div class="qnum"><b>${Math.max(1, Game.k + 1)}</b> من ${Game.required} <i>✓ ${Game.res.filter((x) => x === true).length}</i></div>`;
""" + hud[b:]
hud = sub(hud, "  addFeed(text, cls) {", """  // بطاقة السؤال وفيها الخيارات بألوان اللوحات نفسها وترتيبها
  addQuestion(p) {
    this.qWrap.innerHTML = ''; this.cards.clear();
    const c = el('div', 'qcard');
    c.innerHTML = `<div class="qbody"><div class="qtext">${p.q.pic ? `<span class="qpic">${escapeHtml(p.q.pic)}</span> ` : ''}${escapeHtml(p.q.q)}</div><div class="qans">${p.q.opts.map((o, i) => `<span class="qa" data-i="${i}" style="--o:${OPT_COLORS[i % 3]}">${escapeHtml(optLabel(o))}</span>`).join('')}</div></div>`;
    this.qWrap.appendChild(c); requestAnimationFrame(() => c.classList.add('in')); this.cards.set(p.id, c);
  },
  markAnswer(p, i, ok) { const c = this.cards.get(p.id); if (c) c.querySelector(`.qa[data-i="${i}"]`).classList.add(ok ? 'good' : 'out'); },
  resolveQuestion(p, ok) {
    const c = this.cards.get(p.id); if (!c) return; this.cards.delete(p.id); c.classList.add(ok ? 'ok' : 'bad');
    setTimeout(() => { c.classList.remove('in'); c.classList.add('gone'); setTimeout(() => c.remove(), 400); }, ok ? 1500 : 300);
  },
  addFeed(text, cls) {""")
hud = sub(hud, "Bots.aimInfo()", "Planes.aimInfo()")
hud = sub(hud, "for (const b of Bots.list) {", "for (const b of Planes.list) {\n      if (b.answered || (b.state !== 'enter' && b.state !== 'hover')) continue;")
hud = sub(hud, "b.pos.y + 1.1", "b.pos.y - 1.5")
hud = sub(hud, "Math.abs(y) > 0.92", "Math.abs(y) > 1.05")
hud = sub(hud, "this.dmgWrap.innerHTML = ''; this.feed.innerHTML = '';", "this.dmgWrap.innerHTML = '';")
hud = sub(hud, "Weapons.cur === 'he' || Weapons.state === 'reload' ? 0.35 : 1", "Weapons.state === 'reload' ? 0.35 : 1")
hud = sub(hud, "this.vign = Math.min(0.85, this.vign + 0.25 + amount * 0.02);", "this.vign = Math.min(0.85, this.vign + 0.2 + amount * 0.02); Post.hurt = Math.min(1, Post.hurt + 0.35);")
main = rd(f'{H}/src/12_main.js')
sm = rd(f'{S}/12_main.js'); a = sm.index('    THREE.ShaderChunk.tonemapping_pars_fragment ='); b = sm.index('    renderer.toneMapping = ')
main = main.replace('/*__TONE__*/', sm[a:b].strip())
assets = rd(f'{H}/src/03b_assets.js').replace('/*__WMETA__*/', rd(f'{H}/weaponMeta.json')).replace('/*__VER__*/', ver)
pl = sub(pl, "this.lockErrors++;", "this.lockErrors++; if (this.lockErrors < 3 && Game.state === 'playing') setTimeout(() => { if (!this.locked) this.lock(); }, 350);")
# اهتزاز الكاميرا: ميلان متذبذب ناعم بدل القفز العشوائي
pl = sub(pl, "cam.rotation.set(this.pitch + (this.recoilP + this.punchP) * DEG, this.yaw + (this.recoilY + this.punchY) * DEG, this.punchR);", "const q = performance.now() / 1000, k = Math.min(1.3, sh) * Math.min(1.3, sh), N = (f, o) => Math.sin(q * f + o) * 0.6 + Math.sin(q * f * 1.73 + o * 2.1) * 0.4;\n    cam.rotation.set(this.pitch + (this.recoilP + this.punchP) * DEG + N(47, 1) * k * 0.028, this.yaw + (this.recoilY + this.punchY) * DEG + N(41, 4) * k * 0.022, this.punchR + N(37, 2) * k * 0.035);")
pl = sub(pl, "(sh ? rand(-1, 1) * sh * 0.06 : 0)", "(sh ? rand(-1, 1) * sh * 0.03 : 0)")
pl = sub(pl, "(sh ? rand(-1, 1) * sh * 0.05 : 0)", "(sh ? rand(-1, 1) * sh * 0.025 : 0)")
tch = sub(rd(f'{S}/11_touch.js'), "'استعملت قنبلتك الوحيدة'", "'لك قنبلة جديدة مع السؤال التالي'")
D = lambda n: (n, rd(f'{H}/src/{n}.js'))
P = [('config', cfg), ('dars', rd(f'{H}/src/00_dars.js'))] + [(n, rd(f'{S}/{n}.js')) for n in ('01_util', '02_audio')] + [D('02b_audio'), D('03c_tex'), ('assets', assets), D('04_world'), D('04b_town'), D('04c_maps'), D('05_post'), D('06_fx'), ('player', pl), D('08_hands'), D('08_weapons'), D('09_planes'), D('09b_fall'), D('10_projectiles'), ('hud', hud), ('11_touch', tch), D('11b_editor'), ('main', main)]
# ميزان الصوت: ضغط أخفّ ثم حدّ أعلى يمنع التشوّه، فيبقى الانفجار أقوى ما يُسمع
au = rd(f'{S}/02_audio.js')
au = sub(au, "comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 5;", "comp.threshold.value = -9; comp.knee.value = 8; comp.ratio.value = 3;")
au = sub(au, "this.master.connect(comp); comp.connect(ctx.destination);", "const lim = this.lim = ctx.createDynamicsCompressor(); lim.threshold.value = -1.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12; const out = ctx.createGain(); out.gain.value = 0.97;\n    this.master.connect(comp); comp.connect(lim); lim.connect(out); out.connect(ctx.destination);")
P = [(n, au if n == '02_audio' else t_) for n, t_ in P]
js = "(function(){\n'use strict';\n" + '\n'.join(f'// ---- {n} ----\n{t}' for n, t in P) + '\n})();'
t = rd(f'{S}/template.html')
css = t[t.index('<style>') + 7:t.index('</style>')].replace('/*__FONTS__*/', rd(f'{H}/fonts.css')) + rd(f'{H}/src/dars.css')
hb = t[t.index('<div id="hud">'):t.index('<div id="rotate">')]
page = rd(f'{H}/src/page.html').replace('/*__CSS__*/', css).replace('<!--HUD-->', hb).replace('__VER__', ver)
for d in ('assets', 'icons'): shutil.rmtree(f'{OUT}/{d}', ignore_errors=True)
os.makedirs(f'{OUT}/assets')
shutil.copytree(f'{H}/assets', f'{OUT}/assets', dirs_exist_ok=True)
shutil.copytree(f'{H}/icons', f'{OUT}/icons'); shutil.copy(f'{H}/src/manifest.webmanifest', f'{OUT}/manifest.webmanifest')
shutil.copy(f'{H}/../saha/build/three.bundle.min.js', f'{OUT}/three.js')
open(f'{OUT}/game.js', 'w', encoding='utf-8').write(js); open(f'{OUT}/index.html', 'w', encoding='utf-8').write(page)
print('built', ver)
