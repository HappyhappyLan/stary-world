'use strict';
// Layout coordinates belong only to the illustration. Stored coordinates, atlas
// locations, geotags and distance calculations always use the original place.
function stationLayout(points,rect){
  const {left,right,top,bottom}=rect;
  // Stagger the stops in reading order, like the small route in the journal.
  const rise=[.55,.25,.60,.35,.63,.23,.51,.32];
  return points.map((p,i)=>({p,x:left+(right-left)*i/(points.length-1),y:top+(bottom-top)*rise[i%rise.length]}));
}
function nameGap(pts,rect,avoid,{id,width,pad,split},boundsOnly=false){
  const target=pts.find(a=>a.p.id===id);if(!target)return null;
  const {x,y}=target,{left,right,top,bottom}=rect;
  const m=pad+2;
  const spaces=[
    [x+split,y-12],[x-split-width,y-12],
    [x-width/2,y+split],[x-width/2,y-split-23]
  ].map(([l,t])=>({l:l-m,t:t-m,r:l+width+m,b:t+24+m}));
  const spaceCost=box=>{
    const {l,r,t,b}=box;
    if(l<left-21||r>right+21||t<top-12||b>bottom+17||
      avoid.some(o=>Math.hypot(Math.max(0,l-o.x,o.x-r),Math.max(0,t-o.y,o.y-b))<o.r-5))return Infinity;
    let cost=0;
    for(const a of pts){
      if(a===target)continue;
      const overlap=Math.min(a.x-l,r-a.x,a.y-t,b-a.y);
      if(overlap>=0)cost+=(overlap+4)**2;
    }
    return cost;
  };
  const box=spaces.map(b=>({...b,cost:spaceCost(b)})).sort((a,b)=>a.cost-b.cost)[0];
  if(!Number.isFinite(box.cost))return null;
  if(boundsOnly)return box;
  if(!box.cost)return null;
  const {l,r,t,b}=box;
  return a=>{
    if(a===target){a.x=x;a.y=y;return}
    if(a.x<l||a.x>r||a.y<t||a.y>b)return;
    const choices=[[l,a.y],[r,a.y],[a.x,t],[a.x,b]].filter(([X,Y])=>X>=left&&X<=right&&Y>=top&&Y<=bottom);
    choices.sort(([X,Y],[U,V])=>Math.hypot(a.x-X,a.y-Y)-Math.hypot(a.x-U,a.y-V));
    if(choices.length)[a.x,a.y]=choices[0];
  };
}
function starPositions(points,rect,spacing,avoid=[],caption=null){
  if(!points.length)return [];
  const {left,right,top,bottom}=rect;
  const width=Math.max(1,right-left),height=Math.max(1,bottom-top);
  const midLat=points.reduce((sum,p)=>sum+p.lat,0)/points.length;
  const cos=Math.max(.25,Math.cos(midLat*Math.PI/180));
  // Put the longitude seam in the largest unoccupied gap, including at the date line.
  const longitudes=points.map(p=>p.lng).sort((a,b)=>a-b);
  let gap=-1,start=longitudes[0];
  longitudes.forEach((lng,i)=>{
    const next=longitudes[i+1]??longitudes[0]+360;
    if(next-lng>gap){gap=next-lng;start=longitudes[i+1]??longitudes[0]}
  });
  const coords=points.map(p=>[(p.lng+(p.lng<start?360:0))*cos,-p.lat]);
  const xs=coords.map(x=>x[0]),ys=coords.map(x=>x[1]);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const sx=width/Math.max(.001,maxX-minX),sy=height/Math.max(.001,maxY-minY);
  const scale=Math.min(sx,sy),kx=Math.min(sx,scale*(points.length>12?1.92:1.22)),ky=Math.min(sy,scale*1.3);
  const pts=coords.map(([x,y],i)=>{
    const ax=left+width/2+(x-(minX+maxX)/2)*kx,ay=top+height/2+(y-(minY+maxY)/2)*ky;
    return {p:points[i],ax,ay,x:ax+Math.sin(i*2.4)*.3,y:ay+Math.cos(i*2.4)*.3};
  });
  // Resolve overlaps in small neighbourhoods, keeping the original geography as an anchor.
  const d=Math.min(spacing,Math.sqrt(width*height/pts.length)*.82);
  const key=(x,y)=>x*100000+y;
  const passes=pts.length>400?20:52;
  let reserve=null;
  for(let k=0;k<passes+(reserve?42:0);k++){
    const grid=new Map();
    const spring=k<passes*.62?.042:0;
    for(const a of pts){
      a.x+=(a.ax-a.x)*spring;a.y+=(a.ay-a.y)*spring;
      const gx=Math.floor(a.x/d),gy=Math.floor(a.y/d);
      for(let i=gx-1;i<=gx+1;i++)for(let j=gy-1;j<=gy+1;j++){
        const nearby=grid.get(key(i,j));if(!nearby)continue;
        for(const b of nearby){
          let dx=a.x-b.x,dy=a.y-b.y;
          if(Math.abs(dx)>=d||Math.abs(dy)>=d)continue;
          if(!dx&&!dy)dx=.01;
          const len=Math.sqrt(dx*dx+dy*dy);
          if(len>=d)continue;
          const force=(d-len)/len*.51;
          a.x+=dx*force;a.y+=dy*force;b.x-=dx*force;b.y-=dy*force;
        }
      }
      const cell=key(gx,gy);
      if(!grid.has(cell))grid.set(cell,[]);
      grid.get(cell).push(a);
    }
    for(const a of pts){
      for(const b of avoid){
        const dx=a.x-b.x||.01,dy=a.y-b.y,len=Math.hypot(dx,dy);
        if(len<b.r){a.x=b.x+dx*b.r/len;a.y=b.y+dy*b.r/len}
      }
      a.x=Math.max(left,Math.min(right,a.x));a.y=Math.max(top,Math.min(bottom,a.y));
      if(reserve)reserve(a);
    }
    if(k===passes-1&&caption)reserve=nameGap(pts,rect,avoid,caption);
  }
  return pts;
}
// A final pass catches a few close pairs trapped at the edge of the sky by
// the current label. Avoid covering another city's touch target, even at 320px.
function separateStars(layout,rect,avoid,mobile,caption){
  if(layout.length>270)return;
  const min=mobile?17.4:25.9;
  const accepted=[];
  // Keep the caption's clear space after resolving edge collisions. Hold the
  // active star still so the chosen rectangle remains next to the correct pin.
  const gap=caption&&nameGap(layout,rect,avoid,caption,true);
  const target=gap&&layout.find(pt=>pt.p.id===caption.id);
  if(target)accepted.push(target);
  function room(x,y){
    if(x<rect.left||x>rect.right||y<rect.top||y>rect.bottom)return false;
    if(gap&&x>gap.l&&x<gap.r&&y>gap.t&&y<gap.b)return false;
    if(avoid.some(pt=>(x-pt.x)**2+(y-pt.y)**2<pt.r**2))return false;
    return accepted.every(a=>(a.x-x)**2+(a.y-y)**2>=min*min);
  }
  for(const pt of layout){
    if(pt===target)continue;
    if(!room(pt.x,pt.y)){
      const reach=layout.length<=80?Math.min(215,Math.max(rect.right-rect.left,rect.bottom-rect.top)):min*2;
      search:for(let r=2;r<reach;r+=2){
        const steps=Math.max(24,Math.ceil(r*1.6));
        for(let k=0;k<steps;k++){
          const x=pt.x+Math.cos(2*k*Math.PI/steps)*r,y=pt.y+Math.sin(2*k*Math.PI/steps)*r;
          if(room(x,y)){pt.x=x;pt.y=y;break search}
        }
      }
    }
    accepted.push(pt);
  }
}
function starNoise(p,offset=0){
  const v=Math.sin(p.lat*121.99+p.lng*29.717+offset*71.61)*43231.377;
  return v-Math.floor(v);
}
function sparkleScale(p){
  const vs=Rewind.active?Rewind.rowsAt(p.id):visitsAt(p.id);
  const accent=(vs.some(v=>v.text||v.tags.length||v.spot||momentsOf(v).length)?.1:0)+(vs.some(v=>v.photos.length)?.14:0);
  if(p.favorite)return 1.42;
  return Math.min(1.32,.54+Math.pow(starNoise(p),1.35)*.67+accent+(vs.length>1?.28:0));
}
function starRhythm(node,p){
  const duration=2.55+3.65*starNoise(p,1);
  // A stable phase keeps unrelated stars from restarting on selection.
  const phase=((document.timeline.currentTime||0)/1000+starNoise(p,2)*duration)%duration;
  node.style.setProperty('--shine',sparkleScale(p).toFixed(3));
  node.style.setProperty('--phase',-phase.toFixed(3)+'s');
  node.style.setProperty('--tempo',duration.toFixed(3)+'s');
  node.classList.toggle('treasured',!!p.favorite);
}
// No avatar, names, dates, coordinates, lettering or controls in the wallpaper.
async function drawWallpaper(points,tall,route=[],stations=false){
  const w=tall?1440:2560,H=tall?2560:1440;
  const c=document.createElement('canvas');c.width=w;c.height=H;
  const ctx=c.getContext('2d',{alpha:false}),day=Editions.isDay();
  const edition=ui.theme,art=ui.art,scene=$('#sky').dataset.scene,view=Editions.key();
  const colours=day?['#bfd8e4','#d1e3e7','#d9e6dc','#f5dfbc','#618094']:['#071327','#122c49','#22465e','#859aa3','#112c47'];
  const g=ctx.createLinearGradient(0,0,0,H);
  [0,.39,.66,.88,1].forEach((k,i)=>g.addColorStop(k,colours[i]));
  ctx.fillStyle=g;ctx.fillRect(0,0,w,H);
  const painted=(edition==='film'||edition==='jade');
  const city=painted&&ui.scene==='auto'&&place($('#sky').dataset.subject);
  if(edition==='ink'||painted&&art)Panorama.paint(c,edition,view,w,H,false,false,city?Panorama.profile(city,$("#sky").dataset.when):null);
  else if(painted){const wash=ctx.createLinearGradient(0,0,0,H);wash.addColorStop(0,day?'#c5dfd6':'#2f2446');wash.addColorStop(1,day?'#faf2dc':'#874b59');ctx.fillStyle=wash;ctx.fillRect(0,0,w,H)}
  ctx.setTransform(1,0,0,1,0,0);
  const circle=(x,y,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()};
  const glow=(x,y,r,c)=>{const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');circle(x,y,r,g)};
  let seed=32712;
  const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  for(let i=0;i<(painted&&art||edition==='ink'?0:1800);i++){
    const x=rnd()*w,y=rnd()*H*.89;
    circle(x,y,.42+Math.pow(rnd(),4)*1.84,'rgba(255,245,220,'+(.10+rnd()*.64)+')');
  }
  const artH=tall?535:475;
  if(!painted&&art){
    const shore=await Vault.decode(Scenery.image(scene));
    ctx.drawImage(shore,0,H-artH,w,artH);
  }
  const sky=stations?stationLayout(points,{left:w*.12,right:w*.88,top:H*.315,bottom:H*.654}):starPositions(points,{left:w*.11,right:w*.89,top:H*(tall?.245:.145),bottom:H*(painted&&art?.658:tall?.737:.71)},tall?91:74);
  if(route.length>1){
    const byId=new Map(sky.map(a=>[a.p.id,a]));
    ctx.save();ctx.beginPath();ctx.lineWidth=3;ctx.setLineDash([6,13]);
    ctx.strokeStyle=edition==='jade'?'#985239':day?'#8d612f':'#ffdda9bf';
    route.forEach((id,i)=>{const pt=byId.get(id);if(pt)ctx[i?'lineTo':'moveTo'](pt.x,pt.y)});
    ctx.stroke();ctx.restore();
  }
  for(const {x,y,p} of sky){
    const r=(tall?22:18)*sparkleScale(p),lit=!!visitsAt(p.id).length;
    glow(x,y,r*2.6,day?'#ffeaad88':'#fdd59661');
    ctx.beginPath();ctx.moveTo(x,y-r);
    ctx.quadraticCurveTo(x+r*.09,y-r*.10,x+r,y);ctx.quadraticCurveTo(x+r*.09,y+r*.10,x,y+r);
    ctx.quadraticCurveTo(x-r*.09,y+r*.10,x-r,y);ctx.quadraticCurveTo(x-r*.09,y-r*.10,x,y-r);
    if(lit){ctx.fillStyle=edition==='jade'?'#24574e':day?'#90582d':'#ffe2a6';ctx.fill()}
    else{ctx.strokeStyle=day?'#426460':'#b8e4dc';ctx.lineWidth=3;ctx.stroke()}
    if(visitsAt(p.id).length>1||p.favorite){
      ctx.strokeStyle=day?'#936041':'#ffdea580';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,r*1.4,0,Math.PI*2);ctx.stroke();
    }
  }
  return c;
}
actions.wallpaper=async()=>{
  const pts=mapPlaces();
  if(!pts.length){toast('当前没有可生成壁纸的城市');return}
  const t=ui.tab==='trips'&&ui.tripId?findTrip(ui.tripId):null;
  const path=t&&!t.draft?orderVisits(t.stops).map(v=>v.place):withinCollection()&&ui.lens==='companion'&&ui.lensId?collectionLine(timeRows()):[];
  const canvas=await drawWallpaper(pts,innerHeight>innerWidth,path,StarMap.stations());
  const blob=await new Promise(res=>canvas.toBlob(res,'image/png'));
  if(!blob)throw new Error('壁纸生成失败，请重试');
  saveBlob(blob,'Stary-World-'+canvas.width+'x'+canvas.height+'.png');
  toast('已生成纯净壁纸 · '+canvas.width+' × '+canvas.height);
};
