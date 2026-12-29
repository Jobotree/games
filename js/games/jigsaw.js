/* Jigsaw: choose a picture, then tap each piece and tap its place. It clicks in
   when it is right. Dragging it there works too. Every picture remembers how far
   she had got, separately for each number of pieces. The numbers of pieces on
   offer are CONTENT.jigsawSizes. */
G.games.push({
  id: 'jigsaw', name: 'Jigsaw',
  start(stage) {
    const game = this, J = RULES.jigsaw, SIZES = CONTENT.jigsawSizes, COUNTS = SIZES.map(([c, r]) => c * r), W = 1200, H = 900;
    /* those that are only offered with bigger pieces come last, so the others keep their places */
    const ARTS = G.paintings.filter((p) => !p.plain).sort((a, b) => (a.most < 99) - (b.most < 99)), key = 'play.jigsaw';
    const ok = (p) => p && SIZES.some(([c, r]) => c === p.cols && r === p.rows) && Array.isArray(p.tabs) && p.tabs.length === p.cols * p.rows * 2 && p.tabs.every((t) => t === 1 || t === -1) &&
      Array.isArray(p.left) && p.left.length && new Set(p.left).size === p.left.length && p.left.every((i) => RULES.whole(i, p.cols * p.rows));
    const saved = G.store.get(key, null), all = {};
    const name = (a, n) => `${a.id} ${n}`; /* what each one is saved as */
    ARTS.forEach((a) => SIZES.forEach(([c, r]) => { const k = name(a, c * r), p = saved && saved.all && saved.all[k]; if (ok(p) && p.cols === c) all[k] = p; }));
    const keep = (now) => G.store.set(key, { now, all });
    /* Which of SIZES she last chose. size.jigsaw is a number of pieces; before
       that, smooth.jigsaw was a place in the five sizes first offered. */
    const size = () => {
      const n = COUNTS.indexOf(G.store.get('size.jigsaw', null)); if (n >= 0) return n;
      const first = [12, 20, 30, 48, 63], old = G.store.get('smooth.jigsaw', 1);
      return Math.max(0, COUNTS.indexOf(RULES.whole(old, first.length) ? first[old] : 20));
    };
    if (saved && all[saved.now]) play(ARTS.find((a) => a.id === saved.now.split(' ')[0]), saved.now); else choose();

    /* ---------- choosing a picture ---------- */
    function choose() {
      stage.textContent = ''; stage.className = 'chooser'; G.next(null); G.onLayout(() => {}); G.pause(300);
      const grid = G.el('div', 'pictures'), row = G.el('div', 'tools'), many = G.el('p', 'many');
      let page = G.store.count('theme.jigsaw');
      const pieces = () => { const [c, r] = SIZES[size()]; return c * r; };
      const show = () => {
        const n = pieces(), list = ARTS.filter((a) => a.most >= n); page %= Math.ceil(list.length / 6); grid.textContent = '';
        list.slice(page * 6, page * 6 + 6).forEach((a) => {
          const p = all[name(a, n)], b = G.el('button', 'picture', `<img src="${a.src}" alt=""><span>${a.title}</span>${p ? `<span class="so-far">${n - p.left.length} of ${n} done</span>` : ''}`);
          b.setAttribute('aria-label', a.title + (p ? `, ${n - p.left.length} of ${n} done` : '')); G.onTap(b, () => { G.sound.tap(); begin(a); }); grid.append(b);
        });
      };
      const count = () => { many.textContent = `${pieces()} pieces`; fewer.disabled = !size(); more.disabled = size() === SIZES.length - 1; };
      const step = (d) => () => { G.sound.tap(); G.store.set('size.jigsaw', COUNTS[size() + d]); count(); show(); };
      const fewer = G.el('button', 'btn btn-quiet tool', 'Fewer'), more = G.el('button', 'btn btn-quiet tool', 'More'), other = G.el('button', 'btn btn-quiet tool', 'Other pictures');
      G.onTap(fewer, step(-1)); G.onTap(more, step(1)); G.onTap(other, () => { G.sound.tap(); page++; show(); G.store.set('theme.jigsaw', page); G.pause(200); });
      row.append(fewer, many, more, other); stage.append(grid, row); show(); count();
      G.say('Choose a picture for your jigsaw.'); G.hint.stop();
    }
    function begin(art) {
      const [cols, rows] = SIZES[size()], n = cols * rows, id = name(art, n);
      if (!all[id]) {
        const edge = (i) => i % cols === 0 || i % cols === cols - 1 || i < cols || i >= n - cols, ids = G.shuffle([...Array(n).keys()]);
        all[id] = { cols, rows, tabs: J.cut(n), left: ids.filter(edge).concat(ids.filter((i) => !edge(i))) }; /* edges first, as most people do */
      }
      keep(id); play(art, id);
    }

    /* ---------- doing the jigsaw ---------- */
    function play(art, id) {
      const s = all[id], { cols, rows } = s, n = cols * rows;
      const start = () => G.say(hinted >= 0 ? 'This piece goes in the gold space.' : picked >= 0 ? 'Now tap where it goes.' : s.left.length === 1 ? 'One piece left!' : `Tap a piece, then its place. ${s.left.length} left.`);
      stage.textContent = ''; stage.className = 'jig'; G.pause(300);
      const board = G.el('button', 'jig-board frame'), tray = G.el('div', 'jig-tray'), float = G.el('canvas', 'jig-float');
      board.setAttribute('aria-label', `Jigsaw board: ${art.title}`); G.onTap(board, (e) => tapBoard(e));
      const base = G.el('canvas'), guide = G.el('canvas', 'jig-guide'), spot = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      spot.setAttribute('class', 'jig-spot'); spot.setAttribute('viewBox', `0 0 ${W} ${H}`); spot.innerHTML = '<path d=""/>';
      board.append(guide, base, spot); float.hidden = true;
      const tools = G.tools([['Hint', help], ['Picture', peek], ['Other pieces', turn], ['Other jigsaws', () => { G.sound.tap(); keep(null); choose(); }]]);
      stage.append(board, tray, tools, float);
      const shapes = Array.from({ length: n }, (_, i) => J.outline(cols, rows, s.tabs, W, H, i));
      const img = new Image(); let ready = false;
      let bw = 100, slots = 6, slot = 100, ink = null, picked = s.left.includes(s.picked) ? s.picked : -1, hinted = -1, held = null, over = false, peeking;
      /* the chosen piece is remembered too */
      const choice = (i) => { const was = s.picked; picked = i; if (i >= 0) s.picked = i; else delete s.picked; if (s.picked !== was) keep(id); };
      const cw = W / cols, ch = H / rows, PAD = 0.27 * Math.min(cw, ch), sharp = Math.min(2, window.devicePixelRatio || 1);

      function drawPiece(x, i, k) { /* x is already moved and scaled to the picture */
        const p = new Path2D(shapes[i]);
        x.save(); x.clip(p); x.drawImage(img, 0, 0, W, H); x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,.38)'; x.stroke(p); x.restore();
        x.lineWidth = Math.max(1.5, 1.1 / k); x.strokeStyle = 'rgba(30,26,20,.62)'; x.stroke(p);
      }
      /* A canvas w by h on the screen. An iPad short of memory gives none, so ask for
         less detail; if that fails too, go back to the games with everything kept. */
      function pen(c, w, h, k) {
        for (const d of [sharp, 1, 0.5]) {
          c.width = Math.ceil(w * d); c.height = Math.ceil(h * d); const x = c.getContext('2d');
          if (x) { x.scale(k * d, k * d); return x; }
        }
        throw Object.assign(new Error('No memory to draw the jigsaw'), { keep: true });
      }
      function pieceCanvas(c, i, k) { /* one piece, at k screen dots for each dot of the picture */
        const w = (cw + PAD * 2) * k, h = (ch + PAD * 2) * k;
        c.style.width = w + 'px'; c.style.height = h + 'px';
        const x = pen(c, w, h, k); x.translate(PAD - (i % cols) * cw, PAD - Math.floor(i / cols) * ch); drawPiece(x, i, k); return c;
      }
      function drawBoard() {
        const k = bw / W, g = pen(guide, bw, bw * 0.75, k); ink = pen(base, bw, bw * 0.75, k);
        g.globalAlpha = n < 25 ? 0.2 : n < 40 ? 0.1 : 0; if (g.globalAlpha) g.drawImage(img, 0, 0, W, H);
        g.globalAlpha = 1; g.lineWidth = 1 / k; g.strokeStyle = 'rgba(120,108,86,.45)'; shapes.forEach((d) => g.stroke(new Path2D(d)));
        for (let i = 0; i < n; i++) if (!s.left.includes(i)) drawPiece(ink, i, k);
      }
      /* Once every edge piece is in, a slim painted frame goes round the board and stays. */
      const rim = (i) => i % cols === 0 || i % cols === cols - 1 || i < cols || i >= n - cols;
      const framed = () => !s.left.some(rim);
      function frame(fresh) {
        const glow = '0 0 0 3px #c8931c, 0 0 0 5px #6b4a05';
        board.style.boxShadow = framed() ? glow : '';
        if (fresh && !G.calm.matches && board.animate) board.animate([{ boxShadow: '0 0 0 0 #c8931c, 0 0 0 0 #6b4a05' }, { boxShadow: glow }], { duration: 350, easing: 'ease-out' });
      }
      function drawTray() {
        if (picked >= 0 && !s.left.slice(0, slots).includes(picked)) choice(-1);
        tray.querySelectorAll('canvas').forEach((c) => { c.width = c.height = 0; }); /* gives Safari its memory back at once */
        tray.textContent = '';
        s.left.slice(0, slots).forEach((i) => {
          const b = G.el('button', 'jig-piece'); b.dataset.i = i; b.setAttribute('aria-label', `Piece ${i + 1}`);
          b.append(pieceCanvas(G.el('canvas'), i, Math.min(bw / W, (slot - 10) / (Math.max(cw, ch) + PAD * 1.6))));
          b.classList.toggle('is-picked', i === picked);
          G.onTap(b, () => pick(i));
          G.onDrag(b, { move: (dx, dy, x, y) => carry(i, x, y), end: (x, y) => drop(i, x, y), cancel: putBack });
          tray.append(b);
        });
        const turnB = tools.querySelectorAll('.tool')[2]; turnB.disabled = s.left.length <= slots; turnB.classList.toggle('is-faint', turnB.disabled);
      }
      function layout() {
        const w = stage.clientWidth, h = stage.clientHeight, side = w > h * 1.05;
        stage.classList.toggle('is-side', side);
        /* The buttons go under the board, or right across when that is too narrow for one row. */
        let foot = 88, wide = !side;
        const fit = () => { bw = Math.floor(side ? Math.min(w - 236, (h - foot) * 4 / 3) : Math.min(w - 8, (h - foot - 170) * 4 / 3)); tools.style.width = wide ? '' : bw + 8 + 'px'; return tools.offsetHeight + 16; };
        if (fit() > foot) { wide = true; foot = Math.max(foot, fit()); fit(); }
        board.style.width = bw + 'px'; board.style.height = Math.floor(bw * 0.75) + 'px'; tray.style.bottom = side ? '' : foot + 'px';
        const tw = side ? w - bw - 26 : w, th = side ? h - (wide ? foot : 4) : h - foot - Math.floor(bw * 0.75) - 18, want = Math.max(64, Math.min(n > 40 && !side ? 108 : 150, Math.max((cw + PAD * 2), (ch + PAD * 2)) * bw / W + 12)), least = innerWidth < 500 ? 84 : 100;
        const across = Math.max(1, Math.floor(tw / Math.max(least, Math.min(want, tw / 2)))), down = Math.max(1, Math.floor(th / Math.max(least, Math.min(want, 126))));
        slot = Math.floor(Math.min(tw / across, th / down, 160)); slots = across * down;
        tray.style.width = tw + 'px'; tray.style.height = th + 'px'; tray.style.gridTemplateColumns = `repeat(${across}, ${slot}px)`; tray.style.gridAutoRows = slot + 'px';
        if (!ready) return;
        putBack(); drawBoard(); if (!over) drawTray();
      }
      img.onload = () => { if (!board.isConnected) return; ready = true; layout(); };
      img.onerror = () => { if (board.isConnected) G.say('That picture is missing. Choose another.'); };
      G.onLayout(layout); img.src = art.src;

      function pick(i) {
        G.sound.tap();
        if (i === hinted) { choice(i); tray.querySelectorAll('.jig-piece').forEach((b) => b.classList.toggle('is-picked', +b.dataset.i === picked)); G.say('Now tap the gold space.'); return; }
        choice(picked === i ? -1 : i);
        clearSpot();
        tray.querySelectorAll('.jig-piece').forEach((b) => b.classList.toggle('is-picked', +b.dataset.i === picked));
        start();
      }
      function clearSpot() { hinted = -1; spot.firstChild.setAttribute('d', ''); }
      function carry(i, x, y) {
        if (over) return;
        if (held !== i) { held = i; pieceCanvas(float, i, bw / W); float.hidden = false; const b = tray.querySelector(`[data-i="${i}"]`); if (b) b.classList.add('is-lifted'); }
        const r = stage.getBoundingClientRect(); float.style.transform = `translate(${x - r.left - float.offsetWidth / 2}px, ${y - r.top - float.offsetHeight / 2 - lift()}px)`;
      }
      const lift = () => Math.min(34, bw / W * ch * 0.4); /* held a little above the finger, so she can see it */
      function putBack() { held = null; float.hidden = true; tray.querySelectorAll('.is-lifted').forEach((b) => b.classList.remove('is-lifted')); }
      function drop(i, x, y) {
        if (held !== i) return false;
        putBack();
        const r = board.getBoundingClientRect(), k = bw / W, px = (x - r.left) / k, py = (y - lift() - r.top) / k;
        if (x < r.left - 20 || x > r.right + 20 || y < r.top - 20 || y > r.bottom + 50) return false;
        const near = (off, size) => Math.abs(off) < Math.min(0.8 * size, Math.max(0.62 * size, 46 / k)); /* forgiving, but never as far as the next space */
        if (near(px - (i % cols + 0.5) * cw, cw) && near(py - (Math.floor(i / cols) + 0.5) * ch, ch)) place(i); else wrong();
        return true;
      }
      function tapBoard(e) {
        if (over || !ready) return;
        if (picked < 0) { G.say('Tap a piece first. Then tap here.'); return; }
        if (!e || e.type !== 'pointerup') { place(picked); return; } /* VoiceOver and keyboards cannot point */
        const r = board.getBoundingClientRect(), k = bw / W, px = (e.clientX - r.left) / k, py = (e.clientY - r.top) / k, i = picked;
        if (Math.abs(px - (i % cols + 0.5) * cw) < cw * 0.7 && Math.abs(py - (Math.floor(i / cols) + 0.5) * ch) < ch * 0.7) place(i); else wrong();
      }
      function wrong() { G.sound.no(); G.say('It doesn’t fit there. Try another place.'); }
      function place(i) {
        const at = s.left.indexOf(i); if (at < 0) return;
        const had = framed();
        /* the next piece takes its place in the tray, so the others stay put */
        if (s.left.length > slots && at < slots) { s.left[at] = s.left[slots]; s.left.splice(slots, 1); } else s.left.splice(at, 1);
        picked = -1; delete s.picked; clearSpot(); G.sound.note(76, 0.12, 0.25); G.sound.note(83, 0.4, 0.14, 0.05);
        if (s.left.length) keep(id); /* before drawing, in case that fails */
        shutPeek(); drawPiece(ink, i, bw / W); flash(i); if (!had && framed()) frame(true);
        if (s.left.length) { drawTray(); if (!had && framed()) G.say('All the edges are in. Well done.'); else start(); return; }
        over = true; delete all[id]; keep(null); G.store.set('done.jigsaw', G.store.count('done.jigsaw') + 1);
        tray.textContent = ''; tools.classList.add('is-off'); stage.classList.add('is-over');
        setTimeout(() => { if (board.isConnected) ink.drawImage(img, 0, 0, W, H); }, 700);
        G.win(art.caption, 'Next jigsaw', () => G.open(game));
      }
      function flash(i) { const p = spot.firstChild; p.setAttribute('d', shapes[i]); p.setAttribute('class', 'is-set'); setTimeout(() => { if (p.getAttribute('class') === 'is-set') { p.setAttribute('class', ''); clearSpot(); } }, 450); }
      function turn() {
        if (over || s.left.length <= slots) return;
        G.sound.tap(); s.left = s.left.slice(slots).concat(s.left.slice(0, slots)); picked = -1; delete s.picked; clearSpot(); keep(id); drawTray(); start();
      }
      function shutPeek() { clearTimeout(peeking); const o = board.querySelector('.jig-peek'); if (o) o.remove(); return !!o; }
      function peek() {
        if (!ready || over) return;
        G.sound.tap(); if (shutPeek()) { start(); return; }
        const p = G.el('img', 'jig-peek'); p.src = art.src; p.alt = ''; board.append(p); G.say(`${art.title}.`);
        peeking = setTimeout(() => { p.remove(); if (board.isConnected && !over) start(); }, 5000);
      }
      const target = () => (picked >= 0 ? picked : s.left[0]);
      function help() {
        if (over || !ready) return;
        const i = target(); shutPeek(); choice(i); hinted = i;
        tray.querySelectorAll('.jig-piece').forEach((b) => b.classList.toggle('is-picked', +b.dataset.i === i));
        G.hint.now(); spot.firstChild.setAttribute('class', 'is-hinted'); spot.firstChild.setAttribute('d', shapes[i]); start();
      }
      frame(false); start(); G.hint.set(() => tray.querySelector(`[data-i="${target()}"]`), true);
    }
  }
});
