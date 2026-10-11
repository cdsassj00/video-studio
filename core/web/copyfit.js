// video-studio copy fit (core/rules/copy-fit.md): ONE line-wrapping function used both to draw text and to check it,
// so the longest-copy check measures exactly what the render will show. Pure: depends only on the text, the font
// and the box width. Pieces inline this file between /*<copyfit.js>*/ markers (`python -m studio piece sync`).
(function (G) {
  // greedy word wrap; a single word wider than the box is broken by characters (Korean, URLs)
  function wrap(g, text, maxW) {
    const out = [], fits = (t) => g.measureText(t).width <= maxW;
    for (const para of String(text).split('\n')) {
      let line = '';
      for (const word of para.split(/ +/)) {
        const t = line ? line + ' ' + word : word;
        if (fits(t)) { line = t; continue; }
        if (line) { out.push(line); line = ''; }
        if (fits(word)) { line = word; continue; }
        let cur = '';                                     // word alone is too wide: break by characters
        for (const ch of word) { if (cur && !fits(cur + ch)) { out.push(cur); cur = ch; } else cur += ch; }
        line = cur;
      }
      out.push(line);
    }
    return out;
  }
  const px = (font) => +(/([\d.]+)px/.exec(font) || [0, 40])[1];
  // draw `text` into box {x, y, w, font, lineHeight (x font size), maxLines, align, color}; returns the wrap result
  function draw(g, text, b) {
    g.font = b.font; const lines = wrap(g, text, b.w); const lh = px(b.font) * (b.lineHeight || 1.15);
    g.textBaseline = 'top'; g.textAlign = b.align || 'left';
    const x = b.align === 'center' ? b.x + b.w / 2 : b.align === 'right' ? b.x + b.w : b.x;
    lines.forEach((l, i) => g.fillText(l, x, b.y + i * lh));
    return { lines, lh, height: lines.length * lh };
  }
  // check one box spec against a list of strings; returns rows {text, lines, widest, ok, why}
  function check(g, b, strings) {
    g.font = b.font; const lh = px(b.font) * (b.lineHeight || 1.15);
    return strings.map((text) => {
      const lines = wrap(g, text, b.w); const widest = Math.max(...lines.map((l) => g.measureText(l).width));
      const why = [];
      if (b.maxLines && lines.length > b.maxLines) why.push(`${lines.length} lines > max ${b.maxLines}`);
      if (widest > b.w + 0.5) why.push(`widest ${widest.toFixed(0)} px > box ${b.w}`);
      if (b.h && lines.length * lh > b.h + 0.5) why.push(`height ${(lines.length * lh).toFixed(0)} > box ${b.h}`);
      return { text, lines, n: lines.length, widest: Math.round(widest), ok: !why.length, why: why.join('; ') };
    });
  }
  G.CopyFit = { wrap, draw, check, px };
})(typeof window !== 'undefined' ? window : globalThis);
