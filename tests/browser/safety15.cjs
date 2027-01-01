'use strict';
module.exports=async({page,doAct,assert,base,folder,path,errors})=>{
  const p=await page(1440,900);
  const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
  const close=()=>act('close',null,'#modal');
  try{
    const id=await p.getAttribute('.jot','data-note');
    const original=await p.evaluate(id=>visit(id),id);
    await act('editVisit');
    await p.evaluate(()=>{
      window.write=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(...args){
        if(this.name==='book')throw new DOMException('full','QuotaExceededError');
        return window.write.apply(this,args);
      };
    });
    await act('entryTag','独行');
    await p.waitForSelector('#auto-state.problem');assert.match(await p.innerText('#auto-state'),/空间不足/);
    assert.deepEqual(await p.evaluate(id=>visit(id),id),original);
    await act('saveEntry');assert.equal(await p.isVisible('#memory'),true);
    await close();await p.click('.ask [value=cancel]');
    await p.waitForFunction(()=>!$('.ask')&&!$('.dialog-scroll',modal).inert);
    await p.evaluate(()=>{IDBObjectStore.prototype.put=window.write});
    await p.fill('#memory','空间恢复，继续记录');
    await p.waitForFunction(()=>!hasDraft());assert.deepEqual(await p.evaluate(id=>visit(id).tags,id),['独行']);
    assert.equal(await p.evaluate(id=>visit(id).text,id),'空间恢复，继续记录');
    const files=Array(3).fill(path.resolve(folder,'test-exif.jpg'));
    await p.setInputFiles('#photo-input',files);
    await p.evaluate(()=>{
      for(let i=0;i<22;i++){
        $('#memory').value='最新输入 '+i;
        $('#memory').dispatchEvent(new InputEvent('input',{bubbles:true}));
        $('[data-act=entryTag][data-id=美食]').click();
      }
      $('#extra-tags').value='最终标签';$('#extra-tags').dispatchEvent(new InputEvent('input',{bubbles:true}));
    });
    await p.waitForFunction(()=>!hasDraft()&&entry.photos.length===3);
    const check=()=>p.evaluate(id=>{const v=visit(id);return [v.text,v.tags,v.photos.length,v.photos.every(x=>!!photoSrc(x))]},id);
    assert.deepEqual(await check(),['最新输入 21',['独行','最终标签'],3,true]);
    await close();await act('undo');assert.deepEqual(await p.evaluate(id=>visit(id),id),original);
    console.log('Failed transactions clearly reported, retry, rapid edits and 3 uploads in one session, undo OK.');
    const q=await p.context().newPage();
    q.on('pageerror',e=>errors.push(e.message));
    await q.goto(base);await q.waitForSelector('.leaf-page');
    await act('editVisit');
    await q.evaluate(async()=>{
      const next=structuredClone(data);next.profile.slogan='other editor';await Vault.commit(next);
    });
    await p.fill('#memory','不应覆盖');await p.waitForSelector('#auto-state.problem');
    assert.match(await p.innerText('#auto-state'),/另一窗口/);
    await close();await p.click('.ask [value=yes]');await p.waitForSelector('#modal',{state:'hidden'});
    await p.reload();await p.waitForSelector('.journal-page');
    assert.equal(await p.evaluate(()=>data.profile.slogan),'other editor');
    assert.deepEqual(await p.evaluate(id=>visit(id),id),original);await q.close();
    console.log('Second-window save conflict surfaced without discarding valid records OK.');
  }finally{await p.context().close()}
};
