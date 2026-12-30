/* Shared pieces used by every game: taps, sound, hints, saving, header. */
window.G = (function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- small helpers ---------- */
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (tag === 'button') e.type = 'button';
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  /* Is n a whole number that is a place in a list this long? */
  const within = (n, length) => Number.isInteger(n) && n >= 0 && n < length;
  const rand = (n) => Math.floor(Math.random() * n);
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* ---------- saving ----------
     Kept in memory as well, so everything still works if storage is blocked. */
  const memory = {};
  const store = {
    get(k, fallback) {
      if (k in memory) return memory[k] === undefined ? fallback : JSON.parse(memory[k]);
      try { const v = localStorage.getItem('games.' + k); return v == null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    /* A whole number, 0 or more, whatever has been saved. */
    count(k) { const n = store.get(k, 0); return Number.isInteger(n) && n > 0 ? n : 0; },
    set(k, v) { memory[k] = JSON.stringify(v); try { localStorage.setItem('games.' + k, memory[k]); } catch (e) { /* carry on */ } },
    del(k) { memory[k] = undefined; try { localStorage.removeItem('games.' + k); } catch (e) { /* carry on */ } }
  };

  /* Work through a whole list before anything repeats. */
  function deal(key, ids, count) {
    let left = store.get('deck.' + key, []);
    left = Array.isArray(left) ? [...new Set(left)].filter((id) => ids.includes(id)) : [];
    const out = [];
    while (out.length < count) {
      if (!left.length) left = shuffle(ids.filter((id) => !out.includes(id)));
      if (!left.length) break;
      out.push(left.shift());
    }
    store.set('deck.' + key, left);
    return out;
  }

  /* ---------- taps ----------
     Browsers drop a tap if the finger wobbles or rests too long. Here, any
     press that starts on a button and lifts on or near it counts, however
     long it lasted. Each finger is tracked separately so a resting palm or
     thumb does not block the finger that is tapping. */
  const taps = new WeakMap(), drags = new WeakMap();
  const down = new Map(); /* each finger: { node, x, y, far } */
  const NEAR = 44;
  let lastTouch = 0, lastNode = null, lockedUntil = 0;

  function onTap(node, fn) { node.setAttribute('data-tap', ''); taps.set(node, fn); return node; }
  /* Some games can also be played by dragging. how = { move(dx, dy, x, y), end(x, y), cancel() };
     end returns false if nothing came of it, and it then counts as a tap. */
  const onDrag = (node, how) => { drags.set(node, how); return node; };
  const usable = (n) => n && n.isConnected && !n.disabled && n.getAttribute('aria-disabled') !== 'true';
  function fire(node, ev) {
    /* Timed by when the finger lifted, not when this code got to run, so a
       slow iPad never mistakes two separate taps for one bounce. */
    const now = (ev && ev.timeStamp) || performance.now();
    if (!usable(node) || now < lockedUntil || (node === lastNode && now - lastTouch < 60)) return;
    lastTouch = now; lastNode = node;
    sound.wake();
    hint.restart();
    const fn = taps.get(node);
    if (fn) { try { fn(ev); } catch (err) { recover(err); } }
  }
  /* Ignore taps for a moment after the screen changes, so a second,
     accidental tap cannot land on whatever has just appeared. */
  function pause(ms) { lockedUntil = Math.max(lockedUntil, performance.now() + ms); }

  document.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const node = e.target.closest && e.target.closest('[data-tap]');
    if (!node) { if (e.target.closest && e.target.closest('#stage')) missed(); return; }
    down.set(e.pointerId, { node, x: e.clientX, y: e.clientY, far: false });
    if (usable(node)) node.classList.add('is-down');
  });
  document.addEventListener('pointermove', (e) => {
    const f = down.get(e.pointerId), how = f && drags.get(f.node);
    if (!how || !usable(f.node) || performance.now() < lockedUntil) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (!f.far && (Math.hypot(dx, dy) < 20 || [...down.values()].some((o) => o !== f && o.far))) return;
    f.far = true;
    try { how.move(dx, dy, e.clientX, e.clientY); } catch (err) { recover(err); }
  });
  function lift(e, ok) {
    const f = down.get(e.pointerId);
    if (!f) return;
    const node = f.node, how = f.far && drags.get(node);
    down.delete(e.pointerId);
    node.classList.remove('is-down');
    if (how) {
      if (!ok || !usable(node) || performance.now() < lockedUntil) { how.cancel(); return; }
      sound.wake(); hint.restart();
      try { if (how.end(e.clientX, e.clientY) !== false) return; } catch (err) { recover(err); return; }
    }
    if (!ok) return;
    const r = node.getBoundingClientRect();
    const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
    const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
    if (Math.hypot(dx, dy) <= NEAR) fire(node, e); else missed();
  }
  /* A drag, or a tap on something that is not a button, is answered by
     showing what to tap, so the iPad never seems to be broken. */
  function missed() { if (performance.now() > lockedUntil) hint.stray(); }
  document.addEventListener('pointerup', (e) => lift(e, true));
  document.addEventListener('pointercancel', (e) => lift(e, false));
  /* If the iPad interrupts a press, let go of everything. */
  function letGo() { down.forEach((f) => { f.node.classList.remove('is-down'); if (f.far) drags.get(f.node).cancel(); }); down.clear(); }
  window.addEventListener('blur', letGo);
  window.addEventListener('pagehide', letGo);
  /* Keyboard, VoiceOver and Switch Control arrive as a click without a tap. */
  document.addEventListener('click', (e) => {
    const node = e.target.closest && e.target.closest('[data-tap]');
    if (node && e.detail === 0) fire(node, e);
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('dragstart', (e) => e.preventDefault());

  /* ---------- sound: warm, soft-edged, made on the device ---------- */
  const sound = (function () {
    let ac, out;
    function wake() {
      try {
        if (!ac) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch (e) { /* older iPadOS */ } }
          ac = new AC();
          const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2600; soft.Q.value = 0; /* no peak at the edge */
          const lim = ac.createDynamicsCompressor();
          out = ac.createGain(); out.gain.value = 0.5;
          out.connect(soft); soft.connect(lim); lim.connect(ac.destination);
        }
        if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
      } catch (e) { /* silent is fine */ }
    }
    /* The parts of one note: [pitch, loudness, shape, cents sharp, share of the length].
       A rounded body, a twin very slightly sharp for warmth, and a faint octave
       that fades first, a little like a soft chime. */
    const VOICE = [[1, 0.75, 'triangle', 0, 1], [1, 0.3, 'sine', 4, 0.9], [2, 0.14, 'sine', 0, 0.5]];
    function note(midi, len, vol, delay) {
      if (!ac) return;
      try {
        const t = ac.currentTime + (delay || 0) + 0.005, f = 440 * Math.pow(2, (midi - 69) / 12);
        len = len || 1; vol = vol || 0.3;
        const rise = Math.min(0.025, len / 6); /* eased in, so no click or jab */
        VOICE.forEach(([m, v, type, cents, share]) => {
          const o = ac.createOscillator(), g = ac.createGain(), end = t + len * share;
          o.type = type; o.frequency.value = f * m; o.detune.value = cents;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(vol * v, t + rise);
          g.gain.exponentialRampToValueAtTime(0.0001, end);
          g.gain.linearRampToValueAtTime(0, end + 0.03);
          o.connect(g); g.connect(out); o.start(t); o.stop(end + 0.05);
        });
      } catch (e) { /* silent is fine */ }
    }
    return {
      wake, note,
      tap() { note(72, 0.3, 0.13); },
      /* C, E, G: a small rising chime. */
      good() { [72, 76, 79].forEach((n, i) => note(n, 0.8 + i * 0.2, 0.16 - i * 0.015, i * 0.1)); },
      /* A gentle step down, not a buzzer. High enough for the iPad's speaker. */
      no() { note(64, 0.4, 0.12); note(62, 0.6, 0.11, 0.16); },
      /* An unhurried climb that comes to rest on a full chord. */
      win() {
        [60, 64, 67, 72, 76].forEach((n, i) => note(n, 1.1, 0.16, i * 0.16));
        [60, 67, 72, 76, 79].forEach((n) => note(n, 2.4, 0.09, 0.84));
      },
      done() { [60, 67, 72, 76].forEach((n, i) => note(n, 1.8, 0.14, i * 0.18)); }
    };
  })();

  /* ---------- hints: obvious, and only when nothing has happened for a while ----------
     In the bigger games (own = true) she is probably thinking, so nothing is
     given away for a full minute unless she taps Hint. */
  const hint = (function () {
    let find = null, own = false, t1, t2, shown = [], hand = null;
    function clear() {
      clearTimeout(t1); clearTimeout(t2);
      shown.forEach((n) => n.classList.remove('is-hint'));
      if (hand) hand.remove();
      shown = []; hand = null;
    }
    function show() {
      const n = find && find();
      const all = (Array.isArray(n) ? n : [n]).filter(usable);
      if (!all.length) return;
      shown.forEach((x) => x.classList.remove('is-hint'));
      shown = all; all.forEach((x) => x.classList.add('is-hint'));
    }
    function point() {
      show();
      if (!shown.length) return;
      const r = shown[0].getBoundingClientRect();
      hand = el('div', 'hand', G.drawings.hand);
      hand.setAttribute('aria-hidden', 'true');
      hand.style.left = Math.min(r.left + r.width / 2, innerWidth - 90) + 'px';
      hand.style.top = Math.min(r.top + r.height * 0.6, innerHeight - 100) + 'px';
      document.body.appendChild(hand);
    }
    function restart() {
      clear();
      if (!find) return;
      t1 = setTimeout(show, own ? 60000 : 10000);
      if (!own) t2 = setTimeout(point, 22000);
    }
    function now() { clear(); show(); if (!own) t2 = setTimeout(point, 10000); }
    return { set(fn, mine) { find = fn; own = !!mine; restart(); }, restart, stop() { find = null; clear(); }, now, stray() { if (!own) now(); } };
  })();

  /* ---------- header ---------- */
  function say(text) { const s = $('#say'); if (s.textContent !== text) s.textContent = text; }
  function next(label, fn) {
    const b = $('#next');
    if (!label) { b.classList.add('is-off'); b.disabled = true; b.textContent = ''; return; }
    b.textContent = label; b.disabled = false; b.classList.remove('is-off');
    onTap(b, fn);
  }

  /* ---------- moving between the home screen and the games ---------- */
  const games = [];
  let current = null, relayout = null;
  function clearStage() {
    hint.stop(); letGo(); relayout = null; next(null);
    document.querySelectorAll('.confetti').forEach((c) => c.remove());
    const s = $('#stage'); s.textContent = ''; s.className = '';
    pause(350);
    return s;
  }
  function open(game) {
    current = game;
    $('#bar').hidden = false;
    document.body.dataset.at = game.id;
    game.start(clearStage());
    keepAwake();
  }
  function home() {
    current = null;
    $('#bar').hidden = true;
    document.body.dataset.at = 'home';
    G.drawHome(clearStage());
  }
  /* If anything ever goes wrong, quietly return to the games. */
  let failedAt = 0;
  function recover(err) {
    if (window.console) console.error(err);
    if (Date.now() - failedAt < 1500) return;
    failedAt = Date.now();
    /* Forget whatever was saved for this game: it may be what went wrong.
       Not when the iPad was only short of memory (err.keep). */
    if (current && !(err && err.keep)) ['play.', 'smooth.', 'done.', 'theme.', 'deck.', 'level.'].forEach((k) => store.del(k + current.id));
    home();
  }
  window.addEventListener('error', (e) => { if (e.error) recover(e.error); });

  let rz;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (relayout) relayout(); hint.restart(); }, 120); });

  /* Finished: always the same calm ending in the same place. */
  function finish(text, label, again, big) {
    if (big) sound.win(); else sound.done();
    say(text); pause(500);
    next(label, () => { sound.tap(); again(); });
    hint.set(() => $('#next'));
  }

  /* A win worth a fuss: a fanfare and a burst of confetti. */
  function win(text, label, again) {
    finish(text, label, again, true);
    if (calm.matches) return;
    const c = el('canvas', 'confetti'), x = c.getContext && c.getContext('2d');
    if (!x) return;
    c.width = innerWidth; c.height = innerHeight; c.setAttribute('aria-hidden', 'true'); document.body.append(c);
    const colours = ['#e0a21b', '#2d68ad', '#b03a4e', '#1f5244', '#e8924a', '#8d74b5'];
    const bits = Array.from({ length: 130 }, (_, i) => ({ x: i % 2 ? 0 : c.width, y: c.height * 0.75, dx: (i % 2 ? 1 : -1) * (0.15 + Math.random() * 0.75) * c.width, dy: -(0.75 + Math.random() * 0.75) * c.height, w: 9 + Math.random() * 9, a: Math.random() * 6, da: Math.random() * 10 - 5, c: colours[i % 6] }));
    const from = performance.now();
    (function draw() {
      const t = (performance.now() - from) / 1000;
      if (t > 3.2 || !c.isConnected) { c.remove(); return; }
      x.clearRect(0, 0, c.width, c.height); x.globalAlpha = Math.min(1, (3.2 - t) * 1.6);
      bits.forEach((b) => { x.save(); x.translate(b.x + b.dx * (1 - Math.exp(-1.5 * t)) / 1.1, b.y + b.dy * t + 0.62 * c.height * t * t); x.rotate(b.a + b.da * t); x.fillStyle = b.c; x.fillRect(-b.w / 2, -b.w / 3, b.w, b.w * 0.66 * Math.abs(Math.cos(b.a + 5 * t))); x.restore(); });
      requestAnimationFrame(draw);
    })();
  }

  /* A row of buttons beside or below a game: [[label, what it does], ...] */
  function tools(list) {
    const box = el('div', 'tools');
    list.forEach(([label, fn]) => { const b = el('button', 'btn btn-quiet tool', label); onTap(b, fn); box.append(b); });
    return box;
  }
  /* A board with a panel beside it, or below it when the iPad is upright.
     size(w, h, side) is told how much room the board has. */
  function table(stage, board, panel, room, size) {
    const wrap = el('div', 'table'); wrap.append(board, panel);
    stage.className = 'centre'; stage.append(wrap);
    G.onLayout(() => {
      const w = stage.clientWidth, h = stage.clientHeight, side = w > h * 1.05;
      wrap.classList.toggle('is-side', side); panel.style.width = side ? room[0] + 'px' : '';
      size(side ? w - room[0] - 28 : w, side ? h : h - room[1] - 18, side);
    });
  }

  /* ---------- keep the screen on while playing, but not all night ---------- */
  let lock = null, asking = false, idle;
  function keepAwake() {
    clearTimeout(idle);
    idle = setTimeout(() => { if (lock) { lock.release().catch(() => {}); lock = null; } }, 6 * 60000);
    if (lock || asking || !navigator.wakeLock || document.hidden) return;
    asking = true;
    navigator.wakeLock.request('screen').then((l) => { lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); }).catch(() => {}).then(() => { asking = false; });
  }
  document.addEventListener('pointerup', keepAwake);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { letGo(); return; }
    if (current) keepAwake(); else home();
  });

  return {
    $, el, within, rand, shuffle, store, deal, onTap, onDrag, letGo, pause, sound, hint, say, next, finish, win, tools, table, games, open, home, calm,
    onLayout(fn) { relayout = fn; fn(); }, drawings: window.DRAWINGS
  };
})();
