const voice = (() => {
  let isMuted = false;
  try {
    isMuted = localStorage.getItem('alif.mute') === 'true';
  } catch (e) {}

  const audio = new Audio();
  let currentOnEnd = null;
  let currentOnError = null;
  let currentPlayId = 0;

  function clearCallbacks() {
    currentOnEnd = null;
    currentOnError = null;
  }

  audio.addEventListener('ended', () => {
    const cb = currentOnEnd;
    clearCallbacks();
    if (cb) cb();
  });

  audio.addEventListener('error', (e) => {
    const cb = currentOnError;
    clearCallbacks();
    if (cb) cb(e);
  });

  function stop() {
    currentPlayId++;
    clearCallbacks();
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch (e) {}
  }

  function play(index, onEnd, onError) {
    if (!Number.isInteger(index) || index < 0 || index >= letters.length) return;
    playSource(window.alifAudio?.[index] || track('audio/', index), onEnd, onError);
  }

  function track(folder, index) {
    return folder + String(index + 1).padStart(2, '0') + '.wav';
  }

  let noticeTimer;
  function playWord(index) {
    if (!Number.isInteger(index) || index < 0 || index >= words.length) return;
    const notice = document.getElementById('voiceNotice');
    notice.hidden = true;
    const src = window.alifWords?.[index] || track('audio/words/', index) + (index === 0 ? '?v=2' : '');
    playSource(src, null, () => {
      notice.textContent = 'Не удалось воспроизвести слово. Нажмите «Повтор».';
      notice.hidden = false;
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => notice.hidden = true, 2800);
    });
  }

  function playSource(src, onEnd, onError) {
    if (isMuted) return;

    stop();

    const playId = ++currentPlayId;
    currentOnEnd = typeof onEnd === 'function' ? onEnd : null;
    currentOnError = typeof onError === 'function' ? onError : null;

    audio.src = src;

    const promise = audio.play();
    if (promise !== undefined && typeof promise.catch === 'function') {
      promise.catch((err) => {
        if (playId !== currentPlayId) return;
        const cb = currentOnError;
        clearCallbacks();
        if (cb) cb(err);
      });
    }
  }

  function toggle() {
    isMuted = !isMuted;
    try {
      localStorage.setItem('alif.mute', String(isMuted));
    } catch (e) {}
    stop();
    return isMuted;
  }

  return {
    get muted() {
      return isMuted;
    },
    play,
    playWord,
    stop,
    toggle
  };
})();
