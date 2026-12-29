/* Finish the Saying: tap the words that belong. */
G.games.push({
  id: 'sayings', quiet: true, name: 'Finish the Saying',
  start(stage) {
    const game = this, all = CONTENT.sayings, ROUND = 8;
    let s = G.store.get('play.sayings', null);
    if (!s || !Array.isArray(s.ids) || new Set(s.ids).size !== ROUND || s.ids.length !== ROUND || !G.within(s.n, ROUND) || !s.ids.every((i) => G.within(i, all.length))) {
      s = { ids: G.deal('sayings', all.map((_, i) => i), ROUND), n: 0 };
    }
    /* Two choices to begin with; a third appears only once things are going smoothly. */
    const choices = () => (G.store.count('smooth.sayings') >= 12 ? 3 : 2);

    function show() {
      const [start, end, w1, w2] = all[s.ids[s.n]];
      G.store.set('play.sayings', s);
      stage.textContent = ''; stage.className = 'centre column';
      G.say('Tap the words that finish the saying.');
      const card = G.el('p', 'saying');
      const gap = G.el('span', 'gap');
      gap.innerHTML = '&nbsp;'; gap.setAttribute('aria-label', 'missing words');
      card.append(start + ' ', gap);
      const row = G.el('div', 'choices');
      const wrong = G.shuffle([w1, w2]).slice(0, choices() - 1);
      let missed = false, right;
      G.shuffle([end, ...wrong]).forEach((text) => {
        const b = G.el('button', 'choice'); b.textContent = text;
        if (text === end) right = b;
        G.onTap(b, () => (text === end ? correct() : other(b)));
        row.append(b);
      });
      const dots = G.el('div', 'dots');
      dots.setAttribute('aria-hidden', 'true');
      s.ids.forEach((_, i) => dots.append(G.el('i', i < s.n ? 'is-done' : i === s.n ? 'is-now' : '')));
      stage.append(card, row, dots);
      G.hint.set(() => right);

      function other(b) {
        missed = true; G.sound.tap();
        b.setAttribute('aria-disabled', 'true');
        G.say(choices() > 2 ? 'Try the other words to finish it.' : 'Try the other one to finish it.');
      }
      function correct() {
        G.store.set('smooth.sayings', missed ? Math.max(0, G.store.count('smooth.sayings') - 3) : Math.min(16, G.store.count('smooth.sayings') + 1));
        G.sound.good(); G.pause(700);
        gap.removeAttribute('aria-label'); gap.className = 'gap is-filled'; gap.textContent = end;
        /* Next appears right where she was tapping, and waits for her. */
        const go = G.el('button', 'choice is-next'); go.textContent = 'Next';
        row.textContent = ''; row.append(go);
        dots.children[s.n].className = 'is-done';
        s.n++;
        const last = s.n >= s.ids.length;
        if (last) G.store.del('play.sayings'); else G.store.set('play.sayings', s);
        G.say('That’s the one.');
        G.onTap(go, () => { G.sound.tap(); G.pause(350); if (last) ending(); else show(); });
        G.hint.set(() => go);
      }
    }
    function ending() {
      stage.textContent = ''; stage.className = 'centre';
      const list = G.el('ul', 'sampler');
      s.ids.forEach((i) => { const li = G.el('li'); const b = G.el('b'); b.textContent = all[i][1]; li.append(all[i][0] + ' ', b); list.append(li); });
      stage.append(list);
      G.finish('You finished all eight.', 'Play again', () => G.open(game));
    }
    show();
  }
});
