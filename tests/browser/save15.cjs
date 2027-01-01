'use strict';
module.exports=async({page,assert,folder,path,doAct})=>{
 for(const [w,h] of [[1440,900],[390,844],[320,568]]){
  const p=await page(w,h);
  const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
  try{
    const id=await p.locator('.jot').getAttribute('data-note');
    const original=await p.evaluate(id=>visit(id),id);
    const saved=async()=>p.waitForFunction(()=>$('#auto-state')?.innerText.includes('已自动保存')&&!hasDraft());
    await act('editVisit');
    await p.fill('#memory','在岸边喝茶 #小路');
    await p.fill('#visit-spot','西湖边');
    await act('entryTag','山海');
    await act('entryCompanion','家人');
    await p.fill('#extra-tags','记忆、茶树 #雨');
    await p.setInputFiles('#photo-input',path.resolve(folder,'test-exif.jpg'));
    await p.waitForFunction(()=>$('#edit-photos img')&&!entry.working);
    await saved();
    const check=async()=>{
      const v=await p.evaluate(id=>visit(id),id);
      assert.deepEqual(v.tags,['山海','记忆','茶树','雨']);
      assert.deepEqual(v.people,['家人']);
      assert.equal(v.date,original.date);assert.equal(v.spot,'西湖边');
      assert.equal(v.text,'在岸边喝茶 #小路');
      assert.equal(v.photos.length,original.photos.length+1);
      assert.equal(v.filmCover,undefined);
      assert.equal(await p.evaluate(async id=>{
        const saved=await Vault.parse(Vault.serialize()),v=saved.d.visits.find(x=>x.id===id);
        return !!saved.imgs.get(v.photos.at(-1))&&v.tags.includes('记忆');
      },id),true);
    };
    await check();
    await p.reload();await p.waitForSelector('.journal-page');await check();
    assert.equal(await p.evaluate(()=>data.visits.length),55);
    await p.evaluate(()=>actions.undo());assert.deepEqual(await p.evaluate(id=>visit(id),id),original);
    await act('editVisit');
    await p.fill('#memory','关闭直接保存');await p.keyboard.press('Escape');
    await p.waitForSelector('#modal',{state:'hidden'});await p.reload();await p.waitForSelector('.journal-page');
    assert.equal(await p.evaluate(id=>visit(id).text,id),'关闭直接保存');
    await act('editVisit');await p.fill('#visit-people','独行、朋友');
    await p.waitForSelector('#auto-state.problem');
    assert.deepEqual(await p.evaluate(id=>visit(id).people||[],id),[]);
    await p.fill('#visit-people','朋友');await saved();
    await p.evaluate(()=>{
      const e=$('#memory');
      e.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
      e.value='zhong';e.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));
    });
    await p.waitForTimeout(400);assert.equal(await p.evaluate(id=>visit(id).text,id),'关闭直接保存');
    await p.evaluate(()=>{
      const e=$('#memory');e.value='中文已完成';e.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));
    });await saved();
    assert.equal(await p.evaluate(id=>visit(id).text,id),'中文已完成');
    await act('close',null,'#modal');
    await p.fill('.jot input','还未确认的草稿');await p.waitForFunction(()=>!draftWrites.size);
    await act('editTags');await p.fill('#extra-tags','试加标签');await saved();await act('close',null,'#modal');
    assert.equal(await p.inputValue('.jot input'),'还未确认的草稿');
    assert.equal(await p.evaluate(id=>visit(id).text,id),'中文已完成');
    await act('revisit');await p.fill('#memory','不要误建一条');
    await p.waitForTimeout(410);assert.equal(await p.evaluate(()=>data.visits.length),55);
    await act('close',null,'#modal');await p.click('.ask [value=yes]');
    console.log(w,'existing visit auto-save, tags/photo, reopen, export, undo session, close flush, validation, IME and explicit revisit OK');
  }finally{await p.context().close()}
 }
};
