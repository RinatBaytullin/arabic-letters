const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const browser=await chromium.launch();
 try {
  const ctx=await browser.newContext({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
  async function open(){
   const p=await ctx.newPage();
   p.setDefaultTimeout(5000);
   await p.goto(url);
   await p.locator('.lesson').first().tap();
   return p;
  }
  let p=await open();
  for(let i=0;i<4;i++)await p.tap('#next');
  const answer=async good=>p.evaluate(good=>{
    const prompt=document.querySelector('#prompt');
    const target=letters.find(x=>[x.name,x.letter].includes(prompt.textContent));
    const correct=prompt.lang==='ar'?target.name:target.letter;
    const buttons=[...document.querySelectorAll('#answers button')];
    const button=buttons.find(b=>(b.textContent===correct)===good);
    button.click();
    return target.name;
  },good);
  for(let i=0;i<11;i++){await answer(true);await p.tap('#advance')}
  const missed=await answer(false);
  assert.equal(await p.textContent('#advance'),'К закреплению');
  await p.tap('#advance');
  const others=[await answer(true)];
  const snapshot=await p.innerText('#exam');
  await p.close();p=await open();
  assert.equal(await p.innerText('#exam'),snapshot);
  assert.equal(await p.locator('#answers button:disabled').count(),4);
  await p.tap('#advance');others.push(await answer(true));
  await p.tap('#advance');
  assert(!others.includes(missed));
  assert.equal(await answer(false),missed);
  assert.equal(await p.textContent('#advance'),'Результат');
  require('node:fs').mkdirSync('qa',{recursive:true});
  await p.screenshot({path:'qa/retry12.png'});
  await p.tap('#advance');
  assert.equal(await p.textContent('#score'),'11 / 12');
  await p.tap('#result .leave');
  assert.equal(await p.locator('.lesson:disabled').count(),5);
  await p.tap('#statsBtn');
  assert.equal(await p.locator('#hardList button').count(),1);
  console.log({missed,others,returned:missed,score:'11 / 12',resume:'OK',stillHard:true});
 }finally{await browser.close()}
})();
