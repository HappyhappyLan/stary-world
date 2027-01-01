'use strict';
const StarMap=(()=>{
  let map,renderer,layers,marks,lines,tapMarker,ro,fitLevel=4,points=[],pathIds=[],active='',pointsKey='',pickHandler=null,selected=null;
  const sky=$('#sky');
  let artSeed=1917,framing=false;
  const placed=new Map();
  const isStarry=()=>(Rewind.active||ui.mode==='stars')&&!ui.picking;
  const pin=p=>isStarry()&&placed.get(p.id)||pos(p);
  let restingCenter=null,flightId=0;
  const stations=()=>{
    if(!isStarry()||points.length<2||points.length>Math.min(8,Math.floor(map.getSize().x/60)))return false;
    if(Rewind.active)return Rewind.isTrip;
    if(WriteQueue.active)return WriteQueue.isTrip;
    if(withinCollection()&&ui.lens==='companion'&&ui.lensId)return true;
    return !!(ui.tab==='trips'&&ui.tripId&&points.length===findTrip(ui.tripId)?.stops.length);
  };
  const textWidth=(name,selected)=>Math.max(34,Math.min(115,Array.from(name).length*(selected?(isMobile()&&points.length>18?13:16):13)+10));
  const nameSplit=()=>isMobile()&&points.length>18?18:23;
  function frameStars(){
    placed.clear();if(!isStarry())return;
    const s=map.getSize(),mobile=isMobile();
    const sequence=stations();
    sky.classList.toggle('stations',sequence);
    if(s.y<110||!s.x)return;
    const frame=sky.getBoundingClientRect();
    const local=node=>{const r=node.getBoundingClientRect();return{x:r.left-frame.left+r.width/2,y:r.top-frame.top+r.height/2,w:r.width,h:r.height}};
    const avoid=[];
    for(const b of $$('#sky-tools button')){
      const t=local(b);if(t.w)avoid.push({...t,r:t.w*.5+13});
    }
    const label=$('#map-summary').getBoundingClientRect(),mode=$('#sky-mode').getBoundingClientRect();
    const limit=mobile?Math.max(label.bottom,mode.bottom):label.bottom;
    const top=Rewind.active?$('#time-head').getBoundingClientRect().bottom-frame.top+(mobile?18:33):Math.min(s.y*.42,Math.max(s.y*.165,limit-frame.top+(mobile?14:25)));
    const room=Rewind.active?$('#time-foot').getBoundingClientRect().top-frame.top:0;
    const painted=Editions.painted()&&ui.art;
    const trim=ui.theme==='jade'?.31:.305;
    const clearZone=painted?Math.min(s.y*trim,Math.max(0,s.y-top-(mobile?101:155))):0;
    const entry=$('#time-entry').getBoundingClientRect();
    const footPad=entry.width&&mobile?s.y-(entry.top-frame.top)+16:mobile?30:95;
    const bottom=Rewind.active?room-Math.max(mobile?28:50,ui.art?Math.min(room*(painted?trim:.26),Math.max(0,room-top-104)):room*.095):
      s.y-Math.max(clearZone,ui.art?Math.max(mobile?55:88,$('#shore').getBoundingClientRect().height*.89):footPad);
    const edge=Math.min(s.x*.155,mobile?28:Math.max(55,Math.min(110,s.x*.103)));
    const rect={left:edge,right:s.x-edge-(mobile?6:0),top,bottom:Math.max(bottom,top+20)};
    const current=!Rewind.active&&ui.labels&&points.length>18&&place(active);
    const caption=current?{id:active,width:textWidth(shortName(current.name),true),pad:mobile?8:11,split:nameSplit()}:null;
    let layout;
    if(sequence){
      const gap=s.x/points.length;
      const side=Math.max(34,Math.min(s.x*.24,gap*.61));
      const room=mobile?Math.min(22,s.x*.06):Math.min(36,s.x*.05);
      const last=mobile?Math.min(s.x-side-room,s.x-75):s.x-side-room;
      layout=stationLayout(points,{...rect,left:side,right:last,bottom:Math.max(top+24,bottom-(mobile?13:0))});
    }else layout=starPositions(points,rect,mobile?(s.y<320?20:25):s.x<700?32:43,avoid,caption);
    if(!sequence)separateStars(layout,rect,avoid,mobile,caption);
    for(const a of layout)placed.set(a.p.id,map.containerPointToLatLng([a.x,a.y]));
  }
  function paintStars(){
    const cv=$('#stars'),w=sky.clientWidth,h=Rewind.active?cv.clientHeight:sky.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2);
    cv.width=w*ratio;cv.height=h*ratio;
    const c=cv.getContext('2d');c.scale(ratio,ratio);
    artSeed=1931;
    const dust=$('#dust');
    const count=Math.max(20,Math.min(116,Math.round(w*h/8500)));
    if(dust.childElementCount!==count){
      const unit=i=>{const u=Math.sin(i*31.76)*42019;return u-Math.floor(u)};
      dust.innerHTML=Array.from({length:count},(_,n)=>{
        const s=n+41;
        return `<i style="left:${(unit(s)*100).toFixed(2)}%;top:${(unit(s+604)*83).toFixed(2)}%;width:${(1.1+unit(s+215)*1.5).toFixed(2)}px;animation-duration:${(3.2+unit(s+159)*5.7).toFixed(2)}s;animation-delay:-${(unit(s+380)*8.8).toFixed(2)}s"></i>`;
      }).join('');
    }
    if(Editions.draw(cv,w,h))return;
    const r=()=>{artSeed=artSeed*16807%2147483647;return artSeed/2147483647};
    for(let j=0;j<Math.max(98,w*h/1650);j++){
      const x=w*r(),y=r()*h*.92,size=.25+Math.pow(r(),4)*1.12;
      c.fillStyle='rgba(255,244,217,'+(.18+r()*.54)+')';
      c.shadowColor='#fef1db';c.shadowBlur=size>1?6:0;
      c.beginPath();c.arc(x,y,size,0,Math.PI*2);c.fill();
    }
  }
  function buildLand(){
    if(layers)map.removeLayer(layers);
    layers=L.layerGroup();
    const css=getComputedStyle(document.documentElement);
    const color=k=>css.getPropertyValue('--'+k).trim();
    const dawn=Editions.isDay(),base={interactive:false,renderer,smoothFactor:.7,lineCap:'round',lineJoin:'round'};
    const shapes=(rows,style)=>{
      L.geoJSON(rows.map(row=>({type:row.at(-2),coordinates:row.at(-1)})),{...base,style:{...base,...style}}).addTo(layers);
    };
    shapes(ATLAS.land,{color:color('coast'),fillColor:color('mapland'),weight:1.05,opacity:dawn?.7:.48,fillOpacity:dawn?.49:.19});
    shapes(ATLAS.provinces,{color:color('border'),fill:false,weight:.72,opacity:dawn?.32:.27});
    shapes(ATLAS.water,{color:color('river'),fillColor:dawn?'#b6d5de':'#0b314d',weight:.6,opacity:.4,fillOpacity:.68});
    shapes(ATLAS.rivers,{color:color('river'),weight:.85,opacity:dawn?.54:.26});
    if(ui.mode==='atlas'&&!Rewind.active)layers.addTo(map);
  }
  const pos=p=>L.latLng(Math.max(-85,Math.min(85,p.lat)),p.lng);
  function padding(){
    const size=map.getSize(),mob=isMobile();
    const top=mob?(ui.tab==='map'?96:127):Math.min(size.y*.29,ui.tab==='map'?150:175);
    const bottom=ui.art?Math.min(size.y*(mob?.24:.237),$('#shore').getBoundingClientRect().height+8):42;
    return {paddingTopLeft:[Math.min(size.x*.18,mob?52:98),Math.min(size.y*(mob?.39:.3),top)],paddingBottomRight:[Math.min(size.x*.19,mob?60:108),bottom],animate:false};
  }
  function fit(which=points){
    if(!map||ui.picking)return;
    Viewfinder.hide();framing=true;map.invalidateSize({pan:false,animate:false});
    const ps=which.filter(Boolean);
    if(ps.length){
      const bounds=L.latLngBounds(ps.map(pos));
      map.fitBounds(bounds,{...padding(),maxZoom:ps.length>1?10:7});
    }else map.setView([34,105],3.6,{animate:false});
    fitLevel=map.getZoom();restingCenter=map.getCenter();
    frameStars();framing=false;refresh();
  }
  const pinSvg='<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M15 0 Q16.4 13.2 30 15 Q16.4 16.6 15 30 Q13.6 16.6 0 15 Q13.6 13.2 15 0Z"/></svg>';
  const ranks=new WeakMap();
  function rank(p){
    if(!ranks.has(p))ranks.set(p,BASE_CITIES.find(c=>placeMatch(c,p))?.pop||0);
    return ranks.get(p);
  }
  function refresh(){
    if(!map||!map._loaded||framing)return;
    Viewfinder.hide();lines.clearLayers();marks.clearLayers();
    const z=map.getZoom(),size=map.getSize(),mob=isMobile(),starry=isStarry();
    const sequence=stations();
    sky.classList.toggle('starry',starry);sky.classList.toggle('crowded',points.length>18);sky.classList.toggle('stations',sequence);
    const close=ui.picking||z>fitLevel+1.2;
    sky.classList.toggle('depth',close);
    sky.classList.toggle('flat',!ui.art);
    const riskBottom=ui.art&&!close?size.y-$('#shore').getBoundingClientRect().height*.55:size.y-18;
    const horizon=Rewind.active?$('#time-foot').getBoundingClientRect().top-$('#sky').getBoundingClientRect().top-4:ui.art&&!close?size.y-$('#shore').getBoundingClientRect().height*.65:size.y-15;
    const occupied=[];
    const groups=[];
    const route=pathIds.map(place).filter(Boolean);
    // In a confirmed short trip only, show the remaining stops as muted waypoints.
    // They are separate from lit stars and never enter the visible count.
    if(sequence&&Rewind.active&&Rewind.isTrip&&Rewind.ahead.length){
      const later=Rewind.ahead;
      L.polyline([place(active),...later].map(pin),{color:Editions.isDay()?'#355c55':'#f7dfbe',weight:1.2,dashArray:'3 7',opacity:.62,interactive:false,className:'time-ahead'}).addTo(lines);
      for(const p of later){
        const title=shortName(p.name);
        const icon=L.divIcon({className:'time-point',iconAnchor:[19,19],iconSize:[38,38],html:`<i></i>${ui.labels?'<span>'+h(cap(title,4))+'</span>':''}`});
        const mark=L.marker(pin(p),{icon,title:'跳至'+title,keyboard:true,autoPanOnFocus:false}).addTo(marks);
        mark.getElement().setAttribute('aria-label','跳至'+title);
        mark.on('click',()=>Rewind.future(p.id));
      }
    }
    if(route.length>1){
      const coords=route.map(pin);
      L.polyline(coords,{color:Editions.isDay()?'#99452a':'#ffdc94',weight:Rewind.active?1.6:2,dashArray:Rewind.active?null:'4 7',opacity:.9,interactive:false,className:'travel-link'}).addTo(lines);
    }
    const repeated=new Map(),wanted=new Set(pendingWishes().map(w=>w.place));
    for(const v of Rewind.active?Rewind.shown:data.visits)repeated.set(v.place,(repeated.get(v.place)||0)+1);
    const ordered=points.filter(p=>!Rewind.active||repeated.has(p.id)).sort((a,b)=>(b.id===active)-(a.id===active)||rank(b)-rank(a));
    const reviewing=!Rewind.active&&ui.tab==='trips'&&ui.tripId&&points.length<=12;
    const r=reviewing?24:mob?33:29;
    for(const p of ordered){
      const pt=map.latLngToContainerPoint(pin(p));
      if(pt.x< -36||pt.x>size.x+36||pt.y< -36||pt.y>size.y+36)continue;
      const nearby=!starry&&groups.find(g=>reviewing?pt.distanceTo(g.pt)<r:Math.abs(pt.x-g.pt.x)<r&&Math.abs(pt.y-g.pt.y)<r);
      if(nearby)nearby.members.push(p);
      else groups.push({pt,p,members:[p]});
    }
    const pad=starry&&points.length>18?(mob?8:11):mob?12:14;
    for(const el of [$('#mast'),$('#sky-mode'),$('#sky-tools'),$('#time-entry'),$('#time-head')].filter(Boolean)){
      const r=el.getBoundingClientRect();if(r.width)occupied.push([r.left-3,r.top-3,r.right+3,r.bottom+3]);
    }
    const summaryRect=$('#map-summary').getBoundingClientRect();
    occupied.push([0,0,summaryRect.right+8,summaryRect.bottom+4]);
    // The badge is a separate target. Choose a free side so it never sits
    // over the next city's star or directly under the sky/map switch.
    if(!ui.picking){
      const directions=[[17,-17],[-17,-17],[17,17],[-17,17],[24,0],[-24,0],[0,-24],[0,24],[14,14],[-14,14],[14,-14],[-14,-14]];
      for(const group of groups){
        if(group.members.length<2)continue;
        const {pt}=group;
        let best=Infinity;
        for(const [i,[dx,dy]] of directions.entries()){
          const x=pt.x+dx,y=pt.y+dy;
          let cost=i*.72+(i>=8?36:0);
          if(x<15||x>size.x-15||y<(mob?60:84)||y>horizon)cost+=20000;
          for(const q of groups){
            if(q===group)continue;
            const distance=Math.hypot(x-q.pt.x,y-q.pt.y);
            if(distance<16)cost+=100000;
            cost+=Math.max(0,28-distance)**2*4;
          }
          for(const [l,t,r,b] of occupied){
            const distance=Math.hypot(Math.max(0,l-x,x-r),Math.max(0,t-y,y-b));
            cost+=Math.max(0,16-distance)**2*5;
          }
          if(cost<best){best=cost;group.badge={x,y,dx,dy}}
        }
        const {x,y}=group.badge;
        occupied.push([x-14,y-14,x+14,y+14]);
      }
    }
    for(const {pt} of groups)occupied.push([pt.x-pad,pt.y-pad,pt.x+pad,pt.y+pad]);
    function free(box){
      return box[0]>6&&box[2]<size.x-6&&box[1]>(mob?42:60)&&box[3]<horizon&&
        !occupied.some(other=>box[0]<other[2]&&box[2]>other[0]&&box[1]<other[3]&&box[3]>other[1]);
    }
    Viewfinder.list(groups);
    // Label the outermost isolated stars as well as the larger groups.
    for(const g of groups){
      const nearest=Math.min(...groups.filter(q=>q!==g).map(q=>q.pt.distanceTo(g.pt)));
      g.priority=(Viewfinder.selected===g.p.id?3000:0)+(g.p.id===active?1000:0)+(Viewfinder.get(g.p.id)?500:0)+(g.p.favorite?50:0)+Math.min(100,nearest)*.73+Math.log2(rank(g.p)+1)*2.5+Math.sqrt(g.members.length)*3;
    }
    groups.sort((a,b)=>b.priority-a.priority);
    let labelCount=0;
    for(const g of groups){
      const {p,members,pt}=g;
      const selected=p.id===active,isCluster=members.length>1;
      const hollow=members.every(m=>wanted.has(m.id));
      const visited=(repeated.get(p.id)||0)>1;
      const label=shortName(p.name);
      const routeNo=pathIds.indexOf(p.id);
      const classes=['starmark',selected?'selected':'',hollow?'wish':'',visited?'repeated':'',isCluster?'cluster':'',routeNo>=0?'route':''].join(' ');
      let markerText='';
      const adjusted=!!Viewfinder.get(p.id),editing=Viewfinder.selected===p.id;
      if(ui.labels&&(selected||adjusted||editing||labelCount<(starry?(mob?6:13):(mob?7:13))||groups.length<=(mob?8:15)||close)){
        const width=Math.min(textWidth(label,selected),sequence?Math.max(34,size.x/points.length-10):115);
        const split=sequence?(mob?21:25):isCluster?32:selected||visited?starry?nameSplit():23:starry&&points.length>18?12:16;
        const left=[pt.x-width-split,pt.y-12,pt.x-split,pt.y+12],right=[pt.x+split,pt.y-12,pt.x+width+split,pt.y+12];
        const below=[pt.x-width/2,pt.y+split,pt.x+width/2,pt.y+split+23];
        const above=[pt.x-width/2,pt.y-split-23,pt.x+width/2,pt.y-split];
        const order=sequence?[below,above,left,right]:pt.x<size.x*.5?[left,right,below,above]:[right,left,below,above];
        let rect=Viewfinder.placeLabel(p.id,pt,width,free,order)||order.find(free);
        if(!rect&&selected){
          for(const shift of starry?[-19,19,-34,34]:[-12,12,-22,22]){
            const options=[left,right].map(a=>[a[0],a[1]+shift,a[2],a[3]+shift]);
            rect=options.find(free);if(rect)break;
          }
        }
        if(rect){
          labelCount++;occupied.push(rect);
          const dx=rect[0]-pt.x+width/2,dy=rect[1]-pt.y+12,d=Math.hypot(dx,dy);
          const line=(adjusted||editing)&&d>36?'<span aria-hidden="true" class="name-trace" style="width:'+Math.max(0,d-13)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)"></span>':'';
          markerText=line+`<span class="map-name${editing?' editing':''}${adjusted?' nudged':''}" style="left:${rect[0]-pt.x+17}px;top:${rect[1]-pt.y+17}px;width:${width}px">${h(label)}</span>`;
        }
      }
      const star=L.divIcon({className:classes,html:`<i>${pinSvg}</i>${markerText}`,iconSize:[34,34],iconAnchor:[17,17]});
      const description=label+(hollow?' · 想去':'');
      const marker=L.marker(pin(p),{icon:star,title:ui.tab==='map'&&!WriteQueue.active&&!Rewind.active?'':description,interactive:!ui.picking,keyboard:!ui.picking,
        alt:description,autoPanOnFocus:false,riseOnHover:false,zIndexOffset:selected?1800:0}).addTo(marks);
      const node=marker.getElement();
      if(node){
        node.dataset.point=p.id;node.setAttribute('aria-label',description);
        starRhythm(node,p);
      }
      marker.on('click',()=>selectPoint(p));
      if(isCluster&&!ui.picking){
        const text='展开 '+label+' 附近的 '+members.length+' 座城市';
        const countIcon=L.divIcon({className:'count-pin',html:`<b>${members.length}</b>`,iconSize:[28,28],iconAnchor:[14-g.badge.dx,14-g.badge.dy]});
        const badge=L.marker(pos(p),{icon:countIcon,title:text,alt:text,interactive:true,keyboard:true,autoPanOnFocus:false,zIndexOffset:2600}).addTo(marks);
        badge.getElement().setAttribute('aria-label',text);badge.getElement().dataset.group=p.id;
        badge.on('click',()=>{
          const rows=members.map(item=>menuRow('inGroup',item.name,regionName(item.country,item.province),wanted.has(item.id)?'heart':'star',item.id)).join('');
          const canZoom=z<13&&!members.every(m=>distance(m,p)<.3);
          dialog(label+'附近 · '+members.length+' 座城市',rows,canZoom?mainButton('zoomGroup','放大这一带','aim'):'','cluster-list');
          actions.zoomGroup=()=>{
            dismiss(false);map.fitBounds(L.latLngBounds(members.map(pos)),{...padding(),maxZoom:Math.min(13,z+3)});
            if(map.getZoom()<=z)map.setView(pos(p),Math.min(14,z+2),{animate:false});
          };
        });
      }
    }
    if(!starry&&ui.mode==='atlas'&&ui.labels&&(z>5.8||!groups.length)&&ui.tab!=='trips'){
      const bounds=map.getBounds();
      const maxBg=mob?5:13;
      let n=0;
      for(const p of BASE_CITIES){
        if(n>=maxBg)break;
        if(p.pop<(z<4?3900000:z<5?2400000:z<6?850000:z<8?200000:0)||!bounds.contains(pos(p)))continue;
        if(points.some(t=>placeMatch(t,p)))continue;
        const pt=map.latLngToContainerPoint(pos(p)),str=shortName(p.name);
        const w=Math.max(32,str.length*11+8);
        if(w>100||pt.y>riskBottom||pt.y<(mob?85:118))continue;
        const rect=[pt.x-w/2,pt.y-10,pt.x+w/2,pt.y+10];
        if(!free(rect))continue;
        occupied.push(rect);n++;
        L.marker(pos(p),{interactive:false,keyboard:false,zIndexOffset:-1000,
          icon:L.divIcon({className:'atlas-label',html:h(str),iconSize:[w,20],iconAnchor:[w/2,10]})}).addTo(marks);
      }
    }
    if(ui.picking&&selected)drawPickMarker();
    Viewfinder.controls();
  }
  function selectPoint(p){
    if(ui.picking||!p||Viewfinder.active)return;
    if(Rewind.active){Rewind.select(p.id);return}
    if(WriteQueue.active){WriteQueue.select(p.id);return}
    if(ui.tab==='year'){
      const row=timeRows().filter(v=>v.place===p.id).sort(recentFirst)[0];
      if(row){openLensVisit(row);return}
    }
    if(ui.tab==='trips'&&ui.tripId){
      const t=findTrip(ui.tripId);
      const ids=t?.stops.filter(id=>visit(id)?.place===p.id);
      if(ids?.length){showStop(ids[(ids.indexOf(ui.tripStop)+1)%ids.length]);return}
    }
    const keep=ui.tab==='map'&&(ui.tag||ui.mapYear||ui.filter==='all');
    if(keep){
      ui.pid=p.id;ui.page='city';ui.query='';ui.backTrip=null;ui.backLens=null;ui.isHome=false;ui.wandering=false;ui.fromCalendar='';
      ui.focusVisit=visitsAt(p.id).find(v=>(!ui.tag||visitTags(v).includes(ui.tag))&&v.date.startsWith(ui.mapYear))?.id||'';
      sheet(false);fullscreen(false);render({scroll:true});reveal(p.id,false,true);
    }else openCity(p.id);
  }
  actions.inGroup=id=>{dismiss(false);selectPoint(place(id))};
  function drawPickMarker(){
    if(tapMarker)tapMarker.remove();
    tapMarker=L.marker(pos(selected),{interactive:false,keyboard:false,zIndexOffset:6000,icon:L.divIcon({className:'drop-point',html:icon('pin',33),iconSize:[36,42],iconAnchor:[18,37]})}).addTo(map);
  }
  function showPick(){
    const area=$('#spot-pick');area.hidden=false;
    area.innerHTML=`<div class="spread"><div class="flex1"><strong>${selected?h([selected.country,selected.name].filter(Boolean).join(' · ')||'自定义位置'):'轻点地图选取位置'}</strong><small class="block">${selected?h(coordsText(selected)):'拖动、缩放地图，确认后可修改归属'}</small></div>${btn('cancelPick','取消','text-button')}${btn('choosePick','选这里','primary compact','',selected?'':'disabled')}</div>`;
  }
  function endPick(){
    ui.picking=false;selected=null;sky.classList.remove('picking');document.body.classList.remove('picking');$('#spot-pick').hidden=true;
    if(ui.mode!=='atlas'&&map.hasLayer(layers))map.removeLayer(layers);
    tapMarker?.remove();tapMarker=null;
    map.invalidateSize({animate:false});fit();
  }
  function pick(cb,start=null){
    pickHandler=cb;ui.picking=true;selected=start;
    sky.classList.add('picking');document.body.classList.add('picking');
    if(!map.hasLayer(layers))layers.addTo(map);
    map.invalidateSize({pan:false});
    if(start)map.setView(pos(start),7,{animate:false});
    else map.setView([33,104],Math.min(4,map.getSize().x/170+1.3),{animate:false});
    showPick();refresh();
  }
  // Animate a real map view. Leaflet updates each marker and the geographic
  // canvas in the same projection during a flight. No screenshot transforms.
  function camera(center,zoom,seconds){
    Viewfinder.hide();map.setView(map.getCenter(),map.getZoom(),{animate:false,reset:true});
    const close=map.getCenter().distanceTo(center)<1&&Math.abs(map.getZoom()-zoom)<.01;
    if(close)return refresh();
    if(ui.motion&&!reduceMotion()&&L.Browser.any3d)map.flyTo(center,zoom,{duration:seconds});
    else map.setView(center,zoom,{animate:false});
  }
  function overview(){
    ++flightId;
    if(ui.picking){map.setView([31,104],3.2);return}
    if(!restingCenter||Rewind.active||WriteQueue.active){fit();return}
    camera(restingCenter,fitLevel,.85);
  }
  function focusCity(p){
    const s=map.getSize(),coord=pin(p);
    let z=Math.max(map.getZoom(),fitLevel+(isStarry()?.8:1.8));
    if(!isStarry()){
      for(const other of points)if(other.id!==p.id){
        const delta=map.project(coord,z).distanceTo(map.project(pos(other),z));
        if(delta<35&&delta>.001)z=Math.min(14,z+Math.log2(38/delta));
      }
    }
    z=Math.min(14,Math.round(z*10)/10);
    const anchor=isStarry()?(isMobile()?.50:.455):.49;
    const center=map.unproject(map.project(coord,z).add([0,s.y*(.5-anchor)]),z);
    camera(center,z,.72);
  }
  function viewResize(full){
    ++flightId;map.setView(map.getCenter(),map.getZoom(),{animate:false,reset:true});map.invalidateSize({animate:false,pan:false});
    if(full)fit();else refresh();
  }
  Object.assign(actions,{
    zoomIn:()=>{++flightId;map.stop().zoomIn(1)},zoomOut:()=>{++flightId;map.stop().zoomOut(1)},fit:overview,
    global:()=>{map.fitWorld({padding:[20,20],animate:false});refresh()},
    choosePick:()=>{if(!selected)return;const p=selected,cb=pickHandler;endPick();cb(p)},
    cancelPick:()=>{const cb=pickHandler;endPick();cb(null)}
  });
  function init(){
    map=L.map('map',{attributionControl:false,zoomControl:false,zoomSnap:.1,zoomDelta:.75,minZoom:1,maxZoom:14,worldCopyJump:false,
      maxBounds:[[-86,-219],[86,219]],maxBoundsViscosity:.9,inertia:true,scrollWheelZoom:true,zoomAnimation:!reduceMotion(),markerZoomAnimation:false});
    map.setView([34,105],4);
    renderer=L.canvas({padding:.26,tolerance:0});buildLand();
    marks=L.layerGroup().addTo(map);lines=L.layerGroup().addTo(map);
    map.on('movestart',Viewfinder.hide);
    map.on('moveend',refresh);
    map.on('click',e=>{
      if(!ui.picking)return;
      const {lat,lng}=e.latlng.wrap();
      selected=nearestCity(Number(lat.toFixed(5)),Number(lng.toFixed(5)),data.places);
      drawPickMarker();showPick();
    });
    map.on('contextmenu',e=>{
      if(ui.picking||modal.open||Rewind.active||WriteQueue.active||Viewfinder.active)return;
      if(isStarry()){toast('要按坐标选点，请切换到地图。');return}
      const {lat,lng}=e.latlng.wrap();
      actions.atPosition('',null,nearestCity(Number(lat.toFixed(5)),Number(lng.toFixed(5)),data.places));
    });
    ro=new ResizeObserver(()=>{
      map.invalidateSize({pan:false,animate:false});paintStars();
      if(!ui.picking&&!document.body.classList.contains('sheet-up'))fit();
      else refresh();
    });
    ro.observe(sky);paintStars();
  }
  function set(ps,sel='',route=[],doFit=false){
    const different=active!==sel;
    if(different||doFit){
      ++flightId;
      const old=$('#flight');old.replaceChildren();old.getAnimations().forEach(a=>a.cancel());
      map.setView(map.getCenter(),map.getZoom(),{animate:false,reset:true});
    }
    points=ps;active=sel;pathIds=route;
    const key=(Rewind.active?'time':ui.mode)+(stations()?'sequence':'sky')+ps.map(p=>p.id).join('|')+(Rewind.active?'':route.join('|'));
    if(!isStarry()&&!map.hasLayer(layers))layers.addTo(map);
    if(isStarry()&&map.hasLayer(layers))map.removeLayer(layers);
    if(doFit||pointsKey!==key)fit();
    else{
      if(!Rewind.active&&different&&ui.labels&&isStarry()&&ps.length>18&&map.getZoom()===fitLevel&&restingCenter?.equals(map.getCenter()))frameStars();
      refresh();
    }
    pointsKey=key;
  }
  function reveal(id,inTrip=false,approach=false){
    const p=place(id);if(!p)return;
    const ticket=++flightId;
    requestAnimationFrame(()=>{
      if(ticket!==flightId||ui.picking||Viewfinder.active)return;
      map.invalidateSize({animate:false});
      if(approach&&!inTrip&&ui.tab==='map'&&active===id&&points.some(q=>q.id===id)&&!Rewind.active&&!WriteQueue.active){
        focusCity(p);return;
      }
      const pt=map.latLngToContainerPoint(pin(p)),s=map.getSize();
      if(isStarry()){
        if(pt.x<12||pt.x>s.x-12||pt.y<48||pt.y>s.y*.86)fit();
        return;
      }
      if(inTrip&&(pt.x<29||pt.x>s.x-29||pt.y<68||pt.y>s.y*.81||map.getZoom()!==fitLevel)){
        fit();return;
      }
      if(inTrip){refresh();return}
      const focus=points.some(x=>x.id!==id&&map.latLngToContainerPoint(pos(x)).distanceTo(pt)<28);
      if(pt.x<55||pt.x>s.x-55||pt.y<90||pt.y>s.y*.77||focus){
        const zoom=focus?Math.min(11,Math.max(map.getZoom()+1.3,7.8)):map.getZoom();
        map.setView(pos(p),zoom,{animate:false});
      }
      refresh();
    });
  }
  function drift(origin,id){
    const to=place(id);if(!to)return;
    if(!isStarry()||!ui.motion||reduceMotion()){reveal(id);return}
    const s=map.getSize(),end=map.latLngToContainerPoint(pin(to));
    const from=place(origin);
    const start=from&&from!==to?map.latLngToContainerPoint(pin(from)):L.point(s.x*.18,s.y*.38);
    const middleX=(start.x+end.x)*.5,middleY=Math.max(75,Math.min(start.y,end.y)-s.y*.17);
    const flight=$('#flight');
    const arc=`M${start.x},${start.y} Q${middleX.toFixed(1)},${middleY.toFixed(1)} ${end.x},${end.y}`;
    flight.innerHTML=`<svg width="100%" height="100%" aria-hidden="true">
       <path d="${arc}" fill="none" pathLength="1" stroke="#ffe3a9" stroke-linecap="round" stroke-width="1.7"/>
       <circle r="3" fill="#fff8d4"><animateMotion dur=".92s" fill="freeze" path="${arc}" calcMode="spline" keyTimes="0;1" keyPoints="0;1" keySplines=".25 .25 .24 1"/></circle></svg>`;
    const path=$('path',flight),dot=$('circle',flight);
    path.animate([{strokeDashoffset:1,opacity:.1},{opacity:.88,offset:.37},{strokeDashoffset:0,opacity:0}],{duration:1220,easing:'ease-out',fill:'both'});
    dot.animate([{opacity:0},{opacity:1,offset:.14},{opacity:1,offset:.83},{opacity:0}],{duration:1090,fill:'both'});
    const x=Math.round((end.x-s.x*.5)*.37),y=Math.round((end.y-s.y*.49)*.29);
    if(x||y)map.panBy([x,y],{animate:true,duration:.94,easeLinearity:.28});
    flight.animate([{transform:'translate(0,0)'},{transform:`translate(${-x}px,${-y}px)`}],{duration:940,easing:'cubic-bezier(.17,.63,.35,1)',fill:'both'});
  }
  function playbackLock(lock){
    for(const h of [map.dragging,map.touchZoom,map.doubleClickZoom,map.scrollWheelZoom,map.boxZoom,map.keyboard]){
      if(h)lock?h.disable():h.enable();
    }
  }
  return {init,set,stations,drift,viewResize,redrawLabels:refresh,playbackLock,redrawSky:paintStars,fit:()=>fit(),reveal,pick,recolor:()=>{buildLand();refresh()},
    pulse:id=>requestAnimationFrame(()=>{$('[data-point="'+id+'"]')?.classList.add('bloom')})};
})();
