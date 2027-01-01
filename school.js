const course = (() => {
  const el = id => document.getElementById(id);
  const profiles = createProfiles(switchProfile, warn);
  // Keep the original keys for the first child, including pre-profile installations.
  function profileKey(base) {
    const id = profiles.current.id;
    return id === 'first' ? base : base + '.' + id;
  }
  const alphabetKey = () => profileKey('arabic_alphabet_card_index');
  let key = profileKey('arabic.course.v1');
  let state = restoreCourse(null);
  let reviewing = false;
  let extra = null;
  let current = 0;
  let lastSaved = null;
  let warningTimer;
  function warn() {
    el('warning').hidden = false;
    clearTimeout(warningTimer);
    warningTimer = setTimeout(() => el('warning').hidden = true, 4000);
  }
  function loadProfile() {
    key = profileKey('arabic.course.v1');
    lastSaved = null;
    try { lastSaved = localStorage.getItem(key); } catch { warn(); }
    state = restoreCourse(lastSaved);
    current = state.last;
  }
  function switchProfile() {
    loadProfile();
    home();
  }
  loadProfile();

  function save() {
    state.last = current;
    try {
      const raw = JSON.stringify(state);
      localStorage.setItem(key, raw);
      lastSaved = raw;
    } catch { warn(); }
  }

  // A suspended tab may have missed storage events while another tab was studying.
  function syncProgress() {
    let raw;
    try { raw = localStorage.getItem(key); } catch { return; }
    if (raw === lastSaved) return;
    lastSaved = raw;
    state = restoreCourse(raw);
    current = state.last;
    document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());
    home();
  }
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) syncProgress();
  });
  window.addEventListener('pageshow', syncProgress);
  window.addEventListener('focus', syncProgress);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncProgress();
  });

  function show(id) {
    voice.stop();
    if (el('soundPanel').open) el('soundPanel').close();
    el('school').hidden = id === 'study';
    for (const screen of ['study','home','exam','result','stats','vocabulary','builder']) el(screen).hidden = screen !== id;
  }

  const symbols = {
    locked: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3"/>',
    passed: '<path d="M4 12l5 5L20 6"/>',
    open: '<path d="M9 5l7 7-7 7"/>'
  };
  function home() {
    extra = null;
    reviewing = false;
    show('home');
    const first = state.best.findIndex(score => score < 10);
    const done = first < 0 ? 7 : first;
    el('hardCount').textContent = hard().length || '';
    el('wordsBtn').classList.toggle('locked',done < 7);
    el('wordsBtn').title = done < 7 ? 'После седьмого урока' : 'Первые десять слов';
    el('completed').textContent = done + ' из 7';
    el('catalog').replaceChildren();
    state.best.forEach((best,i) => {
      const session = state.sessions[i];
      const btn = document.createElement('button');
      const status = i > done ? 'locked' : i < done ? 'passed' : 'open';
      btn.disabled = status === 'locked';
      btn.className = 'lesson ' + status + (i === done ? ' current' : '');
      const hint = session?.closing ? 'Повторение' : session?.questions ? 'Тест ' + (session.step + 1) + '/12' :
        session ? 'Дальше' : best !== null ? best + ' из 12' : btn.disabled ? 'Закрыт' : 'Начать';
      if (best !== null) btn.title = 'Лучший результат — ' + best + ' из 12';
      const sample = letters.slice(i*4,i*4+4).map(x => '<b>'+x.letter+'</b>').join('');
      btn.innerHTML = `<span class="num">${i+1}</span><span class="meta"><strong>Урок ${i+1}</strong><small>${hint}</small></span>
        <span class="sample" lang="ar" dir="rtl">${sample}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[status]}</svg>`;
      btn.onclick = () => {
        current = i;
        if (session?.questions) { save(); prepare(); }
        else cards(i, session?.offset ?? 0);
      };
      el('catalog').append(btn);
    });
  }

  function cards(lesson, offset = 0) {
    if (lesson === null) activity();
    if (lesson !== null) {
      current = lesson;
      saveCard(offset);
    }
    show('study');
    el('study').dispatchEvent(new CustomEvent('openCards',{detail:{lesson,offset}}));
  }
  function saveCard(offset) {
    touchDay(state);
    state.sessions[current] = {offset};
    save();
  }
  function test() {
    state.sessions[current] = {questions:makeQuiz(current), step:0, answers:[], pending:[]};
    save();
    prepare();
  }
  function label(node,index,arabic) {
    node.lang = arabic ? 'ar' : 'ru';
    node.dir = arabic ? 'rtl' : 'ltr';
    node.textContent = arabic ? letters[index].letter : letters[index].name;
  }
  const hard = () => state.errors.flatMap((n,i) => n > 0 && state.runs[i] < 3 ? [i] : [])
    .sort((a,b) => state.errors[b] - state.errors[a] || a - b);

  function recordAnswer(target, correct) {
    state.turn++;
    state.previous = target;
    if (correct) {
      state.runs[target]++;
      state.due[target] = 0;
    } else {
      state.errors[target]++;
      state.runs[target] = 0;
      state.due[target] = state.turn + 2;
    }
    activity();
  }
  function earAnswer(target, correct) {
    recordAnswer(target, correct);
    el('hardCount').textContent = hard().length || '';
  }
  // Only count intervening questions in this attempt, even if another lesson is opened.
  function recordRetry(session, target, wrong) {
    session.pending = session.pending.filter(item => item.target !== target);
    for (const item of session.pending) item.wait = Math.max(0, item.wait - 1);
    if (wrong && Math.floor(target / 4) === current) session.pending.push({target, wait:2});
  }
  function closingReview(session) {
    // Freeze the queue so mistakes in the bonus round cannot prolong it indefinitely.
    const pending = session.pending.map(item => ({...item}));
    const pool = [0,1,2,3].map(i => current * 4 + i);
    const questions = [];
    let previous = state.previous, slot = state.slot;
    while (pending.length) {
      const available = pool.filter(i => !pending.some(item => item.target === i));
      const ready = available.length ? pending.findIndex(item => !item.wait) : 0;
      const target = ready >= 0 ? pending.splice(ready,1)[0].target :
        (shuffle(available).find(i => i !== previous) ?? available[0]);
      slot = shuffle([0,1,2,3].filter(i => i !== slot))[0];
      questions.push(makeQuestion(target, questions.length % 2 === 1, slot));
      previous = target;
      for (const item of pending) item.wait = Math.max(0, item.wait - 1);
    }
    return {questions,step:0,answers:[]};
  }
  function prepare() {
    const difficult = hard();
    const session = state.sessions[current];
    extra = null;
    if (!reviewing && session.closing) return question();
    if (reviewing && !difficult.length) return stats(true);
    const regular = reviewing ? null : session.questions[session.step];
    if (regular && session.answers.length > session.step) return question();
    // Listening covers the whole alphabet. Do not introduce future letters in a lesson.
    const ready = difficult.filter(i => (reviewing || i < (current+1)*4) && state.due[i] && state.due[i] <= state.turn)
      .sort((a,b) => state.due[a] - state.due[b]);
    let target = ready[0];
    // Let a scored question through only while the oldest retry can still wait.
    if (regular && session.practiced && state.due[regular.target] <= state.turn &&
        state.turn - state.due[target] < 2) target = undefined;
    if (reviewing && target === undefined) {
      target = shuffle(difficult.filter(i => !state.due[i] && i !== state.previous))[0];
    }
    // Two intervening questions. A due letter may already be the next scored question.
    if (target === undefined && (reviewing || state.due[regular.target] > state.turn)) {
      const base = reviewing ? Math.floor(difficult[0]/4)*4 : current*4;
      const pool = [base,base+1,base+2,base+3].filter(i => !state.due[i] && i !== state.previous);
      target = shuffle(pool)[0] ?? difficult[0];
      if (reviewing && difficult.length === 1 && !state.due[difficult[0]]) target = difficult[0];
    }
    if (target !== undefined && target !== regular?.target) {
      const slot = shuffle([0,1,2,3].filter(i => i !== state.slot && (!regular || i !== regular.options.indexOf(regular.target))))[0];
      extra = {questions:[makeQuestion(target, state.turn % 2 === 1, slot)],step:0,answers:[]};
    }
    question();
  }
  function question() {
    show('exam');
    const session = state.sessions[current];
    const closing = !reviewing && session?.closing;
    const {questions,step,answers} = extra || closing || session;
    const q = questions[step];
    const selected = answers[step];
    const answered = selected !== undefined;
    el('testTitle').textContent = closing ? 'Закрепление' : extra ? 'Повторение' : 'Урок ' + (current+1);
    el('count').textContent = extra ? (state.errors[q.target] ? Math.min(3,state.runs[q.target])+' / 3' : 'Разминка') : (step+1) + ' / ' + questions.length;
    el('track').innerHTML = questions.map((item,i) =>
      '<i class="' + (i < answers.length ? answers[i] === item.target ? 'right' : 'wrong' : i === step ? 'now' : '') + '"></i>').join('');
    el('instruction').textContent = q.reverse ? 'Выбери букву' : 'Как называется буква?';
    label(el('prompt'),q.target,!q.reverse);
    el('feedback').replaceChildren();
    el('answers').replaceChildren();
    el('answers').dir = q.reverse ? 'rtl' : 'ltr';
    // Keep the intended physical answer position when the grid changes direction.
    const [a,b,c,d] = q.options;
    const choices = q.reverse ? [b,a,d,c] : q.options;
    choices.forEach(index => {
      const button = document.createElement('button');
      label(button,index,q.reverse);
      button.disabled = answered;
      if (answered && index === q.target) button.className = 'right';
      if (answered && index === selected && index !== q.target) button.className = 'wrong';
      button.onclick = () => {
        if (answers.length !== step) return;
        answers.push(index);
        if (!reviewing && !closing) recordRetry(session, q.target, index !== q.target);
        if (extra && !reviewing) state.sessions[current].practiced = true;
        state.slot = q.options.indexOf(q.target);
        recordAnswer(q.target, index === q.target);
        question();
        el('advance').focus({preventScroll:true});
      };
      el('answers').append(button);
    });
    if (answered) {
      const correct = selected === q.target;
      el('feedback').textContent = correct ? '✓ Верно!' : 'Верный ответ — ';
      if (!correct) {
        const answer = document.createElement('b');
        label(answer,q.target,q.reverse);
        el('feedback').append(answer);
      }
    }
    el('advance').disabled = !answered;
    const finalStep = !extra && step === questions.length - 1;
    el('advance').textContent = finalStep ? (!closing && session.pending.length ? 'К закреплению' : 'Результат') :
      reviewing && !hard().length ? 'Готово' : 'Дальше';
  }
  el('advance').onclick = () => {
    if (extra) return prepare();
    const session = state.sessions[current];
    const part = session.closing || session;
    if (part.answers.length !== part.step+1) return;
    if (part.step < part.questions.length - 1) {
      delete session.practiced;
      part.step++;
      save();
      prepare();
      el('answers').firstChild.focus({preventScroll:true});
      return;
    }
    if (!session.closing && session.pending.length) {
      session.closing = closingReview(session);
      save();
      return question();
    }
    const score = session.questions.filter((q,i) => q.target === session.answers[i]).length;
    state.best[current] = Math.max(state.best[current] ?? 0,score);
    state.sessions[current] = null;
    save();
    show('result');
    const passed = score >= 10;
    el('resultLesson').textContent = 'Урок ' + (current+1);
    el('score').textContent = score + ' / 12';
    el('outcome').textContent = passed ? 'Урок пройден!' : 'Попробуй ещё раз';
    el('message').textContent = passed ? current === 6 ? 'Все семь уроков пройдены!' : 'Доступен урок ' + (current+2) :
      state.best[current] >= 10 ? 'Прошлый зачёт сохранён.' : 'Для зачёта нужно 10 верных ответов.';
    const next = passed && current < 6;
    el('continue').textContent = next ? 'К уроку ' + (current+2) : 'Повторить тест';
    el('continue').onclick = () => {
      if (!next) return test();
      const session = state.sessions[++current];
      if (session?.questions) {save(); prepare();}
      else cards(current,session?.offset);
    };
    el('repeat').textContent = next ? 'Повторить тест' : 'Повторить карточки';
    el('repeat').onclick = () => next ? test() : cards(current);
  };
  function activity() {
    touchDay(state);
    save();
  }
  let midnightTimer;
  function refreshDays() {
    clearTimeout(midnightTimer);
    if (el('stats').hidden) return;
    const now = new Date();
    el('days').textContent = [0,1].includes(localDay(now)-state.day) ? state.streak : 0;
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()+1);
    midnightTimer = setTimeout(refreshDays, midnight - now + 100);
  }
  window.addEventListener('focus', refreshDays);
  window.addEventListener('pageshow', refreshDays);
  document.addEventListener('visibilitychange', refreshDays);
  function stats(review = false) {
    reviewing = false;
    extra = null;
    show('stats');
    const list = hard();
    const known = letters.filter((_,i) => state.best[Math.floor(i/4)] >= 10 && !list.includes(i));
    el('statsTitle').textContent = review ? 'Повторить трудные' : 'Прогресс';
    el('learned').textContent = known.length + ' / 28';
    refreshDays();
    el('hardTitle').textContent = list.length ? 'Трудные буквы · ' + list.length : 'Трудных букв пока нет';
    el('detail').textContent = list.length ? 'Для каждой буквы нужно 3 верных ответа подряд.' : 'Здесь появятся буквы, в которых были ошибки.';
    el('hardList').replaceChildren();
    list.forEach(i => {
      const b = document.createElement('button');
      label(b,i,true);
      b.onclick = () => {
        el('detail').textContent = letters[i].name + ' · Ошибок ' + state.errors[i] + ' · Подряд ' + state.runs[i] + ' из 3';
      };
      el('hardList').append(b);
    });
    el('practice').textContent = list.length ? 'Повторить трудные' : 'К урокам';
    el('practice').onclick = () => {
      if (!list.length) return home();
      reviewing = true;
      prepare();
    };
    el('reset').hidden = review;
  }
  el('reset').onclick = () => {
    if (!confirm('Начать заново? Будет удалён только прогресс профиля «' + profiles.current.name + '».')) return;
    state = restoreCourse(null);
    current = 0;
    try {
      localStorage.removeItem(key);
      lastSaved = null;
      localStorage.removeItem(alphabetKey());
    } catch { warn(); }
    home();
  };
  el('statsBtn').onclick = () => stats();
  el('reviewBtn').onclick = () => stats(true);
  function word(delta) {
    if (!state.best.every(score => score >= 10)) {
      alert('Пройди все семь уроков, чтобы открыть первые десять слов.');
      return;
    }
    show('vocabulary');
    state.word = (state.word + delta + words.length) % words.length;
    const entry = words[state.word];
    el('wordCount').textContent = (state.word+1) + ' / 10';
    el('whole').textContent = entry.word;
    el('parts').replaceChildren(...Array.from(entry.word, char => {
      const part = document.createElement('span');
      part.textContent = char;
      return part;
    }));
    el('translation').textContent = 'Показать перевод';
    el('wordCard').setAttribute('aria-pressed','false');
    activity();
  }
  el('wordCard').onclick = () => {
    const reveal = el('wordCard').getAttribute('aria-pressed') === 'false';
    el('translation').textContent = reveal ? words[state.word].translation : 'Показать перевод';
    el('wordCard').setAttribute('aria-pressed',String(reveal));
    if (reveal) voice.playWord(state.word);
    else voice.stop();
    activity();
  };
  el('wordReplay').onclick = () => voice.playWord(state.word);
  el('wordsBtn').onclick = () => word(0);
  const startGame = createWordGame(el, round => {
    state.round = round;
    activity();
  });
  el('startGame').onclick = () => {
    if (!state.best.every(score => score >= 10)) return;
    show('builder');
    startGame(state.word, state.round);
  };
  el('toWords').onclick = () => word(0);
  el('wordNext').onclick = () => word(1);
  el('wordPrev').onclick = () => word(-1);
  document.querySelectorAll('.leave').forEach(button => button.onclick = home);
  el('alphabetBtn').onclick = () => cards(null);
  el('home').querySelector('.brand').prepend(el('study').querySelector('header > svg').cloneNode(true));
  home();
  return {test,saveCard,activity,alphabetKey,earAnswer};
})();
