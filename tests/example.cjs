'use strict';
// This is the portable sample. It must load offline without reading a journal.
const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
process.chdir(path.resolve(__dirname,'..'));
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  const errors=[];
  try {
    for(const [width,height] of [[1440,900],[390,844],[320,568],[768,820]]){
      const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<800,isMobile:width<800,
        locale:'zh-CN',offline:true,reducedMotion:width===320?'reduce':'no-preference'});
      try {
        await ctx.route(/^https?:/,r=>{errors.push('Network request');return r.abort()});
        const p=await ctx.newPage();
        p.setDefaultTimeout(8500);
        p.on('pageerror',e=>errors.push(e.stack));
        await p.goto(pathToFileURL(path.resolve('体验江南一日.html')).href);
        const click=a=>p.locator('[data-folio="'+a+'"]:visible').first().click();
        const title=()=>p.innerText('.sf-caption h2');
        const count=()=>p.locator('.sf-slide').count();
        async function fit(){
          await p.waitForFunction(()=>Array.from(document.images).every(e=>e.complete&&e.naturalWidth>0));
          const overflow=await p.evaluate(()=>Array.from(document.querySelectorAll('html,body,main,header,#practice,.sf-paper,.sf-heading,.sf-film,.sf-controls,.sf-note-edit,.sf-answer,.sf-sort'))
            .filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth-e.clientWidth]));
          assert.deepEqual(overflow,[],width+' '+JSON.stringify(overflow));
        }
        assert.equal(await title(),'断桥');assert.equal(await count(),3);await fit();
        if(width>=390&&width!==768){
          await p.waitForTimeout(500);
          await p.screenshot({path:path.join('预览',(width===390?'手机':'电脑')+'独立体验.png'),animations:'disabled',fullPage:true});
          if(width===1440)await p.locator('#practice').screenshot({path:'预览/江南一日体验.png',animations:'disabled'});
        }
        await click('hz');assert.equal(await title(),'窗边的一盏茶');assert.equal(await count(),4);
        assert.match(await p.innerText('.sf-where'),/15:32.*杭州/);await fit();
        if(width===1440||width===390){
          const dl=p.waitForEvent('download');await p.click('#save-demo');
          const file=await dl,bin=require('node:fs').readFileSync(await file.path());
          assert.equal(bin.readUInt32BE(16),1080);assert.equal(bin.readUInt32BE(20),1677);
          assert.ok(bin.length>150000);
          if(width===1440)require('node:fs').writeFileSync('预览/江南一日手账长图.png',bin);
        }
        await click('write');await p.fill('.sf-note-edit input','改写窗边的回忆 <a> & 照片');
        await fit();await p.keyboard.press('Enter');
        assert.match(await p.innerText('.sf-sentence'),/改写窗边的回忆 <a> & 照片/);
        assert.equal(await p.locator('.sf-sentence a').count(),0);
        await click('undo');await click('later');await fit();assert.equal(await count(),3);
        await click('undo');await click('jx');assert.match(await p.innerText('.sf-where'),/嘉兴/);
        await click('play');assert.equal(await p.getAttribute('.sf-play','aria-pressed'),'true');
        await click('play');assert.equal(await p.getAttribute('.sf-play','aria-pressed'),'false');
        await p.keyboard.press('ArrowRight');assert.equal(await title(),'苏堤');
        await p.reload();assert.equal(await title(),'断桥');assert.equal(await count(),3);
        await click('hz');assert.doesNotMatch(await p.innerText('.sf-sentence'),/改写/);
        assert.equal(await p.evaluate(async()=>localStorage.length+sessionStorage.length+(await indexedDB.databases()).length),0);
        assert.deepEqual(errors,[]);console.log(width+' px offline example, artwork, edit, reset, empty storage OK');
      }finally{await ctx.close()}
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
