/* Patience: classic Klondike, one card at a time. Tap a card and it goes to
   the best place; tap again for the next place. Cards can be dragged too.
   Every deal here is known to be winnable, friendliest first. Three or more
   hints keep the next deal at the same difficulty once; giving up a stuck one
   eases it. */
G.games.push({
  id: 'patience', name: 'Patience',
  DEALS: [17,33,52,58,65,66,70,72,93,99,116,127,141,144,155,173,184,212,228,240,248,280,283,293,310,313,327,332,341,348,353,361,371,381,406,441,450,452,456,476,494,498,503,509,561,566,575,584,585,616,617,630,635,639,640,645,659,660,678,697,698,866,977,1093,1240,1367,1652,1792,1943,2072,2232,2350,2436,2560,2651,2807,2973,262,433,684,1026,1242,1449,1656,1789,2123,2305,2702,26,260,627,1058,1458,1806,2292,2456,2659,2969,191,479,756,1207,1444,1726,2079,2426,2779,373,1138,1518,2211,2590,527,965,1395,2169,2454,159,1037,1836,2745,354,1102,1570,2020,3000,369,811,1346,1920,2603,426,1707,2874,733,1352,2424,2813,528,1214,2070,870,2829,1023,2216,793,2538,101,1135,554,1859,2546,839,2531,414,1775,281,1400,278,1451,376,1252,2141,642,2219,2782,1232,2697,517,2459,435,1914,2577,908,1940,472,1936,2997,860,2130,413,2094,744,1909,408,2125,140,1284,2390,670,2262,219,1894,90,1788,1032,236,1396,30,1272],
  start(stage) {
    const game = this, R = RULES.patience, SAY = 'Tap a card to move it, or tap the pack.';
    const NAMES = ['Ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King'], SUITS = ['Spades', 'Hearts', 'Clubs', 'Diamonds'];
    let save = G.store.get('play.patience', null), s, past = [], hints = 0;
    if (save && R.valid(save.s)) { s = R.copy(save.s); past = Array.isArray(save.past) ? save.past.filter(R.valid) : []; hints = RULES.whole(save.hints, 999) ? save.hints : 0; } else s = fresh();
    function fresh() {
      /* held: how many wins' worth the deals are held back */
      const from = Math.min(Math.max(0, G.store.count('done.patience') - G.store.count('held.patience')) * 8, game.DEALS.length - 30);
      return R.deal(G.deal('patience', game.DEALS.slice(from, from + 30), 1)[0]);
    }
    const keep = () => G.store.set('play.patience', { s, past: past.slice(-30), hints });

    const table = G.el('div', 'cards'); stage.append(table);
    const slot = (cls, html) => { const e = G.el('div', 'slot ' + cls, html || ''); table.append(e); return e; };
    const piles = s.piles.map(() => slot('for-king'));
    const found = [0, 1, 2, 3].map((k) => slot('for-suit' + (k & 1 ? ' red' : ''), `<svg viewBox="0 0 100 100" aria-hidden="true">${G.drawings.suits[k]}</svg>`));
    const wasteSlot = slot('for-waste');
    const stock = G.el('button', 'slot for-stock', '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M78 38A32 32 0 1 0 82 56M80 16V40H56" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    stock.setAttribute('aria-label', 'Turn the pack over'); G.onTap(stock, draw); table.append(stock);
    const cards = Array.from({ length: 52 }, (_, c) => {
      const r = R.rank(c), label = r ? (r < 10 ? r + 1 : 'JQK'[r - 10]) : 'A', suit = `<svg viewBox="0 0 100 100" aria-hidden="true">${G.drawings.suits[R.suit(c)]}</svg>`;
      const b = G.el('button', 'card' + (R.red(c) ? ' red' : ''), `<span class="face"><b>${label}</b>${suit}<i>${suit}</i></span>`);
      G.onTap(b, () => tap(c)); table.append(b);
      G.onDrag(b, { move: (dx, dy) => drag(c, dx, dy), end: (x, y) => drop(c, x, y), cancel: () => { held = null; draw52(); } });
      return b;
    });
    const tools = G.tools([['Hint', hintNow], ['Undo', undo], ['New deal', again]]);
    stage.append(tools);
    /* a hint is a steady outline: nothing bobs or throbs */
    [...cards, ...piles, ...found, stock, ...tools.children].forEach((e) => { e.style.animation = 'none'; });

    /* A card that has just turned over is edged in gold for a moment. */
    const EDGE = '0 0 0 4px #e0a21b, 0 0 0 7px #8a5f05';
    let edged = [], fading;
    function unedge() { clearTimeout(fading); edged.forEach((f) => { f.style.boxShadow = ''; }); edged = []; }
    function edge(list) {
      unedge();
      edged = list.map((c) => cards[c].firstChild);
      edged.forEach((f) => {
        f.style.boxShadow = EDGE;
        if (!G.calm.matches && f.animate) f.animate([{ boxShadow: '0 0 0 0 #e0a21b, 0 0 0 0 #8a5f05' }, { boxShadow: EDGE }], { duration: 300, easing: 'ease-out' });
      });
      fading = setTimeout(unedge, 1200);
    }

    /* Where is this card, and how many come with it? */
    function where(c) {
      if (s.stock.includes(c)) return { in: 'stock' };
      if (s.waste.includes(c)) return { in: 'w', n: s.waste[s.waste.length - 1] === c ? 1 : 0 };
      for (let p = 0; p < 7; p++) { const i = s.piles[p].c.indexOf(c); if (i >= 0) return { in: p, n: i >= s.piles[p].d ? s.piles[p].c.length - i : 0 }; }
      return { in: 'f' };
    }
    const taken = (at) => (at.in === 'w' ? s.waste : s.piles[at.in].c).slice(-at.n);

    let cw = 100, ch = 140, side = true, posn = {}, held = null;
    G.onLayout(() => {
      const w = stage.clientWidth, h = stage.clientHeight;
      side = w > h * 1.1; stage.className = 'patience' + (side ? ' is-side' : '');
      cw = Math.floor(side ? Math.min(w / 10, (h - 180) / 4.4) : w / 7.6); ch = Math.floor(cw * 1.38);
      const g = Math.floor(cw * 0.1), full = side ? cw * 9 + g * 10 : cw * 7 + g * 6, x0 = Math.floor((w - full) / 2);
      const px = side ? x0 + cw * 2 + g * 4 : x0, py = side ? 0 : ch + g * 2;
      posn = { stock: [x0, 0], waste: [x0 + cw + g, 0], piles: s.piles.map((_, i) => [px + i * (cw + g), py]), bottom: side ? h : h - 90,
        found: [0, 1, 2, 3].map((k) => (side ? [x0 + (k % 2) * (cw + g), (ch + g) * (k > 1 ? 2 : 1) + g] : [x0 + (3 + k) * (cw + g), 0])) };
      table.style.setProperty('--cw', cw + 'px'); table.style.setProperty('--ch', ch + 'px');
      const put = (e, [x, y]) => { e.style.transform = `translate(${x}px, ${y}px)`; };
      put(stock, posn.stock); put(wasteSlot, posn.waste); piles.forEach((e, i) => put(e, posn.piles[i])); found.forEach((e, i) => put(e, posn.found[i]));
      tools.style.width = side ? cw * 2 + g + 'px' : ''; tools.style.left = side ? x0 + 'px' : '';
      draw52();
    });
    function draw52() {
      const put = (c, x, y, z, up, live) => {
        const e = cards[c], lift = held && held.cards.includes(c);
        e.style.transform = `translate(${x + (lift ? held.dx : 0)}px, ${y + (lift ? held.dy : 0)}px)`; e.style.zIndex = z + (lift ? 100 : 0);
        e.classList.toggle('is-held', !!lift); e.classList.toggle('is-back', !up); e.tabIndex = live ? 0 : -1;
        e.setAttribute('aria-label', up ? `${NAMES[R.rank(c)]} of ${SUITS[R.suit(c)]}` : 'Face-down card');
      };
      s.stock.forEach((c, i) => put(c, ...posn.stock, i + 60, false, i === s.stock.length - 1));
      s.waste.forEach((c, i) => put(c, ...posn.waste, i + 1, true, i === s.waste.length - 1));
      s.piles.forEach((p, k) => {
        const [x, y] = posn.piles[k], ups = Math.max(0, p.c.length - p.d - 1), room = posn.bottom - y - ch - 6;
        const back = ch * 0.13, front = Math.min(ch * 0.36, ups ? (room - p.d * back) / ups : 0);
        let t = y; p.c.forEach((c, i) => { put(c, x, t, i + 1, i >= p.d, i >= p.d); t += i < p.d ? back : front; });
      });
      s.found.forEach((n, k) => { for (let r = 0; r < n; r++) put(r * 4 + k, ...posn.found[k], r + 1, true, false); });
      /* a brass rim for each suit that has reached its king */
      found.forEach((e, k) => { e.style.boxShadow = s.found[k] === 13 ? '0 0 0 4px #b8891f, 0 0 0 6px #6b4a05' : ''; });
      stock.tabIndex = s.stock.length ? -1 : 0; stock.classList.toggle('is-empty', !s.stock.length && !s.waste.length);
    }

    let timer, bored, plan = null;
    function did(m) {
      past.push(R.copy(s)); if (past.length > 300) past.shift();
      const down = s.piles.map((p) => p.d);
      R.play(s, m); G.say(SAY); after();
      edge(s.piles.filter((p, k) => p.d < down[k]).map((p) => p.c[p.d]));
    }
    function after() {
      draw52(); clearTimeout(bored); plan = null;
      if (R.won(s)) { over(); return; }
      keep();
      /* Every card face up: it is won, so the cards fly home by themselves. */
      if (s.piles.every((p) => !p.d)) { G.say('You’ve done it!'); G.hint.stop(); G.pause(400); clearTimeout(timer); timer = setTimeout(run, 260); return; }
      bored = setTimeout(() => { if (table.isConnected && !held && R.stuck(s)) G.say('Try Undo or New deal.'); }, 700);
    }
    function run() {
      if (!table.isConnected) return;
      G.pause(400);
      const m = R.moves(s).find((x) => x.to === 'f') || 'draw';
      R.play(s, m); draw52();
      if (m !== 'draw') G.sound.note(60 + s.found.reduce((a, b) => a + b, 0) / 3, 0.3, 0.12);
      if (R.won(s)) { over(); return; }
      keep(); timer = setTimeout(run, m === 'draw' ? 35 : 95);
    }
    function over() {
      G.store.del('play.patience');
      const n = G.store.count('done.patience') + 1; G.store.set('done.patience', n);
      const same = hints >= 3 && G.store.get('again.patience', false) !== true;
      if (same) G.store.set('held.patience', G.store.count('held.patience') + 1);
      G.store.set('again.patience', same);
      tools.classList.add('is-off');
      G.win(n === 1 ? 'You won! Well played.' : `You won! That’s ${n} games won.`, 'Play again', () => G.open(game));
    }
    function draw() {
      if (!s.stock.length && !s.waste.length) { G.say('The pack is used up. Move the cards on the table.'); return; }
      G.sound.tap(); did('draw');
    }
    function no(c) { const e = cards[c].firstChild; e.classList.remove('is-no'); void e.offsetWidth; e.classList.add('is-no'); }
    function go(at, to) { if (to === 'f') G.sound.good(); else G.sound.tap(); did({ from: at.in, n: at.n, to }); }
    let tapped = -1, tappedAt = 0;
    function tap(c) {
      const at = where(c);
      if (at.in === 'stock') { draw(); return; }
      if (at.in === 'f' || !at.n) return;
      /* A double tap is one tap: it must not move the card on again. */
      const now = performance.now(), twice = c === tapped && now - tappedAt < 450; tapped = c; tappedAt = now;
      if (twice) return;
      const to = R.places(s, at.in, at.n);
      if (!to.length) { no(c); G.say('Try another card.'); return; }
      /* If she asked for a hint, a tap does just what it said. */
      go(at, plan && plan.from === at.in && plan.n === at.n ? plan.to : to[0]);
    }
    function drag(c, dx, dy) {
      if (!held) { const at = where(c); if (at.in === 'stock' || at.in === 'f' || !at.n) return; held = { at, cards: taken(at), dx: 0, dy: 0 }; table.classList.add('is-dragging'); }
      held.dx = dx; held.dy = dy; draw52();
    }
    function drop(c, x, y) {
      table.classList.remove('is-dragging');
      if (!held) return false;
      const { at } = held, b = stage.getBoundingClientRect(), far = Math.hypot(held.dx, held.dy) > cw * 0.35; held = null;
      x -= b.left; y -= b.top;
      const near = (p) => Math.abs(x - p[0] - cw / 2) < cw * 0.62, options = R.places(s, at.in, at.n);
      const onTop = side ? y < (ch + 20) * 3 && x < posn.piles[0][0] : y < ch * 1.15 && x > posn.found[0][0] - 10;
      const to = onTop ? 'f' : posn.piles.findIndex(near);
      if (options.includes(to)) { go(at, to); return true; }
      /* an empty column is offered once, but any of them will do */
      if (to >= 0 && !s.piles[to].c.length && options.some((o) => o !== 'f' && !s.piles[o].c.length)) { go(at, to); return true; }
      draw52();
      if (!far) return false;
      if (to !== at.in) no(c);
      return true;
    }
    function undo() {
      if (!past.length) { G.say('There is nothing to undo.'); return; }
      G.sound.tap(); G.letGo(); clearTimeout(timer); unedge(); s = past.pop(); G.say(SAY); after();
    }
    function again() {
      G.sound.tap(); G.letGo(); clearTimeout(timer); unedge();
      /* a deal that had nowhere left to go is followed by a gentler one */
      if (G.store.count('held.patience') < G.store.count('done.patience') && R.stuck(s)) G.store.set('held.patience', G.store.count('held.patience') + 1);
      past.push(R.copy(s)); s = fresh(); hints = 0; G.say('Tap Undo to go back to your last deal.'); after();
    }
    function advice() {
      const line = R.solve(s, 160), t = R.moves(s).map((m) => [R.worth(s, m), m]).sort((a, b) => b[0] - a[0])[0];
      return line ? line[0] : t && t[0] > 0 ? t[1] : R.stuck(s) ? null : 'draw';
    }
    /* The card to move, and where it should go. */
    function find() {
      const m = plan || advice();
      if (!m) return tools.children[1];
      if (m === 'draw') return s.stock.length ? cards[s.stock[s.stock.length - 1]] : stock;
      const onto = m.to === 'f' ? null : s.piles[m.to].c;
      return [cards[taken({ in: m.from, n: m.n })[0]], onto ? (onto.length ? cards[onto[onto.length - 1]] : piles[m.to]) : found[R.suit(taken({ in: m.from, n: 1 })[0])]];
    }
    let told = -1;
    function hintNow() {
      if (R.won(s) || s.piles.every((p) => !p.d)) return;
      if (told !== past.length) { told = past.length; hints = Math.min(998, hints + 1); keep(); }
      const m = plan = advice(), name = (c) => `${NAMES[R.rank(c)].toLowerCase()} of ${SUITS[R.suit(c)].toLowerCase()}`;
      G.hint.now();
      if (!m) { G.say('Try Undo or New deal.'); return; }
      if (m === 'draw') { G.say('Tap the pack to turn a card.'); return; }
      const c = taken({ in: m.from, n: m.n })[0], onto = m.to === 'f' ? null : s.piles[m.to].c;
      G.say(!onto ? `The ${name(c)} can go up with its suit.` : onto.length ? `Put the ${name(c)} on the ${name(onto[onto.length - 1])}.` : `Put the ${name(c)} in the empty space.`);
    }
    G.say(SAY); G.hint.set(find, true); after();
  }
});
