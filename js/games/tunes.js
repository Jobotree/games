/* Play a Tune: tap the lit chime and the next note of a well-loved song plays. */
G.games.push({
  id: 'tunes', quiet: true, name: 'Play a Tune',
  start(stage) {
    const game = this, songs = CONTENT.tunes, month = new Date().getMonth();
    let s = G.store.get('play.tunes', null);
    const ok = s && G.within(s.song, songs.length) && G.within(s.line, songs[s.song].lines.length) && G.within(s.at, songs[s.song].lines[s.line].length);
    if (!ok) s = { song: G.deal('tunes', songs.map((_, i) => i).filter((i) => !songs[i].winter || month === 11), 1)[0], line: 0, at: 0 };
    const song = songs[s.song];
    const first = (n) => (Array.isArray(n) ? n[0] : n);
    const notes = [...new Set(song.lines.flat().map((x) => first(x[1])))].sort((a, b) => a - b);

    stage.className = 'tunes';
    const words = G.el('p', 'words');
    const row = G.el('div', 'chimes');
    const bars = new Map();
    notes.forEach((n, i) => {
      const b = G.el('button', 'chime', '<i></i>');
      b.style.setProperty('--h', 100 - i * (38 / Math.max(1, notes.length - 1)) + '%');
      b.setAttribute('aria-label', 'Chime ' + (i + 1));
      G.onTap(b, () => tap(n)); bars.set(n, b); row.append(b);
    });
    stage.append(words, row);
    G.say('Tap the gold chime.');

    function drawWords() {
      words.textContent = '';
      let word = null;
      song.lines[s.line].forEach(([text], i) => {
        if (!word) { word = G.el('span', 'word'); words.append(word); }
        const part = G.el('span', i < s.at ? 'is-sung' : i === s.at ? 'is-next' : '');
        const joins = text.endsWith('-');
        part.textContent = joins ? text.slice(0, -1) : text;
        word.append(part);
        if (!joins) { word = null; words.append(' '); }
      });
    }
    const now = () => song.lines[s.line][s.at];
    let over = false;
    function light() {
      bars.forEach((b, n) => { b.classList.remove('is-lit'); b.setAttribute('aria-label', 'Chime ' + (notes.indexOf(n) + 1)); });
      if (over) return;
      const b = bars.get(first(now()[1]));
      void b.offsetWidth; /* so a repeated note visibly lights again */
      b.classList.add('is-lit'); b.setAttribute('aria-label', 'Gold chime, tap here');
    }
    function tap(n) {
      const [, note, beats] = over ? [] : now();
      const b = bars.get(n);
      b.classList.remove('is-struck'); void b.offsetWidth; b.classList.add('is-struck');
      if (over || n !== first(note)) { G.sound.note(60 + n, 0.9, 0.12); return; }
      (Array.isArray(note) ? note : [note]).forEach((x, k) => G.sound.note(60 + x, Math.min(2.4, 0.9 + beats * 0.3), 0.3, k * 0.32));
      s.at++;
      if (s.at >= song.lines[s.line].length) { s.at = 0; s.line++; }
      if (s.line >= song.lines.length) {
        over = true; G.store.del('play.tunes'); light();
        [...words.querySelectorAll('.is-next')].forEach((x) => { x.className = 'is-sung'; });
        setTimeout(() => {
          if (!words.isConnected) return;
          words.textContent = song.name;
          G.finish('Now listen to your tune.', 'Another tune', () => G.open(game));
          G.hint.set(null); /* no nudging her onwards while it plays */
          setTimeout(() => playBack(song.lines.flat(), 0), 1700);
        }, 1300);
        return;
      }
      G.store.set('play.tunes', s);
      drawWords(); light();
    }
    /* The whole song, at its proper speed, with the chimes moving. Stops if she leaves. */
    function playBack(all, i) {
      if (!row.isConnected) return;
      if (i >= all.length) { G.say('That was a fine tune.'); G.hint.set(() => G.$('#next')); return; }
      if (document.hidden) { setTimeout(() => playBack(all, i), 500); return; } /* wait until she is back */
      const [, note, beats] = all[i], ns = [].concat(note), step = (song.beat || 400) / 1000;
      ns.forEach((x, k) => G.sound.note(60 + x, Math.min(2.2, 0.7 + beats * step), 0.24, k * beats * step / ns.length));
      const b = bars.get(first(note)); b.classList.remove('is-struck'); void b.offsetWidth; b.classList.add('is-struck');
      setTimeout(() => playBack(all, i + 1), beats * step * 1000);
    }
    drawWords(); light();
    G.hint.set(() => (over ? G.$('#next') : bars.get(first(now()[1]))));
  }
});
