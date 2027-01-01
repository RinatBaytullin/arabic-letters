const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const url = process.argv[2] || require('node:url').pathToFileURL(__dirname+'/index.html').href;

(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(6000);
    const tap = id => p.tap('#'+id);
    const snapshot = () => p.evaluate(()=>({...localStorage}));
    const edit = async name => {
      await tap('profileBtn');
      await p.locator('.person',{hasText:name}).locator('.edit').tap();
    };
    await p.goto(url);
    await edit('Ученик');
    assert(await p.isHidden('#deleteProfile'));
    await tap('closeProfiles');
    for (const name of ['Лев','Маша']) {
      await tap('profileBtn');
      await tap('addProfile');
      assert(await p.isHidden('#deleteProfile'));
      await p.fill('#profileName',name);
      await p.tap('#profileForm button[type=submit]');
    }
    const key = 'arabic.profiles.v1';
    const items = JSON.parse((await snapshot())[key]).items;
    const keys = items.map(({id})=>['arabic.course.v1','arabic_alphabet_card_index'].map(k=>id==='first'?k:k+'.'+id));
    await p.evaluate(list=>list.forEach(([course,card],i)=>{
      localStorage.setItem(course,JSON.stringify({best:[10+i],errors:[i+1]}));
      localStorage.setItem(card,String(i+1));
    }),keys);
    await p.reload();
    const before = await snapshot();
    await edit('Ученик');
    await tap('deleteProfile');
    assert.equal(await p.textContent('#deleteName'),'Ученик');
    await tap('cancelDelete');
    assert.deepEqual(await snapshot(),before);
    await tap('deleteProfile');
    await tap('confirmDelete');
    assert.equal(await p.textContent('#childName'),'Маша');
    await p.reload();
    assert.equal(JSON.parse((await snapshot())[key]).items.length,2);
    await edit('Маша');
    await tap('deleteProfile');
    await tap('confirmDelete');
    assert.equal(await p.textContent('#childName'),'Лев');
    await p.reload();
    await edit('Лев');
    assert(await p.isHidden('#deleteProfile'));
    const after = await snapshot();
    assert.deepEqual(JSON.parse(after[key]),{items:[items[1]],active:items[1].id});
    for (const k of [...keys[0],...keys[2]]) assert.equal(after[k],undefined);
    for (const k of keys[1]) assert.equal(after[k],before[k]);
    console.log('PASS cancellation, first and active removal, progress isolation, reload, last profile protected');
  } finally { await browser.close(); }
})();
