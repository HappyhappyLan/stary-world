'use strict';
// Optional integration tests. Playwright and Edge only, no installed profile or network.
const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const folder=path.join(__dirname,'browser');
process.chdir(path.resolve(__dirname,'..'));
const base=pathToFileURL(path.resolve('index.html')).href;
const errors=[];
(async()=>{
  const browser=await chromium.launch({headless:true,channel:'msedge'});
  try{
    async function page(w=1440,h=900,opts={}){
      const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:w<=800,hasTouch:w<=800,locale:'zh-CN',offline:true,acceptDownloads:true,...opts});
      await ctx.route(/^https?:/,r=>{errors.push('Remote request '+r.request().url());return r.abort()});
      const p=await ctx.newPage();
      p.setDefaultTimeout(8000);
      p.on('pageerror',e=>errors.push(e.stack));
      await p.goto(base,{waitUntil:'domcontentloaded'});
      try{await p.locator('#splash').waitFor({state:'hidden',timeout:15000})}
      catch(e){
        console.error('Startup failed at',w,h,await p.locator('#splash').innerText(),errors.slice(-2));
        throw e;
      }
      await p.waitForTimeout(300);
      return p;
    }
    // Do not leave additional copies of personal photos on disk.
    async function shot(p,label){
      await p.waitForTimeout(180);
      const image=await p.screenshot({animations:'disabled'});
      assert.ok(image.length>2000,label);
    }
    async function doAct(p,act,id=null,scope=''){
      const locator=(scope?scope+' ':'')+'[data-act="'+act+'"]'+(id!==null?'[data-id="'+id+'"]':'')+':visible';
      // Older editions show a flat profile. Open the appropriate drawer in v1.5.
      if(!await p.locator(locator).count()){
        const drawer=p.locator('.me-group:not([open])').filter({has:p.locator('[data-act="'+act+'"]'+(id!==null?'[data-id="'+id+'"]':''))}).first();
        if(await drawer.count())await drawer.locator('summary').click();
      }
      await p.locator(locator).first().click();
      await p.waitForTimeout(120);
    }
    await require('./browser/suite.cjs')({browser,page,shot,doAct,assert,errors,base,folder,path,fs});
    assert.deepEqual(errors,[]);
    console.log('全部浏览器测试通过。');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
