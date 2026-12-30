/* Fruit and flowers, drawn in one consistent style with soft shading. */
window.PLATES = (function () {
  'use strict';
  let uid = 0;
  /* A soft light-to-dark fill, lit from the upper left. */
  function pic(parts) {
    const defs = [], gradients = new Map(), id = 'p' + uid++;
    // Reuse one gradient per palette, even for dozens of petals or berries.
    const fill = (a, b, c) => {
      const key = [a, b, c].join(',');
      if (!gradients.has(key)) {
        const k = id + 'g' + defs.length;
        defs.push(`<radialGradient id="${k}" cx=".34" cy=".28" r=".78"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`);
        gradients.set(key, `fill="url(#${k})"`);
      }
      return gradients.get(key);
    };
    const body = parts(fill);
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="600" height="600"><defs>${defs.join('')}</defs><style>[fill^="url"]:not([stroke]){stroke:#30263a;stroke-opacity:.48;stroke-width:3;stroke-linejoin:round}</style>${body}</svg>`);
  }
  const G1 = ['#a4cb70', '#468551', '#20563d'];
  const leaf = (f, x, y, a, s, c) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s || 1})"><path d="M0 0C14 -30 52 -36 84 -8 54 18 16 18 0 0Z" ${f(...(c || G1))}/><path d="M4 -1C28 -8 52 -10 76 -8" stroke="#2f5a2b" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".8"/></g>`;
  const stem = (d, w, c) => `<path d="${d}" stroke="${c || '#4d7f3a'}" stroke-width="${w || 9}" fill="none" stroke-linecap="round"/>`;
  const wood = '#7a5433';
  const shine = (x, y, rx, ry, a) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="#fff" opacity=".38"/>`;
  const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn((i * 360) / n, i)).join('');
  const petal = (a, d, f, cx, cy) => `<path d="${d}" transform="translate(${cx} ${cy}) rotate(${a})" ${f}/>`;

  const fruit = {
    Apple: (f) => stem('M150 98C150 76 158 58 170 46', 9, wood) + leaf(f, 158, 78, -18, 0.95) +
      `<path d="M150 98C112 72 52 88 48 158 46 218 90 272 128 270 140 269 144 264 150 264S160 269 172 270C210 272 254 218 252 158 248 88 188 72 150 98Z" ${f('#f58a72', '#cf3b35', '#8e1f26')}/>` + `<path d="M118 100Q150 122 182 100" stroke="#7d1b22" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>` + shine(92, 142, 13, 28, 18),
    Banana: (f) => `<path d="M66 60C58 150 110 238 226 240 242 240 250 228 240 218 160 206 112 148 98 58 90 46 70 48 66 60Z" ${f('#ffe98a', '#f0c22e', '#bd8618')}/><path d="M84 62C96 154 146 218 236 230" stroke="#b98717" stroke-width="4" fill="none" opacity=".6"/><path d="M66 60C68 42 66 38 72 30L90 30C90 40 94 48 98 58Z" fill="#7d6326"/><path d="M226 240C242 240 250 228 240 218L230 222Z" fill="#6b5120"/>`,
    Orange: (f) => `<circle cx="150" cy="160" r="104" ${f('#ffbf62', '#ee8b22', '#b9560f')}/>` + ring(17, (a, i) => { const r = 24 + (i * 37) % 66, t = i * 2.4; return `<circle cx="${(150 + Math.cos(t) * r).toFixed(1)}" cy="${(164 + Math.sin(t) * r).toFixed(1)}" r="3" fill="#974312" opacity=".6"/>`; }) + `<path d="M150 74l6-12 6 12 13 2-9 9 2 12-12-6-12 6 2-12-9-9z" fill="#4d7f3a"/>` + leaf(f, 158, 66, -22, 0.8) + shine(100, 118, 14, 24, 36),
    Pear: (f) => stem('M152 58C152 44 158 34 166 26', 9, wood) + leaf(f, 156, 50, -10, 0.8) +
      `<path d="M150 54C120 54 116 88 112 116 106 150 64 162 62 212 62 256 104 276 150 276S238 256 238 212C236 162 194 150 188 116 184 88 180 54 150 54Z" ${f('#e4eb92', '#b4c244', '#7a8a26')}/>` + shine(104, 196, 13, 28, 22),
    Strawberry: (f) => `<path d="M150 98C92 70 46 106 56 160 66 214 118 262 150 280 182 262 234 214 244 160 254 106 208 70 150 98Z" ${f('#f7806f', '#d5303a', '#96192a')}/>` +
      [[98, 132], [140, 128], [184, 130], [218, 142], [80, 164], [118, 168], [160, 164], [200, 172], [98, 200], [138, 204], [178, 206], [120, 234], [158, 240]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="8" fill="#fff0ab"/>`).join('') +
      `<path d="M150 104C128 116 104 118 86 104 104 98 112 90 118 84 100 82 92 74 88 62 112 60 132 68 146 80L150 48 160 80C172 68 192 60 214 62 208 76 198 82 184 84 190 92 200 100 216 104 196 118 172 116 150 104Z" ${f(...G1)}/>`,
    Cherries: (f) => stem('M96 176C104 120 136 70 178 40M206 190C208 130 200 80 178 40', 7) + leaf(f, 176, 46, 12, 1.05) +
      `<path d="M96 170C62 154 32 182 40 220 48 256 80 268 104 262 138 254 152 222 142 194 134 172 114 166 96 170Z" ${f('#ef6a62', '#b91f35', '#6f0f24')}/><path d="M206 186C172 170 146 196 152 232 160 268 190 280 214 274 246 266 260 236 250 208 242 188 224 182 206 186Z" ${f('#ef6a62', '#b91f35', '#6f0f24')}/>` + shine(72, 200, 8, 15, 28) + shine(182, 214, 8, 15, 28),
    Lemon: (f) => leaf(f, 168, 84, -30, 0.85) + `<path d="M40 176C30 172 30 158 42 156 58 104 104 74 154 76 204 78 244 110 256 152 270 154 272 170 258 176 244 226 200 256 150 254 98 252 56 222 40 176Z" ${f('#fff29a', '#f5d53a', '#c99b16')}/>` + shine(106, 122, 13, 28, 54),
    Grapes: (f) => stem('M150 96C150 72 156 52 170 34', 9, wood) + leaf(f, 160, 72, -14, 1.05) + leaf(f, 142, 78, 196, 0.8) +
      [[90, 118], [130, 112], [172, 112], [212, 118], [110, 152], [151, 150], [193, 152], [130, 188], [172, 188], [151, 224], [151, 260]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="25" ${f('#b98fd0', '#74459a', '#43215f')}/>` + shine(x - 8, y - 9, 4, 7, 40)).join(''),
    Plum: (f) => stem('M150 80C148 58 152 46 160 34', 9, wood) + leaf(f, 152, 62, -14, 0.95) + `<path d="M150 82C94 64 52 110 54 168 56 226 100 272 150 272S246 226 246 168C246 110 206 64 150 82Z" ${f('#9899df', '#514985', '#30234e')}/><path d="M150 84C132 130 132 210 150 268" stroke="#381a4e" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round"/>` + shine(94, 142, 12, 26, 20),
    Pineapple: (f) => ring(7, (a, i) => `<path d="M0 0C-16 -34 -10 -72 0 -98 10 -72 16 -34 0 0Z" transform="translate(150 116) rotate(${(i - 3) * 22}) scale(${1 - Math.abs(i - 3) * 0.07})" ${f(...G1)}/>`) + `<ellipse cx="150" cy="194" rx="70" ry="90" ${f('#ffdc74', '#e2a02c', '#a5661a')}/><g stroke="#935a17" stroke-width="4" opacity=".6" fill="none"><path d="M88 152L186 274M92 124L212 256M128 108L220 206M170 107L219 160M212 152L114 274M208 124L88 256M172 108L80 206M130 107L81 160"/></g>`
  };

  const daff = 'M0 -26C-34 -56 -26 -98 0 -116 26 -98 34 -56 0 -26Z';
  const flower = {
    Rose: (f) => stem('M150 176C152 220 148 260 150 292') + leaf(f, 150, 236, -24, 0.95) + leaf(f, 150, 256, 204, 0.95) +
      `<path d="M150 34C186 26 232 60 232 112 232 166 192 196 150 196S68 166 68 112C68 60 114 26 150 34Z" ${f('#f59aa6', '#d5455d', '#97213d')}/>` +
      `<path d="M72 98C84 156 128 178 150 194 104 194 66 162 72 98ZM228 98C216 156 172 178 150 194 196 194 234 162 228 98Z" ${f('#f7a9b3', '#dc5a70', '#a92c48')}/><path d="M106 74C104 126 132 154 152 156 178 152 198 122 194 74" fill="none" stroke="#8d1c37" stroke-width="5" stroke-linecap="round"/><path d="M106 74C120 44 178 42 194 74 184 100 122 104 106 74Z" ${f('#f7a9b3', '#c9384f', '#8d1c37')}/><path d="M126 72C132 58 164 56 174 72 166 88 144 88 142 76 146 68 158 70 158 76" fill="none" stroke="#7d1730" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M150 194C128 190 112 196 100 210 124 214 140 208 150 200 160 208 176 214 200 210 188 196 172 190 150 194Z" ${f(...G1)}/>`,
    Daffodil: (f) => stem('M150 150C156 200 148 250 150 292') + `<path d="M150 290C120 250 104 200 106 150 128 190 146 240 150 290ZM152 290C184 256 202 210 202 168 178 200 158 246 152 290Z" ${f(...G1)}/>` +
      ring(6, (a) => petal(a, daff, f('#fff3a6', '#f7d440', '#d9a51c'), 150, 124)) + `<circle cx="150" cy="124" r="43" ${f('#ffc45a', '#f09a22', '#c26a0e')}/>` + ring(12, (a) => `<circle cx="150" cy="83" r="9" transform="rotate(${a} 150 124)" fill="#f2a02a"/>`) + `<circle cx="150" cy="126" r="25" fill="#b85f0c"/><circle cx="143" cy="124" r="5" fill="#ffe08a"/><circle cx="156" cy="120" r="5" fill="#ffe08a"/><circle cx="152" cy="134" r="5" fill="#ffe08a"/>`,
    Tulip: (f) => stem('M150 160C148 210 152 250 150 292', 10) + `<path d="M148 290C96 260 78 200 88 142 118 180 146 230 148 290ZM152 290C204 262 224 212 214 158 184 192 156 236 152 290Z" ${f(...G1)}/>` +
      `<path d="M92 54C116 60 132 78 150 100 168 78 184 60 208 54 222 116 204 172 150 176 96 172 78 116 92 54Z" ${f('#ef7f6e', '#d23c3e', '#92202e')}/><path d="M150 28C184 62 194 120 150 174 106 120 116 62 150 28Z" ${f('#f8a38f', '#e0534c', '#a92a34')}/>`,
    Sunflower: (f) => stem('M150 170C148 220 152 256 150 292', 12) + leaf(f, 150, 250, -26, 1.05) + leaf(f, 150, 264, 206, 1.05) +
      ring(18, (a) => petal(a, 'M0 -44C-17 -62 -15 -96 0 -114 15 -96 17 -62 0 -44Z', f('#ffe27a', '#f3b622', '#cc7f12'), 150, 122)) + `<circle cx="150" cy="122" r="51" ${f('#8a5a30', '#5b3719', '#33200f')}/>` + ring(28, (a, i) => `<circle cx="150" cy="${122 - 12 - (i % 3) * 13}" r="3" transform="rotate(${a * 5} 150 122)" fill="#c98d3c"/>`),
    Daisy: (f) => stem('M150 160C146 210 154 250 150 292') + leaf(f, 150, 262, -30, 0.8) + leaf(f, 150, 272, 210, 0.8) +
      ring(16, (a) => petal(a, 'M0 -28C-17 -50 -16 -92 0 -104 16 -92 17 -50 0 -28Z', f('#ffffff', '#f4f1ea', '#c9c6d2') + ' stroke="#746e85" stroke-width="3"', 150, 122)) + `<circle cx="150" cy="122" r="34" ${f('#ffe27a', '#f0b822', '#c4820f')}/>`,
    Poppy: (f) => stem('M150 160C156 210 142 250 150 292', 8) + leaf(f, 148, 258, -34, 0.75) +
      `<path d="M150 118C96 110 78 52 118 34 146 24 170 24 190 38 222 60 200 110 150 118Z" ${f('#f2644c', '#cf2c26', '#8f1519')}/><path d="M150 112C116 78 56 82 48 124 44 168 100 188 150 124ZM150 112C184 78 244 82 252 124 256 168 200 188 150 124Z" ${f('#f77b5f', '#dc3a2f', '#a01b1f')}/><path d="M150 116C108 134 92 176 124 194 146 204 166 202 182 192 208 172 192 134 150 116Z" ${f('#fa8a6b', '#e2453a', '#a81f22')}/>` + `<circle cx="150" cy="118" r="25" fill="#29202a"/><circle cx="150" cy="118" r="11" fill="#75915a"/>` + ring(12, (a) => `<circle cx="150" cy="86" r="4" transform="rotate(${a} 150 118)" fill="#29202a"/>`),
    Bluebells: (f) => stem('M128 292C122 200 126 90 196 52', 9) + `<path d="M126 292C92 256 70 206 62 150 96 188 122 240 126 292ZM132 292C168 266 206 238 236 196 192 208 146 246 132 292Z" ${f(...G1)}/>` +
      [[196, 58, -34], [160, 78, -20], [214, 104, -20], [138, 116, 4], [182, 142, -14], [134, 170, 6]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0C-22 6 -20 34 -30 54L-14 48 0 58 14 48 30 54C20 34 22 6 0 0Z" ${f('#a9b4f0', '#5f6fcb', '#35408f')}/></g>`).join(''),
    Pansy: (f) => stem('M150 190C146 230 154 260 150 292') + leaf(f, 150, 264, -28, 0.85) + leaf(f, 150, 272, 208, 0.85) +
      `<path d="M150 118C96 116 76 50 118 34 146 30 156 66 150 118ZM150 118C204 116 224 50 182 34 154 30 144 66 150 118Z" ${f('#a78add', '#6a45ad', '#3d2374')}/><path d="M150 122C110 84 48 100 56 142 66 178 124 170 150 122ZM150 122C190 84 252 100 244 142 234 178 176 170 150 122Z" ${f('#fff0a2', '#f4cd48', '#cc9320')}/><path d="M150 120C104 138 90 196 128 208 142 212 146 204 150 204S158 212 172 208C210 196 196 138 150 120Z" ${f('#fff0a2', '#f4cd48', '#cc9320')}/><path d="M150 124C134 136 124 156 128 174M150 124V180M150 124C166 136 176 156 172 174M146 122C124 122 104 128 92 138M154 122C176 122 196 128 208 138" stroke="#3a1f5e" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="150" cy="122" r="9" fill="#f08a1d"/>`,
    Lavender: (f) => [[150, 0, 1], [106, -13, 0.92], [194, 13, 0.92]].map(([x, a, s]) => `<g transform="translate(150 292) rotate(${a}) scale(${s})">` + stem('M0 0V-180', 6) + [0, 1, 2, 3, 4, 5, 6].map((k) => `<ellipse cx="-13" cy="${-128 - k * 21}" rx="14" ry="11" transform="rotate(-28 -13 ${-128 - k * 21})" ${f('#c9b2ee', '#8c6bc8', '#583a94')}/><ellipse cx="13" cy="${-128 - k * 21}" rx="14" ry="11" transform="rotate(28 13 ${-128 - k * 21})" ${f('#c9b2ee', '#8c6bc8', '#583a94')}/>`).join('') + `<ellipse cx="0" cy="-272" rx="10" ry="13" ${f('#c9b2ee', '#8c6bc8', '#583a94')}/></g>`).join('') + leaf(f, 150, 288, -58, 0.8) + leaf(f, 150, 288, 238, 0.8),
    Snowdrop: (f) => stem('M140 292C134 200 128 80 172 56 188 50 198 62 198 84', 8) + `<path d="M138 292C110 240 100 180 104 124 128 176 142 236 138 292ZM144 292C160 250 184 218 214 200 200 244 172 276 144 292Z" ${f(...G1)}/><ellipse cx="198" cy="92" rx="12" ry="15" ${f(...G1)}/>` + `<g stroke="#746e85" stroke-width="3"><path d="M198 104C176 112 170 160 182 186H214C226 160 220 112 198 104Z" ${f('#fff', '#eef3ea', '#c8d4c4')}/><path d="M194 102C160 108 142 150 150 190 178 184 200 146 194 102ZM202 102C236 108 254 150 246 190 218 184 196 146 202 102Z" ${f('#fff', '#f8f7f2', '#cfcddb')}/></g><path d="M186 180Q198 170 210 180" stroke="#5e9445" stroke-width="6" fill="none" stroke-linecap="round"/>`
  };
  /* Household things */
  const STEEL = ['#eef2f5', '#b4bfc8', '#74808b'], WOOD = ['#ecc48c', '#c48f4f', '#8a5a2b'], CLAY = ['#e79a6d', '#c4683c', '#8b4022'], CREAM = ['#fffdf3', '#f1e6c9', '#cdb98d'], BLUE = ['#8fb9e0', '#3f77b3', '#234c7c'], RED = ['#f08a78', '#c93f3a', '#8a2026'], GREEN = ['#8cc09a', '#3f8461', '#205040'];
  const p = (d, c, extra) => `<path d="${d}" ${c} ${extra || ''}/>`;
  const line = (d, w, c) => stem(d, w, c);
  const kitchen = {
    Teapot: (f) => line('M78 126C24 112 24 206 88 204', 17, '#2d5f96') + p('M214 172C246 168 240 118 280 104L290 120C262 138 264 200 212 214Z', f(...BLUE)) + `<ellipse cx="148" cy="176" rx="84" ry="74" ${f(...BLUE)}/>` + p('M88 118C98 88 122 78 148 78S198 88 208 118Z', f(...BLUE), 'stroke="#234c7c" stroke-width="3"') + `<circle cx="148" cy="68" r="14" ${f(...BLUE)}/><rect x="104" y="240" width="88" height="14" rx="7" fill="#234c7c"/>` + shine(104, 156, 11, 25, 24),
    Saucepan: (f) => `<rect x="196" y="126" width="100" height="22" rx="11" fill="#3a3a44"/>` + p('M36 122H212V206C212 234 194 246 170 246H78C54 246 36 234 36 206Z', f(...STEEL)) + `<ellipse cx="124" cy="122" rx="92" ry="17" fill="#8994a0"/><path d="M34 118C46 84 202 84 214 118Z" ${f(...STEEL)}/><rect x="110" y="72" width="28" height="18" rx="8" fill="#3a3a44"/>` + shine(66, 176, 9, 32, 0),
    'Rolling Pin': (f) => `<g transform="rotate(-35 150 150)"><rect x="4" y="136" width="292" height="28" rx="14" ${f('#d99a5b', '#a9692f', '#6e411a')}/><rect x="54" y="112" width="192" height="76" rx="16" ${f(...WOOD)}/><path d="M76 128H224" stroke="#fff" stroke-width="7" opacity=".35" stroke-linecap="round"/></g>`,
    Kettle: (f) => line('M84 118C84 34 210 34 210 118', 17, '#3a3a44') + p('M208 186C242 178 238 138 272 126L286 142C262 158 264 214 214 226Z', f(...STEEL)) + p('M58 224C58 148 90 104 148 104S238 148 238 224C238 242 226 250 210 250H86C70 250 58 242 58 224Z', f(...STEEL)) + `<path d="M108 108C114 94 182 94 188 108Z" fill="#74808b"/><circle cx="148" cy="90" r="11" fill="#3a3a44"/>` + shine(92, 176, 10, 30, 20),
    'Frying Pan': (f) => `<rect x="176" y="50" width="26" height="126" rx="13" transform="rotate(45 189 113)" fill="#6e411a"/><circle cx="120" cy="178" r="96" ${f('#5d626d', '#3b3f49', '#22252c')}/><circle cx="120" cy="178" r="76" fill="#2a2d35"/><path d="M80 176C74 138 122 126 146 144 178 144 184 188 158 204 140 232 78 226 80 176Z" fill="#fffdf6"/><circle cx="124" cy="180" r="25" ${f('#ffd76a', '#f3ab25', '#d07f12')}/>`,
    'Milk Jug': (f) => line('M202 112C272 100 268 214 198 206', 17, '#cdb98d') + p('M72 64C92 74 106 58 132 58H206C200 96 216 130 216 176 216 226 192 250 146 250S78 226 78 176C78 128 98 104 72 64Z', f(...CREAM), 'stroke="#b7a272" stroke-width="3"') + `<path d="M82 160C124 172 172 172 215 160V186C172 198 124 198 79 186Z" fill="#3f77b3"/>`,
    'Wooden Spoon': (f) => `<g transform="rotate(38 150 150)"><rect x="139" y="104" width="22" height="194" rx="11" ${f(...WOOD)}/><ellipse cx="150" cy="66" rx="44" ry="62" ${f(...WOOD)}/><ellipse cx="150" cy="62" rx="29" ry="44" fill="#a06d35" opacity=".5"/></g>`
  };
  const garden = {
    'Watering Can': (f) => line('M96 118C96 40 192 40 196 112', 15, '#205040') + line('M196 130C268 110 264 226 200 216', 15, '#205040') + p('M100 196L38 116 54 104 118 160Z', f(...GREEN)) + `<ellipse cx="42" cy="106" rx="34" ry="13" transform="rotate(-52 42 106)" ${f(...GREEN)}/>` + p('M92 122H204L214 240C214 250 206 254 198 254H98C90 254 82 250 82 240Z', f(...GREEN)) + `<ellipse cx="148" cy="122" rx="57" ry="13" fill="#163d33"/>`,
    Spade: (f) => `<g transform="rotate(24 150 150)"><rect x="140" y="28" width="20" height="150" rx="8" ${f(...WOOD)}/><path d="M112 14H188V34C188 44 180 46 174 46H126C120 46 112 44 112 34Z" ${f(...WOOD)}/><rect x="128" y="22" width="44" height="12" rx="6" fill="#f7f1e5"/><path d="M104 164H196V244C196 270 170 290 150 296 130 290 104 270 104 244Z" ${f(...STEEL)}/><path d="M150 176V270" stroke="#74808b" stroke-width="5" stroke-linecap="round"/></g>`,
    'Garden Fork': (f) => `<g transform="rotate(-24 150 150)"><rect x="140" y="28" width="20" height="150" rx="8" ${f(...WOOD)}/><path d="M112 14H188V34C188 44 180 46 174 46H126C120 46 112 44 112 34Z" ${f(...WOOD)}/><rect x="128" y="22" width="44" height="12" rx="6" fill="#f7f1e5"/><path d="M104 286V196C104 178 116 172 150 172S196 178 196 196V286M134 176V290M166 176V290" stroke="#87929d" stroke-width="13" fill="none" stroke-linecap="round"/></g>`,
    'Flower Pot': (f) => [[-26, 116], [0, 150], [26, 184]].map(([a, x], i) => `<g transform="translate(${x} 158) rotate(${a})">${line('M0 0V-66', 7)}${ring(6, (t) => `<ellipse cx="0" cy="-${20}" rx="11" ry="17" transform="translate(0 -84) rotate(${t})" fill="${['#e2607a', '#f3b622', '#e2607a'][i]}"/>`)}<circle cx="0" cy="-84" r="11" fill="#7a4a1c"/></g>`).join('') + p('M74 182H226L206 276C204 284 198 288 190 288H110C102 288 96 284 94 276Z', f(...CLAY)) + `<rect x="62" y="154" width="176" height="36" rx="8" ${f(...CLAY)}/>`,
    Wheelbarrow: (f) => line('M288 128L112 206', 13, '#8a5a2b') + line('M206 190L224 262', 12, '#8a5a2b') + p('M40 96H252L206 202H100Z', f(...GREEN)) + `<path d="M40 96H252L247 110H46Z" fill="#205040"/><circle cx="84" cy="236" r="38" fill="#33343c"/><circle cx="84" cy="236" r="20" ${f(...STEEL)}/>` + line('M84 236L118 200', 11, '#8a5a2b'),
    Wellingtons: (f) => [0, 98].map((x) => `<g transform="translate(${x} 0)">` + p('M58 44H134V190C134 204 176 206 182 240V256H58Z', f(...GREEN)) + `<rect x="52" y="250" width="134" height="18" rx="7" fill="#163d33"/><rect x="54" y="40" width="84" height="20" rx="8" fill="#205040"/>` + shine(80, 120, 6, 38, 0) + '</g>').join(''),
    Trowel: (f) => `<g transform="rotate(40 150 150)"><rect x="131" y="6" width="38" height="104" rx="18" ${f(...RED)}/><rect x="143" y="104" width="14" height="50" fill="#87929d"/><path d="M106 160C106 146 126 144 150 144S194 146 194 160C194 224 174 272 150 296 126 272 106 224 106 160Z" ${f(...STEEL)}/><path d="M150 164V262" stroke="#74808b" stroke-width="5" stroke-linecap="round"/></g>`
  };
  const tea = {
    'Cup of Tea': (f) => `<ellipse cx="140" cy="244" rx="124" ry="25" ${f(...CREAM)} stroke="#b7a272" stroke-width="3"/>` + line('M218 128C288 116 278 208 206 200', 15, '#d9a0ab') + p('M46 104H234C234 184 208 236 166 238H114C72 236 46 184 46 104Z', f('#fff5f4', '#f1ccd0', '#cf98a2')) + `<ellipse cx="140" cy="104" rx="94" ry="20" fill="#fffaf5"/><ellipse cx="140" cy="106" rx="80" ry="14" fill="#a8622b"/><path d="M112 72C98 54 126 44 112 24M152 72C138 54 166 44 152 24" stroke="#b9b2a4" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    Cake: (f) => `<ellipse cx="150" cy="248" rx="134" ry="24" ${f(...CREAM)} stroke="#b7a272" stroke-width="3"/>` + p('M54 122H246V236C200 252 100 252 54 236Z', f('#f6d493', '#dda552', '#a9702b')) + `<path d="M54 176C110 192 190 192 246 176V194C190 210 110 210 54 194Z" fill="#c5343f"/><path d="M54 166C110 182 190 182 246 166V178C190 194 110 194 54 178Z" fill="#fffaf0"/><ellipse cx="150" cy="122" rx="96" ry="30" ${f('#fbe2ae', '#e7b566', '#c98f3e')}/><ellipse cx="150" cy="118" rx="80" ry="21" fill="#fffdf8" opacity=".75"/>` + `<path d="M150 116C128 102 122 82 134 76 142 72 148 76 150 80 152 76 158 72 166 76 178 82 172 102 150 116Z" ${f(...RED)}/>`,
    'Jam Jar': (f) => p('M70 98H230C242 112 246 124 246 142V238C246 258 234 270 214 270H86C66 270 54 258 54 238V142C54 124 58 112 70 98Z', f('#ef6a78', '#b81f3c', '#6f0f28')) + `<rect x="62" y="44" width="176" height="52" rx="12" ${f(...RED)}/><path d="M84 46V94M108 46V94M132 46V94M156 46V94M180 46V94M204 46V94" stroke="#fff" stroke-width="7" opacity=".5"/><rect x="84" y="146" width="132" height="84" rx="10" fill="#fffaf0"/>` + `<path d="M150 214C126 200 118 180 126 170 134 162 146 166 150 172 154 166 166 162 174 170 182 180 174 200 150 214Z" ${f(...RED)}/>`,
    Biscuits: (f) => [[104, 108], [196, 122], [148, 206]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="68" ${f('#f4cf8e', '#d79f52', '#a26a29')} stroke="#96601f" stroke-width="3"/>` + [[-28, -18], [6, -34], [30, -6], [-10, 8], [18, 28], [-32, 26]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="9" fill="#5a3214"/>`).join('')).join(''),
    Sandwich: (f) => p('M26 196L150 66 274 196Z', f('#fff6df', '#f3dfb2', '#dcbb7c'), 'stroke="#a26a29" stroke-width="9" stroke-linejoin="round"') + `<path d="M22 204C46 192 62 220 86 206S126 220 150 206 190 220 214 206 254 192 278 204L272 222H28Z" ${f(...G1)}/><rect x="28" y="216" width="244" height="14" rx="5" fill="#e2453a"/><rect x="24" y="228" width="252" height="13" rx="5" fill="#f6cf52"/><rect x="24" y="240" width="252" height="27" rx="9" ${f('#fbe7ba', '#e8c684', '#a26a29')}/>`,
    Teapot: (f) => line('M206 124C280 100 286 200 212 212', 16, '#8a2026') +
      p('M76 180C46 164 56 126 22 116L28 98C76 106 70 146 94 150Z', f(...RED)) +
      p('M84 112H216L228 200Q231 246 186 250H114Q69 246 72 200Z', f(...CREAM)) +
      p('M84 112Q92 73 150 73T216 112Z', f(...RED)) + `<circle cx="150" cy="63" r="13" ${f(...RED)}/>` +
      p('M79 150H221L225 173H75ZM73 189H227L228 211H72Z', f(...RED))
  };
  const sewing = {
    Button: (f) => `<circle cx="150" cy="150" r="112" ${f(...BLUE)}/><circle cx="150" cy="150" r="84" fill="none" stroke="#234c7c" stroke-width="7" opacity=".6"/>` + [[124, 124], [176, 124], [124, 176], [176, 176]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#f7f1e5" stroke="#234c7c" stroke-width="4"/>`).join(''),
    'Cotton Reel': (f) => `<rect x="82" y="66" width="136" height="168" ${f(...RED)}/><path d="M82 92L218 84M82 114L218 106M82 136L218 128M82 158L218 150M82 180L218 172M82 202L218 194M82 224L218 216" stroke="#8a2026" stroke-width="4" opacity=".6"/><rect x="60" y="34" width="180" height="38" rx="14" ${f(...WOOD)}/><rect x="60" y="228" width="180" height="38" rx="14" ${f(...WOOD)}/>` + line('M216 210C262 208 246 254 282 262', 5, '#c93f3a'),
    Wool: (f) => line('M218 232C254 258 268 248 288 272', 8, '#a83d62') + line('M46 36L200 200M254 36L100 200', 11, '#c48f4f') + `<circle cx="42" cy="32" r="13" fill="#8a5a2b"/><circle cx="258" cy="32" r="13" fill="#8a5a2b"/><circle cx="150" cy="172" r="98" ${f('#f3a3b8', '#cf5d82', '#8f2f52')}/><path d="M66 128C122 118 194 160 226 232M58 160C112 154 164 190 190 260M86 100C146 92 220 132 246 192M112 262C100 204 134 124 202 92M80 236C72 184 104 112 164 78M152 270C146 220 178 150 236 128" stroke="#8f2f52" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/>`,
    Scissors: () => `<g stroke-linecap="round"><path d="M150 154L98 22C84 60 112 120 150 154Z" fill="#b4bfc8" stroke="#74808b" stroke-width="4"/><path d="M150 154L202 22C216 60 188 120 150 154Z" fill="#dfe5ea" stroke="#74808b" stroke-width="4"/><path d="M146 150L186 200M154 150L114 200" stroke="#87929d" stroke-width="17"/></g><ellipse cx="96" cy="234" rx="38" ry="46" transform="rotate(24 96 234)" fill="none" stroke="#c93f3a" stroke-width="19"/><ellipse cx="204" cy="234" rx="38" ry="46" transform="rotate(-24 204 234)" fill="none" stroke="#c93f3a" stroke-width="19"/><circle cx="150" cy="152" r="9" fill="#4d5660"/>`,
    'Tape Measure': (f) => `<path d="M120 212H290V256H120Z" fill="#f6cf52" stroke="#a9781a" stroke-width="4"/>` + [148, 170, 192, 214, 236, 258].map((x, i) => `<path d="M${x} 256V${i % 2 ? 238 : 228}" stroke="#2a2833" stroke-width="4"/>`).join('') + `<circle cx="126" cy="150" r="106" ${f('#ffe9a0', '#f3c63c', '#c08a1a')} stroke="#a9781a" stroke-width="4"/><circle cx="126" cy="150" r="76" fill="none" stroke="#a9781a" stroke-width="5"/><circle cx="126" cy="150" r="48" fill="none" stroke="#a9781a" stroke-width="5"/><circle cx="126" cy="150" r="20" fill="#a9781a"/>` + ring(24, (a) => `<path d="M126 46V${58}" transform="rotate(${a} 126 150)" stroke="#2a2833" stroke-width="4"/>`),
    'Pin Cushion': (f) => [[96, 60, -20, '#3f77b3'], [150, 40, 0, '#f3b622'], [204, 60, 20, '#3f8461'], [124, 84, -8, '#fffdf3']].map(([x, y, a, c]) => `<g transform="rotate(${a} ${x} ${y})"><path d="M${x} ${y}V${y + 90}" stroke="#87929d" stroke-width="5"/><circle cx="${x}" cy="${y}" r="14" fill="${c}" stroke="#2a2833" stroke-width="2.500"/></g>`).join('') + `<ellipse cx="150" cy="188" rx="122" ry="82" ${f(...RED)}/><path d="M150 112C116 140 108 230 128 266M150 112C184 140 192 230 172 266M150 112C94 118 46 156 34 206M150 112C206 118 254 156 266 206" stroke="#8a2026" stroke-width="5" fill="none"/><path d="M150 112C126 92 122 116 132 122 108 116 106 136 130 138 142 134 158 134 170 138 194 136 192 116 168 122 178 116 174 92 150 112Z" ${f(...G1)}/>`
  };

  /* Append new faces here because Memory Match saves their array positions. */
  const extra = {
    flower: {
      'Lily of the Valley': (f) => stem('M136 282C134 210 140 100 206 50', 9) + leaf(f, 130, 270, -48, 1.25) +
        [[184, 75], [163, 111], [149, 151]].map(([x, y]) => line(`M${x} ${y}q28 -16 40 4`, 6) +
          p(`M${x + 26} ${y + 2}q-12 16 -11 32q7 9 13 3q8 8 16 0q7 5 13 -4q0 -17 -12 -31Z`, f(...CREAM), 'stroke="#5d735d" stroke-width="3"')).join('')
    },
    kitchen: {
      Colander: (f) => line('M76 112C18 84 8 154 61 166M224 112C282 84 292 154 239 166', 14, '#74808b') +
        p('M48 116H252C244 205 208 227 150 227S56 205 48 116Z', f(...STEEL)) +
        `<ellipse cx="150" cy="116" rx="102" ry="25" ${f('#dce3ea', '#83909d', '#626d79')}/><rect x="105" y="220" width="90" height="18" rx="9" fill="#74808b"/>` +
        [[86, 161], [118, 161], [150, 161], [182, 161], [214, 161], [102, 187], [134, 187], [166, 187], [198, 187], [134, 210], [166, 210]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#4d5660"/>`).join('')
    },
    garden: {
      Rake: (f) => `<g transform="rotate(-22 150 150)"><rect x="141" y="20" width="18" height="222" rx="9" ${f(...WOOD)}/><rect x="76" y="208" width="148" height="20" rx="10" ${f(...STEEL)}/><path d="M88 220V262M112 220V268M137 220V270M163 220V270M188 220V268M212 220V262" stroke="#74808b" stroke-width="10" stroke-linecap="round"/></g>`
    },
    tea: {
      Crumpet: (f) => `<ellipse cx="150" cy="227" rx="130" ry="30" ${f(...CREAM)} stroke="#b7a272" stroke-width="3"/>` +
        p('M51 152H249V192C249 220 203 235 150 235S51 220 51 192Z', f('#e4ad65', '#bf803e', '#8f5625')) +
        `<ellipse cx="150" cy="152" rx="99" ry="57" ${f('#ffe1a6', '#edbb73', '#c58a43')}/>` +
        [[100, 132], [133, 117], [176, 125], [207, 149], [103, 164], [153, 149], [135, 179], [176, 177]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="5" fill="#93602f"/>`).join('')
    },
    sewing: {
      Zip: (f) => `<g transform="rotate(22 150 150)"><rect x="106" y="30" width="88" height="240" rx="8" ${f(...BLUE)}/><path d="M125 47V253M175 47V253" stroke="#dce3ea" stroke-width="3" stroke-dasharray="4 6"/>` +
        Array.from({ length: 13 }, (_, i) => `<rect x="${i % 2 ? 138 : 145}" y="${70 + i * 14}" width="17" height="9" rx="2.500" ${f(...STEEL)}/>`).join('') +
        `<path d="M132 54H168L162 92H138Z" ${f(...STEEL)} stroke="#4d5660" stroke-width="3"/><rect x="142" y="76" width="16" height="35" rx="8" fill="none" stroke="#4d5660" stroke-width="5"/></g>`
    }
  };
  const names = { 'kitchen-teapot': 'Plain Teapot', 'tea-teapot': 'Striped Teapot' };
  const list = (set, kind) => Object.keys(set).map((name) => {
    const id = kind + '-' + name.toLowerCase().replace(/ /g, '-');
    return { id, name: names[id] || name, kind, src: pic(set[name]) };
  });
  return [...list(fruit, 'fruit'), ...list(flower, 'flower'), ...list(kitchen, 'kitchen'), ...list(garden, 'garden'), ...list(tea, 'tea'), ...list(sewing, 'sewing'),
    ...Object.entries(extra).flatMap(([kind, set]) => list(set, kind))];
})();
