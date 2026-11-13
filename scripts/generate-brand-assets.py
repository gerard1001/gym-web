"""
Regenerates the static GymPin logo files in public/brand/ and src/app/icon.svg.

The wordmark is converted to outlines from the bundled Agrave Pro Regular font, so files look the same
everywhere, with or without the font installed. Needs fontTools + brotli (not app dependencies):

    python3 -m venv /tmp/brand && /tmp/brand/bin/pip install fonttools brotli
    /tmp/brand/bin/python scripts/generate-brand-assets.py
"""

import re
import sys
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'brand'

# ── palettes (read from the same CSS the app uses) ────────────────────────────────────────────
css = (ROOT / 'src' / 'styles' / 'palettes.css').read_text()
blocks = {
    palette: body
    for selectors, body in re.findall(r'([^{}]+)\{([^{}]*)\}', css)
    for palette in re.findall(r"data-palette=['\"]([a-z]+)['\"]", selectors)
}
palette_config = (ROOT / 'src/app/ui-kit/_lib/palettes.ts').read_text()
DEFAULT_PALETTE = re.search(r"DEFAULT_PALETTE = '([a-z]+)'", palette_config).group(1)
def scale(block, name):
    return re.search(r'--' + name + r':\s*(#[0-9a-fA-F]{6})', block).group(1)
PALETTES = {k: {n: scale(b, n) for n in ['brand-950', 'brand-600', 'pop-400', 'pop-500']} for k, b in blocks.items()}

# ── mark (paths read from the master drawing, 1254 grid) ─────────────────────────────────────
MASTER = ROOT.parent / 'docs' / 'design-refs' / 'pinlogo-smooth.svg'
_paths = [re.sub(r'\s+', ' ', d).strip() for d in re.findall(r'<path[^>]*?\sd="([^"]+)"', MASTER.read_text(), re.S)]
RING, PIN, CAP_L, CAP_R, BAR = _paths
CAPS = CAP_L + ' ' + CAP_R

def glyph(ink, uid='a'):
    return f'<path d="{CAPS}" fill="{ink}"/><path d="{BAR}" fill="{ink}" fill-rule="evenodd"/>'

def mark_body(variant, p, mono=None, uid='a'):
    """variant: color | inverse (white dumbbell + ring, for dark backgrounds) | reverse | mono | outline"""
    if mono is None:
        mono = PALETTES[DEFAULT_PALETTE]['brand-950']
    if variant == 'outline':
        return (f'<g fill="none" stroke="{mono}" stroke-width="14" stroke-linejoin="round">'
                f'<path d="{RING}"/><path d="{PIN}"/><path d="{CAPS}"/><path d="{BAR}"/></g>')
    if variant == 'mono':
        pin, ink, ring = mono, mono, mono
    elif variant == 'reverse':
        pin, ink, ring = p['brand-950'], p['brand-950'], p['pop-400']
    elif variant == 'inverse':
        pin, ink, ring = p['pop-400'], '#FFFFFF', '#FFFFFF'
    else:
        pin, ink, ring = p['pop-400'], p['brand-950'], p['brand-950']
    return f'<path d="{RING}" fill="{ring}"/><path d="{PIN}" fill="{pin}"/>' + glyph(ink)

MARK_BOX = (270, 160, 705, 940)  # 3:4 viewport, matching the live icon's pixel-aligned proportions
K = 940 / 220

def svg(body, vb, label='GymPin'):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" shape-rendering="geometricPrecision" role="img" aria-label="{label}">{body}</svg>\n'

# ── wordmark as outlines ──────────────────────────────────────────────────────────────────────
font = TTFont(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'src/components/brand/fonts/AgravePro-Wordmark.woff2')
gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font['hmtx']
UPM = font['head'].unitsPerEm
GY = next(
    ligature.LigGlyph
    for lookup in font['GSUB'].table.LookupList.Lookup
    for table in lookup.SubTable if hasattr(table, 'ligatures')
    for ligature in table.ligatures.get(cmap[ord('g')], [])
    if ligature.Component == [cmap[ord('y')]]
)

def word(text, x0, baseline, size):
    """Use the same native connected gy ligature as the live wordmark, without tracking."""
    k = size / UPM
    x, out = x0, []
    cursor = 0
    while cursor < len(text):
        if text[cursor:cursor + 2] == 'gy':
            ch, name = 'gy', GY
            cursor += 2
        else:
            ch = text[cursor]
            name = cmap[ord(ch)]
            cursor += 1
        pen = SVGPathPen(gs)
        gs[name].draw(TransformPen(pen, (k, 0, 0, -k, x, baseline)))
        out.append((ch, pen.getCommands(), x, hmtx[name][0] * k))
        x += hmtx[name][0] * k
    return out, x

def wordmark(x0, baseline, size, ink, dot):
    letters, end = word('gympin', x0, baseline, size)
    body = ''
    for ch, d, x, adv in letters:
        body += f'<path d="{d}" fill="{ink}"/>'
        if ch == 'i':
            # Recolour the native dot above the stem/dot gap; preserve the actual font shapes.
            body += (f'<defs><clipPath id="i-dot"><rect x="{x}" y="{baseline - size}" '
                     f'width="{adv}" height="{0.474 * size}"/></clipPath></defs>'
                     f'<path d="{d}" fill="{dot}" clip-path="url(#i-dot)"/>')
    return body, end

