/* Draughts against the iPad. It plays a little better each time she wins, and
   a little worse each time she loses. */
G.games.push({
  id: 'draughts', name: 'Draughts',
  start(stage) {
    const game = this, D = RULES.draughts, SAY = 'You’re red. Tap a piece to move.';
    let s = G.store.get('play.draughts', null), past = [];
    if (!(s && D.valid(s.b) && RULES.whole(s.quiet, 80) && s.b.some((v) => v < 0) && s.b.some((v) => v > 0) && D.moves(s.b, s.mine ? -1 : 1).length)) s = { b: D.start(), quiet: 0 };
    /* mine: it is the iPad’s turn. quiet: turns since a piece was taken or an ordinary piece moved. */
    const board = G.el('div', 'draughts frame'), panel = G.el('div', 'panel draughts-panel');
    const level = () => Math.min(G.store.count('level.draughts'), D.levels - 1);
    panel.innerHTML = '<p class="level"></p><div class="tally"><p><i class="man red"></i><b></b></p><p><i class="man black"></i><b></b></p></div>';
    panel.append(G.tools([['Hint', help], ['Undo', undo], ['New game', fresh]]));
    const counts = panel.querySelectorAll('b');
    let size = 80, ms = [], path = [], busy = false, view = s.b, trail = [];
    const squares = Array.from({ length: 64 }, (_, i) => {
      const dark = ((i >> 3) + i) & 1, b = G.el(dark ? 'button' : 'div', 'square' + (dark ? ' dark' : '')); board.append(b);
      if (dark) { G.onTap(b, () => tap(i)); G.onDrag(b, { move: (dx, dy) => drag(i, dx, dy), cancel: () => paint(), end: (x, y) => drop(i, x, y) }); }
      return b;
    });
    G.table(stage, board, panel, [216, 176], (w, h) => { size = Math.floor(Math.min(w - 8, h - 8) / 8); board.style.width = board.style.height = size * 8 + 'px'; board.style.setProperty('--cell', size + 'px'); });

    const step = () => path.length, choices = () => ms.filter((m) => path.every((p, k) => m.path[k] === p));
    function paint() {
      const can = new Set(busy ? [] : step() ? choices().map((m) => m.path[step()]) : []), from = new Set(busy || step() > 1 ? [] : ms.map((m) => m.path[0]));
      const at = path[step() - 1];
      squares.forEach((q, i) => {
        if (!(((i >> 3) + i) & 1)) return;
        const v = view[i];
        q.innerHTML = v ? `<i class="man ${v > 0 ? 'red' : 'black'}${Math.abs(v) === 2 ? ' is-king' : ''}">${Math.abs(v) === 2 ? '<svg viewBox="0 0 100 100"><path d="M18 74 10 30l22 18L50 20l18 28 22-18-8 44z" fill="#f2c14e" stroke="#2a2833" stroke-width="4" stroke-linejoin="round"/></svg>' : ''}</i>` : '';
        q.classList.toggle('is-from', from.has(i) && i !== at); q.classList.toggle('is-picked', i === at); q.classList.toggle('is-to', can.has(i)); q.classList.toggle('is-trail', trail.includes(i));
        q.setAttribute('aria-label', `Row ${(i >> 3) + 1}, column ${(i & 7) + 1}, ${!v ? 'empty' : (v > 0 ? 'your ' : 'black ') + (Math.abs(v) === 2 ? 'king' : 'piece')}${can.has(i) ? ', you can move here' : ''}`);
      });
      counts[0].textContent = view.filter((v) => v > 0).length; counts[1].textContent = view.filter((v) => v < 0).length;
      panel.querySelector('.level').textContent = `Level ${level() + 1}`;
    }
    /* The board part-way through a move of several jumps. */
    function part(b, m, k) {
      b = b.slice(); const v = b[m.path[0]]; b[m.path[0]] = 0; m.took.slice(0, k).forEach((i) => { b[i] = 0; });
      b[m.path[k]] = k === m.path.length - 1 && D.crowned(v, m.path[k]) ? v * 2 : v; return b;
    }
    function turn(text) {
      busy = false; path = []; view = s.b; ms = D.moves(s.b, 1);
      G.store.set('play.draughts', s);
      if (!ms.length) { over(-1); return; }
      if (s.quiet >= 80) { over(0); return; }
      if (s.quiet === 60 || s.quiet === 61) text = 'Ten more moves each, then it’s a draw.';
      G.say(text || (ms[0].took.length ? 'You can take a piece, so you must.' : SAY)); paint();
      G.hint.set(find, true);
    }
    function tap(i) {
      if (busy) return;
      if (step() && choices().some((m) => m.path[step()] === i)) { move(i); return; }
      if (step() > 1) { G.say('Keep jumping. Tap the gold square.'); return; }
      if (ms.some((m) => m.path[0] === i)) { path = path[0] === i ? [] : [i]; trail = []; G.sound.tap(); G.say(path.length ? 'Now tap a gold square.' : SAY); paint(); return; }
      if (s.b[i] > 0) { G.sound.no(); G.say(ms[0].took.length ? 'You must take a piece. Tap a ringed one.' : 'That piece can’t move yet. Tap a ringed one.'); }
    }
    function move(i) {
      path.push(i); trail = path.slice();
      const m = choices()[0], k = step() - 1, before = view;
      view = part(s.b, m, k); G.sound.note(m.took.length ? 64 + k * 3 : 60, 0.35, 0.2);
      if (k < m.path.length - 1) { paint(); G.say('Jump again! Tap the gold square.'); return; }
      if (Math.abs(view[i]) === 2 && Math.abs(before[path[k - 1]]) === 1) { G.sound.good(); }
      past.push({ b: s.b, quiet: s.quiet }); const man = s.b[m.path[0]] === 1;
      s = { b: D.play(s.b, m), quiet: m.took.length || man ? 0 : s.quiet + 1, mine: true };
      busy = true; ms = []; path = []; view = s.b; paint(); G.hint.stop();
      const crowned = man && s.b[i] === 2;
      if (!D.moves(s.b, -1).length) { over(1); return; }
      G.store.set('play.draughts', s);
      if (s.quiet >= 80) { over(0); return; }
      G.say(crowned ? 'A king! Now it can go backwards too.' : m.took.length > 1 ? `You took ${m.took.length}! Now it’s my turn.` : 'My turn.');
      setTimeout(reply, crowned ? 1300 : 650);
    }
    async function reply() {
      if (!board.isConnected) return;
      const here = s;
      const m = D.think(s.b, -1, level());
      for (let k = 1; k < m.path.length; k++) {
        if (!board.isConnected || s !== here) return;
        view = part(s.b, m, k); trail = m.path.slice(0, k + 1); paint(); slideIn(m.path[k - 1], m.path[k]);
        G.sound.note(m.took.length ? 52 : 55, 0.35, 0.2); await new Promise((r) => setTimeout(r, 480));
      }
      if (!board.isConnected || s !== here) return;
      s = { b: D.play(s.b, m), quiet: m.took.length || s.b[m.path[0]] === -1 ? 0 : s.quiet + 1 };
      const must = (D.moves(s.b, 1)[0] || { took: [] }).took.length;
      turn(must ? 'Your turn. You can take a piece!' : m.took.length ? `I took ${m.took.length === 1 ? 'a piece' : m.took.length + ' pieces'}. Your turn.` : 'Your turn.');
    }
    function slideIn(a, b) {
      const e = squares[b].firstChild; if (!e || !e.animate || G.calm.matches) return;
      e.animate([{ transform: `translate(${((a & 7) - (b & 7)) * size}px, ${((a >> 3) - (b >> 3)) * size}px)` }, { transform: 'none' }], { duration: 330, easing: 'ease-out' });
    }
    function drag(i, dx, dy) {
      if (busy || view[i] <= 0) return;
      if (step() < 2 && path[0] !== i) { if (!ms.some((m) => m.path[0] === i)) return; path = [i]; trail = []; paint(); }
      if (path[step() - 1] === i && squares[i].firstChild) { squares[i].firstChild.style.transform = `translate(${dx}px, ${dy}px)`; squares[i].classList.add('is-held'); }
    }
    function drop(i, x, y) {
      squares[i].classList.remove('is-held');
      if (busy) return true;
      const r = board.getBoundingClientRect(), c = Math.floor((x - r.left) / size), w = Math.floor((y - r.top) / size), j = c >= 0 && c < 8 && w >= 0 && w < 8 ? w * 8 + c : -1;
      if (j === i) { if (path[step() - 1] === i) { paint(); G.say('Now tap a gold square.'); return true; } return false; }
      if (path[step() - 1] === i && choices().some((m) => m.path[step()] === j)) { move(j); return true; }
      if (path[step() - 1] === i) { paint(); G.say('It can go to a gold square.'); } else tap(i);
      return true;
    }
    const find = () => { if (busy || !ms.length) return null; const m = step() ? choices()[0] : wise(); return step() ? squares[m.path[step()]] : [squares[m.path[0]], squares[m.path[1]]]; };
    let known = null;
    const wise = () => { if (!known || known.b !== s.b) known = { b: s.b, m: D.think(s.b, 1, 5) }; return known.m; };
    function help() { if (busy) return; if (step() < 2) { path = []; paint(); } G.hint.now(); G.say('Try this move.'); }
    function undo() {
      if (busy) return;
      if (step() > 1) { trail = []; turn(); return; }
      if (!past.length) { G.say('There is nothing to undo.'); return; }
      G.sound.tap(); G.letGo(); s = past.pop(); trail = []; turn('Your move is undone. Try again.');
    }
    function fresh() { if (busy) return; G.sound.tap(); G.letGo(); past.push(s); s = { b: D.start(), quiet: 0 }; trail = []; turn('A new game. You’re red, and you go first.'); }
    function over(who) {
      busy = true; ms = []; path = []; view = s.b; G.store.del('play.draughts'); panel.classList.add('is-over');
      const l = level(); paint();
      G.store.set('level.draughts', Math.max(0, Math.min(D.levels - 1, l + who)));
      if (who > 0) G.win('You beat me! Well played.', 'Play again', () => G.open(game));
      else G.finish(who ? 'I won that one. Good game!' : 'It’s a draw. Good game!', 'Play again', () => G.open(game));
    }
    if (s.mine) { busy = true; paint(); G.say('My turn.'); setTimeout(reply, 900); } else turn();
  }
});
