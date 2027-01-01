(() => {
  const el = id => document.getElementById(id);
  const panel = el('soundPanel');
  const menu = el('soundMenu');
  const game = el('earGame');
  const all = el('playAll');
  const train = el('trainEar');
  const next = el('earNext');
  const options = el('earOptions');
  const toggles = [el('soundToggle')];
  for (const screen of ['vocabulary', 'builder']) {
    const toggle = el('soundToggle').cloneNode(true);
    toggle.id = screen + 'Mute';
    toggle.className = 'wordMute';
    el(screen).querySelector('.bar').append(toggle);
    toggles.push(toggle);
  }
  let playing = false, timer, targets, step, score;

  function stop() {
    clearTimeout(timer);
    voice.stop();
    playing = false;
    all.textContent = 'Слушать весь алфавит';
    menu.classList.remove('listening');
  }
  function updateMute() {
    for (const id of ['muteVoice','cardMute']) {
      const button = el(id);
      button.textContent = voice.muted ? 'Включить звук' : 'Выключить звук';
    }
    all.disabled = train.disabled = el('replay').disabled = voice.muted;
    el('wordReplay').disabled = el('gameReplay').disabled = voice.muted;
    for (const toggle of toggles) {
      toggle.classList.toggle('muted', voice.muted);
      toggle.title = el('cardMute').textContent;
      toggle.setAttribute('aria-label', toggle.title);
    }
    el('voiceNotice').hidden = true;
  }
  function toggleSound() {
    stop();
    voice.toggle();
    updateMute();
    el('soundError').textContent = '';
  }
  for (const button of [...toggles, el('muteVoice'), el('cardMute')]) button.onclick = toggleSound;
  updateMute();
  function display(i) {
    el('soundGlyph').textContent = letters[i].letter;
    el('soundName').textContent = letters[i].name;
    el('soundCount').textContent = (i+1)+' / '+letters.length;
  }
  function failure() {
    stop();
    el('soundError').textContent = 'Нет звука. Попробуйте ещё раз.';
    if (!game.hidden && next.disabled) {
      for (const btn of options.children) btn.disabled = true;
    }
  }
  function sequence(i) {
    if (!panel.open || !playing) return;
    display(i);
    voice.play(i, () => {
      if (i+1 === letters.length) stop();
      else timer = setTimeout(() => sequence(i+1), 300);
    }, failure);
  }
  all.onclick = () => {
    if (playing) return stop();
    playing = true;
    el('soundError').textContent = '';
    all.textContent = 'Остановить';
    menu.classList.add('listening');
    sequence(0);
  };
  function listen() {
    el('soundError').textContent = '';
    if (next.disabled) for (const btn of options.children) btn.disabled = false;
    voice.play(targets[step], null, failure);
  }
  function question() {
    const target = targets[step];
    el('earStep').textContent = (step+1)+' / '+targets.length;
    el('earFeedback').textContent = '';
    next.disabled = true;
    next.textContent = step+1 === targets.length ? 'Итог' : 'Дальше →';
    const choices = makeQuestion(target, true, Math.floor(Math.random()*4)).options;
    options.replaceChildren(...choices.map(i => {
      const btn = document.createElement('button');
      btn.lang = 'ar';
      btn.dir = 'rtl';
      btn.textContent = letters[i].letter;
      btn.onclick = () => {
        if (!next.disabled || btn.disabled) return;
        const correct = i === target;
        if (correct) score++;
        else btn.classList.add('incorrect');
        options.children[choices.indexOf(target)].classList.add('correct');
        for (const item of options.children) item.disabled = true;
        el('earFeedback').textContent = (correct ? 'Верно! ' : 'Правильный ответ — ') + letters[target].name;
        next.disabled = false;
        course.earAnswer(target, correct);
        // Keep eight questions. Late mistakes stay in the profile's review list.
        if (!correct && step + 3 < targets.length) targets[step + 3] = target;
      };
      return btn;
    }));
    listen();
  }
  train.onclick = () => {
    stop();
    menu.hidden = true;
    game.hidden = false;
    targets = shuffle(letters.map((_,i) => i)).slice(0,8);
    score = step = 0;
    question();
  };
  el('hearAgain').onclick = listen;
  next.onclick = () => {
    if (++step < targets.length) return question();
    stop();
    game.hidden = true;
    menu.hidden = false;
    el('soundError').textContent = '';
    el('soundGlyph').textContent = '★';
    el('soundCount').textContent = 'Твой результат';
    el('soundName').textContent = score+' из '+targets.length+' верно';
  };
  el('soundBtn').onclick = () => {
    game.hidden = true;
    menu.hidden = false;
    el('soundError').textContent = '';
    display(0);
    panel.showModal();
  };
  el('soundClose').onclick = () => panel.close();
  panel.onclose = stop;
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})();
