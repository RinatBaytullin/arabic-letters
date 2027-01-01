function localDay(date) {
  const d = date ? new Date(date) : new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

function touchDay(state, date) {
  const today = localDay(date);
  if (state.day === today && state.streak) return;
  state.streak = state.day === today - 1 ? state.streak + 1 : 1;
  state.day = today;
}

function restoreCourse(raw) {
  let obj = {};
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw) || {};
    } catch (e) {
      obj = {};
    }
  } else if (raw && typeof raw === 'object') {
    obj = raw;
  }

  const last = (typeof obj.last === 'number' && Number.isSafeInteger(obj.last) && obj.last >= 0 && obj.last <= 6) ? obj.last : 0;
  const word = (typeof obj.word === 'number' && Number.isSafeInteger(obj.word) && obj.word >= 0 && obj.word <= 9) ? obj.word : 0;
  const turn = (typeof obj.turn === 'number' && Number.isSafeInteger(obj.turn) && obj.turn >= 0) ? obj.turn : 0;
  const day = (typeof obj.day === 'number' && Number.isSafeInteger(obj.day)) ? obj.day : localDay();
  const streak = (typeof obj.streak === 'number' && Number.isSafeInteger(obj.streak) && obj.streak >= 0) ? obj.streak : 0;

  const errors = [];
  const rawErrors = Array.isArray(obj.errors) ? obj.errors : [];
  for (let i = 0; i < 28; i++) {
    const val = rawErrors[i];
    errors.push(typeof val === 'number' && Number.isSafeInteger(val) && val >= 0 ? val : 0);
  }

  const runs = [];
  const rawRuns = Array.isArray(obj.runs) ? obj.runs : [];
  for (let i = 0; i < 28; i++) {
    const val = rawRuns[i];
    runs.push(typeof val === 'number' && Number.isSafeInteger(val) && val >= 0 ? val : 0);
  }

  const due = [];
  const rawDue = Array.isArray(obj.due) ? obj.due : [];
  for (let i = 0; i < 28; i++) {
    const val = rawDue[i];
    if (typeof val === 'number' && Number.isSafeInteger(val) && val >= 0 && val <= turn + 3) {
      due.push(errors[i] && runs[i] < 3 ? val : 0);
    } else {
      due.push(0);
    }
  }

  const best = [];
  const rawBest = Array.isArray(obj.best) ? obj.best : [];
  let stopped = false;
  for (let i = 0; i < 7; i++) {
    if (stopped) {
      best.push(null);
    } else {
      const val = rawBest[i];
      if (typeof val === 'number' && Number.isSafeInteger(val) && val >= 0 && val <= 12) {
        best.push(val);
        if (val < 10) stopped = true;
      } else {
        best.push(null);
        stopped = true;
      }
    }
  }

  function cleanSession(s, i, closing = false) {
    if (!s || typeof s !== 'object') return null;

    const hasOffset = typeof s.offset === 'number' && Number.isSafeInteger(s.offset) && s.offset >= 0 && s.offset <= 3;
    const hasQuestions = Array.isArray(s.questions);
    const hasStep = typeof s.step === 'number' && Number.isSafeInteger(s.step) && s.step >= 0 && s.step <= 11;

    if (!closing && hasOffset && !hasQuestions && s.step === undefined) {
      return { offset: s.offset };
    }

    if (!hasQuestions || !hasStep || s.step >= s.questions.length) return null;
    if (closing ? s.questions.length > 6 : s.questions.length !== 12) return null;

    const minTarget = i * 4;
    const maxTarget = i * 4 + 3;
    const questions = [];

    for (let k = 0; k < s.questions.length; k++) {
      const q = s.questions[k];
      if (!q || typeof q !== 'object') return null;
      if (typeof q.target !== 'number' || !Number.isSafeInteger(q.target) || q.target < minTarget || q.target > maxTarget) return null;
      if (typeof q.reverse !== 'boolean') return null;
      if (!Array.isArray(q.options) || q.options.length !== 4) return null;

      const optsSet = new Set();
      let hasTarget = false;
      for (let m = 0; m < 4; m++) {
        const opt = q.options[m];
        if (typeof opt !== 'number' || !Number.isSafeInteger(opt) || opt < 0 || opt > 27) return null;
        optsSet.add(opt);
        if (opt === q.target) hasTarget = true;
      }

      if (optsSet.size !== 4 || !hasTarget) return null;

      questions.push({
        target: q.target,
        reverse: q.reverse,
        options: Array.from(q.options)
      });
    }

    if (!Array.isArray(s.answers)) return null;
    if (s.answers.length !== s.step && s.answers.length !== s.step + 1) return null;

    for (let a = 0; a < s.answers.length; a++) {
      const ans = s.answers[a];
      if (typeof ans !== 'number' || !Number.isSafeInteger(ans) || ans < 0 || ans > 27 || !questions[a].options.includes(ans)) return null;
    }

    const validSession = {
      questions: questions,
      step: s.step,
      answers: Array.from(s.answers)
    };
    if (closing) return validSession;
    const pending = [];
    if (Array.isArray(s.pending)) {
      for (const item of s.pending) {
        if (Number.isInteger(item?.target) && item.target >= minTarget && item.target <= maxTarget &&
            [0,1,2].includes(item.wait) && !pending.some(p => p.target === item.target)) {
          pending.push({target:item.target, wait:item.wait});
        }
      }
    } else {
      // Older attempts have scored answers but no per-test retry queue.
      for (let j = s.answers.length - 1; j >= 0; j--) {
        const target = questions[j].target;
        if (due[target] && s.answers[j] !== target && !pending.some(p => p.target === target)) {
          pending.unshift({target, wait:Math.max(0, 3 - s.answers.length + j)});
        }
      }
    }
    validSession.pending = pending;
    if (s.answers.length === 12 && pending.length) {
      const restored = cleanSession(s.closing, i, true);
      if (restored && pending.every(p => restored.questions.some(q => q.target === p.target))) {
        validSession.closing = restored;
      }
    }

    if (s.practiced === true) validSession.practiced = true;
    if (hasOffset) {
      validSession.offset = s.offset;
    }

    return validSession;
  }

  const sessions = [];
  const rawSessions = Array.isArray(obj.sessions) ? obj.sessions : [];
  for (let i = 0; i < 7; i++) {
    sessions.push(cleanSession(rawSessions[i], i));
  }

  return {
    round: obj.round && Number.isInteger(obj.round.start) && Number.isInteger(obj.round.step) &&
      obj.round.start >= 0 && obj.round.start < 10 && obj.round.step >= 0 && obj.round.step < 10 &&
      Number.isInteger(obj.round.filled) && obj.round.filled >= 0 && obj.round.filled <= 5
      ? {start:obj.round.start, step:obj.round.step, filled:obj.round.filled} : null,
    slot: [0,1,2,3].includes(obj.slot) ? obj.slot : -1,
    previous: Number.isInteger(obj.previous) ? obj.previous : -1,
    best: best,
    errors: errors,
    runs: runs,
    sessions: sessions,
    last: last,
    word: word,
    turn: turn,
    due: due,
    day: day,
    streak: streak
  };
}
