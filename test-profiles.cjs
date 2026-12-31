const { chromium } = require('playwright');
const path = require('path');
const { pathToFileURL } = require('url');
const assert = require('assert');

(async () => {
  const url = process.argv[2]
    ? (process.argv[2].startsWith('http') ? process.argv[2] : pathToFileURL(path.resolve(process.argv[2])).href)
    : pathToFileURL(path.resolve('index.html')).href;

  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({
      viewport: { width: 360, height: 640 },
      isMobile: true,
      hasTouch: true
    });

    const page = await context.newPage();
    page.setDefaultTimeout(4500);

    // 1. Установка старого прогресса для первого профиля до перезагрузки
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.setItem('arabic.course.v1', JSON.stringify({ best: [12, 10, null, null, null, null, null] }));
      localStorage.setItem('arabic_alphabet_card_index', '2');
    });
    await page.reload();

    // 2. Проверка открытия диалога профилей и первоначального состояния
    await page.click('#profileBtn');

    // Проверка редактирования, отмены и ошибок валидации
    const editBtn = page.locator('.edit').first();
    await editBtn.click();

    // Тест пустой строки
    await page.fill('#profileName', '');
    await page.click('#profileForm button[type=submit]');
    let errorVisible = await page.locator('#profileError').isVisible();
    assert(errorVisible, 'Должна отображаться ошибка при пустом имени');

    // Тест отмены редактирования (#cancelEdit)
    if (await page.locator('#cancelEdit').isVisible()) {
      await page.click('#cancelEdit');
    }

    // Переименование первого профиля
    await editBtn.click();
    await page.fill('#profileName', 'Ученик 1');
    const avatarBtn = page.locator('#icons button').first();
    if (await avatarBtn.isVisible()) {
      await avatarBtn.click();
    }
    await page.click('#profileForm button[type=submit]');

    // Тест дубликата имени при создании второго профиля
    await page.click('#profileBtn');
    await page.click('#addProfile');
    await page.fill('#profileName', 'Ученик 1');
    await page.click('#profileForm button[type=submit]');
    errorVisible = await page.locator('#profileError').isVisible();
    assert(errorVisible, 'Должна отображаться ошибка при дублировании имени');

    // Создание второго профиля и авто-вход
    await page.fill('#profileName', 'Ученик 2');
    const avatarBtn2 = page.locator('#icons button').nth(1);
    if (await avatarBtn2.isVisible()) {
      await avatarBtn2.click();
    }
    await page.click('#profileForm button[type=submit]');

    // Закрытие профилей, если открыты
    if (await page.locator('#closeProfiles').isVisible()) {
      await page.click('#closeProfiles');
    }

    // 3. Проверка второго профиля (нового)
    await page.waitForSelector('#childName');
    const childNameText2 = await page.locator('#childName').textContent();
    assert(childNameText2.includes('Ученик 2'), 'Текущий профиль должен быть Ученик 2');

    // У второго профиля должно быть 6 заблокированных уроков
    const disabledCount2 = await page.locator('.lesson:disabled').count();
    assert.strictEqual(disabledCount2, 6, 'У второго профиля должно быть 6 заблокированных уроков');

    // Проверка алфавита у второго профиля (должна быть первая буква 'ا')
    await page.click('#alphabetBtn');
    await page.waitForSelector('#glyph');
    const glyph2 = (await page.locator('#glyph').textContent()).trim();
    assert.strictEqual(glyph2, 'ا', 'У второго профиля первая буква должна быть ا');
    await page.click('#toHome');

    await page.locator('.lesson').first().tap();
    for(let i=0;i<4;i++) await page.tap('#next');
    await page.locator('#answers button').first().tap();
    const savedAnswer=await page.textContent('#feedback');
    const savedPrompt=await page.textContent('#prompt');
    await page.tap('#exam .leave');

    // 4. Переключение на первый профиль через .pick с hasText
    await page.click('#profileBtn');
    await page.locator('.pick', { hasText: 'Ученик 1' }).click();

    if (await page.locator('#closeProfiles').isVisible()) {
      await page.click('#closeProfiles');
    }

    // Проверка отображения имени первого профиля
    const childNameText1 = await page.locator('#childName').textContent();
    assert(childNameText1.includes('Ученик 1'), 'Текущий профиль должен быть Ученик 1');

    // У первого профиля должно быть 4 заблокированных урока
    const disabledCount1 = await page.locator('.lesson:disabled').count();
    assert.strictEqual(disabledCount1, 4, 'У первого профиля должно быть 4 заблокированных урока');

    // Проверка алфавита у первого профиля (индекс 2 -> буква 'ت')
    await page.click('#alphabetBtn');
    await page.waitForSelector('#glyph');
    const glyph1 = (await page.locator('#glyph').textContent()).trim();
    assert.strictEqual(glyph1, 'ت', 'У первого профиля буква по индексу 2 должна быть ت');

    // Проверка работы кнопки #next и возврата #toHome
    await page.click('#next');
    await page.click('#toHome');

    // 5. Раздельное сохранение при перезагрузке
    await page.reload();
    await page.waitForSelector('#childName');
    const reloadedChildName = await page.locator('#childName').textContent();
    assert(reloadedChildName.includes('Ученик 1'), 'После перезагрузки активен первый профиль');

    const reloadedDisabled1 = await page.locator('.lesson:disabled').count();
    assert.strictEqual(reloadedDisabled1, 4, 'Прогресс первого профиля сохраняется после reload');

    // 6. Сброс статистики только текущего профиля (#statsBtn -> #reset)
    page.once('dialog', dialog => dialog.accept());
    await page.click('#statsBtn');
    await page.click('#reset');

    // После сброса у первого профиля должно стать 6 заблокированных уроков
    const resetDisabled1 = await page.locator('.lesson:disabled').count();
    assert.strictEqual(resetDisabled1, 6, 'После сброса у первого профиля должно быть 6 заблокированных уроков');

    // Проверяем, что второй профиль не пострадал
    await page.click('#profileBtn');
    await page.locator('.pick', { hasText: 'Ученик 2' }).click();
    if (await page.locator('#closeProfiles').isVisible()) {
      await page.click('#closeProfiles');
    }
    const profile2Disabled = await page.locator('.lesson:disabled').count();
    assert.strictEqual(profile2Disabled, 6, 'Второй профиль остался целостным');

    await page.locator('.lesson').first().tap();
    assert.equal(await page.textContent('#feedback'),savedAnswer);
    assert.equal(await page.textContent('#prompt'),savedPrompt);
    assert.equal(await page.locator('#answers button:disabled').count(),4);

    console.log('Все тесты профилей успешно пройдены!');
  } catch (error) {
    console.error('Ошибка при выполнении теста:', error);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
