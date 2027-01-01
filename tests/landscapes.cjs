'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
process.chdir(path.resolve(__dirname,'..'));
const output=path.resolve('预览');
const base=pathToFileURL(path.resolve('index.html')).href;
(async()=>{
  const b=await chromium.launch({headless:true,channel:'msedge'});
  try{
    const ctx=await b.newContext({offline:true,locale:'zh-CN',viewport:{width:1440,height:900}});
    const p=await ctx.newPage();const errors=[];
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7800);
    await p.goto(base);await p.waitForSelector('.journal-page');
    const series=[['杭州','lake'],['大连','sea'],['重庆','hill'],['西安','wall'],['上海','city'],['呼和浩特','field']];
    const art=[];
    for(const [city,id] of series){
      await p.locator('#global-search button').click();
      await p.fill('#city-query',city);
      await p.locator('#modal [data-act=chooseSaved]').first().click();
      assert.equal(await p.innerText('.name-line h1'),city);
      await p.waitForFunction(()=>document.querySelector('#shore').complete&&document.querySelector('#shore').naturalWidth>0);
      assert.equal(await p.locator('#sky').getAttribute('data-scene'),id);
      if(city==='大连'||city==='重庆'){
        await p.waitForTimeout(690);
        await p.screenshot({path:path.join(output,city+'手账.png'),animations:'disabled'});
      }
      const piece=await p.evaluate(async city=>{
        const key=document.querySelector('#sky').dataset.scene;
        const c=await drawWallpaper(mapPlaces(),false);
        return {city,scene:Scenery.names[key],uri:c.toDataURL('image/png')};
      },city);
      assert.ok(piece.uri.length>10000);art.push(piece);console.log(city,piece.scene);
    }

    // Use the six real exported wallpaper canvases as an illustrated preview.
    const gallery=await p.evaluate(async list=>{
      const c=document.createElement('canvas');c.width=1944;c.height=1032;
      const g=c.getContext('2d'),serif='Georgia,"Songti SC",SimSun,serif',sans='"Segoe UI","Microsoft YaHei",sans-serif';
      g.fillStyle='#faf8f2';g.fillRect(0,0,c.width,c.height);
      const ink='#183744',sub='#496963';
      const words=(s,x,y,size,color=ink,weight=500,font=sans,align='left')=>{
        g.font=weight+' '+size+'px '+font;g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y);
      };
      g.save();g.translate(72,72);g.fillStyle='#b98543';
      g.beginPath();g.moveTo(0,-30);g.quadraticCurveTo(3,-3,24,0);g.quadraticCurveTo(3,3,0,29);g.quadraticCurveTo(-3,3,-24,0);g.quadraticCurveTo(-3,-3,0,-30);g.fill();g.restore();
      words('每个地方，都有自己的夜晚',115,88,46,ink,600,serif);
      words('Stary World  /  1.3',1896,85,35,sub,500,serif,'right');
      for(const [i,a] of list.entries()){
        const x=48+(i%3)*624,y=140+Math.floor(i/3)*432;
        const picture=await Vault.decode(a.uri);
        g.save();g.beginPath();g.roundRect(x,y,600,338,19);g.clip();g.drawImage(picture,x,y,600,338);g.restore();
        words(a.city,x+6,y+389,34,ink,600,serif);
        words(a.scene,x+594,y+388,25,sub,500,sans,'right');
      }
      return c.toDataURL('image/png').split(',')[1];
    },art);
    fs.writeFileSync(path.join(output,'六城夜景.png'),Buffer.from(gallery,'base64'));
    assert.deepEqual(errors,[]);await ctx.close();
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
