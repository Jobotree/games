/* Quiz: ten questions that get harder, four answers each. QUIZ_MIX says how
   many of each difficulty. Hiding two answers three or more times keeps the next
   quiz from getting harder, once. */
G.games.push({
  id: 'quiz', name: 'Quiz',
  start(stage) {
    const game = this, all = QUIZ.flat(), LONG = 10;
    /* A question is known by its own words, so adding more never upsets a quiz she has started. */
    const find = (id) => all.find((q) => q[0] === id), top = QUIZ_MIX.length - 1;
    /* step.quiz: which mix she is on. An older save, smooth.quiz, counted from two mixes higher. */
    const step = G.store.get('step.quiz', null), old = G.store.get('smooth.quiz', null);
    const hard = RULES.whole(step, top + 1) ? step : Math.min(top, RULES.whole(old, 99) ? old + 2 : 3);
    let s = G.store.get('play.quiz', null);
    const ok = s && Array.isArray(s.ids) && s.ids.length === LONG && new Set(s.ids).size === LONG && s.ids.every(find) && Array.isArray(s.marks) && s.marks.length <= LONG && s.marks.every((m) => m === 0 || m === 1);
    if (!ok) {
      /* More of the harder ones as her scores go up. */
      const [a, b] = QUIZ_MIX[hard];
      const from = (k, n) => G.deal('quiz' + k, QUIZ[k].map((q) => q[0]), n);
      s = { ids: [...from(0, a), ...from(1, b), ...from(2, LONG - a - b)], marks: [] };
    }
    const wrap = G.el('div', 'quiz-page'); stage.className = 'centre'; stage.append(wrap);
    s.halves = RULES.whole(s.halves, 99) ? s.halves : 0;
    const keep = () => G.store.set('play.quiz', s);

    /* The question on the screen, exactly as she left it: the order of the answers,
       any she has hidden, and the one she chose. */
    function shown() {
      const v = s.view;
      if (!v || typeof v !== 'object') return null;
      const n = typeof v.chosen === 'string' ? s.marks.length - 1 : s.marks.length, q = find(s.ids[n]);
      if (!q || v.id !== s.ids[n]) return null;
      const [, right, ...wrong] = q;
      const fits = Array.isArray(v.order) && v.order.length === 4 && [right, ...wrong].every((a) => v.order.includes(a)) &&
        Array.isArray(v.out) && v.out.length <= 2 && v.out.every((a) => wrong.includes(a)) &&
        (v.chosen === null || (v.order.includes(v.chosen) && s.marks[n] === (v.chosen === right ? 1 : 0)));
      return fits ? v : null;
    }

    function ask() {
      let v = shown();
      const n = v && v.chosen !== null ? s.marks.length - 1 : s.marks.length, [question, right, ...wrong] = find(s.ids[n]);
      if (!v) v = s.view = { id: s.ids[n], order: G.shuffle([right, ...wrong]), out: [], chosen: null };
      keep();
      wrap.innerHTML = `<h2>${question}</h2><div class="answers"></div><div class="quiz-foot"></div><div class="dots" aria-hidden="true">${s.ids.map((_, i) => `<i class="${i < n ? (s.marks[i] ? 'is-done' : 'is-wrong') : i === n ? 'is-now' : ''}"></i>`).join('')}</div>`;
      const box = wrap.querySelector('.answers'), foot = wrap.querySelector('.quiz-foot'), done = s.marks.reduce((a, b) => a + b, 0);
      G.say(`Question ${n + 1} of ${LONG}` + (n ? `. ${done} right so far.` : ''));
      const buttons = v.order.map((text) => { const b = G.el('button', 'answer', `<span>${text}</span>`); b.dataset.text = text; box.append(b); G.onTap(b, () => answer(text)); return b; });
      const best = buttons.find((b) => b.dataset.text === right);
      const half = G.tools([['Hide two answers', () => {
        G.sound.tap(); v.out = G.shuffle(wrong).slice(0, 2); s.halves = Math.min(98, s.halves + 1); keep(); hide();
      }]]);
      foot.append(half);
      function hide() {
        if (!v.out.length) return;
        buttons.filter((b) => v.out.includes(b.dataset.text)).forEach((b) => { b.disabled = true; b.classList.add('is-out'); }); half.classList.add('is-off');
      }
      function answer(text) {
        const good = text === right; s.marks.push(good ? 1 : 0); v.chosen = text;
        if (good) G.sound.good(); else G.sound.no();
        if (s.marks.length === LONG) score();
        keep(); reveal();
        if (!G.calm.matches && best.animate) best.animate([{ transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
        G.pause(450);
      }
      /* The answered question stays put until she taps to move on. */
      function reveal() {
        const good = v.chosen === right;
        buttons.forEach((x) => { x.disabled = true; if (x === best) x.classList.add('is-right'); else x.classList.add(x.dataset.text === v.chosen ? 'is-chosen' : 'is-out'); });
        wrap.querySelectorAll('.dots i')[n].className = good ? 'is-done' : 'is-wrong';
        G.say(good ? ['That’s right.', 'Well done.', 'Yes, that’s right.', 'Correct.'][n % 4] : 'The answer is in green.');
        foot.textContent = ''; const go = G.el('button', 'btn btn-main go', s.marks.length < LONG ? 'Next question' : 'See your score'); foot.append(go);
        go.style.animation = 'none';
        G.onTap(go, () => { G.sound.tap(); G.pause(250); delete s.view; if (s.marks.length < LONG) ask(); else end(); });
        G.hint.set(() => go);
      }
      G.hint.stop();
      if (v.chosen !== null) reveal(); else hide();
    }
    function score() {
      const n = s.marks.reduce((a, b) => a + b, 0), was = G.store.count('level.quiz'); s.was = was;
      const same = n > 7 && s.halves >= 3 && G.store.get('again.quiz', false) !== true; G.store.set('again.quiz', same);
      G.store.set('level.quiz', Math.max(was, n)); G.store.set('step.quiz', n > 7 && !same ? Math.min(top, hard + 1) : n < 5 ? Math.max(0, hard - 1) : hard);
    }
    function end() {
      const n = s.marks.reduce((a, b) => a + b, 0), was = RULES.whole(s.was, 11) ? s.was : 0;
      wrap.innerHTML = `<p class="score"><b>${n}</b> out of ${LONG}</p><p class="best">${n > was && was ? 'That’s your best score yet!' : was ? `Your best so far is ${Math.max(was, n)}.` : 'A new quiz is ready when you are.'}</p>`;
      (n > 6 ? G.win : G.finish)(n === LONG ? 'Full marks!' : n > 7 ? 'Excellent!' : n > 4 ? 'Well played!' : 'You’ve finished the quiz.', 'Play again', () => { G.store.del('play.quiz'); G.open(game); });
    }
    /* (once all ten are answered, coming back shows the score) */
    if (s.marks.length < LONG) ask(); else end();
  }
});
