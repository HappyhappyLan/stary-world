'use strict';
// Each draft belongs to one visit, even while flipping between stops. No text
// is attached to a visit until the user explicitly saves it.
const noteDrafts=new Map();
const noteBusy=new Set(),draftWrites=new Map();
const draftKey=id=>'jot-'+id;
async function restoreDrafts(){
  const list=(await Vault.pref('jotIndex').catch(()=>null))||[];
  if(!Array.isArray(list))return;
  for(const id of list){
    const v=visit(id);if(!v)continue;
    const a=await Vault.pref(draftKey(id)).catch(()=>null);
    if(a&&a.place===v.place&&a.date===v.date&&typeof a.text==='string'&&a.text.trim())noteDrafts.set(id,a.text);
  }
}
function storeQuickDraft(id){
  const v=visit(id),text=noteDrafts.get(id);
  const current=Promise.all([
    Vault.setting(draftKey(id),text&&v?{text,place:v.place,date:v.date}:undefined),
    Vault.setting('jotIndex',[...noteDrafts.keys()])
  ]).then(()=>{
    if(draftWrites.get(id)===current){draftWrites.delete(id);showJotState(id)}
  }).catch(()=>{
    if(draftWrites.get(id)===current){
      const hint=$('[data-jot-status="'+id+'"]');
      if(hint)hint.textContent='草稿尚未保存，请点「记下」';
    }
  });
  draftWrites.set(id,current);
}
function showJotState(id,pending=false){
  const hint=$('[data-jot-status="'+id+'"]');
  if(!hint)return;
  hint.hidden=!noteDrafts.get(id)?.trim();
  hint.textContent=Vault.warning?'仅暂存本页，请点「记下」并导出备份':pending?'正在保留草稿…':'本机草稿已保留 · 点「记下」写入手账';
}
function clearQuickDraft(id){
  noteDrafts.delete(id);storeQuickDraft(id);
}
function discardQuickDrafts(){
  for(const id of noteDrafts.keys())clearQuickDraft(id);
  Vault.setting('jotIndex',[]).catch(()=>{});
}
function retainDraft(id,text){
  if(text)noteDrafts.set(id,text);else noteDrafts.delete(id);
  storeQuickDraft(id);
}
async function appendMemory(id,text,emptyOnly=false){
  const next=structuredClone(data),target=next.visits.find(v=>v.id===id);
  if(!target||emptyOnly&&!awaitsMemory(target))throw Error('这次到访已更新，请重新打开连续补记。');
  target.text=target.text+(target.text&&!target.text.endsWith('\n')?'\n':'')+text;
  target.tags=target.tags.filter(t=>!tagsFrom(target.text).includes(t));
  await Vault.commit(next);
  clearQuickDraft(id);
}
function jot(v,p){
  const value=noteDrafts.get(v.id)||"";
  const label=v.text||v.spot||v.photos.length||v.tags.length||momentsOf(v).length?'再补一句…':'在'+shortName(p.name)+'，最记得什么？';
  return `<form class="jot" data-note="${h(v.id)}">
    <div class="jot-box">
      ${ib('attachNote','photo','给这次到访添加照片',v.id)}
      <input type="text" maxlength="500" autocomplete="off" aria-label="为${h(shortName(p.name))}补一句记忆" placeholder="${h(label)}" value="${h(value)}">
    </div>
    <button class="jot-save" type="submit" ${value.trim()?'':'disabled'}>记下</button>
  </form><small class="jot-state" data-jot-status="${h(v.id)}" ${value.trim()?'':'hidden'}>${Vault.warning?'仅暂存本页，请点「记下」并导出备份':'本机草稿已保留 · 点「记下」写入手账'}</small>`;
}
const journalPanel=$('#panel');
journalPanel.addEventListener('input',e=>{
  const form=e.target.closest('[data-note]');
  if(!form)return;
  const text=e.target.value,id=form.dataset.note;
  retainDraft(id,text);showJotState(id,true);
  $('.jot-save',form).disabled=!text.trim()||noteBusy.has(id);
});
journalPanel.addEventListener('submit',guard(async e=>{
  const form=e.target.closest('[data-note]');if(!form)return;
  e.preventDefault();
  const input=$('input',form),id=form.dataset.note;
  const text=input.value.trim(),row=visit(id);
  if(!row||!text||noteBusy.has(id))return;
  noteBusy.add(id);$('.jot-save',form).disabled=true;input.readOnly=true;
  try{
    await appendMemory(id,text);
    render();
    toast(Vault.warning?'仅本页保存，请导出备份':'已补入 '+shortName(place(row.place).name)+' · '+dateLabel(row.date,'number'),true);
  }finally{
    noteBusy.delete(id);
    if(form.isConnected){input.readOnly=false;$('.jot-save',form).disabled=false}
  }
}));
window.addEventListener('beforeunload',e=>{
  if([...noteDrafts.keys()].some(id=>visit(id)&&noteDrafts.get(id).trim()&&(draftWrites.has(id)||Vault.warning))){e.preventDefault();e.returnValue=''}
});
function memoryWords(v){
  const sentences=[],tags=[];
  for(const tag of visitTags(v)){
    if(/[！？!？。…]/u.test(tag)||Array.from(tag).length>7)sentences.push(tag);
    else tags.push(tag);
  }
  const intro=sentences.map(t=>btn('tag',`<span>${h(t)}</span>`,'journal-quote',t,`aria-label="查看标签 ${h(t)}"`)).join('');
  return intro+textBody(plainText(v))+tagButtons(tags);
}
function memoryPhotos(v){
  const shown=v.photos.filter(id=>!momentsOf(v).some(m=>m.photo===id));
  if(!shown.length)return '';
  return `<div class="gallery memory-photos ${shown.length===1?'one':'film'}" aria-label="本次到访的照片">${shown.map((id,i)=>
    btn('photo',imageById(id,'旅行照片 '+(i+1)),'',v.id,`data-n="${v.photos.indexOf(id)}"`)).join('')}</div>`;
}
function placeTitle(p,tools=''){
  const title=shortName(p.name),en=cityEn(p);
  return `<div class="spread journal-title"><div class="name-line flex1">
    <h1 class="${title.length>5?'long':''}">${h(title)}</h1>
    ${en&&en.toLowerCase()!==title.toLowerCase()?`<span class="eyebrow">${h(en)}</span>`:''}
    </div>${tools?`<div class="title-buttons">${tools}</div>`:''}</div>`;
}
function diaryHead(v,p,visits){
  const order=[...visits].reverse();
  const season=Seasons.at(p,v.date);
  const tabs=visits.length>1?'<nav class="leaf-tabs" aria-label="切换到访">'+order.map((row,i)=>
    btn('seeVisit','第 '+(i+1)+' 次 · '+h(dateLabel(row.date,'number')),'leaf-tab',row.id,'aria-pressed="'+(v.id===row.id)+'"')).join('')+'</nav>':'';
  const label=Editions.cover(v)?'旅行照片':'风景插画';
  const head=btn('cityFilm',Editions.still(v,true)+'<span>'+icon('film',16)+'城市胶片</span><small>'+(season?season+' · ':'')+label+icon('next',13)+'</small>',
    ui.theme==='film'?'cf-preview':'leaf-scene',v.id);
  return tabs+head;
}
function memoryBlock(v,p,visits){
  if(visits){
    return '<div class="memory-body leaf-page">'+diaryHead(v,p,visits)+lensMemory(v)+spotLine(v)+
      '<div class="leaf-writing">'+memoryWords(v)+btn('editTags',icon('tag',14)+'标签','leaf-edit-tags',v.id,'title="添加或修改标签"')+'</div>'+
      memoryPhotos(v)+momentStrip(v,p,true)+jot(v,p)+'</div>';
  }
  return `<div class="memory-body">${lensMemory(v)}${spotLine(v)} ${memoryPhotos(v)}${memoryWords(v)}${CityFilm.preview(v)}${momentStrip(v,p)}${jot(v,p)}</div>`;
}
function tripRibbon(t,chosen,question=''){
  const rows=orderVisits(t.stops);
  const count=rows.length;
  const active=rows.findIndex(v=>v.id===chosen);
  const lead=Math.max(0,Math.min(active-2,count-5));
  const slice=rows.slice(lead,lead+5);
  const scene=Scenery.choose(place(rows.find(v=>v.id===chosen)?.place||rows[0]?.place));
  return `<section class="ribbon" style="--ribbon-view:url('${Editions.sceneImage(scene)}')" aria-label="${h(t.name)} · 旅程星图">
    ${btn('trip',`<span class="ribbon-head">${icon('route',16)}<strong>${h(cap(t.name,15))}</strong>${t.draft?'<small>草稿</small>':''}</span>
    <span class="ribbon-size">${question?`<span class="invite-narrow">${h(question)}</span>`:''}<span class="ribbon-count">${count} 站</span> ${icon('next',15)}</span>`,'ribbon-title',t.id)}
    <div class="ribbon-stops">
      ${slice.map((v,i)=>{
        const name=shortName(place(v.place).name);
        return btn('ribbonStop',`<i>${ui.theme==='film'?Editions.still(v):icon('star',16)}</i><span>${h(name)}</span>`,'ribbon-stop',v.id,
          `data-tour="${h(t.id)}" aria-label="查看第 ${lead+i+1} 站 ${h(name)}" title="${h(name)}" aria-pressed="${chosen===v.id}"`);
      }).join('')}
    </div>
  </section>`;
}
function visitTimeline(vs,current){
  if(vs.length<2)return '';
  return `<section class="past-visits">
    ${sectionHead('到访时间轴',`<small>共 ${vs.length} 次</small>`)}
    ${vs.map((v,i)=>{
      const label=[v.spot,plainText(v),momentCaption(bestMoment(v)),...visitTags(v).map(t=>'#'+t)].filter(Boolean).join(' · ');
      return btn('seeVisit',`<span class="pin-dot"></span><span class="flex1"><time>${h(dateLabel(v.date,'number'))}</time>
        <small>${h(label|| (v.photos.length?v.photos.length+' 张照片':'留下一句记忆'))}</small></span>
        ${v.photos.length?thumb(place(v.place),v.photos[0]):''}${current===v.id?'<em>正在看</em>':icon('next',14)}`,
        'timeline-row',v.id,`aria-pressed="${current===v.id}"`);
    }).join('')}</section>`;
}
function renderCity(){
  const p=place(ui.pid);
  if(!p)return emptyState('点亮第一颗星','搜索去过的城市，或选择一张旅行照片。','add','点亮城市');
  const vs=visitsAt(p.id),w=wished(p.id),wish=!!w&&!vs.length;
  const v=vs.find(r=>r.id===ui.focusVisit)||vs[0];
  const favorite=v?ib('favorite','favorite',p.favorite?'取消星标':'设为星标城市',p.id,p.favorite?'favorite-on':'favorite-off'):'';
  const link=ui.backTrip&&findTrip(ui.backTrip.trip);
  const context=link&&link.stops.includes(ui.backTrip.stop)?btn('returnTrip',icon('left',14)+'回到'+h(cap(link.name,12))+' · 第 '+(link.stops.indexOf(ui.backTrip.stop)+1)+' 站','text-button return-trip'):'';
  const visitCount=v?'到访 '+vs.length+' 次':'待记录';
  const where=regionName(p.country,p.province);
  const tools=favorite+(v?ib('cityCard','share','生成单城卡片',p.id):'')+ib('editPlace','more','地点设置',p.id);
  const title=`<header class="city-heading ink-heading">
    <div class="spread journal-meta"><span>${h(where)} · ${wish?'想去':visitCount}</span>
      <div class="title-buttons">${tools}</div>
    </div>
    <div class="ink-title">${placeTitle(p)}
      ${v?btn("passport",travelSeal(p,v),"stamp-link",v.id,'title="查看旅行护照" aria-label="查看本次旅行护照印章"'):""}
    </div></header>`;
  const heart=w?`<div class="echo"><div class="spread"><span class="kicker">${h(dateLabel(w.date,'number'))} · ${wish?'许下愿望':'心愿已实现'}</span>${btn('editWish','编辑','text-button',p.id)}</div>${textBody(w.text)}</div>`:'';
  const echoes=p.echoes.slice().reverse();
  const comments=echoes.length?`<details open class="echoes"><summary>回声 · ${echoes.length}</summary>${echoes.map(e=>`<div class="echo">${textBody(e.text)}<div class="spread"><small>${h(e.date)}</small>${ib('dropEcho','trash','删除回声',e.id)}</div></div>`).join('')}</details>`:'';
  const compactActions=!v?`<div class="memory-actions">${mainButton('revisit',wish?'我来到了这里':'添加到访','stars',p.id)}</div>`:
    `<div class="journal-actions">
      ${btn('editVisit',icon('edit',15)+'完整手账','text-button',v.id)}
      ${btn('echo',icon('chat',15)+'回声'+(echoes.length?' '+echoes.length:''),'text-button',p.id)}
      ${btn('revisit',icon('plus',15)+'记录重游','text-button',p.id)}
    </div>`;
  const journey=v?homeTrip(p,v):'';
  const recent=placesFor([...data.visits].sort(recentFirst)).filter(x=>x.id!==p.id).slice(0,4);
  const recall=!wish&&ui.isHome?recallFor():null;
  const calendarBack=ui.fromCalendar?btn('calendar',icon('left',14)+'回到记忆日历','text-button return-trip',ui.fromCalendar):'';
  return `<div class="journal-page">${context}${lensBack()}${calendarBack}${wanderingBar()}${recall?.exact?recallTeaser(recall):''}${title}
    ${v?memoryBlock(v,p,vs):''}${compactActions}${heart}${comments}
    ${v?visitTimeline(vs,v.id):''}
    ${journey}
    ${recall&&!recall.exact?recallTeaser(recall):''}
    ${wish?`<section class="block-section">${sectionHead('想去清单',btn('list','全部'+icon('next',14),'more-link'))}${pendingWishes().filter(x=>x.place!==p.id).map(x=>cityRow(place(x.place),null,x.text)).join('')}${secondary('wish','再许一个愿望','heart')}</section>`:
      `<div class="journal-foot"><details><summary>最近足迹</summary>${recent.map(c=>cityRow(c,visitsAt(c.id)[0])).join('')}</details>${btn('list','全部足迹'+icon('next',14),'more-link')}</div>`}
    </div>`;
}
function openVisit(id){
  const v=visit(id);if(!v)return;
  if(ui.tab==='year'&&timeRows().some(row=>row.id===id))return openLensVisit(v);
  const via=ui.tab==='trips'&&ui.tripId&&ui.tripStop===id?{trip:ui.tripId,stop:id}:null;
  dismiss(false);setCity(v.place);ui.focusVisit=id;ui.backTrip=via;
  render({scroll:true});StarMap.reveal(v.place);
}
function jumpToStop(trip,stop){
  const t=findTrip(trip);
  if(!t||!t.stops.includes(stop))return;
  dismiss(false);clearFilters();
  ui.tab='trips';ui.tripId=t.id;ui.backTrip=null;ui.backLens=null;ui.isHome=false;ui.query='';
  showStop(stop);
}
Object.assign(actions,{
  seeVisit:id=>{if(visit(id)?.place===ui.pid){ui.focusVisit=id;render({scroll:true})}},
  editTags:id=>{actions.editVisit(id);const input=$('#extra-tags');input.focus({preventScroll:true});input.scrollIntoView({block:'nearest'})},
  attachNote:id=>{actions.editVisit(id);$('#photo-input').click()},
  ribbonStop:(id,b)=>jumpToStop(b.dataset.tour,id),
  returnTrip:()=>{if(ui.backTrip)jumpToStop(ui.backTrip.trip,ui.backTrip.stop)}
});
