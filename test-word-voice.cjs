const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

(async () => {
  const file = process.argv[2] || pathToFileURL(require('node:path').resolve(__dirname, 'index.html')).href;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(7500);
    await page.addInitScript(() => {
      window.calls = [];
      window.started = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function() {
        const id = window.alifWords ? alifWords.indexOf(this.src) : Number(new URL(this.src).pathname.match(/words\/(\d+)\.wav$/)?.[1])-1;
        window.calls.push(id);
        window.clip = this;
        this.onplaying = () => window.started.push(id);
        return play.call(this);
      };
    });
    await page.goto(file);
    await page.evaluate(() => {
      localStorage.setItem('arabic.course.v1', JSON.stringify({best:Array(7).fill(10),word:0}));
    });
    await page.reload();
    await page.tap('#wordsBtn');
    const list = await page.evaluate(() => words.map(w => w.word));
    assert.deepEqual(list,'باب بيت كتاب قلم شمس قمر ماء خبز مسجد مدرسة'.split(' '));
    const expected = [];
    const quiet = async () => assert.deepEqual(await page.evaluate(()=>calls),expected);
    async function played(i) {
      expected.push(i);
      await page.waitForFunction(n=>started.length>=n,expected.length);
      await quiet();
      assert.deepEqual(await page.evaluate(()=>started),expected);
    }
    for (const [i,word] of list.entries()) {
      assert.equal(await page.textContent('#whole'),word);
      await page.tap('#wordCard');
      await played(i);
      await page.tap('#wordCard');
      await quiet();
      assert.ok(await page.evaluate(()=>clip.paused));
      await page.tap('#wordReplay');
      await played(i);
      await page.tap('#wordNext');
      await quiet();
    }
    console.log('PASS 10 reveals, silent close and navigation, 10 replays');
    await page.tap('#vocabularyMute');
    await page.tap('#wordCard');
    await quiet();
    assert.ok(await page.isDisabled('#wordReplay'));
    await page.tap('#startGame');
    assert.ok(await page.evaluate(()=>voice.muted));
    await page.tap('#builderMute');
    for (const [i,word] of list.entries()) {
      assert.ok(await page.isHidden('#gameReplay'));
      for (const char of word) {
        await quiet();
        await page.locator('#bank button:enabled').filter({hasText:char}).first().tap();
      }
      await played(i);
      await page.tap('#gameReplay');
      await played(i);
      await page.tap('#gameNext');
      await quiet();
      assert.ok(await page.evaluate(()=>clip.paused));
    }
    assert.deepEqual(errors,[]);
    console.log('PASS 10 solved words, 10 game replays, mute, no premature sound');
  } finally { await browser.close(); }
})();
