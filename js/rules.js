/* The rules of the bigger games, with nothing about how they look, so they can
   be tested and balanced on their own. */
window.RULES = (function () {
  'use strict';
  const rand = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const whole = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
  const last = (a) => a[a.length - 1];

  /* ---------- Patience (Klondike, one card at a time, as many times through as you like) ----------
     A card is 0-51: four suits of each rank, ace = 0, king = 12. Odd suits are red.
     A pile is { d: how many are face down, c: all its cards }. */
  const patience = (function () {
    const rank = (c) => c >> 2, suit = (c) => c & 3, red = (c) => c & 1;
    function deal(seed) {
      let a = seed >>> 0;
      const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const cards = Array.from({ length: 52 }, (_, i) => i);
      for (let i = 51; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
      const piles = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ d: i, c: cards.splice(0, i + 1) }));
      return { stock: cards, waste: [], piles, found: [0, 0, 0, 0] };
    }
    const copy = (s) => ({ stock: s.stock.slice(), waste: s.waste.slice(), piles: s.piles.map((p) => ({ d: p.d, c: p.c.slice() })), found: s.found.slice() });
    const onPile = (s, card, p) => { const c = s.piles[p].c; return c.length ? rank(last(c)) === rank(card) + 1 && red(last(c)) !== red(card) : rank(card) === 12; };
    const onFound = (s, card) => s.found[suit(card)] === rank(card);
    /* Everywhere a card (with any cards on top of it) could go. */
    function places(s, from, n) {
      const c = from === 'w' ? s.waste : s.piles[from].c, card = c[c.length - n], out = [];
      if (card === undefined || (from !== 'w' && n > c.length - s.piles[from].d)) return out;
      if (n === 1 && onFound(s, card)) out.push('f');
      let empty = false;
      for (let p = 0; p < 7; p++) {
        if (p === from || !onPile(s, card, p)) continue;
        if (!s.piles[p].c.length) { if (empty || (from !== 'w' && n === c.length)) continue; empty = true; }
        out.push(p);
      }
      return out;
    }
    function moves(s) {
      const out = [];
      if (s.waste.length) places(s, 'w', 1).forEach((to) => out.push({ from: 'w', n: 1, to }));
      s.piles.forEach((p, from) => { for (let n = 1; n <= p.c.length - p.d; n++) places(s, from, n).forEach((to) => out.push({ from, n, to })); });
      return out;
    }
    function play(s, m) {
      if (m === 'draw') { if (s.stock.length) s.waste.push(s.stock.pop()); else { s.stock = s.waste.reverse(); s.waste = []; } return s; }
      const p = m.from === 'w' ? null : s.piles[m.from], cards = (p ? p.c : s.waste).splice(-m.n);
      if (m.to === 'f') s.found[suit(cards[0])]++; else s.piles[m.to].c.push(...cards);
      if (p && p.d && p.d === p.c.length) p.d--;
      return s;
    }
    const won = (s) => s.found.every((n) => n === 13);
    /* How useful a move is; 0 or less means it gets nowhere. */
    function worth(s, m) {
      if (m.to === 'f') { const r = rank((m.from === 'w' ? s.waste : s.piles[m.from].c).slice(-1)[0]); return r <= Math.min(...s.found) + 1 ? 12 : 5; }
      if (m.from === 'w') return 4;
      const p = s.piles[m.from], under = p.c[p.c.length - m.n - 1];
      if (m.n === p.c.length - p.d && p.d) return 8 + p.d * 0.3;
      if (m.n === p.c.length) return s.waste.concat(s.stock).some((c) => rank(c) === 12) || s.piles.some((q) => q.d && rank(q.c[q.d]) === 12) ? 3 : 0;
      return onFound(s, under) ? 4 : 0;
    }
    /* Tries many ways of playing on; returns a list of moves that wins, or null. */
    function attempt(start, noise) {
      const s = copy(start), line = [];
      let idle = 0;
      while (line.length < 500) {
        if (won(s)) return line;
        let best = null, top = 0;
        moves(s).forEach((m) => { const w = worth(s, m); if (w > 0) { const v = w + Math.random() * noise; if (v > top) { top = v; best = m; } } });
        if (!best || (noise && best.to !== 'f' && Math.random() < 0.08)) { if (++idle > s.stock.length + s.waste.length + 2 || !(s.stock.length + s.waste.length)) return null; best = 'draw'; } else idle = 0;
        play(s, best); line.push(best);
      }
      return null;
    }
    function solve(s, ms) {
      const end = Date.now() + ms;
      for (let i = 0; Date.now() < end; i++) { const line = attempt(s, i ? 3 + (i % 4) * 3 : 0); if (line) return line; }
      return null;
    }
    /* No useful move, even after going through the whole pack? */
    function stuck(s) {
      if (won(s)) return false;
      const t = copy(s);
      for (let i = s.stock.length + s.waste.length + 1; i >= 0; i--) { if (moves(t).some((m) => worth(t, m) > 0)) return false; if (t.stock.length + t.waste.length) play(t, 'draw'); }
      return !moves(t).length || !solve(s, 60);
    }
    function valid(s) {
      if (!s || !Array.isArray(s.stock) || !Array.isArray(s.waste) || !Array.isArray(s.piles) || s.piles.length !== 7 || !Array.isArray(s.found) || s.found.length !== 4 || !s.found.every((n) => whole(n, 14))) return false;
      if (!s.piles.every((p) => p && Array.isArray(p.c) && whole(p.d, 7) && (p.c.length ? p.d < p.c.length : p.d === 0) && p.c.every((c, i) => i <= p.d || (rank(p.c[i - 1]) === rank(c) + 1 && red(p.c[i - 1]) !== red(c))))) return false;
      const all = [...s.stock, ...s.waste, ...s.piles.flatMap((p) => p.c)];
      s.found.forEach((n, k) => { for (let r = 0; r < n; r++) all.push(r * 4 + k); });
      return all.length === 52 && all.every((c) => whole(c, 52)) && new Set(all).size === 52 && !won(s);
    }
    return { rank, suit, red, deal, copy, places, moves, play, won, worth, attempt, solve, stuck, valid };
  })();

  /* ---------- Draughts (English rules) ----------
     64 squares; 1 and 2 are her men and kings, moving up; -1 and -2 the iPad's.
     A move is { path: squares visited, took: pieces taken }. */
  const draughts = (function () {
    const start = () => Array.from({ length: 64 }, (_, i) => { const r = i >> 3, dark = (r + i) & 1; return !dark ? 0 : r < 3 ? -1 : r > 4 ? 1 : 0; });
    const steps = (v) => (Math.abs(v) === 2 ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : v > 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
    const at = (r, c) => (r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1);
    const crowned = (v, i) => (v === 1 && i < 8) || (v === -1 && i > 55);
    function moves(b, side) {
      const plain = [], jumps = [];
      function hop(b, i, v, path, took) {
        let more = false;
        steps(v).forEach(([dr, dc]) => {
          const r = i >> 3, c = i & 7, mid = at(r + dr, c + dc), to = at(r + 2 * dr, c + 2 * dc);
          if (to < 0 || b[to] || b[mid] * side >= 0) return;
          more = true;
          const n = b.slice(); n[i] = 0; n[mid] = 0; n[to] = v;
          if (crowned(v, to)) jumps.push({ path: [...path, to], took: [...took, mid] }); else hop(n, to, v, [...path, to], [...took, mid]);
        });
        if (!more && took.length) jumps.push({ path, took });
      }
      for (let i = 0; i < 64; i++) {
        if (b[i] * side <= 0) continue;
        hop(b, i, b[i], [i], []);
        if (!jumps.length) steps(b[i]).forEach(([dr, dc]) => { const to = at((i >> 3) + dr, (i & 7) + dc); if (to >= 0 && !b[to]) plain.push({ path: [i, to], took: [] }); });
      }
      return jumps.length ? jumps : plain;
    }
    function play(b, m) {
      b = b.slice();
      const from = m.path[0], to = last(m.path), v = b[from];
      b[from] = 0; m.took.forEach((i) => { b[i] = 0; });
      b[to] = crowned(v, to) ? v * 2 : v;
      return b;
    }
    function score(b) { /* from her side */
      let s = 0, n = 0;
      for (let i = 0; i < 64; i++) {
        const v = b[i]; if (!v) continue;
        const r = i >> 3, c = i & 7, side = v > 0 ? 1 : -1, ahead = v > 0 ? 7 - r : r;
        n++;
        s += side * (Math.abs(v) === 2 ? 165 + (c > 1 && c < 6 && r > 1 && r < 6 ? 8 : 0) : 100 + ahead * 3 + (ahead === 0 ? 9 : 0) + (c > 1 && c < 6 ? 2 : 0));
      }
      return s + (s * (24 - n)) / 200; /* swap pieces when in front */
    }
    function search(b, side, depth, alpha, beta, end) {
      const ms = moves(b, side);
      if (!ms.length) return -10000 - depth;
      if ((depth <= 0 && !ms[0].took.length) || depth < -6 || Date.now() > end) return side * score(b);
      for (const m of ms) { const v = -search(play(b, m), -side, depth - 1, -beta, -alpha, end); if (v > alpha) alpha = v; if (alpha >= beta) break; }
      return alpha;
    }
    /* Seven strengths, from a beginner who slips up to a good club player. */
    const LEVELS = [[1, 110], [2, 70], [2, 35], [3, 25], [4, 14], [6, 5], [8, 1]];
    function think(b, side, level) {
      const [depth, slip] = LEVELS[Math.min(level, LEVELS.length - 1)], ms = moves(b, side);
      if (ms.length < 2) return ms[0];
      const end = Date.now() + 700;
      let best, top = -Infinity;
      shuffle(ms).forEach((m) => { const v = -search(play(b, m), -side, depth - 1, -1e6, 1e6, end) + Math.random() * slip; if (v > top) { top = v; best = m; } });
      return best;
    }
    const valid = (b) => Array.isArray(b) && b.length === 64 && b.every((v, i) => Number.isInteger(v) && Math.abs(v) <= 2 && (!v || (((i >> 3) + i) & 1))) && b.filter((v) => v > 0).length <= 12 && b.filter((v) => v < 0).length <= 12;
    return { start, moves, play, think, valid, crowned, levels: LEVELS.length };
  })();

  /* ---------- Tile Pairs (mahjong solitaire) ----------
     Places are [x, y, layer] in half tiles. */
  const tiles = (function () {
    const block = (w, h, z) => Array.from({ length: w * h }, (_, i) => [9 - w + (i % w) * 2, 6 - h + Math.floor(i / w) * 2, z]);
    const wide = () => block(9, 4, 0).concat([0, 10].flatMap((y) => Array.from({ length: 7 }, (_, i) => [2 + i * 2, y, 0])));
    const LAYOUTS = [block(8, 5, 0).concat(block(4, 2, 1)), wide().concat(block(4, 3, 1), block(2, 1, 2)), wide().concat(block(5, 4, 1), block(2, 1, 2))];
    /* left: which places still have a tile */
    function free(at, left) {
      return left.filter((i) => {
        const [x, y, z] = at[i]; let l = false, r = false;
        for (const j of left) {
          const [a, b, c] = at[j];
          if (Math.abs(b - y) > 1) continue;
          if (c > z && Math.abs(a - x) < 2) return false;
          if (c === z) { if (a === x - 2) l = true; if (a === x + 2) r = true; }
        }
        return !(l && r);
      });
    }
    /* Lays the pairs by taking tiles away two at a time, so it can always be finished. */
    function lay(at, left, pairs) {
      for (let t = 0; t < 300; t++) {
        const face = {}; let rest = left.slice();
        const todo = shuffle(pairs);
        while (rest.length) {
          const f = shuffle(free(at, rest)); if (f.length < 2) break;
          const k = todo.pop(); face[f[0]] = k; face[f[1]] = k;
          rest = rest.filter((i) => i !== f[0] && i !== f[1]);
        }
        if (!rest.length) return face;
      }
      return null;
    }
    function pair(at, left, face) {
      const f = free(at, left);
      for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (face[f[i]] === face[f[j]]) return [f[i], f[j]];
      return null;
    }
    /* A pair that still leaves the game winnable, if one can be found quickly. */
    function best(at, left, face, ms) {
      const end = Date.now() + ms;
      const pairs = (l) => { const f = free(at, l), out = []; f.forEach((a, i) => f.slice(i + 1).forEach((b) => { if (face[a] === face[b]) out.push([a, b]); })); return out; };
      while (Date.now() < end) {
        let l = left, first = null;
        for (;;) { const p = pairs(l); if (!p.length) break; const m = p[rand(p.length)]; first = first || m; l = l.filter((i) => i !== m[0] && i !== m[1]); }
        if (!l.length) return first;
      }
      return pair(at, left, face);
    }
    return { LAYOUTS, free, lay, pair, best };
  })();

  /* ---------- Fruit Match ----------
     A 7 x 7 board of kinds 0-4; 10 more means it is golden. */
  const fruit = (function () {
    const N = 7, KINDS = 5, kind = (v) => v % 10, gold = (v) => v >= 10;
    function runs(g) {
      const out = [];
      for (let d = 0; d < 2; d++) for (let a = 0; a < N; a++) for (let b = 0; b < N;) {
        const i = (k) => (d ? k * N + a : a * N + k);
        let e = b + 1; while (e < N && kind(g[i(e)]) === kind(g[i(b)])) e++;
        if (e - b >= 3) out.push(Array.from({ length: e - b }, (_, k) => i(b + k)));
        b = e;
      }
      return out;
    }
    const swap = (g, a, b) => { g = g.slice(); [g[a], g[b]] = [g[b], g[a]]; return g; };
    const beside = (a, b) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;
    function moves(g) {
      const out = [];
      for (let i = 0; i < N * N; i++) [i % N < N - 1 ? i + 1 : -1, i + N].forEach((j) => { if (j > 0 && j < N * N && kind(g[i]) !== kind(g[j]) && runs(swap(g, i, j)).length) out.push([i, j]); });
      return out;
    }
    /* What goes, and what turns to gold. A golden fruit takes its row and column with it. */
    function burst(g, moved) {
      const rs = runs(g); if (!rs.length) return null;
      const gone = new Set(rs.flat()), made = [], todo = [...gone];
      while (todo.length) {
        const i = todo.pop(); if (!gold(g[i])) continue;
        for (let k = 0; k < N; k++) [Math.floor(i / N) * N + k, k * N + (i % N)].forEach((j) => { if (!gone.has(j)) { gone.add(j); todo.push(j); } });
      }
      rs.forEach((r) => { if (r.length < 4) return; const i = r.find((x) => (moved || []).includes(x)) || r[r.length >> 1]; if (!made.includes(i) && !gold(g[i])) made.push(i); });
      return { gone: [...gone], made };
    }
    /* Everything drops. from[i] is where the fruit now at i was, or -1 for a new one. */
    function fall(g, b) {
      const out = [], from = [], gone = new Set(b.gone.filter((i) => !b.made.includes(i)));
      for (let x = 0; x < N; x++) {
        let y = N - 1;
        for (let r = N - 1; r >= 0; r--) { const i = r * N + x; if (gone.has(i)) continue; out[y * N + x] = b.made.includes(i) ? kind(g[i]) + 10 : g[i]; from[y * N + x] = i; y--; }
        for (; y >= 0; y--) { out[y * N + x] = rand(KINDS); from[y * N + x] = -1; }
      }
      return { g: out, from };
    }
    function board() { for (;;) { const g = Array.from({ length: N * N }, () => rand(KINDS)); if (!runs(g).length && moves(g).length > 3) return g; } }
    /* The best move for what is still wanted. */
    function best(g, want) {
      let top = -1, m = null;
      shuffle(moves(g)).forEach((s) => { const h = swap(g, ...s), b = burst(h, s), v = b.gone.reduce((n, i) => n + (want[kind(h[i])] > 0 ? 3 : 1), 0) + b.made.length * 5; if (v > top) { top = v; m = s; } });
      return m;
    }
    /* Level 1 is a warm-up; it is properly tricky by about level 10. */
    function level(n) {
      const kinds = shuffle([0, 1, 2, 3, 4]).slice(0, n < 3 ? 2 : 3), each = kinds.length === 2 ? 16 + n * 2 : Math.min(28, 14 + n);
      const want = [0, 0, 0, 0, 0]; kinds.forEach((k) => { want[k] = each; });
      return { want, moves: MOVES[Math.min(n, MOVES.length) - 1] };
    }
    const MOVES = [17, 18, 18, 19, 19, 19, 20, 21, 21, 21, 21, 22, 22, 23];
    return { N, KINDS, MOVES, kind, gold, runs, swap, beside, moves, burst, fall, board, best, level };
  })();

  /* ---------- Word Search ---------- */
  const words = (function () {
    const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
    const FILLER = 'AABCDEEFGHIIKLLMNNOOPRRSSTTUWY';
    const AVOID = /ARSE|ASS|BUM|CRAP|COCK|CUM|CUNT|DICK|DAMN|DIE|DEAD|FAG|FART|FAT|FUC|KILL|NIG|PISS|POO|PRICK|RAPE|SEX|SHAG|SHIT|SLAG|SLUT|TIT|TWAT|UGLY|WANK|WEE|HELL|DEMENT/;
    const line = (n, a, b) => {
      const ax = a % n, ay = Math.floor(a / n), dx = (b % n) - ax, dy = Math.floor(b / n) - ay, k = Math.max(Math.abs(dx), Math.abs(dy));
      if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return null;
      return Array.from({ length: k + 1 }, (_, i) => (ay + Math.sign(dy) * i) * n + ax + Math.sign(dx) * i);
    };
    const rows = (n, cells) => { const out = []; for (let i = 0; i < n * n; i++) DIRS.forEach(([dx, dy]) => { let s = '', x = i % n, y = Math.floor(i / n); for (let k = 0; k < 6 && x >= 0 && y >= 0 && x < n && y < n; k++, x += dx, y += dy) s += cells[y * n + x]; out.push(s); }); return out.join(' '); };
    function make(list, n, dirs) {
      for (let t = 0; t < 700; t++) {
        const cells = Array(n * n).fill('');
        const all = list.slice().sort((a, b) => b.length - a.length).every((w) => {
          for (let k = 0; k < 220; k++) {
            const [dx, dy] = DIRS[rand(dirs)], x = rand(n), y = rand(n), ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1);
            if (ex < 0 || ey < 0 || ex >= n || ey >= n) continue;
            const spot = line(n, y * n + x, ey * n + ex);
            if (!spot.every((c, i) => !cells[c] || cells[c] === w[i])) continue;
            spot.forEach((c, i) => { cells[c] = w[i]; }); return true;
          }
          return false;
        });
        if (!all) continue;
        const text = list.join(' ');
        for (let k = 0; k < 40; k++) {
          const full = cells.map((c) => c || FILLER[rand(FILLER.length)]);
          const seen = rows(n, full).split(' ').some((s) => { const m = s.match(AVOID); return m && !text.includes(m[0]); });
          if (!seen) return full.join('');
        }
      }
      return null;
    }
    /* Where a word is, from first letter to last. */
    function find(n, cells, w) {
      for (let i = 0; i < n * n; i++) for (const [dx, dy] of DIRS) {
        const ex = (i % n) + dx * (w.length - 1), ey = Math.floor(i / n) + dy * (w.length - 1);
        if (ex < 0 || ey < 0 || ex >= n || ey >= n) continue;
        const l = line(n, i, ey * n + ex); if (l.map((c) => cells[c]).join('') === w) return l;
      }
      return null;
    }
    return { make, find, line };
  })();

  /* ---------- Sudoku ----------
     81 numbers, 0 for empty. Every puzzle can be finished one certain step at
     a time, so she never needs to guess or keep notes. */
  const sudoku = (function () {
    const UNITS = [], PEERS = [];
    for (let k = 0; k < 9; k++) {
      UNITS.push(Array.from({ length: 9 }, (_, i) => k * 9 + i), Array.from({ length: 9 }, (_, i) => i * 9 + k), Array.from({ length: 9 }, (_, i) => (Math.floor(k / 3) * 3 + Math.floor(i / 3)) * 9 + (k % 3) * 3 + (i % 3)));
    }
    for (let i = 0; i < 81; i++) PEERS.push([...new Set(UNITS.filter((u) => u.includes(i)).flat())].filter((j) => j !== i));
    const can = (g, i, v) => !PEERS[i].some((j) => g[j] === v);
    /* Every square that is certain now, and why: 'box', 'row', 'column', or 'only' when nothing else fits. */
    function certain(g, first) {
      const out = [], free = g.map((v, i) => (v ? null : [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => can(g, i, n))));
      for (const kind of [2, 0, 1]) for (let k = kind; k < 27; k += 3) for (let v = 1; v < 10; v++) {
        const at = UNITS[k].filter((i) => free[i] && free[i].includes(v));
        if (at.length === 1) { out.push({ i: at[0], v, why: ['row', 'column', 'box'][kind] }); if (first) return out; }
      }
      for (let i = 0; i < 81; i++) if (free[i] && free[i].length === 1) { out.push({ i, v: free[i][0], why: 'only' }); if (first) return out; }
      return out;
    }
    function solve(g) {
      g = g.slice();
      for (;;) { const c = certain(g, true)[0]; if (!c) break; g[c.i] = c.v; }
      return g.every((v) => v) ? g : null;
    }
    function full() {
      const g = Array(81).fill(0);
      (function fill() {
        let at = -1, few = null;
        for (let i = 0; i < 81; i++) if (!g[i]) { const o = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => can(g, i, v)); if (!few || o.length < few.length) { few = o; at = i; } }
        if (at < 0) return true;
        for (const v of shuffle(few)) { g[at] = v; if (fill()) return true; }
        g[at] = 0; return false;
      })();
      return g;
    }
    /* clues: how many numbers to leave showing (or as near as can be done quickly). */
    function make(clues, ms) {
      const end = Date.now() + ms; let best = null, n = 82;
      do {
        const g = full(); let left = 81;
        for (const i of shuffle(Array.from({ length: 41 }, (_, k) => k))) {
          const j = 80 - i, a = g[i], b = g[j], take = i === j ? 1 : 2;
          if (left - take < clues) continue;
          g[i] = 0; g[j] = 0;
          if (solve(g)) left -= take; else { g[i] = a; g[j] = b; }
        }
        if (left < n) { n = left; best = g; }
      } while (n > clues + 1 && Date.now() < end);
      return best;
    }
    const clash = (g, i) => !!g[i] && PEERS[i].some((j) => g[j] === g[i]);
    const CLUES = [44, 42, 40, 38, 36, 34, 32, 30, 28];
    return { UNITS, PEERS, CLUES, certain, solve, make, clash };
  })();

  /* ---------- Jigsaw pieces ----------
     Each shared edge has one tab; the two pieces either side use it in
     opposite directions. tabs has two entries (right edge, bottom edge) for
     each piece, each 1 or -1. */
  const jigsaw = (function () {
    function outline(cols, rows, tabs, W, H, i) {
      const cw = W / cols, ch = H / rows, x = i % cols, y = Math.floor(i / cols), l = x * cw, t = y * ch, r = l + cw, b = t + ch;
      const edge = (x1, y1, x2, y2, s) => {
        if (!s) return `L${x2} ${y2}`;
        const dx = x2 - x1, dy = y2 - y1, k = Math.min(cw, ch) / Math.hypot(dx, dy);
        const p = (a, c) => { const m = 0.5 + (a - 0.5) * k; return `${(x1 + dx * m + dy * c * s * k).toFixed(2)} ${(y1 + dy * m - dx * c * s * k).toFixed(2)}`; };
        return `L${p(0.40, 0)}C${p(0.46, 0.02)} ${p(0.43, 0.07)} ${p(0.40, 0.10)}C${p(0.33, 0.20)} ${p(0.42, 0.25)} ${p(0.5, 0.25)}C${p(0.58, 0.25)} ${p(0.67, 0.20)} ${p(0.60, 0.10)}C${p(0.57, 0.07)} ${p(0.54, 0.02)} ${p(0.60, 0)}L${x2} ${y2}`;
      };
      return `M${l} ${t}` + edge(l, t, r, t, y ? -tabs[(i - cols) * 2 + 1] : 0) + edge(r, t, r, b, x < cols - 1 ? tabs[i * 2] : 0) +
        edge(r, b, l, b, y < rows - 1 ? tabs[i * 2 + 1] : 0) + edge(l, b, l, t, x ? -tabs[(i - 1) * 2] : 0) + 'Z';
    }
    const cut = (n) => Array.from({ length: n * 2 }, () => (Math.random() < 0.5 ? 1 : -1));
    return { outline, cut };
  })();

  /* ---------- Screws & Plates ----------
     Small plates drop into a flower bed. A plate fits a column when it can
     rest with its bottom edge inside the bed and no cell overlaps another
     plate or a stone. Levels are checked so every plate has a home. */
  const screws = (function () {
    /* cell offsets from the plate's top-left cell; w and h are the bounding box */
    const SHAPES = [
      { cells: [[0, 0]], w: 1, h: 1 },
      { cells: [[0, 0], [1, 0]], w: 2, h: 1 },
      { cells: [[0, 0], [0, 1]], w: 1, h: 2 },
      { cells: [[0, 0], [1, 0], [2, 0]], w: 3, h: 1 },
      { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], w: 2, h: 2 },
      { cells: [[0, 0], [0, 1], [1, 1]], w: 2, h: 2 }
    ];
    const SCREWS = [1, 2, 2, 3, 3, 3]; /* decorative screw heads, one per corner cell */
    /* Width, bed depth, plate count, stone count, shape count, occupied cells. */
    const STEPS = [
      [4, 2, 3, 0, 2, 4],
      [4, 2, 4, 0, 2, 6],
      [5, 2, 4, 0, 3, 7],
      [5, 2, 5, 0, 4, 8],
      [5, 3, 6, 0, 5, 11],
      [5, 3, 6, 1, 6, 12],
      [6, 3, 7, 1, 6, 14],
      [6, 3, 8, 2, 6, 14],
      [7, 3, 8, 2, 6, 16],
      [7, 3, 9, 3, 6, 16],
      [7, 3, 9, 4, 6, 16]
    ];
    const step = (n) => STEPS[Math.min(Math.max(1, n), STEPS.length) - 1];
    function spec(n) {
      const [cols, bed, plates, stones, shapes] = step(n);
      return { cols, rows: bed + 4, bed, plates, stones, shapes };
    }
    /* lowest y at which the shape fits in `col`, or -1 if it cannot fit */
    function landY(occ, sh, col, rows, cols) {
      for (let y = rows - sh.h; y >= 0; y--) {
        let fits = true;
        for (let k = 0; k < sh.cells.length; k++) {
          const x = col + sh.cells[k][0], yy = y + sh.cells[k][1];
          if (yy >= rows || x >= cols || occ[yy * cols + x]) { fits = false; break; }
        }
        if (fits) return y;
      }
      return -1;
    }
    /* true when the plate can rest in this column with its bottom in the bed */
    function rests(occ, sh, col, s) {
      const y = landY(occ, sh, col, s.rows, s.cols);
      return y >= 0 && y + sh.h - 1 >= s.rows - s.bed;
    }
    function packs(s, stones, plates) {
      for (let t = 0; t < 80; t++) {
        const occ = new Array(s.cols * s.rows).fill(false);
        stones.forEach((i) => { occ[i] = true; });
        let ok = true;
        for (const pi of shuffle(plates.map((_, i) => i))) {
          const sh = SHAPES[plates[pi]], cols = [];
          for (let c = 0; c + sh.w <= s.cols; c++) if (landY(occ, sh, c, s.rows, s.cols) >= s.rows - s.bed) cols.push(c);
          if (!cols.length) { ok = false; break; }
          const c = cols[rand(cols.length)], y = landY(occ, sh, c, s.rows, s.cols);
          sh.cells.forEach(([dx, dy]) => { occ[(y + dy) * s.cols + c + dx] = true; });
        }
        if (ok) return true;
      }
      return false;
    }
    function level(n) {
      const s = spec(n), min = step(n)[5], max = Math.min(min + 1, s.cols * s.bed - s.stones);
      const bottom = Array.from({ length: s.cols }, (_, i) => (s.rows - 1) * s.cols + i);
      for (let t = 0; t < 160; t++) {
        const plates = Array.from({ length: s.plates }, () => rand(s.shapes));
        const occupied = plates.reduce((sum, i) => sum + SHAPES[i].cells.length, 0);
        if (occupied < min || occupied > max || new Set(plates).size < Math.min(3, s.shapes)) continue;
        const stones = shuffle(bottom).slice(0, s.stones);
        if (packs(s, stones, plates)) return { cols: s.cols, rows: s.rows, bed: s.bed, stones, plates };
      }
      /* With the stones at one end, each row has room for side-by-side plates.
         Set those down first, then use single squares in the remaining gaps. */
      const pairSlots = Math.floor((s.cols - s.stones) / 2) + (s.bed - 1) * Math.floor(s.cols / 2);
      const pairs = Math.min(min - s.plates, pairSlots);
      return { cols: s.cols, rows: s.rows, bed: s.bed, stones: bottom.slice(0, s.stones), plates: Array.from({ length: s.plates }, (_, i) => i < pairs ? 1 : 0) };
    }
    return { SHAPES, SCREWS, spec, landY, rests, level };
  })();

  /* ---------- Colour Connect ----------
     Join each pair of dots with a path that does not cross another path.
     Levels are checked so a set of non-crossing paths always exists. */
  const connect = (function () {
    /* colour is never the only clue: each pair also has its own symbol */
    const KINDS = [
      { name: 'blue', ink: '--blue', symbol: 'star' },
      { name: 'amber', ink: '--amber', symbol: 'sun' },
      { name: 'rose', ink: '--rose', symbol: 'heart' },
      { name: 'green', ink: '--green', symbol: 'leaf' },
      { name: 'gold', ink: '--gold', symbol: 'flower' },
      { name: 'plum', ink: '--plum', symbol: 'moon' }
    ];
    /* Grid side, number of pairs, and target for path length plus bends. */
    const STEPS = [[3, 3, 5], [3, 3, 8], [4, 3, 10], [4, 3, 12], [4, 4, 14], [4, 4, 16],
      [5, 4, 19], [5, 5, 22], [5, 5, 25], [6, 5, 27], [6, 6, 30], [6, 6, 33]];
    const step = (n) => STEPS[Math.min(Math.max(1, n), STEPS.length) - 1];
    function spec(n) { const [side, pairs] = step(n); return { n: side, pairs }; }
    function place(n, count) {
      const cells = shuffle(Array.from({ length: n * n }, (_, i) => i)).slice(0, count * 2), pairs = [];
      for (let i = 0; i < count; i++) pairs.push([cells[2 * i], cells[2 * i + 1]]);
      return pairs;
    }
    /* shortest free path from a to b, avoiding cells already used */
    function road(n, a, b, used) {
      const prev = new Map([[a, null]]), q = [a];
      while (q.length) {
        const c = q.shift();
        if (c === b) { const path = []; let x = b; while (x !== null) { path.push(x); x = prev.get(x); } return path.reverse(); }
        const x = c % n, y = (c / n) | 0;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= n || ny >= n) return;
          const nc = ny * n + nx;
          if (prev.has(nc) || (nc !== b && used.has(nc))) return;
          prev.set(nc, c); q.push(nc);
        });
      }
      return null;
    }
    function routeScore(n, pairs) {
      const used = new Set();
      let score = 0;
      pairs.forEach(([a, b]) => { used.add(a); used.add(b); });
      for (const [a, b] of pairs) {
        const path = road(n, a, b, used);
        if (!path) return null;
        score += path.length - 1;
        for (let i = 2; i < path.length; i++) if (path[i] - path[i - 1] !== path[i - 1] - path[i - 2]) score += 2;
        path.forEach((c) => used.add(c));
      }
      return score;
    }
    function level(n) {
      const s = spec(n), target = step(n)[2];
      let best = null, closest = Infinity;
      for (let t = 0; t < 200; t++) {
        const pairs = place(s.n, s.pairs);
        const score = routeScore(s.n, pairs);
        if (score === null) continue;
        const diff = Math.abs(score - target);
        if (diff <= 1) return { n: s.n, pairs };
        if (diff < closest) { best = pairs; closest = diff; }
      }
      if (best) return { n: s.n, pairs: best };
      /* calm fallback: pairs side by side, each joined in one step */
      const per = Math.floor(s.n / 2), pairs = [];
      for (let i = 0; i < s.pairs; i++) { const r = (i / per) | 0, c = (i % per) * 2; pairs.push([r * s.n + c, r * s.n + c + 1]); }
      return { n: s.n, pairs: pairs };
    }
    return { KINDS, spec, level };
  })();

  /* ---------- Pointers ----------
     Turn arrows so they all point the same way. Tapping a tile turns that
     tile and its neighbours one quarter-turn clockwise. Any start can be
     solved because every turn can be undone. */
  const pointers = (function () {
    const STEPS = [[3, 3, 1], [3, 3, 2], [3, 3, 3], [4, 3, 3], [4, 3, 4], [4, 3, 5],
      [5, 4, 5], [5, 4, 6], [6, 5, 6], [6, 5, 7], [6, 6, 8], [6, 6, 9]];
    const SPEC = STEPS.map(([cols, rows]) => ({ cols, rows }));
    const step = (n) => Math.min(Math.max(1, n), SPEC.length) - 1;
    const spec = (n) => SPEC[step(n)];
    /* 0 up, 1 right, 2 down, 3 left — used to draw each arrow */
    function level(n) {
      const s = spec(n), total = s.cols * s.rows, taps = STEPS[step(n)][2];
      const tiles = Array.from({ length: total }, (_, i) => i);
      for (let t = 0; t < 60; t++) {
        let dirs = new Array(total).fill(0);
        /* Scramble backwards so one clockwise tap per chosen tile solves it. */
        for (const i of shuffle(tiles).slice(0, taps)) for (let k = 0; k < 3; k++) dirs = turn(dirs, s.cols, s.rows, i);
        if (!dirs.every((d) => d === dirs[0])) return { cols: s.cols, rows: s.rows, dirs };
      }
      const dirs = turn(new Array(total).fill(0), s.cols, s.rows, 0).map((d) => d * 3);
      return { cols: s.cols, rows: s.rows, dirs };
    }
    function turn(dirs, cols, rows, i) {
      const out = dirs.slice(), x = i % cols, y = (i / cols) | 0, hit = [i];
      if (y > 0) hit.push(i - cols);
      if (y < rows - 1) hit.push(i + cols);
      if (x > 0) hit.push(i - 1);
      if (x < cols - 1) hit.push(i + 1);
      hit.forEach((k) => { out[k] = (out[k] + 1) % 4; });
      return out;
    }
    const solved = (dirs) => dirs.every((d) => d === 0);
    /* How many times (0-3) to tap each tile to line every arrow up, taking the
       direction that needs fewest taps; null if it cannot be done. The sums are
       mod 4: settle what the odd numbers can, then halve what is left. */
    function solve(dirs, cols, rows) {
      const N = cols * rows, hits = Array.from({ length: N }, (_, i) => turn(new Array(N).fill(0), cols, rows, i));
      let best = null, fewest = Infinity;
      for (let aim = 0; aim < 4; aim++) {
        const m = dirs.map((d, r) => [...hits.map((h) => h[r]), (aim - d + 4) % 4]);
        const pivot = new Array(N).fill(-1), used = new Array(N).fill(false), x = new Array(N).fill(0);
        for (let found = true; found;) {
          found = false;
          for (let c = 0; c < N; c++) {
            if (pivot[c] >= 0) continue;
            const r = m.findIndex((row, k) => !used[k] && row[c] % 2);
            if (r < 0) continue;
            const inv = m[r][c]; /* 1 and 3 are their own inverses */
            m[r] = m[r].map((v) => (v * inv) % 4);
            m.forEach((row, k) => { const f = row[c]; if (k !== r && f) m[k] = row.map((v, j) => (v + (4 - f) * m[r][j]) % 4); });
            pivot[c] = r; used[r] = true; found = true;
          }
        }
        const rest = m.filter((_, k) => !used[k]);
        if (rest.some((row) => row[N] % 2)) continue;
        const half = rest.map((row) => row.map((v) => v >> 1)), lead = [];
        for (let c = 0; c < N; c++) {
          const at = lead.length, r = half.findIndex((row, k) => k >= at && row[c]);
          if (r < 0) continue;
          [half[at], half[r]] = [half[r], half[at]];
          half.forEach((row, k) => { if (k !== at && row[c]) half[k] = row.map((v, j) => v ^ half[at][j]); });
          lead.push(c);
        }
        if (half.some((row, k) => k >= lead.length && row[N])) continue;
        lead.forEach((c, k) => { x[c] = half[k][N]; });
        pivot.forEach((r, c) => { if (r >= 0) x[c] = x.reduce((v, t, j) => (pivot[j] < 0 ? (v + (4 - m[r][j]) * t) % 4 : v), m[r][N]); });
        const taps = x.reduce((a, b) => a + b, 0);
        if (taps < fewest) { best = x; fewest = taps; }
      }
      return best;
    }
    return { SPEC, spec, level, turn, solved, solve };
  })();

  /* ---------- Memory Match ----------
     Turn cards over two at a time and remember where the matches are.
     The deck is a shuffled set of pairs; the pictures come from PLATES. */
  const memory = (function () {
    function spec(n) {
      if (n <= 2) return { pairs: 3, cols: 3 };
      if (n <= 4) return { pairs: 4, cols: 4 };
      if (n <= 6) return { pairs: 5, cols: 5 };
      if (n <= 8) return { pairs: 6, cols: 4 };
      if (n <= 10) return { pairs: 8, cols: 4 };
      if (n <= 12) return { pairs: 9, cols: 6 };
      if (n <= 14) return { pairs: 10, cols: 5 };
      return { pairs: 12, cols: 6 };
    }
    function deck(n, faceCount) {
      const s = spec(Math.max(1, n));
      const faces = shuffle(Array.from({ length: faceCount }, (_, i) => i)).slice(0, s.pairs);
      const cards = shuffle(faces.flatMap((f) => [f, f]));
      let cols = s.cols;
      while (cards.length % cols) cols--;
      return { cols, rows: cards.length / cols, cards };
    }
    return { spec, deck };
  })();

  return { patience, draughts, tiles, fruit, words, sudoku, jigsaw, screws, connect, pointers, memory, whole };
})();
