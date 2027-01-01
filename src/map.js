'use strict';
const StarMap=(()=>{
  let map,renderer,layers,marks,lines,tapMarker,ro,fitLevel=4,points=[],pathIds=[],active='',pointsKey='',pickHandler=null,selected=null;
  const sky=$('#sky');
  let artSeed=1917;
  function paintStars(){
    const cv=$('#stars'),w=sky.clientWidth,h=sky.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2);
    cv.width=w*ratio;cv.height=h*ratio;
    const c=cv.getContext('2d');c.scale(ratio,ratio);
    artSeed=1931;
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
    const dawn=ui.theme==='dawn',base={interactive:false,renderer,smoothFactor:.7,lineCap:'round',lineJoin:'round'};
    const shapes=(rows,style)=>{
      L.geoJSON(rows.map(row=>({type:row.at(-2),coordinates:row.at(-1)})),{...base,style:{...base,...style}}).addTo(layers);
    };
    shapes(ATLAS.land,{color:color('coast'),fillColor:color('mapland'),weight:1.05,opacity:dawn?.7:.48,fillOpacity:dawn?.49:.19});
    shapes(ATLAS.provinces,{color:color('border'),fill:false,weight:.72,opacity:dawn?.32:.27});
    shapes(ATLAS.water,{color:color('river'),fillColor:dawn?'#b6d5de':'#0b314d',weight:.6,opacity:.4,fillOpacity:.68});
    shapes(ATLAS.rivers,{color:color('river'),weight:.85,opacity:dawn?.54:.26});
    if(ui.mode==='atlas')layers.addTo(map);
  }
  const pos=p=>L.latLng(Math.max(-85,Math.min(85,p.lat)),p.lng);
  function padding(){
    const size=map.getSize(),mob=isMobile();
    const top=mob?(ui.tab==='map'?96:127):Math.min(size.y*.29,ui.tab==='map'?150:175);
    const bottom=ui.art?Math.min(size.y*(mob?.24:.237),parseFloat(getComputedStyle($('#shore')).height)+8):42;
    return {paddingTopLeft:[Math.min(size.x*.18,mob?52:98),Math.min(size.y*(mob?.39:.3),top)],paddingBottomRight:[Math.min(size.x*.19,mob?60:108),bottom],animate:false};
  }
  function fit(which=points){
    if(!map||ui.picking)return;
    map.invalidateSize({pan:false,animate:false});
    const ps=which.filter(Boolean);
    if(ps.length){
      const bounds=L.latLngBounds(ps.map(pos));
      map.fitBounds(bounds,{...padding(),maxZoom:ps.length>1?10:7});
    }else map.setView([34,105],3.6,{animate:false});
    fitLevel=map.getZoom();
    refresh();
  }
  const pinSvg='<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M15 0 Q16.4 13.2 30 15 Q16.4 16.6 15 30 Q13.6 16.6 0 15 Q13.6 13.2 15 0Z"/></svg>';
  const ranks=new WeakMap();
  function rank(p){
    if(!ranks.has(p))ranks.set(p,BASE_CITIES.find(c=>placeMatch(c,p))?.pop||0);
    return ranks.get(p);
  }
  function refresh(){
    if(!map||!map._loaded)return;
    lines.clearLayers();marks.clearLayers();
    const z=map.getZoom(),size=map.getSize(),mob=isMobile();
    const close=ui.picking||z>fitLevel+1.2;
    sky.classList.toggle('depth',close);
    sky.classList.toggle('flat',!ui.art);
    const riskBottom=ui.art&&!close?size.y-$('#shore').getBoundingClientRect().height*.55:size.y-18;
    const horizon=ui.art&&!close?size.y-$('#shore').getBoundingClientRect().height*.65:size.y-15;
    const occupied=[];
    const groups=[];
    const route=pathIds.map(place).filter(Boolean);
    if(route.length>1){
      const coords=route.map(pos);
      L.polyline(coords,{color:ui.theme==='dawn'?'#975820':'#ffdc94',weight:2,dashArray:'4 7',opacity:.95,interactive:false,className:'travel-link'}).addTo(lines);
    }
    const repeated=new Map(),wanted=new Set(pendingWishes().map(w=>w.place));
    for(const v of data.visits)repeated.set(v.place,(repeated.get(v.place)||0)+1);
    const ordered=[...points].sort((a,b)=>(b.id===active)-(a.id===active)||rank(b)-rank(a));
    const reviewing=ui.tab==='trips'&&ui.tripId&&points.length<=12;
    const r=reviewing?24:mob?33:29;
    for(const p of ordered){
      const pt=map.latLngToContainerPoint(pos(p));
      if(pt.x< -36||pt.x>size.x+36||pt.y< -36||pt.y>size.y+36)continue;
      const nearby=groups.find(g=>reviewing?pt.distanceTo(g.pt)<r:Math.abs(pt.x-g.pt.x)<r&&Math.abs(pt.y-g.pt.y)<r);
      if(nearby)nearby.members.push(p);
      else groups.push({pt,p,members:[p]});
    }
    const pad=mob?13:14;
    const summaryRect=$('#map-summary').getBoundingClientRect();
    occupied.push([0,0,summaryRect.right+8,summaryRect.bottom+4]);
    const moon=$('#moon').getBoundingClientRect();
    if(ui.art&&!close)occupied.push([moon.left-8,moon.top-8,moon.right+8,moon.bottom+8]);
    for(const {pt} of groups)occupied.push([pt.x-pad,pt.y-pad,pt.x+pad,pt.y+pad]);
    function free(box){
      return box[0]>6&&box[2]<size.x-6&&box[1]>(mob?42:60)&&box[3]<horizon&&
        !occupied.some(other=>box[0]<other[2]&&box[2]>other[0]&&box[1]<other[3]&&box[3]>other[1]);
    }
    // Label the outermost isolated stars as well as the larger groups.
    for(const g of groups){
      const nearest=Math.min(...groups.filter(q=>q!==g).map(q=>q.pt.distanceTo(g.pt)));
      g.priority=(g.p.id===active?1000:0)+Math.min(100,nearest)*.73+Math.log2(rank(g.p)+1)*2.5+Math.sqrt(g.members.length)*3;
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
      if(ui.labels&&(selected||labelCount<(mob?7:13)||groups.length<=(mob?8:15)||close)){
        const width=Math.max(34,Math.min(115,Array.from(label).length*(selected?16:13)+10));
        const split=isCluster?27:selected||visited?23:16;
        const left=[pt.x-width-split,pt.y-12,pt.x-split,pt.y+12],right=[pt.x+split,pt.y-12,pt.x+width+split,pt.y+12];
        const below=[pt.x-width/2,pt.y+split,pt.x+width/2,pt.y+split+23];
        const above=[pt.x-width/2,pt.y-split-23,pt.x+width/2,pt.y-split];
        const order=pt.x<size.x*.5?[left,right,below,above]:[right,left,below,above];
        const rect=order.find(free);
        if(rect){
          labelCount++;occupied.push(rect);
          markerText=`<span class="map-name" style="left:${rect[0]-pt.x+17}px;top:${rect[1]-pt.y+17}px;width:${width}px">${h(label)}</span>`;
        }
      }
      const badge=isCluster?`<b>${members.length}</b>`:'';
      const star=L.divIcon({className:classes,html:`<i>${pinSvg}</i>${badge}${markerText}`,iconSize:[34,34],iconAnchor:[17,17]});
      const description=isCluster?members.map(v=>shortName(v.name)).join('、')+' · 共 '+members.length+' 城':label+(hollow?' · 想去':'');
      const marker=L.marker(pos(p),{icon:star,title:description,interactive:!ui.picking,keyboard:!ui.picking,
        alt:description,autoPanOnFocus:false,riseOnHover:true,zIndexOffset:selected?1800:0}).addTo(marks);
      const node=marker.getElement();
      if(node){node.dataset.point=p.id;node.setAttribute('aria-label',description)}
      marker.on('click',()=>{
        if(ui.picking)return;
        if(isCluster){
          if(map.getZoom()>11||members.every(m=>distance(m,p)<.3)){
            dialog('选择地点',members.map(item=>menuRow('city',item.name,regionName(item.country,item.province),'pin',item.id)).join(''));
          }else{
            map.fitBounds(L.latLngBounds(members.map(pos)),{...padding(),maxZoom:Math.min(13,z+3)});
            if(map.getZoom()<=z)map.setView(pos(p),Math.min(14,z+2),{animate:false});
          }
        }else{
          if(ui.tab==='trips'&&ui.tripId){
            const t=findTrip(ui.tripId);
            const ids=t?.stops.filter(id=>visit(id)?.place===p.id);
            if(ids?.length){
              const i=ids.indexOf(ui.tripStop);
              showStop(ids[(i+1)%ids.length]);return;
            }
          }
          const keep=ui.tab==='map'&&(ui.tag||ui.mapYear||ui.filter==='all');
          if(keep){
            ui.pid=p.id;ui.page='city';ui.query='';sheet(false);fullscreen(false);render({scroll:true});
          }else openCity(p.id);
        }
      });
    }
    if(ui.mode==='atlas'&&ui.labels&&(z>5.8||!groups.length)&&ui.tab!=='trips'){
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
  }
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
  Object.assign(actions,{
    zoomIn:()=>map.zoomIn(1),zoomOut:()=>map.zoomOut(1),fit:()=>{if(ui.picking)map.setView([31,104],3.2);else fit()},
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
    map.on('moveend',refresh);
    map.on('click',e=>{
      if(!ui.picking)return;
      const {lat,lng}=e.latlng.wrap();
      selected=nearestCity(Number(lat.toFixed(5)),Number(lng.toFixed(5)),data.places);
      drawPickMarker();showPick();
    });
    map.on('contextmenu',e=>{
      if(ui.picking||modal.open)return;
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
    points=ps;active=sel;pathIds=route;
    const key=ps.map(p=>p.id).join('|')+route.join('|');
    if(ui.mode==='atlas'&&!map.hasLayer(layers))layers.addTo(map);
    if(ui.mode!=='atlas'&&map.hasLayer(layers))map.removeLayer(layers);
    if(doFit||pointsKey!==key)fit();
    else refresh();
    pointsKey=key;
  }
  function reveal(id,inTrip=false){
    const p=place(id);if(!p)return;
    requestAnimationFrame(()=>{
      map.invalidateSize({animate:false});
      const pt=map.latLngToContainerPoint(pos(p)),s=map.getSize();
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
  return {init,set,fit:()=>fit(),reveal,pick,recolor:()=>{buildLand();refresh()},
    pulse:id=>requestAnimationFrame(()=>{$('[data-point="'+id+'"]')?.classList.add('bloom')})};
})();
