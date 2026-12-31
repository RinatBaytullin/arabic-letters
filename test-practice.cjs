const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch();
try{
const p=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(2500);p.on('pageerror',e=>console.log('ERROR',e.message));
await p.goto(process.argv[2]||require('url').pathToFileURL(process.cwd()+'/index.html').href);
await p.evaluate(()=>document.fonts.ready);
const click=s=>p.locator(s).first().click(), size=(width,height)=>p.setViewportSize({width,height}), shot=name=>p.screenshot({path:'qa/'+name+'.png'});

require('node:fs').mkdirSync('qa',{recursive:true});await size(390,844);
const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('arabic.course.v1')));
const item=i=>'.lesson:nth-child('+(i+1)+')';
const go=async i=>{
 await click(item(i));
 for(let k=0;k<4;k++){
   assert.equal(await p.textContent('#glyph'),await p.evaluate(index=>letters[index].letter,i*4+k));
   await click('#next');
 }
};
const answer=async good=>p.evaluate(good=>{
 const prompt=document.querySelector('#prompt');
 const q=letters.find(x=>x.letter===prompt.textContent||x.name===prompt.textContent);
 const choices=[...document.querySelectorAll('#answers button')];
 if(choices.length!==4||!document.querySelector('#advance').disabled)throw Error('answer state');
 const right=prompt.lang==='ar'?q.name:q.letter;
 choices.find(b=>(b.textContent===right)===good).click();
 if(document.querySelector('#answers .right').textContent!==right||document.querySelectorAll('#answers button:disabled').length!==4)throw Error('feedback');
 if(!good&&!document.querySelector('#feedback').textContent.includes(right))throw Error('missing correction');
},good);

const seed=async raw=>{
 await p.evaluate(raw=>localStorage.setItem('arabic.course.v1',raw),raw);
 await p.reload();
};
await seed('{bad');
assert.equal(await p.locator('.lesson:disabled').count(),6);
p.once('dialog',d=>d.accept());
await click('#wordsBtn');
assert.ok(await p.isHidden('#vocabulary'));
await go(0);
const first=await p.textContent('#prompt');
await answer(false);await click('#advance');
for(let i=0;i<2;i++) {
 const target=await p.textContent('#prompt');
 assert.notEqual(target,first);
 await answer(true);await click('#advance');
}
await p.evaluate(first=>{
 const expected=letters.find(x=>x.letter===first);
 if(![expected.name,first].includes(document.querySelector('#prompt').textContent))throw Error('wrong interval');
},first);
await answer(true);await click('#exam .leave');await click('#statsBtn');
assert.equal(await p.locator('#hardList button').count(),1);
await click('#hardList button');await shot('hard');
await click('#practice');await answer(true);await click('#advance');
await answer(false);await click('#advance');
for(let i=0;i<5;i++){await answer(true);await click('#advance')}
assert.ok(await p.isVisible('#stats'));assert.equal(await p.locator('#hardList button').count(),0);
assert.equal((await stored()).errors.reduce((a,b)=>a+b),2);
const legacy={best:Array(7).fill(10),errors:Array(28).fill(1),sessions:Array(7).fill(null),last:6};
await seed(JSON.stringify(legacy));await click('#statsBtn');
assert.equal(await p.locator('#hardList button').count(),28);
await click('#stats .leave');await click('#wordsBtn');
const list='باب дверь,بيت дом,كتاب книга,قلم ручка,شمس солнце,قمر луна,ماء вода,خبز хлеб,مسجد мечеть,مدرسة школа'.split(',');
for(const pair of list){
 const [word,translation]=pair.split(' ');
 assert.equal(await p.textContent('#whole'),word);
 assert.deepEqual(await p.locator('#parts span').allTextContents(),[...word]);
 assert.equal(await p.textContent('#translation'),'Показать перевод');
 await click('#wordCard');assert.equal(await p.textContent('#translation'),translation);
 if(word==='كتاب')await shot('book');
 await click('#wordNext');
}
await click('#wordPrev');await p.reload();await click('#wordsBtn');
assert.equal(await p.textContent('#whole'),'مدرسة');
await click('#vocabulary .leave');await click('#statsBtn');
p.once('dialog',d=>d.dismiss());await click('#reset');assert.equal((await stored()).best[6],10);
p.once('dialog',d=>d.accept());await click('#reset');assert.equal(await stored(),null);
assert.equal(await p.locator('.lesson:disabled').count(),6);
console.log('PASS corruption, spacing, 3 consecutive, migration, 10 words, resume, cancel and confirm reset');
}finally{await browser.close()}})();
