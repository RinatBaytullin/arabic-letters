const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

const targetUrl = process.argv[2] || pathToFileURL(path.join(process.cwd(), 'index.html')).href;
const viewports = [
  { width: 360, height: 640 },
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 667, height: 375 },
  { width: 568, height: 320 }
];

(async () => {
  const browser = await chromium.launch({ headless: true });

  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport,
      isMobile: true,
      hasTouch: true
    });

    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const pageErrors = [];
    page.on('pageerror', err => pageErrors.push(err.message));

    await page.addInitScript(() => {
      window.__audioPlays = [];
      window.__playCalls = 0;
      const originalPlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.__playCalls++;
        window.__audio = this;
        this.onplaying = () => window.__audioPlays.push(this.src);
        return originalPlay.call(this);
      };
    });

    await page.goto(targetUrl);
    assert.equal(pageErrors.length, 0, `Page errors on load (${viewport.width}x${viewport.height}): ${pageErrors.join('; ')}`);

    async function fit(){
    const hasScroll = await page.evaluate(() => {
      return document.documentElement.scrollHeight > window.innerHeight || document.body.scrollHeight > window.innerHeight;
    });
    assert.equal(hasScroll, false, `Body scroll detected in viewport ${viewport.width}x${viewport.height}`);

    const btnOverflow = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button, [role="button"]'));
      return btns.some(b => {
        const r = b.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        return r.right > window.innerWidth + 1 || r.bottom > window.innerHeight + 1 || r.left < -1 || r.top < -1;
      });
    });
    assert.equal(btnOverflow, false, `Buttons out of viewport bounds in ${viewport.width}x${viewport.height}`);

    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollHeight<=d.clientHeight+1 && d.scrollWidth<=d.clientWidth+1)));
    }
    const play = async sel=>{
      const n = await page.evaluate(()=>__audioPlays.length);
      await page.tap(sel);
      await page.waitForFunction(count=>__audioPlays.length>count,n);
    };
    await fit();
    await page.tap('#soundBtn');
    await fit();
    const isDialogOpen = await page.evaluate(() => {
      const el = document.querySelector('#soundPanel');
      return el && (el.open || getComputedStyle(el).display !== 'none');
    });
    assert.ok(isDialogOpen, '#soundPanel dialog should be visible');

    await page.tap('#muteVoice');
    assert.ok(await page.evaluate(()=>voice.muted && document.querySelector('#playAll').disabled));
    await page.reload();
    assert.ok(await page.evaluate(()=>voice.muted));
    await page.tap('#soundBtn');
    await page.tap('#muteVoice');
    await play('#playAll');
    await page.tap('#playAll');
    await play('#trainEar');
    await play('#hearAgain');
    assert.ok(await page.$eval('#earOptions button', b=>parseFloat(getComputedStyle(b).fontSize)>=40));
    await fit();
    let correct = 0;
    for (let q = 0; q < 8; q++) {
      const optionsText = await page.$$eval('#earOptions button', btns => btns.map(b => b.textContent.trim()));
      assert.equal(optionsText.length, 4, 'Should present 4 option buttons');
      assert.equal(new Set(optionsText).size, 4, 'Options must contain 4 distinct letters');

      const expected = await page.evaluate(() => {
        const src = __audioPlays.at(-1);
        const index = window.alifAudio ? alifAudio.indexOf(src) : Number(src.slice(-6,-4))-1;
        return letters[index].letter;
      });
      assert.ok(optionsText.includes(expected));
      const pick = (optionsText.indexOf(expected) + q%2)%4;
      await page.locator('#earOptions button').nth(pick).tap();

      const allDisabled = await page.$$eval('#earOptions button', btns => btns.every(b => b.disabled));
      assert.ok(allDisabled, 'All options should be disabled after selection');

      assert.equal(await page.textContent('#earOptions .correct'), expected);
      if(q%2===0) correct++;
      await fit();
      if(q<7) await play('#earNext');
      else await page.tap('#earNext');
    }
    assert.equal(await page.textContent('#soundName'), correct+' из 8 верно');
    await page.tap('#soundClose');
    await page.tap('#alphabetBtn');
    await fit();
    const calls = () => page.evaluate(() => __playCalls);
    const before = await calls();
    await play('#card');
    assert.equal(await calls(), before + 1);
    await page.tap('#card');
    assert.equal(await calls(), before + 1);
    assert.ok(await page.evaluate(() => __audio.paused));
    await play('#replay');
    assert.equal(await page.locator('#card.flipped').count(), 0);
    await play('#card');
    await play('#replay');
    await page.tap('#soundToggle');
    assert.strictEqual(await page.evaluate(() => voice.muted), true);
    assert.strictEqual(await page.isDisabled('#replay'), true);

    const playsBefore = await page.evaluate(() => window.__audioPlays.length);
    await page.tap('#card');
    await page.tap('#card');
    assert.ok(await page.evaluate(() => __audio.paused));
    const playsAfter = await page.evaluate(() => window.__audioPlays.length);
    assert.strictEqual(playsAfter, playsBefore);

    await page.tap('#soundToggle');
    assert.strictEqual(await page.evaluate(() => voice.muted), false);

    await play('#replay');

    assert.strictEqual(await page.evaluate(() => document.getElementById('card').classList.contains('flipped')), true);
    assert.ok(await page.locator('#card.flipped').count());
    await fit();
    await page.tap('#toHome');
    console.log('PASS',viewport);
    assert.equal(pageErrors.length, 0, `Page errors encountered (${viewport.width}x${viewport.height}): ${pageErrors.join('; ')}`);
    await context.close();
  }

  await browser.close();
})().catch(err => {
  console.error(err);
  process.exit(1);
});
