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
    const round = G.quietRound(stage, game, s);
    round.style.textContent += `
      .chime.is-lit i, .chime.is-playing i { display: block; width: 90%; max-width: 72px; }
      .chime.is-playing { background: var(--gold-soft); }
      .chime i svg { width: 100%; }
      @media (min-width: 701px) and (max-width: 850px) { .chimes { gap: 8px; } }
    `;
    const words = G.el('p', 'words');
    const row = G.el('div', 'chimes');
    const bars = new Map();
    notes.forEach((n, i) => {
      const b = G.el('button', 'chime', `<i><svg viewBox="0 0 100 100" fill="var(--ink)" aria-hidden="true">${G.drawings.symbols.star}</svg></i>`);
      b.style.setProperty('--h', 100 - i * (38 / Math.max(1, notes.length - 1)) + '%');
      b.setAttribute('aria-label', 'Chime ' + (i + 1));
      G.onTap(b, () => tap(n));
      G.onDrag(b, {
        move() {}, cancel() {},
        end(x, y) {
          const target = document.elementFromPoint(x, y);
          for (const [key, bar] of bars) if (bar.contains(target)) { tap(key); return; }
          return false;
        }
      });
      bars.set(n, b); row.append(b);
    });
    stage.append(words, row);
    G.say('Tap the chime with the star.');

    function drawWords() {
      words.textContent = '';
      let word = null;
      song.lines[s.line].forEach(([text], i) => {
        if (!word) { word = G.el('span', 'word'); words.append(word); }
        const part = G.el('span', (s.over && !s.playing) || i < s.at ? 'is-sung' : i === s.at ? 'is-next' : '');
        const joins = text.endsWith('-');
        part.textContent = joins ? text.slice(0, -1) : text;
        word.append(part);
        if (!joins) { word = null; words.append(' '); }
      });
    }
    const now = () => song.lines[s.line][s.at];
    function light() {
      bars.forEach((b, n) => { b.classList.remove('is-lit', 'is-playing'); b.setAttribute('aria-label', 'Chime ' + (notes.indexOf(n) + 1)); });
      if (s.over && !s.playing) return;
      const b = bars.get(first(now()[1]));
      if (s.over) { b.classList.add('is-playing'); return; }
      void b.offsetWidth; /* so a repeated note visibly lights again */
      b.classList.add('is-lit'); b.setAttribute('aria-label', 'Chime with a star, tap here');
    }
    function tap(n) {
      if (s.playing) return;
      const [, note, beats] = now();
      const b = bars.get(n);
      b.classList.remove('is-struck'); void b.offsetWidth; b.classList.add('is-struck');
      if (s.over || n !== first(note)) { G.sound.note(60 + n, 0.9, 0.12); return; }
      round.remember();
      (Array.isArray(note) ? note : [note]).forEach((x, k) => G.sound.note(60 + x, Math.min(2.4, 0.9 + beats * 0.3), 0.3, k * 0.32));
      if (!advance()) {
        s.over = true;
        G.pause(350); ending(); listen(true);
      } else {
        round.save(); drawWords(); light();
      }
    }
    function advance() {
      if (s.at + 1 < song.lines[s.line].length) s.at++;
      else if (s.line + 1 < song.lines.length) { s.at = 0; s.line++; }
      else return false;
      return true;
    }
    const replay = G.el('button', 'btn btn-quiet listen', 'Listen again');
    G.onTap(replay, () => listen(true));
    function ending() {
      round.next('Another tune');
      round.style.textContent += `
        .quiet-tools { left: auto; top: max(22px, env(safe-area-inset-top)); bottom: auto; right: max(24px, env(safe-area-inset-right)); }
        .quiet-tools .tool { min-width: 94px; padding: 0 8px; }
        #next, .listen { position: fixed; bottom: max(24px, env(safe-area-inset-bottom)); width: min(220px, 44vw); min-width: 0; }
        #next { left: calc(50% + 8px); }
        .listen { right: calc(50% + 8px); }
        @media (max-width: 500px) {
          .quiet-tools { right: 14px; gap: 6px; }
          .quiet-tools .tool { min-width: 72px; }
          #next, .listen { padding: 0 4px; }
        }`;
      stage.append(replay);
    }
    function listen(fromStart) {
      G.hint.stop(); round.tools.firstChild.disabled = true;
      replay.hidden = true; G.say('Now listen to your tune.');
      if (fromStart) { s.line = 0; s.at = 0; }
      s.playing = true;
      round.save(); drawWords(); light();
      setTimeout(playBack, fromStart ? 1000 : 250);
    }
    /* Reuse the saved line and syllable so playback can resume after leaving. */
    function playBack() {
      if (!row.isConnected) return;
      if (document.hidden) { setTimeout(playBack, 500); return; }
      round.save(); drawWords(); light();
      const [, note, beats] = now(), ns = [].concat(note), step = (song.beat || 400) / 1000;
      ns.forEach((x, k) => G.sound.note(60 + x, Math.min(2.2, 0.7 + beats * step), 0.24, k * beats * step / ns.length));
      const b = bars.get(first(note)); b.classList.remove('is-struck'); void b.offsetWidth; b.classList.add('is-struck');
      setTimeout(() => {
        if (!row.isConnected) return;
        if (advance()) playBack(); else listened();
      }, beats * step * 1000);
    }
    function listened() {
      s.playing = false;
      round.save(); light(); drawWords();
      G.say(song.name);
      replay.hidden = false; round.tools.firstChild.disabled = false;
      G.hint.set(() => replay);
    }
    if (s.over) {
      ending();
      if (s.playing) listen(false); else listened();
    } else {
      drawWords(); light();
      G.hint.set(() => bars.get(first(now()[1])));
    }
  }
});
