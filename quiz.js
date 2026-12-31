
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }


function makeQuiz(lesson) {
  // Three rounds ensure each target occurs three times, in both directions.
  function rounds(pool) {
    const sequence = [];
    for (let i = 0; i < 3; i++) {
      const round = shuffle(pool);
      if (sequence[sequence.length - 1] === round[0]) round.push(round.shift());
      sequence.push(...round);
    }
    return sequence;
  }

  const slots = [0,1,2,3];
  const targets = rounds(slots.map(i => lesson * 4 + i));
  const positions = rounds(slots);
  return targets.map((target, i) => makeQuestion(target, i >= 6, positions[i]));
}

function makeQuestion(target, reverse, position) {
    const group = SIMILAR_GROUPS.find(g => g.includes(letters[target].letter)) || [];
    const similar = [], others = [];
    letters.forEach(({letter}, index) => {
      if (index !== target) (group.includes(letter) ? similar : others).push(index);
    });
    const options = shuffle([...shuffle(similar), ...shuffle(others)].slice(0,3));
    options.splice(position,0,target);
    return {target,reverse,options};
}
