'use strict';
module.exports=async({page,assert,doAct,folder,path,fs})=>{
 const p=await page(1440,900,{reducedMotion:'reduce'});
 const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
 const open=()=>act('cityFilm',null,'#panel');
 const close=()=>act('close',null,'#modal');
 const frame=async(kind,id)=>{
   await p.waitForFunction(([kind,id])=>{
     const cv=document.querySelector('#cf-hero');
     return cv&&cv.dataset.kind===kind&&(!id||cv.dataset.visit===id)&&!document.querySelector('[data-act=filmSave]').disabled;
   },[kind,id]);
 };
 const numbers=async(cities,countries,visits)=>{
   assert.deepEqual(await p.locator('.metrics button').evaluateAll(ns=>ns.map(n=>n.textContent)),[countries+'国家',cities+'城']);
   assert.deepEqual(await p.locator('.metrics button').evaluateAll(ns=>ns.map(n=>n.dataset.act)),['regionList','list']);
   assert.equal(await p.evaluate(()=>data.visits.length),visits);
 };
 try{
   const before=await p.evaluate(()=>[JSON.stringify(data),Vault.revision]);
   assert.equal(await p.evaluate(()=>data.visits.filter(v=>Editions.cover(v)).length),0);
   assert.equal(await p.evaluate(()=>data.visits.filter(v=>v.photos.length&&Editions.still(v).includes('image/png')).length),2);
   await numbers(55,2,55);
   assert.match(await p.innerText('.journal-meta'),/到访 1 次/);
   await open();await frame('art');
   const id=await p.getAttribute('#cf-hero','data-visit');
   assert.match(await p.getAttribute('#cf-hero','aria-label'),/杭州.*2024.06.25.*预设插画/);
   const download=p.waitForEvent('download');
   await act('filmSave');
   const file=await download;
   assert.match(file.suggestedFilename(),/^城市胶片-杭州-2024-06-25-插画\.png$/);
   const bytes=fs.readFileSync(await file.path());
   assert.equal(bytes.toString('ascii',1,4),'PNG');
   assert.ok(bytes.readUInt32BE(16)>1080&&bytes.readUInt32BE(20)>580);
   await p.keyboard.press('ArrowRight');
   assert.notEqual(await p.getAttribute('#cf-hero','data-visit'),id);
   await act('filmPrev');await frame('art',id);
   await act('filmToggle');await p.waitForFunction(id=>document.querySelector('#cf-hero').dataset.visit!==id,id);
   await act('filmToggle');
   assert.equal(await p.getAttribute('[data-act=filmToggle]','aria-pressed'),'false');
   await act('filmGrid');
   assert.equal(await p.locator('#cf-grid .cf-frame').count(),55);
   const coverage=await p.evaluate(async()=>{
     const images=[...document.querySelectorAll('#cf-grid img')];
     await Promise.all(images.map(im=>im.decode()));
     const ps=allVisited(),marks=ps.map(p=>Panorama.profile(p).key);
     const previews=ps.map(p=>Editions.stripImage(p));
     const painted=new Set();
     for(const p of ps){
       const cv=document.createElement('canvas');cv.width=420;cv.height=260;
       Panorama.paint(cv,'film','lake',420,260,false,true,Panorama.profile(p));
       painted.add(cv.toDataURL());
     }
     return [images.filter(im=>im.naturalWidth>0).length,new Set(marks).size,new Set(previews).size,painted.size,
       new Set([...document.querySelectorAll('#cf-grid button')].map(b=>b.dataset.id)).size];
   });
   assert.deepEqual(coverage,[55,55,55,55,55]);
   assert.equal(await p.innerText('#cf-count'),'55 城 · 55 帧');
   await p.fill('#cf-query','没有这个城市xxxx');assert.ok(await p.isVisible('#cf-empty'));
   await p.fill('#cf-query','2024.06.25');
   assert.ok(await p.locator('#cf-grid .cf-frame:visible').count()>=1);
   await p.fill('#cf-query','Suzhou');
   assert.equal(await p.locator('#cf-grid .cf-frame:visible').count(),1);
   await act('filmFrame',null,'#cf-grid');
   assert.match(await p.getAttribute('#cf-hero','aria-label'),/苏州/);
   await act('filmRead');
   assert.equal(await p.textContent('.name-line h1'),'苏州');
   for(const t of ['paper','night','dawn','film','ink','jade']){
     await p.evaluate(t=>{Editions.choose(t);applyLook();render()},t);
     assert.equal(await p.locator('#panel [data-act=cityFilm]').count(),1);
     assert.equal(await p.isVisible('.cf-preview'),t==='film');
     await open();await frame('art');await close();
   }
   assert.deepEqual(await p.evaluate(()=>[JSON.stringify(data),Vault.revision]),before);
   console.log('55 distinct local illustrations, all 6 themes, search, playback, gallery, PNG, read-only browsing OK');
   await act('add');await p.fill('#city-query','京都');await act('todayCity',null,'#modal');
   await numbers(56,3,56);
   const kyoto=await p.evaluate(()=>ui.focusVisit);
   await act('cityFilm',null,'.toast');
   await frame('art',kyoto);
   assert.match(await p.getAttribute('#cf-hero','aria-label'),/京都/);
   const marker=await p.evaluate(()=>Panorama.profile(place(ui.pid)).key);
   await close();await p.reload();await p.waitForSelector('.journal-page');
   assert.equal(await p.evaluate(()=>Panorama.profile(place(ui.pid)).key),marker);
   await open();await frame('art',kyoto);
   await close();
   await act('editVisit');
   await p.locator('#photo-input').setInputFiles([path.join(folder,'test-exif.jpg'),path.join(folder,'test-exif.jpg')]);
   await p.waitForFunction(()=>entry.photos.length===2&&!entry.working);
   if(await p.isVisible('[data-act=keepDay]'))await act('keepDay');
   await p.fill('#memory','这次的照片');await act('saveEntry');
   await open();await frame('art',kyoto);
   await act('filmEdit');
   const album=await p.evaluate(()=>visit(ui.focusVisit).photos.slice());
   assert.equal(await p.locator('#cf-options .cf-option').count(),3);
   await act('filmOption',album[1]);await frame('photo',kyoto);
   await act('filmCancel');await frame('art',kyoto);
   await act('filmEdit');await act('filmOption',album[1]);await frame('photo',kyoto);
   await act('filmApply');await p.waitForSelector('#cf-editor',{state:'hidden'});await frame('photo',kyoto);
   assert.deepEqual(await p.evaluate(id=>[visit(id).photos,visit(id).filmCover.photo],kyoto),[album,album[1]]);
   await close();
   await act('revisit');await act('dateType','unknown');await act('saveEntry');
   const again=await p.evaluate(()=>ui.focusVisit);
   assert.notEqual(again,kyoto);
   await numbers(56,3,57);
   assert.match(await p.innerText('.journal-meta'),/到访 2 次/);
   await act('cityFilm',null,'.toast');await frame('art',again);
   assert.match(await p.getAttribute('#cf-hero','aria-label'),/日期待补/);
   assert.equal(await p.textContent('#cf-order'),'57 / 57');
   await act('filmGrid');await p.fill('#cf-query','京都');
   assert.equal(await p.textContent('#cf-count'),'1 城 · 2 帧');
   await act('filmFrame',kyoto,'#cf-grid');await frame('photo',kyoto);
   await close();await p.reload();await p.waitForSelector('.journal-page');
   await act('nav','profile');
   await act('cityFilm',null,'#panel');await act('filmGrid');
   assert.equal(await p.textContent('#cf-count'),'56 城 · 57 帧');
   await act('filmFrame',kyoto,'#cf-grid');await frame('photo',kyoto);
   await close();
   console.log('New city from search + auto frame, stable reload, real photos, undated return visit and 2-metric home OK');
 }finally{await p.context().close()}

 for(const [w,H] of [[320,568],[390,844],[820,720]]){
   const phone=await page(w,H,{reducedMotion:'reduce'});
   const tap=(a,id=null,scope='')=>doAct(phone,a,id,scope);
   try{
     for(const t of ['jade','film']){
       await phone.evaluate(t=>{Editions.choose(t);applyLook();render()},t);
       assert.equal(await phone.locator('#panel [data-act=cityFilm]').count(),1);
       const out=()=>phone.evaluate(()=>[...document.querySelectorAll('#panel,.day-links,.cf-track,.cf-tools,.cf-stage,.cf-search,#cf-grid,.cf-gallery-title,#cf-album,#modal .modal-shell')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>[n.className,n.id,n.scrollWidth,n.clientWidth]));
       assert.deepEqual(await out(),[]);
       await tap('cityFilm',null,'#panel');
       assert.deepEqual(await out(),[]);
       assert.ok(await phone.evaluate(()=>document.querySelector('.cf-tools').getBoundingClientRect().bottom<=innerHeight));
       const start=await phone.getAttribute('#cf-hero','data-visit');
       await phone.locator('#cf-hero').evaluate(canvas=>{
         const event=(name,x)=>new TouchEvent(name,{touches:name==='touchstart'?[new Touch({identifier:1,target:canvas,clientX:x,clientY:175})]:[],changedTouches:[new Touch({identifier:1,target:canvas,clientX:x,clientY:179})],bubbles:true});
         canvas.dispatchEvent(event('touchstart',245));canvas.dispatchEvent(event('touchend',65));
       });
       assert.notEqual(await phone.getAttribute('#cf-hero','data-visit'),start);
       await tap('filmGrid');assert.deepEqual(await out(),[]);
       await tap('filmBack');await tap('close',null,'#modal');
     }
   }finally{await phone.context().close()}
 }
 console.log('Film viewer, swipe, grid, single entry and responsive controls tested at 320, 390 and 820 px');
};
