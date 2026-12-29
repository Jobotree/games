/* Colouring: a colour is always ready, so the very first tap paints.
   Nothing can be wrong. Every picture is kept as it was left. */
G.games.push({
  id: 'paint', quiet: true, name: 'Colouring',
  start(stage) {
    const game = this, pics = G.drawings.pictures;
    const COLOURS = [['Red', '#c8453f'], ['Pink', '#eba3b0'], ['Orange', '#e8924a'], ['Yellow', '#f4cf5e'], ['Green', '#6fa565'], ['Blue', '#5b94c9'], ['Purple', '#8d74b5'], ['Brown', '#a27750']];
    const n = G.store.count('paint.page') % pics.length, pic = pics[n];
    let fills = G.store.get('paint.' + n, []);
    if (!Array.isArray(fills)) fills = [];
    fills = pic.areas.map((_, i) => (COLOURS.some((c) => c[1] === fills[i]) ? fills[i] : null));
    const ground = pic.ground || 1;
    const whole = () => pic.areas.every((_, i) => fills[i]);
    let colour = COLOURS[0][1], full = whole();

    stage.className = 'paint';
    const page = G.el('div', 'frame page', `<svg viewBox="0 0 800 600"><g class="areas">${pic.areas.join('')}</g><g class="lines">${pic.lines || ''}</g></svg>`);
    const svg = page.firstChild, areas = [...svg.querySelector('.areas').children];
    areas.forEach((a, i) => { a.style.fill = fills[i] || (i === 0 ? '#e4eef3' : i < ground ? '#f3ead7' : '#fffdf8'); });
    /* Each part can also be reached with VoiceOver or a keyboard. */
    areas.forEach((a, i) => {
      a.setAttribute('role', 'button'); a.setAttribute('tabindex', '0'); a.setAttribute('aria-label', `${pic.name}, part ${i + 1}`);
      a.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); G.sound.wake(); fill(i); G.hint.restart(); } });
    });
    const pots = G.el('div', 'pots');
    COLOURS.forEach(([name, value], i) => {
      const b = G.el('button', 'pot', '<i></i>');
      b.firstChild.style.background = value; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', String(i === 0));
      G.onTap(b, () => {
        colour = value; G.sound.tap();
        [...pots.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      });
      pots.append(b);
    });
    stage.append(page, pots);
    G.say(full ? 'A lovely picture.' : 'Pick a colour, then tap the picture.');

    G.onLayout(() => {
      const w = stage.clientWidth, h = stage.clientHeight, side = w > h * 1.05;
      stage.classList.toggle('is-side', side);
      const pw = side ? Math.min(w - 250, (h - 16) * 4 / 3) : Math.min(w - 16, (h - 230) * 4 / 3);
      page.style.width = Math.floor(pw) + 'px'; page.style.height = Math.floor(pw * 0.75) + 'px';
    });

    G.onTap(page, (e) => {
      fill(e.type === 'click' && areas.includes(e.target) ? areas.indexOf(e.target) : areaAt(e.clientX, e.clientY));
    });
    function fill(i) {
      if (i < 0) return;
      areas[i].style.fill = fills[i] = colour;
      G.store.set('paint.' + n, fills);
      G.sound.note([60, 62, 64, 67, 69, 72][i % 6], 0.7, 0.16);
      if (!full && whole()) {
        full = true;
        G.sound.done(); G.say('A lovely picture.');
      }
      offer();
    }
    /* A near miss on something small colours the small thing, not the wall behind it. */
    function areaAt(x, y) {
      const under = (X, Y) => areas.indexOf(document.elementsFromPoint(X, Y).find((n) => areas.includes(n)));
      const size = (i) => { const r = areas[i].getBoundingClientRect(); return Math.min(r.width, r.height); };
      const hit = under(x, y), k = Math.min(1, page.clientWidth / 760);
      if (hit >= ground) return hit;
      for (const far of [10, 18]) for (let a = 0; a < 8; a++) {
        const i = under(x + Math.cos(a * Math.PI / 4) * far * k, y + Math.sin(a * Math.PI / 4) * far * k);
        if (i >= 0 && size(i) < 64 * k) return i;
      }
      return hit;
    }
    function offer() {
      if (fills.filter(Boolean).length < pic.areas.length * 0.7 || !G.$('#next').disabled) return;
      G.next('New picture', () => {
        const to = (n + 1) % pics.length, old = G.store.get('paint.' + to, []);
        /* A finished picture is cleared only when it comes round again. */
        if (Array.isArray(old) && pics[to].areas.every((_, i) => old[i])) G.store.del('paint.' + to);
        G.store.set('paint.page', to); G.sound.tap(); G.open(game);
      });
    }
    offer();
    G.hint.set(() => (full ? G.$('#next') : areas.find((_, i) => i >= ground && !fills[i]) || areas.find((_, i) => !fills[i])));
  }
});
