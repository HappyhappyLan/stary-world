'use strict';
// Run the normal file writer using an isolated Edge origin-private file. No
// permissions are acquired for user files. Only the picker UI is substituted.
module.exports=async({page,assert,doAct,path,folder})=>{
  const p=await page();
  const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
  try{
    console.log('Standalone file context',await p.evaluate(()=>({savePicker:!!window.showSaveFilePicker,secure:window.isSecureContext,crypto:!!crypto.subtle})));
    // Edge does not expose OPFS on file:// pages. Serve the exact same bytes
    // through an offline Playwright route; no process listens on a port.
    const origin='http://localhost:9321/index.html';
    await p.route(origin,r=>r.fulfill({path:path.resolve('index.html')}));
    await p.goto(origin);await p.waitForSelector('.journal-page');
    const id=await p.getAttribute('.jot','data-note');
    await p.evaluate(async()=>{
      const root=await navigator.storage.getDirectory();
      const picked=await root.getFileHandle('isolated-test.json',{create:true});
      window.showSaveFilePicker=async()=>picked;
    });
    await act('files');
    await act('mirrorNew');
    await p.waitForSelector('#mirror-info');
    assert.match(await p.innerText('#mirror-info'),/JSON 已更新/);
    const read=async()=>p.evaluate(async()=>{
      const root=await navigator.storage.getDirectory();
      return JSON.parse(await (await (await root.getFileHandle('isolated-test.json')).getFile()).text());
    });
    const guard=await p.evaluate(async()=>{
      const {handle}=await Vault.pref('mirror15');
      try{await readSync(handle);return ''}catch(e){return e.message}
    });
    assert.match(guard,/自动备份/);
    const before=await read();assert.equal(before.journal.visits.length,55);
    await act('close',null,'#modal');
    await act('editTags');await p.fill('#extra-tags','记录、日落');
    await p.setInputFiles('#photo-input',path.resolve(folder,'test-exif.jpg'));
    await p.waitForFunction(()=>!hasDraft()&&$('#edit-photos img')&&$('#auto-state').innerText.includes('JSON 已更新'));
    const recent=await read(), v=recent.journal.visits.find(v=>v.id===id);
    assert.equal(v.photos.length,1);assert.ok(recent.images[v.photos[0]]);assert.deepEqual(v.tags,['记录','日落']);
    await p.reload();await p.waitForSelector('.leaf-page');
    await act('editVisit');await p.fill('#memory','新的内容');
    await p.waitForFunction(()=>!hasDraft()&&$('#auto-state').innerText.includes('JSON 已更新'));
    const stored=await read(); // synchronized file
    assert.equal(stored.journal.visits.find(v=>v.id===id).text,'新的内容');
    await p.evaluate(()=>{
      window.oldPermission=FileSystemHandle.prototype.queryPermission;
      FileSystemHandle.prototype.queryPermission=async()=>'denied';
    });
    await p.fill('#memory','授权中断仍在本机');
    await p.waitForSelector('#auto-state.mirror-error');
    assert.equal((await read()).journal.visits.find(v=>v.id===id).text,'新的内容');
    assert.equal(await p.evaluate(id=>visit(id).text,id),'授权中断仍在本机');
    await p.evaluate(()=>{FileSystemHandle.prototype.queryPermission=window.oldPermission});
    await act('close',null,'#modal');await act('files');await act('mirrorRetry');
    await p.waitForFunction(()=>$('#mirror-info').innerText.includes('JSON 已更新'));
    assert.equal((await read()).journal.visits.find(v=>v.id===id).text,'授权中断仍在本机');
    await act('close',null,'#modal');await act('editVisit');
    await p.evaluate(async()=>{
      const {handle}=await Vault.pref('mirror15'),w=await handle.createWritable();
      const z=JSON.parse(await (await handle.getFile()).text());z.release='X.X';
      await w.write(JSON.stringify(z));await w.close();
    });
    await p.fill('#memory','再次修改');await p.waitForSelector('#auto-state.mirror-error');
    assert.equal((await read()).release,'X.X');assert.equal(await p.evaluate(id=>visit(id).text,id),'再次修改');
    await act('close',null,'#modal');await act('files');
    assert.match(await p.innerText('#mirror-info'),/已在别处修改/);
    await act('mirrorRetry');assert.equal((await read()).release,'X.X');
    await act('mirrorOff');assert.equal(await p.locator('#mirror-info').count(),0);
    await p.evaluate(async()=>{const root=await navigator.storage.getDirectory();window.showSaveFilePicker=()=>root.getFileHandle('isolated-test.json')});
    await act('mirrorNew');assert.match(await p.innerText('#dialog-msg'),/已有备份不会被覆盖/);
    assert.equal((await read()).release,'X.X');
    console.log('Dedicated OPFS JSON verified after real tag/photo saves, reload, external conflict, retry, stop and nonempty refusal.');
  }finally{await p.context().close()}
};
