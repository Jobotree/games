/* Finish the Saying: tap the words that belong. */
G.games.push({
  id: 'sayings', quiet: true, name: 'Finish the Saying',
  start(stage) {
    const game = this, all = CONTENT.sayings, ROUND = 8;
    let s = G.store.get('play.sayings', null);
    if (!s || !Array.isArray(s.ids) || new Set(s.ids).size !== ROUND || s.ids.length !== ROUND || !G.within(s.n, ROUND + 1) || !s.ids.every((i) => G.within(i, all.length))) {
      s = { ids: G.deal('sayings', all.map((_, i) => i), ROUND), n: 0 };
    }
    const round = G.quietRound(stage, game, s, ['smooth.sayings']);
    round.style.textContent += `
      .dots i { align-self: center; margin: 6px; }
      .dots i.is-done { background: none; border: 0; width: 28px; height: 28px; margin: 0; }
      .sampler li { display: flex; align-items: center; gap: .5em; text-align: left; }
      .sampler svg { width: 1.2em; flex: none; }
      @media (max-width: 700px) { .sampler { font-size: 18px; padding: 20px; } }
      @media (max-width: 700px) and (max-height: 800px) {
        .saying { margin-bottom: 16px; font-size: 30px; }
        #stage .choice { min-height: 70px; }
      }
    `;
    /* The same little embroidery marks the answer and its line in the sampler. */
    function flower(i) {
      const ink = ['#ad4056', '#2d68ad', '#81569b', '#a35918'][i % 4], petals = i < 4 ? 6 : 8;
      return `<svg viewBox="0 0 40 40" aria-hidden="true">${Array.from({ length: petals }, (_, k) =>
        `<g transform="rotate(${360 * k / petals} 20 20)"><ellipse cx="20" cy="9" rx="5" ry="8" fill="${ink}"/><path d="M20 5V14" stroke="#fffdf8" stroke-width="1.8" stroke-dasharray="3 2"/></g>`).join('')}
        <circle cx="20" cy="20" r="5" fill="#f4cf5e" stroke="#744d0a" stroke-width="1.5"/></svg>`;
    }
    stage.className = 'centre column';
    if (s.n === ROUND) {
      const list = G.el('ul', 'sampler');
      s.ids.forEach((id, i) => {
        const li = G.el('li', '', flower(i)), text = G.el('span'), b = G.el('b');
        b.textContent = all[id][1]; text.append(all[id][0] + ' ', b);
        li.append(text); list.append(li);
      });
      stage.append(list);
      G.say('All eight sayings.'); round.next('Play again');
      return;
    }
    const [start, end, w1, w2] = all[s.ids[s.n]];
    const card = G.el('p', 'saying'), gap = G.el('span', 'gap');
    gap.innerHTML = '&nbsp;'; gap.setAttribute('aria-label', 'missing words');
    card.append(start + ' ', gap);
    const row = G.el('div', 'choices'), dots = G.el('div', 'dots');
    dots.setAttribute('aria-hidden', 'true');
    s.ids.forEach((_, i) => dots.append(G.el('i', i < s.n ? 'is-done' : i === s.n ? 'is-now' : '', i < s.n ? flower(i) : '')));
    stage.append(card, row, dots);
    if (s.filled) { filled(); return; }

    const options = [end, w1, w2];
    if (!Array.isArray(s.order) || !s.order.includes(0) || s.order.length < 2 || new Set(s.order).size !== s.order.length || !s.order.every((i) => G.within(i, 3))) {
      s.order = G.shuffle(G.store.count('smooth.sayings') >= 12 ? [0, 1, 2] : [0, 1 + G.rand(2)]);
      s.tried = [];
    }
    if (!Array.isArray(s.tried)) s.tried = [];
    let right;
    s.order.forEach((i) => {
      const b = G.el('button', 'choice'); b.textContent = options[i];
      if (!i) right = b;
      else if (s.tried.includes(i)) b.setAttribute('aria-disabled', 'true');
      G.onTap(b, () => choose(i, b));
      G.onDrag(b, {
        move() {}, cancel() {},
        end(x, y) {
          if (!card.contains(document.elementFromPoint(x, y))) return false;
          choose(i, b);
        }
      });
      row.append(b);
    });
    round.save(); prompt(); G.hint.set(() => right);
    function prompt() {
      G.say(!s.tried.length ? 'Tap the words that finish the saying.' :
        s.order.length > 2 ? 'Try the other words to finish it.' : 'Try the other one to finish it.');
    }
    function choose(i, b) {
      round.remember(); G.sound.tap();
      if (i) {
        s.tried.push(i); b.setAttribute('aria-disabled', 'true');
        round.save(); prompt(); G.hint.now(); return;
      }
      const smooth = G.store.count('smooth.sayings');
      G.store.set('smooth.sayings', s.tried.length ? Math.max(0, smooth - 3) : Math.min(16, smooth + (s.hints < 3 ? 1 : 0)));
      s.filled = true;
      round.save(); G.pause(350); filled();
      const bloom = dots.children[s.n];
      if (!G.calm.matches && bloom.animate) bloom.animate([{ opacity: 0 }, { opacity: 1 }], 280);
    }
    function filled() {
      gap.removeAttribute('aria-label'); gap.className = 'gap is-filled'; gap.textContent = end;
      const go = G.el('button', 'choice is-next', 'Next');
      row.textContent = ''; row.append(go);
      dots.children[s.n].className = 'is-done';
      dots.children[s.n].innerHTML = flower(s.n);
      G.say('Tap Next when you’re ready.');
      G.onTap(go, () => {
        round.remember();
        s.n++; s.filled = false; s.order = null; s.tried = [];
        round.save(); G.sound.tap(); G.open(game);
      });
      G.hint.set(() => go);
    }
  }
});
