'use strict';
module.exports=async({page,doAct,assert})=>{
 for(const [w,h] of [[1440,900],[390,844],[320,568]]){
   const p=await page(w,h,{reducedMotion:w===320?'reduce':'no-preference'});
   const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
   const progress=async()=>+(await p.inputValue('#time-slider'));
   const lit=()=>p.locator('#map .starmark').count();
   const seek=async idx=>{
     await p.locator('#time-slider').evaluate((r,idx)=>{
       r.value=idx;r.dispatchEvent(new Event('input',{bubbles:true}));
       r.dispatchEvent(new Event('change',{bubbles:true}));
     },idx);
     await p.waitForTimeout(120);
   };
   const coords=()=>p.locator('#map .starmark').evaluateAll(els=>Object.fromEntries(els.map(n=>{
     const r=n.getBoundingClientRect();return [n.dataset.point,[r.left,r.top]]
   })));
   try{
     const before=await p.evaluate(()=>JSON.stringify(data));
     const first=await p.evaluate(()=>ui.pid);
     await act('rewind',null,'#time-entry');
     assert.equal(await lit(),55);assert.equal(await progress(),54);
     assert.equal(await p.locator('#time-scope option[value^="trip:"]').count(),0);
     assert.equal(await p.locator('.travel-link').count(),0);
     const final=await coords();
     await act('timePlay');await p.waitForFunction(()=>document.querySelector('#time-slider').value==='0');
     await act('timePlay');assert.equal(await progress(),0);
     assert.equal(await lit(),1);
     await seek(22);assert.equal(await lit(),23);
     for(const [k,pt] of Object.entries(await coords()))assert.deepEqual(pt,final[k]);
     await act('timePrev');assert.equal(await progress(),21);
     await act('timeNext');assert.equal(await progress(),22);
     await p.locator('#time-slider').press('ArrowRight');await p.waitForTimeout(120);
     assert.equal(await progress(),23);assert.equal(await lit(),24);
     await p.locator('#time-slider').press('Home');await p.waitForTimeout(120);assert.equal(await lit(),1);
     await p.locator('#time-slider').press('End');await p.waitForTimeout(120);assert.equal(await lit(),55);
     await p.selectOption('#time-scope','year:2024');
     assert.equal(await progress(),18);assert.equal(await lit(),19);
     await p.selectOption('#time-theme','film');
     assert.equal(await p.locator('.reel-frame').count(),5);
     await p.locator('.reel-frame').first().click();assert.equal(await progress(),14);
     await act('timeSpeed');await act('timeSpeed');
     assert.equal(await p.innerText('[data-act=timeSpeed]'),'2×');
     await seek(17);await act('timePlay');
     await p.waitForFunction(()=>document.querySelector('[data-act=timePlay]').textContent==='重播');
     assert.equal(await lit(),19);
     await p.keyboard.press('Escape');
     assert.equal(await p.evaluate(()=>Rewind.active),false);
     assert.equal(await p.evaluate(()=>ui.pid),first);
     assert.equal(await p.evaluate(()=>JSON.stringify(data)),before);
     assert.equal(await lit(),55);
     await act('nav','trips',w>800?'#top-nav':'#dock');await act('trip',null,'#panel');
     await act('tripEdit');await act('saveTrip');
     await p.waitForSelector('.travel-link',{state:'attached'});
     await act('rewind',null,'#time-entry');
     assert.equal(await lit(),5);
     const trip=await p.inputValue('#time-scope');assert.match(trip,/^trip:/);
     await p.selectOption('#time-theme','ink');await seek(3);
     assert.equal(await p.innerText('.time-name strong'),'杭州');
     assert.equal(await lit(),4);assert.equal(await p.locator('.time-point').count(),1);
     assert.equal(await p.locator('.time-ahead').count(),1);
     await p.locator('.time-point').click();assert.equal(await progress(),4);
     assert.equal(await p.innerText('.time-name strong'),'绍兴');
     await act('timePrev');await act('timeRead');
     assert.equal(await p.innerText('.name-line h1'),'杭州');
     assert.equal(await p.evaluate(()=>ui.mode),'stars');
     if(w===1440){
       await p.evaluate(async()=>{
         const d=structuredClone(data),old=visit(ui.focusVisit||visitsAt(ui.pid)[0].id);
         for(const [id,date] of [['fuzzy','2026-S3'],['no_date',''],['month_only','2026-11'],['year_only','2027'],['again','2027-10-20']]){
           d.visits.push({id,place:old.place,date,text:'回看测试',tags:[],photos:[],created:'',people:['小小']});
         }
         d.stages=[{name:'自选阶段',id:'test_range',start:'2024-06-23',end:'2024-06-26',include:[],exclude:[]}];
         await Vault.commit(d);render({fit:true});
       });
       await act('toggleMode','atlas');await act('rewind',null,'#time-entry');
       assert.equal(await lit(),55);assert.equal(await progress(),58);
       assert.match(await p.innerText('#time-stats'),/1 次日期待补/);
       assert.match(await p.innerText('.time-place small'),/重游/);
       assert.equal(await p.locator('.starmark.repeated.selected').count(),1);
       await p.selectOption('#time-scope','stage:test_range');assert.equal(await lit(),5);
       await p.selectOption('#time-scope','companion:小小');assert.equal(await lit(),1);
       assert.equal(await progress(),3);await seek(0);
       assert.equal(await p.innerText('.time-place time'),'2026 年秋');
       assert.equal(await p.locator('.starmark.repeated').count(),0);
       await seek(1);assert.equal(await p.innerText('.time-place time'),'2026.11');
       assert.equal(await p.locator('.starmark.repeated').count(),1);
       await act('timeClose');assert.equal(await p.evaluate(()=>ui.mode),'atlas');
       assert.ok(await p.locator('.count-pin').count()>0);
     }
     console.log(w,'fixed star positions, step controls, chronology, speed, confirmed trip, reading, re-entry OK');
   }finally{await p.context().close()}
 }
};
