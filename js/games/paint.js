/* Colouring: a colour is always ready, so the very first tap paints.
   Nothing can be wrong. Every picture is kept as it was left. */
G.games.push({
  id: 'paint', quiet: true, name: 'Colouring',
  start(stage) {
    const game = this, pics = G.drawings.pictures;
    const COLOURS = [['Red', '#c8453f'], ['Pink', '#eba3b0'], ['Orange', '#e8924a'], ['Yellow', '#f4cf5e'], ['Green', '#6fa565'], ['Blue', '#5b94c9'], ['Purple', '#8d74b5'], ['Brown', '#a27750']];
    const n = G.store.count('paint.page') % pics.length, pic = pics[n];
    let s = G.store.get('play.paint', null);
    if (!s || s.page !== n || !Array.isArray(s.fills)) s = { page: n, fills: G.store.get('paint.' + n, []), pot: 0 };
    let fills = s.fills;
    if (!Array.isArray(fills)) fills = [];
    fills = pic.areas.map((_, i) => (COLOURS.some((c) => c[1] === fills[i]) ? fills[i] : null));
    const ground = pic.ground || 1;
    const whole = () => pic.areas.every((_, i) => fills[i]);
    s.fills = fills;
    if (!G.within(s.pot, COLOURS.length)) s.pot = 0;
    const round = G.quietRound(stage, game, s, ['paint.page']);
    round.style.textContent += `
      .areas > * { transition: none; }
      .pot svg { width: 100%; height: 100%; }
      .page.is-whole { box-shadow: 0 0 0 4px var(--gold), 0 0 0 9px var(--green), var(--shade); }
      @media (max-height: 800px) and (orientation: portrait) {
        #stage.paint { gap: 18px; }
        .pots { grid-template-columns: repeat(4, 72px); gap: 14px; }
        .pot { height: 72px; }
      }`;
    G.store.set('paint.' + n, fills);

    stage.className = 'paint';
    const page = G.el('div', 'frame page', `<svg viewBox="0 0 800 600"><defs></defs><g class="areas">${pic.areas.join('')}</g><g class="lines">${pic.lines || ''}</g></svg>`);
    const svg = page.firstChild, areas = [...svg.querySelector('.areas').children];
    areas.forEach((a, i) => { a.style.fill = fills[i] || (i === 0 ? '#e4eef3' : i < ground ? '#f3ead7' : '#fffdf8'); });
    /* Each part can also be reached with VoiceOver or a keyboard. */
    areas.forEach((a, i) => {
      a.setAttribute('role', 'button'); a.setAttribute('tabindex', '0'); a.setAttribute('aria-label', `${pic.name}, part ${i + 1}`);
      a.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); G.sound.wake(); fill(i); G.hint.restart(); } });
    });
    const pots = G.el('div', 'pots');
    const marks = ['heart', 'flower', 'sun', 'star', 'leaf', 'moon', 'diamond', 'ring'];
    const symbols = { ...G.drawings.symbols, diamond: G.drawings.suits[3], ring: '<circle cx="50" cy="50" r="26" fill="none" stroke="currentColor" stroke-width="10"/>' };
    function select(i) {
      s.pot = i;
      [...pots.children].forEach((x, j) => x.setAttribute('aria-pressed', String(i === j)));
    }
    COLOURS.forEach(([name, value], i) => {
      const ink = [0, 6, 7].includes(i) ? '#fffdf8' : '#2a2833';
      const b = G.el('button', 'pot', `<i><svg viewBox="0 0 100 100" fill="${ink}" color="${ink}" aria-hidden="true">${symbols[marks[i]]}</svg></i>`);
      b.firstChild.style.background = value; b.setAttribute('aria-label', name + ', ' + marks[i]); b.setAttribute('aria-pressed', String(i === s.pot));
      G.onTap(b, () => {
        select(i); round.save(); G.sound.tap();
      });
      G.onDrag(b, {
        move() {}, cancel() {},
        end(x, y) {
          const area = areaAt(x, y);
          if (area < 0) return false;
          fill(area, x, y, i);
        }
      });
      pots.append(b);
    });
    stage.append(page, pots);
    G.say(whole() ? 'A lovely picture.' : 'Tap a colour. Then tap the picture.');

    G.onLayout(() => {
      const w = stage.clientWidth, h = stage.clientHeight, side = w > h * 1.05;
      stage.classList.toggle('is-side', side);
      const pw = side ? Math.min(w - 266, (h - 24) * 4 / 3) : Math.min(w - 24, (h - pots.offsetHeight - 48) * 4 / 3);
      page.style.width = Math.floor(pw) + 'px'; page.style.height = Math.floor(pw * 0.75) + 'px';
    });

    G.onTap(page, (e) => {
      if (e.type === 'click' && areas.includes(e.target)) fill(areas.indexOf(e.target));
      else fill(areaAt(e.clientX, e.clientY), e.clientX, e.clientY);
    });
    G.onDrag(page, {
      move() {}, cancel() {},
      end(x, y) { fill(areaAt(x, y), x, y); }
    });
    /* A gradient in the region's own coordinates also works for rotated
       petals. The shape itself clips the moving edge, even under overlaps. */
    function spread(a, x, y, before, colour) {
      a.style.fill = colour;
      if (G.calm.matches || colour === before) return;
      const box = a.getBBox(), point = svg.createSVGPoint();
      if (x != null) { point.x = x; point.y = y; }
      const p = x == null ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : point.matrixTransform(a.getScreenCTM().inverse());
      const radius = Math.hypot(box.width / 2 + Math.abs(p.x - box.x - box.width / 2), box.height / 2 + Math.abs(p.y - box.y - box.height / 2)) / .88;
      const defs = svg.querySelector('defs'), id = 'wash-' + areas.indexOf(a);
      const old = defs.querySelector('#' + id);
      if (old) old.remove();
      defs.insertAdjacentHTML('beforeend', `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${p.x}" cy="${p.y}" r="1">
        <stop offset=".88" stop-color="${colour}"/><stop offset="1" stop-color="${before}"/>
        <animate attributeName="r" from="1" to="${radius}" begin="indefinite" dur=".28s" fill="freeze"/>
      </radialGradient>`);
      const wash = defs.lastElementChild, change = wash.querySelector('animate');
      if (!change.beginElement) { wash.remove(); return; }
      a.style.fill = 'url(#' + id + ')'; change.beginElement();
      setTimeout(() => {
        if (wash.parentNode) { a.style.fill = colour; wash.remove(); }
      }, 300);
    }
    function fill(i, x, y, pot = s.pot) {
      if (i < 0) return;
      const before = fills[i] || areas[i].style.fill;
      if (fills[i] !== COLOURS[pot][1]) round.remember();
      select(pot);
      fills[i] = COLOURS[pot][1];
      G.store.set('paint.' + n, fills); round.save();
      spread(areas[i], x, y, before, fills[i]);
      G.sound.note([60, 62, 64, 67, 69, 72][i % 6], 0.7, 0.16);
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
      if (whole()) { page.classList.add('is-whole'); G.say('A lovely picture.'); }
      if (fills.filter(Boolean).length < pic.areas.length * 0.7 || !G.$('#next').disabled) return;
      round.next('New picture', () => {
        const to = (n + 1) % pics.length, old = G.store.get('paint.' + to, []);
        /* A finished picture is cleared only when it comes round again. */
        if (Array.isArray(old) && pics[to].areas.every((_, i) => old[i])) G.store.del('paint.' + to);
        G.store.set('paint.page', to);
      });
      G.hint.set(target);
    }
    offer();
    function target() {
      return whole() ? G.$('#next') : areas.find((_, i) => i >= ground && !fills[i]) || areas.find((_, i) => !fills[i]);
    }
    G.hint.set(target);
  }
});
