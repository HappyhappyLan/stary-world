'use strict';
module.exports=async({page,shot,doAct,assert,path,fs})=>{
  const p=await page(1440,900,{reducedMotion:'no-preference'}),snapshots=!!process.env.SW_SHOTS;
  const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
  async function capture(name){
    if(!snapshots)return;
    await p.mouse.move(2,2);await p.waitForTimeout(520);
    await p.screenshot({path:path.resolve('预览',name+'.png'),animations:'disabled'});
  }
  const confirmed=async()=>{await p.locator('dialog.ask [value=yes]').click();await p.locator('dialog.ask').waitFor({state:'hidden'})};
  const before=await p.evaluate('data.visits.map(v=>v.id)');
  try{
    const readName=()=>p.innerText('.name-line h1');
    const current=()=>p.evaluate("document.querySelector('[data-note]').dataset.note");
    assert.equal(await readName(),'杭州');
    assert.deepEqual(await p.evaluate('([peopleList(),chapters()])'),[[],[]]);
    const metrics=await p.evaluate(()=>{
      const all=Array.from(document.querySelectorAll('.starmark:not(.selected) i svg'));
      const sizes=all.map(n=>parseFloat(getComputedStyle(n).width));
      const speeds=new Set(all.map(n=>getComputedStyle(n).animationDuration));
      return [Math.min(...sizes),Math.max(...sizes),speeds.size,document.getAnimations().filter(a=>a.animationName==='citySpark').length];
    });
    assert.ok(metrics[1]>metrics[0]*1.8);assert.ok(metrics[2]>47);assert.equal(metrics[3],54);console.log('shining metrics',metrics);
    await act('layers');await capture('地图外观');
    await p.uncheck('#motion');await act('scene','sea');
    assert.equal(await p.evaluate("document.getAnimations().filter(a=>a.animationName==='citySpark').length"),0);
    assert.equal(await p.locator('#sky').getAttribute('data-scene'),'sea');
    await act('close',null,'#modal');await p.reload();await p.waitForSelector('.journal-page');
    assert.deepEqual(await p.evaluate('([ui.scene,ui.motion])'),['sea',false]);
    await act('layers');await act('scene','auto');await p.check('#motion');await act('close',null,'#modal');
    assert.deepEqual(await p.evaluate('([ui.scene,ui.motion])'),['auto',true]);
    await act('favorite');assert.equal(await p.evaluate('place(ui.pid).favorite'),true);
    assert.equal(await p.evaluate("lookupJournal('星标').saved.length"),1);
    await act('undo');assert.equal(await p.evaluate('!!place(ui.pid).favorite'),false);
    await act('home');const initial=await current();
    assert.equal(await p.locator('.invite').count(),1);
    const travel=await p.locator('.invite .ribbon-title').getAttribute('data-id');
    await act('laterTrip');
    assert.equal(await p.locator('.invite').count(),0);assert.equal(await p.evaluate('suggestTrips().length'),12);
    await p.reload();await p.waitForSelector('.journal-page');
    assert.equal(await p.locator('.invite').count(),0);
    await act('nav','trips');assert.equal(await p.locator('.draft-shelf .trip-row').count(),12);
    assert.equal(await p.locator('.draft-shelf').evaluate(d=>d.open),false);
    await act('restorePrompts');await act('nav','map');
    assert.equal(await p.locator('.invite .ribbon-title').getAttribute('data-id'),travel);
    await act('collectTrip');assert.equal(await p.inputValue('#trip-name'),'江南四日');await act('close',null,'#modal');
    assert.equal(await p.evaluate('data.trips.length'),0);
    console.log('motion & scenic preferences, star bookmark, pause and restore OK');
    const facts=await p.evaluate(()=>({
      date:recallFor('2026-06-25').row.date,exact:recallFor('2026-06-25').exact,
      later:recallFor('2026-12-30').exact,
      lonely:recallFor('2010-01-01'),rows:recallDays('2026-06-25').filter(v=>v.date.endsWith('06-25')).length
    }));
    assert.equal(facts.date,'2024-06-25');assert.equal(facts.exact,true);assert.equal(facts.later,false);assert.equal(facts.lonely,null);assert.equal(facts.rows,2);
    await act('nav','profile');await act('calendar',null,'#panel');
    await p.selectOption('#history-day','06-25');assert.equal(await p.locator('.day-memory').count(),2);
    await capture('记忆日历');
    await act('calendarVisit',initial);assert.equal(await readName(),'杭州');
    await act('calendar',null,'.journal-page');
    assert.equal(await p.inputValue('#history-day'),'06-25');
    await act('close',null,'#modal');await act('nav','map');
    const start=await p.evaluate('ui.pid'),landed=new Set();
    for(let i=0;i<6;i++){
      await act('wander',null,'#mast');
      const currentPlace=await p.evaluate('ui.pid');
      if(i===0)assert.notEqual(currentPlace,start);
      assert.ok(!landed.has(currentPlace));landed.add(currentPlace);
      assert.equal(await p.evaluate('ui.focusVisit===document.querySelector(".jot").dataset.note'),true);
      assert.equal(await p.evaluate('visit(ui.focusVisit).date<=today()'),true);
      if(i===0){assert.equal(await p.locator('#flight path').count(),1);await p.waitForTimeout(1000)}
    }
    await act('endWander');
    console.log('Memory calendar exact vs nearby dates, return path and 6 distinct random past cities OK');

    await act('nav','year');await act('lens','stage');
    await act('newLens','stage');
    await p.fill('#lens-name','夏日远行');await p.fill('#lens-start','2024-06-23');await p.fill('#lens-end','2024-06-26');
    assert.match(await p.innerText('#selection-tally'),/5 座城市 · 5 次到访/);
    await p.locator('.visit-checklist summary').click();
    await p.fill('#lens-filter','杭州');await act('uncheckFiltered');
    assert.match(await p.innerText('#selection-tally'),/4 座城市/);
    await act('resetChoices');assert.match(await p.innerText('#selection-tally'),/5 座城市/);
    await act('saveLens');
    const stage=await p.evaluate('ui.lensId');
    assert.deepEqual(await p.evaluate('([ui.lens,timeRows().length,mapPlaces().length])'),['stage',5,5]);
    assert.equal(await p.locator('#map .starmark').count(),5);
    assert.equal(await p.evaluate("lookupJournal('夏日远行 园林').saved.length"),1);
    await act('toastClose');await capture('人生阶段示例');
    await act('selectVisit',initial,'.lens-book');
    assert.equal(await readName(),'杭州');await act('returnLens');
    assert.equal(await p.evaluate('ui.lensId'),stage);
    await act('wander',null,'.lens-book');
    assert.equal(await p.evaluate("lookupJournal('夏日远行').saved.some(q=>q.id===ui.pid)"),true);
    await act('returnLens');await act('lensCard');
    await p.locator('#poster-stage canvas').waitFor();
    assert.equal(await p.evaluate('studio.scope'),'stage');
    assert.equal(await p.evaluate('cardSource(studio).rows.length'),5);
    await act('close',null,'#modal');
    await act('editLens');await p.fill('#lens-end','2024-06-22');await act('saveLens');
    assert.match(await p.innerText('#dialog-msg'),/不能早于/);
    await p.fill('#lens-end','2024-06-26');await act('saveLens');
    await act('lens','companion');
    await act('newLens','companion');
    await p.fill('#lens-name','朋友');
    await p.fill('#lens-filter','2024 6月');await act('checkFiltered');
    assert.match(await p.innerText('#selection-tally'),/5 座城市/);
    await act('saveLens');await act('toastClose');
    assert.equal(await p.evaluate('ui.lens'),'companion');
    assert.equal(await p.evaluate('timeRows().length'),5);
    assert.equal(await p.locator('.travel-link').count(),1);
    assert.equal(await p.evaluate('StarMap.stations()'),true);
    assert.equal(await p.evaluate("lookupJournal('和朋友一起去过的地方').saved.length"),5);
    assert.equal(await p.evaluate("lookupJournal('朋友 2024 西湖').saved.length"),1);
    assert.equal(await p.evaluate("lookupJournal('独行').saved.length"),0);
    await capture('旅行伙伴示例');
    await act('toggleMode','atlas');
    assert.equal(await p.evaluate('StarMap.stations()'),false);
    await act('toggleMode','stars');
    await act('lensCard');await p.locator('#poster-stage canvas').waitFor();
    assert.equal(await p.inputValue('#card-title'),'我们的旅行星座');
    assert.ok(!await p.isChecked('#share-person'));
    assert.equal(await p.evaluate('cardSource(studio).route.length'),5);
    await p.check('#share-person');await p.waitForFunction(()=>studio.canvas!==null);
    assert.equal(await p.inputValue('#card-title'),'和朋友一起');
    if(snapshots){
      const saving=p.waitForEvent('download');await act('exportCard');
      await (await saving).saveAs(path.resolve('预览','同行星座卡示例.png'));
    }
    await p.uncheck('#share-person');await p.waitForFunction(()=>studio.canvas!==null);
    assert.equal(await p.inputValue('#card-title'),'我们的旅行星座');
    await act('close',null,'#modal');
    await act('selectVisit',initial,'.lens-book');await act('editVisit');
    assert.equal(await p.inputValue('#visit-people'),'朋友');
    await act('entryCompanion','家人');await act('saveEntry');
    assert.deepEqual(await p.evaluate(id=>visit(id).people,initial),['朋友','家人']);
    await act('returnLens');assert.equal(await p.evaluate('ui.lensId'),'朋友');
    await act('newLens','companion');await act('lensIdea','独行');await p.fill('#lens-filter','杭州');await act('checkFiltered');await act('saveLens');
    await p.locator('dialog.ask [value=cancel]').click();await p.locator('dialog.ask').waitFor({state:'hidden'});
    assert.deepEqual(await p.evaluate(id=>visit(id).people,initial),['朋友','家人']);
    await act('uncheckFiltered');await p.fill('#lens-filter','北京');await act('checkFiltered');await act('saveLens');
    assert.equal(await p.evaluate("timeRows().length"),1);
    assert.equal(await p.evaluate("peopleList().length"),3);
    await act('nav','map');await p.reload();await p.waitForSelector('.journal-page');
    assert.equal(await p.evaluate('chapters().length'),1);assert.equal(await p.evaluate('peopleList().length'),3);
    assert.deepEqual(await p.evaluate('data.visits.map(v=>v.id)'),before);
    const encoded=await p.evaluate('Vault.serialize()');
    assert.equal(JSON.parse(encoded).version,5);
    assert.equal(JSON.parse(encoded).release,'1.4');
    const stats=await p.evaluate(async bytes=>{
      const round=await Vault.parse(bytes),merge=Vault.merge(round);
      return [round.d.stages.length,merge.d.stages.length,merge.d.visits.length,merge.d.visits.filter(v=>v.people?.length).length];
    },encoded);
    assert.deepEqual(stats,[1,1,55,6]);
    console.log('Stage range, individual choices, partner batch edit, privacy-safe cards, repeat-safe backup OK');
    await act('nav','year');await act('lens','stage');await act('editLens');await act('deleteLens');await confirmed();
    await p.waitForFunction(()=>chapters().length===0);
    assert.equal(await p.evaluate('data.visits.length'),55);await act('undo');assert.equal(await p.evaluate('chapters().length'),1);
    await act('lens','companion');await act('selectLens','独行');await act('editLens');await act('deleteLens');await confirmed();
    await p.waitForFunction(()=>!peopleList().includes('独行'));
    assert.deepEqual(await p.evaluate('data.visits.map(v=>v.id)'),before);
    console.log('Stage/partner deletion leaves all visits intact');
  }catch(e){
    console.error('UI at failure',await p.evaluate(()=>[ui.tab,ui.lens,ui.lensId,modal.open?modal.innerText.slice(0,180):document.querySelector('#panel')?.innerText.slice(0,160)]));
    throw e;
  }finally{await p.context().close()}
};
