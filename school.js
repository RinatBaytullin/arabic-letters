const course = (() => {
  const el = id => document.getElementById(id);
  const key = 'arabic.course.v1';
  const empty = () => ({best: Array(7).fill(null), errors: Array(28).fill(0), sessions: Array(7).fill(null), last: 0});
  let state = empty();
  let current = 0;
  let warningTimer;
  function warn() {
    el('warning').hidden = false;
    clearTimeout(warningTimer);
    warningTimer = setTimeout(() => el('warning').hidden = true, 4000);
  }
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && saved.best?.length === 7 && saved.sessions?.length === 7 && saved.errors?.length === 28) state = saved;
  } catch { warn(); }

  function save() {
    state.last = current;
    try { localStorage.setItem(key, JSON.stringify(state)); } catch { warn(); }
  }

  function show(id) {
    el('school').hidden = id === 'study';
    for (const screen of ['study','home','exam','result']) el(screen).hidden = screen !== id;
  }

  const symbols = {
    locked: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3"/>',
    passed: '<path d="M4 12l5 5L20 6"/>',
    open: '<path d="M9 5l7 7-7 7"/>'
  };
  function home() {
    show('home');
    const first = state.best.findIndex(score => score < 10);
    const done = first < 0 ? 7 : first;
    el('completed').textContent = 'Пройдено ' + done + ' из 7';
    el('catalog').replaceChildren();
    state.best.forEach((best,i) => {
      const session = state.sessions[i];
      const btn = document.createElement('button');
      const status = i > done ? 'locked' : i < done ? 'passed' : 'open';
      btn.disabled = status === 'locked';
      btn.className = 'lesson ' + status + (i === done ? ' current' : '');
      const hint = session?.questions ? 'Тест ' + (session.step + 1) + '/12' :
        session ? 'Дальше' : best !== null ? best + ' из 12' : btn.disabled ? 'Закрыт' : 'Начать';
      if (best !== null) btn.title = 'Лучший результат — ' + best + ' из 12';
      const sample = letters.slice(i*4,i*4+4).map(x => '<b>'+x.letter+'</b>').join('');
      btn.innerHTML = `<span class="num">${i+1}</span><span class="meta"><strong>Урок ${i+1}</strong><small>${hint}</small></span>
        <span class="sample" lang="ar" dir="rtl">${sample}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[status]}</svg>`;
      btn.onclick = () => {
        current = i;
        if (session?.questions) { save(); question(); }
        else cards(i, session?.offset ?? 0);
      };
      el('catalog').append(btn);
    });
  }

  function cards(lesson, offset = 0) {
    if (lesson !== null) {
      current = lesson;
      saveCard(offset);
    }
    show('study');
    el('study').dispatchEvent(new CustomEvent('openCards',{detail:{lesson,offset}}));
  }
  function saveCard(offset) {
    state.sessions[current] = {offset};
    save();
  }
  function test() {
    state.sessions[current] = {questions:makeQuiz(current), step:0, answers:[]};
    save();
    question();
  }
  function label(node,index,arabic) {
    node.lang = arabic ? 'ar' : 'ru';
    node.dir = arabic ? 'rtl' : 'ltr';
    node.textContent = arabic ? letters[index].letter : letters[index].name;
  }
  function question() {
    show('exam');
    const {questions,step,answers} = state.sessions[current];
    const q = questions[step];
    const selected = answers[step];
    const answered = selected !== undefined;
    el('testTitle').textContent = 'Урок ' + (current+1);
    el('count').textContent = (step+1) + ' / 12';
    el('track').innerHTML = questions.map((item,i) =>
      '<i class="' + (i < answers.length ? answers[i] === item.target ? 'right' : 'wrong' : i === step ? 'now' : '') + '"></i>').join('');
    el('instruction').textContent = q.reverse ? 'Выбери букву' : 'Как называется буква?';
    label(el('prompt'),q.target,!q.reverse);
    el('feedback').replaceChildren();
    el('answers').replaceChildren();
    q.options.forEach(index => {
      const button = document.createElement('button');
      label(button,index,q.reverse);
      button.disabled = answered;
      if (answered && index === q.target) button.className = 'right';
      if (answered && index === selected && index !== q.target) button.className = 'wrong';
      button.onclick = () => {
        if (answers.length !== step) return;
        answers.push(index);
        if (index !== q.target) state.errors[q.target]++;
        save();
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
    el('advance').textContent = step === 11 ? 'Результат' : 'Дальше';
  }
  el('advance').onclick = () => {
    const session = state.sessions[current];
    if (session.answers.length !== session.step+1) return;
    if (session.step < 11) {
      session.step++;
      save();
      question();
      el('answers').firstChild.focus({preventScroll:true});
      return;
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
      if (session?.questions) {save(); question();}
      else cards(current,session?.offset);
    };
    el('repeat').textContent = next ? 'Повторить тест' : 'Повторить карточки';
    el('repeat').onclick = () => next ? test() : cards(current);
  };
  document.querySelectorAll('.leave').forEach(button => button.onclick = home);
  el('alphabetBtn').onclick = () => cards(null);
  el('home').querySelector('.brand').prepend(el('study').querySelector('header > svg').cloneNode(true));
  home();
  return {test,saveCard};
})();
