function createWordGame(el, saveRound) {
  const gameCount = el('gameCount');
  const starsContainer = el('stars');
  const clue = el('clue');
  const picture = el('picture');
  const assembled = el('assembled');
  const slotsContainer = el('slots');
  const bankContainer = el('bank');
  const gameMessage = el('gameMessage');
  const undoBtn = el('undo');
  const hintBtn = el('hint');
  const gameNextBtn = el('gameNext');
  const replay = el('gameReplay');

  let start, step, target, bank, moves;

  function notify() {
    saveRound({start, step, filled: moves.length});
  }

  function loadWord(filled = 0) {
    voice.stop();
    const index = (start + step) % words.length;
    replay.onclick = () => voice.playWord(index);
    target = Array.from(words[index].word);
    bank = shuffle(target);
    if (bank.join('') === target.join('')) bank.push(bank.shift());

    // A tile is identified by its position, even when two letters are identical.
    moves = [];
    for (const letter of target.slice(0, filled)) {
      moves.push(bank.findIndex((char,i) => char === letter && !moves.includes(i)));
    }
    gameCount.textContent = `${step + 1} / ${words.length}`;
    clue.textContent = words[index].translation;
    picture.setAttribute('href', '#pic' + index);
    gameNextBtn.textContent = step === words.length - 1 ? 'Сыграть ещё' : 'Дальше';
    bankContainer.replaceChildren(...bank.map((char,i) => {
      const tile = document.createElement('button');
      tile.textContent = char;
      tile.onclick = () => choose(i);
      return tile;
    }));
    render();
  }

  function render() {
    const solved = moves.length === target.length;
    const earned = step + Number(solved);
    el('builder').classList.toggle('solved', solved);
    undoBtn.disabled = !moves.length;
    hintBtn.hidden = undoBtn.hidden = solved;
    replay.hidden = gameNextBtn.hidden = !solved;
    assembled.textContent = moves.map(i => bank[i]).join('');
    gameMessage.textContent = moves.length ? 'Выбери следующую букву' : 'Собирай слово справа налево';
    if (solved) {
      gameMessage.textContent = earned === words.length ? 'Все 10 слов собраны!' : 'Верно! Звезда твоя!';
    }
    starsContainer.replaceChildren(...words.map((_,i) => {
      const star = document.createElement('span');
      star.textContent = '★';
      if (i < earned) star.className = 'earned';
      return star;
    }));
    slotsContainer.replaceChildren(...target.map((char,i) => {
      const slot = document.createElement('span');
      if (i < moves.length) slot.textContent = char;
      if (i === moves.length) slot.className = 'active';
      return slot;
    }));
    Array.from(bankContainer.children).forEach((tile,i) => {
      tile.disabled = moves.includes(i);
      tile.classList.remove('suggested');
    });
    notify();
  }

  function choose(i) {
    if (moves.includes(i)) return;
    if (bank[i] !== target[moves.length]) {
      gameMessage.textContent = 'Попробуй другую букву';
      return;
    }
    moves.push(i);
    render();
    if (moves.length === target.length) voice.playWord((start + step) % words.length);
  }

  undoBtn.onclick = () => {
    moves.pop();
    render();
  };
  hintBtn.onclick = () => {
    const i = bank.findIndex((char,i) => !moves.includes(i) && char === target[moves.length]);
    bankContainer.children[i].classList.add('suggested');
    gameMessage.textContent = 'Нажми на золотую букву';
  };
  gameNextBtn.onclick = () => {
    step = (step + 1) % words.length;
    loadWord();
  };
  return (index, round) => {
    start = index;
    const resume = round?.start === start;
    step = resume ? round.step : 0;
    loadWord(resume ? round.filled : 0);
  };
}
