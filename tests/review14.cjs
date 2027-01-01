'use strict';
// Rebuild only the named v1.6 screenshots in isolated, offline browser storage.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const url=pathToFileURL(path.resolve('index.html')).href;
const dir=path.resolve('预览');
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 const errors=[];
 try{
   for(const [w,h,prefix] of [[1440,900,'电脑'],[390,844,'手机']]){
    const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,offline:true,hasTouch:w<800,isMobile:w<800,locale:'zh-CN'});
    const p=await ctx.newPage();
    p.setDefaultTimeout(6000);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,220))});
    await p.goto(url);
    await p.locator('#splash').waitFor({state:'hidden'});
    const act=async (action,id=null,scope='')=>{
      await p.locator(scope+' [data-act="'+action+'"]'+(id===null?'':'[data-id="'+id+'"]')+':visible').first().click();
      await p.waitForTimeout(110);
    };
    const shot=async label=>{
      await p.mouse.move(0,0);await p.waitForTimeout(295);
      const out=path.join(dir,prefix+label+'.png');
      await p.screenshot({path:out,animations:'disabled'});
      console.log(prefix+label,await p.locator('.starmark').count());
    };
    const style=async id=>{await act('layers',null,'#mast');await act('theme',id,'#modal');await act('close',null,'#modal')};
    const seek=async n=>{
      await p.locator('#time-slider').evaluate((r,n)=>{r.value=String(n);r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))},n);
      await p.waitForTimeout(140);
    };
    const before=await p.evaluate(()=>JSON.stringify(data));
    await shot('首页');
    await act('cityFilm',null,'#panel .day-links');
    await shot('城市胶片');await act('filmEdit');
    await shot('选封面');
    // Demonstrate a device upload with the app's own tea artwork. No real
    // photo is copied into previews and the pending selection is cancelled.
    const demo=await p.evaluate(async()=>{
      const img=await Vault.decode(DayArt.scene('tea'));
      const cv=document.createElement('canvas');cv.width=1470;cv.height=594;
      cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
      return cv.toDataURL('image/png').split(',')[1];
    });
    await p.setInputFiles('#cf-upload',{name:'茶盏演示图.png',mimeType:'image/png',buffer:Buffer.from(demo,'base64')});
    await p.waitForSelector('#cf-hero[data-kind=photo]');
    await p.waitForFunction(()=>!document.querySelector('[data-act=filmApply]').disabled);
    await p.locator('#cf-zoom').evaluate(n=>{n.value='1.53';n.dispatchEvent(new Event('input',{bubbles:true}))});
    // Bring the teacup into the frame, including on a phone in portrait.
    const bounds=await p.locator('#cf-hero').boundingBox();
    const tx=bounds.x+bounds.width*.80,ty=bounds.y+bounds.height*.64;
    const dx=(bounds.height*1470/594*1.53-bounds.width)*(w<800?.34:.29);
    await p.mouse.move(tx,ty);await p.mouse.down();
    await p.mouse.move(tx-dx,ty-bounds.height*.29,{steps:6});await p.mouse.up();
    await shot('封面取景示例');await act('filmCancel');
    await act('filmGrid');await shot('全部胶片');
    await act('close',null,'#modal');
    await act('layers',null,'#mast');await shot('更换主题');await act('close',null,'#modal');
    await act('writeQueue',null,'#global-search');await shot('连续补记');
    await act('queueSkip');await act('queueClose');
    await act('rewind',null,'#time-entry');await seek(31);
    await shot('时光拖杆');await act('timeClose');
    await style('film');await shot('暮色胶片');
    await act('rewind',null,'#time-entry');
    await p.selectOption('#time-scope','year:2024');
    const index=await p.evaluate(()=>chronologicalRows(byYear('2024')).findIndex(v=>shortName(place(v.place).name)==='杭州'));
    await seek(index);await shot('胶片回看');
    await p.selectOption('#time-theme','ink');await shot('墨蓝回看');
    await act('timeClose');await shot('墨蓝极简');
    assert.equal(await p.evaluate(()=>JSON.stringify(data)),before);
    await style('jade');await act('nav','trips',w>800?'#top-nav':'#dock');
    await act('trip',null,'#panel');
    await act('tripEdit');await act('saveTrip');
    await p.waitForSelector('.travel-link',{state:'attached'});
    await act('rewind',null,'#time-entry');
    await seek(3);await shot('青瓷旅程');
    await p.selectOption('#time-theme','ink');await shot('逐站点亮');
    await p.selectOption('#time-theme','film');await shot('江南胶片');
    await ctx.close();
   }
   assert.deepEqual(errors,[]);
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
