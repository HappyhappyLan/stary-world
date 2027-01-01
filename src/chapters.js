'use strict';
const lenses=[['year','年度足迹','calendar'],['stage','人生阶段','book'],['companion','旅行伙伴','people']];
const lensTabs=()=>`<div class="lens-tabs" aria-label="按时间或同行人回看">${lenses.map(([id,name,i])=>btn('lens',icon(i,15)+name,ui.lens===id?'current':'',id,`aria-pressed="${ui.lens===id}"`)).join('')}</div>`;
const withinCollection=()=>ui.tab==='year'&&ui.lens!=='year';
function setLens(kind,id=''){
  clearFilters();fullscreen(false);sheet(false);
  ui.tab='year';ui.lens=kind;ui.lensId=id;ui.isHome=false;
  ui.tripId='';ui.tripStop='';ui.focusVisit='';ui.backLens=null;ui.backTrip=null;ui.fromCalendar='';ui.wandering=false;
  if(kind==='year'&&id)ui.year=id;
}
function openLens(kind,id=''){
  dismiss(false);setLens(kind,id);
  render({fit:true,scroll:true});
}
function timeRows(){
  if(!withinCollection())return byYear(ui.year);
  return ui.lensId?collectionRows(ui.lens,ui.lensId):data.visits;
}
function timeHeading(){
  if(!withinCollection())return '';
  const which=ui.lens,selected=ui.lensId;
  const name=selected?collectionTitle(which,selected):'全部足迹';
  const info=summary(timeRows());
  return `<div class="sky-title">${h(cap(name,15))}</div><span class="sky-sub">${info.city} 城 · ${info.visit} 次到访${which==='companion'&&selected&&info.city>1?' · 按时间连线':''}</span>`;
}
function stageLabel(s){return dateLabel(s.start,'number')+' — '+(s.end?dateLabel(s.end,'number'):'至今')}
function renderTime(){
  if(ui.lens==='year')return lensTabs()+renderYear();
  const kind=ui.lens,items=collectionItems(kind),stage=kind==='stage';
  if(!items.some(([id])=>id===ui.lensId))ui.lensId=items[0]?.[0]||'';
  const id=ui.lensId,rows=id?collectionRows(kind,id):[];
  const extra=stage?'人生阶段':'旅行伙伴';
  const addButton=btn('newLens',icon('plus',15)+(stage?'新阶段':'加伙伴'),'text-button',kind);
  if(!items.length){
    const line=stage?'把几年的足迹收在一起':'和谁一起看过这片星空？';
    const desc=stage?'用日期圈出一段时光。可以是本科四年、第一次实习，也可以是一场只有几天的毕业旅行。':'选几次共同到访，星星就会连成你们的旅行星座。独行也能拥有自己的星图。';
    return lensTabs()+`<section class="lens-empty">
      <div class="mini-night">${sceneArt(stage?'field':'sea')}<span>${icon(stage?'book':'people',20)} ${extra}</span></div>
      <h2>${line}</h2>${muted(desc)}
      ${mainButton('newLens',stage?'创建人生阶段':'添加旅行伙伴','plus',kind)}
      ${stage?'':secondary('soloLens','整理一个人的旅行','person')}
      <p class="hint">${stage?'你可以随时调整起止日期，也可以手选足迹。':'同行人只记录在你的手账中。未填写的到访会留空。'}</p></section>`;
  }
  const meta=stage?stageLabel(chapters().find(s=>s.id===id)):id===SOLO?'仅统计标记为独行的到访':'只看与这位伙伴的共同到访';
  const stats=summary(rows);
  const title=collectionTitle(kind,id);
  const chips=items.map(([key,label])=>chip('selectLens',stage?label:key,key,key===id)).join('');
  const photos=photosFor(rows);
  return lensTabs()+`<div class="lens-book">
    <div class="spread lens-switch"><div class="row wrap">${chips}</div>${addButton}</div>
    <div class="spread"><div class="flex1"><div class="kicker">${h(meta)}</div><h2>${h(title)}</h2></div>
      ${ib('editLens','edit',stage?'编辑人生阶段':'编辑同行记录',id)}
      ${rows.length?ib('lensCard','share','生成专属星图卡片',id):''}</div>
    <div class="profile-stats">${[[stats.city,'座城市'],[stats.visit,'次到访'],stats.photo?[stats.photo,'张照片']:stats.days?[stats.days,'个旅行日']:[stats.country,'个国家']].map(([n,k])=>`<span><b>${n}</b><small>${k}</small></span>`).join('')}</div>
    ${rows.length?`<div class="row lens-main">${mainButton('lensCard',stage?'生成人生阶段卡':'生成旅行星座卡','card',id)}${secondary('wander','随机降落','compass')}</div>`:
      emptyState('还没有对应的足迹','补一条到访，或选择这段时间里的旅行。','editLens','调整足迹')}
    ${photos.length?`<section class="block-section">${sectionHead('影像片段')}<div class="gallery ${photos.length===1?'one':''}">${photos.slice(0,6).map((id,i)=>btn('lensPhoto',imageById(id,'旅行照片'),'',String(i))).join('')}</div></section>`:''}
    ${rows.length?`<section class="block-section">${sectionHead(stage?'那时的足迹':'沿途的记忆')}${rows.map(v=>cityRow(place(v.place),v,'','selectVisit',v.id)).join('')}</section>`:''}
  </div>`;
}
function openLensVisit(v){
  if(!v)return;
  const context={kind:ui.lens,id:ui.lens==='year'?ui.year:ui.lensId};
  dismiss(false);setCity(v.place);ui.focusVisit=v.id;ui.backLens=context;
  render({scroll:true});StarMap.reveal(v.place);
}
function lensBack(){
  const c=ui.backLens;
  if(!c||!collectionItems(c.kind).some(([id])=>id===c.id))return '';
  return btn('returnLens',icon('left',15)+'回到'+h(cap(collectionTitle(c.kind,c.id),15)),'text-button return-trip');
}
function lensMemory(v){
  const people=namesOf(v),stages=chapters().filter(s=>inStage(v,s));
  if(!people.length&&!stages.length)return '';
  return `<div class="memory-context">${stages.map(s=>btn('stagePage',icon('book',14)+h(s.name),'memory-link',s.id)).join('')}${people.map(n=>btn('companionPage',icon(n===SOLO?'person':'people',14)+h(n),'memory-link',n)).join('')}</div>`;
}

