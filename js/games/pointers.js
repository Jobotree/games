/* Pointers: turn the arrows so they all point the same way. Tapping a tile
   turns that tile and its neighbours one quarter-turn clockwise. Every start
   can be solved, because every turn can be undone. */
G.games.push({
  id: 'pointers', name: 'Pointers',
  start(stage) {
    const game = this, R = RULES.pointers;
    const SAY = 'Tap the arrows to point them all the same way.';
    const cells = [];
    let s = G.store.get('play.pointers', null);
    const ok = s && RULES.whole(s.lv, 999) && RULES.whole(s.cols, 8) && RULES.whole(s.rows, 8) && Array.isArray(s.dirs) && s.dirs.length === s.cols * s.rows && s.dirs.every((d) => RULES.whole(d, 4));
    if (!ok) { const lv = G.store.count('level.pointers') + 1, L = R.level(lv); s = { lv, cols: L.cols, rows: L.rows, dirs: L.dirs, past: [] }; }
    if (!Array.isArray(s.past)) s.past = [];
    const board = G.el('div', 'pointers-board'), grid = G.el('div', 'pointers-grid');
    board.append(grid);
    const panel = G.el('div', 'panel pointers-panel');
    panel.innerHTML = `<p class="level">Level ${s.lv}</p>`;
    panel.append(G.tools([['Hint', () => { s.hints = (s.hints || 0) + 1; G.hint.now(); G.say('Tap the gold tile. Nearby arrows turn too.'); save(); }], ['Undo', undo], ['New puzzle', fresh]]));
    function build() {
      grid.textContent = ''; cells.length = 0;
      grid.style.gridTemplateColumns = `repeat(${s.cols}, 1fr)`; grid.style.gridTemplateRows = `repeat(${s.rows}, 1fr)`;
      for (let i = 0; i < s.cols * s.rows; i++) {
        const c = G.el('button', 'pointer-tile');
        c.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 82 L50 22 M50 22 L32 42 M50 22 L68 42" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        G.onTap(c, () => tap(i)); grid.append(c); cells.push(c);
      }
    }
    /* taps still needed on each tile, worked out when a hint is first wanted */
    let plan = null;
    const uniform = () => s.dirs.every((d) => d === s.dirs[0]);
    function tap(i) {
      s.past.push(s.dirs.slice()); if (s.past.length > 40) s.past.shift();
      s.dirs = R.turn(s.dirs, s.cols, s.rows, i);
      if (plan) plan[i] = (plan[i] + 3) % 4;
      G.sound.tap(); paint(); save();
      if (uniform()) { G.sound.good(); win(); } else G.say(SAY);
    }
    function undo() {
      if (!s.past.length) { G.sound.no(); G.say('Tap an arrow to turn it.'); return; }
      s.dirs = s.past.pop(); plan = null; G.sound.tap(); paint(); save(); G.say(SAY);
    }
    function fresh() { const L = R.level(s.lv); s.cols = L.cols; s.rows = L.rows; s.dirs = L.dirs; s.past = []; s.hints = 0; plan = null; G.store.del('play.pointers'); build(); paint(); save(); G.say(SAY); }
    function paint() {
      cells.forEach((c, i) => {
        c.firstElementChild.style.transform = `rotate(${s.dirs[i] * 90}deg)`;
        c.setAttribute('aria-label', `Arrow pointing ${['up', 'right', 'down', 'left'][s.dirs[i]]}, row ${Math.floor(i / s.cols) + 1}, column ${i % s.cols + 1}`);
      });
    }
    function save() { G.store.set('play.pointers', s); }
    function win() {
      G.store.set('level.pointers', Math.max(0, s.lv - (s.hints >= 4 ? 2 : s.hints >= 2 ? 1 : 0))); G.store.del('play.pointers');
      G.win('All the arrows point the same way.', 'Next level', () => G.open(game));
    }
    build(); G.table(stage, board, panel, [210, 110], (w, h) => {
      const cell = Math.max(40, Math.min(96, Math.floor(Math.min((w - (s.cols - 1) * 6) / s.cols, (h - (s.rows - 1) * 6) / s.rows))));
      grid.style.width = Math.round(cell * s.cols + (s.cols - 1) * 6) + 'px'; grid.style.height = Math.round(cell * s.rows + (s.rows - 1) * 6) + 'px';
    });
    paint(); G.say(SAY); G.pause(300);
    G.hint.set(() => {
      if (!plan) plan = R.solve(s.dirs, s.cols, s.rows);
      const i = plan ? plan.findIndex((t) => t) : -1;
      return i < 0 ? null : cells[i];
    }, true);
  }
});