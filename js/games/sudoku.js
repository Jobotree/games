/* Sudoku: tap a square, then a number. Each one she finishes makes the next
   a little harder (or easier, if she needed a lot of hints), and none ever
   needs guessing or notes. */
G.games.push({
  id: 'sudoku', name: 'Sudoku',
  start(stage) {
    const game = this, R = RULES.sudoku, SAY = 'Tap an empty square, then a number.';
    let s = G.store.get('play.sudoku', null);
    const nums = (a) => Array.isArray(a) && a.length === 81 && a.every((v) => RULES.whole(v, 10));
    const answer = (t) => {
      if (!t || !nums(t.given) || !nums(t.g) || !t.given.every((v, i) => !v || (t.g[i] === v && !R.clash(t.given, i)))) return null;
      const k = R.solve(t.given); if (!k || t.g.every((v, i) => v === k[i])) return null;
      if (!Array.isArray(t.past) || !t.past.every((m) => Array.isArray(m) && RULES.whole(m[0], 81) && !t.given[m[0]] && RULES.whole(m[1], 10))) t.past = [];
      t.hints = RULES.whole(t.hints, 99) ? t.hints : 0; return k;
    };
    let key = answer(s);
    if (key && !answer(s.old)) s.old = null;
    const level = G.store.count('level.sudoku') + 1;
    /* smooth.sudoku: how far the puzzles are held back from her level */
    const hard = Math.max(0, Math.min(R.CLUES.length, level - G.store.count('smooth.sudoku')) - 1);
    const fresh = (old) => { const given = R.make(R.CLUES[hard], 250); return { given, g: given.slice(), past: [], hints: 0, old }; };
    if (!key) { s = fresh(null); key = R.solve(s.given); }
    const save = () => G.store.set('play.sudoku', s), a = (v) => (v === 8 ? 'an 8' : `a ${v}`);

    const board = G.el('div', 'sudoku frame'), panel = G.el('div', 'panel sudoku-panel'), pad = G.el('div', 'pad');
    let at = -1, glow = 0, slips = 0, over = false; /* glow: a number to light up everywhere */
    const cells = s.g.map((_, i) => {
      const b = G.el('button', 'cell' + (s.given[i] ? ' is-given' : '') + (i % 9 === 2 || i % 9 === 5 ? ' is-right' : '') + (Math.floor(i / 9) % 3 === 2 && i < 72 ? ' is-low' : ''));
      G.onTap(b, () => tap(i)); board.append(b); return b;
    });
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => { const b = G.el('button', 'key', `${v}`); b.setAttribute('aria-label', `Put in ${v}`); G.onTap(b, () => put(v)); pad.append(b); return b; });
    panel.append(G.el('p', 'level', `Level ${level}`), pad, G.tools([['Rub out', () => put(0)], ['Undo', undo], ['Hint', help], ['New puzzle', another]]));
    G.table(stage, board, panel, [270, innerWidth < 700 ? 194 : 172], (w, h) => {
      const size = Math.floor(Math.min(w - 8, h - 8) / 9); board.style.width = board.style.height = size * 9 + 'px'; board.style.setProperty('--cell', size + 'px');
    });

    function paint() {
      const same = glow || (at >= 0 ? s.g[at] : 0);
      cells.forEach((b, i) => {
        const v = s.g[i], bad = !s.given[i] && R.clash(s.g, i);
        b.textContent = v || '';
        b.classList.toggle('is-at', i === at); b.classList.toggle('is-near', at >= 0 && i !== at && R.PEERS[at].includes(i));
        b.classList.toggle('is-same', !!same && v === same && i !== at); b.classList.toggle('is-bad', bad);
        b.setAttribute('aria-label', `Row ${Math.floor(i / 9) + 1}, column ${(i % 9) + 1}, ${v || 'empty'}${bad ? ', does not fit' : ''}`);
      });
      keys.forEach((b, k) => b.classList.toggle('is-done', s.g.filter((v, i) => v === k + 1 && key[i] === v).length === 9));
    }
    function tap(i) {
      if (over) return;
      G.sound.tap(); at = i === at ? -1 : i; glow = 0; paint();
      G.say(at < 0 ? SAY : s.given[i] ? `These are all the ${s.g[i]}s so far.` : s.g[i] ? 'Tap another number, or Rub out.' : 'Now tap a number.');
    }
    function put(v) {
      if (over) return;
      if (at < 0) { G.sound.tap(); glow = v; paint(); G.say('Tap a square first.'); return; }
      if (s.given[at]) { G.sound.no(); G.say('That number is part of the puzzle. Tap an empty square.'); return; }
      if (s.g[at] === v) return;
      const i = at; s.past.push([i, s.g[i]]); s.g[i] = v; slips = s.g.some((x, j) => x && x !== key[j]) ? slips + (v ? 1 : 0) : 0;
      /* a number that clashes stays chosen, ready to be changed */
      if (v && R.clash(s.g, i)) { glow = 0; paint(); G.sound.no(); G.say(`There’s already ${a(v)} in that row, column or box.`); save(); return; }
      if (v) at = -1;
      glow = v; paint();
      if (v && R.UNITS.some((u) => u.includes(i) && u.every((j) => s.g[j] === key[j]))) G.sound.good(); else G.sound.tap(); /* a chime for each finished row, column or box */
      const left = s.g.filter((x) => !x).length;
      if (!left) {
        if (s.g.every((x, i) => x === key[i])) { won(); return; }
        G.say('Nearly! Something isn’t right yet. Tap Hint.');
      } else if (slips > 3) G.say('One number isn’t right. Tap Hint to find it.');
      else G.say(!v ? 'Now tap a number.' : left === 1 ? 'One square left!' : left < 6 ? `Only ${left} squares left!` : SAY);
      save();
    }
    /* A different puzzle, just as hard. Undo brings the last one back. */
    function another() {
      if (over) return;
      G.sound.tap(); const { given, g, past, hints } = s;
      s = fresh(past.length ? { given, g, past, hints } : s.old); save(); G.open(game); G.say(s.old ? 'A new puzzle. Undo brings the last one back.' : 'Here is a new puzzle.');
    }
    function undo() {
      if (over) return;
      if (!s.past.length && s.old) { s = s.old; save(); G.sound.tap(); G.open(game); G.say('Here is your last puzzle.'); return; }
      if (!s.past.length) { G.say('There is nothing to undo.'); return; }
      const [i, v] = s.past.pop(); at = i; glow = 0; s.g[i] = v; G.sound.tap(); paint(); G.say(v ? 'Tap another number, or Rub out.' : 'Now tap a number.'); save();
    }
    function won() {
      over = true; at = -1; glow = 0; paint(); G.store.del('play.sudoku'); G.store.set('level.sudoku', level); if (s.hints > 8) G.store.set('smooth.sudoku', level - Math.max(0, hard - 1));
      panel.classList.add('is-over'); board.classList.add('is-over');
      G.win(`Level ${level} complete!`, 'Next level', () => G.open(game));
    }
    /* First any number that is wrong, then a square she could work out now, near where she is looking. */
    function advice() {
      const wrong = s.g.findIndex((v, i) => v && v !== key[i]); if (wrong >= 0) return { i: wrong, wrong: true };
      const all = R.certain(s.g, false); return all.find((c) => c.i === at) || all.find((c) => at >= 0 && R.PEERS[at].includes(c.i)) || all[0];
    }
    let plan = null, told = -1;
    function help() {
      if (over) return;
      const c = plan = advice(); if (c.i !== told) s.hints = Math.min(98, s.hints + 1); told = c.i; save();
      at = c.i; glow = c.wrong ? 0 : c.v; paint(); G.hint.now(); plan = null;
      G.say(c.wrong ? `This ${s.g[c.i]} isn’t right. Tap Rub out.` : c.why === 'only' ? `Only ${a(c.v)} can go here.` : `This is the only place for ${a(c.v)} in this ${c.why}.`);
    }
    paint(); save(); G.say(SAY); G.hint.set(() => { const c = plan || advice(); return c && cells[c.i]; }, true);
  }
});
