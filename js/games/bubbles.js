/* This is the first of the six quiet scripts. Keep their controls and
   history together. The stage takes its styles and controls away on exit. */
G.quietRound = function (stage, game, s, progress = []) {
  const key = 'play.' + game.id, back = 'back.' + game.id;
  const tools = G.tools([['Hint', hint], ['Undo', undo]]);
  tools.classList.add('quiet-tools');
  const style = G.el('style');
  style.textContent = `
    #stage { margin-bottom: 90px; }
    .quiet-tools { position: fixed; bottom: max(24px, env(safe-area-inset-bottom)); left: 0; right: 0; }
    .quiet-tools button:disabled { color: #675f52; border-color: var(--line); }
    #stage .is-hint, #next.is-hint, .bubble.is-hint svg, .hand, .space { animation: none; }
    #stage .bubble.is-hint { position: absolute; }
    .bubble.is-hint .ball { stroke-width: 9; }
    #stage .side.is-hint, #stage .chime.is-hint { box-shadow: inset 0 0 0 4px var(--ink), inset 0 0 0 12px var(--gold) !important; }
    #stage .side.is-hint { outline: 7px solid var(--gold); }
    #stage .just-set, #stage .plate, #stage .choice.is-next, #stage .chime.is-struck { animation-duration: .28s; }
    @media (max-width: 700px) {
      .quiet-tools .tool { min-width: 104px; }
      #stage .choice { min-height: 76px; font-size: 28px; padding: 10px; }
      #stage .choices { gap: 16px; }
      #stage .dots { margin-top: 24px; }
    }`;
  stage.append(style, tools);
  if (!Array.isArray(s.past)) s.past = [];
  if (!Number.isInteger(s.hints) || s.hints < 0) s.hints = 0;
  function hint() {
    s.hints++;
    save(); G.sound.tap(); G.hint.now();
  }
  function save() {
    G.store.set(key, s);
    tools.lastChild.disabled = !s.past.length && !G.store.get(back, null);
  }
  function snapshot(state) {
    return { state, counts: progress.map((k) => G.store.count(k)) };
  }
  function remember() {
    const { past, ...state } = s;
    past.push(snapshot(JSON.parse(JSON.stringify(state))));
    if (past.length > 100) past.shift();
  }
  function undo() {
    const step = s.past.pop();
    const previous = step || G.store.get(back, null);
    if (!previous || !previous.state) return;
    if (step) previous.state.past = s.past;
    else G.store.del(back);
    if (Array.isArray(previous.counts)) progress.forEach((k, i) => G.store.set(k, previous.counts[i]));
    G.store.set(key, previous.state);
    G.sound.tap(); G.open(game);
  }
  /* Next is the only reset in these games. Keep the whole previous round,
     including its own undo history, until the following reset. */
  function next(label, prepare) {
    G.next(label, () => {
      G.store.set(back, snapshot(s));
      G.store.del(key);
      if (prepare) prepare();
      G.sound.tap(); G.open(game);
    });
    G.hint.set(() => G.$('#next'));
  }
  save();
  return { tools, style, save, remember, next };
};

/* Bubbles: tap any bubble. It and its matching neighbours pop, and a painting
   appears behind. Every tap works, so it cannot be got wrong or get stuck. */
