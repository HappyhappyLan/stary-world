'use strict';
// Capture the actual time control and star masks. All clicks and confirmation
// of the suggested route take place in disposable local browser storage only.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),sharp=require('sharp'),{chromium}=require('playwright');
const base=path.resolve(__dirname,'..'),out=path.join(base,'预览','江南四日时光回放.gif');
(async()=>{
 const frames=[],times=[],names=new Set(),errors=[];
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:1024,height:666},offline:true,reducedMotion:'no-preference',locale:'zh-CN'});
  const p=await ctx.newPage();
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')});
  await p.goto(pathToFileURL(path.join(base,'index.html')).href);
  await p.waitForSelector('.journal-page');
  const act=async (action,scope='')=>p.locator(scope+' [data-act="'+action+'"]:visible').first().click();
  await p.locator('#top-nav [data-id="trips"]').click();
  await act('trip','#panel');await act('tripEdit');await act('saveTrip');
  await p.waitForSelector('.travel-link',{state:'attached'});
  await act('rewind','#time-entry');
  await p.selectOption('#time-theme','ink');
  await p.waitForTimeout(330);
  assert.equal(await p.locator('.starmark').count(),5);
  await p.screenshot({animations:'allow'});
  const snap=async()=>{
    const t=performance.now();
    names.add(await p.innerText('.time-name strong'));
    const image=await p.screenshot({animations:'allow'});
    frames.push(image);times.push(t);
    const gap=t+104-performance.now();
    if(gap>1)await p.waitForTimeout(gap);
  };
  const segment=async ms=>{
    const first=performance.now();
    do{await snap()}while(performance.now()-first<ms);
  };
  await act('timePlay');await p.mouse.move(1,1);
  await segment(6880);
  assert.deepEqual([...names],['上海','苏州','嘉兴','杭州','绍兴']);
  assert.equal(await p.locator('.starmark').count(),5);
  for(const id of ['jade','film']){
    await p.selectOption('#time-theme',id);
    await p.waitForTimeout(110);
    await segment(1600);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
 const delay=times.map((now,i)=>Math.max(60,Math.min(780,Math.round(((times[i+1]||now+550)-now)/10)*10)));
 fs.mkdirSync(path.dirname(out),{recursive:true});
 await sharp(frames,{join:{animated:true}}).gif({loop:0,delay,effort:5,colours:256,dither:.42,interFrameMaxError:4}).toFile(out);
 const meta=await sharp(out).metadata();
 assert(meta.pages>=25);
 console.log('Confirmed 5 arrivals, 3 styles,',meta.pages,'frames,',meta.delay.reduce((a,b)=>a+b,0),'ms');
})().catch(e=>{console.error(e);process.exitCode=1});
