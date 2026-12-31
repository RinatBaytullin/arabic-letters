const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const url=process.argv[2]||require('node:url').pathToFileURL(path.resolve('index.html')).href;
const key='arabic.course.v1';
const settings={viewport:{width:360,height:640},isMobile:true,hasTouch:true,timezoneId:'Asia/Yekaterinburg',reducedMotion:'reduce'};
(async()=>{
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'alif-qa-'));
 let ctx;
 const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const pick=async (p,name)=>{
   await p.tap('#profileBtn');
   await p.locator('.pick',{hasText:name}).tap();
 };
 async function open(date){
   ctx=await chromium.launchPersistentContext(dir,settings);
   const p=ctx.pages()[0];
   await p.clock.setFixedTime(new Date(date+'+05:00'));
   await p.goto(url);
   p.setDefaultTimeout(4000);
   return p;
 }
 try{
 let p=await open('2027-01-03T08:01:00');
 await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({best:Array(7).fill(12),errors:[2],day:localDay()-1,streak:3,word:2})),key);
 await p.reload();
 await p.tap('#wordsBtn');await p.tap('#startGame');
 await p.tap('#hint'); await p.tap('.suggested');
 assert.equal(await p.textContent('#assembled'),'ك');
 await p.tap('#toWords');await p.tap('#vocabulary .leave');
 await p.tap('#profileBtn');await p.tap('#addProfile');
 await p.fill('#profileName','Лев');
 await p.tap('#profileForm button[type=submit]');
 await p.tap('#statsBtn');
 assert.equal(await p.textContent('#days'),'0');
 assert.equal(await p.textContent('#learned'),'0 / 28');
 assert.equal(await p.locator('#hardList button').count(),0);
 await p.tap('#stats .leave');
 await p.locator('.lesson').first().tap();await p.tap('#next');
 await ctx.close();
 p=await open('2027-01-03T08:04:00');
 assert.equal(await p.textContent('#childName'),'Лев');
 await p.locator('.lesson').first().tap();
 assert.equal(await p.textContent('#glyph'),'ب');
 await p.tap('#toHome');
 const other=await ctx.newPage();
 await other.goto(url);
 await pick(p,'Ученик');
 await p.tap('#statsBtn');
 assert.equal(await p.textContent('#days'),'4');
 assert.equal(await p.textContent('#learned'),'27 / 28');
 assert.equal(await p.locator('#hardList button').count(),1);
 await p.tap('#stats .leave');await p.tap('#wordsBtn');await p.tap('#startGame');
 assert.equal(await p.textContent('#assembled'),'ك');
 assert.equal(await other.textContent('#childName'),'Лев');
 await other.locator('.lesson').first().tap();await other.tap('#next');
 assert.equal(await other.textContent('#glyph'),'ت');
 assert.equal((await read(p)).round.filled,1);
 await p.tap('#toWords');await p.tap('#vocabulary .leave');
 await pick(p,'Лев');await p.locator('.lesson').first().tap();
 assert.equal(await p.textContent('#glyph'),'ت');
 console.log('PASS profile selection after browser restart, separate tabs, card, game, streak, errors, 28-letter counts');
 }finally{if(ctx)await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
})();
