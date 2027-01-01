'use strict';
// All edits use the temporary test context. Nothing is exported to the journal seed.
module.exports=async({page,doAct,assert,path})=>{
  const shots=!!process.env.SW_SHOTS;
  for(const [w,h] of [[320,568],[390,844],[768,900],[820,750],[1024,768]]){
    if(shots&&w!==390)continue;
    const p=await page(w,h,{reducedMotion:'reduce'});
    const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
    const check=async label=>{
      const extra=await p.evaluate(()=>Array.from(document.querySelectorAll(
        'html,body,#mast,#panel,#modal,.dialog-scroll,.lens-book,.lens-dates,.visit-checklist,#lens-list,.lens-tabs,.lens-main,.poster-controls,.roam-strip,.modal-foot,.date-wheel'
      )).filter(e=>e.clientWidth&&e.scrollWidth-e.clientWidth>1).map(e=>[e.id||e.className||e.tagName,e.scrollWidth-e.clientWidth]));
      assert.deepEqual(extra,[],w+' '+label+' '+JSON.stringify(extra));
    };
    const closeToast=async()=>{if(await p.locator('[data-act="toastClose"]').isVisible())await act('toastClose')};
    const capture=async name=>{
      if(!shots)return;
      await p.mouse.move(0,0);await p.waitForTimeout(400);
      await p.screenshot({path:path.resolve('预览',name+'.png'),animations:'disabled'});
    };
    try{
      await check('home');
      assert.equal(await p.locator('.roam-chip').isVisible(),true);
      assert.equal(await p.evaluate(()=>document.getAnimations().filter(a=>a.animationName==='citySpark').length),0);
      await act('wander',null,'#mast');await p.locator('.roam-strip').waitFor();
      assert.equal(await p.locator('#flight path').count(),0);await check('wander');
      await act('endWander');
      await act('nav','profile');await act('calendar',null,'#panel');
      await p.selectOption('#history-day','06-25');await check('calendar');
      await act('close',null,'#modal');await act('nav','year');
      await act('lens','stage');await check('empty stage');await act('newLens','stage');
      await act('lensIdea','研究生生活');
      await p.fill('#lens-start','2024-06-23');await p.fill('#lens-end','2024-06-26');
      await p.locator('.visit-checklist summary').click();await check('edit stage');
      await act('saveLens');await p.locator('.lens-book').waitFor();
      assert.equal(await p.evaluate(()=>timeRows().length),5);
      await closeToast();await check('stage');
      await act('lens','companion');await check('empty partner');await act('newLens','companion');
      await act('lensIdea','家人');await p.fill('#lens-filter','2024 6月');
      await act('checkFiltered');await check('partner edit');
      assert.equal(await p.locator('#lens-list input:checked').count(),5);
      await act('saveLens');await p.locator('.lens-book').waitFor();
      await closeToast();await check('partner');
      assert.equal(await p.locator('#map .starmark').count(),5);
      await capture('手机同行示例');
      await act('lensCard');await p.locator('#poster-stage canvas').waitFor();
      await check('card');assert.equal(await p.inputValue('#card-title'),'我们的旅行星座');
      assert.equal(await p.isChecked('#share-person'),false);
      await act('close',null,'#modal');await act('selectVisit',null,'.lens-book');
      await act('editVisit');await check('visit');assert.equal(await p.inputValue('#visit-people'),'家人');
      await act('close',null,'#modal');await act('returnLens');
      assert.equal(await p.evaluate(()=>ui.lensId),'家人');
      console.log(w+'px reduced motion, calendar, stage, companion, card privacy & return OK');
    }finally{await p.context().close()}
  }
};
