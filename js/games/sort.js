/* Sorting: one picture at a time. Tap its shelf or slide it there. */
G.games.push({
  id: 'sort', quiet: true, name: 'Sorting',
  start(stage) {
    const game = this, items = G.plates, byId = (id) => items.find((p) => p.id === id);
    const THEMES = [
      [['fruit', 'Fruit', 'leaf'], ['flower', 'Flowers', 'flower']],
      [['kitchen', 'Kitchen', 'heart'], ['garden', 'Garden', 'sun']],
      [['tea', 'Tea Table', 'star'], ['sewing', 'Sewing Box', 'heart']]
    ];
    let s = G.store.get('play.sort', null);
    const ok = s && G.within(s.theme, THEMES.length) && Array.isArray(s.ids) && s.ids.length === 10 && new Set(s.ids).size === 10 && G.within(s.n, 11) &&
      THEMES[s.theme].every(([kind]) => s.ids.filter((id) => byId(id)?.kind === kind).length === 5);
    if (!ok) {
      const theme = G.store.count('theme.sort') % THEMES.length;
      G.store.set('theme.sort', theme + 1);
      const pick = ([kind]) => G.deal('sort.' + kind, items.filter((p) => p.kind === kind).map((p) => p.id), 5);
      s = { theme, ids: G.shuffle([...pick(THEMES[theme][0]), ...pick(THEMES[theme][1])]), n: 0 };
    }
    const SIDES = THEMES[s.theme];
    stage.className = 'sort';
    const round = G.quietRound(stage, game, s, ['theme.sort']);
    round.style.textContent += `
      .shelf { width: 100%; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr)); }
      .recess { background: #f6f0e4; box-shadow: inset 0 2px 5px #cfc2aa; border-radius: 18px; min-height: 0; }
      .shelf svg { width: 100%; height: 100%; max-height: 120px; align-self: center; }
      @media (max-width: 700px) {
        #stage.sort { gap: 16px; }
        .side-name { padding: 10px 4px; margin-bottom: 8px; font-size: 24px; }
        .shelf { padding: 0 8px; }
        .plate img { max-height: 22vh; }
        .plate figcaption { font-size: 28px; }
      }`;
    const middle = G.el('div', 'plate-space');
    const sides = SIDES.map(([kind, name, motif], i) => {
      const b = G.el('button', 'side ' + (i ? 'two ' : 'one ') + kind, `<span class="side-name">${name}</span><span class="shelf"></span>`);
      b.setAttribute('aria-label', name);
      b.kind = kind; b.shelf = b.querySelector('.shelf');
      for (let j = 0; j < 5; j++) b.shelf.append(G.el('span', 'recess'));
      /* A folded cloth, embroidered to match the shelf. */
      b.shelf.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 120 110" aria-hidden="true" style="visibility:hidden">
        <g transform="rotate(-9 60 55)"><path d="M12 15H108V95H12Z" fill="${i ? '#f5d7d5' : '#fbe6b0'}" stroke="#96785a" stroke-width="2"/>
        <path d="M19 22H101V88H19Z" fill="none" stroke="#96785a" stroke-width="2" stroke-dasharray="5 4"/>
        <path d="M12 65L42 95H12Z" fill="#fffdf8" stroke="#96785a" stroke-width="2"/>
        <g transform="translate(26 19) scale(.68)" fill="${i ? '#a3354b' : '#1f5244'}">${G.drawings.symbols[motif]}</g></g></svg>`);
      return b;
    });
    stage.append(sides[0], middle, sides[1]);
    const thumb = (p) => { const i = G.el('img'); i.src = p.src; i.alt = p.name; return i; };
    const sideOf = (kind) => sides.find((b) => b.kind === kind);
    function place(p, fresh) {
      const shelf = sideOf(p.kind).shelf, slot = shelf.querySelector('.recess:empty'), t = thumb(p);
      slot.append(t);
      if (fresh) t.classList.add('just-set');
      if (!shelf.querySelector('.recess:empty')) {
        const cloth = shelf.lastElementChild;
        cloth.style.visibility = 'visible';
        if (fresh) cloth.classList.add('just-set');
      }
    }
    s.ids.slice(0, s.n).forEach((id) => place(byId(id), false));

    function show() {
      round.save(); middle.textContent = '';
      if (s.n === s.ids.length) {
        stage.classList.add('is-over'); sides.forEach((x) => { x.disabled = true; });
        G.say('Everything is in its place.'); round.next('Play again');
        return;
      }
      const p = byId(s.ids[s.n]);
      const card = G.el('figure', 'plate');
      const cap = G.el('figcaption'); cap.textContent = p.name;
      card.append(thumb(p), cap); middle.append(card);
      function choose(b) {
        round.remember(); G.sound.tap();
        if (b.kind !== p.kind) {
          s.retry = true; round.save(); G.say('Try the other side.'); G.hint.now(); return;
        }
        place(p, true); s.n++; s.retry = false; G.pause(350); show();
      }
      G.say(s.retry ? 'Try the other side.' : `Tap ${SIDES[0][1]} or ${SIDES[1][1]}.`);
      sides.forEach((b) => G.onTap(b, () => choose(b)));
      G.onTap(card, G.hint.now);
      G.onDrag(card, {
        move() {}, cancel() {},
        end(x, y) {
          const side = sides.find((b) => b.contains(document.elementFromPoint(x, y)));
          if (!side) return false;
          choose(side);
        }
      });
      G.hint.set(() => sideOf(p.kind));
      if (s.retry) G.hint.now();
    }
    show();
  }
});
