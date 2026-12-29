/* Tile Pairs: mahjong solitaire with fruit and flowers. A tile can go when
   nothing is on top of it and its left or right side is open. */
G.games.push({
  id: 'pairs', name: 'Tile Pairs',
  start(stage) {
    const game = this, T = RULES.tiles, SAY = 'Find two bright tiles that match.', STUCK = 'No pairs left to take. Tap Mix up.';
    const FACES = G.plates.filter((p) => p.kind === 'fruit' || p.kind === 'flower');
    let s = G.store.get('play.pairs', null), past = [];
    const ok = s && RULES.whole(s.map, T.LAYOUTS.length) && Array.isArray(s.face) && s.face.length === T.LAYOUTS[s.map].length && s.face.every((f) => f === -1 || RULES.whole(f, FACES.length)) && s.face.some((f) => f >= 0) &&
      FACES.every((_, k) => s.face.filter((f) => f === k).length % 2 === 0);
    if (!ok) {
      const map = Math.min(T.LAYOUTS.length - 1, G.store.count('done.pairs')), n = T.LAYOUTS[map].length, faces = G.shuffle(FACES.map((_, i) => i));
      const pairs = Array.from({ length: n / 2 }, (_, i) => faces[i >> 1]), left = T.LAYOUTS[map].map((_, i) => i);
      let face = null; while (!face) face = T.lay(T.LAYOUTS[map], left, pairs);
      s = { map, face: left.map((i) => face[i]) };
    }
    const spots = T.LAYOUTS[s.map], board = G.el('div', 'tile-board'), panel = G.el('div', 'panel tile-panel');
    panel.innerHTML = '<p class="moves"><b></b> <span>pairs left</span></p>';
    panel.append(G.tools([['Hint', () => { pick(-1); G.hint.now(); G.say(T.pair(spots, left(), s.face) ? 'These two match.' : STUCK); }], ['Undo', undo]]));
    let picked = -1;
    const at = s.face.map((f, i) => { const b = G.el('button', 'mah'); G.onTap(b, () => tap(i)); board.append(b); return b; });
    const left = () => s.face.map((f, i) => (f < 0 ? -1 : i)).filter((i) => i >= 0);
    const x0 = Math.min(...spots.map((p) => p[0])), y0 = Math.min(...spots.map((p) => p[1])), cols = 9 - x0, rows = 6 - y0;
    G.table(stage, board, panel, [200, 100], (w, h) => {
      const tw = Math.floor(Math.min(110, (w - 26) / cols, (h - 26) / rows / 1.16)), th = Math.floor(tw * 1.16), up = Math.max(4, Math.round(tw * 0.09));
      board.style.width = tw * cols + up * 2 + 'px'; board.style.height = th * rows + up * 2 + 'px';
      board.style.setProperty('--tw', tw + 'px'); board.style.setProperty('--th', th + 'px'); board.style.setProperty('--up', up + 'px');
      spots.forEach(([x, y, z], i) => { at[i].style.left = (x - x0) * tw / 2 + up * (2 - z) - up * 0.5 + 'px'; at[i].style.top = (y - y0) * th / 2 + up * (2 - z) - up * 0.5 + 'px'; at[i].style.zIndex = z * 1000 + y * 20 + x; });
    });
    function paint() {
      const l = left(), open = new Set(T.free(spots, l));
      s.face.forEach((f, i) => {
        const b = at[i]; b.hidden = f < 0; if (f < 0) return;
        if (b.dataset.f !== String(f)) { b.dataset.f = f; b.innerHTML = `<img src="${FACES[f].src}" alt="">`; }
        b.classList.toggle('is-shut', !open.has(i)); b.setAttribute('aria-label', FACES[f].name + (open.has(i) ? '' : ', trapped'));
      });
      panel.querySelector('b').textContent = l.length / 2; panel.querySelector('span').textContent = l.length === 2 ? 'pair left' : 'pairs left';
    }
    function pick(i) { if (picked >= 0) at[picked].classList.remove('is-picked'); picked = i; if (i >= 0) at[i].classList.add('is-picked'); }
    function tap(i) {
      if (!T.free(spots, left()).includes(i)) { G.sound.no(); G.say('That tile is trapped. Choose a bright one.'); return; }
      if (picked === i) { pick(-1); G.say(SAY); return; }
      if (!T.free(spots, left()).some((k) => k !== i && s.face[k] === s.face[i])) { pick(-1); G.sound.no(); G.say(T.pair(spots, left(), s.face) ? 'Its match is trapped for now. Try another tile.' : STUCK); return; }
      if (picked < 0 || s.face[picked] !== s.face[i]) { G.say(picked < 0 ? `Now find the other ${FACES[s.face[i]].name.toLowerCase()}.` : 'Not a match. Now look for this one.'); pick(i); G.sound.tap(); return; }
      const a = picked; pick(-1); past.push(s.face.slice()); G.sound.good();
      [a, i].forEach((k) => { const g = at[k].cloneNode(true); g.removeAttribute('data-tap'); g.classList.add('is-gone'); g.setAttribute('aria-hidden', 'true'); board.append(g); setTimeout(() => g.remove(), 420); s.face[k] = -1; });
      paint(); G.say(SAY); look();
    }
    function look() {
      const l = left(); G.next(null);
      if (!l.length) {
        const n = G.store.count('done.pairs') + 1; G.store.del('play.pairs'); G.store.set('done.pairs', n); panel.classList.add('is-over');
        G.win('You cleared every tile!', 'Play again', () => G.open(game)); return;
      }
      G.store.set('play.pairs', s);
      if (!T.pair(spots, l, s.face)) { G.say(STUCK); G.next('Mix up', mix); }
    }
    /* Lay the tiles that are left again, so that they can all be cleared. */
    function mix() {
      const l = left(), pairs = FACES.flatMap((_, k) => Array(s.face.filter((f) => f === k).length / 2).fill(k));
      let use = l, face = T.lay(spots, l, pairs);
      if (!face) { use = spots.map((_, i) => i).filter((i) => !spots[i][2]).slice(0, l.length); face = T.lay(spots, use, pairs); }
      past.push(s.face.slice()); pick(-1); G.sound.good();
      s.face = s.face.map((_, i) => (use.includes(i) ? face[i] : -1)); paint(); G.say(SAY); look(); G.pause(300);
    }
    function undo() {
      if (!past.length) { G.say('There is nothing to undo.'); return; }
      pick(-1); G.sound.tap(); s.face = past.pop(); paint(); G.say(SAY); look();
    }
    G.say(SAY); paint(); look();
    G.hint.set(() => { const l = left(), p = l.length && T.best(spots, l, s.face, 120); return p ? p.map((i) => at[i]) : G.$('#next'); }, true);
  }
});
