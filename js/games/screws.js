/* Screws & Plates: tap a plate, then tap a gold spot in the flower bed to
   drop it. Every level can be packed with all its plates. No scores, no
   clock: the job is simply to find where each plate belongs. */
G.games.push({
  id: 'screws', name: 'Screws & Plates',
  start(stage) {
    const game = this, R = RULES.screws;
    const SAY = 'Tap a plate. Then tap a gold square.';
    const COLORS = ['#c9781a', '#2d68ad', '#b03a4e', '#1f5244', '#8d74b5', '#b8860b', '#5e9445', '#d16a4a', '#7a5433', '#3a7ca5'];
    const THEMES = ['The Shed', 'The Potting Bench', 'The Greenhouse', 'The Vegetable Patch', 'The Garden Gate', 'The Tool Store', 'The Window Box', 'The Allotment', 'The Summer House', 'The Rose Garden'];
    const cells = [], chips = [];
    let s = G.store.get('play.screws', null);
    const ok = s && Array.isArray(s.plates) && Array.isArray(s.tray) && Array.isArray(s.placed) && Array.isArray(s.stones) &&
      RULES.whole(s.lv, 999) && RULES.whole(s.cols, 12) && RULES.whole(s.rows, 14) && RULES.whole(s.bed, 5) &&
      s.plates.length > 0 && s.plates.every((p) => RULES.whole(p, R.SHAPES.length)) &&
      s.stones.every((i) => RULES.whole(i, s.cols * s.rows)) &&
      s.tray.every((i) => RULES.whole(i, s.plates.length)) &&
      s.placed.every((p) => p && RULES.whole(p.shape, R.SHAPES.length) && RULES.whole(p.col, s.cols) && RULES.whole(p.y, s.rows) && RULES.whole(p.plate, s.plates.length));
    if (!ok) {
      const lv = G.store.count('level.screws') + 1, L = R.level(lv);
      s = { lv, cols: L.cols, rows: L.rows, bed: L.bed, stones: L.stones, plates: L.plates, tray: L.plates.map((_, i) => i), placed: [], hand: -1 };
    }
    const occOf = () => {
      const occ = new Array(s.cols * s.rows).fill(false);
      s.stones.forEach((i) => { occ[i] = true; });
      s.placed.forEach((p) => { R.SHAPES[p.shape].cells.forEach(([dx, dy]) => { occ[(p.y + dy) * s.cols + p.col + dx] = true; }); });
      return occ;
    };
    const board = G.el('div', 'screws-board'), tray = G.el('div', 'screws-tray'), grid = G.el('div', 'screws-grid');
    board.append(tray, grid);
    const panel = G.el('div', 'panel screws-panel');
    panel.innerHTML = `<p class="level">Level ${s.lv} · ${THEMES[(s.lv - 1) % THEMES.length]}</p>`;
    const dropPrompt = () => grid.querySelector('.is-drop') ? 'Tap a gold square to drop the plate.' : 'Try another plate or tap Start again.';
    panel.append(G.tools([['Hint', () => { s.hints = (s.hints || 0) + 1; G.hint.now(); G.say(s.hand >= 0 ? dropPrompt() : 'Tap the plate with the gold border.'); save(); }], ['Start again', reset], ['New puzzle', fresh]]));
    function build() {
      tray.textContent = ''; grid.textContent = ''; cells.length = 0; chips.length = 0;
      grid.style.gridTemplateColumns = `repeat(${s.cols}, 1fr)`; grid.style.gridTemplateRows = `repeat(${s.rows}, 1fr)`;
      for (let i = 0; i < s.cols * s.rows; i++) {
        const x = i % s.cols, y = (i / s.cols) | 0, c = G.el('button', 'screw-cell');
        if (y >= s.rows - s.bed) c.classList.add('is-bed');
        if (s.stones.includes(i)) c.classList.add('is-stone');
        G.onTap(c, () => drop(x)); grid.append(c); cells.push(c);
      }
      s.plates.forEach((shape, i) => {
        const b = G.el('button', 'screw-chip'), sh = R.SHAPES[shape], face = G.el('div', 'shape');
        b.style.setProperty('--pc', COLORS[i % COLORS.length]);
        face.style.gridTemplateColumns = `repeat(${sh.w}, 1fr)`; face.style.gridTemplateRows = `repeat(${sh.h}, 1fr)`;
        sh.cells.forEach(([dx, dy]) => { const sc = G.el('div', 'schip'); sc.style.gridArea = `${dy + 1} / ${dx + 1}`; face.append(sc); });
        b.append(face); G.onTap(b, () => pick(i)); tray.append(b); chips.push(b);
      });
    }
    const shapeName = (i) => ['one square', 'two squares side by side', 'two squares one above the other', 'three squares in a row', 'four squares in a block', 'three squares in an L shape'][i] || 'a plate';
    function pick(i) {
      if (s.tray.indexOf(i) < 0) return;
      s.hand = s.hand === i ? -1 : i;
      G.sound.tap(); paint(); save(); G.say(s.hand < 0 ? SAY : dropPrompt());
    }
    function drop(col) {
      if (s.hand < 0) { G.sound.no(); G.say('Tap a plate at the top first.'); return; }
      const sh = R.SHAPES[s.plates[s.hand]];
      if (col + sh.w > s.cols) { G.sound.no(); G.say(dropPrompt()); return; }
      const y = R.landY(occOf(), sh, col, s.rows, s.cols);
      if (y < 0 || y + sh.h - 1 < s.rows - s.bed) { G.sound.no(); G.say(dropPrompt()); return; }
      s.placed.push({ shape: s.plates[s.hand], col, y, plate: s.hand });
      s.tray = s.tray.filter((t) => t !== s.hand); s.hand = -1;
      G.sound.good(); paint(); save();
      if (!s.tray.length) { win(); return; }
      G.say('That fits. Tap another plate.'); G.pause(240);
    }
    function reset() { s.tray = s.plates.map((_, i) => i); s.placed = []; s.hand = -1; G.sound.tap(); paint(); save(); G.say('The plates are back. Tap a plate.'); }
    function fresh() { const L = R.level(s.lv); s.cols = L.cols; s.rows = L.rows; s.bed = L.bed; s.stones = L.stones; s.plates = L.plates; s.tray = L.plates.map((_, i) => i); s.placed = []; s.hand = -1; s.hints = 0; G.store.del('play.screws'); build(); paint(); save(); G.say(SAY); }
    function paint() {
      const filled = new Map();
      s.placed.forEach((p) => { const color = COLORS[p.plate % COLORS.length]; R.SHAPES[p.shape].cells.forEach(([dx, dy]) => filled.set((p.y + dy) * s.cols + p.col + dx, color)); });
      cells.forEach((c, i) => { c.classList.toggle('is-filled', filled.has(i)); if (filled.has(i)) c.style.setProperty('--pc', filled.get(i)); c.classList.remove('is-drop'); });
      if (s.hand >= 0) {
        const sh = R.SHAPES[s.plates[s.hand]], occ = occOf();
        for (let col = 0; col + sh.w <= s.cols; col++) if (R.rests(occ, sh, col, s)) for (let y = 0; y < s.rows; y++) cells[y * s.cols + col].classList.add('is-drop');
      }
      cells.forEach((c, i) => {
        const label = filled.has(i) ? 'Plate' : c.classList.contains('is-stone') ? 'Stone' : c.classList.contains('is-drop') && c.classList.contains('is-bed') ? 'Gold square' : 'Empty square';
        c.setAttribute('aria-label', `${label}, row ${Math.floor(i / s.cols) + 1}, column ${i % s.cols + 1}`);
      });
      chips.forEach((b, i) => {
        const done = s.tray.indexOf(i) < 0;
        b.classList.toggle('is-done', done); b.classList.toggle('is-hand', s.hand === i); b.setAttribute('aria-disabled', done ? 'true' : 'false');
        b.setAttribute('aria-label', `Plate ${i + 1}, ${shapeName(s.plates[i])}${done ? ', in place' : s.hand === i ? ', selected' : ''}`);
      });
    }
    function save() { G.store.set('play.screws', s); }
    function win() {
      G.store.set('level.screws', Math.max(0, s.lv - (s.hints >= 4 ? 2 : s.hints >= 2 ? 1 : 0))); G.store.del('play.screws');
      G.win('Every plate fits. Well done.', 'Next level', () => G.open(game));
    }
    build(); G.table(stage, board, panel, [220, 120], (w, h) => {
      const n = s.plates.length, tGap = 12, gGap = 5, pad = 20, bGap = 18;
      const chipMin = w >= 560 ? 64 : 40;
      const chip = Math.max(chipMin, Math.min(84, Math.floor((w - (n - 1) * tGap) / n)));
      const perRow = Math.max(1, Math.floor((w + tGap) / (chip + tGap)));
      const trayH = Math.ceil(n / perRow) * chip + (Math.ceil(n / perRow) - 1) * tGap;
      const cell = Math.max(40, Math.min(84, Math.floor(Math.min((w - pad - (s.cols - 1) * gGap) / s.cols, (h - trayH - bGap - pad - (s.rows - 1) * gGap) / s.rows))));
      tray.style.setProperty('--chip', chip + 'px');
      grid.style.width = Math.round(cell * s.cols + (s.cols - 1) * gGap + pad) + 'px';
      grid.style.height = Math.round(cell * s.rows + (s.rows - 1) * gGap + pad) + 'px';
    });
    paint(); G.say(s.hand >= 0 ? dropPrompt() : SAY); G.pause(300);
    G.hint.set(() => {
      if (s.hand >= 0) { const sh = R.SHAPES[s.plates[s.hand]], occ = occOf(), els = []; for (let col = 0; col + sh.w <= s.cols; col++) if (R.rests(occ, sh, col, s)) for (let y = s.rows - s.bed; y < s.rows; y++) els.push(cells[y * s.cols + col]); return els.length ? els : chips[s.tray[0] || 0]; }
      return chips[s.tray.length ? s.tray[0] : 0];
    }, true);
  }
});