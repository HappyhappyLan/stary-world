'use strict';
// Confirm privacy defaults, opt-in covers, cancellation, crop and backup remapping.
// The tiny EXIF fixture is a plain neutral tile. A second synthetic image checks cropping.
module.exports=async({page,assert,doAct,folder,path,fs})=>{
 for(const [w,height] of [[568,320],[1440,900],[390,844],[320,568],[768,1024]]){
   const p=await page(w,height,{reducedMotion:'reduce'});
   const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
   const open=()=>act('cityFilm',null,'#panel');
   const close=()=>act('close',null,'#modal');
   const wait=async k=>p.waitForFunction(k=>document.querySelector('#cf-hero')?.dataset.kind===k&&!document.querySelector('[data-act=filmSave]')?.disabled,k);
   const accept=async()=>{await act('filmApply');await p.waitForSelector('#cf-editor',{state:'hidden'})};
   const geometry=async()=>{
     const defects=await p.evaluate(()=>{
       const bad=[];
       for(const n of document.querySelectorAll('#modal,#cf-editor,#cf-adjust,.cf-stage,.cf-confirm,.cf-credit,.cf-top,.cf-tools,.day-links,.cf-search')){
         if(n.clientWidth&&n.scrollWidth>n.clientWidth+2)bad.push([n.id||n.className,n.clientWidth,n.scrollWidth]);
       }
       for(const b of document.querySelectorAll('#modal button:not([disabled]):not(.cf-frame):not(.cf-option)')){
         const r=b.getBoundingClientRect();
         if(!r.width)continue;
         if(r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1||r.top<0)bad.push([b.dataset.act,'offscreen',Math.round(r.bottom)]);
         const hit=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5);
         if(hit?.closest('button')!==b)bad.push([b.dataset.act,'blocked',hit?.className||hit?.id]);
       }
       return bad;
     });
     assert.deepEqual(defects,[],w+'px '+JSON.stringify(defects));
   };
   try{
     const before=await p.evaluate(()=>[Vault.revision,JSON.stringify(data),summary().photo]);
     await open();await wait('art');const v=await p.getAttribute('#cf-hero','data-visit');
     const ratio=()=>p.locator('#cf-hero').evaluate(n=>n.clientWidth/n.clientHeight);
     const viewer=await ratio();
     await act('filmEdit');await geometry();
     assert.ok(Math.abs((await ratio())/viewer-1)<.015,'Crop editor matches the viewer aspect ratio');
     const picker=p.waitForEvent('filechooser');
     await act('filmUpload');const fc=await picker;
     await fc.setFiles(path.join(folder,'test-exif.jpg'));await wait('photo');
     await p.waitForFunction(()=>!document.querySelector('[data-act=filmApply]').disabled);
     assert.match(await p.innerText('#cf-hint'),/确认后/);await geometry();
     await act('filmCancel');await wait('art');
     assert.deepEqual(await p.evaluate(()=>[Vault.revision,JSON.stringify(data),summary().photo]),before);
     const testImage=await p.evaluate(()=>{
       const c=document.createElement('canvas');c.width=900;c.height=1200;
       const g=c.getContext('2d');
       for(let i=0;i<12;i++){
         g.fillStyle='hsl('+(i*27)+' 48% 50%)';g.fillRect(0,i*100,900,100);
       }
       g.fillStyle='#232837';g.fillRect(180,220,520,600);g.fillStyle='white';g.fillRect(540,430,100,160);
       return c.toDataURL('image/png').split(',')[1];
     });
     const file={name:'test-cover.png',mimeType:'image/png',buffer:Buffer.from(testImage,'base64')};
     await act('filmEdit');await p.setInputFiles('#cf-upload',file);await wait('photo');
     await p.waitForFunction(()=>!document.querySelector('[data-act=filmApply]').disabled);
     await p.locator('#cf-zoom').evaluate(el=>{el.value='1.62';el.dispatchEvent(new Event('input',{bubbles:true}))});
     await p.waitForTimeout(140);
     assert.equal(await p.textContent('#cf-scale'),'1.62×');
     const box=await p.locator('#cf-hero').boundingBox(),x=box.x+box.width*.61,y=box.y+box.height*.58;
     await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+40,y-48,{steps:7});await p.mouse.up();
     await p.waitForTimeout(100);await geometry();
     await accept();await wait('photo');
     const after=await p.evaluate(id=>[visit(id).filmCover,visit(id).photos,visit(id).date,summary().city,summary().visit,summary().photo],v);
     assert.equal(after[0].photo,after[1][0]);assert.equal(after[0].zoom,1.62);
     assert.ok(after[0].x<.5&&after[0].y>.5,'Drag sets the framing '+JSON.stringify(after[0]));
     assert.deepEqual(after.slice(2),['2024-06-25',55,55,3]);
     assert.equal(await p.locator('#cf-reel [aria-current=true] .cf-crop img').count(),1);
     const shot=await p.evaluate(()=>document.querySelector('#cf-hero').toDataURL());
     if(w===1440){
       const download=p.waitForEvent('download');await act('filmSave');const save=await download;
       const rendered=fs.readFileSync(await save.path());
       assert.match(save.suggestedFilename(),/杭州.*照片\.png$/);
       assert.ok(rendered.equals(Buffer.from(shot.split(',')[1],'base64')));
     }
     await close();await p.reload();await p.waitForSelector('.journal-page');
     await open();await wait('photo');
     assert.deepEqual(await p.evaluate(id=>visit(id).filmCover,v),after[0]);
     assert.equal(await p.evaluate(url=>document.querySelector('#cf-hero').toDataURL()===url,shot),true,'Saved crop should be stable on reload');
     await act('filmGrid');
     assert.equal(await p.locator('#cf-grid .cf-crop img').count(),1);await act('filmBack');
     await act('filmEdit');await p.setInputFiles('#cf-upload',file);await wait('photo');
     await p.waitForFunction(()=>!document.querySelector('[data-act=filmApply]').disabled);
     await act('filmReset');await accept();
     assert.equal(await p.evaluate(()=>summary().photo),3);
     assert.equal(await p.evaluate(id=>visit(id).filmCover.zoom,v),1);
     await close();
     if(w===1440){
       // Every place that displays a film thumbnail must use the same manual
       // choice. Do not turn an album's first picture into a new default.
       await p.evaluate(()=>{Editions.choose('film');applyLook();render()});
       const match=async selector=>{
         const thumb=p.locator(selector+' .cf-crop img');
         assert.equal(await thumb.count(),1);
         assert.ok(await thumb.evaluate(async (img,id)=>{
           await img.decode();
           return img.currentSrc===photoSrc(visit(id).filmCover.photo)&&img.naturalWidth>0;
         },v));
       };
       await match('.cf-preview');
       await match('.ribbon-stop[aria-pressed=true]');
       await act('rewind',null,'#time-entry');
       await p.locator('#time-slider').evaluate((r,id)=>{
         r.value=String(chronologicalRows(data.visits).findIndex(item=>item.id===id));
         r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}));
       },v);
       await p.waitForSelector('.reel-frame[aria-pressed=true] .cf-crop img');
       await match('.reel-frame[aria-pressed=true]');await act('timeClose');
       console.log('Selected photo shared across the visit, journey previews, gallery and timeline OK');
       const ok=await p.evaluate(async id=>{
          const raw=JSON.parse(Vault.serialize()),vv=raw.journal.visits.find(v=>v.id===id);
          const photo=vv.filmCover.photo;
          vv.filmCover.photo='f_other';vv.photos=['f_other'];
          raw.images.f_other=raw.images[photo];delete raw.images[photo];
          const b=await Vault.parse(JSON.stringify(raw));
          const local=data;
          try{
            data=structuredClone(local);
            const hv=visit(id);
            delete hv.filmCover;
            const merged=Vault.merge(b);
            const mv=merged.d.visits.find(v=>v.id===id);
            if(mv.filmCover.photo!==photo||mv.photos.length!==1||merged.d.visits.length!==55)return false;
            raw.journal.visits.find(v=>v.id===id).filmCover.zoom=200;
            try{await Vault.parse(JSON.stringify(raw));return false}catch{}
            return true;
          }finally{data=local}
       },v);
       assert.equal(ok,true);
       await act('editVisit');await p.fill('#memory','确认修改正文不改封面');await act('saveEntry');
       await open();await wait('photo');await close();
       await act('editVisit');await act('removePhoto');await act('saveEntry');
       assert.equal(await p.evaluate(id=>visit(id).filmCover,v),null);
       await open();await wait('art');await close();
     }else{
       await open();await wait('photo');await act('filmEdit');await act('filmOption','');
       await accept();await wait('art');await close();
       assert.deepEqual(await p.evaluate(id=>[visit(id).filmCover,visit(id).photos.length,summary().photo],v),[null,1,3]);
     }
     console.log(w,'opt-in only, upload + cancel, crop, no duplicates, exact saved preview, independent album and reset OK');
   }finally{await p.context().close()}
 }
};
