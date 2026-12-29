/* Colour Connect: join the two dots of each colour with a line that does not
   cross another line. Tap a dot to begin, then tap or slide across free
   squares to lead the line. Every level can be joined without crossings. */
G.games.push({
  id: 'connect', name: 'Colour Connect',
  start(stage) {
    const game = this, R = RULES.connect, K = R.KINDS;
    const HEX = { blue: '#2d68ad', amber: '#c9781a', rose: '#b03a4e', green: '#1f5244', gold: '#d99a12', plum: '#8d74b5' };
    const SAY = 'Tap a dot. Then tap its match.';
    const cells = [];
    let won = false, dragFrom = -1;
    let s = G.store.get('play.connect', null);
    const ok = s && RULES.whole(s.lv, 999) && RULES.whole(s.n, 8) && Array.isArray(s.pairs) && s.pairs.length > 0 && s.pairs.length <= K.length &&
      s.pairs.every((pr) => Array.isArray(pr) && pr.length === 2 && pr.every((c) => RULES.whole(c, s.n * s.n))) &&
      s.paths && typeof s.paths === 'object';
    if (!ok) { const lv = G.store.count('level.connect') + 1, L = R.level(lv); s = { lv, n: L.n, pairs: L.pairs, paths: {}, cur: -1 }; }
    s.pairs.forEach((_, i) => { if (!Array.isArray(s.paths[i])) s.paths[i] = []; });
    if (!RULES.whole(s.cur, K.length) && s.cur !== -1) s.cur = -1;
    const board = G.el('div', 'connect-board'), grid = G.el('div', 'connect-grid'), lines = G.el('div', 'connect-lines');
    board.append(grid, lines);
    const panel = G.el('div', 'panel connect-panel');
    panel.innerHTML = `<p class="level">Level ${s.lv}</p>`;
    panel.append(G.tools([['Hint', () => { s.hints = (s.hints || 0) + 1; G.hint.now(); G.say('Join the two dots with gold rings.'); save(); }], ['Clear lines', clear], ['New puzzle', fresh]]));
    const dotOf = (i) => { for (let ci = 0; ci < s.pairs.length; ci++) if (s.pairs[ci][0] === i || s.pairs[ci][1] === i) return ci; return -1; };
    const freeFor = (ci, c) => {
      for (let k = 0; k < s.pairs.length; k++) if (k !== ci && (s.pairs[k][0] === c || s.pairs[k][1] === c)) return false;
      for (const key in s.paths) { const k = +key; if (k !== ci && s.paths[k].indexOf(c) >= 0) return false; }
      return true;
    };
    const lineCells = (a, b, first) => {
      const ax = a % s.n, ay = (a / s.n) | 0, bx = b % s.n, by = (b / s.n) | 0, out = [], c = (x, y) => y * s.n + x;
      if (first === 'x') {
        let x = ax; const sx = Math.sign(bx - ax) || 1; while (x !== bx) { x += sx; out.push(c(x, ay)); }
        let y = ay; const sy = Math.sign(by - ay) || 1; while (y !== by) { y += sy; out.push(c(bx, y)); }
      } else {
        let y = ay; const sy = Math.sign(by - ay) || 1; while (y !== by) { y += sy; out.push(c(ax, y)); }
        let x = ax; const sx = Math.sign(bx - ax) || 1; while (x !== bx) { x += sx; out.push(c(x, by)); }
      }
      return out;
    };
    const complete = (ci) => { const p = s.paths[ci]; if (p.length < 2) return false; const [a, b] = s.pairs[ci]; return (p[0] === a && p[p.length - 1] === b) || (p[0] === b && p[p.length - 1] === a); };
    function build() {
      grid.textContent = ''; cells.length = 0;
      grid.style.gridTemplateColumns = `repeat(${s.n}, 1fr)`; grid.style.gridTemplateRows = `repeat(${s.n}, 1fr)`;
      lines.firstElementChild && lines.firstElementChild.setAttribute('viewBox', `0 0 ${s.n} ${s.n}`);
      if (!lines.firstElementChild) { lines.innerHTML = `<svg viewBox="0 0 ${s.n} ${s.n}" preserveAspectRatio="none" aria-hidden="true"></svg>`; }
      for (let i = 0; i < s.n * s.n; i++) {
        const ci = dotOf(i), c = G.el('button', 'connect-cell');
        if (ci >= 0) c.innerHTML = `<span class="cdot" style="background:${HEX[K[ci].name]}"><svg viewBox="0 0 100 100" fill="#fffdf8" aria-hidden="true">${G.drawings.symbols[K[ci].symbol]}</svg></span>`;
        c.setAttribute('aria-label', `${ci >= 0 ? K[ci].name + ' dot with a ' + K[ci].symbol : 'Square'}, row ${Math.floor(i / s.n) + 1}, column ${i % s.n + 1}`);
        G.onTap(c, () => tap(i));
        G.onDrag(c, { move: (dx, dy, x, y) => slide(x, y, i), end: () => { dragFrom = -1; save(); }, cancel: () => { dragFrom = -1; } });
        grid.append(c); cells.push(c);
      }
    }
    function tap(i) {
      const ci = dotOf(i);
      if (ci >= 0) {
        if (s.cur >= 0 && ci === s.cur) step(i);
        else { s.cur = ci; s.paths[ci] = [i]; G.sound.tap(); G.say(`Tap the other ${K[ci].symbol}.`); }
      } else {
        if (s.cur < 0) { G.sound.no(); G.say('Tap a dot to start a line.'); return; }
        step(i);
      }
      paint(); save();
    }
    function slide(x, y, origin) {
      const r = grid.getBoundingClientRect();
      const cx = Math.floor(((x - r.left) / r.width) * s.n), cy = Math.floor(((y - r.top) / r.height) * s.n);
      if (cx < 0 || cy < 0 || cx >= s.n || cy >= s.n) return;
      const i = cy * s.n + cx, ci = dotOf(i);
      if (origin !== dragFrom) {
        dragFrom = origin;
        const o = dotOf(origin);
        if (o >= 0) { s.cur = o; s.paths[o] = [origin]; }
        else if (s.cur < 0) return; /* a slide begun on a free square with no colour picked leads nothing */
      }
      if (ci >= 0 && ci !== s.cur) { s.cur = ci; s.paths[ci] = [i]; }
      else if (s.cur >= 0) step(i);
      paint();
    }
    function step(i) {
      const path = s.paths[s.cur], tip = path[path.length - 1];
      if (i === tip) return;
      const idx = path.indexOf(i);
      if (idx >= 0) { path.length = idx + 1; G.sound.tap(); return; }
      for (const first of ['x', 'y']) {
        const mid = lineCells(tip, i, first);
        if (mid.every((c) => freeFor(s.cur, c))) { path.push(...mid); G.sound.tap(); check(); return; }
      }
      G.sound.no(); G.say('Try a path through empty squares.');
    }
    function check() {
      if (s.pairs.every((_, ci) => complete(ci))) win();
      else if (complete(s.cur)) G.say('A pair joined. Tap another dot.');
    }
    function clear() { s.pairs.forEach((_, ci) => { s.paths[ci] = []; }); s.cur = -1; G.store.del('play.connect'); G.sound.tap(); paint(); G.say(SAY); }
    function fresh() { won = false; s.hints = 0; const lv = s.lv, L = R.level(lv); s.n = L.n; s.pairs = L.pairs; s.paths = {}; s.cur = -1; s.pairs.forEach((_, i) => { s.paths[i] = []; }); G.store.del('play.connect'); build(); paint(); save(); G.say(SAY); }
    function paint() {
      let svg = '';
      s.pairs.forEach((_, ci) => {
        const p = s.paths[ci];
        if (p.length >= 2) svg += `<polyline points="${p.map((c) => `${(c % s.n) + 0.5},${((c / s.n) | 0) + 0.5}`).join(' ')}" fill="none" stroke="${HEX[K[ci].name]}" stroke-width="0.5" stroke-linecap="round" stroke-linejoin="round" opacity="${s.cur === ci || complete(ci) ? 1 : 0.8}"/>`;
      });
      lines.firstElementChild.innerHTML = svg;
      cells.forEach((cell, i) => { const ci = dotOf(i); cell.classList.toggle('is-cur', ci >= 0 && s.cur === ci); cell.classList.toggle('is-linked', ci >= 0 && complete(ci)); });
    }
    function save() { if (!won) G.store.set('play.connect', s); }
    function win() {
      won = true; G.store.set('level.connect', Math.max(0, s.lv - (s.hints >= 4 ? 2 : s.hints >= 2 ? 1 : 0))); G.store.del('play.connect');
      G.win('Every pair is joined. A lovely pattern.', 'Next level', () => G.open(game));
    }
    build(); G.table(stage, board, panel, [210, 110], (w, h) => { const sq = Math.floor(Math.min(w, h) - 4); grid.style.width = sq + 'px'; grid.style.height = sq + 'px'; });
    paint(); G.say(SAY); G.pause(300);
    G.hint.set(() => { const ci = s.pairs.findIndex((_, k) => !complete(k)); return ci < 0 ? null : s.pairs[ci].map((c) => cells[c]); }, true);
  }
});