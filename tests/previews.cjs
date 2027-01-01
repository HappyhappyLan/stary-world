'use strict';
// Optional preview checks. Validate exported images and their playback timing.
const {readFileSync,readdirSync,existsSync}=require('node:fs'),path=require('node:path');
const sharp=require('sharp'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'预览');
(async()=>{
  const manual=['使用说明.md','项目交接.md'].map(name=>readFileSync(path.join(root,name),'utf8')).join('\n');
  const links=Array.from(manual.matchAll(/\]\(([^)]+)\)/g),m=>m[1].replace(/^<(.+)>$/,'$1')).filter(l=>!l.startsWith('https://'));
  for(const link of links)assert.ok(existsSync(path.join(root,link)),'Missing '+link);
  const files=readdirSync(folder).filter(name=>/\.(png|gif)$/i.test(name));
  for(const name of files){
    const src=path.join(folder,name),meta=await sharp(src,{animated:true}).metadata();
    assert.ok(meta.width>250&&meta.height>250,name);
    if(meta.format!=='gif')continue;
    assert.ok(meta.pages>=25&&meta.pages===meta.delay.length,name);
    assert.equal(meta.loop,0,name);assert.ok(meta.delay.every(ms=>ms>=30&&ms<=800),name);
    const duration=meta.delay.reduce((a,b)=>a+b,0);
    assert.ok(duration>4000&&duration<16000,name);
    if(name==='星光闪烁.gif')assert.deepEqual(meta.delay,Array(72).fill(80));
    const sample=page=>sharp(src,{page}).removeAlpha().raw().toBuffer();
    const first=await sample(0),second=await sample(Math.floor(meta.pages/3));
    assert.ok(!first.equals(second),'Static GIF '+name);
    console.log(name,meta.width+'x'+meta.pageHeight,meta.pages+' frames',duration+'ms');
  }
  console.log('Validated',files.length,'images and',links.length,'local guide links');
})().catch(e=>{console.error(e);process.exitCode=1});
