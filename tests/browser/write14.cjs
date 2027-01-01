'use strict';
module.exports=async({assert,page,doAct})=>{
 for(const [w,h] of [[1440,900],[390,844],[320,568]]){
   const p=await page(w,h);
   const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
   const current=()=>p.getAttribute('#queue-text','data-visit');
   const snapshot=()=>p.evaluate(()=>JSON.stringify(data));
   const count=()=>p.evaluate(()=>WriteQueue.total());
   const value=()=>p.inputValue('#queue-text');
   const start=()=>act('writeQueue',null,'#global-search');
   const text='只有这一次的手记 <海风> #散步';
   const read=async id=>await p.evaluate(id=>visit(id).text,id);
   try{
     const before=await snapshot();
     assert.equal(await count(),29);
     await start();
     assert.equal(await p.locator('.starmark').count(),29);
     const first=await current();
     assert.ok(await p.isDisabled('[data-act="queueSave"]'));
     await p.fill('#queue-text','   ');assert.ok(await p.isDisabled('[data-act="queueSave"]'));
     await p.fill('#queue-text',text);
     await p.locator('#queue-text').dispatchEvent('keydown',{key:'Enter',code:'Enter',isComposing:true});
     assert.equal(await current(),first);
     await act('queueSkip');
     const second=await current();assert.notEqual(second,first);
     assert.equal(await value(),'');assert.equal(await snapshot(),before);
     await act('queuePick',first);
     assert.equal(await value(),text);
     await act('queueClose');assert.equal(await snapshot(),before);
     assert.equal(await p.innerText('.journal-title h1'),'杭州');
     await p.reload();await p.waitForSelector('.journal-page');await start();
     assert.equal(await current(),first);assert.equal(await value(),text);
     await act('queueSave');
     await p.waitForFunction(()=>WriteQueue.total()===28);
     assert.notEqual(await current(),first);assert.equal(await read(first),text);
     assert.equal(await p.evaluate(()=>data.visits.length),55);
     const changed=JSON.parse(await snapshot()),base=JSON.parse(before);
     base.visits.find(v=>v.id===first).text=text;
     assert.deepEqual(changed,base);
     await act('queueUndo');
     assert.equal(await value(),text);assert.equal(await current(),first);
     assert.equal(await snapshot(),before);assert.equal(await count(),29);
     await p.locator('#queue-text').press('Enter');
     await p.waitForFunction(()=>WriteQueue.total()===28);
     const next=await current();assert.notEqual(next,first);
     await act('queueClose');await p.reload();await p.waitForSelector('.journal-page');
     assert.equal(await read(first),text);
     await start();assert.equal(await current(),next);await act('queueClose');
     await act('search',null,'#global-search');
     const city=await p.evaluate(id=>shortName(place(visit(id).place).name),next);
     await p.fill('#city-query','待补记 '+city);
     await act('writeMatches');assert.equal(await current(),next);
     await act('queueSkip');await p.waitForSelector('.queue-done');
     assert.equal(await count(),28);
     await act('queueRetry');assert.equal(await current(),next);
     await p.fill('#queue-text','第二条。');await act('queueSave');
     await p.waitForSelector('.queue-done');
     assert.equal(await count(),27);
     await act('queueRead',next);assert.equal(await p.innerText('.journal-title h1'),city);
     assert.equal(await read(next),'第二条。');
     assert.deepEqual(await p.evaluate(()=>[data.visits.length,summary().city,summary().photo,WriteQueue.total()]),[55,55,2,27]);
     if(w===1440){
       await act('nav','trips','#top-nav');await act('trip',null,'#panel');
       const n=await p.evaluate(()=>WriteQueue.todo(orderVisits(findTrip(ui.tripId).stops)).length);
       assert(n>0);await act('writeTrip');
       assert.equal(await p.locator('.starmark').count(),n);
       await p.keyboard.press('Escape');assert(await p.locator('.trip-head').isVisible());
       await act('nav','map','#top-nav');await start();
       const a=await current();
       const b=await p.evaluate(()=>document.querySelector('.starmark:not(.selected)').dataset.point);
       await p.locator('[data-point="'+b+'"] i').first().click();
       assert.notEqual(await current(),a);
       assert.equal(await p.evaluate(()=>visit(document.querySelector('#queue-text').dataset.visit).place),b);
       await act('queueClose');
       // Two genuinely empty returns to the same city must not collapse into one.
       await p.evaluate(async id=>{
         const d=structuredClone(data),old=visit(id);
         d.visits.push({...structuredClone(old),id:'qaReturn',date:'2026-10-10'});
         await Vault.commit(d);render({fit:true});
       },a);
       const name=await p.evaluate(id=>shortName(place(visit(id).place).name),a);
       await act('search',null,'#global-search');await p.fill('#city-query','待补记 '+name);
       assert.match(await p.innerText('[data-act="writeMatches"]'),/2 次/);
       await act('writeMatches');assert.equal(await current(),'qaReturn');
       await p.fill('#queue-text','只写重游');await act('queueSave');assert.equal(await current(),a);
       assert.equal(await read(a),'');assert.equal(await read('qaReturn'),'只写重游');
       await act('queueClose');assert.equal(await p.inputValue('#city-query'),'待补记 '+name);
     }
     console.log(w,'blank visits, drafts, retry, skip, undo, IME, filter, return, exact visit and reload OK');
   }finally{await p.context().close()}
 }
};
