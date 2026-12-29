/* Bubbles: tap any bubble. It and its matching neighbours pop, and a painting
   appears behind. Every tap works, so it cannot be got wrong or get stuck. */
G.games.push({
  id: 'bubbles', quiet: true, name: 'Bubbles',
  start(stage) {
    const game = this;
    const KINDS = [['blue', 'star'], ['amber', 'leaf'], ['rose', 'flower']];
    const SIZES = [[6, 5], [7, 5], [8, 6]];
    let s = G.store.get('play.bubbles', null);
    const valid = s && SIZES.some(([c, r]) => c === s.cols && r === s.rows) && Array.isArray(s.cells) && s.cells.every((c) => c === -1 || G.within(c, KINDS.length)) && s.cells.length === s.cols * s.rows && G.painting(s.art) && s.cells.some((c) => c >= 0);
    if (!valid) s = fresh();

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
    G.say('Tap a bubble. Matching bubbles pop together.');

    const at = s.cells.map((kind, i) => {
      if (kind < 0) return null;
      const [colour, symbol] = KINDS[kind];
      const b = G.el('button', 'bubble ' + colour, `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ball" cx="50" cy="50" r="44"/><ellipse class="shine" cx="38" cy="24" rx="17" ry="8" transform="rotate(-24 38 24)"/><g class="symbol">${G.drawings.symbols[symbol]}</g></svg>`);
      b.setAttribute('aria-label', `${colour} bubble`);
      const item = { b, kind, i };
      G.onTap(b, () => pop(item));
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
      const g = group(item);
      const scale = [60, 62, 64, 67, 69, 72, 74, 76, 79];
      g.slice(0, 5).forEach((_, k) => G.sound.note(scale[Math.min(8, k + G.rand(3))], 0.5, 0.15, k * 0.055));
      g.forEach((i) => { const b = at[i].b; b.disabled = true; b.classList.add('is-popped'); setTimeout(() => b.remove(), 320); at[i] = null; });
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
      if (at.some(Boolean)) { G.store.set('play.bubbles', s); return; }
      G.store.del('play.bubbles');
      G.store.set('done.bubbles', G.store.count('done.bubbles') + 1);
      G.finish(art.caption, 'Play again', () => G.open(game));
    }
    G.hint.set(() => { const best = biggest(); return best && best.it.b; });
  }
});
