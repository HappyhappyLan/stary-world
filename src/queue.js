'use strict';
// The run holds IDs only. Notes and drafts go through the same two paths as the city journal.
// Navigation, skipping, and selecting a star never commit a visit.
const WriteQueue=(()=>{
  let run=null,resume=null;
  const active=()=>!!run&&ui.tab==='map'&&ui.page==='write';
  const current=()=>active()&&visit(run.pending[0])||null;
  const todo=(rows=data.visits)=>rows.filter(awaitsMemory);
  const total=()=>todo().length;
  const drafts=id=>noteDrafts.get(id)||'';
  const uniqueRows=ids=>orderVisits([...new Set(ids)]);
  const parked=v=>resume&&resume.id===v.id&&resume.place===v.place&&resume.date===v.date;
  const prompts={
    '杭州':'那天的西湖，是什么颜色？','绍兴':'走在绍兴，最想留住哪一幕？',
    '嘉兴':'那天的嘉兴，你还记得什么声音？','苏州':'沿着小巷走，最先想起什么？',
    '上海':'那天的上海，哪段路最难忘？','武汉':'在武汉，哪个味道最让你惦记？',
    '成都':'如果再去成都，最想吃哪一口？','北京':'那天的北京，天气怎么样？',
    '重庆':'哪一段上坡路，你现在还记得？','南京':'如果给南京寄张明信片，会写什么？'
  };
  const thoughts=['闭上眼，最先想起的是哪一幕？','那天，谁和你走在一起？','还记得抵达时的天气吗？','哪一道当地的味道让你怀念？','如果再去，想在哪儿多留一会儿？','这趟旅行里，哪件小事让你笑了？','那个地方听起来是什么样的？','离开时，最后看了一眼什么？'];
  function question(p){
    const name=shortName(p.name);
    if(Object.hasOwn(prompts,name))return prompts[name];
    return thoughts[Math.floor(starNoise(p,9)*thoughts.length)];
  }
  async function init(){resume=await Vault.pref('writingCursor').catch(()=>null)}
  function remember(){
    if(run.scope!=='all')return;
    const v=current()||visit(run.skipped[0]);
    resume=v?{id:v.id,date:v.date,place:v.place}:null;
    Vault.setting('writingCursor',resume||undefined).catch(()=>{});
  }
  function start(rows,scope='all',name='全部足迹',search=null){
    if(active()||Rewind.active)return;
    const blank=todo(rows);
    if(!blank.length){toast('这一组足迹都写过了');return}
    const ids=keys(blank.map(v=>v.id));
    if(scope==='all'){
      const at=blank.findIndex(parked);
      if(at>0)ids.unshift(...ids.splice(at,1));
    }
    dismiss(false);
    $('#messages').replaceChildren();
    run={scope,name,search,pending:ids,order:ids.slice(),skipped:[],written:[],count:ids.length,busy:false,last:null,
      prev:structuredClone(ui),up:document.body.classList.contains('sheet-up'),scroll:$('#panel').scrollTop};
    setCity(visit(ids[0]).place);ui.page='write';
    refresh('',true);
  }
  function exit(toVisit=''){
    if(!active()||run.busy)return;
    const state=run;
    remember();
    run=null;
    const {theme,scene,mode,labels,motion,art}=ui;
    Object.assign(ui,state.prev,{theme,scene,mode,labels,motion,art});
    fullscreen(ui.expanded);
    sheet(state.up);
    if(toVisit&&visit(toVisit)){
      setCity(visit(toVisit).place);ui.focusVisit=toVisit;
      render({fit:true,scroll:true});return;
    }
    render({fit:true});
    $('#panel').scrollTop=state.scroll;
    if(state.search)openFinder('search',state.search);
    else $('[data-act="writeQueue"]')?.focus({preventScroll:true});
  }
  function refresh(message='',fit=false){
    const v=current();
    ui.pid=v?.place||visit(run.written.at(-1))?.place||visit(run.skipped[0])?.place||run.prev.pid;
    ui.focusVisit=v?.id||'';
    run.message=message;remember();
    render({scroll:true,fit});
    if(v){
      StarMap.reveal(v.place,true);
      const field=$('#queue-text');
      if(field&&!isMobile()){field.focus({preventScroll:true});field.setSelectionRange(field.value.length,field.value.length)}
    }else $('#panel [data-act="queueRetry"],#panel .queue-done button')?.focus({preventScroll:true});
  }
  function pick(id){
    if(!active()||run.busy||id===current()?.id)return;
    const source=[run.pending,run.skipped].find(ids=>ids.includes(id));
    if(!source)return;
    source.splice(source.indexOf(id),1);
    run.pending.unshift(id);refresh();
  }
  function select(pid){
    if(!active()||run.busy)return;
    const ids=[...run.pending,...run.skipped].filter(id=>visit(id)?.place===pid);
    const target=ids.find(id=>id!==current()?.id)||ids[0];
    if(target)pick(target);
  }
  function skip(){
    if(!current()||run.busy)return;
    const id=run.pending.shift();
    run.skipped.push(id);
    refresh(drafts(id).trim()?'草稿已保留，可以回头再写':'已留到本轮最后');
  }
  function retry(){
    if(!active()||run.busy||run.pending.length||!run.skipped.length)return;
    run.pending=run.skipped.splice(0);refresh();
  }
  function lock(on){
    run.busy=on;
    $('#panel').setAttribute('aria-busy',String(on));
    const field=$('#queue-text');
    if(field)field.readOnly=on;
    const next=$('[data-act="queueSave"]');
    if(next)next.disabled=on||!field?.value.trim();
  }
  async function save(){
    const v=current(),input=$('#queue-text'),value=input?.value.trim();
    if(!v||!value||run.busy||noteBusy.has(v.id)||input.dataset.visit!==v.id)return;
    noteBusy.add(v.id);lock(true);
    try{
      await appendMemory(v.id,value,true);
      run.last={rev:Vault.revision,id:v.id,text:value};
      run.written.push(run.pending.shift());
    }finally{noteBusy.delete(v.id);lock(false)}
    refresh(Vault.warning?'仅本页保存，请及时导出备份':'已记下 '+shortName(place(v.place).name));
  }
  async function undo(){
    if(!active()||run.busy||!run.last||run.last.rev!==Vault.revision||!Vault.canUndo)return;
    const {text,id}=run.last;
    lock(true);
    try{
      await Vault.undo();
      run.last=null;
      run.written=run.written.filter(k=>k!==id);
      run.pending.unshift(id);retainDraft(id,text);
    }finally{lock(false)}
    refresh('已撤销，文字保留在草稿里');
  }
  function points(){
    if(!active())return [];
    const left=new Set([...run.pending,...run.skipped]);
    const rows=uniqueRows(run.order.filter(id=>left.has(id)));
    return placesFor(rows.length?rows:uniqueRows(run.written));
  }
  function stats(){
    return `<div class="sky-title">连续补记</div><span class="sky-sub">${h(cap(run.name,15))} · 已补 ${run.written.length} / ${run.count}</span>`;
  }
  function launcher(){
    const left=total();
    if(!left)return '';
    return btn('writeQueue',icon('edit',15)+'连续补记 <b>'+left+'</b>','queue-launch','','aria-label="连续补记，剩余 '+left+' 次到访"');
  }
  function history(){
    return `<div class="queue-feedback"><span role="status" aria-live="polite">${h(run.message||'')}</span>
      ${run.last?.rev===Vault.revision&&Vault.canUndo?btn('queueUndo',icon('undo',14)+'撤销','text-button'):''}</div>`;
  }
  function shelf(rows,title,cls){
    if(!rows.length)return '';
    return `<section class="queue-shelf ${cls}">${sectionHead(title,'<small>'+rows.length+' 站</small>')}
       ${uniqueRows(rows).map(v=>{
         const p=place(v.place);
         return btn('queuePick',`<span>${h(shortName(p.name))}</span>${drafts(v.id).trim()?'<em>草稿</em>':''}<time>${h(dateLabel(v.date,'number'))}</time>${icon('next',14)}`,'queue-row',v.id)
       }).join('')}</section>`;
  }
  function panel(){
    const v=current(),left=run.pending.length;
    const head=`<div class="queue-heading">${btn('queueClose',icon('back',16)+'退出补记','text-button')}
      <span>已补 ${run.written.length} · 跳过 ${run.skipped.length}</span></div>
      <div class="meter queue-meter"><span style="width:${run.written.length/run.count*100}%"></span></div>`;
    if(!v){
      const later=run.skipped.length,last=run.written.at(-1);
      return `<section class="queue-page">${head}<div class="queue-done">${icon('stars',36)}<h2>${later?'这一轮，先写到这里':'这一组足迹都写好了'}</h2>
       <p>${run.written.length?'补上了 '+run.written.length+' 段记忆。':''}${later?'还有 '+later+' 次到访可以慢慢写。':''}</p>
       ${later?mainButton('queueRetry','再看跳过的 '+later+' 站','rewind'):mainButton('queueClose','完成补记','check')}
       ${last?btn('queueRead','读刚才的手记'+icon('next',15),'text-button',last):''}
      </div>${history()}${shelf(run.skipped,'稍后再写','parked')}</section>`;
    }
    const p=place(v.place),value=drafts(v.id);
    return `<section class="queue-page">
      ${head}
      <header class="ink-heading">
        <div class="journal-meta">${h(regionName(p.country,p.province))} · 剩余 ${left} 站</div>
        <div class="ink-title">${placeTitle(p)}${travelSeal(p,v)}</div>
      </header>
      <div class="queue-form">
        <label for="queue-text">${h(question(p))}</label>
        <textarea rows="3" maxlength="500" autocomplete="off" aria-describedby="queue-draft" id="queue-text" data-visit="${h(v.id)}" placeholder="写下一句还记得的事…">${h(value)}</textarea>
        <div id="queue-draft"><span>${value?Vault.warning?'此页草稿':'本机草稿':''}</span><small>${value.length} / 500</small></div>
        <div class="queue-actions">${btn('queueSkip','先跳过','text-button')}
          ${btn('queueSave',(left===1?'记下这一站':'记下并继续')+icon(left===1?'check':'right',16),'primary','',value.trim()?'':'disabled')}</div>
        ${history()}
      </div>
      ${shelf(run.skipped,'稍后再写','parked')}
      ${shelf(run.pending.slice(1),'接下来的城市','upcoming')}
    </section>`;
  }
  journalPanel.addEventListener('input',e=>{
    const el=e.target;if(el.id!=='queue-text'||run?.busy)return;
    const id=el.dataset.visit;
    retainDraft(id,el.value);
    $('[data-act="queueSave"]').disabled=!el.value.trim();
    $('#queue-draft small').textContent=el.value.length+' / 500';
    const state=$('#queue-draft span');
    state.textContent=el.value?'暂存中…':'';
    const job=draftWrites.get(id);
    job?.then(()=>{
      if(state.isConnected&&el.value&&(!draftWrites.has(id)||draftWrites.get(id)===job)){
        state.textContent=draftWrites.has(id)||Vault.warning?'仅此页草稿':'本机草稿';
      }
    });
  });
  journalPanel.addEventListener('keydown',guard(async e=>{
    if(e.target.id!=='queue-text'||e.key!=='Enter'||e.shiftKey||e.isComposing||e.keyCode===229)return;
    e.preventDefault();await save();
  }));
  journalPanel.addEventListener('focusin',e=>{
    if(e.target.id==='queue-text'&&isMobile())sheet(true);
  });
  Object.assign(actions,{
    writeQueue:()=>start([...data.visits].sort(recentFirst)),
    writeMatches:()=>start(orderVisits(finder.queue||[]),'search',finder.query,finder.query),
    writeTrip:id=>{const t=findTrip(id);if(t)start(orderVisits(t.stops),'trip',t.name)},
    queueSkip:skip,queueSave:save,queueRetry:retry,queuePick:pick,queueUndo:undo,
    queueRead:id=>exit(id),queueClose:()=>exit()
  });
  return {init,launcher,total,todo,panel,points,stats,select,exit,
    get active(){return active()},get busy(){return active()&&run.busy},get isTrip(){return active()&&run.scope==='trip'}};
})();
