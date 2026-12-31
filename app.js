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

  const STORAGE_KEY = 'arabic_alphabet_card_index';
  const total = letters.length;

  let currentIndex = loadIndex();
  let touchId = null;
  let touchStartX = 0;
  let touchStartY = 0;

  function loadIndex() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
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
    try {
      localStorage.setItem(STORAGE_KEY, index.toString());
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
      btn.addEventListener('click', () => {
        currentIndex = index;
        saveIndex(currentIndex);
        render();
        alphabetDialog.close();
      });
      grid.appendChild(btn);
    });
  }

  function render() {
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
      forms.appendChild(div);
    });
    note.textContent = isNonConnecting ? 'Не соединяется со следующей буквой' : '';
    const currentNum = String(currentIndex + 1).padStart(2, '0');
    const totalNum = String(total).padStart(2, '0');
    counter.textContent = `${currentNum} / ${totalNum}`;
    meter.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const iEl = document.createElement('i');
      if (i <= currentIndex) {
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
    currentIndex = (currentIndex + direction + total) % total;
    saveIndex(currentIndex);
    render();
  }
  function flipCard() {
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
    if (document.querySelector('dialog[open]')) return;

    if (e.key === 'ArrowRight') {
      navigate(1);
    } else if (e.key === 'ArrowLeft') {
      navigate(-1);
    }
  });
  initGrid();
  render();
});
