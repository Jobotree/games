/* Draughts against the iPad. It plays a little better each time she wins, and
   a little worse each time she loses. After three or more hints, a win keeps it
   at the same strength once. */
G.games.push({
  id: 'draughts', name: 'Draughts',
  start(stage) {
    const game = this, D = RULES.draughts, SAY = 'You’re red. Tap a piece to move.';
    const saved = G.store.get('play.draughts', null);
    let s = saved, past = [], hints = 0, chosen = null; /* chosen: a piece, or half a jump, to pick up again */
    if (s && D.valid(s.b) && RULES.whole(s.quiet, 80) && s.b.some((v) => v < 0) && s.b.some((v) => v > 0) && D.moves(s.b, s.mine ? -1 : 1).length) {
      s = { b: saved.b, quiet: saved.quiet, mine: !!saved.mine };
      if (Array.isArray(saved.past)) past = saved.past.filter((p) => p && D.valid(p.b) && RULES.whole(p.quiet, 81) && D.moves(p.b, 1).length);
      hints = RULES.whole(saved.hints, 999) ? saved.hints : 0;
      chosen = Array.isArray(saved.path) && saved.path.length && saved.path.every((i) => RULES.whole(i, 64)) ? saved.path : null;
    } else s = { b: D.start(), quiet: 0 };
    /* mine: it is the iPad’s turn. quiet: turns since a piece was taken or an ordinary piece moved. */
    const board = G.el('div', 'draughts frame'), panel = G.el('div', 'panel draughts-panel');
    const level = () => Math.min(G.store.count('level.draughts'), D.levels - 1);
    panel.innerHTML = '<p class="level"></p><div class="tally"><p><i class="man red"></i><b></b></p><p><i class="man black"></i><b></b></p></div>';
    panel.append(G.tools([['Hint', help], ['Undo', undo], ['New game', fresh]]));
    const counts = panel.querySelectorAll('b');
    let size = 80, ms = [], path = [], busy = false, view = s.b, trail = [], multi = false; /* multi: the last move shown took more than one */
    const keep = () => G.store.set('play.draughts', Object.assign({}, s, { past: past.slice(-40), hints }, path.length ? { path: path.slice() } : {}));
    const FOOT = '<svg aria-hidden="true" viewBox="0 0 100 100" style="width:62%;height:62%" fill="#f7e7c4"><ellipse cx="31" cy="66" rx="12" ry="19"/><circle cx="31" cy="36" r="9"/><ellipse cx="69" cy="46" rx="12" ry="19"/><circle cx="69" cy="16" r="9"/></svg>';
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
        /* footprints where a many-jump move has landed, until the next move */
        const foot = !v && multi && trail.indexOf(i) > 0;
        q.innerHTML = v ? `<i class="man ${v > 0 ? 'red' : 'black'}${Math.abs(v) === 2 ? ' is-king' : ''}">${Math.abs(v) === 2 ? '<svg viewBox="0 0 100 100"><path d="M18 74 10 30l22 18L50 20l18 28 22-18-8 44z" fill="#f2c14e" stroke="#2a2833" stroke-width="4" stroke-linejoin="round"/></svg>' : ''}</i>` : foot ? FOOT : '';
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
      keep();
      if (!ms.length) { over(-1); return; }
      if (s.quiet >= 80) { over(0); return; }
      if (s.quiet === 60 || s.quiet === 61) text = 'Ten more moves each, then it’s a draw.';
      G.say(text || (ms[0].took.length ? 'You must take a piece. Tap a ringed one.' : SAY)); paint();
      G.hint.set(find, true);
    }
    function tap(i) {
      if (busy) return;
      if (step() && choices().some((m) => m.path[step()] === i)) { move(i); return; }
      if (step() > 1) { G.say('Keep jumping. Tap the gold square.'); return; }
      if (ms.some((m) => m.path[0] === i)) { path = path[0] === i ? [] : [i]; trail = []; keep(); G.sound.tap(); G.say(path.length ? 'Now tap a gold square.' : SAY); paint(); return; }
      if (s.b[i] > 0) { G.sound.no(); G.say(ms[0].took.length ? 'You must take a piece. Tap a ringed one.' : 'That piece can’t move yet. Tap a ringed one.'); }
    }
    function move(i) {
      path.push(i); trail = path.slice();
      const m = choices()[0], k = step() - 1, before = view;
      multi = m.took.length > 1;
      view = part(s.b, m, k); G.sound.note(m.took.length ? 64 + k * 3 : 60, 0.35, 0.2);
      if (k < m.path.length - 1) { keep(); paint(); G.say('Jump again! Tap the gold square.'); return; }
      if (Math.abs(view[i]) === 2 && Math.abs(before[path[k - 1]]) === 1) { G.sound.good(); }
      past.push({ b: s.b, quiet: s.quiet }); const man = s.b[m.path[0]] === 1;
      s = { b: D.play(s.b, m), quiet: m.took.length || man ? 0 : s.quiet + 1, mine: true };
      busy = true; ms = []; path = []; view = s.b; paint(); G.hint.stop();
      const crowned = man && s.b[i] === 2;
      if (crowned) settle(i);
      if (!D.moves(s.b, -1).length) { over(1); return; }
      keep();
      if (s.quiet >= 80) { over(0); return; }
      G.say(crowned ? 'A king! Now it can go backwards too.' : m.took.length > 1 ? `You took ${m.took.length}! Now it’s my turn.` : 'My turn.');
      setTimeout(reply, crowned ? 1300 : 650);
    }
    async function reply() {
      if (!board.isConnected) return;
      const here = s;
      const m = D.think(s.b, -1, level());
      multi = m.took.length > 1;
      for (let k = 1; k < m.path.length; k++) {
        if (!board.isConnected || s !== here) return;
        view = part(s.b, m, k); trail = m.path.slice(0, k + 1); paint(); slideIn(m.path[k - 1], m.path[k]);
        G.sound.note(m.took.length ? 52 : 55, 0.35, 0.2); await new Promise((r) => setTimeout(r, 480));
      }
      if (!board.isConnected || s !== here) return;
      const end = m.path[m.path.length - 1], wasMan = s.b[m.path[0]] === -1;
      s = { b: D.play(s.b, m), quiet: m.took.length || wasMan ? 0 : s.quiet + 1 };
      const must = (D.moves(s.b, 1)[0] || { took: [] }).took.length;
      turn(must ? 'Your turn. You can take a piece!' : m.took.length ? `I took ${m.took.length === 1 ? 'a piece' : m.took.length + ' pieces'}. Your turn.` : 'Your turn.');
      if (wasMan && s.b[end] === -2) settle(end);
    }
    /* A new crown drops gently onto its piece. */
    function settle(i) {
      const c = squares[i].querySelector('.man svg');
      if (c && c.animate && !G.calm.matches) c.animate([{ transform: 'translateY(-60%) scale(1.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 350, easing: 'ease-out' });
    }
    function slideIn(a, b) {
      const e = squares[b].firstChild; if (!e || !e.animate || G.calm.matches) return;
      e.animate([{ transform: `translate(${((a & 7) - (b & 7)) * size}px, ${((a >> 3) - (b >> 3)) * size}px)` }, { transform: 'none' }], { duration: 330, easing: 'ease-out' });
    }
    function drag(i, dx, dy) {
      if (busy || view[i] <= 0) return;
      if (step() < 2 && path[0] !== i) { if (!ms.some((m) => m.path[0] === i)) return; path = [i]; trail = []; keep(); paint(); }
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
    let told = null;
    function help() {
      if (busy) return;
      if (told !== s.b) { told = s.b; hints = Math.min(998, hints + 1); }
      if (step() < 2) { path = []; paint(); }
      keep(); G.hint.now(); G.say(step() ? 'Tap the outlined square.' : 'Tap the outlined piece, then the square.');
    }
    function undo() {
      if (busy) return;
      if (step() > 1) { trail = []; turn(); return; }
      if (!past.length) { G.say('There is nothing to undo.'); return; }
      G.sound.tap(); G.letGo(); const was = past.pop(); s = { b: was.b, quiet: was.quiet }; trail = []; turn('Your move is undone. Try again.');
    }
    function fresh() { if (busy) return; G.sound.tap(); G.letGo(); past.push({ b: s.b, quiet: s.quiet }); s = { b: D.start(), quiet: 0 }; hints = 0; trail = []; turn('You’re red. You go first.'); }
    function over(who) {
      busy = true; ms = []; path = []; view = s.b; G.store.del('play.draughts'); panel.classList.add('is-over');
      const l = level(); paint();
      const same = who > 0 && hints >= 3 && G.store.get('again.draughts', false) !== true; G.store.set('again.draughts', same);
      G.store.set('level.draughts', Math.max(0, Math.min(D.levels - 1, l + (same ? 0 : who))));
      if (who > 0) G.win('You won. Well played.', 'Play again', () => G.open(game));
      else G.finish(who ? 'Thank you for the game.' : 'It’s a draw. Well played.', 'Play again', () => G.open(game));
    }
    if (s.mine) { busy = true; paint(); G.say('My turn.'); setTimeout(reply, 900); return; }
    turn();
    /* pick up again the piece she had chosen, part-way through its jumps if need be */
    const same = chosen && !busy && ms.find((m) => m.path.length > chosen.length && chosen.every((p, k) => m.path[k] === p));
    if (same) {
      path = chosen.slice(); trail = path.length > 1 ? path.slice() : []; multi = same.took.length > 1; view = part(s.b, same, path.length - 1);
      keep(); paint(); G.say(path.length > 1 ? 'Jump again! Tap the gold square.' : 'Now tap a gold square.');
    }
  }
});
