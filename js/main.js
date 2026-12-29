/* The paintings, the home screen, and starting up. */
(function () {
  'use strict';
  /* PLAIN: too much sky, sea or blossom to make a good jigsaw.
     MOST: fair with bigger pieces, but tedious with more than this many. */
  const PLAIN = ['seine', 'cliffs', 'blossom', 'bridge', 'roses', 'regatta'], MOST = { poppies: 30, sunflowers: 30 };
  const P = (id, title, by) => ({ id, title, plain: PLAIN.includes(id), most: MOST[id] || 99, src: `assets/art/${id}.jpg`, caption: by ? `${title}, by ${by}` : title });
  G.paintings = [
    P('haywain', 'The Hay Wain', 'John Constable'),
    P('hunters', 'Hunters in the Snow', 'Bruegel'),
    P('venice', 'The Grand Canal, Venice', 'Canaletto'),
    P('poppies', 'Poppy Field', 'Claude Monet'),
    P('sunflowers', 'Sunflowers', 'Vincent van Gogh'),
    P('bridge', 'The Water Lily Pond', 'Claude Monet'),
    P('adresse', 'Garden at Sainte-Adresse', 'Claude Monet'),
    P('regatta', 'Regatta at Argenteuil', 'Claude Monet'),
    P('parasol', 'Woman with a Parasol', 'Claude Monet'),
    P('boating', 'The Boating Party', 'Renoir'),
    P('blossom', 'Almond Blossom', 'Vincent van Gogh'),
    P('bedroom', 'The Bedroom', 'Vincent van Gogh'),
    P('cliffs', 'Low Tide at Pourville', 'Claude Monet'),
    P('planes', 'The Large Plane Trees', 'Vincent van Gogh'),
    P('antibes', 'Gardener’s House at Antibes', 'Claude Monet'),
    P('roses', 'Roses in a Vase', 'Renoir'),
    P('starry', 'The Starry Night', 'Vincent van Gogh'),
    P('derby', 'The Derby Day', 'William Powell Frith'),
    P('moulin', 'Dance at the Moulin', 'Renoir'),
    P('ramsgate', 'Ramsgate Sands', 'William Powell Frith'),
    P('wivenhoe', 'Wivenhoe Park', 'John Constable'),
    P('jatte', 'Sunday on La Grande Jatte', 'Georges Seurat'),
    P('montmartre', 'Boulevard Montmartre', 'Camille Pissarro'),
    P('seine', 'The Seine at Bas-Meudon', 'Jongkind')
  ];
  G.painting = (id) => G.paintings.find((p) => p.id === id);
  G.plates = window.PLATES;

  /* A small picture of each game for its tile. */
  const pic = (id, x, y, w) => `<image href="${G.plates.find((p) => p.id === id).src}" x="${x}" y="${y}" width="${w}" height="${w}"/>`;
  const art = {
    sudoku() {
      const at = (x, y) => `x="${x}" y="${y}"`; let o = '';
      [['5', 0, 0], ['3', 1, 0], ['7', 4, 0], ['6', 0, 1], ['1', 3, 1], ['9', 4, 1], ['9', 1, 2], ['8', 2, 2], ['4', 5, 2], ['2', 5, 1]].forEach(([d, x, y]) => { o += `<text ${at(x * 60 + 50, y * 60 + 66)} font-size="38" font-weight="700" text-anchor="middle" fill="${d === '4' || d === '2' ? '#2d68ad' : '#2a2833'}">${d}</text>`; });
      for (let i = 0; i <= 6; i++) o += `<path d="M${20 + i * 60} 22V202" stroke="#2a2833" stroke-width="${i % 3 ? 1.5 : 5}"/>`;
      for (let i = 0; i <= 3; i++) o += `<path d="M20 ${22 + i * 60}H380" stroke="#2a2833" stroke-width="${i % 3 ? 1.5 : 5}"/>`;
      return `<svg viewBox="0 0 400 225"><rect x="20" y="22" width="360" height="180" fill="#fffdf8"/>${o}</svg>`;
    },
    jigsaw() {
      const tabs = [1, -1, -1, 1, 1, 1, -1, 1, 1, -1, -1, 1], piece = (i) => RULES.jigsaw.outline(3, 2, tabs, 400, 300, i);
      const image = '<image href="assets/art/sunflowers.jpg" width="400" height="300" preserveAspectRatio="xMidYMid slice"/>';
      const one = (i, move) => `<g transform="${move}"><clipPath id="hj${i}"><path d="${piece(i)}"/></clipPath><g clip-path="url(#hj${i})">${image}</g><path d="${piece(i)}" fill="none" stroke="#3a3226" stroke-width="3"/></g>`;
      return `<svg viewBox="-50 -30 500 360">${[0, 1, 3, 4, 5].map((i) => one(i, '')).join('')}${one(2, 'translate(26 -14) rotate(9 333 75)')}</svg>`;
    },
    patience() {
      const card = (x, a, r, s) => `<g transform="translate(${x} 116) rotate(${a})"><rect x="-46" y="-66" width="92" height="132" rx="10" fill="#fffdf8" stroke="#2a2833" stroke-width="2.500"/><text x="-36" y="-28" font-size="36" font-weight="700" fill="${s % 2 ? '#c22f3a' : '#2a2833'}">${r}</text><svg x="-28" y="-16" width="62" height="62" viewBox="0 0 100 100" fill="${s % 2 ? '#c22f3a' : '#2a2833'}">${G.drawings.suits[s]}</svg></g>`;
      return `<svg viewBox="0 0 400 225"><rect x="-400" y="-600" width="1200" height="1500" fill="#2c6a58"/>${card(110, -13, 'Q', 1)}${card(165, -4, 'J', 0)}${card(224, 5, '10', 3)}${card(284, 14, 'A', 2)}</svg>`;
    },
    fruit: () => `<svg viewBox="-20 0 440 220">` + ['strawberry', 'lemon', 'plum', 'lemon', 'pear', 'orange', 'plum', 'lemon'].map((f, i) => pic('fruit-' + f, 6 + (i % 4) * 100, 6 + (i > 3 ? 104 : 0), 88)).join('') + '</svg>',
    search() {
      return `<svg viewBox="0 0 400 225"><rect x="78" y="90" width="244" height="46" rx="23" fill="#fbe6b0" stroke="#8a5f05" stroke-width="3"/>` + ['TKARL', 'ROSES', 'BEWNA'].flatMap((row, y) => [...row].map((c, x) => `<text x="${104 + x * 48}" y="${64 + y * 62}" font-size="36" font-weight="700" text-anchor="middle" fill="#2a2833">${c}</text>`)).join('') + '</svg>';
    },
    quiz: () => '<span>Which planet is closest to the Sun?</span>',
    draughts() {
      let o = '';
      for (let i = 0; i < 24; i++) { const x = i % 6, y = Math.floor(i / 6); o += `<rect x="${x * 70 - 10}" y="${y * 70 - 28}" width="70" height="70" fill="${(x + y) % 2 ? '#8d5a3a' : '#f0dfc0'}"/>`; }
      [[1, 0, 0], [3, 0, 0], [4, 1, 0], [2, 1, 1], [1, 2, 1], [3, 2, 1], [0, 3, 1], [5, 2, 0]].forEach(([x, y, m]) => { o += `<circle cx="${x * 70 + 25}" cy="${y * 70 + 10}" r="27" fill="${m ? '#c0392f' : '#2a2833'}"/><circle cx="${x * 70 + 25}" cy="${y * 70 + 7}" r="18" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4"/>`; });
      return `<svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice">${o}</svg>`;
    },
    pairs() {
      const t = (x, y, id) => `<rect x="${x + 5}" y="${y + 7}" width="78" height="98" rx="10" fill="#b99a63"/><rect x="${x}" y="${y}" width="78" height="98" rx="10" fill="#fffdf8" stroke="#8a7448" stroke-width="2"/>${pic(id, x + 6, y + 16, 66)}`;
      return `<svg viewBox="0 0 400 225">${t(36, 14, 'flower-rose')}${t(118, 14, 'fruit-cherries')}${t(200, 14, 'flower-daffodil')}${t(282, 14, 'flower-rose')}${t(77, 114, 'fruit-grapes')}${t(159, 114, 'flower-daffodil')}${t(241, 114, 'fruit-cherries')}</svg>`;
    },
    bubbles() {
      const kinds = [['--blue', 'star'], ['--amber', 'leaf'], ['--rose', 'flower']], order = [0, 0, 1, 2, 2, 1, 1, 2, 0, 0];
      return `<svg viewBox="-35 -20 570 240">` + order.map((k, i) =>
        `<g transform="translate(${(i % 5) * 100} ${Math.floor(i / 5) * 100})"><circle cx="50" cy="50" r="44" style="fill:var(${kinds[k][0]})"/><ellipse cx="38" cy="24" rx="17" ry="8" transform="rotate(-24 38 24)" fill="#fff" opacity=".34"/><g fill="#fff">${G.drawings.symbols[kinds[k][1]]}</g></g>`).join('') + '</svg>';
    },
    sayings: () => '<span>Every cloud has a <u>silver lining</u></span>',
    puzzle() {
      const cut = 'M133 -5V88C133 96 128 100 121 98 104 92 98 122 121 120 128 118 133 122 133 130V230M267 -5V60C267 68 272 72 279 70 296 64 302 94 279 92 272 90 267 94 267 102V230M-5 112H48C56 112 60 107 58 100 52 83 82 77 80 100 78 107 82 112 90 112H182C190 112 194 117 192 124 186 141 216 147 214 124 212 117 216 112 224 112H410';
      return `<svg viewBox="0 0 400 225" preserveAspectRatio="xMidYMid slice"><image href="assets/art/haywain.jpg" x="0" y="-40" width="400" height="300" preserveAspectRatio="xMidYMid slice"/><path d="${cut}" fill="none" stroke="#fff" stroke-width="5"/></svg>`;
    },
    sort() {
      const at = (id, x) => `<image href="${G.plates.find((p) => p.id === id).src}" x="${x}" y="10" width="180" height="180"/>`;
      return `<svg viewBox="0 0 400 200">${at('fruit-pear', 15)}${at('kitchen-teapot', 205)}</svg>`;
    },
    paint() {
      const c = ['#dcebf5', '#f4cf5e', '#eba3b0', '#8d74b5', '#eba3b0', '#8d74b5', '#eba3b0', '#8d74b5', '#eba3b0', '#8d74b5', '#c8453f', '#6fa565', '#c8453f', '#6fa565', '#c8453f', '#6fa565', '#c8453f', '#6fa565', '#e8924a'];
      return `<svg viewBox="0 100 800 400" preserveAspectRatio="xMidYMid slice"><g class="areas">${G.drawings.pictures[5].areas.map((a, i) => a.replace('/>', ` fill="${c[i]}"/>`)).join('')}</g></svg>`;
    },
    tunes: () => `<svg viewBox="0 0 400 200">` + [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${32 + i * 58}" y="${18 + i * 7}" width="44" height="${164 - i * 14}" rx="9" fill="${i === 3 ? '#f0bd42' : '#94b3ab'}" stroke="${i === 3 ? '#8a5f05' : '#55776e'}" stroke-width="3"/>`).join('') + '</svg>',
    screws() {
      const plate = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${c}"/><circle cx="${x + w / 2}" cy="${y + 11}" r="4.5" fill="#fffdf8" opacity=".7"/>`;
      let o = '<rect x="0" y="0" width="400" height="225" fill="#fbf6ea"/>';
      o += '<rect x="26" y="128" width="348" height="80" rx="10" fill="#8a6a44"/><rect x="26" y="128" width="348" height="15" rx="7" fill="#6f5436"/>';
      o += plate(46, 78, 74, 56, '#c9781a') + plate(134, 62, 74, 72, '#2d68ad') + plate(222, 88, 96, 46, '#b03a4e');
      o += '<rect x="26" y="20" width="348" height="36" rx="9" fill="#fffdf8" stroke="#d9cfba" stroke-width="2"/>';
      o += plate(42, 26, 44, 24, '#1f5244') + plate(98, 26, 44, 24, '#8d74b5') + plate(154, 26, 44, 24, '#b8860b');
      return `<svg viewBox="0 0 400 225">${o}</svg>`;
    },
    connect() {
      const dot = (x, y, c, sym) => `<circle cx="${x}" cy="${y}" r="27" fill="${c}"/><g fill="#fffdf8" transform="translate(${x - 17} ${y - 17}) scale(.34)">${G.drawings.symbols[sym]}</g>`;
      let o = '<rect x="0" y="0" width="400" height="225" fill="#fbf6ea"/>';
      o += '<path d="M72 66 H210 V158" fill="none" stroke="#2d68ad" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>';
      o += '<path d="M328 66 V158" fill="none" stroke="#b03a4e" stroke-width="13" stroke-linecap="round"/>';
      o += dot(72, 66, '#2d68ad', 'star') + dot(210, 158, '#2d68ad', 'star') + dot(328, 66, '#b03a4e', 'heart') + dot(328, 158, '#b03a4e', 'heart');
      return `<svg viewBox="0 0 400 225">${o}</svg>`;
    },
    pointers() {
      const tile = (x, y, rot) => `<g transform="translate(${x} ${y})"><rect x="0" y="0" width="62" height="62" rx="11" fill="#fffdf8" stroke="#d9cfba" stroke-width="2"/><g transform="rotate(${rot} 31 31)"><path d="M31 47 L31 17 M31 17 L21 29 M31 17 L41 29" fill="none" stroke="#1f5244" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
      let o = '<rect x="0" y="0" width="400" height="225" fill="#fbf6ea"/>';
      [[42, 34, 0], [128, 34, 90], [214, 34, 0], [300, 34, 180], [42, 122, 270], [128, 122, 0], [214, 122, 90], [300, 122, 0]].forEach(([x, y, r]) => { o += tile(x, y, r); });
      return `<svg viewBox="0 0 400 225">${o}</svg>`;
    },
    memory() {
      const rose = G.plates.find((p) => p.id === 'flower-rose').src;
      const down = (x, y) => `<g transform="translate(${x} ${y})"><rect x="0" y="0" width="74" height="92" rx="10" fill="#1f5244"/><rect x="8" y="8" width="58" height="76" rx="6" fill="none" stroke="#e0a21b" stroke-width="2.5"/><circle cx="37" cy="46" r="14" fill="none" stroke="#e0a21b" stroke-width="2.5"/></g>`;
      const up = (x, y) => `<g transform="translate(${x} ${y})"><rect x="0" y="0" width="74" height="92" rx="10" fill="#fffdf8" stroke="#8a7448" stroke-width="2"/><image href="${rose}" x="10" y="14" width="54" height="54"/></g>`;
      let o = '<rect x="0" y="0" width="400" height="225" fill="#fbf6ea"/>';
      o += down(30, 30) + up(124, 30) + down(218, 30) + down(312, 30) + up(77, 124) + down(171, 124) + down(265, 124);
      return `<svg viewBox="0 0 400 225">${o}</svg>`;
    }
  };

  /* Two pages: the main games, and the quieter ones. She stays on the page
     she was using until she changes it. */
  let quiet = false;
  G.drawHome = function (stage) {
    stage.className = 'home';
    const h = new Date().getHours();
    const title = G.el('h1');
    title.innerHTML = quiet ? '<span>Quieter games</span>' : `<span>Good ${h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}.</span> <span>Choose a game.</span>`;
    const tiles = G.el('div', 'tiles' + (quiet ? '' : ' is-many'));
    G.games.filter((g) => !!g.quiet === quiet).forEach((game) => {
      const t = G.el('button', 'tile ' + game.id, `<span class="tile-art" aria-hidden="true">${art[game.id]()}</span><span class="tile-name">${game.name}</span>`);
      G.onTap(t, () => { G.sound.tap(); G.open(game); });
      tiles.append(t);
    });
    const turn = G.el('button', 'btn btn-quiet turn', quiet ? 'Back to main games' : 'Quieter games');
    G.onTap(turn, () => { G.sound.tap(); quiet = !quiet; G.home(); });
    stage.append(title, tiles, turn);
  };
  G.onTap(G.$('#home'), () => { G.sound.tap(); G.home(); });
  G.home();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
