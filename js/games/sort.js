/* Sorting: one picture at a time; tap the side it belongs on. */
G.games.push({
  id: 'sort', quiet: true, name: 'Sorting',
  start(stage) {
    const game = this, items = G.plates, byId = (id) => items.find((p) => p.id === id);
    const THEMES = [
      [['fruit', 'Fruit'], ['flower', 'Flowers']],
      [['kitchen', 'Kitchen'], ['garden', 'Garden']],
      [['tea', 'Tea Table'], ['sewing', 'Sewing Box']]
    ];
    let s = G.store.get('play.sort', null);
    const ok = s && G.within(s.theme, THEMES.length) && Array.isArray(s.ids) && s.ids.length === 10 && new Set(s.ids).size === 10 && G.within(s.n, 10) &&
      s.ids.every((id) => { const p = byId(id); return p && THEMES[s.theme].some(([kind]) => kind === p.kind); });
    if (!ok) {
      const theme = G.store.count('theme.sort') % THEMES.length;
      G.store.set('theme.sort', theme + 1);
      const pick = ([kind]) => G.deal('sort.' + kind, items.filter((p) => p.kind === kind).map((p) => p.id), 5);
      s = { theme, ids: G.shuffle([...pick(THEMES[theme][0]), ...pick(THEMES[theme][1])]), n: 0 };
    }
    const SIDES = THEMES[s.theme];
    stage.className = 'sort';
    const middle = G.el('div', 'plate-space');
    const sides = SIDES.map(([kind, name]) => {
      const b = G.el('button', 'side ' + (kind === SIDES[0][0] ? 'one ' : 'two ') + kind, `<span class="side-name">${name}</span><span class="shelf"></span>`);
      b.setAttribute('aria-label', name);
      b.kind = kind; b.shelf = b.querySelector('.shelf');
      return b;
    });
    stage.append(sides[0], middle, sides[1]);
    const thumb = (p) => { const i = G.el('img'); i.src = p.src; i.alt = p.name; return i; };
    const sideOf = (kind) => sides.find((b) => b.kind === kind);
    s.ids.slice(0, s.n).forEach((id) => { const p = byId(id); sideOf(p.kind).shelf.append(thumb(p)); });

    function show() {
      const p = byId(s.ids[s.n]);
      G.store.set('play.sort', s);
      middle.textContent = '';
      const card = G.el('figure', 'plate');
      const cap = G.el('figcaption'); cap.textContent = p.name;
      card.append(thumb(p), cap); middle.append(card);
      G.say(`Which side? Tap ${SIDES[0][1]} or ${SIDES[1][1]}.`);
      sides.forEach((b) => G.onTap(b, () => {
        if (b.kind !== p.kind) { G.sound.tap(); G.say('Try the other side.'); G.hint.now(); return; }
        G.sound.good(); G.pause(420);
        const from = card.getBoundingClientRect(), t = thumb(p);
        b.shelf.append(t);
        const to = t.getBoundingClientRect();
        if (t.animate && !G.calm.matches) {
          t.animate([{ transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px, ${from.top + from.height / 2 - to.top - to.height / 2}px) scale(3)`, opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
        }
        s.n++;
        if (s.n < s.ids.length) { show(); return; }
        G.store.del('play.sort');
        middle.textContent = '';
        stage.classList.add('is-over'); sides.forEach((x) => { x.disabled = true; });
        G.finish('Everything is in its place.', 'Play again', () => G.open(game));
      }));
      G.hint.set(() => sideOf(p.kind));
    }
    show();
  }
});
