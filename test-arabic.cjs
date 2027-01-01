const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const url=process.argv[2]||require('node:url').pathToFileURL(path.resolve('index.html')).href;
const key='arabic.course.v1';
const settings={viewport:{width:360,height:640},isMobile:true,hasTouch:true,timezoneId:'Asia/Yekaterinburg',reducedMotion:'reduce'};
const names='Алиф|Ба|Та|Са|Джим|Ха|Хо|Даль|Заль|Ра|Зайн|Син|Шин|Сод|Дод|То|Зо|Айн|Гайн|Фа|Каф|Кяф|Лям|Мим|Нун|Ха лёгкая|Уау|Йа'.split('|');
const reference=[...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'].map((letter,i)=>{
 const initial=letter+('ادذرزو'.includes(letter)?'':'ـ');
 return {letter,name:names[i],initial,medial:'ـ'+initial,final:'ـ'+letter};
});
const vocabulary='باب дверь,بيت дом,كتاب книга,قلم ручка,شمس солнце,قمر луна,ماء вода,خبز хлеб,مسجد мечеть,مدرسة школа'.split(',').map(pair=>{const [word,translation]=pair.split(' ');return {word,translation}});
(async()=>{
const browser=await chromium.launch();
try{
const p=await browser.newPage(settings);
p.setDefaultTimeout(4000);
p.on('pageerror',err=>{console.error(err);process.exitCode=1});
await p.goto(url);
await p.evaluate(()=>document.fonts.ready);
const seed=async obj=>{await p.evaluate(([key,obj])=>localStorage.setItem(key,JSON.stringify(obj)),[key,obj]);await p.reload();await p.evaluate(()=>document.fonts.ready)};
const click=selector=>p.locator(selector).first().click();
fs.mkdirSync('qa',{recursive:true});

assert.deepEqual(await p.evaluate(()=>letters),reference);
assert.deepEqual(await p.evaluate(()=>words),vocabulary);
await seed({best:Array(7).fill(12),errors:Array(28).fill(1)});
const results=await p.evaluate(()=>{
 const $=s=>document.querySelector(s),tap=s=>$(s).click();
 const issues=new Set(),rows=[],pairs=[];
 function rtl(n){
  if(getComputedStyle(n).direction!=='rtl'||n.closest('[lang]')?.lang!=='ar')issues.add('node '+(n.id||n.outerHTML.slice(0,55)));
 }
 function row(sel){
  const nodes=[...document.querySelectorAll(sel)];
  nodes.forEach((n,i)=>{
   rtl(n);
   if(i&&n.getBoundingClientRect().left>=nodes[i-1].getBoundingClientRect().left)issues.add(sel);
  });
 }
 for(const s of document.querySelectorAll('.sample'))rowElements(s);
 function rowElements(s){const a=[...s.children];a.forEach((n,i)=>{rtl(n);if(i&&n.offsetLeft>=a[i-1].offsetLeft)issues.add(s.id||s.className)})}
 tap('#statsBtn');row('#hardList button:nth-child(-n+7)');tap('#stats .leave');
 tap('#alphabetBtn');tap('#gridBtn');row('#grid button:nth-child(-n+4)');tap('#alphabet .close');
 for(const item of letters){
  tap('#card');rtl($('#glyph'));row('#forms b');
  const actual=[...document.querySelectorAll('#forms b')].map(n=>n.textContent);
  const expected=item.initial===item.letter?[item.letter,item.final]:[item.initial,item.medial,item.final];
  if($('#glyph').textContent!==item.letter||$('#nameLabel').textContent!==item.name||actual.join('|')!==expected.join('|'))issues.add(item.name);
  rows.push([item.name,$('#glyph').textContent,...actual]);tap('#next');
 }
 tap('#toHome');tap('#wordsBtn');
 const canvas=document.createElement('canvas');canvas.width=400;canvas.height=160;
 const ctx=canvas.getContext('2d');ctx.font='72px "Noto Naskh Arabic"';ctx.direction='rtl';
 function render(s){ctx.clearRect(0,0,400,160);ctx.fillText(s,390,105);return canvas.toDataURL()}
 function whole(sel,word){
  const n=$(sel);rtl(n);
  if(n.childNodes.length!==1||n.textContent!==word)issues.add(sel+word);
  const range=new Range();let prev=Infinity;
  for(let i=0;i<word.length;i++){range.setStart(n.firstChild,i);range.setEnd(n.firstChild,i+1);const x=range.getBoundingClientRect().x;if(x>=prev)issues.add('positions '+word);prev=x}
 }
 const masks=[];
 for(const {word} of words){
  whole('#whole',word);row('#parts span');
  if($('#parts').textContent!==word)issues.add('parts '+word);
  let mask='';
  for(let i=1;i<word.length;i++)mask+=render(word)===render(word.slice(0,i)+'\u200c'+word.slice(i))?'0':'1';
  masks.push(mask);
  pairs.push([word,...Array.from($('#parts').children,n=>n.textContent)]);tap('#wordNext');
 }
 tap('#startGame');
 for(const {word} of words){
  row('#bank button');
  for(const char of word)[...document.querySelectorAll('#bank button:enabled')].find(n=>n.textContent===char).click();
  whole('#assembled',word);row('#slots span');tap('#gameNext');
 }
 tap('#toWords');tap('#vocabulary .leave');tap('.lesson');
 for(let i=0;i<4;i++)tap('#next');
 for(let i=0;i<12;i++){
  const q=letters.find(x=>[$('#prompt').textContent].includes(i<6?x.letter:x.name));
  if(i<6)rtl($('#prompt'));else row('#answers button:nth-child(-n+2)');
  const opts=[...document.querySelectorAll('#answers button')];
  if(new Set(opts.map(n=>n.textContent)).size!==4)issues.add('duplicate');
  opts.find(n=>n.textContent===(i<6?q.name:q.letter)).click();tap('#advance');
 }
 return {rows,pairs,masks,issues:[...issues]};
});
console.log('28 letters, 84 forms, 10 words',results.masks,results.issues);
assert.deepEqual(results.masks,['10','11','110','11','11','11','10','11','111','1001']);
await p.setViewportSize({width:980,height:940});
await p.evaluate(({rows,pairs})=>{
 document.body.replaceChildren();
 document.body.style='display:grid;grid-template-columns:repeat(3,1fr);align-content:start;padding:14px;gap:6px';
 for(const [name,...cells] of [...rows,...pairs]){
 const box=document.createElement('div');box.style='display:flex;align-items:center;justify-content:space-evenly;background:white;border-radius:12px;height:58px';
 const title=document.createElement('strong');title.textContent=name;box.append(title);
 if(/[\u0600-\u06ff]/.test(name)){title.dir='rtl';title.lang='ar';title.style='font:32px "Noto Naskh Arabic";color:#90510e'}
 const grid=document.createElement('div');grid.dir='rtl';grid.lang='ar';grid.style='display:flex;align-items:center;gap:13px;font:30px "Noto Naskh Arabic"';
 cells.forEach(c=>{const b=document.createElement('span');b.textContent=c;grid.append(b)});
 box.append(grid);document.body.append(box);
 }
},results);
await p.screenshot({path:'qa/table.png'});
assert.deepEqual(results.issues,[]);
}finally{await browser.close()}})();
