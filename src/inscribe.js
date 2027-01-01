'use strict';
// One existing visit per editor. Serialize writes and keep its opening snapshot
// as a single undo step, including pictures removed during the session.
function entryTags(f){
  return keys([...f.tags,...($('#extra-tags')?.value||'').split(/[\s，,、;；#＃]+/u)]);
}
function inscribe(f){
  const start=data, id=f.item.id;
  const status=document.createElement('div');
  status.id='auto-state';status.setAttribute('role','status');
  $('.modal-foot',modal).before(status);
  let dirty=false,busy=null,timer,changed=false,composing=false,closing=false,revision=Vault.revision;
  function tell(msg,err=false){
    if(!status.isConnected)return;
    status.dataset.local=msg;
    status.classList.toggle('problem',err);JsonMirror.status();
  }
  const saved=()=>Vault.warning?tell('仅暂存本页，请及时导出备份',true):tell(changed?'✓ 已自动保存到本机 · '+new Date().toTimeString().slice(0,8):LocalBook.native?'修改后自动保存':'修改后自动保存到当前浏览器');
  saved();
  function snapshot(){
    const date=readDate(),text=$('#memory').value,spot=$('#visit-spot').value.trim();
    if((!date&&f.dateType!=='unknown')||dateType(date)!==f.dateType||!validateDate(date))throw Error('请填写有效时间，或选择待补');
    const v={...structuredClone(f.item),date,text,spot,photos:[...f.photos],tags:entryTags(f).filter(t=>!tagsFrom(text).includes(t))};
    if(v.filmCover&&!v.photos.includes(v.filmCover.photo))v.filmCover=null;
    if(momentsOf(v).length)repairPhotoLinks(v);
    putPeople(v,parsePeople($('#visit-people').value));
    return v;
  }
  async function drain(){
    while(dirty&&!composing){
      dirty=false;
      try{
        if(Vault.revision!==revision)throw Error('手账已在其他操作中更新，请重新打开本次到访');
        const v=snapshot(),next=structuredClone(start),i=next.visits.findIndex(row=>row.id===id);
        next.visits[i]=v;cleanJournal(next);
        if(JSON.stringify(visit(id))!==JSON.stringify(v)){
          await Vault.commit(next,new Map(f.pending),true,start);
          revision=Vault.revision;changed=true;
          if(noteDrafts.has(id))storeQuickDraft(id);
        }
      }catch(e){
        dirty=true;tell('尚未保存 · '+(e.message||'请重试'),true);return false;
      }
    }
    if(!dirty)saved();
    return !dirty;
  }
  async function flush(){
    clearTimeout(timer);
    if(!busy)busy=drain().finally(()=>{busy=null});
    const ok=await busy;
    return ok&&dirty&&!composing?flush():ok;
  }
  function queue(now=false){
    if(!status.isConnected||closing)return;
    dirty=true;clearTimeout(timer);tell('正在保存到本机…');
    if(!composing){if(now)flush();else timer=setTimeout(flush,280)}
  }
  const form=$('.dialog-scroll',modal);
  form.addEventListener('compositionstart',()=>{composing=true;clearTimeout(timer);tell('正在输入…')});
  form.addEventListener('compositionend',()=>{composing=false;queue()});
  form.addEventListener('input',e=>{if(e.target.type!=='file')queue()});
  form.addEventListener('change',e=>{if(e.target.type!=='file')queue(true)});
  async function finish(back){
    if(closing||composing)return;
    if(f.working){tell('正在处理照片，请稍候…');return}
    closing=true;form.inert=true;
    try{
      if(!await flush()){
        if(!back||!await ask('仍有修改未保存','继续编辑可修正问题。离开将放弃尚未写入的部分，已保存的内容会保留。','放弃未保存部分',true))return;
      }
      clearTimeout(timer);
      dismiss(back);
      if(changed){
        if(ui.tab==='map'&&ui.pid===f.p.id)ui.focusVisit=id;
        render();
        if(!modal.open)toast(Vault.warning?'仅本页保存，请导出备份':'本次修改已自动保存',true);
      }
    }finally{closing=false;form.inert=false}
  }
  f.auto={flush,queue,finish,pending:()=>!!(dirty||busy||composing||f.working)};
}
document.addEventListener('click',e=>{
  const key=e.target.closest('[data-act]')?.dataset.act;
  if($('#auto-state')&&['dateType','dateToday','adoptDay','entryTag','entryCompanion','removePhoto','firstPhoto'].includes(key))entry.auto.queue(true);
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&$('#auto-state'))entry.auto.flush();
});
