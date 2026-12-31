const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const context = vm.createContext({
  console,
  Math,
  Array,
  Object,
  Set,
  Map
});

const dataCode = fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8');
const quizCode = fs.readFileSync(path.join(__dirname, 'quiz.js'), 'utf8');

vm.runInContext(dataCode, context);
vm.runInContext(quizCode, context);

const letters = context.letters || vm.runInContext('letters', context);
const makeQuiz = context.makeQuiz || vm.runInContext('makeQuiz', context);

assert.ok(Array.isArray(letters), 'letters must be an array');
assert.strictEqual(typeof makeQuiz, 'function', 'makeQuiz must be a function');

for (let lesson = 0; lesson <= 6; lesson++) {
  const targetIndices = [lesson * 4, lesson * 4 + 1, lesson * 4 + 2, lesson * 4 + 3];

  for (let iter = 0; iter < 100; iter++) {
    const quiz = makeQuiz(lesson);

    assert.ok(Array.isArray(quiz), 'Quiz must be an array');
    assert.strictEqual(quiz.length, 12, 'Quiz must contain exactly 12 questions');

    const targetCounts = new Map(targetIndices.map(t => [t, 0]));
    const falseDirCounts = new Map(targetIndices.map(t => [t, 0]));
    const trueDirCounts = new Map(targetIndices.map(t => [t, 0]));
    const posCounts = [0, 0, 0, 0];

    let hasUnstudiedInQuiz = false;

    for (let i = 0; i < 12; i++) {
      const q = quiz[i];

      assert.ok(q && typeof q === 'object', `Question ${i} must be an object`);
      assert.ok('target' in q && 'reverse' in q && 'options' in q, `Question ${i} missing keys`);

      const { target, reverse, options } = q;

      assert.ok(targetIndices.includes(target), `Question ${i} target ${target} is not in lesson ${lesson}`);

      targetCounts.set(target, targetCounts.get(target) + 1);

      if (i < 6) {
        assert.strictEqual(reverse, false, `Question ${i} must have reverse=false`);
        falseDirCounts.set(target, falseDirCounts.get(target) + 1);
      } else {
        assert.strictEqual(reverse, true, `Question ${i} must have reverse=true`);
        trueDirCounts.set(target, trueDirCounts.get(target) + 1);
      }

      if (i > 0) {
        assert.notStrictEqual(target, quiz[i - 1].target, `Question ${i} has consecutive identical target ${target}`);
      }

      assert.ok(Array.isArray(options), `Question ${i} options must be an array`);
      assert.strictEqual(options.length, 4, `Question ${i} options length must be 4`);
      assert.strictEqual(new Set(options).size, 4, `Question ${i} options must contain 4 unique indices`);
      const displayed = options.map(j => letters[j][reverse ? 'letter' : 'name'].normalize('NFC').trim());
      assert.equal(new Set(displayed).size, 4, 'Duplicate visible answers');

      const group = ['بتثني','جحخ','دذ','رز','سش','صض','طظ','عغ','فق'].find(g=>g.includes(letters[target].letter));
      if (group) assert.equal(options.filter(j=>group.includes(letters[j].letter)).length,Math.min(4,group.length));
      const correctPos = options.indexOf(target);
      assert.notStrictEqual(correctPos, -1, `Question ${i} options must contain target ${target}`);

      if (i > 0) {
        const prevPos = quiz[i - 1].options.indexOf(quiz[i - 1].target);
        assert.notStrictEqual(correctPos, prevPos, `Question ${i} correct option position equals previous position ${prevPos}`);
      }

      posCounts[correctPos]++;

      const maxStudiedIndex = (lesson + 1) * 4 - 1;
      if (options.some(opt => opt > maxStudiedIndex)) {
        hasUnstudiedInQuiz = true;
      }
    }

    targetIndices.forEach(t => {
      assert.strictEqual(targetCounts.get(t), 3, `Target ${t} must be asked 3 times in total`);
      assert.ok(falseDirCounts.get(t) >= 1, `Target ${t} must be asked at least once with reverse=false`);
      assert.ok(trueDirCounts.get(t) >= 1, `Target ${t} must be asked at least once with reverse=true`);
    });

    for (let pos = 0; pos < 4; pos++) {
      assert.strictEqual(posCounts[pos], 3, `Option position ${pos} must be used exactly 3 times`);
    }

    if (lesson === 0) {
      assert.strictEqual(hasUnstudiedInQuiz, true, 'Lesson 0 quiz overall must include unstudied options');
    }
  }
}

console.log('700 quizzes, 8400 questions passed');
