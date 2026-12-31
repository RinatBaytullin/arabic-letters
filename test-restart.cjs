const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const url=process.argv[2]||require('node:url').pathToFileURL(path.resolve('index.html')).href;
const key='arabic.course.v1';
const settings={viewport:{width:360,height:640},isMobile:true,hasTouch:true,timezoneId:'Asia/Yekaterinburg',reducedMotion:'reduce'};
(async()=>{
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'alif-qa-'));
 let ctx;
 const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 async function open(date){
   ctx=await chromium.launchPersistentContext(dir,settings);
   const p=ctx.pages()[0];
   await p.clock.setFixedTime(new Date(date+'+05:00'));
   await p.goto(url);
   p.setDefaultTimeout(4000);
   return p;
 }
 try{
 let p=await open('2026-12-31T23:59:30');
 await p.locator('.lesson').first().tap();await p.tap('#next');
 await ctx.close();
 p=await open('2027-01-01T00:01:00');
 await p.locator('.lesson').first().tap();
 assert.equal(await p.textContent('#glyph'),'ب');
 assert.equal((await read(p)).streak,2);
 for(let i=0;i<3;i++)await p.tap('#next');
 await p.locator('#answers button').first().tap();
 const snapshot=await read(p);
 await ctx.close();
 p=await open('2027-01-01T17:00:00');
 await p.locator('.lesson').first().tap();
 assert.deepEqual(await read(p),snapshot);
 assert.equal(await p.locator('#answers button:disabled').count(),4);
 console.log('PASS browser restart, midnight, test answer');
 await p.tap('#exam .leave');await p.tap('#statsBtn');
 await p.clock.setFixedTime(new Date('2027-01-03T08:00:00+05:00'));
 await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
 assert.equal(await p.textContent('#days'),'0');
 console.log('PASS open stats after missed Jan 2');
 await p.tap('#stats .leave');await p.tap('#statsBtn');
 assert.equal(await p.textContent('#days'),'0');
 await p.tap('#stats .leave');await p.tap('#alphabetBtn');
 assert.equal((await read(p)).streak,1);
 console.log('PASS Jan 3 after skip, 0 to 1');
 await ctx.close();
 p=await open('2027-01-03T08:01:00');
 const other=await ctx.newPage();
 await other.clock.setFixedTime(new Date('2027-01-03T08:02:00+05:00'));
 await other.goto(url);
 await p.locator('.lesson').first().click();await p.click('#advance');
 const step1=(await read(p)).sessions[0].step;
 await other.click('#alphabetBtn');
 assert.equal(step1,1);
 assert.equal((await read(p)).sessions[0].step,step1);
 console.log('PASS second tab preserved test step');
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})();
