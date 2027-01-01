'use strict';
const navSpec=[['map','地图','map'],['trips','旅程','route'],['year','年度','calendar'],['profile','我的','person']];
function pageHeading(title,action='',kicker=''){
  return `<div class="spread"><div class="flex1">${kicker?`<div class="kicker">${h(kicker)}</div>`:''}<h2>${h(title)}</h2></div>${action}</div>`;
}
function cityRow(p,v=null,caption='',act='city',id=p.id){
  const pic=v?.photos?.[0]||visitsAt(p.id).flatMap(r=>r.photos)[0];
  const text=caption||[v?.spot,v?.text].filter(Boolean).join(' · ')||regionName(p.country,p.province);
  return btn(act,`${thumb(p,pic)}<span class="flex1"><strong>${h(shortName(p.name))}</strong><small>${h(text)}</small></span>${v?`<time>${h(dateLabel(v.date,'number'))}</time>`:''}${icon('next',15)}`,'city-row',id);
}
function tripRow(t){
  const rows=orderVisits(t.stops),n=placesFor(rows).length;
  const day=tripDays(rows);
  const sub=[day?day+' 天':'',n+' 城',t.draft?'确认顺序后连线':'查看旅行星座'].filter(Boolean).join(' · ');
  return btn('trip',`${t.cover?thumb({name:t.name},t.cover,'large'):artThumb()}<span class="flex1"><strong>${h(t.name)}${t.draft?'<span class="badge">草稿</span>':''}</strong><small>${h(sub)}</small></span>${icon('next',16)}`,'trip-row',t.id);
}
const spotLine=v=>v.spot?`<div class="visit-spot">${icon('pin',15)}<span>${h(v.spot)}</span></div>`:'';
function renderEntry(v,idx,count){
  const label=count===1?'初次点亮':!v.date||visitsAt(v.place).some(r=>!r.date)?'到访记忆':idx===count-1?'初次点亮':'第 '+(count-idx)+' 次到访';
  return `<article class="memory-entry"><div class="spread">
    <span class="when">${h(dateLabel(v.date,'number'))} <small>${label}</small></span>
    ${btn('editVisit',v.text||v.spot||v.photos.length||v.tags.length?'编辑':'补记','text-button underline',v.id)}</div>
    ${spotLine(v)}${textBody(plainText(v))}${tagButtons(visitTags(v))}
    ${v.photos.length?`<div class="gallery ${v.photos.length===1?'one':v.photos.length===2?'pair':''}">${v.photos.map((id,i)=>btn('photo',imageById(id,'旅行照片 '+(i+1)),'',v.id,`data-n="${i}"`)).join('')}</div>`:''}
  </article>`;
}
function renderCity(){
  const p=place(ui.pid);
  if(!p)return emptyState('点亮第一颗星','搜索去过的城市，或选择一张旅行照片。','add','点亮城市');
  const vs=visitsAt(p.id),w=wished(p.id),wish=!!w&&!vs.length;
  const firstDisplay=shortName(p.name),en=cityEn(p);
  const related=[...data.trips,...suggestTrips()].filter(t=>t.stops.some(id=>visit(id)?.place===p.id));
  const recent=placesFor([...data.visits].sort(recentFirst)).filter(x=>x.id!==p.id).slice(0,3);
  const echoes=p.echoes.slice().reverse();
  const hero=`<div class="city-heading">
    <div class="spread"><span class="kicker">${h(regionName(p.country,p.province))} · ${wish?'想去':vs.length+' 次到访'}</span>
    <div class="title-buttons">${!wish?ib('cityCard','share','生成单城卡片',p.id):''}${ib('editPlace','more','地点设置',p.id)}</div></div>
    <div class="name-line"><h1 class="${firstDisplay.length>5?'long':''}">${h(firstDisplay)}</h1>
    ${en&&en.toLowerCase()!==firstDisplay.toLowerCase()?`<span class="eyebrow">${h(en)}</span>`:''}</div></div>`;
  const wishedStory=w?`<div class="echo"><div class="spread"><span class="kicker">${h(dateLabel(w.date,'number'))} · ${wish?'许下愿望':'心愿已实现'}</span>${btn('editWish','编辑','text-button',p.id)}</div>${textBody(w.text)}</div>`:'';
  const extra=echoes.length?`<details open class="echoes"><summary>回声 · ${echoes.length}</summary>${echoes.map(e=>`<div class="echo">${textBody(e.text)}<div class="spread"><small>${h(e.date)}</small>${ib('dropEcho','trash','删除回声',e.id)}</div></div>`).join('')}</details>`:'';
  const recall=anniversary();
  return hero+wishedStory+vs.map((v,i)=>renderEntry(v,i,vs.length)).join('')+
    `<div class="memory-actions">${mainButton('revisit',wish?'我来到了这里':'记录一次重游',wish?'stars':'plus',p.id)}
      ${wish?'':btn('echo',icon('chat',17)+'回声','secondary',p.id)}</div>${extra}
    ${related.length?`<section class="trip-feature">${related.map(tripRow).join('')}</section>`:''}
    ${recall&&recall.place!==p.id?`<section class="block-section">${sectionHead('那年今日')}${cityRow(place(recall.place),recall,recall.text||'翻开当年的记忆')}</section>`:''}
    <section class="block-section">${sectionHead(wish?'想去清单':'最近足迹',btn('list','全部'+icon('next',14),'more-link'))}
      ${wish?pendingWishes().map(x=>cityRow(place(x.place),null,x.text)).join(''):recent.map(c=>cityRow(c,visitsAt(c.id)[0])).join('')}
      ${wish?secondary('wish','再许一个愿望','heart'):''}
    </section>`;
}
function mapPlaces(){
  if(ui.tab==='trips'&&ui.tripId){const t=findTrip(ui.tripId);if(t)return placesFor(orderVisits(t.stops))}
  if(ui.tab==='year')return placesFor(byYear(ui.year));
  if(ui.tab==='profile'||ui.tab==='trips')return allVisited();
  const vs=byYear(ui.mapYear).filter(v=>!ui.tag||visitTags(v).includes(ui.tag));
  const ps=ui.filter==='wishes'?[]:placesFor(vs);
  if(ui.filter!=='visited'&&!ui.tag&&!ui.mapYear)ps.push(...pendingWishes().map(w=>place(w.place)));
  return ps;
}
function mapStats(stats){
  if(ui.tab==='year')return `<div class="sky-title">${h(ui.year)} 年的足迹</div><span class="sky-sub">${stats.city} 座城市 · ${stats.visit} 次到访</span>`;
  if(ui.tab==='trips'&&ui.tripId){
    const t=findTrip(ui.tripId);if(t)return `<div class="sky-title">${h(cap(t.name,16))}</div><span class="sky-sub">${h(rangeLabel(orderVisits(t.stops)))} · ${t.draft?'待确认':'旅行星座'}</span>`;
  }
  if(ui.tab==='map'&&(ui.tag||ui.mapYear||ui.filter!=='visited')){
    const name=ui.tag?'#'+ui.tag:ui.mapYear?ui.mapYear+' 年':ui.filter==='all'?'全部地点':'想去清单';
    return btn('resetFilter',h(cap(name,19))+' · '+mapPlaces().length+' 城'+icon('close',14),'filter-flag');
  }
  return `<div class="metrics">${[[stats.city,'城','list'],[stats.country,'国家','regionList'],[stats.visit,'次到访','timeList']].map(([value,key,act])=>btn(act,`<b>${value}</b>${key}`)).join('')}</div>`;
}
function renderList(){
  const rows=mapPlaces().filter(p=>matchPlace(p,ui.query));
  const newest=p=>visitsAt(p.id).find(v=>(!ui.mapYear||v.date.startsWith(ui.mapYear))&&(!ui.tag||visitTags(v).includes(ui.tag)));
  const showWish=ui.filter==='wishes';
  const top=pageHeading(showWish?'想去清单':'全部足迹',ib('backCity','close','返回城市'),'共 '+rows.length+' 个地点');
  const tabs=showWish?grouped(secondary('wish','收藏想去的城市','heart'),btn('resetFilter','全部足迹','text-button')):
    grouped(...[['recent','最近'],['date','按时间'],['region','按地区']].map(([id,label])=>chip('group',label,id,ui.group===id)),ib('filter','filter','筛选'));
  let content='';
  if(ui.group==='date'&&!showWish){
    const ids=new Set(rows.map(p=>p.id));
    const vs=data.visits.filter(r=>ids.has(r.place)&&(!ui.mapYear||r.date.startsWith(ui.mapYear))&&(!ui.tag||visitTags(r).includes(ui.tag))).sort(recentFirst);
    const years=keys(vs.map(v=>v.date.slice(0,4)||'待补'));
    content=years.map(y=>{
      const inYear=vs.filter(v=>(v.date.slice(0,4)||'待补')===y);
      return `<details class="list-group" ${years[0]===y?'open':''}><summary>${h(y)} <small>${inYear.length} 次到访</small></summary>${inYear.map(v=>cityRow(place(v.place),v,'','selectVisit',v.id)).join('')}</details>`;
    }).join('');
  }else if(ui.group==='region'&&!showWish){
    const regions=keys(rows.map(p=>p.country));
    content=regions.map(c=>{
      const ps=rows.filter(p=>p.country===c),zones=keys(ps.map(p=>p.province||'其他'));
      return `<details class="list-group"><summary>${h(c)} <small>${ps.length} 座城市</small></summary>
        ${zones.sort((a,b)=>a.localeCompare(b,'zh')).map(z=>`<div class="list-heading">${h(z==='其他'?c:z)}</div>${ps.filter(p=>(p.province||'其他')===z).map(p=>cityRow(p,newest(p))).join('')}`).join('')}</details>`;
    }).join('');
  }else{
    content=rows.sort((a,b)=>recentFirst(newest(a)||wished(a.id)||{},newest(b)||wished(b.id)||{})).map(p=>cityRow(p,newest(p),showWish?wished(p.id)?.text:'')).join('');
  }
  return `<div class="stack">${top}${tabs}${ui.tag||ui.mapYear?btn('resetFilter',h(ui.tag?'#'+ui.tag:ui.mapYear+' 年')+icon('close',14),'tag'):''}<div>${content||emptyState('还没有记录','可以点亮一座城市，或收藏一个旅行愿望。',showWish?'wish':'add',showWish?'添加心愿':'点亮城市')}</div></div>`;
}
function renderProfile(){
  const s=summary(),n=pendingWishes().length;
  return `<div class="profile-head">${avatar()}<h2>${h(data.profile.name)}</h2>${muted(data.profile.slogan)}${btn('editProfile',icon('edit',14)+'编辑资料','text-button')}</div>
  <div class="profile-stats">
   ${[['list',s.city,'城市'],['timeList',s.visit,'到访'],['goTrips',data.trips.length,'旅程'],['regionList',s.country,'国家'],['album',s.photo,'照片'],['wishes',n,'想去']].map(([act,v,t])=>btn(act,`<b>${v}</b><small>${t}</small>`)).join('')}
  </div>
  ${btn('provinces',`<span>中国省级行政区</span><span>${s.province} / ${PROVINCES.length} ${icon('next',14)}</span>`,'spread grow')}
  <div class="meter"><span style="width:${s.province/PROVINCES.length*100}%"></span></div>
  ${menuRow('cards','卡片工坊','足迹、单城、旅程和年度海报','card')}
  ${menuRow('importPhotos','照片批量点亮','从拍摄日期和位置整理足迹','photo')}
  ${menuRow('files','数据与备份',Vault.warning?'临时保存模式':'本地保存 · 导入、导出与同步文件','sync')}
  ${menuRow('layers','地图外观','星空手账、夜色与晨光','layers')}
  ${menuRow('about','关于 Stary World','版本 1.0 · 地图与使用说明','stars')}`;
}
function topChrome(){
  const top=$('#top-nav'),bottom=$('#dock');
  const nav=([id,title,svg],phone)=>btn('nav',(phone?icon(svg,21):'')+title,id===ui.tab?'active':'',id,id===ui.tab?'aria-current="page"':'');
  top.innerHTML=navSpec.slice(0,3).map(n=>nav(n,false)).join('');
  bottom.innerHTML=navSpec.map((x,i)=>(i===2?btn('add',icon('plus',25),'add-dock','', 'aria-label="点亮城市"'):'')+nav(x,true)).join('');
  $('#mast-tools').innerHTML=ib('filter','filter','筛选足迹')+ib('layers','layers','地图外观')+ib('full',ui.expanded?'shrink':'full',ui.expanded?'退出全屏':'全屏星图');
  $('#user-row').innerHTML=btn('nav',`${avatar()}<span><strong>${h(data.profile.name)}</strong><small>${h(data.profile.slogan)}</small></span>`,'person','profile','aria-label="我的主页"')+ib('cards','share','卡片工坊','','tinted')+ib('files','sync','数据与备份','','tinted');
  $('#global-search').innerHTML=btn('search',icon('find',18)+'<span class="flex1">搜索城市、日期或记忆</span><kbd>/</kbd>','search-main');
  $('#sky-tools').innerHTML=`<div class="tools">${ib('zoomIn','plus','放大')+ib('zoomOut','minus','缩小')}</div>${ib('fit','aim','回到当前足迹','','glass')}${ib('global','world','查看世界','','glass optional')}`;
  $('#sky-actions').innerHTML=btn('add',icon('plus',20)+'点亮城市','sun-button');
  $('#storage-status').hidden=!Vault.warning;$('#storage-status').textContent=Vault.warning;
}
let lastShown='';
function render({fit=false,scroll=false}={}){
  if(ui.tab==='map'&&ui.page==='city'&&ui.pid&&ui.pid!==lastShown&&!Vault.warning){
    lastShown=ui.pid;Vault.setting('lastPlace',ui.pid).catch(()=>{});
  }
  document.body.dataset.tab=ui.tab;
  document.title=data.profile.name+' · Stary World';
  topChrome();
  if(ui.tab==='trips'&&ui.tripId&&!findTrip(ui.tripId))ui.tripId='';
  const panel=$('#panel'),last=panel.scrollTop;
  const view=ui.tab==='trips'?renderTrips():ui.tab==='year'?renderYear():ui.tab==='profile'?renderProfile():ui.page==='list'?renderList():renderCity();
  panel.innerHTML=view;panel.scrollTop=scroll?0:last;
  const trip=ui.tab==='trips'&&ui.tripId?findTrip(ui.tripId):null;
  $('#map-summary').innerHTML=mapStats(summary(ui.tab==='year'?byYear(ui.year):data.visits));
  const selected=trip?visit(ui.tripStop)?.place||'':ui.tab==='map'&&ui.page==='city'?ui.pid:'';
  document.body.classList.toggle('on-trip',!!trip);
  StarMap.set(mapPlaces(),selected,trip&&!trip.draft?orderVisits(trip.stops).map(v=>v.place):[],fit);
}
function navigate(tab,extra=''){
  dismiss(false);fullscreen(false);clearFilters();
  ui.tab=tab;ui.query='';ui.tripId=tab==='trips'?extra:'';ui.tripStop='';
  if(tab==='year')ui.year=extra||byYear('').filter(v=>v.date).sort(recentFirst)[0]?.date.slice(0,4)||String(yearNow());
  if(tab==='map'){
    ui.page='city';
    if(!visitsAt(ui.pid).length)ui.pid=allVisited()[0]?.id||pendingWishes()[0]?.place||'';
    if(!visitsAt(ui.pid).length&&wished(ui.pid))ui.filter='wishes';
  }
  sheet(tab==='profile'||tab==='trips'&&!ui.tripId);
  render({fit:true,scroll:true});
}
function openList(group='recent',reset=false){
  dismiss(false);
  ui.tab='map';ui.page='list';ui.group=group;ui.query='';ui.region='';ui.listYear='';
  if(reset)clearFilters();
  fullscreen(false);sheet(true);render({fit:true,scroll:true});
}
function preferences(){
  return {theme:ui.theme,art:ui.art,labels:ui.labels,mode:ui.mode};
}
function layerPanel(){
  dialog('地图外观',`<div class="stack">
    ${sectionHead('主题')}<div class="three">${[['paper','星空手账'],['night','夜色'],['dawn','晨光']].map(([id,l])=>btn('theme',`<i class="theme-dot ${id}"></i>${l}`,'theme-choice '+(ui.theme===id?'chosen':''),id)).join('')}</div>
    <div class="small-divider"></div>
    ${grouped(chip('mapMode','地理底图','atlas',ui.mode==='atlas','map'),chip('mapMode','纯星图','stars',ui.mode==='stars','stars'))}
    ${switchLabel('show-art','江南水岸',ui.art,'星空、月亮与水岸插画')}
    ${switchLabel('show-labels','城市名称',ui.labels,'密集区域会自动避让')}
    ${muted('星点表示到访，空心星表示想去。数字表示附近有多座城市，点击可放大。')}
  </div>`,mainButton('close','完成'));
  for(const [key,field] of [['art','#show-art'],['labels','#show-labels']])$(field).onchange=e=>{ui[key]=e.target.checked;applyLook()};
}
function applyLook(){
  document.documentElement.dataset.theme=ui.theme;StarMap.recolor();render({fit:true});
  Vault.setting('appearance',preferences()).catch(()=>{});
}
function filters(){
  const years=keys(data.visits.map(v=>v.date.slice(0,4))).sort().reverse();
  const tags=keys(data.visits.flatMap(visitTags));
  dialog('筛选星图',`<div class="stack">
    ${grouped(chip('selectFilter','去过','visited',ui.filter==='visited'&&!ui.tag&&!ui.mapYear,'star'),chip('selectFilter','想去','wishes',ui.filter==='wishes','heart'),chip('selectFilter','去过和想去','all',ui.filter==='all'))}
    ${sectionHead('按年份')}${grouped(...years.map(y=>chip('filterYear',y,y,y===ui.mapYear)))}
    ${sectionHead('按记忆标签') }<div class="tag-list">${tags.map(t=>btn('filterTag','#'+h(t),'tag',t)).join('')||muted('在记忆中添加 #关键词 后可在此筛选。')}</div>
   </div>`,secondary('resetFilter','清除筛选','undo'));
}
function showFiltered(mode,tag='',year=''){
  dismiss(false);ui.filter=mode;ui.tag=tag;ui.mapYear=year;
  ui.tab='map';ui.page='list';ui.query='';ui.group='recent';fullscreen(false);sheet(false);
  render({fit:true,scroll:true});
}
Object.assign(actions,{
  nav:id=>navigate(id),home:()=>navigate('map'),list:()=>openList(),timeList:()=>openList('date',true),regionList:()=>openList('region',true),
  backCity:()=>navigate('map'),goTrips:()=>navigate('trips'),selectVisit:id=>{const row=visit(id);if(!row)return;openCity(row.place);const target=$('#panel [data-act="editVisit"][data-id="'+id+'"]');target?.scrollIntoView({block:'nearest'})},
  group:id=>{ui.group=id;render({scroll:true})},filter:filters,selectFilter:id=>showFiltered(id),wishes:()=>showFiltered('wishes'),
  filterTag:id=>showFiltered('visited',id),filterYear:id=>showFiltered('visited','',id),
  resetFilter:()=>{dismiss(false);navigate('map')},
  layers:layerPanel,theme:id=>{ui.theme=id;applyLook();layerPanel()},mapMode:id=>{ui.mode=id;applyLook();layerPanel()},
  provinces:()=>{
    const landed=keys(allVisited().filter(p=>p.country===CN).map(p=>p.province)).filter(v=>PROVINCES.includes(v));
    dialog('省级行政区 · '+landed.length+' / '+PROVINCES.length,`<div class="stack">${muted('点选省区，查看足迹或寻找下一颗星。')}<div class="tag-list">${PROVINCES.map(p=>chip('province',p,p,landed.includes(p),landed.includes(p)?'check':'')).join('')}</div></div>`);
  },
  province:id=>openFinder('search',id),
  album:()=>{
    const ids=photosFor([...data.visits].sort(recentFirst));
    dialog('旅行相册',ids.length?`<div class="gallery">${ids.map((id,i)=>btn('albumOpen',imageById(id,'照片 '+(i+1)),'',String(i))).join('')}</div>`:emptyState('还没有照片','随一条足迹放进一张照片，或从相册批量点亮。','importPhotos','选择照片'));
  },
  albumOpen:i=>showPhoto(photosFor([...data.visits].sort(recentFirst)),+i),
  about:()=>dialog('Stary World · 1.0',`<div class="stack"><h3>每一颗星，都藏着一段故事。</h3>
    <p>点星星读记忆，点击带数字的星群放大。通过「＋」记录新城市、重游或心愿。电脑上可按 / 搜索，右键地图选点。</p>
    <p>旅程草稿按相邻日期归组。确认站点与顺序后才会连线，连线只表示到访先后。</p>
    <p>记录保存在本机当前浏览器中。移动文件、切换浏览器或清理站点数据前，请先导出含照片的备份。</p>
    <p class="hint">离线地理示意采用 Natural Earth 1:50m 与 1:10m 城市数据，边界与城市位置仅供旅行记录参考。地图渲染 Leaflet，照片信息读取 exifr。完整来源见目录内说明。</p>
   </div>`,mainButton('files','数据与备份','sync'))
});
document.addEventListener('keydown',e=>{
  if(ui.tab==='trips'&&ui.tripStop&&!document.querySelector('dialog[open]')&&!ui.picking&&!e.target.closest('input,textarea,select,#map')){
    const t=findTrip(ui.tripId);
    if(t&&['ArrowRight','ArrowLeft'].includes(e.key)){
      const next=t.stops[t.stops.indexOf(ui.tripStop)+(e.key==='ArrowRight'?1:-1)];
      e.preventDefault();if(next)showStop(next);return;
    }
    if(t&&e.key==='Escape'&&!ui.expanded){navigate('trips',t.id);return}
  }
  if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
    if(ui.picking)actions.cancelPick();
    else if(ui.expanded)actions.full();
    else if(document.body.classList.contains('sheet-up'))sheet(false);
    return;
  }
  if(!document.querySelector('dialog[open]')&&!ui.picking&&e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    e.preventDefault();openFinder('search');
  }
});
let dragStart=null;
$('#handle').addEventListener('pointerdown',e=>{dragStart=e.clientY;$('#handle').setPointerCapture(e.pointerId)});
$('#handle').addEventListener('pointerup',e=>{
  if(dragStart!=null&&Math.abs(e.clientY-dragStart)>14){
    sheet(e.clientY<dragStart);
    $('#handle').addEventListener('click',e=>e.stopPropagation(),{once:true});
  }
  dragStart=null;
});
async function boot(){
  await Vault.init();
  const a=await Vault.pref('appearance').catch(()=>null);
  if(a){
    if(['paper','night','dawn'].includes(a.theme))ui.theme=a.theme;
    ui.mode=a.mode==='stars'?'stars':'atlas';ui.art=a.art!==false;ui.labels=a.labels!==false;
  }
  document.documentElement.dataset.theme=ui.theme;
  lastShown=await Vault.pref('lastPlace').catch(()=>null)||'';
  const first=place(lastShown)||allVisited().find(p=>shortName(p.name)==='杭州')||placesFor([...data.visits].sort(recentFirst))[0]||data.places[0];
  ui.pid=first?.id||'';
  if(first&&wished(first.id)&&!visitsAt(first.id).length)ui.filter='wishes';
  StarMap.init();render({fit:true});$('#splash').hidden=true;
}
boot().catch(e=>{
  console.error(e);
  $('#splash span').textContent='未能展开星图。请确认已完整解压文件夹，再用 Edge 或 Chrome 打开。'+e.message;
});
