'use strict';
// Capture the live application on a phone-sized viewport. The two preview
// destinations are fixed only in this disposable test, never in the app.
const {chromium}=require('playwright'),sharp=require('sharp'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const base=path.resolve(__dirname,'..'),out=path.join(base,'预览','手机随机降落.gif');
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  const frames=[],times=[],errors=[];
  try{
    const ctx=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},locale:'zh-CN',offline:true,reducedMotion:'no-preference'});
    const p=await ctx.newPage();p.setDefaultTimeout(11000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('External request')});
    await p.goto(pathToFileURL(path.join(base,'index.html')).href);
    await p.waitForSelector('.journal-page');await p.waitForTimeout(550);
    assert.equal(await p.innerText('.name-line h1'),'杭州');
    const cities=['西安','重庆'];
    await p.evaluate(cities=>{
      const pool=pastVisits(data.visits);
      const ids=cities.map(name=>pool.find(v=>shortName(place(v.place).name)===name&&!v.photos.length)?.place);
      if(ids.some(id=>!id))throw new Error('Demo cities must have a past, photo-free visit');
      wanderKey=pool.map(v=>v.id).sort().join('|');wanderBag=ids.reverse();
    },cities);
    async function sample(ms){
      const start=performance.now(),first=frames.length;
      do{
        const t=performance.now();
        const frame=await p.screenshot({animations:'allow',type:'png'});
        frames.push(frame);times.push(t);
        const remaining=t+77-performance.now();
        if(remaining>1)await p.waitForTimeout(remaining);
      }while(performance.now()-start<ms);
      console.log('Live capture',frames.length-first,'frames in',Math.round(performance.now()-start),'ms');
    }
    // Warm up the encoder before starting the animation timeline.
    await p.screenshot({animations:'allow'});
    await sample(1950);
    for(const [i,city] of cities.entries()){
      const target=i===0?'#mast .roam-chip':'.roam-strip [data-act="wander"]';
      await p.locator(target).tap();
      await sample(2720);
      assert.equal(await p.innerText('.name-line h1'),city);
      assert.equal(await p.locator('#flight path').count(),1);
      const point=await p.locator('#map .starmark.selected').boundingBox();
      const sky=await p.locator('#sky').boundingBox();
      assert.ok(point.x>0&&point.x+point.width<=sky.width&&point.y>28&&point.y+point.height<sky.height);
      console.log('Arrived',city,'scene',await p.locator('#sky').getAttribute('data-scene'));
    }
    assert.deepEqual(errors,[]);await ctx.close();
  }finally{await browser.close()}
  assert.ok(frames.length>25);
  const delay=times.map((t,i)=>i===times.length-1?700:Math.min(310,Math.max(40,Math.round((times[i+1]-t)/10)*10)));
  fs.mkdirSync(path.dirname(out),{recursive:true});
  await sharp(frames,{join:{animated:true}}).gif({loop:0,delay,dither:.45,effort:5,colours:256,interFrameMaxError:3}).toFile(out);
  const meta=await sharp(out,{animated:true}).metadata();
  assert.equal(meta.pages,frames.length);assert.equal(meta.width,390);assert.equal(meta.pageHeight??meta.height/meta.pages,844);
  console.log('Mobile live demo',meta.pages,'frames',delay.reduce((a,b)=>a+b,0),'ms',fs.statSync(out).size,'bytes');
})().catch(e=>{console.error(e);process.exitCode=1});
