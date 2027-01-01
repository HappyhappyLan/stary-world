'use strict';
module.exports=async({page,assert,path,fs,doAct})=>{
  const shots=!!process.env.SW_DAY_SHOTS;
  for(const [width,height] of (shots?[[1440,900],[390,844]]:[[1440,900],[390,844],[320,568],[768,815]])){
    const p=await page(width,height);
    const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
    const f=a=>p.locator('[data-folio="'+a+'"]').first().click();
    const ready=async()=>{
      await p.waitForSelector('#leaf-save:not([disabled])');
      await p.waitForSelector('#poster-stage[aria-busy=false] canvas');
      const problems=await p.evaluate(()=>Array.from(document.querySelectorAll('html,body,dialog[open],.sw-day,.sf-actions,.dialog-scroll,#leaf-studio,.leaf-covers,.poster-controls,.modal-foot'))
        .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
      assert.deepEqual(problems,[],width+' print '+JSON.stringify(problems));
    };
    const save=async size=>{
      await ready();
      const pending=p.waitForEvent('download');await p.click('#leaf-save');
      const file=await pending,bytes=fs.readFileSync(await file.path());
      assert.equal(bytes.readUInt32BE(16),1080);assert.equal(bytes.readUInt32BE(20),size);
      assert.ok(bytes.length>50000);
      // toBlob() and toDataURL() may encode PNG blocks differently. Decode
      // the downloaded image, compare all RGBA pixels with the preview.
      const diff=await p.evaluate(async buf=>{
        const src=document.querySelector('#poster-stage canvas'),{width:w,height:h}=src;
        const image=new Image();image.src='data:image/png;base64,'+buf;await image.decode();
        const test=document.createElement('canvas');test.width=w;test.height=h;
        const ctx=test.getContext('2d',{alpha:false});ctx.drawImage(image,0,0);
        const read=c=>new Uint32Array(c.getImageData(0,0,w,h).data.buffer);
        const a=read(src.getContext('2d')),b=read(ctx);let mismatch=0;
        for(let i=0;i<a.length;i++)if(a[i]!==b[i])mismatch++;
        return mismatch;
      },bytes.toString('base64'));
      assert.equal(diff,0,'Saved PNG should match preview, pixel by pixel');
      return bytes;
    };
    try{
      const base=await p.evaluate(async()=>{
        const d=structuredClone(data),v=d.visits.find(row=>row.place===ui.pid);
        const image=new Image();image.src=DayArt.scene('tea');await image.decode();
        const canvas=document.createElement('canvas');canvas.width=740;canvas.height=480;
        canvas.getContext('2d').drawImage(image,540,0,915,594,0,0,740,480);
        const photos=new Map([['print_sample',canvas.toDataURL('image/jpeg',.95)]]);
        const times=['09:18','15:32','17:06','19:42'];
        for(const [i,title] of ['湖边散步','窗边的一盏茶','苏堤','断桥'].entries()){
          insertInstant(v,{time:times[i],title,text:i===0?'沿着湖堤走了很远，风里有桂花的香味。'.repeat(4):i===1?'一杯茶的工夫，雨就停了。':'在这里停留了一会儿。',photo:i===1?'print_sample':''});
        }
        await Vault.commit(d,photos);render();
        return JSON.stringify(data);
      });
      await act('dayView');await f('next');
      assert.equal(await p.textContent('.sf-caption h2'),'窗边的一盏茶');
      const hidden=await p.evaluate(()=>{
        const model=DayPage.layout(dayPlayer.pages,{});
        const tea=model.items[1];
        return [tea.title,tea.time,tea.note,tea.illustration,tea.source.startsWith('data:image/svg+xml'),model.pages];
      });
      assert.deepEqual(hidden,['杭州','','',true,true,2]);
      const names=await p.evaluate(()=>DayPage.layout(dayPlayer.pages,{time:true}).items.map(i=>i.title));
      assert.deepEqual(names,['杭州 · 上午','杭州 · 午后','杭州 · 下午','杭州 · 晚间','杭州 · 手记']);
      await f('print');await ready();
      assert.ok(!await p.isChecked('#leaf-words'));assert.ok(!await p.isChecked('#leaf-photos'));
      assert.ok(await p.isChecked('#leaf-dated'));
      await p.click('#poster-stage');
      const enlarged=p.locator('.leaf-zoom[open] canvas');await enlarged.waitFor();
      assert.equal(await enlarged.getAttribute('width'),'1080');
      assert.equal(await p.evaluate(()=>{const el=document.querySelector('.leaf-zoom');return el.scrollWidth>el.clientWidth+1}),false);
      if(shots&&width===390)await p.screenshot({path:path.join('预览','手机放大长图示例.png'),animations:'disabled'});
      await p.click('.leaf-zoom button');await p.locator('.leaf-zoom').waitFor({state:'hidden'});await ready();
      const night=await save(1953);
      await p.fill('#leaf-name','湖边这一日');await p.click('[data-cover=golden]');
      await p.check('#leaf-words');await p.check('#leaf-photos');await ready();
      const custom=await save(1953);assert.ok(!custom.equals(night));
      if(shots){
        await p.mouse.move(2,2);await p.locator('.leaf-dialog .dialog-scroll').evaluate(el=>el.scrollTop=0);await p.waitForTimeout(230);
        await p.screenshot({path:path.join('预览',(width===390?'手机':'电脑')+'长图工坊示例.png'),animations:'disabled'});
      }
      await p.uncheck('#leaf-dated');await p.selectOption('#leaf-page','1');await ready();
      await p.click('[data-cover=canal]');await save(958);
      await act('close',null,'#modal');assert.equal(await p.textContent('.sf-caption h2'),'窗边的一盏茶');
      await f('next');await f('next');await f('next');
      assert.equal(await p.evaluate(()=>dayPlayer.frame.summary),true);
      await f('print');await ready();await act('close',null,'#modal');
      assert.equal(await p.evaluate(()=>dayPlayer.frame.summary),true);
      await act('close',null,'#modal');assert.equal(await p.evaluate(()=>JSON.stringify(data)),base);
      console.log(width+' print, private fields, 3 covers, 2 sheets, pixel-identical PNG, return to reader OK');
    }catch(e){
      console.log(width,await p.evaluate(()=>document.querySelector('dialog[open]')?.innerText.slice(-200)));throw e;
    }finally{await p.context().close()}
  }
};
