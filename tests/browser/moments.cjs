'use strict';
module.exports=async({page,doAct,assert,path,folder})=>{
  const take=!!process.env.SW_DAY_SHOTS;
  for(const [w,height] of (take?[[1440,900],[390,844]]:[[1440,900],[320,640],[390,844]])){
    const p=await page(w,height);
    const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
    const f=a=>p.locator('[data-folio="'+a+'"]').first().click();
    const silence=async()=>{if(await p.locator('[data-act=toastClose]').count())await act('toastClose')};
    const shot=async name=>{
      if(!take)return;
      await p.mouse.move(1,1);await p.waitForTimeout(510);
      await p.screenshot({path:path.resolve('预览',(w===390?'手机':'电脑')+name+'.png'),animations:'disabled'});
    };
    const fit=async label=>{
      const problems=await p.evaluate(()=>Array.from(document.querySelectorAll('html,body,#panel,.dialog-scroll,.day-links,.instant-row,.instant-editor .stack,.sf-paper,.sf-row,.sf-actions,.sf-film,.instant-where')).filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className||el.id,el.clientWidth,el.scrollWidth]));
      assert.deepEqual(problems,[],w+' '+label+' '+JSON.stringify(problems));
    };
    try{
      const id=await p.evaluate(()=>$('.jot').dataset.note);
      await p.fill('.jot input','像昨天下过雨。');await p.waitForFunction(()=>draftWrites.size===0);
      await p.reload();await p.locator('.jot').waitFor();
      assert.equal(await p.inputValue('.jot input'),'像昨天下过雨。');
      await p.fill('.jot input','');await p.waitForFunction(()=>draftWrites.size===0);
      for(const [title,time,note] of [['断桥','19:42','桥上的灯一盏一盏亮起来。'],['湖畔茶馆','15:32','雨停的时候，刚好喝完一杯茶。'],['苏堤','17:06','夕阳落进柳树里。']]){
        await act('newMoment');await fit('new');
        if(time==='19:42'){
          await act('saveMoment');assert.match(await p.textContent('#dialog-msg'),/一句话/);
        }
        await p.fill('#instant-place',title);await p.fill('#instant-time',time);await p.fill('#instant-text',note);
        if(time==='15:32')await shot('记瞬间示例');
        await act('saveMoment');await p.locator('dialog#modal').waitFor({state:'hidden'});await silence();
      }
      const snapshot=()=>p.evaluate(id=>[summary().city,summary().visit,summary().photo,momentsOf(visit(id)).length],id);
      assert.deepEqual(await snapshot(),[55,55,2,3]);
      await p.reload();await p.locator('.instant-row').first().waitFor();await fit('journal');
      assert.deepEqual(await p.locator('.instant-open time').allInnerTexts(),['15:32','17:06','19:42']);
      assert.equal(await p.evaluate(()=>lookupJournal('2024 杭州 柳树').saved.length),1);
      assert.equal(await p.evaluate(()=>lookupJournal('瞬间').saved.length),1);
      await shot('城市瞬间示例');
      await act('dayView');await fit('day with moments');
      assert.equal(await p.innerText('.sf-caption h2'),'湖畔茶馆');
      await f('next');assert.equal(await p.innerText('.sf-caption h2'),'苏堤');
      await f('edit');await p.fill('#instant-text','坐在柳树下，听了一会儿风。');await act('saveMoment');
      assert.equal(await p.innerText('.sf-caption h2'),'苏堤');assert.match(await p.innerText('.sf-sentence'),/听了一会儿风/);
      await f('add');await act('close',null,'#modal');assert.equal(await p.innerText('.sf-caption h2'),'苏堤');
      await act('close',null,'#modal');
      await act('editVisit');await p.fill('#visit-spot','西湖边');await act('saveEntry');await silence();
      assert.deepEqual(await snapshot(),[55,55,2,3]);
      await act('editMoment');
      await p.locator('#instant-file').setInputFiles(path.join(folder,'test-exif.jpg'));
      await p.waitForSelector('.instant-pick .marked');assert.ok(await p.locator('#instant-warning').isVisible());
      await act('saveMoment');await silence();
      assert.deepEqual(await snapshot(),[55,55,3,3]);
      await act('momentImage');await act('boxEnd');
      await act('dayView');await fit('photo');
      await f('photo');await act('boxEnd');await act('close',null,'#modal');
      const merge=await p.evaluate(async id=>{
        const original=await Vault.parse(Vault.serialize());
        const merged=Vault.merge(original);
        const again=Vault.merge(Vault.fromLegacy(travelData));
        return [original.release,merged.d.visits.length,again.d.visits.length,momentsOf(merged.d.visits.find(v=>v.id===id)).length];
      },id);
      assert.deepEqual(merge,['1.6',55,55,3]);
      await act('editMoment');await act('deleteMoment');await p.locator('dialog.ask [value=yes]').click();
      await p.locator('dialog#modal').waitFor({state:'hidden'});assert.deepEqual(await snapshot(),[55,55,3,2]);
      await act('undo');assert.deepEqual(await snapshot(),[55,55,3,3]);
      await act('nav','trips');await act('trip');await act('tripEdit');await act('saveTrip');await silence();
      await act('tripPlayback');await fit('trip play');
      assert.equal(await p.innerText('.sf-caption h2'),'上海');
      await f('next');assert.equal(await p.innerText('.sf-caption h2'),'苏州');
      if(w===1440&&!take){
        await f('play');await p.waitForFunction(()=>dayPlayer.frame.city==='嘉兴',null,{timeout:9400});await f('play');
        assert.ok(!await p.evaluate(()=>dayPlayer.running));
      }
      await act('close',null,'#modal');
      assert.equal(await p.evaluate(()=>dayPlayer===null&&data.visits.length===55),true);
      console.log(w+' drafts survive reload, 3 moments → 1 visit, date order, playback edits, photo links, undo, confirmed trip playback OK');
    }catch(err){
      console.log('During test',w,await p.evaluate(()=>[ui.tab,document.querySelector('dialog[open]')?.innerText.slice(0,120),document.querySelector('#panel')?.innerText.slice(0,150)]));
      throw err;
    }finally{await p.context().close()}
  }
};
