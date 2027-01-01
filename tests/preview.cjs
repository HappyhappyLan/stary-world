'use strict';
// Optional. Re-create the product previews in a temporary offline browser.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const url=require('node:url').pathToFileURL(path.resolve('index.html')).href;
const output=path.resolve('预览');
fs.mkdirSync(output,{recursive:true});
(async()=>{
  const b=await chromium.launch({headless:true,channel:'msedge'});
  const failures=[];
  try{
    for(const [width,height] of [[1440,900],[390,844],[320,640],[820,750],[1366,768]]){
      const small=width<801,show=width===1440||width===390;
      const ctx=await b.newContext({viewport:{width,height},isMobile:small,hasTouch:small,offline:true,locale:'zh-CN',acceptDownloads:true});
      const p=await ctx.newPage();p.setDefaultTimeout(4800);
      p.on('pageerror',e=>{console.error(e.message);failures.push(e.message)});
      p.on('request',req=>{if(/^https?:/.test(req.url()))failures.push('External request')});
      const act=async(name,id=null,scope='')=>{
        const selector=(scope?scope+' ':'')+'[data-act="'+name+'"]'+(id!==null?'[data-id="'+id+'"]':'')+':visible';
        await p.locator(selector).first().click();
        await p.waitForTimeout(145);
      };
      const snap=async name=>{
        await p.mouse.move(1,1);await p.waitForTimeout(360);
        if(name)await p.screenshot({path:path.join(output,name+'.png'),animations:'disabled'});
      };
      await p.goto(url);await p.locator('#splash').waitFor({state:'hidden'});
      await snap(show?(small?'手机首页':'电脑首页'):'');
      const stats=await p.evaluate(()=>{
        const stars=Array.from(document.querySelectorAll('.starmark'));
        const rects=stars.map(x=>x.getBoundingClientRect());
        const gap=Math.min(...rects.flatMap((a,i)=>rects.slice(i+1).map(b=>Math.hypot(b.x-a.x,b.y-a.y))));
        const p=document.querySelector('#panel');
        const misses=rects.map((r,i)=>document.elementFromPoint(r.x+17,r.y+17)?.closest('.starmark')!==stars[i]?stars[i].title:null).filter(Boolean);
        return {count:stars.length,labels:document.querySelectorAll('.map-name').length,gap:gap.toFixed(1),misses,selected:document.querySelector('.selected .map-name')?.textContent,overflow:p.scrollWidth-p.clientWidth};
      });
      console.log(width,JSON.stringify(stats));
      if(show){
        await act('toggleMode','atlas');await snap(small?'手机地图':'地理地图');
        await act('toggleMode','stars');await act('ribbonStop',null,'.ribbon-stops');
        const hz=await p.evaluate("findTrip(ui.tripId).stops.find(id=>shortName(place(visit(id).place).name)==='杭州')");
        await p.evaluate(id=>showStop(id),hz);
        await snap(small?'手机逐站补记':'江南四日');
        await act('trip');await act('tripEdit');await act('saveTrip');await act('toastClose');
        await p.evaluate(id=>showStop(id),hz);
        await snap(small?'手机旅行星座':'江南四日-连线示例');
        const saving=p.waitForEvent('download');await act('wallpaper');const dl=await saving;
        await dl.saveAs(path.join(output,small?'手机壁纸示例.png':'电脑壁纸示例.png'));
        await act('nav','map');await act('search');await p.fill('#city-query','2024 杭州');
        if(small)await snap('组合搜索');
        await p.fill('#city-query','泰安');await act('chooseSaved');if(!small)await snap('城市手记');
        await act('add');await p.fill('#city-query','京都');if(small)await snap('随手点亮');
      }
      await ctx.close();
    }
    assert.deepEqual(failures,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
