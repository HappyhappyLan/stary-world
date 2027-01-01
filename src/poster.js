'use strict';
// Rendering the preview and exporting use the same high-resolution canvas.
async function drawPoster(model){
  const {title,sub,words,placeList,route,photos,stats,theme,ratio,author,coordinate}=model;
  const c=document.createElement('canvas'),W=1080,H=ratio==='tall'?1920:1440;
  c.width=W;c.height=H;
  const ctx=c.getContext('2d',{alpha:false});
  const serif='Georgia,"Songti SC","STSong","SimSun",serif';
  const sans='"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';
  const white='#fbf7e8',gold='#ffdc9b',dark='#17384b',jade='#466762',ash='#63787a';
  const night=theme==='star';
  const shore=await Vault.decode(Scenery.image(Scenery.choose(route[0]||placeList[0])));
  const artH=H*.265;
  const radial=(x,y,r,color)=>{
    const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  };
  const rect=(x,y,w,h,paint,r=0)=>{
    ctx.fillStyle=paint;
    if(!r){ctx.fillRect(x,y,w,h);return}
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
  };
  const circle=(x,y,r,fill,line=0)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    if(line){ctx.lineWidth=line;ctx.strokeStyle=fill;ctx.stroke()}else{ctx.fillStyle=fill;ctx.fill()}
  };
  const rule=(x,y,w,fill)=>rect(x,y,w,1.5,fill);
  function write(text,x,y,size,ink,align='left',face=sans,weight=400,max=930){
    ctx.save();ctx.fillStyle=ink;ctx.textAlign=align;ctx.textBaseline='middle';
    text=String(text).replace(/\s+/g,' ').trim();
    const font=px=>{ctx.font=weight+' '+px+'px '+face};
    let n=size;font(size);
    while(n>size*.68&&ctx.measureText(text).width>max){n-=2;font(n)}
    if(ctx.measureText(text).width>max){
      const chars=Array.from(text);
      while(chars.length>1&&ctx.measureText(chars.join('')+'…').width>max)chars.pop();
      text=chars.join('')+'…';
    }
    ctx.fillText(text,x,y,max);ctx.restore();
  }
  function sparkle(x,y,s,fill){
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle=fill;
    ctx.beginPath();ctx.moveTo(0,-1);ctx.quadraticCurveTo(.1,-.12,1,0);
    ctx.quadraticCurveTo(.1,.12,0,1);ctx.quadraticCurveTo(-.1,.12,-1,0);
    ctx.quadraticCurveTo(-.1,-.12,0,-1);ctx.fill();ctx.restore();
  }
  function nightSky(x,y,w,height,withMoon){
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,height);ctx.clip();
    const grad=ctx.createLinearGradient(0,y,0,y+height);
    ['#09162b','#102a43','#20445d','#72909d','#1a3c52'].forEach((s,i)=>grad.addColorStop([0,.37,.69,.87,1][i],s));
    rect(x,y,w,height,grad);radial(x+w*.25,y+height*.91,w*.62,'#e6ae8144');
    let seed=1042;
    const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
    for(let i=0;i<450;i++){
      const ax=x+rand()*w,ay=y+rand()*height;
      circle(ax,ay,.42+Math.pow(rand(),3)*1.65,'rgba(255,249,226,'+(.17+rand()*.62)+')');
    }
    if(withMoon){
      const mx=x+w*.165,my=y+height*(height>1000?.318:.26);
      radial(mx,my,145,'#f2d8a458');circle(mx,my,35,'#ffebbd');circle(mx,my,50,'#fbe2a92f',1.5);
      const glow=ctx.createLinearGradient(mx-98,0,mx+98,0);
      glow.addColorStop(0,'transparent');glow.addColorStop(.48,'#8092a3dc');glow.addColorStop(1,'transparent');
      rect(mx-98,my+20,196,5,glow);
    }
    ctx.restore();
  }
  function constellation(x,y,w,height){
    const pts=placeList;
    if(!pts.length)return;
    const phi=pts.reduce((n,p)=>n+p.lat,0)/pts.length;
    const xs=pts.map(p=>p.lng*Math.max(.35,Math.cos(phi*Math.PI/180))),ys=pts.map(p=>p.lat);
    const lo=Math.min(...xs),hi=Math.max(...xs),bot=Math.min(...ys),top=Math.max(...ys);
    const m=Math.min((w-164)/Math.max(.01,hi-lo),(height-92)/Math.max(.01,top-bot));
    const screen=new Map();
    pts.forEach((p,i)=>screen.set(p.id,{x:x+w/2+(xs[i]-(lo+hi)/2)*m,y:y+height/2-(ys[i]-(top+bot)/2)*m}));
    const grouped=model.scope==='companion'&&route.length>=2&&route.length<=8;
    if(grouped){
      const side=w*Math.max(.084,.41/route.length);
      for(const pt of stationLayout(route,{left:x+side,right:x+w-side,top:y+50,bottom:y+height-45}))screen.set(pt.p.id,pt);
    }
    if(route.length>1){
      ctx.save();ctx.strokeStyle='#ffdea1d9';ctx.lineWidth=3;ctx.setLineDash([5,11]);ctx.lineCap='round';
      ctx.beginPath();route.forEach((p,i)=>{const pt=screen.get(p.id);if(pt)ctx[i?'lineTo':'moveTo'](pt.x,pt.y)});
      ctx.stroke();ctx.restore();
    }
    if(pts.length===1){
      const pt=screen.get(pts[0].id);
      for(const r of [66,112,188])circle(pt.x,pt.y,r,'#fff1c63d',1.5);
      radial(pt.x,pt.y,86,'#f6ce808f');sparkle(pt.x,pt.y,43,gold);
      sparkle(pt.x+71,pt.y-87,11,white);sparkle(pt.x-150,pt.y+115,9,gold);
      if(pts[0].en)write(pts[0].en.toUpperCase(),pt.x,pt.y+101,24,white,'center',serif,400,410);
      return;
    }
    const occupied=[];
    if(night)occupied.push([105,H*.318-64,255,H*.318+64]);
    for(const pt of screen.values()){
      const size=pts.length>30?8:pts.length>11?12:18;
      radial(pt.x,pt.y,size*2.7,'#fbd2868a');sparkle(pt.x,pt.y,size,pts.length>25?white:gold);
      occupied.push([pt.x-15,pt.y-15,pt.x+15,pt.y+15]);
    }
    let shown=0;
    for(const p of pts){
      if(shown>=11)break;
      const pt=screen.get(p.id),n=shortName(p.name),sz=pts.length>11?23:30;
      const length=Math.min(sz*Array.from(n).length+14,193);
      const right=[pt.x+30,pt.y-21,pt.x+30+length,pt.y+21];
      const left=[pt.x-30-length,pt.y-21,pt.x-30,pt.y+21];
      const above=[pt.x-length/2,pt.y-69,pt.x+length/2,pt.y-27];
      const below=[pt.x-length/2,pt.y+27,pt.x+length/2,pt.y+69];
      const boxes=grouped?[below,above,left,right]:pt.x>W/2?[right,left,below,above]:[left,right,below,above];
      const crossesRoute=a=>{
        for(let i=1;i<route.length;i++){
          const p1=screen.get(route[i-1].id),p2=screen.get(route[i].id);
          for(let step=0;step<=24;step++){
            const x1=p1.x+(p2.x-p1.x)*step/24,y1=p1.y+(p2.y-p1.y)*step/24;
            if(x1>a[0]-5&&x1<a[2]+5&&y1>a[1]-5&&y1<a[3]+5)return true;
          }
        }
        return false;
      };
      const b=boxes.find(a=>a[0]>35&&a[2]<W-35&&a[1]>=y-28&&a[3]<y+height+16&&
        !occupied.some(r=>a[0]<r[2]+4&&a[2]>r[0]-4&&a[1]<r[3]+4&&a[3]>r[1]-4)&&!crossesRoute(a));
      if(!b)continue;
      occupied.push(b);shown++;
      write(n,(b[0]+b[2])/2,(b[1]+b[3])/2,sz,white,'center',sans,500,length);
    }
  }
  function brand(ink,accent){
    sparkle(93,91,27,accent);sparkle(118,68,11,accent);
    write('Stary World',139,90,40,ink,'left',serif,400,450);
    if(author)write(author,1007,91,29,ink,'right',sans,400,400);
  }
  function statBand(y,ink,subInk){
    const each=910/stats.length;
    stats.forEach(([n,label],i)=>{
      const x=85+each*(i+.5);
      if(i)rect(x-each/2,y-25,1.5,89,subInk+'50');
      write(n,x,y,63,ink,'center',serif,400,each-20);write(label,x,y+61,25,subInk,'center',sans,400,each-10);
    });
  }
  function drawCropped(img,x,y,w,ht){
    if(model.uncropped){
      const s=Math.min(w/img.naturalWidth,ht/img.naturalHeight);
      const iw=img.naturalWidth*s,ih=img.naturalHeight*s;
      const xx=x+(w-iw)/2,yy=y+(ht-ih)/2;
      ctx.save();
      ctx.shadowColor='#182d4236';ctx.shadowBlur=23;ctx.shadowOffsetY=10;
      rect(xx-5,yy-5,iw+10,ih+10,'#fffdf4');ctx.restore();
      ctx.drawImage(img,xx,yy,iw,ih);return;
    }
    const scale=Math.max(w/img.naturalWidth,ht/img.naturalHeight);
    const sw=w/scale,sh=ht/scale;
    ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,x,y,w,ht);
  }
  if(night){
    nightSky(0,0,W,H,true);
    brand(white,gold);
    rule(75,159,930,'#c7d3dc48');
    write(title,540,252,76,white,'center',serif,600);
    if(sub)write(sub,540,339,30,'#f1d5a1','center');
    const top=sub?397:349;
    if(model.scope==='city'&&photos.length){
      const hero=await Vault.decode(photoSrc(photos[0]));
      drawCropped(hero,142,top,796,H-artH-top-24);
    }else constellation(75,top,930,H-artH-top-20);
    ctx.drawImage(shore,0,H-artH,W,artH);
    const lower=ctx.createLinearGradient(0,H-320,0,H);
    lower.addColorStop(0,'#091d3100');lower.addColorStop(.6,'#0b2032c7');lower.addColorStop(1,'#091a30e8');
    rect(0,H-320,W,320,lower);
    if(words)write(words,540,H-307,32,white,'center',serif,400,810);
    if(stats.length===1&&model.scope==='city'){
      const line=stats[0][0]>1?'第 '+stats[0][0]+' 次到访':'初次点亮';
      sparkle(540,H-206,13,gold);write(line,540,H-144,39,white,'center',serif);
      write('Every star holds a story.',540,H-86,25,'#f3ddae','center',serif);
    }else statBand(H-173,white,'#ecdcc0');
    if(coordinate)write(coordinate,540,H-39,19,'#c5cbce','center');
  }else{
    rect(0,0,W,H,'#faf6ea');brand(dark,'#b78b53');rule(75,156,930,'#a6afa4');
    write(title,76,248,76,dark,'left',serif,600);
    if(sub)write(sub,78,328,29,jade);
    const y=sub?394:342,ht=H-y-(words?375:290),w=930,gap=12;
    const photosToShow=photos.slice(0,6);
    const count=photosToShow.length;
    if(!count){
      nightSky(75,y,w,ht,true);
      constellation(115,y+15,w-80,ht*.80);
      ctx.drawImage(shore,75,y+ht*.7,w,ht*.3);
    }else{
      for(let i=0;i<count;i++){
        const img=await Vault.decode(photoSrc(photosToShow[i]));
        let left=75,top=y,width=w,height=ht;
        if(count===2){
          if(model.uncropped&&ht>w*1.12){height=(ht-gap*2)/2;top+=i*(height+gap*2)}
          else{width=(w-2*gap)/2;left+=i*(width+2*gap)}
        }
        if(count===3){
          const hero=Math.floor(w*.56);
          width=i===0?hero:w-gap-hero;
          if(i>0){left+=hero+gap;height=(ht-gap)/2;top+=(i-1)*(height+gap)}
        }
        if(count>=4){
          const n=count===4?2:3,first=count===5?2:n;
          const cols=i<first?first:n;
          width=(w-(cols-1)*gap)/cols;height=(ht-gap)/2;
          left+=(i<first?i:i-first)*(width+gap);if(i>=first)top+=height+gap;
        }
        drawCropped(img,left,top,width,height);
      }
    }
    if(words)write(words,540,H-307,34,jade,'center',serif,400,910);
    rule(75,H-245,930,'#abb4a8');statBand(H-161,dark,ash);
    if(coordinate)write(coordinate,540,H-31,19,ash,'center');
  }
  return c;
}
