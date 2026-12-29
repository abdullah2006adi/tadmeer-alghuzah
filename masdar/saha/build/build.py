#!/usr/bin/env python3
"""يجمع ساحة التجربة في ملف HTML واحد."""
import base64, json, os, sys, glob
ROOT = '/home/claude/arena'; OLD = '/home/claude'
SRC = f'{ROOT}/src'
OUT = sys.argv[1] if len(sys.argv) > 1 else f'{OLD}/out/arena.html'
def b64(path): return base64.b64encode(open(path, 'rb').read()).decode()
font_dir = f'{OLD}/build/node_modules/@fontsource/cairo/files'
ar_range = 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC'
la_range = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
fonts = []
for w in (700, 800, 900):
    for sub, rng in (('arabic', ar_range), ('latin', la_range)):
        data = b64(f'{font_dir}/cairo-{sub}-{w}-normal.woff2')
        fonts.append("@font-face{font-family:'Cairo';font-style:normal;font-weight:%d;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}" % (w, data, rng))
A = f'{ROOT}/assets'
chars = {os.path.basename(f)[:-4]: b64(f) for f in sorted(glob.glob(f'{A}/chars/*.glb'))}
weapons = {os.path.basename(f)[:-4]: b64(f) for f in sorted(glob.glob(f'{A}/weapons/*.glb'))}
wmeta = {os.path.basename(f)[:-5]: json.load(open(f)) for f in sorted(glob.glob(f'{A}/weapons/*.json'))}
assets = {
    'chars': chars, 'weapons': weapons, 'weaponMeta': wmeta,
    'anims': {'index': json.load(open(f'{A}/anims.json')), 'bin': b64(f'{A}/anims.bin')},
    'hands': b64(f'{A}/hands.glb') if os.path.exists(f'{A}/hands.glb') else None,
    'handsMeta': json.load(open(f'{A}/hands.json')) if os.path.exists(f'{A}/hands.json') else None,
    'handsBin': b64(f'{A}/hands.bin') if os.path.exists(f'{A}/hands.bin') else None,
    'charMeta': json.load(open(f'{A}/charmeta.json')) if os.path.exists(f'{A}/charmeta.json') else {},
    'sounds': {os.path.basename(f)[:-4]: b64(f) for f in sorted(glob.glob(f'{OLD}/snd/clips/*.mp3'))},
}
assets_js = 'const ASSETS = ' + json.dumps(assets, ensure_ascii=False) + ';'
three_js = open(f'{ROOT}/build/three.bundle.min.js', encoding='utf-8').read()
assert '</script' not in three_js.lower()
parts = []
for f in sorted(glob.glob(f'{SRC}/[0-9][0-9]*_*.js')):
    parts.append(f'// ---- {os.path.basename(f)} ----\n' + open(f, encoding='utf-8').read())
game_js = "(function(){\n'use strict';\n" + '\n'.join(parts) + '\n})();'
assert '</script' not in game_js.lower()
html = open(f'{SRC}/template.html', encoding='utf-8').read()
html = html.replace('/*__FONTS__*/', '\n'.join(fonts)).replace('/*__THREE__*/', three_js).replace('/*__ASSETS__*/', assets_js).replace('/*__GAME__*/', game_js)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(html)
sz = lambda d: round(sum(len(v) for v in d.values()) / 1024)
print('written', OUT, round(len(html.encode('utf-8')) / 1024), 'KB', '| chars', sz(chars), 'weapons', sz(weapons), 'anims', len(assets['anims']['bin']) // 1024, 'sounds', sz(assets['sounds']), 'js', len(game_js) // 1024)
