'use strict';
const navSpec=[['map','地图','map'],['trips','旅程','route'],['year','时光','calendar'],['profile','我的','person']];
function pageHeading(title,action='',kicker=''){
  return `<div class="spread"><div class="flex1">${kicker?`<div class="kicker">${h(kicker)}</div>`:''}<h2>${h(title)}</h2></div>${action}</div>`;
}
function cityRow(p,v=null,caption='',act='city',id=p.id){
  const pic=v?.photos?.[0]||visitsAt(p.id).flatMap(r=>r.photos)[0];
  const text=caption||[v?.spot,v?.text,momentCaption(bestMoment(v))].filter(Boolean).join(' · ')||regionName(p.country,p.province);
  return btn(act,`${thumb(p,pic)}<span class="flex1"><strong>${h(shortName(p.name))}</strong><small>${h(text)}</small></span>${v?`<time>${h(dateLabel(v.date,'number'))}</time>`:''}${icon('next',15)}`,'city-row',id);
}
function tripRow(t){
  const rows=orderVisits(t.stops),n=placesFor(rows).length;
  const day=tripDays(rows);
  const sub=[day?day+' 天':'',n+' 城',t.draft?'确认顺序后连线':'查看旅行星座'].filter(Boolean).join(' · ');
  return btn('trip',`${t.cover?thumb({name:t.name},t.cover,'large'):artThumb()}<span class="flex1"><strong>${h(t.name)}${t.draft?'<span class="badge">草稿</span>':''}</strong><small>${h(sub)}</small></span>${icon('next',16)}`,'trip-row',t.id);
}
const spotLine=v=>v.spot?`<div class="visit-spot">${icon('pin',15)}<span>${h(v.spot)}</span></div>`:'';

