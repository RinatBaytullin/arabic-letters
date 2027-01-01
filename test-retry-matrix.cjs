const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const browser=await chromium.launch();
 try {
  const ctx=await browser.newContext({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
  const page=await ctx.newPage();
  await page.goto(url);
  await page.evaluate(()=>localStorage.setItem('arabic.course.v1',JSON.stringify({best:Array(7).fill(12)})));
  await page.reload();
  const result=await page.evaluate(()=>{
    const $=s=>document.querySelector(s), tap=s=>$(s).click();
    let cases=0,returns=0;
    for(let lesson=0;lesson<7;lesson++){
      for(const misses of [[],...Array.from({length:12},(_,i)=>[i+1]),[10,11,12],[11,12],[10,12],[10,11],Array.from({length:12},(_,i)=>i+1)]){
        $('.lesson:nth-child('+(lesson+1)+')').click();
        for(let i=0;i<4;i++)tap('#next');
        const sequence=[],errors=[];
        let scored=0;
        while(!$('#exam').hidden){
          if(sequence.length>50)throw Error('stuck');
          const q=letters.find(x=>[x.name,x.letter].includes($('#prompt').textContent));
          const main=$('#testTitle').textContent.startsWith('Урок');
          const miss=main&&misses.includes(++scored);
          if(miss)errors.push(sequence.length);
          sequence.push(q.letter);
          const right=$('#prompt').lang==='ar'?q.name:q.letter;
          const choices=[...document.querySelectorAll('#answers button')];
          if(new Set(choices.map(b=>b.textContent)).size!==4)throw Error('duplicate');
          choices.find(b=>(b.textContent===right)!==miss).click();
          tap('#advance');
        }
        if(scored!==12||$('#score').textContent!==(12-misses.length)+' / 12')throw Error('score');
        for(const i of errors){
          const gap=sequence.indexOf(sequence[i],i+1)-i-1;
          if(gap<2||gap>4)throw Error(JSON.stringify({lesson,misses,sequence,i,gap}));
          returns++;
        }
        cases++;
        tap('#result .leave');
      }
    }
    return {cases,returns};
  });
  assert.equal(result.cases,126);console.log(result);
 }finally{await browser.close()}
})();
