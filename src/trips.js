'use strict';
function anniversary(day=today()){
  return data.visits.filter(v=>isDay(v.date)&&v.date.slice(5)===day.slice(5)&&v.date<day).sort(recentFirst)[0]||null;
}
function renderStop(t,rows,index){
  const v=rows[index],p=place(v.place),next=rows[index+1],prev=rows[index-1];
  return `<div class="journey-reader">
    <div class="reader-tools">
      ${btn('trip',icon('route',16)+h(cap(t.name,11))+' · '+rows.length+' 站'+icon('down',13),'text-button',t.id)}
      ${btn('search',icon('find',16)+'搜索记忆','reader-find')}
    </div>
    <header class="city-heading">
      <div class="spread journal-meta"><span>${h(regionName(p.country,p.province))} · 第 ${index+1} / ${rows.length} 站</span>
      <time class="when">${h(dateLabel(v.date,'number'))}</time></div>
      ${placeTitle(p,ib('editVisit','edit','编辑这次到访',v.id)+(t.draft?ib('tripEdit','route','整理站点',t.id):ib('tripCard','share','分享旅程',t.id)))}
    </header>
    ${memoryBlock(v,p)}
    <div class="memory-actions">
      ${prev?btn('storyStop',icon('left',15)+'上一站','text-button',prev.id):btn('trip',icon('route',15)+'全程','text-button',t.id)}
      ${next?btn('storyStop','下一站 · '+h(cap(shortName(place(next.place).name),7))+icon('right',15),'text-button',next.id):btn('trip','回到全程'+icon('next',15),'text-button',t.id)}
    </div>
    <div class="spread reader-bottom">
      ${btn('selectVisit','打开城市手账'+icon('next',13),'more-link',v.id)}
      ${t.draft?btn('tripEdit','整理站点与顺序','text-button',t.id):btn('tripCard','生成旅行星座卡','text-button',t.id)}
    </div>
  </div>`;
}
function showStop(id){
  const t=findTrip(ui.tripId);
  if(!t||!t.stops.includes(id))return;
  ui.tripStop=id;
  fullscreen(false);sheet(false);render({scroll:true});
  StarMap.reveal(visit(id).place,true);

}
function renderTrips(){
  const drafts=suggestTrips(),saved=data.trips;
  if(!ui.tripId){
    const title=pageHeading('我的旅程',btn('tripNew',icon('plus',16)+'新建','secondary compact'),'旅行星座 · '+saved.length+' 段');
    const feature=saved[0]||recommendedTrip(drafts);
    const first=feature?btn('trip',`${feature.cover?imageById(feature.cover):''}<strong>${h(feature.name)}</strong><small>${feature.draft?'待确认 · ':''}${h(rangeLabel(orderVisits(feature.stops)))} · ${feature.stops.length} 站</small>`,'trip-cover '+(feature.cover?'with-photo':''),feature.id):'';
    const savedList=saved.length>1?`<section>${sectionHead('已记录')}${saved.slice(1).map(tripRow).join('')}</section>`:'';
    const pending=drafts.filter(t=>t!==feature);
    const restore=data.dismissed.length?btn('restoreDrafts','恢复忽略项','text-button'):'';
    const undoPause=tripPause.day===today()||Object.values(tripPause.until).some(d=>d>today())?btn('restorePrompts','恢复首页推荐','text-button'):'';
    const intro=feature?.draft?invitation(feature):first;
    return title+intro+savedList+
      (pending.length?`<details class="draft-shelf"><summary>${icon('book',17)}<strong>旅程草稿</strong><span>${pending.length} 段</span>${icon('down',14)}</summary>
      ${muted('由相邻日期生成，想整理时再翻开。')}${pending.map(tripRow).join('')}</details>`:'')+
      `<div class="row wrap restore-row">${restore}${undoPause}</div>`+
      (!feature&&!pending.length?emptyState('把几颗星连成一段旅程','从已记录的到访中挑选站点。','tripNew','整理旅程'):'');
  }
  const t=findTrip(ui.tripId),vs=orderVisits(t.stops);
  if(t.stops.includes(ui.tripStop))return renderStop(t,vs,t.stops.indexOf(ui.tripStop));
  ui.tripStop='';
  const head=`<div class="spread">${btn('goTrips',icon('back',15)+'全部旅程','more-link')}
    <div class="row">${t.draft?'<span class="badge">待确认</span>':ib('tripCard','share','生成旅程卡',t.id)}${ib('tripEdit','edit','编辑旅程',t.id)}</div></div>`;
  const days=tripDays(vs);
  const meta=[days?days+' 天':'',placesFor(vs).length+' 座城市',t.stops.length+' 站'].filter(Boolean).join(' · ');
  const stops=vs.map((v,i)=>{
    const p=place(v.place);
    return `<div class="stop-line"><span class="stop-index">${i+1}</span>
    ${btn('storyStop',`<span class="flex1"><strong>${h(shortName(p.name))}</strong><small>${h(dateLabel(v.date,'number'))}</small></span>${v.photos.length?thumb(p,v.photos[0]):''}${icon('next',15)}`,'city-row',v.id)}</div>`;
  }).join('');
  return head+`<div class="trip-head"><h2>${h(t.name)}</h2><p class="kicker">${h(meta)}</p>${t.cover?imageById(t.cover):''}${textBody(t.text)}</div>`+
    (t.draft?`<div class="notice">${t.byDistance?'同一天的两站按与前后站的距离建议排序。请按实际行程调整，确认后才会连线。':'根据相邻日期整理的草稿。请确认站点与先后顺序，尤其是同一天的记录。'}</div>`+mainButton('tripEdit','整理站点与顺序','route',t.id):`<div class="story-choices">${mainButton('tripPlayback','回放旅程','play',t.id)}${secondary('tripCard','旅行星座卡','card',t.id)}</div>`)+
    `<div class="trip-extra">${WriteQueue.todo(vs).length?btn('writeTrip',icon('edit',15)+'连续补记 · '+WriteQueue.todo(vs).length,'text-button',t.id):''}${t.draft?'':btn('rewind',icon('clock',15)+'时光拖杆','text-button','trip:'+t.id)}</div>`+
    `<section class="block-section">${sectionHead('沿途记忆',btn('storyStop','逐站回看'+icon('next',14),'more-link',vs[0].id))}${stops}</section>
     <div class="spread">${btn(t.draft?'ignoreDraft':'deleteTrip',t.draft?'忽略此草稿':'解散旅程','text-button danger',t.id)}${btn('tripEdit',icon('edit',15)+'编辑旅程','text-button',t.id)}</div>`;
}
let tripEdit=null;
function openTripEditor(id=''){
  if(!data.visits.length){toast('先点亮一个城市，再来整理旅程。');return}
  const existing=findTrip(id);
  tripEdit=existing?structuredClone(existing):{name:'',stops:[],text:'',cover:'',id:uid('t')};
  const t=tripEdit;
  dialog(t.draft?'确认旅程':id?'编辑旅程':'新建旅程',`<div class="stack">
    ${field('旅程名称',`<input id="trip-name" value="${h(t.name)}" maxlength="48" placeholder="给这趟旅行起个名字">`)}
    <div id="trip-stops"></div>
    <div class="stack" id="add-stops" ${t.stops.length?'hidden':''}>
      <div class="search-field">${icon('find',16)}<input type="search" id="stop-search" placeholder="找城市、日期或记忆" aria-label="搜索可添加的到访"></div>
      <div id="visit-picker"></div>
    </div>
    ${field('一句旅行总结',`<textarea id="trip-text" rows="2" maxlength="1500" placeholder="这一趟，最想留住什么？">${h(t.text)}</textarea>`,'选填')}
    <div id="trip-cover-pick"></div>
    </div>`,secondary('close','取消')+mainButton('saveTrip','确认并连线','route'),'wide-form');
  $('#stop-search').oninput=visitPicker;
  const initial=JSON.stringify(t);
  hasDraft=()=>$('#trip-name').value!==t.name||$('#trip-text').value!==t.text||JSON.stringify(t)!==initial;
  refreshTripEditor();
}
function visitPicker(){
  const t=tripEdit;
  const q=compact($('#stop-search').value);
  const items=[...data.visits].sort(recentFirst).filter(v=>!t.stops.includes(v.id)&&matchPlace(place(v.place),q,[v]));
  $('#visit-picker').innerHTML=items.map(v=>cityRow(place(v.place),v,'','stopAdd',v.id)).join('')||muted('没有其他匹配的到访');
}
function refreshTripEditor(){
  const t=tripEdit,vs=orderVisits(t.stops);
  $('#trip-stops').innerHTML=sectionHead('先后顺序 · '+vs.length+' 站',btn('toggleStops',$('#add-stops').hidden?'＋ 添加站点':'收起选择','text-button'))+
    vs.map((v,i)=>{
      const same=!!v.date&&(vs[i-1]?.date===v.date||vs[i+1]?.date===v.date);
      return `<div class="stop-edit">
        <span class="stop-index">${i+1}</span><span class="flex1"><strong>${h(shortName(place(v.place).name))}</strong>
        <small class="block">${h(dateLabel(v.date,'number'))}${same?' · 同日':''}</small></span>
        <span class="row">${i?ib('stopUp','up','上移一站',v.id):''}${i<vs.length-1?ib('stopDown','down','下移一站',v.id):''}${ib('stopRemove','close','移除这一站',v.id,'danger')}</span>
      </div>`;
    }).join('')+(vs.length?muted('移除站点会保留原足迹。'):muted('从下面的到访中至少选择两站。'));
  const ids=photosFor(vs);
  if(!ids.includes(t.cover))t.cover='';
  $('#trip-cover-pick').innerHTML=ids.length?sectionHead('旅程封面')+`<div class="preview-grid">${btn('tripCover',artThumb(),'cover-choice '+(!t.cover?'chosen':''),'','aria-label="使用星图封面"')}${ids.map(id=>btn('tripCover',imageById(id,'选择封面'),'cover-choice '+(id===t.cover?'chosen':''),id)).join('')}</div>`
    :muted('这趟旅程没有附图，将使用江南星图封面。');
  visitPicker();
}
function moveStop(id,dir){
  const t=tripEdit,idx=t.stops.indexOf(id);
  if(idx<0||idx+dir<0||idx+dir>=t.stops.length)return;
  t.stops.splice(idx,1);t.stops.splice(idx+dir,0,id);refreshTripEditor();
}
function renderYear(){
  const years=keys(data.visits.map(v=>v.date.slice(0,4))).sort().reverse();
  if(!years.length)return emptyState('还没有带日期的记忆','补充年份或季节，就能回看这一年的旅行。','add','点亮城市');
  if(!years.includes(ui.year))ui.year=years[0];
  const y=ui.year,f=yearFacts(y);
  const months=Math.max(...f.months,1);
  const high=f.months.includes(months)?f.months.flatMap((n,i)=>n===months?[i+1]:[]):[];
  const memory=anniversary(),rows=f.rows.slice().reverse(),one=rows[ui.yearMemory%rows.length];
  const photos=photosFor(rows);
  return pageHeading(y+' 年的旅行',ib('yearCard','share','生成年度卡片',y),'我的年度星图')+
    `<div class="year-switch">${years.map(v=>chip('year',v,v,y===v)).join('')}</div>
      ${Rewind.yearLink(y,f.rows.length)}
      <div class="profile-stats">${[[f.newCity,'初遇城市'],[f.revisits,'重游次数'],[f.country,'个国家']].map(([n,k])=>`<span><b>${n}</b><small>${k}</small></span>`).join('')}</div>
      <div class="story-choices">${mainButton('yearCard','年度足迹卡','card',y)}${f.rows.some(v=>isDay(v.date))?secondary('dayYear','按日翻阅','film',y):''}</div>
      ${high.length?`<section class="block-section">${sectionHead('出发的月份')}<div class="months">${f.months.map((n,i)=>`<div><b>${n||''}</b><i style="height:${Math.max(2,n/months*63)}px" class="${n===months?'peak':''}"></i><small>${i+1}</small></div>`).join('')}</div>${muted(high.join('、')+' 月最常出发，单月记录了 '+months+' 次到访。仅统计月份明确的记录。')}</section>`:''}
      ${f.pair.length?`<section class="block-section">${sectionHead('相距最远的两站')}<p>${h(f.pair.map(p=>shortName(p.name)).join(' 与 '))}</p><small>两地直线距离约 ${f.km.toLocaleString()} 公里</small></section>`:''}
      ${f.tags.length?`<section class="block-section">${sectionHead('这一年的关键词')}${tagButtons(f.tags.slice(0,12).map(([t])=>t))}</section>`:''}
      ${photos.length?`<section class="block-section">${sectionHead('影像片段')}<div class="gallery ${photos.length===1?'one':''}">${photos.slice(0,6).map((id,i)=>btn('yearPhoto',imageById(id,'旅行照片'),'',''+i)).join('')}</div></section>`:''}
      <section class="block-section">${sectionHead('记忆漫游',btn('shuffle',icon('sync',15)+'换一站','text-button'))}${cityRow(place(one.place),one,'','selectVisit',one.id)}</section>
      ${memory?`<section class="block-section">${sectionHead('那年今日')}${cityRow(place(memory.place),memory,'','selectVisit',memory.id)}</section>`:''}
      <section class="block-section">${sectionHead('全部到访 · '+f.visit)}${rows.map(v=>cityRow(place(v.place),v,'','selectVisit',v.id)).join('')}</section>`;
}
Object.assign(actions,{
  trip:id=>navigate('trips',id),storyStop:showStop,
  tripNew:()=>openTripEditor(),tripEdit:id=>openTripEditor(id),
  toggleStops:()=>{$('#add-stops').hidden=!$('#add-stops').hidden;refreshTripEditor();if(!$('#add-stops').hidden)$('#stop-search').focus()},
  stopAdd:id=>{if(!tripEdit.stops.includes(id))tripEdit.stops.push(id);refreshTripEditor()},
  stopRemove:id=>{tripEdit.stops=tripEdit.stops.filter(v=>v!==id);if(!tripEdit.stops.length)$('#add-stops').hidden=false;refreshTripEditor()},
  stopUp:id=>moveStop(id,-1),stopDown:id=>moveStop(id,1),tripCover:id=>{tripEdit.cover=id;refreshTripEditor()},
  saveTrip:async()=>{
    const t=tripEdit;const name=$('#trip-name').value.trim();
    if(!name){$('#trip-name').focus();return toast('请写下旅程名称')}
    if(t.stops.length<2)return toast('请至少选择两次到访');
    const trip={id:t.draft?uid('t'):t.id,name,stops:t.stops.slice(),text:$('#trip-text').value.trim(),cover:t.cover};
    await change(d=>{d.trips=[trip,...d.trips.filter(v=>v.id!==trip.id)]},'旅行星座已点亮',new Map(),()=>{
      ui.tab='trips';ui.tripId=trip.id;ui.tripStop='';sheet(false);$('#panel').scrollTop=0;
    });
  },
  deleteTrip:async id=>{
    if(!await ask('解散这段旅程？','只移除这条连线。原有城市、到访、照片和回声全部保留。','解散旅程',true))return;
    await change(d=>{d.trips=d.trips.filter(t=>t.id!==id)},'旅程已解散，原始足迹已保留',new Map(),()=>{ui.tripId='';sheet(true)});
  },
  ignoreDraft:async id=>change(d=>d.dismissed.push(id),'已忽略这段草稿',new Map(),()=>{ui.tripId='';sheet(true)}),
  restoreDrafts:()=>change(d=>{d.dismissed=[]},'已恢复建议草稿'),
  year:id=>{ui.lens='year';ui.year=id;ui.yearMemory=0;render({fit:true,scroll:true})},
  shuffle:()=>{ui.yearMemory++;render()},
  yearPhoto:id=>showPhoto(photosFor(byYear(ui.year).sort(recentFirst)),Number(id))
});
