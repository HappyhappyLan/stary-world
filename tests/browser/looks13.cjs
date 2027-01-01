'use strict';
// Check themes and motion in both the map and sample reader. A theme change must not change the user's journal.
module.exports=async({page,assert,path,doAct})=>{
  const shots=!!process.env.SW_DAY_SHOTS;
  for(const [w,h,theme,label] of [[1440,900,'night','夜色'],[390,844,'dawn','晨光']]){
    const p=await page(w,h,{reducedMotion:'no-preference'});
    const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
    const close=()=>act('close',null,'#modal');
    const photo=async name=>{
      if(!shots)return;await p.mouse.move(0,1);await p.waitForTimeout(400);
      await p.screenshot({path:path.join('预览',name+'.png'),animations:'disabled'});
    };
    try{
      const current=await p.evaluate(()=>JSON.stringify(data));
      await act('layers');
      assert.ok(await p.isChecked('#motion'));
      assert.equal(await p.locator('.theme-choice .theme-dot svg').count(),6);
      assert.equal(await p.locator('#galaxy').count(),0);
      await p.uncheck('#motion');await act('theme',theme);await close();
      await p.reload();await p.waitForSelector('.journal-page');
      assert.deepEqual(await p.evaluate(()=>[ui.theme,ui.motion]),[theme,false]);
      assert.deepEqual(await p.evaluate(async()=>Object.keys(await Vault.pref('starlight')).sort()),['motion','scene']);
      assert.equal(await p.locator('.starmark').count(),55);
      await photo(label+'星图');
      await act('dayView');assert.ok(!await p.locator('#day-reader').evaluate(x=>x.classList.contains('sf-motion')));
      await photo(label+'回放');await close();
      await act('nav','profile');await act('previewDay');
      assert.equal(await p.textContent('.sf-name b'),'江南一日');
      assert.equal(await p.locator('.sf-motion').count(),0);
      await p.locator('[data-folio=hz]').click();assert.equal(await p.locator('.sf-motion').count(),0);
      await close();
      assert.equal(await p.evaluate(()=>JSON.stringify(data)),current);
      console.log(label+' '+w+' px, motion and appearance settings, reader + example, unchanged journal OK');
    }finally{await p.context().close()}
  }
};
