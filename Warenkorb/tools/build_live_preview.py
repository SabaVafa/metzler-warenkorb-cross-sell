"""Local preview of the cart inside the live-shop shell — the same frame as the "Warum Metzler" prototype.

    python tools/build_live_preview.py [path-to-Why-Metzler/prototype]

Copies the read-only live-shell snapshot (header, footer, live theme CSS, shell images) from the Warum Metzler
prototype into  Warenkorb/live-shell/  and writes  Warenkorb/warenkorb-live.html : live header -> cart (from
warenkorb.html) -> live footer. Live CSS loads first, the cart CSS after (= page CSS in the shop), every cart rule
scoped to .ckx so neither side restyles the other.

LOCAL ONLY. The snapshot is copied live-shop markup/CSS: owner decision O2 of the Warum Metzler project — never
publish it, never push it. Both outputs are in .gitignore. Nothing here is part of the dev hand-off (fuer-entwickler/).
"""
import os, re, shutil, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))            # .../Warenkorb
PROTO = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.expanduser('~'), 'Desktop', 'REPOS', 'Why Metzler', 'prototype')
SNAP = os.path.join(PROTO, 'vendor', 'live-shell-2026-10-17')
OUT_DIR = os.path.join(HERE, 'live-shell')
OUT = os.path.join(HERE, 'warenkorb-live.html')

# 1 · copy the snapshot + the two preview helpers Warum Metzler uses (top-bar clip, "Kategorien" drawer stand-in)
if os.path.isdir(OUT_DIR):
    shutil.rmtree(OUT_DIR)
shutil.copytree(SNAP, OUT_DIR)
shutil.copy(os.path.join(PROTO, 'dist', 'css', 'proto-live.css'), OUT_DIR)
shutil.copy(os.path.join(PROTO, 'dist', 'js', 'proto-live.js'), OUT_DIR)

def read(p):
    return open(p, encoding='utf-8').read()

header = read(os.path.join(OUT_DIR, 'header.html')).replace('@@SHELL@@', 'live-shell/')
footer = read(os.path.join(OUT_DIR, 'footer.html')).replace('@@SHELL@@', 'live-shell/')
body_tag = re.search(r'"body_tag":\s*"(.*?)"\s*,', read(os.path.join(OUT_DIR, 'snapshot.json')), re.S).group(1)
body_tag = body_tag.replace('\\n', ' ').replace('\\"', '"')

# header basket → the cart's drawer + live count (ids the cart script already uses)
header = header.replace('<a href="https://edelstahl-tuerklingel.de/Warenkorb" class="basket-opener"',
                        '<a href="https://edelstahl-tuerklingel.de/Warenkorb" class="basket-opener" id="ckHeadCart"', 1)
header = re.sub(r'(class="basket-opener" id="ckHeadCart".*?</span>\s*</a>)',
                lambda m: m.group(1)[:-len('</a>')] + '<sup class="badge"><em id="ckHeadBadge">0</em></sup></a>', header, count=1, flags=re.S)

# the snapshot's hidden "Vergleichsliste" icon points at the live theme sprite on edelstahl-tuerklingel.de — a
# cross-origin <use> the browser blocks (console error). Its menu is .hidden in the shop, so the reference is dropped.
header = re.sub(r'<use xlink:href="https://edelstahl-tuerklingel\.de/[^"]*icons\.svg[^"]*"></use>', '', header)

