'use strict';
module.exports=async({page,doAct,assert,path,folder,fs})=>{
  const shots=!!process.env.SW_DAY_SHOTS;
  for(const [w,h] of (shots?[[1440,900],[390,844]]:[[1440,900],[320,640],[390,844]])){
    const p=await page(w,h);
    const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
    const shot=async name=>{
      if(!shots)return;
      await p.mouse.move(1,1);await p.waitForTimeout(430);
      await p.screenshot({path:path.resolve('预览',(w===390?'手机':'电脑')+name+'.png'),animations:'disabled'});
    };
    const sample=path.resolve('vendor/images/marker-icon-2x.png');
    const photo=path.join(folder,'test-exif.jpg');
    const state=()=>p.evaluate(()=>[summary().city,summary().visit,summary().photo,momentCount(data.visits),inboxOf(data).length]);
    const fit=async label=>{
      const over=await p.evaluate(()=>[...document.querySelectorAll('.sorting-room,.dialog-scroll,.batch-row,.batch-target,.same-day-pick,.modal-foot,.batch-items')].filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+1).map(x=>[x.className,x.scrollWidth-x.clientWidth]));
      assert.deepEqual(over,[],w+' '+label+JSON.stringify(over));
    };
    try{
      const original=await state();assert.deepEqual(original,[55,55,2,0,0]);
      const hz=await p.evaluate(()=>ui.pid);
      let testFile=sample;
      if(shots){
        // Synthetic illustrated test input, no private photo copied into previews.
        const art=await p.evaluate(async()=>{
          const photo=new Image();photo.src=DayArt.scene('tea');await photo.decode();
          const c=document.createElement('canvas');c.width=390;c.height=360;
          c.getContext('2d').drawImage(photo,830,32,640,562,0,0,390,360);
          return c.toDataURL('image/png').split(',')[1];
        });
        testFile={name:'示例茶杯.png',mimeType:'image/png',buffer:Buffer.from(art,'base64')};
      }
      await act('nav','profile');await act('importPhotos');
      await p.locator('#batch-upload').setInputFiles([testFile,testFile]);await p.waitForSelector('.batch-row');
      assert.match(await p.innerText('#batch-body'),/跳过 1 张/);assert.equal(await p.locator('.batch-row').count(),1);
      await p.locator('[data-shot]').first().fill('2024-06-25');await p.locator('[data-shot]').first().blur();
      await p.locator('.same-day-pick').waitFor();
      assert.equal(await p.locator('.same-day-pick button').count(),2);
      await fit('unknown');await act('batchSave');assert.deepEqual(await state(),[55,55,2,0,1]);
      await p.reload();await p.waitForSelector('.journal-page');
      assert.deepEqual(await state(),[55,55,2,0,1]);
      const stored=await p.evaluate(async()=>{
        const x=await Vault.parse(Vault.serialize()),merged=Vault.merge(x);
        const id=x.d.inbox[0].photo;
        return [x.d.inbox.length,merged.d.inbox.length,!!x.imgs.get(id),!!(await Vault.get(id,'pictures'))];
      });
      assert.deepEqual(stored,[1,1,true,true]);
      await act('nav','profile');await act('photoInbox');await fit('queued');await shot('照片待整理示例');
      await act('batchLook');await p.locator('#lightbox[open] img').waitFor();await act('boxEnd');
      await act('photoToPlace',hz);await fit('guessed');await shot('照片归属示例');
      assert.match(await p.innerText('#batch-body'),/补入 1 次/);
      await act('batchSave');assert.deepEqual(await state(),[55,55,3,1,0]);
      assert.equal(await p.evaluate(()=>shortName(place(ui.pid).name)),'杭州');
      const archived=await p.evaluate(()=>Vault.serialize());
      await act('undo');assert.deepEqual(await state(),[55,55,2,0,1]);
      const merged=await p.evaluate(async doc=>{
        const x=Vault.merge(await Vault.parse(doc));
        return [x.d.visits.length,momentCount(x.d.visits),inboxOf(x.d).length];
      },archived);
      assert.deepEqual(merged,[55,1,0]);
      await act('nav','profile');await act('photoInbox');await act('batchDrop');await act('batchSave');
      await p.locator('dialog.ask [value=cancel]').click();
      assert.deepEqual(await state(),[55,55,2,0,1]);await act('batchSave');
      await p.locator('dialog.ask [value=yes]').click();await p.waitForFunction(()=>!inboxOf(data).length);
      assert.deepEqual(await state(),original);
      // Discarding the last pending photo leaves the current profile open.
      if(!await p.locator('.me-page').isVisible())await act('nav','profile');
      await act('importPhotos');
      await p.locator('#batch-upload').setInputFiles([testFile,shots?{name:'test-exif.jpg',mimeType:'image/jpeg',buffer:fs.readFileSync(photo)}:photo]);await p.waitForSelector('.batch-row');
      await fit('mixed');await act('batchSave');
      assert.deepEqual(await state(),[56,56,3,1,1]);await act('undo');assert.deepEqual(await state(),original);
      const ids=await p.evaluate(async id=>{
        const d=structuredClone(data),v=d.visits.find(v=>v.place===id);
        d.visits.unshift({...structuredClone(v),id:'second',text:'第二次记录'});
        await Vault.commit(d);render();return [v.id,'second'];
      },hz);
      await act('nav','profile');await act('importPhotos');await p.locator('#batch-upload').setInputFiles(testFile);
      await p.waitForSelector('.batch-row');await p.locator('[data-shot]').fill('2024-06-25');
      await p.locator('[data-shot]').blur();await act('photoToPlace',hz);await fit('ambiguous');
      assert.equal(await p.locator('[data-act=batchSave]').isDisabled(),true);
      await p.selectOption('[data-target]',ids[1]);await act('batchSave');
      assert.deepEqual(await p.evaluate(ids=>ids.map(id=>visit(id).photos.length),ids),[0,1]);
      assert.equal(await p.evaluate(()=>ui.focusVisit),ids[1]);
      console.log(w+' duplicate, partial save, pending reload, archive, same day choices, undo, linked image, backup OK');
    }catch(err){
      console.log('Inbox at',w,await p.evaluate(()=>[document.querySelector('dialog[open]')?.innerText.slice(0,240),ui.tab]));
      throw err;
    }finally{await p.context().close()}
  }
};