function mapPlaces(){
  if(WriteQueue.active)return WriteQueue.points();
  if(ui.tab==='trips'&&ui.tripId){const t=findTrip(ui.tripId);if(t)return placesFor(orderVisits(t.stops))}
  if(ui.tab==='year')return ui.lens==='companion'&&ui.lensId?collectionLine(timeRows()).map(place):placesFor(timeRows());
  if(ui.tab==='profile'||ui.tab==='trips')return allVisited();
  const vs=byYear(ui.mapYear).filter(v=>!ui.tag||visitTags(v).includes(ui.tag));
  const ps=ui.filter==='wishes'?[]:placesFor(vs);
  if(ui.filter!=='visited'&&!ui.tag&&!ui.mapYear)ps.push(...pendingWishes().map(w=>place(w.place)));
  return ps;
}
function mapStats(stats){
  if(WriteQueue.active)return WriteQueue.stats();
  if(withinCollection())return timeHeading();
  if(ui.tab==='year')return `<div class="sky-title">${h(ui.year)} 年的足迹</div><span class="sky-sub">${stats.city} 座城市 · ${stats.visit} 次到访</span>`;
  if(ui.tab==='trips'&&ui.tripId){
    const t=findTrip(ui.tripId);if(t)return `<div class="sky-title">${h(cap(t.name,16))}</div><span class="sky-sub">${h(rangeLabel(orderVisits(t.stops)))} · ${t.draft?'待确认':'旅行星座'}</span>`;
  }
  if(ui.tab==='map'&&(ui.tag||ui.mapYear||ui.filter!=='visited')){
    const name=ui.tag?'#'+ui.tag:ui.mapYear?ui.mapYear+' 年':ui.filter==='all'?'全部地点':'想去清单';
    return btn('resetFilter',h(cap(name,19))+' · '+mapPlaces().length+' 城'+icon('close',14),'filter-flag');
  }
  return `<div class="metrics">${[[stats.country,'国家','regionList'],[stats.city,'城','list']].map(([value,key,act])=>btn(act,`<b>${value}</b>${key}`)).join('')}</div>`;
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
  const s=summary(),inbox=inboxOf(data).length,unfinished=WriteQueue.total();
  const tool=(act,label,symbol,id='',hint='')=>btn(act,icon(symbol,17)+'<span>'+h(label)+'</span>'+(hint?'<small>'+h(hint)+'</small>':''),'me-tool',id);
  const group=(key,label,symbol,items,extra='')=>`<details class="me-group" name="profile-tools" data-group="${key}">
    <summary>${icon(symbol,19)}<span>${label}</span>${extra?'<small>'+h(extra)+'</small>':''}${icon('down',15)}</summary>
    <div class="me-drawer">${items.join('')}</div></details>`;
  const first=data.visits.find(v=>shortName(place(v.place).name)==='杭州')||data.visits[0];
  const posters=first?`<div class="me-shelf">
    ${btn('passport','<span>旅行护照</span>'+Passport.miniature(),'me-poster me-pass')}
    ${btn('cityFilm','<span>城市胶片</span><i class="me-reel" aria-hidden="true"><img alt="" src="'+Editions.stripImage(place(first.place),first.date)+'"></i>','me-poster me-film')}
    </div>`:'';
  return `<section class="me-page" aria-label="我的主页">
    <header class="me-name">${avatar()}<div class="flex1"><h2>${h(data.profile.name)}</h2>${data.profile.slogan?muted(data.profile.slogan):''}</div>${ib('editProfile','edit','编辑资料')}</header>
    <div class="me-counts">${btn('regionList','<b>'+s.country+'</b> 国家')}${btn('list','<b>'+s.city+'</b> 城')}${btn('profileStats','全部统计'+icon('next',13),'me-more')}</div>
    ${posters}
    <div class="me-menu">
    ${group('journal','整理手账','edit',[
      inbox?tool('photoInbox','待整理照片','tray','',inbox+' 张'):'',
      unfinished?tool('writeQueue','连续补记','edit','',unfinished+' 次待补'):'',
      tool('album','旅行相册','gallery','',s.photo+' 张'),
      tool('importPhotos','照片批量点亮','photo'),
      tool('cards','卡片工坊','card')
    ],inbox?inbox+' 张照片待整理':'')}
    ${group('time','回看时光','clock',[
      tool('calendar','记忆日历','calendar'),tool('dayLibrary','这一天','moment'),
      tool('rewind','时光拖杆','play','all'),tool('lens','人生阶段','book','stage'),tool('lens','旅行伙伴','people','companion')
    ])}
    ${btn('files',icon('sync',19)+'<span>数据与备份</span><small id="profile-protection">'+h(JsonMirror.short())+'</small>'+icon('next',15),'me-backup')}
    ${group('settings','外观与帮助','layers',[
      tool('layers','地图外观','layers','',Editions.names[ui.theme]),tool('previewDay','体验江南一日','stars'),tool('about','关于 Stary World','compass','','v1.6')
    ])}
    </div>
  </section>`;
}
function profileStats(){
  const s=summary();
  const stats=[['regionList',s.country,'国家'],['list',s.city,'城市'],['timeList',s.visit,'到访'],['goTrips',data.trips.length,'旅程'],['album',s.photo,'照片'],['wishes',pendingWishes().length,'想去']];
  dialog('足迹统计',`<section class="me-metrics">
    <div class="profile-stats">${stats.map(([act,v,t])=>btn(act,'<b>'+v+'</b><small>'+t+'</small>')).join('')}</div>
    ${btn('provinces','<span>中国省级行政区</span><span>'+s.province+' / '+PROVINCES.length+icon('next',14)+'</span>','spread grow')}
    <div class="meter"><span style="width:${s.province/PROVINCES.length*100}%"></span></div></section>`);
}
function topChrome(){
  const top=$('#top-nav'),bottom=$('#dock');
  const nav=([id,title,svg],phone)=>btn('nav',(phone?icon(svg,21):'')+title,id===ui.tab?'active':'',id,id===ui.tab?'aria-current="page"':'');
  top.innerHTML=navSpec.slice(0,3).map(n=>nav(n,false)).join('');
  bottom.innerHTML=navSpec.map((x,i)=>(i===2?btn('add',icon('plus',25),'add-dock','', 'aria-label="点亮城市"'):'')+nav(x,true)).join('');
  const roam=ui.tab==='map'&&ui.page==='city'&&ui.filter==='visited'&&!ui.tag&&!ui.mapYear&&data.visits.length?
    btn('wander',icon('compass',17)+'<span>随机降落</span>','roam-chip','','title="随机降落" aria-label="随机降落"'):'';
  $('#mast-tools').innerHTML=roam+ib('filter','filter','筛选足迹')+Editions.launcher()+ib('full',ui.expanded?'shrink':'full',ui.expanded?'退出全屏':'全屏星图');
  $('#user-row').innerHTML=btn('nav',`${avatar()}<span><strong>${h(data.profile.name)}</strong><small>${h(data.profile.slogan)}</small></span>`,'person','profile','aria-label="我的主页"')+ib('cards','share','卡片工坊','','tinted')+ib('files','sync','数据与备份','','tinted');
  const fill=ui.tab==='map'&&!WriteQueue.active?WriteQueue.launcher():'';
  $('#global-search').innerHTML=btn('search',icon('find',18)+'<span class="flex1">'+(fill?'搜索城市或记忆':'搜索城市、同行人或记忆')+'</span><kbd>/</kbd>','search-main')+fill;
  $('#time-entry').innerHTML=Rewind.launcher();
  $('#sky-tools').innerHTML=`<div class="tools">${ib('zoomIn','plus','放大')+ib('zoomOut','minus','缩小')}</div>${ib('fit','aim','回到当前足迹','','glass')}${ui.mode==='atlas'?ib('global','world','查看世界','','glass optional'):ib('wallpaper','download','保存纯净星空壁纸','','glass')}`;
  $('#sky-actions').innerHTML=btn('add',icon('plus',20)+'点亮城市','sun-button');
  $('#sky-mode').innerHTML=[['stars','星图','stars'],['atlas','地图','map']].map(([id,title,symbol])=>btn('toggleMode',icon(symbol,15)+title,ui.mode===id?'on':'',id,`aria-pressed="${ui.mode===id}"`)).join('');
  document.body.dataset.mode=ui.mode;
  JsonMirror.status();
}
let lastShown='',lastSeen='',readKey='';
function render({fit=false,scroll=false}={}){
  if(Rewind.active){Rewind.refresh(fit);return}
  document.body.classList.toggle('writing',WriteQueue.active);
  if(ui.tab==='map'&&ui.page==='city'&&ui.pid&&!Vault.warning&&(ui.pid!==lastShown||ui.focusVisit!==lastSeen)){
    lastShown=ui.pid;lastSeen=ui.focusVisit;
    Vault.setting('lastPage',{place:lastShown,visit:lastSeen}).catch(()=>{});
  }
  document.body.dataset.tab=ui.tab;
  document.body.classList.toggle('time-view',ui.tab==='year');
  document.body.classList.toggle('reading-stop',!!(ui.tab==='trips'&&ui.tripId&&ui.tripStop));
  document.title=data.profile.name+' · Stary World 1.6';
  topChrome();
  if(ui.tab==='trips'&&ui.tripId&&!findTrip(ui.tripId))ui.tripId='';
  const panel=$('#panel'),last=panel.scrollTop;
  const view=WriteQueue.active?WriteQueue.panel():ui.tab==='trips'?renderTrips():ui.tab==='year'?renderTime():ui.tab==='profile'?renderProfile():ui.page==='list'?renderList():renderCity();
  const group=ui.tab==='profile'&&!scroll?$('.me-group[open]',panel)?.dataset.group:'';
  panel.innerHTML=view;
  if(group){const drawer=$('.me-group[data-group="'+group+'"]',panel);if(drawer)drawer.open=true}
  if(ui.tab==='profile')JsonMirror.status();
  panel.scrollTop=scroll?0:last;
  const activeTab=$('.leaf-tab[aria-pressed=true]',panel);
  if(activeTab){
    const tabs=activeTab.parentElement;
    tabs.scrollLeft=activeTab.offsetLeft-(tabs.clientWidth-activeTab.offsetWidth)/2;
  }
  const trip=ui.tab==='trips'&&ui.tripId?findTrip(ui.tripId):null;
  $('#map-summary').innerHTML=mapStats(summary(ui.tab==='year'?timeRows():data.visits));
  const selected=WriteQueue.active?ui.pid:trip?visit(ui.tripStop)?.place||'':ui.tab==='map'&&ui.page==='city'?ui.pid:'';
  document.body.classList.toggle('on-trip',!!trip);
  const markers=mapPlaces();
  const route=trip&&!trip.draft?orderVisits(trip.stops).map(v=>v.place):withinCollection()&&ui.lensId&&ui.lens==='companion'?collectionLine(timeRows()):[];
  const landscape=place(selected)||markers[0]||place(ui.pid);
  Scenery.apply(landscape);
  StarMap.set(markers,selected,route,fit);
  const nextKey=[ui.tab,ui.page,selected,ui.focusVisit,ui.lensId,ui.tripStop].join('/');
  if(nextKey!==readKey&&readKey&&ui.motion&&!reduceMotion()){
    if(selected)StarMap.pulse(selected);
    const page=$('.journal-page,.journey-reader,.lens-book,.queue-page .ink-heading',panel);
    if(page)page.animate([{opacity:.44,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:330,easing:'cubic-bezier(.2,.68,.24,1)'});
  }
  readKey=nextKey;
}
function navigate(tab,extra=''){
  dismiss(false);fullscreen(false);clearFilters();
  ui.lens='year';ui.lensId='';ui.wandering=false;ui.backLens=null;ui.fromCalendar='';ui.isHome=tab==='map';
  ui.tab=tab;ui.focusVisit='';ui.backTrip=null;ui.query='';ui.tripId=tab==='trips'?extra:'';ui.tripStop='';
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
  return {theme:ui.theme,art:ui.art,arts:{...Editions.arts},labels:ui.labels,mode:ui.mode};
}
function layerPanel(){
  dialog('地图外观',`<div class="stack">
    <div class="world-choices">${secondary('appreciate','纯欣赏','full')}${ui.tab==='map'?secondary('adjustNames','微调地名','pin'):''}</div>
    ${sectionHead('主题', '<small>当前 · '+Editions.names[ui.theme]+'</small>')}${Editions.panel()}
    <div class="small-divider"></div>
    ${grouped(chip('mapMode','地理底图','atlas',ui.mode==='atlas','map'),chip('mapMode','旅行星图','stars',ui.mode==='stars','stars'))}
    ${switchLabel('motion','星光闪烁',ui.motion,reduceMotion()?'系统已设置减少动态效果，当前静止显示':'同时控制镜头、风景、点亮和护照动画')}
    ${switchLabel('show-art','城市风景',ui.art,'每套主题分别记住开关状态')}
    ${Scenery.panel()}
    ${switchLabel('show-labels','城市名称',ui.labels,'密集区域会自动避让')}
    ${muted('星图会稍微分开靠近的城市。地图按实际坐标显示，点地名读手账，点数字查看附近城市。空心星表示想去。')}
  </div>`,mainButton('close','完成'),'appearance-panel');
  for(const [key,field] of [['art','#show-art'],['labels','#show-labels'],['motion','#motion']])$(field).onchange=e=>{ui[key]=e.target.checked;applyLook()};
}
function applyLook(){
  Editions.apply();StarMap.recolor();StarMap.redrawSky();render({fit:true});
  Vault.setting('appearance',preferences()).catch(()=>{});
  Vault.setting('starlight',{motion:ui.motion,scene:ui.scene}).catch(()=>{});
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
  profileStats,nav:id=>navigate(id),home:()=>navigate('map'),list:()=>openList(),timeList:()=>openList('date',true),regionList:()=>openList('region',true),
  backCity:()=>navigate('map'),goTrips:()=>navigate('trips'),selectVisit:openVisit,
  group:id=>{ui.group=id;render({scroll:true})},filter:filters,selectFilter:id=>showFiltered(id),wishes:()=>showFiltered('wishes'),
  filterTag:id=>showFiltered('visited',id),filterYear:id=>showFiltered('visited','',id),
  resetFilter:()=>{dismiss(false);navigate('map')},
  scene:id=>{
    ui.scene=id;ui.art=true;$('#show-art').checked=true;
    $$('.scene-item',modal).forEach(b=>{b.classList.toggle('chosen',b.dataset.id===id);b.setAttribute('aria-pressed',String(b.dataset.id===id))});
    applyLook();
  },
  toggleMode:id=>{if(ui.mode!==id){ui.mode=id;applyLook()}},layers:layerPanel,theme:id=>{
    const scroll=$('.dialog-scroll',modal)?.scrollTop||0;
    Editions.choose(id);applyLook();layerPanel();
    $('.dialog-scroll',modal).scrollTop=scroll;
    $('.theme-choice.chosen',modal)?.focus({preventScroll:true});
  },mapMode:id=>{ui.mode=id;applyLook();layerPanel()},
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
  about:()=>dialog('Stary World · 1.6',`<div class="stack"><h3>每一颗星，都藏着一段故事。</h3>
    <p>悬停或长按星星可预览城市风景和到访时间，轻点读手账，按准星回到全景。在地图外观中可进入纯欣赏，或微调地名。点地图上的数字展开附近地点。通过「＋」一键点亮今天，或打开城市填写详细记录。键盘按 / 搜索，地理地图可右键选点。</p><p>星图会为相邻城市留出一点间距，位置以地图模式为准。搜索可以组合日期、地名和记忆，如「2024 杭州」或「苏州 园林」。</p>
    <p>编辑已有到访时，手记、时间、标签、同行人和相册会自动保存到当前浏览器。等状态显示「已自动保存到本机」再关页面。首页补一句会保留草稿，点「记下」才写入正文。</p>
    <p>点城市旁的邮戳查看这次的纪念章，或从「我的 → 旅行护照」翻阅整本。每次到访一枚，支持调整章位、保存单页和导出 PDF。</p>
    <p>用同目录的 Stary World.exe 打开，修改后会自动更新「足迹自动备份.json」。网页版可在「我的 → 数据与备份」连接这个文件。切换入口前请先检查备份状态。</p>
    <p>「记瞬间」会把地点、时刻、照片或心情收进同一次到访。点「回放这一天」翻看当天的记录。「我的 → 整理手账」可以批量导入照片，未选城市的照片可以先存入「待整理照片」。</p>
    <p>「随机降落」会带你回到某次过去的旅行。点城市名旁的星标收藏这座城市。进入「时光」可以按人生阶段或旅行伙伴生成星图。</p>
    <p>用「连续补记」只写空白到访。跳过会保留本机草稿，写好后可撤销上一次补记。时光拖杆按到访逐站点亮，只有确认过的旅程才会在拖杆中连线。</p>
    <p>每次到访自动收进「城市胶片」，第一次都使用预设插画。点「选封面」可从本次相册选择或上传照片。确认后只更新这一帧，也能随时换回预设。点「我的 → 城市胶片」可搜索和保存单帧。</p>
    <p>外观里可切换六种主题和六种风景。自动模式按城市选择插画，仅作装饰。同行人的星座按到访时间串联，不代表实际路线。</p>
    <p>旅程草稿按相邻日期归组。确认站点与顺序后才会连线，连线只表示到访先后。</p>
    <p>记录保存在本机当前浏览器中。移动文件、切换浏览器或清理站点数据前，请先导出含照片的备份。</p>
    <p class="hint">离线地理示意采用 Natural Earth 1:50m 与 1:10m 城市数据，边界与城市位置仅供旅行记录参考。地图渲染 Leaflet，照片信息读取 exifr。完整来源见目录内说明。</p>
   </div>`,mainButton('files','数据与备份','sync'))
});
document.addEventListener('keydown',e=>{
  if(Viewfinder.keyboard(e))return;
  if(Rewind.active){Rewind.keyboard(e);return}
  if(WriteQueue.active&&!document.querySelector('dialog[open]')){
    if(e.key==='Escape'){e.preventDefault();WriteQueue.exit()}
    return;
  }
  if(e.target.closest('input,textarea,select,[contenteditable="true"]'))return;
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
  await Vault.init();await JsonMirror.init();
  await Viewfinder.init();await Passport.init();await restoreDrafts();await WriteQueue.init();
  const look=await Vault.pref('starlight').catch(()=>null);
  if(look){ui.motion=look.motion!==false;if(Object.hasOwn(Scenery.names,look.scene))ui.scene=look.scene}
  const rest=await Vault.pref('tripPause').catch(()=>null);
  if(rest?.until&&typeof rest.until==='object')tripPause=rest;
  const a=await Vault.pref('appearance').catch(()=>null);
  Editions.load(a);
  const page=await Vault.pref('lastPage').catch(()=>null);
  lastShown=page?.place||'';lastSeen=page?.visit||'';
  const first=place(lastShown)||allVisited().find(p=>shortName(p.name)==='杭州')||placesFor([...data.visits].sort(recentFirst))[0]||data.places[0];
  ui.pid=first?.id||'';
  if(lastSeen&&visit(lastSeen)?.place===ui.pid)ui.focusVisit=lastSeen;
  if(first&&wished(first.id)&&!visitsAt(first.id).length)ui.filter='wishes';
  StarMap.init();render({fit:true});$('#splash').hidden=true;
}
boot().catch(e=>{
  console.error(e);
  $('#splash span').textContent='未能展开星图。请确认已完整解压文件夹，再用 Edge 或 Chrome 打开。'+e.message;
});
