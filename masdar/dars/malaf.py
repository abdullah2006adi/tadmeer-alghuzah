#!/usr/bin/env python3
"""يجمع اللعبة كلها في ملف واحد يعمل بنقرتين دون موقع ولا اتصال: python3 malaf.py <الملف الناتج>"""
import base64, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); D = f'{H}/../..'
rd = lambda p: open(p, encoding='utf-8').read(); b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
page = rd(f'{D}/index.html'); parts = []
for r, _, fs in os.walk(f'{D}/assets'):
    for f in sorted(fs):
        n = os.path.relpath(os.path.join(r, f), f'{D}/assets')
        if n != 'hero.webp': parts.append(f'<script>__F[{n!r}]="{b64(os.path.join(r, f))}"</script>')
shim = """<script>(function(){var F=window.__F={},rf=window.fetch;window.fetch=function(u,o){var m=/^assets\\/([^?]+)/.exec(u),d=m&&F[m[1]];if(!d)return rf(u,o);var s=atob(d),n=s.length,a=new Uint8Array(n);while(n--)a[n]=s.charCodeAt(n);var t=/webp$/.test(m[1])?'image/webp':/json$/.test(m[1])?'application/json':'application/octet-stream';return Promise.resolve(new Response(new Blob([a],{type:t})))}})()</script>"""
page = re.sub(r'<link[^>]+(manifest|icon)[^>]*>', '', page)
page = re.sub(r"assets/hero\.webp(\?v=\d+)?", 'data:image/webp;base64,' + b64(f'{D}/assets/hero.webp'), page)
def inl(m): return '<script>' + rd(f"{D}/{m.group(1)}").replace('</script', '<\\/script') + '</script>'
i = re.search(r'<script[^>]+src="three\.js', page).start(); page = page[:i] + shim + ''.join(parts) + page[i:]
page, n = re.subn(r'<script[^>]*src="((?:three|game)\.js)[^"]*"[^>]*></script>', lambda m: inl(m), page); assert n == 2, n
open(sys.argv[1], 'w', encoding='utf-8').write(page); print(round(os.path.getsize(sys.argv[1]) / 1e6, 1), 'MB')