# 2 · cart parts from the prototype page
wk = read(os.path.join(HERE, 'warenkorb.html'))
head = wk[:wk.index('<body')]
styles = [m.group(1) for m in re.finditer(r'<style[^>]*>(.*?)</style>', head, re.S)]
base_css, cart_css = styles[0], styles[-1]                                    # [1] = prototype header/footer chrome: not used
fonts = re.search(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>', head)   # engraving preview fonts
body = wk[wk.index('<body'):]
# breadcrumb = the live JTL wrapper #bc-w ("Home › Warenkorb"); the prototype's nav.crumb collides with the live theme's
# own .crumb (hero overlay: absolute, white, !important), so it is not used here
crumb = read(os.path.join(OUT_DIR, 'breadcrumb.html')).replace('<span><span>Wir über uns</span></span>', '<span><span>Warenkorb</span></span>', 1)
main = re.search(r'<main class="ck-main".*?</main>', body, re.S).group(0)
drawer_start = body.index('<div class="ck-drawer"')
drawer = body[drawer_start:body.index('<footer', drawer_start)].strip()
cart_js = re.findall(r'<script>(.*?)</script>', body, re.S)[-1]

def scope(css, pre='.ckx'):
    """Prefix every selector with .ckx (plain html/body → .ckx; :root, html.state, body.state stay global)."""
    out, i, depth_kf = [], 0, []
    tokens = re.split(r'([{}])', re.sub(r'/\*.*?\*/', '', css, flags=re.S))
    stack = []
    for k, t in enumerate(tokens):
        if t == '{' or t == '}':
            out.append(t)
            if t == '}' and stack: stack.pop()
            continue
        nxt = tokens[k + 1] if k + 1 < len(tokens) else ''
        if nxt != '{':
            out.append(t); continue
        sel = t.strip()
        if sel.startswith('@'):
            stack.append('kf' if re.match(r'@(-webkit-)?keyframes', sel) else 'at')
            out.append(t); continue
        if 'kf' in stack:                                                    # from / to / 50% inside @keyframes
            stack.append('rule'); out.append(t); continue
        parts = []
        for p in sel.split(','):
            p = p.strip()
            if not p: continue
            if p.startswith(':root') or re.match(r'^(html|body)[.\[:#]', p):
                parts.append(p)
            elif re.match(r'^(html|body)\b', p):
                parts.append(re.sub(r'^(html|body)\b', pre, p, count=1))
            else:
                parts.append(pre + ' ' + p)
        stack.append('rule')
        lead = t[:len(t) - len(t.lstrip())]
        out.append(lead + ', '.join(parts) + ' ')
    return ''.join(out)

page = f"""<!DOCTYPE html>
<html lang="de" id="snackys-tpl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <!-- LOCAL PREVIEW ONLY — live-shop shell snapshot (Warum Metzler O2/O9): never publish, never push. Built by tools/build_live_preview.py -->
  <meta name="robots" content="noindex, nofollow">
  <title>Warenkorb — Metzler (Live-Kopf, lokal)</title>
  <link rel="stylesheet" href="live-shell/maincss.css">
  <link rel="stylesheet" href="live-shell/imgsizescss.css">
  <link rel="stylesheet" href="live-shell/snackys-main.css">
  <link rel="stylesheet" href="live-shell/snackys-footer.css">
  <link rel="stylesheet" href="live-shell/metzler-search.min.css">
  <link rel="stylesheet" href="live-shell/proto-live.css">
  {fonts.group(0) if fonts else ''}
  <style>/* prototype base styles, scoped to the cart */
{scope(base_css)}
  </style>
  <style>/* cart (= fuer-entwickler/cart.css), scoped */
{scope(cart_css)}
  </style>
  <style>/* preview frame: the cart sits in the live content wrapper (#content-wrapper.mw-container) → no second inset */
.ckx .container {{ max-width: none; padding-inline: 0; }}
  </style>
</head>
{body_tag}
{header}
{crumb}
<div id="content-wrapper" class="mw-container"><div class="row row-ct"><div id="content" class="col-12"><!-- no role=main: the cart brings its own <main> -->
<div class="ckx"><div class="plp ck-page"><!-- the prototype page's body classes (page rules depend on them) -->
{main}
{drawer}
</div></div>
</div></div></div>
{footer}
<script src="live-shell/proto-live.js" defer data-shell="live"></script>
<script>{cart_js}</script>
</body>
</html>
"""
open(OUT, 'w', encoding='utf-8').write(page)
print('wrote', OUT, len(page), 'bytes;', 'shell copied to', OUT_DIR)
