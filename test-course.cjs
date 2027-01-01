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
async function finish(score,start=0){
 for(let k=start;k<12;k++){
  for(let n=0;await p.textContent('#testTitle')==='Повторение';n++){
   assert.ok(n<5);
   await answer(true);
   await p.evaluate(()=>document.querySelector('#advance').click());
  }
  assert.equal(await p.getAttribute('#prompt','lang'),k<6?'ar':'ru');
  await answer(k-start<score);
  if(k===6&&score===9)await shot('reverse');
  await p.evaluate(()=>document.querySelector('#advance').click());
 }
 for(let n=0;await p.isVisible('#exam');n++){
  assert.ok(n<6);
  assert.equal(await p.textContent('#testTitle'),'Закрепление');
  await answer(true);
  await p.click('#advance');
 }
 assert.equal(await p.textContent('#score'),score+' / 12');
}
assert.equal(await p.locator('.lesson:disabled').count(),6);
await shot('lessons');
await click(item(0));await click('#next');await p.reload();await click(item(0));
assert.equal(await p.textContent('#glyph'),'ب');
for(let i=0;i<3;i++)await click('#next');
await answer(false);await shot('error');
const snapshot=await stored();
await p.reload();await click(item(0));assert.deepEqual(await stored(),snapshot);
assert.equal(await p.locator('#answers button:disabled').count(),4);
await click('#advance');await finish(10,1);await shot('pass');
await click('#repeat');await finish(9);await click('#result .leave');
assert.equal((await stored()).best[0],10);
await go(1);await finish(9);await shot('retry');await click('#result .leave');
assert.equal(await p.locator('.lesson:disabled').count(),5);
await go(1);await finish(10);
for(let i=2;i<7;i++){
 await click('#continue');
 for(let k=0;k<4;k++)await click('#next');
 await finish(12);
}
await shot('complete');await p.reload();
assert.deepEqual((await stored()).best,[10,10,12,12,12,12,12]);
assert.equal((await stored()).errors.reduce((a,b)=>a+b),10);
assert.equal(await p.locator('.lesson:disabled').count(),0);
await shot('passed');
console.log('PASS all 7 lessons, 9 attempts, 108 answers, 10 mistakes, reload and best scores');
}finally{await browser.close()}})();
