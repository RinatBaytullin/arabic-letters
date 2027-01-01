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
    if (isMuted) return;
    if (typeof index !== 'number' || index < 0 || index > 27) return;

    stop();

    const playId = ++currentPlayId;
    currentOnEnd = typeof onEnd === 'function' ? onEnd : null;
    currentOnError = typeof onError === 'function' ? onError : null;

    let src = '';
    if (typeof window !== 'undefined' && window.alifAudio && window.alifAudio[index]) {
      src = window.alifAudio[index];
    } else {
      src = 'audio/' + String(index + 1).padStart(2, '0') + '.wav';
    }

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
    stop,
    toggle
  };
})();
