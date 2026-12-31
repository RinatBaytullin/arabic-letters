const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert');

(async () => {
  const targetUrl = process.argv[2] || require('url').pathToFileURL(path.join(__dirname,'index.html')).href;
  const browser = await chromium.launch();
  const context = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 }
  });

  const page = await context.newPage();

  try {
    page.setDefaultTimeout(4500);
    await page.goto(targetUrl);

    await page.evaluate(() => {
      localStorage.setItem('arabic.course.v1', JSON.stringify({
        best: Array(7).fill(10),
        word: 0
      }));
    });

    await page.reload();

    await page.tap('#wordsBtn');
    await page.tap('#startGame');

    const words = await page.evaluate(() => words);
    assert(Array.isArray(words) && words.length === 10, 'Массив words должен содержать минимум 10 элементов');

    for (let i = 0; i < 10; i++) {
      const currentItem = words[i];
      const targetWord = currentItem.word;
      const targetTranslation = currentItem.translation;

      await page.waitForFunction(
        (trans) => document.querySelector('#clue')?.textContent?.trim() === trans,
        targetTranslation
      );

      const bankButtons = page.locator('#bank button');
      await bankButtons.first().waitFor({ state: 'visible' });

      const bankTexts = (await bankButtons.allInnerTexts()).map(t => t.trim());

      assert.strictEqual(
        bankTexts.slice().sort().join(''),
        [...targetWord].sort().join(''),
        `Буквы в #bank должны совпадать по составу со словом "${targetWord}"`
      );

      assert.notEqual(bankTexts.join(''),targetWord);
      const firstChar = targetWord[0];
      const initialAssembled = (await page.locator('#assembled').innerText()).trim();

      const wrongBtnIndex = bankTexts.findIndex(char => char !== firstChar);
      if (wrongBtnIndex !== -1) {
        await bankButtons.nth(wrongBtnIndex).tap();
        const assembledAfterWrong = (await page.locator('#assembled').innerText()).trim();
        assert.strictEqual(
          assembledAfterWrong,
          initialAssembled,
          'Тап на неверную букву не должен изменять #assembled'
        );
      }

      await page.tap('#hint');
      const suggestedBtn = page.locator('#bank button.suggested');
      await suggestedBtn.waitFor({ state: 'visible' });
      assert((await suggestedBtn.count()) > 0, '#hint должен подсвечивать кнопку с классом .suggested');

      let firstCorrectIdx = -1;
      const totalBank = await bankButtons.count();
      for (let b = 0; b < totalBank; b++) {
        const txt = (await bankButtons.nth(b).innerText()).trim();
        if (txt === firstChar) {
          firstCorrectIdx = b;
          break;
        }
      }

      await bankButtons.nth(firstCorrectIdx).tap();
      const assembledWithOne = (await page.locator('#assembled').innerText()).trim();
      assert.strictEqual(assembledWithOne, firstChar, 'Выбранная буква должна добавиться в #assembled');
      if (i === 6) {
        await page.reload();
        await page.tap('#wordsBtn');
        await page.tap('#startGame');
        assert.equal(await page.textContent('#assembled'), firstChar);
        assert.equal(await page.locator('#stars .earned').count(), i);
      }

      await page.tap('#undo');
      const assembledAfterUndo = (await page.locator('#assembled').innerText()).trim();
      assert.strictEqual(assembledAfterUndo, initialAssembled, '#undo должен отменять последнюю выбранную букву');

      for (let charIndex = 0; charIndex < targetWord.length; charIndex++) {
        const neededChar = targetWord[charIndex];
        const currentCount = await bankButtons.count();
        let clicked = false;

        for (let b = 0; b < currentCount; b++) {
          const btn = bankButtons.nth(b);
          const txt = (await btn.innerText()).trim();

          const isDisabled = await btn.evaluate(el =>
            el.disabled ||
            el.classList.contains('used') ||
            el.classList.contains('hidden') ||
            window.getComputedStyle(el).display === 'none' ||
            window.getComputedStyle(el).visibility === 'hidden' ||
            window.getComputedStyle(el).opacity === '0'
          );

          if (txt === neededChar && !isDisabled) {
            await btn.tap();
            clicked = true;
            break;
          }
        }
        assert(clicked, `Не удалось найти и нажать доступную кнопку для буквы "${neededChar}" на позиции ${charIndex}`);
      }

      await page.waitForFunction(
        (w) => document.querySelector('#assembled')?.textContent?.trim() === w,
        targetWord
      );

      const starsEarned = await page.locator('#stars .earned').count();
      assert.equal(starsEarned, i+1);

      await page.tap('#gameNext');
    }

    assert.equal(await page.textContent('#gameCount'),'1 / 10');
    assert.equal(await page.locator('#stars .earned').count(),0);
    await page.tap('#toWords');
    assert(await page.isVisible('#startGame'));
    console.log('PASS 10 words, hints, mistakes, undo, duplicates, stars, replay, exit');
  } finally {
    await browser.close();
  }
})();
