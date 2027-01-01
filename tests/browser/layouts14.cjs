'use strict';
// Exercise the three new designs in one resized tab so elements must reflow.
module.exports=async({page,assert})=>{
 const p=await page(1440,900,{reducedMotion:'reduce'});
 const failures=[];
 function detect(phase){
   const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
   const issues=[];
   const key=n=>n.id||n.dataset.act||n.className||n.tagName;
   const visible=n=>n&&n.offsetWidth>0&&n.offsetHeight>0;
   function width(n){
     if(n&&n.scrollWidth-n.clientWidth>2)issues.push('overflow '+key(n)+' '+(n.scrollWidth-n.clientWidth));
   }
   for(const n of all('body,#panel,#mast,#time-head,#time-foot,#time-line,.queue-page,#global-search,.time-main,.theme-grid'))width(n);
   const elements=all('#mast button,#sky-mode,#time-entry button,#mast .brand,#time-head>*:not(#time-stats),.time-buttons button,#time-slider,.time-speed,.queue-actions button,.queue-launch,.time-now button,.time-track,.time-bounds,.time-place,#time-stats,.reel-frame').filter(visible);
   for(const el of elements){
      const r=el.getBoundingClientRect();
      if(r.x<-.5||r.right>innerWidth+.5||r.y<-.5||r.bottom>innerHeight+.5&&!el.closest('#panel'))issues.push('viewport '+key(el)+' '+[r.x,r.y,r.width,r.height].map(Math.round));
   }
   const overlap=(a,b)=>{if(!visible(a)||!visible(b))return;
     const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();
     if(Math.min(x.right,y.right)-Math.max(x.left,y.left)>1&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1)issues.push('collision '+key(a)+' '+key(b));
   };
   overlap(q('#sky-mode'),q('#map-summary'));
   overlap(q('#time-entry'),q('#sky-actions'));overlap(q('#time-entry'),q('#sky-tools'));
   overlap(q('#mast .brand'),q('.mast-tools'));overlap(q('#top-nav'),q('.mast-tools'));
   overlap(q('#time-index'),q('.time-buttons'));overlap(q('.time-bounds'),q('.time-buttons'));
   overlap(q('.time-heading'),q('.time-scope'));overlap(q('#time-stats'),q('.time-scope'));
   if(innerHeight>490||innerWidth>800){
    const stars=all('.starmark,.time-point');
    if(stars.length!==55&&phase!=='write')issues.push('unexpected stars '+stars.length);
    const lost=stars.filter(el=>{
     const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5);
     return !hit||hit.closest('.starmark,.time-point')!==el;
    });
    if(lost.length)issues.push('blocked stars '+lost.map(n=>{
      const r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      const el=document.elementFromPoint(x,y);
      return n.title+'('+Math.round(x)+','+Math.round(y)+')→'+(el?.closest('.starmark')?.title||el?.outerHTML.slice(0,35));
    }).slice(0,6).join(' '));
    if(phase==='time'){
      const a=q('#time-head').getBoundingClientRect(),b=q('#time-foot').getBoundingClientRect();
      if(b.top-a.bottom<80)issues.push('sky less than 80px');
    }
   }
   return issues;
 }
 try{
   for(const [width,height] of [[320,568],[360,640],[375,667],[390,844],[412,915],[568,320],[768,1024],[801,700],[820,750],[895,650],[896,700],[1024,768],[1180,820],[1200,750],[1440,900],[1920,1080]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(100);
    const check=async(phase,theme)=>{
      const x=await p.evaluate(detect,phase);
      if(x.length){console.log(width,height,phase,theme,x);failures.push([width,height,phase,theme,x])}
    };
    for(const theme of ['jade','film','ink']){
      await p.evaluate(theme=>{Editions.choose(theme);applyLook()},theme);
      await p.waitForTimeout(55);await check('map',theme);
      await p.evaluate(()=>actions.rewind('all'));
      await p.waitForTimeout(120);await check('time',theme);
      await p.evaluate(()=>actions.timeClose());
    }
    await p.evaluate(()=>{Editions.choose('jade');applyLook();actions.writeQueue()});
    await p.waitForTimeout(90);await check('write','jade');
    await p.evaluate(()=>actions.queueClose());
   }
   assert.deepEqual(failures,[]);
   console.log('16 responsive sizes, theme switches, chronological view, queue, fixed hit targets OK');
 }finally{await p.context().close()}
};
