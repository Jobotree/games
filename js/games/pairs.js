/* Tile Pairs: mahjong solitaire with fruit and flowers. A tile can go when
   nothing is on top of it and its left or right side is open. Three or more
   hints give one more board of the same shape before the next one. */
G.games.push({
  id: 'pairs', name: 'Tile Pairs',
  start(stage) {
    const game = this, T = RULES.tiles, SAY = 'Tap two bright tiles that match.', STUCK = 'No pairs left to take. Tap Mix up.';
    const FACES = G.plates.filter((p) => p.kind === 'fruit' || p.kind === 'flower');
    let s = G.store.get('play.pairs', null), past = [];
    const ok = s && RULES.whole(s.map, T.LAYOUTS.length) && Array.isArray(s.face) && s.face.length === T.LAYOUTS[s.map].length && s.face.every((f) => f === -1 || RULES.whole(f, FACES.length)) && s.face.some((f) => f >= 0) &&
      FACES.every((_, k) => s.face.filter((f) => f === k).length % 2 === 0);
    if (!ok) {
      /* up through the shapes, then round the last three */
      const done = G.store.count('done.pairs'), many = T.LAYOUTS.length, map = done < many ? done : many - 3 + ((done - many) % 3), n = T.LAYOUTS[map].length, faces = G.shuffle(FACES.map((_, i) => i));
      const pairs = Array.from({ length: n / 2 }, (_, i) => faces[i >> 1]), left = T.LAYOUTS[map].map((_, i) => i);
      let face = null; while (!face) face = T.lay(T.LAYOUTS[map], left, pairs);
      s = { map, face: left.map((i) => face[i]) };
    }
    const spots = T.LAYOUTS[s.map];
    const whole = (f) => Array.isArray(f) && f.length === spots.length && f.every((v) => v === -1 || RULES.whole(v, FACES.length)) && f.some((v) => v >= 0) && FACES.every((_, k) => f.filter((v) => v === k).length % 2 === 0);
    past = s.past = Array.isArray(s.past) ? s.past.filter(whole) : [];
    s.hints = RULES.whole(s.hints, 999) ? s.hints : 0;
    const before = RULES.whole(s.pick, spots.length) && s.face[s.pick] >= 0 ? s.pick : -1; delete s.pick;
    const board = G.el('div', 'tile-board'), panel = G.el('div', 'panel tile-panel');
    panel.innerHTML = '<p class="moves"><b></b> <span>pairs left</span></p>';
    let told = -1;
    const tools = G.tools([['Hint', () => {
      const can = T.pair(spots, left(), s.face);
      if (can && told !== past.length) { told = past.length; s.hints = Math.min(998, s.hints + 1); }
      pick(-1); G.hint.now(); G.say(can ? 'These two match.' : STUCK);
    }], ['Undo', undo]]);
    [...tools.children].forEach((b) => { b.style.animation = 'none'; });
    panel.append(tools);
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
        b.classList.toggle('is-shut', !open.has(i)); b.setAttribute('aria-label', FACES[f].name + (open.has(i) ? '' : ', blocked'));
      });
      panel.querySelector('b').textContent = l.length / 2; panel.querySelector('span').textContent = l.length === 2 ? 'pair left' : 'pairs left';
    }
    function pick(i) {
      if (picked >= 0) at[picked].classList.remove('is-picked');
      picked = i;
      if (i >= 0) { at[i].classList.add('is-picked'); s.pick = i; } else delete s.pick;
      if (s.face.some((f) => f >= 0)) G.store.set('play.pairs', s); /* so it is still chosen if she leaves */
    }
    /* Tiles that have just come free rise a little, for a moment. */
    function lift(i) {
      const b = at[i];
      if (G.calm.matches || !b.animate) { b.style.transform = 'translateY(-3px)'; setTimeout(() => { b.style.transform = ''; }, 600); return; }
      b.animate([{ transform: 'none' }, { transform: 'translateY(-3px)', offset: 0.35 }, { transform: 'translateY(-3px)', offset: 0.75 }, { transform: 'none' }], { duration: 350 });
    }
    function tap(i) {
      if (!T.free(spots, left()).includes(i)) { G.sound.no(); G.say('Choose a bright tile.'); return; }
      if (picked === i) { pick(-1); G.say(SAY); return; }
      if (!T.free(spots, left()).some((k) => k !== i && s.face[k] === s.face[i])) { pick(-1); G.sound.no(); G.say(T.pair(spots, left(), s.face) ? 'Try another bright tile.' : STUCK); return; }
      if (picked < 0 || s.face[picked] !== s.face[i]) { G.say(picked < 0 ? `Now find the other ${FACES[s.face[i]].name.toLowerCase()}.` : 'Find the tile that matches this one.'); pick(i); G.sound.tap(); return; }
      const a = picked; pick(-1); const were = new Set(T.free(spots, left())); past.push(s.face.slice()); G.sound.good();
      [a, i].forEach((k) => { const g = at[k].cloneNode(true); g.removeAttribute('data-tap'); g.classList.add('is-gone'); g.setAttribute('aria-hidden', 'true'); board.append(g); setTimeout(() => g.remove(), 420); s.face[k] = -1; });
      paint(); T.free(spots, left()).filter((k) => !were.has(k)).forEach(lift); G.say(SAY); look();
    }
    function look() {
      const l = left(); G.next(null);
      if (!l.length) {
        const same = s.hints >= 3 && G.store.get('again.pairs', false) !== true;
        G.store.del('play.pairs'); if (!same) G.store.set('done.pairs', G.store.count('done.pairs') + 1); G.store.set('again.pairs', same); panel.classList.add('is-over');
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
    if (before >= 0 && T.free(spots, left()).includes(before) && T.pair(spots, left(), s.face)) { pick(before); G.say('Find the tile that matches this one.'); }
    G.hint.set(() => { const l = left(), p = l.length && T.best(spots, l, s.face, 120); return p ? p.map((i) => at[i]) : G.$('#next'); }, true);
  }
});
