/* Word Search: slide along a word, or tap its first letter and then its last. */
G.games.push({
  id: 'search', name: 'Word Search',
  start(stage) {
    const game = this, W = RULES.words, SAY = 'Slide along a word, or tap its first and last letters.';
    /* size, how many words, directions: across, down and diagonal; then backwards too */
    const STEPS = [[8, 7, 4], [8, 8, 4], [9, 8, 4], [9, 9, 8], [9, 10, 8], [9, 12, 8]];
    let s = G.store.get('play.search', null);
    const ok = s && RULES.whole(s.theme, WORD_LISTS.length) && STEPS.some((x) => x[0] === s.n) && typeof s.cells === 'string' && /^[A-Z]+$/.test(s.cells) && s.cells.length === s.n * s.n &&
      Array.isArray(s.words) && s.words.length > 1 && new Set(s.words).size === s.words.length && s.words.every((w) => WORD_LISTS[s.theme].list.includes(w) && W.find(s.n, s.cells, w)) && Array.isArray(s.got) && s.got.length < s.words.length && s.got.every((w) => s.words.includes(w));
    const spell = (l) => l && l.map((c) => s.cells[c]).join('');
    if (!ok) {
      const [n, many, dirs] = STEPS[Math.min(STEPS.length - 1, Math.floor(G.store.count('done.search') / 2))];
      const month = new Date().getMonth(), ids = WORD_LISTS.map((_, i) => i).filter((i) => WORD_LISTS[i].name !== 'Christmas' || month === 11);
      const theme = G.deal('search', ids, 1)[0];
      let words, cells = null;
      while (!cells) { words = G.shuffle(WORD_LISTS[theme].list.filter((w) => w.length <= n && w.length > 2)).slice(0, many).filter((w, _, all) => !all.some((o) => o !== w && o.includes(w))); cells = W.make(words, n, dirs); }
      s = { theme, n, cells, words, got: [], at: {} };
    }
    const n = s.n;
    const board = G.el('div', 'letters frame', `<svg aria-hidden="true" viewBox="0 0 ${n} ${n}"><g></g><path class="live" d=""/></svg>`), panel = G.el('div', 'panel word-panel' + (s.words.length > 10 ? ' is-long' : ''));
    const rings = board.querySelector('g'), live = board.querySelector('.live');
    panel.innerHTML = `<p class="level">${WORD_LISTS[s.theme].name}</p><ul>${s.words.map((w) => `<li>${w}</li>`).join('')}</ul>`;
    panel.append(G.tools([['Hint', help]]));
    let size = 70, first = -1;
    const at = [...s.cells].map((c, i) => {
      const b = G.el('button', 'letter', c); board.append(b);
      G.onTap(b, () => tap(i));
      G.onDrag(b, { move: (dx, dy, x, y) => trace(live, i, snap(i, x, y)), cancel: () => trace(live, first, first), end: (x, y) => { const j = snap(i, x, y); trace(live, first, first); if (j === i) return false; mark(-1); check(i, j, true); return true; } });
      return b;
    });
    G.table(stage, board, panel, [250, innerWidth < 700 ? 194 : s.words.length > 10 ? 246 : 215], (w, h) => {
      size = Math.floor(Math.min(w - 8, h - 8) / n); board.style.width = board.style.height = size * n + 'px'; board.style.setProperty('--cell', size + 'px');
    });
    /* The straight line nearest to the finger. */
    function snap(i, x, y) {
      const r = board.getBoundingClientRect(), ix = i % n, iy = Math.floor(i / n), dx = (x - r.left) / size - ix - 0.5, dy = (y - r.top) / size - iy - 0.5;
      const turn = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), sx = Math.round(Math.cos(turn)), sy = Math.round(Math.sin(turn));
      let k = Math.round(Math.max(Math.abs(dx), Math.abs(dy)));
      while (k && (ix + sx * k < 0 || iy + sy * k < 0 || ix + sx * k >= n || iy + sy * k >= n)) k--;
      return i + k * (sy * n + sx);
    }
    function trace(p, a, b) { p.setAttribute('d', a < 0 ? '' : `M${(a % n) + 0.5} ${Math.floor(a / n) + 0.5}L${(b % n) + 0.501} ${Math.floor(b / n) + 0.5}`); }
    function ring(spot, fresh) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); if (fresh) p.setAttribute('class', 'just-set'); trace(p, spot[0], spot[spot.length - 1]); rings.append(p); spot.forEach((c) => at[c].classList.add('is-got')); }
    function mark(i) { first = i; trace(live, i, i); }
    function tap(i) {
      if (first < 0) { mark(i); G.sound.tap(); G.say('Now tap the last letter of the word.'); return; }
      const a = first; mark(-1);
      if (a === i) { G.say(SAY); return; }
      check(a, i);
    }
    function check(a, b, slid) {
      const spot = W.line(n, a, b), word = spot && spot.map((c) => s.cells[c]).join(''), back = word && [...word].reverse().join('');
      const hit = s.words.find((w) => w === word || w === back);
      if (hit && !s.got.includes(hit)) { got(hit, spot); return; }
      if (hit) { G.say('You’ve already found that one.'); return; }
      if (!slid) { mark(b); G.sound.tap(); G.say('Now tap the last letter of the word.'); return; }
      G.sound.no(); G.say('That’s not one of the words. Keep looking.');
    }
    function cross() { panel.querySelectorAll('li').forEach((li) => li.classList.toggle('is-got', s.got.includes(li.textContent))); }
    function got(w, spot) {
      s.got.push(w); s.at = Object.assign({}, s.at, { [w]: [spot[0], spot[spot.length - 1]] }); ring(spot, true); cross();
      const more = s.words.length - s.got.length;
      if (more) { G.sound.good(); G.store.set('play.search', s); G.say(`${w}! ${more} more to find.`); return; }
      G.store.del('play.search'); G.store.set('done.search', G.store.count('done.search') + 1);
      G.win('You found every word!', 'Play again', () => G.open(game));
      panel.classList.add('is-over');
    }
    let asked = '';
    const target = () => (s.words.includes(asked) && !s.got.includes(asked) ? asked : s.words.find((w) => !s.got.includes(w)));
    function find() { const w = target(); return w && at[W.find(n, s.cells, w)[0]]; }
    function help() { asked = target(); G.hint.now(); G.say(`${asked} starts here.`); }
    /* The ring goes back exactly where she drew it. */
    s.got.forEach((w) => { const e = s.at && s.at[w], l = Array.isArray(e) && e.every((c) => RULES.whole(c, n * n)) && W.line(n, e[0], e[1]), t = l && spell(l); ring(t === w || (t && [...t].reverse().join('') === w) ? l : W.find(n, s.cells, w)); }); cross();
    G.store.set('play.search', s); G.say(SAY); G.hint.set(find, true);
  }
});
