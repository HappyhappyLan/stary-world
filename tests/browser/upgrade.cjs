'use strict';
// Exercise the actions a traveller uses, in a disposable offline profile.
module.exports=async({browser,page,doAct,assert,base,fs,path,folder})=>{
  const p=await page(390,844);
  const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
  const find=async word=>{
    await act('search');await p.fill('#city-query',word);
  };
  const count=()=>p.evaluate('([summary().city,summary().visit,summary().photo])');
  const current=()=>p.evaluate("visit(document.querySelector('form[data-note]').dataset.note)");
  const name=()=>p.locator('#panel .name-line h1').innerText();
  const addNote=async text=>{
    const id=(await current()).id;
    await p.fill('.jot input',text);await p.locator('.jot input').press('Enter');
    await p.waitForFunction(([id,text])=>visit(id).text.endsWith(text)&&!noteBusy.has(id),[id,text]);
  };
  const reload=async()=>{await p.reload();await p.waitForSelector('form[data-note]')};
  try{
    assert.deepEqual(await count(),[55,55,2]);
    assert.equal(await name(),'杭州');
    assert.equal(await p.evaluate("JSON.parse(Vault.serialize()).release"),'1.5');
    assert.deepEqual(await p.evaluate("indexedDB.databases().then(a=>a.map(d=>d.name))"),['stary-world-v1-5-journal']);
    const old=await current();
    await find('2024 杭州');await act('chooseSaved',null,'#modal');
    assert.equal((await current()).date,'2024-06-25');
    await find('苏州 园林');await act('chooseSaved',null,'#modal');
    assert.equal(await name(),'苏州');
    await find('江南四日');await act('trip',null,'#modal');
    const ids=await p.evaluate('findTrip(ui.tripId).stops');
    assert.equal(ids.length,5);await act('storyStop',ids[3]);
    assert.equal(await name(),'杭州');
    assert.equal((await current()).id,old.id);
    await p.fill('.jot input','雨里撑起一把小伞');
    await act('storyStop',ids[4],'.memory-actions');
    assert.equal(await p.inputValue('.jot input'),'');
    assert.equal(await name(),'绍兴');
    await act('storyStop',ids[3],'.memory-actions');
    assert.equal(await p.inputValue('.jot input'),'雨里撑起一把小伞');
    await act('selectVisit',null,'.reader-bottom');
    assert.equal(await name(),'杭州');assert.equal(await p.inputValue('.jot input'),'雨里撑起一把小伞');
    await act('returnTrip');
    assert.equal(await p.evaluate('ui.tripStop'),ids[3]);
    await addNote('雨里撑起一把小伞');
    assert.equal((await current()).text,old.text+'\n雨里撑起一把小伞');
    assert.equal(await p.evaluate('data.trips.length'),0);
    assert.equal(await p.evaluate('ui.tripStop'),ids[3]);
    await act('undo');assert.equal((await current()).text,old.text);
    assert.deepEqual(await count(),[55,55,2]);
    console.log('Search → exact visit, per-stop draft, return to 4/5, append and undo OK');

    await act('nav','map');await act('add');await p.fill('#city-query','京都');
    await act('todayCity',null,'#modal');
    assert.equal(await name(),'京都');assert.deepEqual(await count(),[56,56,2]);
    const first=await current();
    assert.equal(first.date,await p.evaluate('today()'));
    await addNote('在巷口等雨停 #小记');
    await act('add');await p.fill('#city-query','京都');await act('todaySaved',null,'#modal');
    assert.equal((await current()).id,first.id);assert.deepEqual(await count(),[56,56,2]);
    await reload();assert.equal(await name(),'京都');assert.equal((await current()).text,'在巷口等雨停 #小记');
    await act('revisit');
    assert.equal(await p.isVisible('#extra-entry'),false);
    const manual=await p.inputValue('#date-exact');
    await p.locator('#photo-input').setInputFiles(path.join(folder,'test-exif.jpg'));
    await p.waitForSelector('[data-act=adoptDay]');
    assert.equal(await p.inputValue('#date-exact'),manual);
    await act('keepDay');assert.equal(await p.inputValue('#date-exact'),manual);
    await act('removePhoto');await p.locator('#photo-input').setInputFiles(path.join(folder,'test-exif.jpg'));
    await p.waitForSelector('[data-act=adoptDay]');await act('adoptDay');
    assert.equal(await p.inputValue('#date-exact'),'2023-05-15');
    await p.fill('#memory','天色刚刚亮 #晨光');await act('saveEntry');
    assert.equal(await name(),'京都');assert.equal((await current()).date,'2023-05-15');
    assert.deepEqual(await count(),[56,57,3]);
    assert.equal(await p.locator('.memory-photos.one img').count(),1);
    assert.equal(await p.locator('.timeline-row').count(),2);
    await reload();assert.equal((await current()).date,'2023-05-15');
    await act('seeVisit',first.id);assert.equal((await current()).id,first.id);
    await find('2023 京都 晨光');await act('chooseSaved',null,'#modal');
    assert.equal((await current()).date,'2023-05-15');
    await find('2023 京都 等雨');assert.equal(await p.locator('#modal [data-act=chooseSaved]').count(),0);
    await act('close',null,'#modal');
    await act('search');await act('suggestQuery','重游');
    assert.equal(await p.locator('#modal [data-act=chooseSaved]').count(),1);
    await act('chooseSaved',null,'#modal');assert.equal((await current()).id,first.id);
    await act('editVisit');
    await p.locator('#photo-input').setInputFiles([path.join(folder,'test-exif.jpg'),path.join(folder,'test-exif.jpg')]);
    await p.waitForFunction(()=>entry.photos.length===2&&!entry.working);
    assert.equal(await p.inputValue('#date-exact'),manual);
    await act('saveEntry');assert.equal(await p.locator('.memory-photos.film img').count(),2);
    await p.locator('.memory-photos.film button').first().click();
    await act('boxNext');assert.equal(await p.evaluate('photoIndex'),1);await act('boxEnd');
    console.log('Same-day protection, EXIF opt-in, older visit after reload, timeline, single photo and filmstrip OK');

    await p.fill('.jot input','未存的草稿');
    const backup=path.resolve('备份','原始足迹-55城.json');
    await act('nav','profile');await act('files');await p.locator('#backup-file').setInputFiles(backup);
    await p.waitForSelector('[data-act=mergeData]');
    assert.match(await p.innerText('#modal'),/Stary World 1\.0/);
    await act('mergeData');
    assert.deepEqual(await count(),[56,57,5]);
    await find('京都');await act('chooseSaved',null,'#modal');
    assert.equal(await p.inputValue('.jot input'),'未存的草稿');
    await p.fill('.jot input','');
    assert.equal(await p.evaluate("noteDrafts.size"),0);
    assert.equal(await p.evaluate('data.trips.length'),0);
    assert.equal(await p.evaluate(id=>visit(id).text,old.id),old.text);
    console.log('Original v1.0 backup verified via UI, merge with draft, separate v1.5 browser storage OK');
  }finally{await p.context().close()}

  const ctx=await browser.newContext({offline:true});
  try{
    const only=await ctx.newPage(),others=[];
    only.on('request',r=>{if(!r.isNavigationRequest()&&!/^(data|blob):/.test(r.url()))others.push(r.url().slice(0,100))});
    await only.goto(base);await only.waitForSelector('form.jot',{timeout:8000});
    assert.deepEqual(others,[]);assert.equal(await only.evaluate('summary().city'),55);
    assert.equal(await only.evaluate('noteDrafts.size'),0);
    assert.equal(fs.existsSync(path.resolve('index.html')),true);
    console.log('Clean offline startup, no external dependencies, no test records in source OK');
  }finally{await ctx.close()}
};
