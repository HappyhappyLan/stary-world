'use strict';
// Local proof sheet for the bundled footprints. Never exports a user photo.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const dir=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge'});
 const errors=[];
 try{
   const ctx=await browser.newContext({offline:true,locale:'zh-CN',viewport:{width:1440,height:900},reducedMotion:'reduce'});
   const p=await ctx.newPage();
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request')});
   await p.goto(pathToFileURL(path.join(dir,'index.html')).href);
   await p.waitForSelector('.journal-page');
   const out=await p.evaluate(async()=>{
     await document.fonts.ready;
     const before=JSON.stringify(data),visits=CityFilm.ordered(),places=placesFor(visits);
     const cols=5,rows=Math.ceil(places.length/cols);
     const step=278,rise=186,W=step*cols+78,H=rise*rows+207;
     const canvas=document.createElement('canvas');
     canvas.width=W*1.6;canvas.height=H*1.6;
     const c=canvas.getContext('2d');c.scale(1.6,1.6);
     const paper='#fff1d7',honey='#ffc384',dim='#d1b7a6',ink='#1f191e';
     const serif='Georgia,"Songti SC",SimSun,serif',sans='"Microsoft YaHei","PingFang SC",sans-serif';
     const label=(v,x,y,f,colour,align='left')=>{c.fillStyle=colour;c.font=f;c.textAlign=align;c.fillText(v,x,y)};
     c.fillStyle=ink;c.fillRect(0,0,W,H);
     const perforation=y=>{
       c.fillStyle='#6e5547';
       for(let i=50;i<W-46;i+=16)c.fillRect(i,y,7,4);
     };
     c.fillStyle=honey;c.beginPath();
     c.moveTo(68,38);c.quadraticCurveTo(69,55,87,57);c.quadraticCurveTo(69,58,68,76);c.quadraticCurveTo(67,58,49,57);c.quadraticCurveTo(67,55,68,38);c.fill();
     label('Stary World',96,69,'bold 34px Georgia, serif',paper);
     label('城 市 胶 片',335,68,'27px '+serif,paper);
     label('风景插画   /   '+places.length+' 城',W-53,62,'18px '+sans,honey,'right');
     const first=visits[0].date,last=visits.at(-1).date;
     label(dateLabel(first,'number')+'     —     '+dateLabel(last,'number'),W-53,92,'18px Georgia,serif',dim,'right');
     for(let row=0;row<=rows;row++)perforation(121+rise*row);
     const all=new Set(),motifs=new Set(),signatures=new Set();
     const still=document.createElement('canvas');still.width=528;still.height=248;
     for(const [i,p] of places.entries()){
       const x=49+(i%cols)*step,y=141+Math.floor(i/cols)*rise;
       const profile=Panorama.profile(p,visits.find(v=>v.place===p.id).date);
       all.add(profile.key);motifs.add(profile.theme);
       Panorama.paint(still,'film','lake',264,124,false,true,profile);
       signatures.add(still.toDataURL('image/webp',.36));
       c.save();c.beginPath();c.roundRect(x,y,260,122,4);c.clip();c.drawImage(still,x,y,260,122);c.restore();
       label(pad(i+1),x+1,y+149,'14px Georgia,serif',honey);
       label(shortName(p.name),x+33,y+150,'18px '+sans,paper);
       label(dateLabel(visits.find(v=>v.place===p.id).date,'number'),x+259,y+149,'15px Georgia,serif',dim,'right');
     }
     label('STARY WORLD     /     1.6',50,H-34,'bold 14px Georgia,serif',honey);
     label('城市风景插画，按初次到访日期排列',W-51,H-34,'15px '+sans,dim,'right');
     return {src:canvas.toDataURL('image/png'),size:all.size,signatures:signatures.size,types:motifs.size,count:places.length,ok:JSON.stringify(data)===before};
   });
   assert.ok(out.ok&&out.size===55&&out.signatures===55&&out.count===55);
   assert.deepEqual(errors,[]);
   const folder=path.join(dir,'预览');fs.mkdirSync(folder,{recursive:true});
   fs.writeFileSync(path.join(folder,'55城风景胶片.png'),Buffer.from(out.src.split(',')[1],'base64'));
   console.log(out.size,'city illustrations /',out.types,'motifs /',out.signatures,'unique rendered views, no writes');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