G.games.push({
  id: 'bubbles', quiet: true, name: 'Bubbles',
  start(stage) {
    const game = this;
    const KINDS = [['blue', 'star'], ['amber', 'leaf'], ['rose', 'flower']];
    const SIZES = [[6, 5], [7, 5], [8, 6]];
    let s = G.store.get('play.bubbles', null);
    const valid = s && SIZES.some(([c, r]) => c === s.cols && r === s.rows) && Array.isArray(s.cells) && s.cells.every((c) => c === -1 || G.within(c, KINDS.length)) && s.cells.length === s.cols * s.rows && G.painting(s.art);
    if (!valid) s = fresh();
    const round = G.quietRound(stage, game, s, ['done.bubbles']);

    function fresh() {
      const [cols, rows] = SIZES[Math.min(SIZES.length - 1, Math.floor(G.store.count('done.bubbles') / 3))];
      const cells = [];
      for (let i = 0; i < cols * rows; i++) {
        const near = [];
        if (i % cols) near.push(cells[i - 1]);
        if (i >= cols) near.push(cells[i - cols]);
        cells.push(near.length && Math.random() < 0.55 ? near[G.rand(near.length)] : G.rand(KINDS.length));
      }
      return { cols, rows, cells, art: G.deal('art', G.paintings.map((p) => p.id), 1)[0] };
    }

    const art = G.painting(s.art);
    const board = G.el('div', 'bubble-board frame');
    board.style.backgroundImage = `url(${art.src})`;
    stage.className = 'centre';
    stage.append(board);
    board.setAttribute('aria-label', art.caption);
    G.say('Tap a bubble.');

    const at = s.cells.map((kind, i) => {
      if (kind < 0) return null;
      const [colour, symbol] = KINDS[kind];
      const b = G.el('button', 'bubble ' + colour, `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ball" cx="50" cy="50" r="44"/><ellipse class="shine" cx="38" cy="24" rx="17" ry="8" transform="rotate(-24 38 24)"/><g class="symbol">${G.drawings.symbols[symbol]}</g></svg>`);
      b.setAttribute('aria-label', `${colour} bubble with a ${symbol}`);
      const item = { b, kind, i };
      G.onTap(b, () => pop(item));
      G.onDrag(b, {
        move() {}, cancel() {},
        end(x, y) {
          /* A wobble onto a matching neighbour still pops the same group.
             Sliding well away remains a way to cancel a press. */
          const target = document.elementFromPoint(x, y);
          const other = at.find((it) => it && it.b.contains(target));
          if (!other || other.kind !== item.kind || Math.abs(other.i % s.cols - item.i % s.cols) +
            Math.abs(Math.floor(other.i / s.cols) - Math.floor(item.i / s.cols)) !== 1) return false;
          pop(item);
        }
      });
      board.append(b);
      return item;
    });

    let w = 0;
    function place(item) {
      const x = item.i % s.cols, y = Math.floor(item.i / s.cols);
      item.b.style.transform = `translate(${x * w}px, ${y * w}px)`;
    }
    G.onLayout(() => {
      w = Math.floor(Math.min((stage.clientWidth - 24) / s.cols, (stage.clientHeight - 24) / s.rows));
      board.style.width = w * s.cols + 'px'; board.style.height = w * s.rows + 'px';
      board.style.setProperty('--cell', w + 1 + 'px');
      at.forEach((it) => it && place(it));
    });

    function group(item) {
      const seen = new Set([item.i]), todo = [item.i];
      while (todo.length) {
        const i = todo.pop(), x = i % s.cols;
        [x > 0 && i - 1, x < s.cols - 1 && i + 1, i - s.cols, i + s.cols].forEach((n) => {
          if (n === false || n < 0 || n >= at.length || seen.has(n) || !at[n] || at[n].kind !== item.kind) return;
          seen.add(n); todo.push(n);
        });
      }
      return [...seen];
    }
    const biggest = () => at.filter(Boolean).reduce((best, it) => { const n = group(it).length; return !best || n > best.n ? { it, n } : best; }, null);

    function pop(item) {
      if (at[item.i] !== item) return;
      round.remember();
      const g = group(item);
      G.sound.note([60, 64, 67][item.kind], 0.5, 0.15);
      const distance = (i) => Math.hypot(i % s.cols - item.i % s.cols, Math.floor(i / s.cols) - Math.floor(item.i / s.cols));
      const far = g.length >= 5 ? Math.max(...g.map(distance)) : 0;
      g.forEach((i) => {
        const b = at[i].b;
        b.disabled = true; at[i] = null;
        if (G.calm.matches) { b.remove(); return; }
        if (far) {
          const delay = Math.round(100 * distance(i) / far);
          b.firstChild.style.animationDelay = delay + 'ms';
          b.firstChild.style.animationDuration = '200ms';
        }
        b.classList.add('is-popped');
        setTimeout(() => b.remove(), 320);
      });
      for (let x = 0; x < s.cols; x++) {
        let floor = s.rows - 1;
        for (let y = s.rows - 1; y >= 0; y--) {
          const it = at[y * s.cols + x];
          if (!it) continue;
          at[y * s.cols + x] = null; it.i = floor * s.cols + x; at[it.i] = it; floor--; place(it);
        }
      }
      G.pause(160);
      s.cells = at.map((it) => (it ? it.kind : -1));
      round.save();
      if (!at.some(Boolean)) {
        if (s.hints < 3) G.store.set('done.bubbles', G.store.count('done.bubbles') + 1);
        G.pause(350); finish();
      }
    }
    function finish() {
      G.say(art.caption);
      round.next('Play again');
    }
    if (!at.some(Boolean)) finish();
    else G.hint.set(() => { const best = biggest(); return best && best.it.b; });
  }
});