# ── write files ───────────────────────────────────────────────────────────────────────────────
OUT.mkdir(parents=True, exist_ok=True)
mx, my, mw, mh = MARK_BOX
files = {}
for key, p in PALETTES.items():
    # Explicit palette names remain stable; unsuffixed files alias the chosen default below.
    sfx = f'-{key}'
    for v in ['color', 'inverse', 'reverse']:
        name = 'mark' if v == 'color' else f'mark-{v}'
        files[f'{name}{sfx}.svg'] = svg(mark_body(v, p), f'{mx} {my} {mw} {mh}')
    # app icon: the colour pin on an ink rounded square
    files[f'app-icon{sfx}.svg'] = svg(
        f'<rect width="1254" height="1254" rx="284" fill="{p["brand-950"]}"/>'
        f'<g transform="translate(627 640) scale(0.78) translate(-622 -630)">{mark_body("inverse", p)}</g>', '0 0 1254 1254')
    # Horizontal lockups: align the actual letter bounds with the mark's visible height.
    for tone in ['light', 'dark']:
        dark = tone == 'dark'
        ink = '#FFFFFF' if dark else p['brand-950']
        dot = p['pop-400']
        size = 0.85 * mh
        baseline = my + mh / 2 + 0.129404 * size
        text, end = wordmark(mx + mw + 22 * K, baseline, size, ink, dot)
        width = end + 30 * K - mx
        bg = f'<rect x="{mx - 30 * K:.0f}" y="{my - 24 * K:.0f}" width="{width + 30 * K:.0f}" height="{mh + 48 * K:.0f}" rx="{48 * K:.0f}" fill="{p["brand-950"]}"/>' if dark else ''
        vb = f'{mx - 30 * K:.0f} {my - 24 * K:.0f} {width + 30 * K:.0f} {mh + 48 * K:.0f}' if dark else f'{mx} {my} {width:.0f} {mh}'
        files[f'logo-horizontal-{tone}{sfx}.svg'] = svg(bg + mark_body('inverse' if dark else 'color', p, uid='h') + text, vb)
        # stacked: mark above the wordmark, centred
        t2, end2 = wordmark(0, 0, 104 * K, ink, dot)
        tw = end2
        stack_w = max(mw, tw) + 60 * K
        ox = (stack_w - tw) / 2
        t2, _ = wordmark(ox, my + mh + 112 * K, 104 * K, ink, dot)
        mark_shift = f'<g transform="translate({(stack_w - mw) / 2 - mx:.2f} 0)">{mark_body("inverse" if dark else "color", p, uid="s")}</g>'
        bg2 = f'<rect x="0" y="{my - 30 * K:.0f}" width="{stack_w:.0f}" height="{mh + 180 * K:.0f}" rx="{48 * K:.0f}" fill="{p["brand-950"]}"/>' if dark else ''
        files[f'logo-stacked-{tone}{sfx}.svg'] = svg(bg2 + mark_shift + t2, f'0 {my - 30 * K:.0f} {stack_w:.0f} {mh + 180 * K:.0f}')
for name, c in [('dark', PALETTES[DEFAULT_PALETTE]['brand-950']), ('white', '#FFFFFF')]:
    files[f'mark-mono-{name}.svg'] = svg(mark_body('mono', None, c), f'{mx} {my} {mw} {mh}')
    files[f'mark-outline-{name}.svg'] = svg(mark_body('outline', None, c), f'{mx} {my} {mw} {mh}')
    files[f'mark-glyph-{name}.svg'] = svg(glyph(c), '364 362 524 331')

for name, content in list(files.items()):
    suffix = f'-{DEFAULT_PALETTE}.svg'
    if name.endswith(suffix):
        files[name[:-len(suffix)] + '.svg'] = content

# A transparent Tangerine tab icon, the same colour in both browser themes.
# This is separate from the rounded-square app icon used for avatars/home screens.
FAVICON_BOX = '162 169 920 920'  # 5–6 units of vertical air; no artwork is clipped.
favicon_ink = PALETTES[DEFAULT_PALETTE]['brand-950']
favicon_style = (f'<style>:root{{color:{favicon_ink}}}'
                 '@media(prefers-color-scheme:dark){:root{color:#FFFFFF}}</style>')
files['favicon-tangerine.svg'] = svg(mark_body('mono', None, PALETTES[DEFAULT_PALETTE]['pop-400']), FAVICON_BOX)
files['favicon.svg'] = files['favicon-tangerine.svg']
files['favicon-white.svg'] = svg(mark_body('mono', None, '#FFFFFF'), FAVICON_BOX)
files['favicon-black.svg'] = svg(mark_body('mono', None, '#000000'), FAVICON_BOX)
files['favicon-adaptive.svg'] = svg(favicon_style + mark_body('mono', None, 'currentColor'), FAVICON_BOX)
# Preserve the earlier named light/dark files for existing references.
files['favicon-light.svg'] = svg(mark_body('mono', None, favicon_ink), FAVICON_BOX)
files['favicon-dark.svg'] = svg(mark_body('mono', None, '#FFFFFF'), FAVICON_BOX)
for f, content in files.items():
    (OUT / f).write_text(content)
(ROOT / 'src' / 'app' / 'icon.svg').write_text(files['favicon.svg'])
print(f'{len(files)} files in public/brand, plus src/app/icon.svg')