// The checkboxes always point to visit IDs. Two visits to the same city can
// belong to different stages and have different travel companions.
let lensForm=null;
function editLens(kind,id='',preset=''){
  const stage=kind==='stage',existing=stage?chapters().find(s=>s.id===id):null;
  const subject=existing?.name||(!stage?id||preset:'');
  const defaults={name:subject,start:existing?.start||'',end:existing?.end||''};
  lensForm={kind,id,include:new Set(existing?.include||[]),exclude:new Set(existing?.exclude||[]),
    selected:new Set(id&&!stage?collectionRows(kind,id).map(v=>v.id):[])};
  const initial=serializeLensDraft(defaults);
  const title=(id?'编辑':stage?'新建':'添加')+(stage?'人生阶段':'旅行伙伴');
  const placeholder=stage?'研究生生活、毕业旅行…':'家人、朋友，或一个昵称';
  const names=stage?['本科四年','研究生生活','毕业旅行','第一次实习']:[SOLO,'家人','朋友'];
  dialog(title,`<div class="stack">
    ${field(stage?'阶段名称':'同行人的称呼',`<input id="lens-name" maxlength="${stage?42:24}" placeholder="${placeholder}" value="${h(subject)}" autocomplete="off">`)}
    ${!id?`<div class="row wrap lens-ideas">${names.map(n=>chip('lensIdea',n,n,n===subject)).join('')}</div>`:''}
    ${stage?`<div class="two lens-dates">
      ${field('开始日期',`<input id="lens-start" type="date" value="${h(defaults.start)}">`)}
      ${field('结束日期',`<input id="lens-end" type="date" value="${h(defaults.end)}">`,'空着即至今')}</div>
      ${muted('按日期自动收录。只有年份、季节或月份的记录，整个时段都在范围内时才会自动选中。也可手动调整。')}`:
      muted('勾选一起去过的记录。可为一次到访添加多人，留空的到访不会计为独行。')}
    <div id="selection-tally" class="notice" aria-live="polite"></div>
    <details class="visit-checklist" ${!stage?'open':''}><summary>${stage?'手动调整足迹':'选择共同到访'}</summary>
      <label class="search-field">${icon('find',16)}<input id="lens-filter" type="search" placeholder="按城市、年份、关键词筛选" aria-label="筛选可选到访"></label>
      <div class="row pick-edits">${btn('checkFiltered','全选当前结果','text-button')}${btn('uncheckFiltered','取消当前选择','text-button')}${stage?btn('resetChoices','按日期重选','text-button'):''}</div>
      <div id="lens-list"></div>
    </details>
    </div>`,(id?btn('deleteLens',stage?'删除阶段':'移除此伙伴','text-button danger'):secondary('close','取消'))+mainButton('saveLens','保存','check'),'lens-editor');
  const draw=()=>drawChoices();
  $('#lens-filter').oninput=draw;
  if(stage){$('#lens-start').oninput=draw;$('#lens-end').oninput=draw}
  $('#lens-name').oninput=()=>{$$('.lens-ideas button',modal).forEach(b=>b.classList.toggle('active',b.dataset.id===$('#lens-name').value))};
  $('#lens-list').onchange=e=>{
    if(!e.target.dataset.visit)return;
    markSelected(visit(e.target.dataset.visit),e.target.checked);
    showSelection();
  };
  hasDraft=()=>initial!==serializeLensDraft(lensValues());
  drawChoices();
}
function lensValues(){
  return {name:$('#lens-name').value.trim(),start:$('#lens-start')?.value||'',end:$('#lens-end')?.value||''};
}
function serializeLensDraft(fields){
  return JSON.stringify([fields,...[lensForm.include,lensForm.exclude,lensForm.selected].map(s=>[...s].sort())]);
}
function isChosen(v,range){
  if(lensForm.kind!=='stage')return lensForm.selected.has(v.id);
  return lensForm.include.has(v.id)||(!lensForm.exclude.has(v.id)&&!!range.start&&insideStage(v,range));
}
function markSelected(v,checked){
  const f=lensForm,s=lensValues();
  if(f.kind!=='stage'){if(checked)f.selected.add(v.id);else f.selected.delete(v.id);return}
  f.include.delete(v.id);f.exclude.delete(v.id);
  if(checked!==!!(s.start&&insideStage(v,s)))(checked?f.include:f.exclude).add(v.id);
}
function showSelection(){
  const s=lensValues(),rows=data.visits.filter(v=>isChosen(v,s));
  const f=lensForm;
  $('#selection-tally').textContent='已选 '+placesFor(rows).length+' 座城市 · '+rows.length+' 次到访'+
    (f.include.size+f.exclude.size?' · 手选调整 '+(f.include.size+f.exclude.size)+' 次':'');
}
function drawChoices(){
  const s=lensValues(),query=$('#lens-filter').value.trim();
  lensForm.filtered=data.visits.filter(v=>!query||matchPlace(place(v.place),query,[v])).sort(recentFirst);
  $('#lens-list').innerHTML=lensForm.filtered.map(v=>{
    const p=place(v.place),what=[dateLabel(v.date,'number'),v.spot||v.text,...namesOf(v)].filter(Boolean).join(' · ');
    return `<label class="visit-pick"><input type="checkbox" data-visit="${h(v.id)}" ${isChosen(v,s)?'checked':''}>
      <span class="flex1"><strong>${h(shortName(p.name))}</strong><small>${h(cap(what,52))}</small></span>
      ${v.photos.length?thumb(p,v.photos[0]):''}</label>`;
  }).join('')||muted('暂无匹配的到访');
  showSelection();
}

