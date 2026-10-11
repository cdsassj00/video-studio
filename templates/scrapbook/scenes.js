// Scrapbook storyboard (motion engine + scrapbook.js): paper page, engraved cutouts, tape, typewriter text.
// draw(g, lt, S): g = 1080x608 stage, lt = seconds since scene start, S.t = global time.
// SB.cutout(g, shape, cx, cy, size, p, opts) drops an engraved paper cutout (p 0..1 = drop-in progress);
// SB.typewriter(g, text, x, y, p, {size, t: S.t}) types text; SB.label / SB.stamp / SB.headline / SB.photo / SB.tape.
// Keep key content inside stage y 80..440. Pure functions of time only. API: styles/scrapbook/NOTES.md.
MS.episode({
  tail: 0.6,
  hits: (M) => [],
  scenes(M) {
    const { prog, E, lerp } = M; const C = SB.C;
    const words = window.EPISODE_DATA.words;
    const end = words[words.length - 1].end;
    const at = (k) => words[Math.min(words.length - 1, Math.floor(words.length * k))].start;   // replace with M.w('단어')
    return [
      { id: 1, start: 0, label: '오늘의 물건', tr: 'cut', draw(g, lt, S) {
        SB.cutout(g, 'door', 330, 250, 165, prog(lt, 0.05, 0.55), { rot: -0.04, seed: 2 });
        SB.tape(g, 330, 75, 130, 0.08, prog(lt, 0.5, 0.75));
        SB.typewriter(g, '왜 이렇게 생겼을까?', 560, 260, prog(lt, 0.9, 2.4), { size: 42, t: S.t });
      } },
      { id: 2, start: at(0.33), label: '그해', tr: 'wipe', draw(g, lt, S) {
        SB.headline(g, '1900', 320, 190, prog(lt, 0.0, 0.5), { size: 150 });
        SB.cutout(g, 'building', 780, 250, 170, prog(lt, 0.4, 0.95), { rot: 0.05, seed: 6 });
        SB.typewriter(g, '어느 도시, 어느 날', 110, 320, prog(lt, 0.6, 2.0), { size: 38, maxw: 520, t: S.t });
        SB.stamp(g, '기록', 330, 410, lt - 2.2, { size: 44, rot: -0.1 });
      } },
      { id: 3, start: at(0.66), label: '사람들', tr: 'wipe', draw(g, lt, S) {
        SB.crowd(g, 90, 235, 13, 3, 62, 52, 24, prog(lt, 0.0, 1.2));
        const k = Math.round(lerp(0, 1000, E.outCubic(prog(lt, 0.2, 1.6))));
        SB.label(g, `약 ${k.toLocaleString('en-US')}명`, 540, 110, prog(lt, 0.2, 0.7), { size: 46, rot: -0.02, q: 1, t: S.t });
      } },
      { id: 4, start: Math.max(at(0.66) + 1, end - 3.5), label: '그래서 지금', tr: 'fade', draw(g, lt, S) {
        SB.photo(g, 380, 245, 460, 280, prog(lt, 0, 0.5), (h, w, hh) => SB.cutout(h, 'house', w / 2, hh / 2 + 10, 90, 1, { shadow: false }), { rot: -0.03, caption: '지금의 모습', t: S.t });
        SB.label(g, '그래서 지금!', 820, 250, prog(lt, 0.6, 1.0), { size: 44, rot: 0.04, t: S.t });
      } },
    ];
  },
});
