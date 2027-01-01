'use strict';
// Create the printable sample directly from the product's unmodified initial book.
module.exports=async({page,doAct,assert,path,fs})=>{
 const p=await page(1440,900,{reducedMotion:'reduce'}),act=(a,id=null,scope='')=>doAct(p,a,id,scope);
 try{
   const before=await p.evaluate(()=>JSON.stringify(data));
   await act('nav','profile');await act('passport',null,'#panel');
   const download=p.waitForEvent('download',{timeout:45000});await act('ppPdf');
   const dir=path.resolve('output','pdf');fs.mkdirSync(dir,{recursive:true});
   const pdf=path.join(dir,'旅行护照-55城.pdf');await (await download).saveAs(pdf);
   assert.ok(fs.statSync(pdf).size>500000);
   await act('close',null,'#modal');
   const art=await p.evaluate(()=>{
     const out=document.createElement('canvas');out.width=1840;out.height=1330;
     const g=out.getContext('2d');g.scale(2,2);
     g.fillStyle='#f9f4e7';g.fillRect(0,0,920,665);
     g.fillStyle='#144b46';g.font='32px Georgia, SimSun, serif';g.fillText('杭州  ·  四季风景',38,67);
     g.font='13px Georgia';g.fillStyle='#996047';g.fillText('S T A R Y    W O R L D    /    1 . 6',673,65);
     const p=allVisited().find(p=>shortName(p.name)==='杭州'),c=document.createElement('canvas');
     c.width=820;c.height=410;
     for(let k=0;k<4;k++){
       const profile=Panorama.profile(p,'2026-S'+(k+1));
       Panorama.paint(c,'film','lake',410,205,false,true,profile);
       const x=38+434*(k%2),y=100+270*Math.floor(k/2);
       g.drawImage(c,x,y,410,205);
       g.fillStyle='#144b46';g.font='19px SimSun';g.fillText(['春  ·  枝头花开','夏  ·  湖面荷香','秋  ·  林间金叶','冬  ·  雪落远山'][k],x,y+235);
       g.fillStyle='#996047';g.font='13px Georgia';g.fillText(['SPRING','SUMMER','AUTUMN','WINTER'][k],x+345,y+234);
     }
     g.font='12px Microsoft YaHei';g.fillStyle='#5e706b';g.fillText('同一城市的季节插画示例，仅供预览。',38,642);
     return out.toDataURL().split(',')[1];
   });
   fs.writeFileSync(path.resolve('预览','杭州四季.png'),Buffer.from(art,'base64'));
   assert.equal(await p.evaluate(()=>JSON.stringify(data)),before);
   console.log('55 city PDF sample exported by the app. Four seasons proof with no added visits.');
 }finally{await p.context().close()}
};
