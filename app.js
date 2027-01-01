document.addEventListener('DOMContentLoaded', () => {
  const card = document.getElementById('card');
  const glyph = document.getElementById('glyph');
  const nameLabel = document.getElementById('nameLabel');
  const forms = document.getElementById('forms');
  const note = document.getElementById('note');
  const counter = document.getElementById('counter');
  const meter = document.getElementById('meter');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');
  const gridBtn = document.getElementById('gridBtn');
  const helpBtn = document.getElementById('helpBtn');
  const alphabetDialog = document.getElementById('alphabet');
  const helpDialog = document.getElementById('help');
  const grid = document.getElementById('grid');

  const total = letters.length;
  const replay = document.getElementById('replay');
  const notice = document.getElementById('voiceNotice');
  let noticeTimer;
  function speak(index) {
    if (voice.muted || study.hidden) return;
    notice.hidden = true;
    voice.play(index, null, () => {
      notice.textContent = 'Не удалось включить звук. Нажмите на динамик ещё раз.';
      notice.hidden = false;
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => notice.hidden = true, 2800);
    });
  }
  replay.onclick = () => speak(currentIndex);
  function hover(event, index) {
    if (event.pointerType === 'mouse' && !document.hidden) speak(index);
  }
  glyph.onpointerenter = e => hover(e,currentIndex);

  let currentIndex = loadIndex();
  let lesson = null;
  const study = document.getElementById('study');
  const nextText = nextBtn.firstChild;
  study.addEventListener('openCards', e => {
    lesson = e.detail.lesson;
    currentIndex = lesson === null ? loadIndex() : lesson * 4 + e.detail.offset;
    gridBtn.hidden = lesson !== null;
    study.querySelector('h1').textContent = lesson === null ? 'Карточки букв' : 'Урок ' + (lesson + 1);
    render();
  });
  let touchId = null;
  let touchStartX = 0;
  let touchStartY = 0;

  function loadIndex() {
    try {
      const saved = localStorage.getItem(course.alphabetKey());
      if (saved !== null) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 0 && parsed < total) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('LocalStorage access failed:', e);
    }
    return 0;
  }

  function saveIndex(index) {
    course.activity();
    try {
      localStorage.setItem(course.alphabetKey(), index.toString());
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }

  function initGrid() {
    grid.innerHTML = '';
    letters.forEach((item, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.lang = 'ar';
      btn.dir = 'rtl';
      btn.textContent = item.letter;
      btn.onpointerenter = e => hover(e,index);
      btn.addEventListener('click', () => {
        currentIndex = index;
        saveIndex(currentIndex);
        render();
        alphabetDialog.close();
        speak(index);
      });
      grid.appendChild(btn);
    });
  }

  function render() {
    voice.stop();
    const item = letters[currentIndex];
    card.classList.remove('flipped');
    card.querySelector('.front').ariaHidden = 'false';
    card.querySelector('.back').ariaHidden = 'true';
    glyph.textContent = item.letter;
    nameLabel.textContent = item.name;
    forms.innerHTML = '';
    const isNonConnecting = item.initial === item.letter;

    const formItems = isNonConnecting
      ? [
          { text: item.letter, label: 'Отдельно' },
          { text: item.final, label: 'В конце' }
        ]
      : [
          { text: item.initial, label: 'В начале' },
          { text: item.medial, label: 'В середине' },
          { text: item.final, label: 'В конце' }
        ];

    formItems.forEach(form => {
      const div = document.createElement('div');
      div.innerHTML = `<b lang="ar" dir="rtl">${form.text}</b><small>${form.label}</small>`;
      div.firstChild.onpointerenter = e => hover(e,currentIndex);
      forms.appendChild(div);
    });
    note.textContent = isNonConnecting ? 'Не соединяется со следующей буквой' : '';
    const position = lesson === null ? currentIndex : currentIndex % 4;
    const length = lesson === null ? total : 4;
    prevBtn.disabled = lesson !== null && position === 0;
    nextText.textContent = lesson !== null && position === 3 ? 'К тесту' : 'Дальше';
    const currentNum = String(position + 1).padStart(2, '0');
    const totalNum = String(length).padStart(2, '0');
    counter.textContent = `${currentNum} / ${totalNum}`;
    meter.innerHTML = '';
    for (let i = 0; i < length; i++) {
      const iEl = document.createElement('i');
      if (i <= position) {
        iEl.classList.add('active');
      }
      meter.appendChild(iEl);
    }
    const gridButtons = grid.querySelectorAll('button');
    gridButtons.forEach((btn, idx) => {
      btn.classList.toggle('current', idx === currentIndex);
    });
  }

  function navigate(direction) {
    if (lesson !== null) {
      const offset = currentIndex % 4 + direction;
      if (offset < 0) return;
      if (offset === 4) return course.test();
      currentIndex += direction;
      course.saveCard(offset);
      render();
      return;
    }
    currentIndex = (currentIndex + direction + total) % total;
    saveIndex(currentIndex);
    render();
  }
  function flipCard() {
    speak(currentIndex);
    course.activity();
    const flipped = card.classList.toggle('flipped');
    card.querySelector('.front').ariaHidden = String(flipped);
    card.querySelector('.back').ariaHidden = String(!flipped);
  }

  card.addEventListener('click', flipCard);
  card.addEventListener('touchstart', e => {
    const t = e.touches[0];
    touchId = e.touches.length === 1 ? t.identifier : null;
    touchStartX = t.clientX;
    touchStartY = t.clientY;
  }, { passive: true });

  card.addEventListener('touchcancel', () => { touchId = null; });
  card.addEventListener('touchend', e => {
    const t = e.changedTouches[0];
    if (touchId !== t.identifier || e.touches.length) return;
    touchId = null;
    // Process taps directly, including the first tap after a fast swipe.
    // Cancel the synthetic click so one tap cannot flip the card twice.
    if (e.cancelable) e.preventDefault();
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      navigate(dx < 0 ? 1 : -1);
    } else if (e.cancelable && Math.hypot(dx, dy) < 14) {
      flipCard();
    }
  }, { passive: false });
  prevBtn.addEventListener('click', () => navigate(-1));
  nextBtn.addEventListener('click', () => navigate(1));
  gridBtn.addEventListener('click', () => alphabetDialog.showModal());
  helpBtn.addEventListener('click', () => helpDialog.showModal());

  document.querySelectorAll('.close').forEach(btn => {
    btn.addEventListener('click', () => {
      const dialog = btn.closest('dialog');
      if (dialog) dialog.close();
    });
  });
  document.addEventListener('keydown', (e) => {
    if (study.hidden || document.querySelector('dialog[open]')) return;

    if (e.key === 'ArrowRight') {
      navigate(1);
    } else if (e.key === 'ArrowLeft') {
      navigate(-1);
    }
  });
  initGrid();
  render();
});
