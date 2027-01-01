'use strict';
let studio=null;
function scopeOptions(scope){
  if(scope==='stage'||scope==='companion')return collectionItems(scope).filter(([id])=>collectionRows(scope,id).length);
  if(scope==='year')return keys(data.visits.map(v=>v.date.slice(0,4))).sort().reverse().map(y=>[y,y+' 年']);
  if(scope==='city')return placesFor(data.visits.slice().sort(recentFirst)).map(p=>[p.id,cityLabel(p)]);
  if(scope==='trip')return data.trips.map(t=>[t.id,t.name]);
  return [['all','所有足迹']];
}
function cardSource(s){
  let rows=[...data.visits].sort(recentFirst),title='我的旅行星图',label='',route=[],coordinate='',extra='',focus=null,trip=null;
  if(s.scope==='year'){
    rows=byYear(s.item).sort(recentFirst);
    title=s.item+' · 旅行年鉴';label='年度足迹';
  }
  if(s.scope==='city'){
    focus=place(s.item);
    if(focus){
      rows=visitsAt(focus.id);title=shortName(focus.name);label=regionName(focus.country,focus.province);
      coordinate=coordsText(focus);
    }
  }
  if(s.scope==='trip'){
    trip=data.trips.find(t=>t.id===s.item);
    if(trip){rows=orderVisits(trip.stops);title=trip.name;route=rows.map(v=>place(v.place));extra=trip.text}
  }
  if(s.scope==='stage'||s.scope==='companion'){
    rows=collectionRows(s.scope,s.item);
    if(s.scope==='stage'){
      title=collectionTitle(s.scope,s.item);label='人生阶段';
    }else{
      title=s.item===SOLO?'一个人的旅行':s.showPartner?companionName(s.item):'我们的旅行星座';
      label=s.item===SOLO?'独行足迹':'共同足迹';
      route=collectionLine(rows).map(place);
    }
  }
  const stats=summary(rows);
  const dates=rangeLabel(rows);
  const tags=keys(rows.flatMap(visitTags)).slice(0,4);
  const words=extra||rows.map(plainText).find(Boolean)||rows.map(v=>momentCaption(bestMoment(v))).find(Boolean)||tags.map(t=>'#'+t).join('  ');
  const provinces=stats.province?[stats.province,'个省级行政区']:null;
  const years=keys(rows.map(r=>r.date.slice(0,4)));
  let band=[[stats.city,'座城市'],[stats.country,'个国家'],provinces||(years.length>1?[years.length,'个旅行年份']:[stats.visit,'次到访'])];
  if(s.scope==='trip'){
    const days=tripDays(rows);
    band=[[stats.city,'座城市'],days?[days,'天']:[stats.visit,'次到访']];
    if(stats.photo&&s.showPhotos)band.push([stats.photo,'张照片']);
    else if(stats.country>1)band.push([stats.country,'个国家']);
    else if(provinces&&stats.province>1)band.push(provinces);
  }
  if(s.scope==='year'){
    const f=yearFacts(s.item),months=f.months.filter(Boolean).length;
    band=[[stats.city,'座城市']];
    if(f.revisits)band.push([f.revisits,'次重游']);else if(provinces)band.push(provinces);
    if(months)band.push([months,'个出发月份']);else if(stats.country>1)band.push([stats.country,'个国家']);
  }
  if(s.scope==='stage'||s.scope==='companion'){
    band=[[stats.city,'座城市'],[stats.visit,'次到访'],stats.days?[stats.days,'个旅行日']:[stats.country,'个国家']];
  }
  if(focus){
    band=[[stats.visit,'次到访']];
    if(stats.photo&&s.showPhotos)band.push([stats.photo,'张照片']);
    if(s.showWords&&tags.length)band.push([keys(rows.flatMap(visitTags)).length,'个关键词']);
    if(!stats.photo&&years.length>1)band.push([years.length,'个旅行年份']);
  }
  return {rows,title,label,route,coordinate,stats:band,dates,words,photos:keys([trip?.cover,...photosFor(rows)])};
}
function openStudio(scope='all',item='all'){
  if(!data.visits.length){toast('先记录一次到访，再生成足迹卡。');return}
  const initial={scope,item,theme:'star',ratio:'portrait',title:'',showName:true,showDate:true,showWords:false,showCoords:false,showPartner:false,showPhotos:true,uncropped:true,ids:[],canvas:null,seq:0};
  studio=initial;refreshStudio(true);
}
function refreshStudio(reset=false){
  const s=studio;
  const options=scopeOptions(s.scope);
  if(!options.some(([key])=>key===s.item))s.item=options[0]?.[0]||'all';
  if(reset)s.showPartner=false;
  const src=cardSource(s);
  const canUsePhoto=s.theme==='paper'||s.scope==='city';
  if(reset){s.title=src.title;s.ids=src.photos.slice();s.showCoords=false;s.showWords=false}
  const scopeSelect=[['all','全部'],['city','单城'],['trip','旅程'],['year','年度'],['stage','阶段'],['companion','同行']];
  const controls=`<div class="poster-controls stack">
    <div><span class="form-label">分享范围</span><div class="date-types">${scopeSelect.map(([k,t])=>btn('scope',t,'chip'+(k===s.scope?' active':''),k,scopeOptions(k).length?'':'disabled title="请先记录对应的足迹"')).join('')}</div>
    ${s.scope!=='all'?`<select id="card-item" aria-label="选择分享内容">${options.map(([id,label])=>option(id,label,s.item)).join('')}</select>`:''}</div>
    ${field('标题',`<input id="card-title" value="${h(s.title)}" maxlength="48" placeholder="${h(src.title)}">`)}
    <div><span class="form-label">卡片样式</span><div class="date-types">${chip('template','星空','star',s.theme==='star','stars')}${chip('template','明信片','paper',s.theme==='paper','card')}</div>
      <div class="date-types">${chip('ratio','3 ∶ 4','portrait',s.ratio==='portrait')}${chip('ratio','9 ∶ 16','tall',s.ratio==='tall')}</div>
    </div>
    <div class="privacy-picks">${switchLabel('share-name','显示昵称',s.showName)}
    ${s.scope==='companion'&&s.item!==SOLO?switchLabel('share-person','在标题里写出同行人',s.showPartner,'默认隐藏同行人称呼'):''}
    ${switchLabel('share-date','显示到访日期',s.showDate)}
    ${src.words?switchLabel('share-text','显示记忆或关键词',s.showWords):''}
    ${src.coordinate?switchLabel('share-coord','显示城市坐标',s.showCoords):''}
    ${canUsePhoto&&s.ids.length?switchLabel('share-photos','使用旅行照片',s.showPhotos):''}</div>
    ${canUsePhoto&&s.ids.length?`<div id="poster-photos"></div>`:''}
    ${muted('只生成预览里看得见的内容。保存前请确认日期、照片和记忆是否适合公开。')}
    </div>`;
  const save=mainButton('exportCard','保存 PNG','download');
  dialog('卡片工坊',`<div class="studio-body"><div id="poster-stage"><span>正在绘制星图…</span></div>${controls}</div>`,
    `<small id="poster-size">1080 × ${s.ratio==='tall'?'1920':'1440'}</small>${navigator.share&&navigator.canShare?ib('shareCard','share','调用系统分享'):''}${save}`,'card-dialog',()=>{studio=null});
  if($('#card-item'))$('#card-item').onchange=e=>{s.item=e.target.value;refreshStudio(true)};
  $('#card-title').oninput=e=>{s.title=e.target.value;paintCard()};
  if($('#share-person'))$('#share-person').onchange=e=>{
    s.showPartner=e.target.checked;s.title=cardSource(s).title;
    $('#card-title').value=s.title;paintCard();
  };
  for(const [id,key] of [['share-name','showName'],['share-date','showDate'],['share-text','showWords'],['share-coord','showCoords'],['share-photos','showPhotos']]){
    const el=$('#'+id);
    if(el)el.onchange=()=>{s[key]=el.checked;drawPosterPhotos();paintCard()};
  }
  drawPosterPhotos();paintCard();
}
function drawPosterPhotos(){
  const area=$('#poster-photos'),s=studio;if(!area)return;
  area.hidden=!s.showPhotos;
  area.innerHTML=switchLabel('full-shot','保留完整画面',s.uncropped)+
    (s.ids.length>1?muted(s.theme==='star'?'点选一张照片作为封面。':'点选照片移到首位，按顺序使用前 6 张。')+`<div class="tag-list">${s.ids.map((id,i)=>btn('cover',imageById(id,'设为首图'),'poster-thumb'+(i===0?' chosen':''),id)).join('')}</div>`:'');
  $('#full-shot').onchange=e=>{s.uncropped=e.target.checked;paintCard()};
}
async function paintCard(){
  const s=studio,seq=++s.seq,src=cardSource(s);
  s.canvas=null;
  const save=$('[data-act=exportCard]'),share=$('[data-act=shareCard]');
  if(save)save.disabled=true;if(share)share.disabled=true;
  try{
    const c=await drawPoster({title:s.title.trim()||src.title,sub:[src.label,s.showDate&&src.dates!=='日期待补'?src.dates:''].filter(Boolean).join('   ·   '),
     words:s.showWords?src.words:'',placeList:placesFor(src.rows),route:src.route,photos:s.showPhotos?s.ids:[],
     stats:src.stats,theme:s.theme,ratio:s.ratio,author:s.showName?data.profile.name:'',coordinate:s.showCoords?src.coordinate:'',scope:s.scope,uncropped:s.uncropped});
    if(studio!==s||s.seq!==seq||!$('#poster-stage'))return;
    c.setAttribute('aria-label','分享卡片预览，'+(s.title||src.title));
    $('#poster-stage').replaceChildren(c);s.canvas=c;
    if(save)save.disabled=false;if(share)share.disabled=false;
  }catch(e){if(studio===s&&s.seq===seq)reportError(e)}
}
async function exportCard(share=false){
  const s=studio;
  if(!s?.canvas)return;
  const blob=await new Promise(res=>s.canvas.toBlob(res,'image/png'));
  if(!blob)throw new Error('图片生成失败，请重试。');
  const name='Stary-World-'+s.scope+'-'+today()+'.png';
  if(share){
    const file=new File([blob],name,{type:'image/png'});
    if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:s.title});return}
    throw new Error('此浏览器不能分享图片，请先保存 PNG。');
  }
  saveBlob(blob,name);
  const tip=$('#poster-size');if(tip)tip.textContent='PNG 已生成';
}
Object.assign(actions,{
  cards:()=>openStudio(),tripCard:id=>openStudio('trip',id),cityCard:id=>openStudio('city',id),yearCard:y=>openStudio('year',y),
  scope:id=>{studio.scope=id;studio.item='';refreshStudio(true)},
  template:id=>{studio.theme=id;refreshStudio()},ratio:id=>{studio.ratio=id;refreshStudio()},
  cover:id=>{studio.ids=[id,...studio.ids.filter(x=>x!==id)];drawPosterPhotos();paintCard()},
  exportCard:()=>exportCard(),shareCard:()=>exportCard(true)
});
