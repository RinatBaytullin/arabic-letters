const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

// 1. Чтение и выполнение progress.js через vm
const codePath = path.join(__dirname, 'progress.js');
const code = fs.readFileSync(codePath, 'utf8');

const {restoreCourse,localDay,touchDay} = vm.runInNewContext(code+';({restoreCourse,localDay,touchDay})');
for (const raw of ['{','null','false','[]','{"sessions":[{"step":0,"questions":[]}]}']) {
  const state = restoreCourse(raw);
  assert.equal(state.sessions[0],null);
  assert.equal(state.best.length,7);
}
const old = restoreCourse(JSON.stringify({best:[12,10,9,12],errors:[1,-1],sessions:[{offset:2},{offset:9}]}));
assert.equal(old.best[2],9);
assert.equal(old.best[3],null);
assert.equal(old.errors[0],1);
assert.equal(old.errors[1],0);
assert.equal(old.runs[0],0);
assert.equal(old.sessions[0].offset,2);
assert.equal(old.sessions[1],null);
// --- ТЕСТЫ 2: localDay (Полночь, смена года, переход часов/DST) ---
{
  // Переход через полночь
  const d1 = new Date(2023, 4, 15, 23, 59, 59);
  const d2 = new Date(2023, 4, 16, 0, 0, 1);
  assert.strictEqual(localDay(d2) - localDay(d1), 1, 'Разница между 23:59 и 00:01 должна быть 1 день');

  // Смена года (31 декабря -> 1 января)
  const dec31 = new Date(2023, 11, 31, 23, 50);
  const jan01 = new Date(2024, 0, 1, 0, 10);
  assert.strictEqual(localDay(jan01) - localDay(dec31), 1, 'Смена года должна корректно увеличивать день на 1');

  // Перевод часов (DST / смена часового пояса) - 23 или 25 часов в дне по календарю
  const springDST1 = new Date(2024, 2, 31, 1, 30); // До перевода
  const springDST2 = new Date(2024, 2, 31, 4, 30); // После перевода часов
  const springDST3 = new Date(2024, 3, 1, 2, 0);  // Следующий день
  assert.strictEqual(localDay(springDST1), localDay(springDST2), 'Один и тот же календарный день при DST');
  assert.strictEqual(localDay(springDST3) - localDay(springDST1), 1, 'Следующий день после DST перевода');
}

// --- ТЕСТЫ 3: touchDay (Пропуск дней, повтор занятия, сохранение streak) ---
{
  const state = restoreCourse(null);
  const baseDate = new Date(2024, 5, 10, 10, 0); // 10 Июня 2024

  // Первое посещение
  touchDay(state, baseDate);
  const startDay = state.day;
  assert.strictEqual(state.streak, 1, 'При первом touchDay streak должен быть 1');

  // Повтор занятия в тот же день
  const sameDayLater = new Date(2024, 5, 10, 18, 30);
  touchDay(state, sameDayLater);
  assert.strictEqual(state.day, startDay, 'День не должен измениться в тот же день');
  assert.strictEqual(state.streak, 1, 'Streak не должен увеличиваться при повторном занятии в тот же день');

  // Занятие на следующий день (последовательный день)
  const nextDay = new Date(2024, 5, 11, 8, 0);
  touchDay(state, nextDay);
  assert.strictEqual(state.day, startDay + 1);
  assert.strictEqual(state.streak, 2, 'Streak должен увеличиться до 2');

  // Еще один последовательный день
  const nextDay2 = new Date(2024, 5, 12, 23, 0);
  touchDay(state, nextDay2);
  assert.strictEqual(state.streak, 3, 'Streak должен быть 3');

  // Пропуск одного дня (пропустили 13-е, занимаемся 14-го)
  const skippedDay = new Date(2024, 5, 14, 9, 0);
  touchDay(state, skippedDay);
  assert.strictEqual(state.streak, 1, 'Streak должен сброситься до 1 при пропуске дня');
  assert.strictEqual(state.day, startDay + 4);
}

console.log('Все тесты progress.js успешно пройдены!');
