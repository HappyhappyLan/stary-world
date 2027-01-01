'use strict';
module.exports=async({page,assert,doAct,path,fs})=>{
 const p=await page(1440,900,{reducedMotion:'no-preference'});
 const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
 try{
   const first=await p.getAttribute('.jot','data-note');
   const results=await p.evaluate(()=>{
     const dates=['2024-S1','2024-07','2024-10-16','2024-12','2024'];
     const placeKeys=new Set(),images=new Set();
     const before=Vault.revision;
     for(const p of allVisited()){
       for(const date of dates){
         const r=Panorama.profile(p,date);placeKeys.add(r.key);
         const cv=document.createElement('canvas');cv.width=364;cv.height=185;
         Panorama.paint(cv,'film','lake',364,185,false,true,r);
         images.add(cv.toDataURL('image/jpeg',.6));
       }
       if(Panorama.profile(p,'').key!==Panorama.profile(p,'2024').key)throw Error('Year-only visit got a season');
     }
     return [placeKeys.size,images.size,before===Vault.revision,Seasons.at({lat:-20},'2026-03-22'),Seasons.at({lat:-20},'2026-S1')];
   });
   assert.deepEqual(results,[275,275,true,'秋','春']);
   assert.equal(await p.locator('#sky').getAttribute('data-when'),'2024-06-25');
   await p.waitForSelector('#scene-life .ripple');
   await act('cityFilm');await p.waitForSelector('#cf-life .ripple');
   await act('filmEdit');assert.equal(await p.locator('#cf-life i:visible').count(),0);
   await act('filmCancel');await p.waitForSelector('#cf-life .ripple');await act('close',null,'#modal');
   await act('revisit');await act('dateType','season');
   await p.fill('#date-year','2026');await p.selectOption('#date-season','S1');
   await act('saveEntry');await p.waitForSelector('#scene-life .petal');
   const later=await p.getAttribute('.jot','data-note');assert.notEqual(later,first);
   assert.equal(await p.locator('.leaf-tab').count(),2);
   assert.equal(await p.locator('.light-ring').count(),1);
   await act('seeVisit',first,'.leaf-tabs');
   assert.equal(await p.locator('#scene-life .petal').count(),0);
   assert.equal(await p.locator('#sky').getAttribute('data-when'),'2024-06-25');
   await act('passport');await p.selectOption('#pp-region','浙江省');
   for(const id of [first,later])assert.equal(await p.locator('.pp-hit[data-id="'+id+'"]').count(),1);
   await p.locator('.pp-hit[data-id="'+later+'"]').click();
   assert.equal(await p.getAttribute('.jot','data-note'),later);
   await act('layers');await p.uncheck('#motion');await act('close',null,'#modal');
   assert.equal(await p.locator('#scene-life i').count(),0);
   await act('cityFilm');assert.equal(await p.locator('#cf-life i').count(),0);
   await act('close',null,'#modal');await act('layers');await p.check('#motion');await act('close',null,'#modal');
   await act('add');await p.fill('#city-query','京都');await act('todayCity',null,'#modal');
   await p.waitForSelector('.light-ring',{timeout:1100});
   assert.equal(await p.getAttribute('.jot','data-note'),await p.evaluate(()=>ui.focusVisit));
   await p.emulateMedia({reducedMotion:'reduce'});
   await p.evaluate(()=>render());assert.equal(await p.locator('#scene-life i').count(),0);
   console.log('275 seasonal + neutral signatures. Lighting, existing and new visits, passport return and motion controls OK.');
 }finally{await p.context().close()}
};
