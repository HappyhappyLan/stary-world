'use strict';
module.exports=async({page,assert,doAct,path})=>{
 const p=await page(),origin='http://localhost:9376/index.html';
 const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
 try{
  await p.route(origin,r=>r.fulfill({path:path.resolve('index.html')}));
  await p.goto(origin);await p.waitForSelector('.journal-page');
  await p.evaluate(async()=>{
    const root=await navigator.storage.getDirectory();
    const file=await root.getFileHandle(LocalBook.name,{create:true});
    const w=await file.createWritable();await w.write(Vault.serialize(true));await w.close();
    window.showOpenFilePicker=async()=>[file];
    const next=structuredClone(data);next.visits[0].tags=['原浏览器新增'];await Vault.commit(next);
  });
  await act('files');await act('mirrorConnect');
  await p.waitForFunction(()=>$('#mirror-info')?.innerText.includes('JSON 已更新'));
  const read=()=>p.evaluate(async()=>{const root=await navigator.storage.getDirectory();return JSON.parse(await (await (await root.getFileHandle(LocalBook.name)).getFile()).text())});
  assert.deepEqual((await read()).journal.visits[0].tags,['原浏览器新增']);
  await p.reload();await p.waitForSelector('.leaf-page');
  await p.evaluate(async()=>{
    const next=structuredClone(data);next.visits[0].tags.push('后续更新');await Vault.commit(next);
  });
  await p.waitForFunction(()=>JsonMirror.short()==='JSON 已更新');
  assert.deepEqual((await read()).journal.visits[0].tags,['原浏览器新增','后续更新']);
  const disk=await p.evaluate(async()=>{
    const root=await navigator.storage.getDirectory(),file=await root.getFileHandle(LocalBook.name);
    const external=JSON.parse(await (await file.getFile()).text());external.journal.visits[1].tags=['外部足迹'];
    const w=await file.createWritable();await w.write(JSON.stringify(external));await w.close();
    return external;
  });
  await p.reload();await p.waitForSelector('.leaf-page');
  assert.equal(await p.evaluate(()=>JsonMirror.short()),'备份已暂停');
  await act('files');await act('mirrorRetry');await p.waitForSelector('.import-grid');
  assert.deepEqual(await read(),disk);
  await act('mergeData');
  await p.waitForFunction(()=>JsonMirror.short()==='JSON 已更新');
  const merged=await read();
  assert.deepEqual(merged.journal.visits[1].tags,['外部足迹']);
  assert.equal(merged.journal.visits.length,55);
  await act('files');await act('mirrorOff');
  await p.evaluate(async()=>{
    const root=await navigator.storage.getDirectory(),file=await root.getFileHandle(LocalBook.name);
    const w=await file.createWritable();await w.write(Vault.serialize());await w.close();
    window.showOpenFilePicker=async()=>[file];
  });
  await act('mirrorConnect');assert.match(await p.innerText('#dialog-msg'),/不是 v1.5 的专用自动备份/);
  assert.ok(!(await read()).autoFile);
  console.log('Dedicated file attached to existing browser edits, reload, external edit, merge confirmation and ordinary JSON rejection passed.');
 }finally{await p.context().close()}
};
