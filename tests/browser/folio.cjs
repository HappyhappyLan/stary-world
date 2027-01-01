'use strict';
module.exports=async({page,doAct,assert,path})=>{
  const pictures=!!process.env.SW_DAY_SHOTS;
  const sizes=process.env.SW_SHORT?[[1440,900],[390,844]]:[[1440,900],[390,844],[320,568],[768,800],[1024,640]];
  for(const [width,height] of sizes){
    const p=await page(width,height,{reducedMotion:width===320?'reduce':'no-preference'});
    const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
    const choose=async a=>{await p.locator('[data-folio="'+a+'"]').first().click();await p.waitForTimeout(90)};
    async function shot(name){
      if(!pictures||![1440,390].includes(width))return;
      await p.mouse.move(2,2);await p.waitForTimeout(550);
      await p.screenshot({path:path.resolve('预览',(width===390?'手机':'电脑')+name+'.png'),animations:'disabled'});
    }
    async function fit(name){
      await p.waitForFunction(()=>[...document.querySelectorAll('.sw-day img')].every(img=>img.complete));
      const result=await p.evaluate(()=>({
        failed:[...document.querySelectorAll('.sw-day img')].filter(i=>!i.naturalWidth).length,
        extra:[...document.querySelectorAll('html,body,#panel,dialog[open],.dialog-scroll,.sw-day,.sf-caption,.sf-hero,.sf-row,.sf-sort,.sf-actions,.sf-film,.sf-answer,.sf-heading')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth>0).map(e=>[e.className||e.id,e.scrollWidth-e.clientWidth])
      }));
      assert.equal(result.failed,0,'Failed picture '+name);
      assert.deepEqual(result.extra,[],width+' '+name+' '+JSON.stringify(result.extra));
    }
    try{
      const seed=await p.evaluate(()=>JSON.stringify(data));
      await act('dayView');await fit('visit');
      assert.equal(await p.innerText('.sf-caption h2'),'杭州');
      assert.equal(await p.locator('.sf-slide').count(),2);
      assert.match(await p.innerText('.sf-sentence'),/西湖/);
      await shot('这一天');
      await choose('next');assert.equal(await p.innerText('.sf-caption h2'),'嘉兴');
      await choose('prev');assert.equal(await p.innerText('.sf-caption h2'),'杭州');
      await act('close',null,'#modal');
      await act('nav','profile');await act('previewDay');
      await fit('sample');await shot('江南一日示例');
      assert.equal(await p.innerText('.sf-caption h2'),'断桥');
      await choose('later');assert.equal(await p.locator('.sf-slide').count(),3);
      await choose('undo');await choose('hz');
      assert.match(await p.innerText('.sf-where'),/杭州/);
      assert.equal(await p.locator('.sf-slide').count(),4);
      await fit('tea');await shot('照片归档示例');
      await choose('write');await p.fill('.sf-note-edit input','试写一行示例，不保存到正式手账。');
      await fit('write');await choose('keep');assert.match(await p.innerText('.sf-sentence'),/试写/);
      await choose('undo');await choose('jx');assert.match(await p.innerText('.sf-where'),/嘉兴/);
      await choose('play');assert.ok(await p.evaluate(()=>dayPlayer.running));
      await choose('play');assert.ok(!await p.evaluate(()=>dayPlayer.running));
      await p.keyboard.press('ArrowRight');assert.equal(await p.innerText('.sf-caption h2'),'苏堤');
      await fit('dusk');
      await act('close',null,'#modal');
      assert.equal(await p.evaluate(()=>JSON.stringify(data)),seed);
      assert.equal(await p.evaluate(()=>dayPlayer),null);
      await act('dayLibrary');await act('dayYear','2024');await fit('library');
      await shot('日历选片');
      await act('fromLibrary');await fit('from list');
      await act('close',null,'#modal');assert.equal(await p.locator('.day-row').count()>0,true);
      await act('close',null,'#modal');
      console.log('Reader, 3↔4 example, illustrated days, isolated edits, timeline navigation OK',width);
    }catch(err){
      console.log('Failure in folio at',width,await p.evaluate(()=>document.querySelector('dialog[open]')?.innerText.slice(0,160)));
      await shot('回放调试');throw err;
    }finally{await p.context().close()}
  }
};
