#!/usr/bin/env python3
"""
Build the SwitchyItchy wordmark as flat two-tone SVG outlines.

Usage:
    python3 tools/make-wordmark.py --font path/to/GrapeSoda.ttf --out assets/wordmark.svg

Requires: fonttools, uharfbuzz  (pip install --user fonttools uharfbuzz)

The font file is never embedded in the extension: only the vector outlines are
written to assets/wordmark.svg. "SWITCHY" and "ITCHY" are separate paths so the
wordmark uses two flat colours (no gradients, no glow).

Wordmark typeface: Grape Soda by jeti (fontenddev.com), licensed under CC BY 4.0.
Attribution must stay in the project docs when the outlines are shipped.
"""
import argparse
import os
import sys

try:
    import uharfbuzz as hb
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
    from fontTools.pens.boundsPen import BoundsPen
except ImportError as err:
    sys.exit("Missing dependency: %s. Run: pip install --user fonttools uharfbuzz" % err)

DEFAULT_OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "wordmark.svg")
ATTRIBUTION = "Wordmark outlines derived from Grape Soda by jeti (fontenddev.com), licensed under CC BY 4.0."


def fmt_int(v):
    return str(int(round(v)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--font", required=True, help="Path to the Grape Soda font file")
    ap.add_argument("--text1", default="SWITCHY", help="First word (colour 1)")
    ap.add_argument("--text2", default="ITCHY", help="Second word (colour 2)")
    ap.add_argument("--color1", default="#6bdcff", help="Flat colour for the first word")
    ap.add_argument("--color2", default="#339eff", help="Flat colour for the second word")
    ap.add_argument("--tracking", type=int, default=10, help="Extra space after each glyph, in font units")
    ap.add_argument("--out", default=DEFAULT_OUT)
    ap.add_argument("--view", action="store_true", help="Also write a small HTML preview under mockups/")
    args = ap.parse_args()

    text = args.text1 + " " + args.text2
    split_at = len(args.text1)

    tt = TTFont(args.font)
    glyph_set = tt.getGlyphSet()
    glyph_order = tt.getGlyphOrder()
    hmtx = tt["hmtx"]

    blob = hb.Blob.from_file_path(args.font)
    face = hb.Face(blob)
    hb_font = hb.Font(face)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hb_font, buf, {"kern": True})

    glyphs = []
    cursor = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        glyphs.append({
            "name": glyph_order[info.codepoint],
            "x": cursor + pos.x_offset,
            "y": -pos.y_offset,
            "word": 1 if info.cluster < split_at else 2,
            "is_space": text[info.cluster] == " ",
            "advance": pos.x_advance,
        })
        cursor += pos.x_advance + args.tracking
    cursor -= args.tracking

    # Pass 1: measure ink bounds in font units (y flipped so it grows downward)
    min_x = min_y = float("inf")
    max_x = max_y = float("-inf")
    for g in glyphs:
        if g["is_space"] or not hmtx.metrics.get(g["name"]):
            continue
        pen = BoundsPen(glyph_set)
        tp = TransformPen(pen, (1, 0, 0, -1, g["x"], g["y"]))
        glyph_set[g["name"]].draw(tp)
        if pen.bounds is None:
            continue
        x0, y0, x1, y1 = pen.bounds
        min_x, max_x = min(min_x, x0), max(max_x, x1)
        min_y, max_y = min(min_y, y0), max(max_y, y1)

    if min_x == float("inf"):
        sys.exit("The font produced no outlines for the text.")

    width = int(round(max_x - min_x))
    height = int(round(max_y - min_y))

    # Pass 2: draw each word as its own path, shifted so the viewBox starts at 0 0
    pieces = {1: [], 2: []}
    for g in glyphs:
        if g["is_space"] or not hmtx.metrics.get(g["name"]):
            continue
        pen = SVGPathPen(glyph_set, ntos=fmt_int)
        tp = TransformPen(pen, (1, 0, 0, -1, g["x"] - min_x, g["y"] - min_y))
        glyph_set[g["name"]].draw(tp)
        d = pen.getCommands()
        if d:
            pieces[g["word"]].append(d)

    path1 = "".join(pieces[1])
    path2 = "".join(pieces[2])
    if not path1 or not path2:
        sys.exit("Expected outlines for both words; check --text1/--text2 and the font cmap.")

    # Intrinsic size keeps the true aspect ratio; CSS sets the display height.
    disp_h = 40
    disp_w = int(round(width * disp_h / float(height)))
    svg = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d" role="img" aria-label="SwitchyItchy">\n'
        "<!-- %s -->\n"
        "<title>SwitchyItchy</title>\n"
        '<path fill="%s" d="%s"/>\n'
        '<path fill="%s" d="%s"/>\n'
        "</svg>\n"
    ) % (width, height, disp_w, disp_h, ATTRIBUTION, args.color1, path1, args.color2, path2)

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as fh:
        fh.write(svg)

    print("Wrote %s — viewBox 0 0 %d %d (aspect %.3f), %d glyphs, %.1f KB, text=%r" % (
        args.out, width, height, width / float(height), len(glyphs), len(svg) / 1024.0, text))

    if args.view:
        html_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(args.out))), "mockups", "wordmark-outline-preview.html")
        os.makedirs(os.path.dirname(html_path), exist_ok=True)
        with open(html_path, "w", encoding="utf-8") as fh:
            fh.write(
                '<!doctype html><meta charset="utf-8"><title>Wordmark preview</title>'
                '<body style="margin:0;background:#1e1f22;padding:24px;font:12px -apple-system,Arial,sans-serif;color:#b5bac1">'
                '<div style="display:flex;gap:24px;align-items:center;flex-wrap:wrap">'
                '<div style="display:flex;align-items:center;height:52px;padding:0 12px;background:#1e1f22;border:1px solid #3f4147;width:460px;box-sizing:border-box">'
                '<img src="../assets/wordmark.svg" style="height:20px;width:auto;display:block" alt=""></div>'
                '<img src="../assets/wordmark.svg" style="width:325px;height:auto;display:block" alt="">'
                "</div></body>"
            )
        print("Preview:", html_path)


if __name__ == "__main__":
    main()