async function saveLens(){
  const f=lensForm,values=lensValues();
  if(f.kind==='stage'){
    const problem=stageProblem(values);
    if(problem)return toast(problem);
    const s={...values,id:f.id||uid('s'),include:[...f.include],exclude:[...f.exclude]};
    if(chapters().some(other=>other.id!==s.id&&other.name===s.name&&other.start===s.start&&other.end===s.end))return toast('同名同日期的阶段已存在，可以直接编辑。');
    await change(d=>{d.stages=[...(d.stages||[]).filter(x=>x.id!==s.id),s]},'已保存「'+s.name+'」',new Map(),()=>{setLens('stage',s.id);$('#panel').scrollTop=0});
    return;
  }
  const people=parsePeople(values.name);
  if(people.length!==1||checkPeople(people))return toast('请填写一位伙伴的称呼，最多 24 个字');
  const n=people[0];
  if(!f.selected.size)return toast('请至少选择一次到访');
  const merge=n!==f.id&&peopleList().includes(n);
  const conflict=data.visits.filter(v=>f.selected.has(v.id)&&namesOf(v).some(p=>p!==n&&p!==f.id&&(n===SOLO||p===SOLO)));
  if((merge||conflict.length)&&!await ask('确认修改同行记录？',
    (merge?'这个称呼已经存在，选择的足迹将合并进原来的记录。':'')+
    (conflict.length?'其中 '+conflict.length+' 次到访将从'+(n===SOLO?'结伴改为独行，原有同行人会被移除。':'独行改为结伴。'):''),'确认修改'))return;
  await change(d=>{
    for(const v of d.visits){
      let list=namesOf(v).filter(p=>p!==f.id);
      if(f.selected.has(v.id))list=n===SOLO?[SOLO]:keys([...list.filter(p=>p!==SOLO),n]);
      putPeople(v,list);
    }
  },'已更新同行记录',new Map(),()=>{setLens('companion',n);$('#panel').scrollTop=0});
}
async function deleteLens(){
  const {kind,id}=lensForm,isStage=kind==='stage';
  if(!id||!await ask(isStage?'删除这个人生阶段？':'移除这个同行标记？','所有城市、到访、照片与其他标记都会保留。','移除',true))return;
  await change(d=>{
    if(isStage)d.stages=d.stages.filter(s=>s.id!==id);
    else for(const v of d.visits)if(namesOf(v).includes(id))putPeople(v,v.people.filter(n=>n!==id));
  },'已移除，原始足迹已保留',new Map(),()=>setLens(kind));
}
Object.assign(actions,{
  lens:kind=>openLens(kind),stagePage:id=>openLens('stage',id),companionPage:id=>openLens('companion',id),
  selectLens:id=>openLens(ui.lens,id),newLens:kind=>editLens(kind),editLens:id=>editLens(ui.lens,id),
  lensIdea:n=>{const input=$('#lens-name');input.value=n;input.oninput()},
  soloLens:()=>editLens('companion','',SOLO),lensCard:id=>openStudio(ui.lens,id),
  lensPhoto:i=>showPhoto(photosFor(timeRows()),Number(i)),
  returnLens:()=>{const c=ui.backLens;if(c)openLens(c.kind,c.id)},
  checkFiltered:()=>{lensForm.filtered.forEach(v=>markSelected(v,true));drawChoices()},
  uncheckFiltered:()=>{lensForm.filtered.forEach(v=>markSelected(v,false));drawChoices()},
  resetChoices:()=>{lensForm.include.clear();lensForm.exclude.clear();drawChoices()},
  saveLens,deleteLens
});
