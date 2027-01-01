'use strict';
// A single printable sheet shares the reader's artwork. Only visible fields
// are handed to the renderer. No journal, device or location APIs are used.
const DayPage=(()=>{
  const limit=5;
  const small='"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  const serif='Georgia,"Songti SC","STSong","SimSun",serif';
  const ink='#153648',sea='#406b68',foil='#a57c42',paper='#faf7ee',light='#fff4d6';
  const neat=text=>String(text||'').replace(/\s+/g,' ').trim();
  const num=n=>String(n).padStart(2,'0');
  const pageCount=frames=>Math.max(1,Math.ceil(frames.length/limit));
  function period(time){
    const hour=Number(time.slice(0,2));
    return hour<5?'凌晨':hour<8?'清晨':hour<11?'上午':hour<13?'中午':hour<16?'午后':hour<18?'下午':hour<21?'晚间':'夜里';
  }
  function layout(frames,opts){
    const pages=pageCount(frames),index=Math.min(pages-1,Math.max(0,opts.index||0));
    const start=index*limit;
    return {title:neat(opts.title)||'这一天',date:opts.date||'',cover:opts.cover||'lake',
      pages,index,total:frames.length,cities:new Set(frames.map(f=>f.city)).size,
      items:frames.slice(start,start+limit).map((f,i)=>{
        const photo=!!(opts.photos&&f.src);
        // Differentiate several entries from one city without exposing
        // a private place name or inventing a time for an untimed entry.
        const named=!!(opts.words&&f.title&&neat(f.title)!==f.city);
        const repeated=frames.some(other=>other!==f&&other.city===f.city);
        const part=repeated&&!named&&(opts.time&&f.time?period(f.time):f.summary?'手记':'');
        const title=named?neat(f.title):part?f.city+' · '+part:f.city;
        return {number:num(start+i+1),city:f.city,showCity:named,time:opts.time?f.time:'',
          title,
          note:opts.words?neat(f.text):'',
          illustration:!photo,source:photo?f.src:DayArt.scene(f.kind||'lake',!!f.shore),
          shore:photo?'':f.shore||''};
      })};
  }
  async function draw(model){
    const c=document.createElement('canvas'),W=1080;
    const single=model.items.length===1;
    const row=single?385:276,top=435;
    const H=top+row*model.items.length+138;
    c.width=W;c.height=H;
    const ctx=c.getContext('2d',{alpha:false});
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const load=async src=>{const img=new Image();img.src=src;await img.decode();return img};
    const cover=await load(DayArt.scene(model.cover));
    const line=(x,y,u,v,color,width=1.5)=>{
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
      ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    };
    const dot=(x,y,r,color)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    };
    function star(x,y,r,color){
      ctx.save();ctx.translate(x,y);ctx.scale(r,r);ctx.fillStyle=color;
      ctx.beginPath();ctx.moveTo(0,-1);ctx.quadraticCurveTo(.11,-.14,1,0);
      ctx.quadraticCurveTo(.11,.14,0,1);ctx.quadraticCurveTo(-.11,.14,-1,0);
      ctx.quadraticCurveTo(-.11,-.14,0,-1);ctx.fill();ctx.restore();
    }
    // Wrap on character boundaries, including Unicode code points.
    function label(value,x,y,size,color,width,font=small,weight=400,maxLines=1){
      if(!value)return;
      ctx.fillStyle=color;ctx.textBaseline='middle';
      ctx.font=weight+' '+size+'px '+font;
      const run=Array.from(neat(value));
      let start=0;
      for(let l=0;l<maxLines&&start<run.length;l++){
        let s='';
        while(start<run.length&&ctx.measureText(s+run[start]).width<width)s+=run[start++];
        if(l===maxLines-1&&start<run.length){
          let a=Array.from(s);
          while(a.length&&ctx.measureText(a.join('')+'…').width>width)a.pop();
          s=a.join('')+'…';
        }
        ctx.fillText(s.trim(),x,y+l*size*1.52,width);
      }
    }
    const fit=(img,x,y,w,h,focus=.5)=>{
      const iw=img.naturalWidth,ih=img.naturalHeight,m=Math.max(w/iw,h/ih);
      ctx.drawImage(img,Math.max(0,iw-w/m)*focus,Math.max(0,ih-h/m)/2,w/m,h/m,x,y,w,h);
    };
    ctx.fillStyle=paper;ctx.fillRect(0,0,W,H);
    fit(cover,0,0,W,408);
    const veil=ctx.createLinearGradient(0,0,780,100);
    veil.addColorStop(0,'#07172bd6');veil.addColorStop(.33,'#0b1f34a6');veil.addColorStop(1,'#0c233000');
    ctx.fillStyle=veil;ctx.fillRect(0,0,W,408);
    star(78,70,19,'#ffdc9d');star(96,54,7,'#fff7e1');
    label('Stary World',113,71,35,light,277,serif,600);
    line(329,55,329,87,'#ffedbe99');
    label('旅 行 手 账',353,73,23,light,290,small);
    const length=Array.from(model.title).length;
    label(model.title,57,length>10?201:221,length>10?49:length>6?63:84,'#fffaec',563,serif,500,2);
    label([model.date,model.cities+' 城',model.total+' 个片段'].filter(Boolean).join('   ·   '),62,344,27,light,804);
    line(0,408,W,408,'#af894b',4);
    const end=top+model.items.length*row;
    const pinY=i=>top+i*row+row/2-(model.items[i].note?77:43);
    if(!single)line(69,pinY(0),69,pinY(model.items.length-1),'#d5c4a0',2);
    for(let i=0;i<model.items.length;i++){
      const f=model.items[i],base=top+i*row,cy=base+row/2;
      const iw=single?422:334,ih=single?277:194,ix=W-68-iw,iy=cy-ih/2;
      const x=111,max=ix-x-43;
      const fy=cy-(f.note?77:43);
      if(i>0)line(108,base,W-58,base,'#dfd9ca');
      dot(69,fy,18,paper);star(69,fy,15,foil);
      const above=[f.time||f.number,f.showCity?f.city:''].filter(Boolean).join('   ·   ');
      label(above,x,fy,26,sea,max,small,500);
      label(f.title,x,fy+59,45,ink,max,serif,600);
      if(f.note)label(f.note,x,fy+124,28,'#445960',max,small,400,single?3:2);
      ctx.fillStyle='#e2d8c8';ctx.fillRect(ix-9,iy-7,iw+18,ih+18);
      ctx.fillStyle='#fffdf7';ctx.fillRect(ix-8,iy-8,iw+16,ih+16);
      const image=await load(f.source);
      fit(image,ix,iy,iw,ih,f.illustration?.88:.5);
      if(f.shore){
        const shore=await load(f.shore);
        const sh=iw*shore.naturalHeight/shore.naturalWidth;
        ctx.drawImage(shore,ix,iy+ih-Math.min(sh,ih),iw,Math.min(sh,ih));
      }
    }
    line(58,end+10,W-58,end+10,'#dcd4c2',2);
    const fy=end+73;
    label('S T A R Y   W O R L D',60,fy,21,sea,344,serif,600);
    star(W/2,fy,17,foil);line(429,fy,503,fy,'#b9a073');line(577,fy,651,fy,'#b9a073');
    const foot=model.pages>1?num(model.index+1)+'    /    '+num(model.pages):'这 一 天';
    ctx.textAlign='right';label(foot,W-60,fy,24,sea,338,serif,600);
    return c;
  }
  return {pageCount,layout,draw};
})();
