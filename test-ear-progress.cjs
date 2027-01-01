const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

const url = process.argv[2] || pathToFileURL(process.cwd() + '/index.html').href;

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(7500);

    await page.addInitScript(() => {
      window.__lastAudioIndex = -1;
      const origPlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function() {
        const src = this.src || this.currentSrc || '';
        let idx = -1;
        if (window.alifAudio && Array.isArray(window.alifAudio)) {
          idx = window.alifAudio.indexOf(src);
        }
        if (idx === -1) {
          const m = src.match(/audio\/(\d+)\.wav/i);
          if (m) idx = parseInt(m[1], 10) - 1;
        }
        if (idx !== -1) window.__lastAudioIndex = idx;
        return origPlay.apply(this, arguments);
      };
    });

    await page.goto(url);

    await page.evaluate(() => {
      localStorage.setItem('arabic.course.v1', JSON.stringify({
        errors: [2, 5, 5, 9],
        runs: [0, 1, 1, 3]
      }));
    });
    await page.reload();

    await page.click('#statsBtn');

    const expectedLetters = await page.evaluate(() => [
      letters[1].letter,
      letters[2].letter,
      letters[0].letter
    ]);

    const hardListTexts = await page.locator('#hardList button').allTextContents();
    assert.deepEqual(hardListTexts, expectedLetters);
    await page.click('#stats .leave');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await page.click('#soundBtn');
    await page.click('#trainEar');

    const answerEarQuestion = async (shouldBeCorrect) => {
      await page.waitForFunction(() => window.__lastAudioIndex >= 0);
      const targetIdx = await page.evaluate(() => {
        const idx = window.__lastAudioIndex;
        window.__lastAudioIndex = -1;
        return idx;
      });

      const targetLetter = await page.evaluate(idx => letters[idx].letter, targetIdx);
      const buttons = page.locator('#earOptions button');
      const count = await buttons.count();
      let clicked = false;

      for (let i = 0; i < count; i++) {
        const btnText = (await buttons.nth(i).textContent()).trim();
        const isTarget = btnText === targetLetter.trim();
        if ((shouldBeCorrect && isTarget) || (!shouldBeCorrect && !isTarget)) {
          await buttons.nth(i).click();
          clicked = true;
          break;
        }
      }
      assert.ok(clicked, `Failed to click ${shouldBeCorrect ? 'correct' : 'incorrect'} option`);
      return targetIdx;
    };

    // Question 1: incorrect
    const q1Target = await answerEarQuestion(false);
    await page.click('#earNext');

    // Question 2: correct
    await answerEarQuestion(true);
    await page.click('#earNext');

    // Question 3: correct
    await answerEarQuestion(true);
    await page.click('#earNext');

    // Question 4: incorrect (target should match Q1 target)
    const q4Target = await answerEarQuestion(false);
    assert.equal(q4Target, q1Target, 'Question 4 target must be the same as Question 1');

    await page.click('#soundClose');

    const hardCountText = (await page.textContent('#hardCount')).trim();
    assert.equal(hardCountText, '1');

    await page.reload();
    await page.click('#statsBtn');

    assert.equal(await page.locator('#hardList button').count(), 1);

    const storedData = JSON.parse(await page.evaluate(() => localStorage.getItem('arabic.course.v1')));
    assert.equal(storedData.errors[q1Target], 2);
    assert.equal(storedData.runs[q1Target], 0);
    assert.ok(storedData.best.every(val => val === null), 'All best values should be null');

    await page.click('#practice');
    const seen = await page.evaluate(() => {
      const sequence = [];
      while (!document.querySelector('#exam').hidden && sequence.length < 8) {
        const prompt = document.querySelector('#prompt').textContent;
        const i = letters.findIndex(x=>x.name===prompt || x.letter===prompt);
        sequence.push(i);
        const answer = [...document.querySelectorAll('#answers button')].find(
          b => [letters[i].name, letters[i].letter].includes(b.textContent));
        answer.click();
        document.querySelector('#advance').click();
      }
      return sequence;
    });
    assert.equal(seen.indexOf(q1Target),2);
    assert.equal(seen.filter(x=>x===q1Target).length,3);
    assert.equal(await page.locator('#hardList button').count(),0);
    console.log('PASS descending mistakes, ties, hearing retries, saved errors, three correct, unchanged lesson scores');
  } finally {
    await browser.close();
  }
})();
