'use strict';
module.exports=async({page,assert,doAct,path})=>{
 for(const [w,h] of [[390,844],[1440,900]]){
   const p=await page(w,h,{reducedMotion:'no-preference'});
   const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
   const wait=()=>p.waitForFunction(()=>!document.querySelector('.pp-curl,.pp-turning'));
   const check=async no=>{await wait();assert.equal(await p.inputValue('#pp-no'),String(no))};
   const snap=async name=>p.screenshot({path:path.resolve('预览',(w===390?'手机':'电脑')+name+'.png')});
   const begin=async(x,y)=>{
     const a=await p.locator('#pp-sheet').boundingBox();
     await p.mouse.move(a.x+x*a.width,a.y+y*a.height);await p.mouse.down();
     return async X=>p.mouse.move(a.x+X*a.width,a.y+y*a.height,{steps:5});
   };
   try{
     const revision=await p.evaluate(()=>Vault.revision);
     await act('nav','profile');await act('passport',null,'#panel');await check(0);if(w===1440)await act('ppLayout');
     const shift=await begin(.93,.86);await shift(.55);
     assert.equal(await p.getAttribute('.pp-curl','data-direction'),'next');
     await snap('护照翻开');await shift(.89);await p.mouse.up();await check(0);
     await p.click('.pp-open');await p.waitForSelector('.pp-curl');await check(1);
     await p.click('#pp-next');await check(2);await p.click('#pp-next');await check(3);
     const id=await p.getAttribute('.pp-hit','data-id');
     const move=await begin(.82,.78);await move(.46);await snap('护照翻页');
     await move(.27);await p.mouse.up();await check(4);
     assert.notEqual(await p.getAttribute('.pp-hit','data-id'),id);
     const back=await begin(.08,.22);await back(.68);await snap('护照回翻');
     await p.mouse.up();await check(3);
     assert.equal(await p.getAttribute('.pp-hit','data-id'),id);
     await p.keyboard.press('ArrowRight');await check(4);
     await p.keyboard.press('ArrowLeft');await check(3);
     await p.selectOption('#pp-no','10');await p.waitForSelector('.pp-curl[data-direction=next]');await check(10);
     await p.selectOption('#pp-no','3');await p.waitForSelector('.pp-curl[data-direction=previous]');await check(3);
     await p.click('#pp-next');await p.click('#pp-next');await p.click('#pp-prev');await check(4);
     await p.click('#pp-prev');await p.selectOption('#pp-region','浙江省');await check(0);
     assert.equal(await p.locator('.pp-curl').count(),0);
     await p.selectOption('#pp-region','');await p.click('#pp-next');await p.keyboard.press('Escape');
     await p.waitForSelector('#modal',{state:'hidden'});
     await act('passport',null,'#panel');
     await p.emulateMedia({reducedMotion:'reduce'});
     await p.click('.pp-open');assert.equal(await p.locator('.pp-curl').count(),0);await check(1);
     await p.emulateMedia({reducedMotion:'no-preference'});await p.evaluate(()=>ui.motion=false);
     await p.click('#pp-next');assert.equal(await p.locator('.pp-curl').count(),0);await check(2);
     assert.equal(await p.evaluate(()=>Vault.revision),revision);
     if(w===390){
       const frames=await p.evaluate(()=>{
         const area=$('#pp-sheet'),pages=[];
         for(const i of [0,1,2,3]){
           const sel=$('#pp-no');sel.value=i;sel.dispatchEvent(new Event('change'));pages.push($('canvas',area));
         }
         const out=[],cv=document.createElement('canvas');cv.width=340;cv.height=442;
         const c=cv.getContext('2d');
         for(let i=0;i<3;i++){
           const leaf=PageTurn.create(area,pages[i],pages[i+1],1,.92,i===0);
           leaf.mount();
           for(let j=0;j<=19;j++){
             if(i&&j===0)continue;
             leaf.draw(.5-.5*Math.cos(Math.PI*j/19));
             c.drawImage($('.pp-curl',area),0,0,340,442);
             out.push(cv.toDataURL('image/png').split(',')[1]);
           }
           leaf.dispose();
         }
         return out;
       });
       const sharp=require('sharp');
       const gif=path.resolve('预览','护照翻页.gif');
       const delay=frames.map((x,i)=>i===0?690:i===19?470:i===38?740:i===57?770:40);
       await sharp(frames.map(v=>Buffer.from(v,'base64')),{join:{animated:true}}).gif({delay,loop:0,effort:3,colours:160,dither:.23}).toFile(gif);
       const meta=await sharp(gif,{animated:true}).metadata();assert.ok(meta.pages>=50);
     }
     console.log(w,'paper curl, cancel, return, keyboard, rapid paging, region change and reduced motion passed');
   }finally{await p.context().close()}
 }
};
