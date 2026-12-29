/* Picture Puzzle: a jigsaw played with single taps. One space is marked;
   tap the piece that belongs there. */
G.games.push({
  id: 'puzzle', quiet: true, name: 'Picture Puzzle',
  start(stage) {
    const game = this, SIZES = [[3, 2], [3, 3], [4, 3], [5, 4]], U = 100;
    let s = G.store.get('play.puzzle', null);
    const valid = s && SIZES.some(([c, r]) => c === s.cols && r === s.rows) && G.painting(s.art) && Array.isArray(s.left) && Array.isArray(s.tabs) && s.tabs.length === s.cols * s.rows * 2 && s.tabs.every((t) => t === 1 || t === -1) &&
      new Set(s.left).size === s.left.length && s.left.every((i) => Number.isInteger(i) && i >= 0 && i < s.cols * s.rows);
    if (!valid) {
      const [cols, rows] = SIZES[Math.min(SIZES.length - 1, 1 + Math.floor(G.store.count('smooth.puzzle') / 2))];
      const n = cols * rows;
      s = { cols, rows, slips: 0, art: G.deal('art.puzzle', G.paintings.filter((p) => !p.plain).map((p) => p.id), 1)[0],
        left: [...Array(n).keys()], tabs: Array.from({ length: n * 2 }, () => (Math.random() < 0.5 ? 1 : -1)) };
      if (G.store.count('done.puzzle') % 2) {
        const ring = (i) => Math.min(i % cols, cols - 1 - i % cols, Math.floor(i / cols), rows - 1 - Math.floor(i / cols));
        s.left.sort((a, b) => ring(a) - ring(b));
      }
    }
    const { cols, rows } = s, art = G.painting(s.art), W = 4 * U, H = 3 * U;
    const round = G.quietRound(stage, game, s, ['smooth.puzzle', 'done.puzzle']);
    round.style.textContent += '.seam { transition-duration: .28s; }';

    const outline = (i) => RULES.jigsaw.outline(cols, rows, s.tabs, W, H, i);
    const image = (extra) => `<image href="${art.src}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" ${extra || ''}/>`;
    const clips = [...Array(cols * rows).keys()].map((i) => `<clipPath id="c${i}"><path d="${outline(i)}"/></clipPath>`).join('');

    const wrap = G.el('div', 'jigsaw');
    const board = G.el('div', 'frame board');
    const tray = G.el('div', 'tray');
    wrap.append(board, tray); stage.className = 'centre'; stage.append(wrap);
    board.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${art.title}"><defs>${clips}</defs>${image('opacity=".3"')}<g class="cuts">${[...Array(cols * rows).keys()].map((i) => `<path d="${outline(i)}"/>`).join('')}</g><g class="set"></g><path class="space" d=""/></svg>`;
    const set = board.querySelector('.set'), space = board.querySelector('.space');
    const cuts = [...board.querySelectorAll('.cuts path')], seams = [];
    function put(i) {
      set.insertAdjacentHTML('beforeend', `<g><g clip-path="url(#c${i})">${image()}</g><path class="seam" d="${outline(i)}"/></g>`);
      cuts[i].style.opacity = 0;
      seams[i] = set.lastElementChild.querySelector('.seam');
      return set.lastElementChild;
    }
    function soften() {
      const sides = [(i) => i < cols, (i) => i >= cols * (rows - 1), (i) => i % cols === 0, (i) => i % cols === cols - 1];
      sides.forEach((onSide) => {
        if (!s.left.some(onSide)) seams.forEach((seam, i) => { if (onSide(i)) seam.style.opacity = 0; });
      });
    }
    cuts.forEach((_, i) => { if (!s.left.includes(i)) put(i); });
    soften();

    G.onLayout(() => {
      const w = stage.clientWidth, h = stage.clientHeight, side = w > h * 1.05;
      wrap.classList.toggle('is-side', side);
      const bw = side ? Math.min(w - 250, (h - 16) * 4 / 3) : Math.min(w - 16, (h - 210) * 4 / 3);
      board.style.width = Math.floor(bw) + 'px'; board.style.height = Math.floor(bw * 0.75) + 'px';
      const unit = Math.min(side ? 200 : (w - 80) / 3, side ? (Math.min(h, 760) - 50) / 3 : 180);
      tray.style.setProperty('--piece', Math.floor(unit) + 'px');
    });

    function turn() {
      tray.textContent = '';
      if (!s.left.length) {
        space.setAttribute('d', ''); board.classList.add('is-whole');
        G.say(art.caption);
        round.next('Play again');
        return;
      }
      const want = s.left[0];
      space.setAttribute('d', outline(want));
      let right;
      const row = (i) => Math.floor(i / cols);
      /* The other pieces come from as far away as possible, so they look different. */
      if (!Array.isArray(s.order) || !s.order.includes(want) || s.order.length !== Math.min(3, s.left.length) || new Set(s.order).size !== s.order.length || !s.order.every((i) => s.left.includes(i))) {
        const others = G.shuffle(s.left.slice(1)).sort((a, b) => Math.abs(row(b) - row(want)) - Math.abs(row(a) - row(want))).slice(0, 2);
        s.order = G.shuffle([want, ...others]); s.tried = [];
      }
      if (!Array.isArray(s.tried)) s.tried = [];
      G.say(s.tried.length ? 'Try another piece for the gold space.' : 'Tap the piece that fits the gold space.');
      round.save();
      s.order.forEach((i) => {
        const box = cuts[i].getBBox();
        const x = box.x - 3, y = box.y - 3, bw = box.width + 6, bh = box.height + 6;
        const b = G.el('button', 'piece', `<svg viewBox="${x} ${y} ${bw} ${bh}" aria-hidden="true"><g clip-path="url(#c${i})">${image()}</g><path class="rim" d="${outline(i)}"/></svg>`);
        b.setAttribute('aria-label', i === want ? 'This piece fits' : 'Puzzle piece');
        if (i === want) right = b;
        else if (s.tried.includes(i)) b.setAttribute('aria-disabled', 'true');
        function choose() {
          round.remember(); G.sound.tap();
          if (i !== want) {
            s.tried.push(i); s.slips = (s.slips || 0) + 1; round.save(); b.setAttribute('aria-disabled', 'true');
            G.say('Try another piece for the gold space.');
            if (s.tried.length > 1) G.hint.now();
            return;
          }
          s.left.shift(); s.order = null; s.tried = [];
          put(i).classList.add('just-set'); soften();
          if (!s.left.length) {
            const smooth = G.store.count('smooth.puzzle');
            G.store.set('done.puzzle', G.store.count('done.puzzle') + 1);
            G.store.set('smooth.puzzle', s.slips > 2 ? Math.max(0, smooth - 2) : Math.min(5, smooth + (s.hints < 3 ? 1 : 0)));
          }
          round.save(); G.pause(350); turn();
        }
        G.onTap(b, choose);
        G.onDrag(b, {
          move() {}, cancel() {},
          end(x, y) {
            if (!board.contains(document.elementFromPoint(x, y))) return false;
            choose();
            if (s.left.length) G.hint.now();
          }
        });
        tray.append(b);
      });
      G.hint.set(() => right);
    }
    turn();
  }
});
