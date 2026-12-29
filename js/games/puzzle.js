/* Picture Puzzle: a jigsaw played with single taps. One space is marked;
   tap the piece that belongs there. */
G.games.push({
  id: 'puzzle', quiet: true, name: 'Picture Puzzle',
  start(stage) {
    const game = this, SIZES = [[3, 2], [3, 3], [4, 3], [5, 4]], U = 100;
    let s = G.store.get('play.puzzle', null);
    const valid = s && SIZES.some(([c, r]) => c === s.cols && r === s.rows) && G.painting(s.art) && Array.isArray(s.left) && s.left.length && Array.isArray(s.tabs) && s.tabs.length === s.cols * s.rows * 2 && s.tabs.every((t) => t === 1 || t === -1) &&
      new Set(s.left).size === s.left.length && s.left.every((i) => Number.isInteger(i) && i >= 0 && i < s.cols * s.rows);
    if (!valid) {
      const [cols, rows] = SIZES[Math.min(SIZES.length - 1, 1 + Math.floor(G.store.count('smooth.puzzle') / 2))];
      const n = cols * rows;
      s = { cols, rows, slips: 0, art: G.deal('art.puzzle', G.paintings.filter((p) => !p.plain).map((p) => p.id), 1)[0],
        left: [...Array(n).keys()], tabs: Array.from({ length: n * 2 }, () => (Math.random() < 0.5 ? 1 : -1)) };
    }
    const { cols, rows } = s, art = G.painting(s.art), W = 4 * U, H = 3 * U;

    const outline = (i) => RULES.jigsaw.outline(cols, rows, s.tabs, W, H, i);
    const image = (extra) => `<image href="${art.src}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" ${extra || ''}/>`;
    const clips = [...Array(cols * rows).keys()].map((i) => `<clipPath id="c${i}"><path d="${outline(i)}"/></clipPath>`).join('');

    const wrap = G.el('div', 'jigsaw');
    const board = G.el('div', 'frame board');
    const tray = G.el('div', 'tray');
    wrap.append(board, tray); stage.className = 'centre'; stage.append(wrap);
    board.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${art.title}"><defs>${clips}</defs>${image('opacity=".3"')}<g class="cuts">${[...Array(cols * rows).keys()].map((i) => `<path d="${outline(i)}"/>`).join('')}</g><g class="set"></g><path class="space" d=""/></svg>`;
    const set = board.querySelector('.set'), space = board.querySelector('.space');
    const put = (i) => { set.insertAdjacentHTML('beforeend', `<g><g clip-path="url(#c${i})">${image()}</g><path class="seam" d="${outline(i)}"/></g>`); return set.lastElementChild; };
    [...Array(cols * rows).keys()].filter((i) => !s.left.includes(i)).forEach(put);

    G.onLayout(() => {
      const w = stage.clientWidth, h = stage.clientHeight, side = w > h * 1.05;
      wrap.classList.toggle('is-side', side);
      const bw = side ? Math.min(w - 250, (h - 16) * 4 / 3) : Math.min(w - 16, (h - 210) * 4 / 3);
      board.style.width = Math.floor(bw) + 'px'; board.style.height = Math.floor(bw * 0.75) + 'px';
      const unit = Math.min(side ? 200 : (w - 80) / 3, side ? (Math.min(h, 760) - 50) / 3 : 180);
      tray.style.setProperty('--piece', Math.floor(unit) + 'px');
    });

    function turn() {
      G.store.set('play.puzzle', s);
      const want = s.left[0];
      space.setAttribute('d', outline(want));
      tray.textContent = '';
      let misses = 0, right;
      const row = (i) => Math.floor(i / cols);
      /* The other pieces come from as far away as possible, so they look different. */
      const others = G.shuffle(s.left.slice(1)).sort((a, b) => Math.abs(row(b) - row(want)) - Math.abs(row(a) - row(want))).slice(0, 2);
      G.shuffle([want, ...others]).forEach((i) => {
        const box = board.querySelectorAll('.cuts path')[i].getBBox();
        const x = box.x - 3, y = box.y - 3, bw = box.width + 6, bh = box.height + 6;
        const b = G.el('button', 'piece', `<svg viewBox="${x} ${y} ${bw} ${bh}" aria-hidden="true"><g clip-path="url(#c${i})">${image()}</g><path class="rim" d="${outline(i)}"/></svg>`);
        b.setAttribute('aria-label', i === want ? 'This piece fits' : 'Puzzle piece');
        if (i === want) right = b;
        G.onTap(b, () => {
          if (i !== want) {
            G.sound.tap(); misses++; s.slips = (s.slips || 0) + 1; G.store.set('play.puzzle', s); b.setAttribute('aria-disabled', 'true');
            G.say('Try another piece for the gold space.');
            if (misses > 1) G.hint.now();
            return;
          }
          s.left.shift(); G.sound.good();
          put(i).classList.add('just-set');
          if (s.left.length) { G.pause(420); G.say('Tap the piece that fits the gold space.'); turn(); return; }
          G.store.del('play.puzzle');
          /* More pieces only after smooth rounds, and fewer again after a harder one. */
          const smooth = G.store.count('smooth.puzzle');
          G.store.set('smooth.puzzle', s.slips > 2 ? Math.max(0, smooth - 2) : Math.min(5, smooth + 1));
          space.setAttribute('d', ''); tray.textContent = ''; board.classList.add('is-whole');
          G.finish(art.caption, 'Play again', () => G.open(game));
        });
        tray.append(b);
      });
      G.hint.set(() => right);
    }
    G.say('Tap the piece that fits the gold space.');
    turn();
  }
});
