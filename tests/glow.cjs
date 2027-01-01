'use strict';
// Render the actual CSS animations at fixed instants. No network or persistent profile.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),sharp=require('sharp');
const base=path.resolve(__dirname,'..'),file=path.join(base,'预览','星光闪烁.gif');
(async()=>{
  const b=await chromium.launch({headless:true,channel:'msedge'});
  const frames=[],errors=[],N=72,dt=80;
  try{
    const ctx=await b.newContext({offline:true,locale:'zh-CN',viewport:{width:1336,height:800},reducedMotion:'no-preference'});
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(require('node:url').pathToFileURL(path.join(base,'index.html')).href);
    await p.waitForSelector('.journal-page',{timeout:9000});
    await p.mouse.move(1,1);await p.waitForTimeout(650);
    const size=await p.locator('#sky').boundingBox();
    const clip={x:0,y:0,width:Math.floor(size.width),height:Math.floor(size.height)};
    const n=await p.evaluate(()=>{
      const animations=document.getAnimations().filter(a=>['citySpark','starHalo','chosenLight','selectedRing','smallSpark'].includes(a.animationName));
      for(const a of animations){a.pause();a.currentTime=0}
      window.sampleSky=async ms=>{
        for(const a of animations)a.currentTime=ms;
        await new Promise(r=>requestAnimationFrame(r));
      };
      return animations.filter(a=>a.animationName==='citySpark').length;
    });
    assert.equal(n,54);console.log('Live city twinkles',n,clip);
    for(let i=0;i<N;i++){
      await p.evaluate(t=>window.sampleSky(t),dt*i);
      frames.push(await p.screenshot({clip,animations:'allow'}));
      if((i+1)%24===0)console.log('Frames',i+1);
    }
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
  fs.mkdirSync(path.dirname(file),{recursive:true});
  await sharp(frames,{join:{animated:true}}).gif({loop:0,delay:Array(N).fill(dt),effort:6,colours:256,dither:.57,interFrameMaxError:3}).toFile(file);
  const meta=await sharp(file).metadata();
  assert.equal(meta.pages,N);
  assert.deepEqual(meta.delay,Array(N).fill(dt));
  assert.equal(meta.loop,0);
  console.log('Twinkle recording length',meta.delay.reduce((a,b)=>a+b,0),'ms');
  const original=await sharp(frames[0]).removeAlpha().raw().toBuffer(),later=await sharp(frames[19]).removeAlpha().raw().toBuffer();
  let changed=0;
  for(let i=0;i<original.length;i+=3)if(Math.abs(original[i]-later[i])>22)changed++;
  assert.ok(changed>350);console.log('PNG samples differ at',changed,'strong red-channel changes, GIF pages',meta.pages,'bytes',fs.statSync(file).size);
})().catch(e=>{console.error(e);process.exitCode=1});
