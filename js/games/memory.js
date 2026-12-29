/* Memory Match: turn the cards over two at a time and remember where the
   pictures are. A pair that matches stays turned over. No clock and no score:
   the only aim is to find every pair. */
G.games.push({
  id: 'memory', name: 'Memory Match',
  start(stage) {
    const game = this, R = RULES.memory, FACES = G.plates;
    const SAY = 'Tap two cards to find a pair.';
    const cells = [];
    let s = G.store.get('play.memory', null), busy = false;
    const pairsOk = (cards) => {
      const m = Object.create(null); cards.forEach((f) => { m[f] = (m[f] || 0) + 1; });
      return Object.values(m).every((n) => n % 2 === 0);
    };
    const ok = s && RULES.whole(s.lv, 999) && RULES.whole(s.cols, 8) && Array.isArray(s.cards) && s.cards.length === s.cols * s.rows &&
      s.cards.every((f) => RULES.whole(f, FACES.length)) && Array.isArray(s.up) && s.up.length === s.cards.length &&
      Array.isArray(s.matched) && s.matched.length === s.cards.length && pairsOk(s.cards) &&
      (s.first === -1 || RULES.whole(s.first, s.cards.length));
    if (!ok) { const lv = G.store.count('level.memory') + 1, D = R.deck(lv, FACES.length); s = { lv, cols: D.cols, rows: D.rows, cards: D.cards, up: D.cards.map(() => false), matched: D.cards.map(() => false), first: -1 }; }
    if (s.first === undefined) s.first = -1;
    const openIdx = []; s.up.forEach((u, i) => { if (u && !s.matched[i]) openIdx.push(i); });
    if (openIdx.length === 2) {
      if (s.cards[openIdx[0]] === s.cards[openIdx[1]]) { s.matched[openIdx[0]] = s.matched[openIdx[1]] = true; }
      else { openIdx.forEach((i) => { s.up[i] = false; }); }
      s.first = -1; save();
    } else if (openIdx.length === 1) { s.first = openIdx[0]; }
    else { s.first = -1; }
    const board = G.el('div', 'memory-board'), grid = G.el('div', 'memory-grid');
    board.append(grid);
    const panel = G.el('div', 'panel memory-panel');
    panel.innerHTML = `<p class="level">Level ${s.lv}</p><p class="label found">Pairs found <b>0</b></p>`;
    panel.append(G.tools([['Hint', () => { s.hints = (s.hints || 0) + 1; G.hint.now(); G.say('Look for a card with a gold centre.'); save(); }], ['New cards', fresh]]));
    function build() {
      grid.textContent = ''; cells.length = 0;
      grid.style.gridTemplateColumns = `repeat(${s.cols}, 1fr)`; grid.style.gridTemplateRows = `repeat(${s.rows}, 1fr)`;
      s.cards.forEach((face, i) => {
        const b = G.el('button', 'mem-card');
        b.innerHTML = `<span class="mem-back" aria-hidden="true"></span><img class="mem-pic" src="${FACES[face].src}" alt="">`;
        G.onTap(b, () => tap(i)); grid.append(b); cells.push(b);
      });
    }
    function tap(i) {
      if (busy || s.up[i] || s.matched[i]) return;
      s.up[i] = true; G.sound.tap();
      if (s.first < 0) { s.first = i; G.say('Tap another card to find its match.'); }
      else {
        const a = s.first; s.first = -1;
        if (s.cards[a] === s.cards[i]) { s.matched[a] = s.matched[i] = true; G.sound.good(); save(); paint(); if (s.matched.every(Boolean)) { win(); return; } G.say('A pair. Tap two more cards.'); }
        else { busy = true; save(); paint(); setTimeout(() => { s.up[a] = false; s.up[i] = false; busy = false; save(); paint(); G.say(SAY); }, 820); G.say('These pictures are different.'); }
      }
      save(); paint();
    }
    function fresh() { const D = R.deck(s.lv, FACES.length); s.cols = D.cols; s.rows = D.rows; s.cards = D.cards; s.up = D.cards.map(() => false); s.matched = D.cards.map(() => false); s.first = -1; s.hints = 0; G.store.del('play.memory'); build(); paint(); save(); G.say(SAY); }
    function paint() {
      let found = 0;
      cells.forEach((b, i) => {
        b.classList.toggle('is-up', s.up[i] || s.matched[i]);
        b.classList.toggle('is-matched', s.matched[i]);
        b.setAttribute('aria-label', `Card ${i + 1}, ${s.up[i] || s.matched[i] ? FACES[s.cards[i]].name : 'face down'}${s.matched[i] ? ', matched' : ''}`);
        if (s.matched[i]) found++;
      });
      panel.querySelector('.found b').textContent = found / 2;
      panel.querySelector('.found').setAttribute('aria-label', found === 2 ? '1 pair found' : found / 2 + ' pairs found');
    }
    function save() { G.store.set('play.memory', s); }
    function win() {
      G.store.set('level.memory', Math.max(0, s.lv - (s.hints >= 4 ? 2 : s.hints >= 2 ? 1 : 0))); G.store.del('play.memory');
      G.win('You found every pair. Well done.', 'Next level', () => G.open(game));
    }
    build(); G.table(stage, board, panel, [210, 110], (w, h) => {
      const gap = 10;
      const side = Math.max(44, Math.min(132, Math.floor(Math.min((w - (s.cols - 1) * gap) / s.cols, (h - (s.rows - 1) * gap) / s.rows))));
      grid.style.width = Math.round(side * s.cols + (s.cols - 1) * gap) + 'px';
      grid.style.height = Math.round(side * s.rows + (s.rows - 1) * gap) + 'px';
    });
    paint(); G.say(s.first < 0 ? SAY : 'Tap another card to find its match.'); G.pause(300);
    G.hint.set(() => {
      const down = []; cells.forEach((b, i) => { if (!s.up[i] && !s.matched[i]) down.push(i); });
      for (let a = 0; a < down.length; a++) for (let b = a + 1; b < down.length; b++) if (s.cards[down[a]] === s.cards[down[b]]) return [cells[down[a]], cells[down[b]]];
      return down.length ? [cells[down[0]]] : null;
    }, true);
  }
});