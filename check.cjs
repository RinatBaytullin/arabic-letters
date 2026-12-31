const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch();
try{
const p=await browser.newPage({hasTouch:true,reducedMotion:'reduce'});
p.on('pageerror',console.error)
await p.goto(require('url').pathToFileURL(__dirname+(process.argv[2]||'/index.html')).href);
await p.click('#alphabetBtn');
await p.evaluate(()=>document.fonts.ready);
for(const [width,height] of [[390,844],[320,420],[320,480],[320,568],[375,610],[430,932],[568,240],[568,320],[844,390],[1280,800]]){
await p.setViewportSize({width,height});
if(width===390)await p.screenshot({path:'front.png'});
await p.evaluate(()=>{
 for(const item of letters){
 const $=s=>document.querySelector(s);
 if($('#glyph').textContent!==item.letter||document.getElementById('glyph').scrollWidth>document.getElementById('card').clientWidth||document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight)throw Error(item.letter);
 $('#card').click();
 const rect=s=>$(s).getBoundingClientRect();
 if(parseFloat(getComputedStyle($('#forms small')).fontSize)<14 || rect('nav').bottom>innerHeight)throw Error('layout '+item.letter);
 if(rect('#note').bottom>rect('.back .flip').top||$('#nameLabel').textContent!==item.name||[...document.querySelectorAll('#forms b')].map(b=>b.textContent).join('')!==(item.initial===item.letter?item.letter:item.initial+item.medial)+item.final)throw Error('back '+item.letter+rect('#note').bottom+' '+rect('.back .flip').top+' '+getComputedStyle(document.querySelector('.back')).transition)
 $('#next').click()
 }
});
console.log(width,'ok');
if(width===320){await p.tap('#card');await p.screenshot({path:'small.png'});await p.tap('#card')}
}
await p.setViewportSize({width:390,height:844});
await p.tap('#prev');assert.equal(await p.textContent('#glyph'),'ي');
await p.tap('#gridBtn');await p.tap('#grid button:nth-child(2)');
await p.reload();await p.click('#alphabetBtn');assert.equal(await p.textContent('#glyph'),'ب');
await p.tap('#card');await p.screenshot({path:'back.png'});
const c=await p.context().newCDPSession(p);
for(const [type,x] of [['touchStart',280],['touchMove',90],['touchEnd',0]])await c.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:320}]:[]});
assert.equal(await p.textContent('#glyph'),'ت');assert.equal(await p.locator('.flipped').count(),0);
await p.tap('#card');
assert.equal(await p.locator('.flipped').count(),1);
console.log('swipe ok',await p.evaluate(()=>document.fonts.check('96px "Noto Naskh Arabic"')));
}finally{await browser.close()}
})();




