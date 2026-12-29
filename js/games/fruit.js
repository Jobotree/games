/* Fruit Match: swap two neighbours to line up three or more. Four in a row
   makes a golden fruit, which clears its whole row and column. Three or more
   hints keep the next level at the same difficulty once. */
G.games.push({
  id: 'fruit', name: 'Fruit Match',
  start(stage) {
    const game = this, F = RULES.fruit, N = F.N, SAY = 'Tap two fruits to swap. Make rows of three.', NEXT = 'Now tap the one next to it.';
    const FACES = ['Strawberry', 'Lemon', 'Plum', 'Orange', 'Pear'], src = FACES.map((f) => G.plates.find((p) => p.id === 'fruit-' + f.toLowerCase()).src);
    const ok = (s) => s && Array.isArray(s.g) && s.g.length === N * N && s.g.every((v) => RULES.whole(v, 15) && v % 10 < F.KINDS) && !F.runs(s.g).length &&
      Array.isArray(s.want) && s.want.length === F.KINDS && s.want.every((v) => RULES.whole(v, 99)) && s.want.some((v) => v) && Number.isInteger(s.moves) && s.moves > 0 && s.moves < 99;
    let s = G.store.get('play.fruit', null);
    /* held: how many levels' worth the targets are held back */
    if (!ok(s)) { const l = F.level(Math.max(1, level() - G.store.count('held.fruit'))); s = { g: F.board(), want: l.want, moves: l.moves + Math.min(6, G.store.count('smooth.fruit') * 2) }; }
    if (!F.moves(s.g).length) s.g = F.board();
    s.hints = RULES.whole(s.hints, 99) && s.hints ? s.hints : undefined;
    function level() { return G.store.count('level.fruit') + 1; }
    const goals = s.want.map((n, k) => k).filter((k) => s.want[k]);

    const board = G.el('div', 'orchard frame'), panel = G.el('div', 'panel fruit-panel');
    const big = G.el('div', 'chain'); big.setAttribute('aria-hidden', 'true');
    panel.innerHTML = `<p class="level">Level ${level()}</p><p class="label">Collect</p><ul>${goals.map((k) => `<li><img src="${src[k]}" alt="${FACES[k]}"><b></b></li>`).join('')}</ul><p class="moves"><b></b> <span>moves left</span></p>`;
    let told = -1;
    panel.append(G.tools([['Hint', () => {
      if (busy) return;
      pick(-1);
      if (told !== s.moves) { told = s.moves; s.hints = Math.min(98, (s.hints || 0) + 1); G.store.set('play.fruit', s); }
      G.hint.now(); G.say('Tap these two fruits.');
    }]]));
    const counts = panel.querySelectorAll('li b'), left = panel.querySelector('.moves b');
    const now = level(); let want = s.want.slice(), at = s.g.map((v) => make(v)), size = 80, picked = -1, busy = false;
    board.append(big);

    function make(v) {
      const b = G.el('button', 'fruit-cell', `<img src="${src[F.kind(v)]}" alt="">`), it = { b, v };
      dress(it); board.append(b);
      G.onTap(b, () => tap(at.indexOf(it)));
      G.onDrag(b, { move() {}, cancel() {}, end(x, y) { return slide(at.indexOf(it), x, y); } });
      return it;
    }
    function dress(it) { it.b.classList.toggle('is-gold', F.gold(it.v)); it.b.setAttribute('aria-label', (F.gold(it.v) ? 'Golden ' : '') + FACES[F.kind(it.v)]); }
    function place(it, i, from) { it.b.style.transform = `translate(${(i % N) * size}px, ${(from === undefined ? Math.floor(i / N) : from) * size}px)`; }
    function tally() { goals.forEach((k, i) => { counts[i].textContent = want[k] || '✓'; counts[i].parentNode.classList.toggle('is-done', !want[k]); }); left.textContent = s.moves; panel.querySelector('.moves').classList.toggle('is-low', s.moves <= 3); panel.querySelector('.moves span').textContent = s.moves === 1 ? 'move left' : 'moves left'; }
    G.table(stage, board, panel, [230, 190], (w, h) => {
      size = Math.floor(Math.min(w - 8, h - 8) / N); board.style.width = board.style.height = size * N + 'px'; board.style.setProperty('--cell', size + 'px');
      at.forEach((it, i) => place(it, i));
    });

    function pick(i) {
      if (picked >= 0) at[picked].b.classList.remove('is-picked');
      const changed = picked !== i; picked = i;
      if (i >= 0) { at[i].b.classList.add('is-picked'); s.pick = i; } else delete s.pick;
      if (changed) G.store.set('play.fruit', s); /* so the chosen fruit is still chosen if she leaves */
    }
    function tap(i) {
      if (busy || i < 0) return;
      if (picked < 0) { pick(i); G.sound.tap(); G.say(NEXT); return; }
      if (picked === i) { pick(-1); G.say(SAY); return; }
      if (F.beside(picked, i)) { const a = picked; pick(-1); swap(a, i); } else { pick(i); G.sound.tap(); }
    }
    function slide(i, x, y) {
      if (busy || i < 0) return true;
      const r = board.getBoundingClientRect(), dx = x - r.left - ((i % N) + 0.5) * size, dy = y - r.top - (Math.floor(i / N) + 0.5) * size;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < size * 0.5) return false;
      const j = Math.abs(dx) > Math.abs(dy) ? i + Math.sign(dx) : i + Math.sign(dy) * N;
      pick(-1); if (j >= 0 && j < N * N && F.beside(i, j)) swap(i, j);
      return true;
    }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    async function swap(a, b) {
      busy = true; board.classList.add('is-busy');
      const cross = () => { [at[a], at[b]] = [at[b], at[a]]; place(at[a], a); place(at[b], b); };
      cross(); G.sound.tap(); await wait(230);
      if (!board.isConnected) return;
      let g = at.map((it) => it.v), hit = F.burst(g, [a, b]), chain = 0;
      if (!hit) { cross(); G.sound.no(); G.say('Try swapping a different pair.'); await wait(200); busy = false; board.classList.remove('is-busy'); return; }
      /* Work the whole move out and save it first, then show it, so nothing
         is lost if she leaves while the fruit is still falling. */
      const steps = [];
      while (hit) { const f = F.fall(g, hit); hit.gone.forEach((i) => { const k = F.kind(g[i]); if (s.want[k]) s.want[k]--; }); steps.push({ g, hit, f }); g = f.g; hit = F.burst(g); }
      s.moves--; s.g = F.moves(g).length ? g : F.board();
      const won = !s.want.some((v) => v), lost = !won && !s.moves;
      if (won) {
        const same = (s.hints || 0) >= 3 && G.store.get('again.fruit', false) !== true;
        if (same) G.store.set('held.fruit', G.store.count('held.fruit') + 1);
        G.store.set('again.fruit', same);
        G.store.del('play.fruit'); G.store.del('smooth.fruit'); G.store.set('level.fruit', now);
      }
      else if (lost) { G.store.del('play.fruit'); G.store.set('smooth.fruit', G.store.count('smooth.fruit') + 1); } /* a few more moves next time */
      else G.store.set('play.fruit', s);
      G.say(SAY); tally();
      for (const step of steps) {
        const { hit, f } = step; chain++;
        if (chain > 1 || hit.gone.length > 6) cheer(chain > 4 ? 'Amazing!' : chain > 3 ? 'Brilliant!' : chain > 2 ? 'Triple!' : chain > 1 ? 'Double!' : 'Lovely!');
        [0, 4, 7].forEach((n, k) => G.sound.note(58 + Math.min(chain, 7) * 2 + n, 0.6, 0.15, k * 0.05));
        hit.gone.forEach((i) => { const k = F.kind(step.g[i]); if (want[k]) want[k]--; if (!hit.made.includes(i)) at[i].b.classList.add('is-gone'); });
        tally(); await wait(270); if (!board.isConnected) return;
        const fresh = Array(N).fill(0), old = at;
        f.from.forEach((x, i) => { if (x < 0) fresh[i % N]++; });
        old.forEach((it, i) => { if (!f.from.includes(i)) it.b.remove(); });
        at = f.from.map((x, i) => { if (x >= 0) { old[x].v = f.g[i]; dress(old[x]); return old[x]; } const it = make(f.g[i]); it.b.classList.add('is-new'); place(it, i, Math.floor(i / N) - fresh[i % N]); return it; });
        void board.offsetWidth;
        at.forEach((it, i) => { it.b.classList.remove('is-new'); place(it, i); });
        if (hit.made.length) G.say('A golden fruit! Match it to clear its row and column.');
        await wait(330); if (!board.isConnected) return;
      }
      /* The board stays still once the level is over. */
      if (won) { panel.classList.add('is-over'); G.win(`Level ${now} complete!`, 'Next level', () => G.open(game)); return; }
      if (lost) { panel.classList.add('is-over'); G.finish(s.want.reduce((a, b) => a + b, 0) <= 5 ? 'Nearly there. Try again.' : 'Out of moves. Have another go.', 'Try again', () => G.open(game)); return; }
      if (s.g !== g) { G.say('No swaps left, so here’s some fresh fruit.'); at.forEach((it, i) => { it.v = s.g[i]; it.b.firstChild.src = src[F.kind(it.v)]; dress(it); }); }
      busy = false; board.classList.remove('is-busy'); G.hint.restart();
    }
    function cheer(text) { big.textContent = text; big.classList.remove('is-on'); void big.offsetWidth; big.classList.add('is-on'); }
    const held = RULES.whole(s.pick, N * N) ? s.pick : -1; delete s.pick;
    tally(); G.store.set('play.fruit', s); G.say(SAY);
    if (held >= 0) { pick(held); G.say(NEXT); }
    G.hint.set(() => { if (busy) return null; const m = F.best(s.g, s.want); return m && m.map((i) => at[i].b); }, true);
  }
});
