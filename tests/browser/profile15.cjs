'use strict';
module.exports=async({page,assert,doAct,path})=>{
  for(const [w,h] of [[390,844],[1440,900],[320,568],[685,898],[717,440],[568,320],[820,675],[1210,780]]){
    const p=await page(w,h,{reducedMotion:'reduce',deviceScaleFactor:w===390?2:1});
    const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
    const shot=async(label)=>{await p.mouse.move(1,1);await p.screenshot({path:path.resolve('预览',label+'.png'),animations:'disabled'})};
    try{
      await act('nav','profile');
      const original=await p.evaluate(()=>Vault.revision);
      await p.waitForSelector('.me-page');
      assert.equal(await p.locator('.me-group[open]').count(),0);
      assert.equal(await p.locator('.me-shelf button:visible').count(),2);
      assert.deepEqual(await p.locator('.me-shelf button>span').allTextContents(),['旅行护照','城市胶片']);
      assert.equal(await p.locator('.me-shelf small').count(),0);
      for(const title of ['旅行护照','城市胶片']){
        assert.ok(await p.locator('.me-shelf').getByRole('button',{name:title,exact:true}).isVisible());
      }
      assert.ok(await p.isVisible('#panel [data-act=files]'));
      assert.equal(await p.locator('.me-menu button:visible').count(),1);
      const fits=await p.evaluate(()=>['#panel','.me-page','.me-menu','.me-name','.me-counts'].filter(q=>$(q).scrollWidth>$(q).clientWidth+1));
      assert.deepEqual(fits,[]);
      const space=await p.evaluate(()=>[$('#panel').clientHeight,$('#panel').scrollHeight]);
      if(w===390||w===1440)await shot((w===390?'手机':'电脑')+'个人主页');
      if(w===390){
        const shelf=await p.locator('.me-shelf').boundingBox();
        const clip={x:0,y:shelf.y-10,width:w,height:shelf.height+20};
        await p.screenshot({path:path.resolve('预览','个人主页卡片.png'),clip,animations:'disabled'});
      }
      if(w===685)await shot('小屏个人主页');
      if(w===717)await shot('横屏个人主页');
      if(w===320)await shot('窄屏个人主页');
      console.log(w+'x'+h+' profile height '+space.join(' / '));
      if(w===390||w===1440||w===685){
        assert.ok(space[1]<=space[0]+2);
        await p.click('[data-group=journal] summary');
        assert.ok(await p.isVisible('.me-tool[data-act=importPhotos]'));
        if(w===390)await shot('手机整理手账');
        await p.click('[data-group=time] summary');
        assert.equal(await p.locator('.me-group[open]').count(),1);
        assert.ok(await p.isVisible('.me-tool[data-act=calendar]'));
        await p.click('[data-group=settings] summary');
        assert.ok(await p.isVisible('.me-tool[data-act=about]'));
        await act('profileStats');
        assert.equal(await p.locator('.profile-stats button').count(),6);
        await act('provinces');assert.match(await p.innerText('#dialog-title'),/24/);
        await act('close',null,'#modal');
        await act('files',null,'.me-menu');assert.ok(await p.isVisible('#modal .mirror-panel'));
        await act('close',null,'#modal');
      }
      if(w===390||w===820){
        for(const id of ['film','paper','night','dawn','ink','jade']){
          await p.evaluate(t=>{Editions.choose(t);applyLook()},id);
          assert.equal(await p.evaluate(()=>$('#panel').scrollWidth>$('#panel').clientWidth+2),false);
        }
      }
      assert.equal(await p.evaluate(()=>Vault.revision),original);
    }finally{await p.context().close()}
  }
};
