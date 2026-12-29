/* Quiz: ten questions that get harder, four answers each. */
G.games.push({
  id: 'quiz', name: 'Quiz',
  start(stage) {
    const game = this, all = QUIZ.flat(), LONG = 10;
    /* A question is known by its own words, so adding more never upsets a quiz she has started. */
    const find = (id) => all.find((q) => q[0] === id), step = G.store.get('smooth.quiz', 1), hard = RULES.whole(step, 99) ? Math.min(4, step) : 1;
    let s = G.store.get('play.quiz', null);
    const ok = s && Array.isArray(s.ids) && s.ids.length === LONG && new Set(s.ids).size === LONG && s.ids.every(find) && Array.isArray(s.marks) && s.marks.length <= LONG && s.marks.every((m) => m === 0 || m === 1);
    if (!ok) {
      /* More of the harder ones as her scores go up. */
      const [a, b] = [[5, 4], [3, 4], [2, 4], [1, 4], [0, 4]][hard];
      const from = (k, n) => G.deal('quiz' + k, QUIZ[k].map((q) => q[0]), n);
      s = { ids: [...from(0, a), ...from(1, b), ...from(2, LONG - a - b)], marks: [] };
    }
    const wrap = G.el('div', 'quiz-page'); stage.className = 'centre'; stage.append(wrap);

    function ask() {
      G.store.set('play.quiz', s);
      const n = s.marks.length, [question, right, ...wrong] = find(s.ids[n]);
      wrap.innerHTML = `<h2>${question}</h2><div class="answers"></div><div class="quiz-foot"></div><div class="dots" aria-hidden="true">${s.ids.map((_, i) => `<i class="${i < n ? (s.marks[i] ? 'is-done' : 'is-wrong') : i === n ? 'is-now' : ''}"></i>`).join('')}</div>`;
      const box = wrap.querySelector('.answers'), foot = wrap.querySelector('.quiz-foot'), done = s.marks.reduce((a, b) => a + b, 0);
      G.say(`Question ${n + 1} of ${LONG}` + (n ? `. ${done} right so far.` : ''));
      const buttons = G.shuffle([right, ...wrong]).map((text) => { const b = G.el('button', 'answer', `<span>${text}</span>`); b.dataset.text = text; box.append(b); G.onTap(b, () => answer(b, text)); return b; });
      const best = buttons.find((b) => b.dataset.text === right);
      const half = G.tools([['Take two away', () => { G.sound.tap(); G.shuffle(buttons.filter((b) => b !== best)).slice(0, 2).forEach((b) => { b.disabled = true; b.classList.add('is-out'); }); half.classList.add('is-off'); }]]);
      foot.append(half);
      function answer(b, text) {
        const good = text === right; s.marks.push(good ? 1 : 0);
        buttons.forEach((x) => { x.disabled = true; if (x === best) x.classList.add('is-right'); else x.classList.add(x === b ? 'is-chosen' : 'is-out'); });
        wrap.querySelectorAll('.dots i')[n].className = good ? 'is-done' : 'is-wrong';
        if (good) G.sound.good(); else G.sound.no();
        G.say(good ? ['Correct!', 'That’s right!', 'Spot on!', 'Well done!'][n % 4] : 'Good try. The answer is in green.');
        if (s.marks.length === LONG) score();
        G.store.set('play.quiz', s);
        foot.textContent = ''; const go = G.el('button', 'btn btn-main go', s.marks.length < LONG ? 'Next question' : 'See your score'); foot.append(go);
        G.onTap(go, () => { G.sound.tap(); G.pause(250); if (s.marks.length < LONG) ask(); else end(); });
        G.pause(450); G.hint.set(() => go);
      }
      G.hint.stop();
    }
    function score() {
      const n = s.marks.reduce((a, b) => a + b, 0), was = G.store.count('level.quiz'); s.was = was;
      G.store.set('level.quiz', Math.max(was, n)); G.store.set('smooth.quiz', n > 7 ? Math.min(4, hard + 1) : n < 5 ? Math.max(0, hard - 1) : hard);
    }
    function end() {
      const n = s.marks.reduce((a, b) => a + b, 0), was = RULES.whole(s.was, 11) ? s.was : 0;
      wrap.innerHTML = `<p class="score"><b>${n}</b> out of ${LONG}</p><p class="best">${n > was && was ? 'That’s your best score yet!' : was ? `Your best so far is ${Math.max(was, n)}.` : 'A new quiz is ready when you are.'}</p>`;
      (n > 6 ? G.win : G.finish)(n === LONG ? 'Full marks!' : n > 7 ? 'Excellent!' : n > 4 ? 'Well played!' : 'Tricky questions, those!', 'Play again', () => { G.store.del('play.quiz'); G.open(game); });
    }
    if (s.marks.length < LONG) ask(); else end();
  }
});
