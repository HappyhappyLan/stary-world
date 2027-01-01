'use strict';
const paths={
 play:'M7 4l13 8-13 8Z',pause:'M8 4v16M16 4v16',
 film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4',
 tray:'M3 13l3-9h12l3 9v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Zm0 0h5l2 3h4l2-3h5',
 moment:'M12 3a9 9 0 1 0 9 9M12 7v5l3 2M19 2v6m-3-3h6',
 rewind:'M4 4v16m16-2L8 12l12-6v12z',
 gallery:'M6 3h14v14H6ZM3 7v13h13M6 14l5-5 3 3 3-2 3 3M16 6h.1',
 compass:'M12 2a10 10 0 1 0 .01 0M16.7 7.3l-3 6.4-6.4 3 3-6.4zM11 11l2 2',
 people:'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 5a3.5 3.5 0 0 1 0 7m2 3c2.5 0 4 2.2 4 5v1',
 scene:'M3 19h18L14 7l-4 7-2-4zM5 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 favorite:'m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.2 2 9.3l6.9-1z',
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',close:'M5 5l14 14M19 5L5 19',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',
 star:'M12 1Q13 11 23 12Q13 13 12 23Q11 13 1 12Q11 11 12 1Z',
 stars:'M9 4Q10 12 17 13Q10 14 9 22Q8 14 1 13Q8 12 9 4ZM18 1Q18 5 22 6Q18 6 18 11Q17 6 13 6Q17 5 18 1Z',
 heart:'M20.5 5.8C17 2.3 13.5 4.2 12 7 10.5 4.2 7 2.3 3.5 5.8S2.4 14 12 21C21.6 14 24 9.3 20.5 5.8Z',
 find:'M17 10.5a6.75 6.75 0 1 1-13.5 0 6.75 6.75 0 1 1 13.5 0M15.6 15.6 21 21',
 menu:'M4 6h16M4 12h16M4 18h16',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
 route:'M6 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 1 0 0 5Zm2.5-2.5H16a4 4 0 0 1 0 8H8a3.5 3.5 0 0 0 0 7h7.5m2.5-2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
 person:'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM4 21a8 6 0 1 1 16 0Z',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4m8-4v4M7 14h1m3 0h1m3 0h1M7 17h1m3 0h1',
 stats:'M4 20v-7M9 20V5m6 15V9m5 11V3',
 clock:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM12 7v5l3 2',
 pin:'M12 22Q4.1 14.2 4.1 10a7.9 7.9 0 0 1 15.8 0Q19.9 14.2 12 22ZM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
 aim:'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16ZM12 1v5m0 12v5M1 12h5m12 0h5M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
 full:'M3 9V4h5M16 4h5v5M3 15v5h5m8 0h5v-5',shrink:'M8 3v6H2m14-6v6h6M8 21v-6H2m14 6v-6h6',
 share:'M12 15V2m-4 4 4-4 4 4M7 10H4v10q0 1 1 1h14q1 0 1-1V10h-3',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
 layers:'M2 7l10-5 10 5-10 5L2 7Zm1 5 9 5 9-5M3 17l9 5 9-5',
 edit:'M4 16L16.5 3.5a2.85 2.85 0 0 1 4 4L8 20l-5 1ZM14.5 5.5l4 4',
 trash:'M3 6h18M9 3h6M5 6l1.5 15h11L19 6M10 10v7m4-7v7',
 check:'M4 12l5 5L20 6',undo:'M4 4v7h7M4.2 11A8.5 8.5 0 1 1 7 19',
 photo:'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1ZM3 17l6-6 4 4 3-3 5 5M15.7 6.8a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 1 0 0-3.4Z',
 chat:'M21 11.5a9 8.5 0 0 1-12.5 7.8L3 21l1.5-5a9 8.5 0 1 1 16.5-4.5ZM8 10h8m-8 4h5',
 download:'M3 15v5h18v-5M12 3v12m-5-5 5 5 5-5',
 upload:'M3 15v5h18v-5M12 15V3M7 8l5-5 5 5',
 sync:'M21 5v6h-6m6 0A9.2 9.2 0 0 0 5 6M3 19v-6h6m-6 0a9.2 9.2 0 0 0 16 5',
 filter:'M4 6h16M7 12h10M10 18h4',bell:'M20 17H4l1.5-3V9a6.5 6.5 0 0 1 13 0v5ZM10 21h4',
 world:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM12 2a5 10 0 1 0 0 20 5 10 0 1 0 0-20ZM2 12h20',
 file:'M5 2h9l5 5v15H5zM14 2v6h5m-10 4h6m-6 4h4',card:'M2 4h20v16H2zM9 4v16m4-11h5m-5 5h3',
 sun:'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5M18.5 5.5 20 4',
 more:'M4 12a1 1 0 1 0 0 .1ZM12 12a1 1 0 1 0 0 .1ZM20 12a1 1 0 1 0 0 .1Z',
 book:'M12 5C8 2 5 3 2 4v16q5-2.5 10 0 5-2.5 10 0V4q-5-2-10 1Zm0 0v15',
 tag:'M3 3h9l9 9-9 9-9-9ZM8 7a1 1 0 1 0 0 2 1 1 0 1 0 0-2Z',
 swap:'M4 8h16l-4-4m4 12H4l4 4'
};
const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]||paths.star}"/></svg>`;
const btn=(act,body,cls='',id='',extra='')=>`<button type="button" data-act="${h(act)}" data-id="${h(id)}" class="${cls}" ${extra}>${body}</button>`;
const ib=(act,symbol,title,id='',cls='')=>btn(act,icon(symbol,19),'icon-button '+cls,id,`title="${h(title)}" aria-label="${h(title)}"`);
const mainButton=(act,label,symbol='',id='')=>btn(act,(symbol?icon(symbol):'')+h(label),'primary',id);
const secondary=(act,label,symbol='',id='')=>btn(act,(symbol?icon(symbol):'')+h(label),'secondary',id);
const option=(v,label,sel)=>`<option value="${h(v)}"${String(v)===String(sel)?' selected':''}>${h(label)}</option>`;
const chip=(act,title,id,on=false,symbol='')=>btn(act,(symbol?icon(symbol,15):'')+h(title),'chip'+(on?' active':''),id,`aria-pressed="${!!on}"`);
const field=(title,input,extra='')=>`<label class="field"><span>${h(title)}${extra?`<small>${h(extra)}</small>`:''}</span>${input}</label>`;
const grouped=(...els)=>`<div class="row wrap">${els.join('')}</div>`;
const switchLabel=(id,name,state,desc='')=>`<label class="line-option"><span>${h(name)}${desc?`<small>${h(desc)}</small>`:''}</span><input id="${id}" type="checkbox" ${state?'checked':''}></label>`;
const sectionHead=(title,action='')=>`<div class="spread section-head"><h3>${h(title)}</h3>${action}</div>`;
const menuRow=(act,title,descr,symbol,id='')=>btn(act,`<span class="menu-icon">${icon(symbol,19)}</span><span class="flex1"><strong>${h(title)}</strong>${descr?`<small>${h(descr)}</small>`:''}</span>${icon('next',16)}`,'menu-row',id);
const muted=text=>`<p class="hint">${h(text)}</p>`;
const emptyState=(title,desc,act='',label='')=>`<div class="empty">${icon('stars',25)}<h3>${h(title)}</h3>${muted(desc)}${act?secondary(act,label):''}</div>`;
const thumb=(p,photo='',size='')=>photo&&photoSrc(photo)?`<img class="thumb ${size}" src="${photoSrc(photo)}" alt="">`:`<span class="thumb initial ${size}">${h(Array.from(p.name)[0]||'星')}</span>`;
const avatar=()=>data.profile.avatar&&photoSrc(data.profile.avatar)?`<img class="avatar" src="${photoSrc(data.profile.avatar)}" alt="头像">`:`<span class="letter-avatar">${h(Array.from(data.profile.name)[0]||'星')}</span>`;
const tagButtons=tags=>tags.length?`<div class="tag-list">${tags.map(t=>btn('tag','#'+h(t),'tag',t)).join('')}</div>`:'';
const imageById=(id,alt='')=>`<img src="${photoSrc(id)}" alt="${h(alt)}" loading="lazy">`;
const textBody=text=>text?`<p class="prose">${h(text)}</p>`:'';
const artThumb=()=>`<span class="mini-art"><span></span></span>`;
const isMobile=()=>matchMedia('(max-width:800px)').matches;
const reduceMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const ui={tab:'map',page:'city',pid:'',tripId:'',year:'',query:'',group:'recent',region:'',listYear:'',filter:'visited',tag:'',mapYear:'',yearMemory:0,theme:'jade',labels:true,art:true,mode:'stars',focusVisit:'',backTrip:null,tripStop:'',picking:false,expanded:false,motion:true,scene:'auto',lens:'year',lensId:'',backLens:null,wandering:false,fromCalendar:'',isHome:true};
const actions={};
const modal=$('#modal'),box=$('#lightbox');
let onDialogExit=null,hasDraft=null,toastTimer=0,returnFocus=null;
function toast(text,undo=false,filmId=''){
  clearTimeout(toastTimer);
  const host=$('#messages');
  if(modal.open){
    const slot=$('#dialog-msg');
    if(slot){slot.textContent=text;slot.hidden=false}
    return;
  }
  host.innerHTML=`<div class="toast"><span>${h(text)}</span>${filmId&&visit(filmId)?btn('cityFilm','看胶片','toast-film',filmId):''}${undo&&Vault.canUndo?btn('undo','撤销','undo'):''}${ib('toastClose','close','关闭提示')}</div>`;
  toastTimer=setTimeout(()=>host.replaceChildren(),undo?7500:4100);
}
const reportError=e=>{if(e?.name!=='AbortError'){console.error(e);toast(e?.message||'本次操作没有完成，请重试')}};
function dialog(title,body,foot='',cls='',exit=null){
  if(!modal.open)returnFocus=document.activeElement;
  $('#messages').replaceChildren();
  modal.className=cls;
  onDialogExit=exit;hasDraft=null;
  modal.innerHTML=`<div class="modal-shell"><header class="modal-head"><h2 id="dialog-title">${h(title)}</h2>${ib('close','close','关闭')}</header>
    <div class="dialog-scroll">${body}</div><div id="dialog-msg" role="alert" hidden></div>${foot?`<footer class="modal-foot">${foot}</footer>`:''}</div>`;
  if(!modal.open)modal.showModal();
  $('.dialog-scroll',modal).scrollTop=0;
}
function dismiss(restore=true){
  if(!modal.open)return;
  if(typeof stopDayPlayer==='function')stopDayPlayer();
  const cb=onDialogExit;onDialogExit=null;hasDraft=null;modal.close();modal.innerHTML='';
  if(restore&&cb)cb();else if(restore&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
}
async function requestDismiss(){
  if(CityFilm.saving)return;
  if($('#auto-state',modal))return entry.auto.finish(true);
  if(hasDraft?.()&&!await ask('放弃未保存的修改？','这次填写的内容还未保存。取消后可以继续编辑。','放弃修改',true))return;
  dismiss();
}
function ask(title,text,yes='确认',danger=false){
  return new Promise(resolve=>{
    const el=document.createElement('dialog');el.className='ask';
    el.setAttribute('aria-label',title);
    el.innerHTML=`<h2>${h(title)}</h2><p class="prose">${h(text)}</p><div class="row"><button class="secondary" value="cancel" autofocus>取消</button><button class="${danger?'red':'primary'}" value="yes">${h(yes)}</button></div>`;
    document.body.append(el);
    el.addEventListener('click',e=>{const b=e.target.closest('button');if(b)el.close(b.value)});
    el.addEventListener('close',()=>{el.remove();resolve(el.returnValue==='yes')});
    el.showModal();
  });
}
async function change(fn,msg,imgs=new Map(),after=null,filmId=''){
  const next=structuredClone(data);
  fn(next);
  await Vault.commit(next,imgs);
  dismiss(false);
  if(after)after();
  render({fit:!!after});
  toast(Vault.warning?'仅本页保存，请导出备份':msg,true,Vault.warning?'':filmId);
}
function sheet(up){
  document.body.classList.toggle('sheet-up',!!up&&isMobile());
  $('#handle').setAttribute('aria-expanded',String(!!up));
}
function fullscreen(on){
  ui.expanded=on;document.body.classList.toggle('expanded',on);
}
function clearFilters(){ui.tag='';ui.mapYear='';ui.filter='visited'}
function setCity(id){
  ui.backLens=null;ui.fromCalendar='';ui.wandering=false;ui.isHome=false;
  ui.pid=id;ui.tab='map';ui.page='city';ui.tripId='';ui.tripStop='';ui.backTrip=null;ui.focusVisit='';
  ui.query='';ui.region='';ui.listYear='';
  clearFilters();
  if(wished(id)&&!visitsAt(id).length)ui.filter='wishes';
  fullscreen(false);sheet(false);
}
function openCity(id,fitted=false){
  if(!place(id))return;
  dismiss(false);setCity(id);
  render({fit:fitted,scroll:true});
  if(!fitted)StarMap.reveal(id,false,true);
}
const guard=fn=>async(...args)=>{try{return await fn(...args)}catch(e){reportError(e)}};
let photoSet=[],photoIndex=0;
function showPhoto(ids,index=0){
  photoSet=ids.filter(id=>photoSrc(id));if(!photoSet.length)return;
  photoIndex=(index+photoSet.length)%photoSet.length;
  box.innerHTML=`<div class="box-counter">${photoIndex+1} / ${photoSet.length}</div>${ib('boxEnd','close','关闭照片','','box-close')}
    ${imageById(photoSet[photoIndex],'旅行照片')}
    ${photoSet.length>1?ib('boxBack','back','上一张','','box-left')+ib('boxNext','next','下一张','','box-right'):''}`;
  if(!box.open)box.showModal();
}
Object.assign(actions,{
  close:requestDismiss,toastClose:()=>$('#messages').replaceChildren(),
  undo:async()=>{
    await Vault.undo();
    if(!place(ui.pid)){const p=allVisited()[0]||data.places[0];setCity(p?.id||'')}
    else if(ui.tab==='map'&&ui.page==='city')setCity(ui.pid);
    render({fit:true});toast('已撤销上一步');
  },
  sheet:()=>sheet(!document.body.classList.contains('sheet-up')),
  boxBack:()=>showPhoto(photoSet,photoIndex-1),boxNext:()=>showPhoto(photoSet,photoIndex+1),boxEnd:()=>box.close(),
  photo:(id,b)=>showPhoto(visit(id)?.photos||[],Number(b.dataset.n||0)),
  city:id=>openCity(id),tag:id=>{ui.tag=id;ui.mapYear=ui.tab==='year'?ui.year:'';ui.filter='visited';ui.tab='map';ui.page='list';ui.group='recent';ui.query='';ui.region='';ui.listYear='';sheet(false);render({fit:true,scroll:true})},
  full:()=>{fullscreen(!ui.expanded);render({fit:true})}
});
document.addEventListener('click',guard(async e=>{
  const b=e.target.closest('[data-act]');
  if(!b||b.disabled||WriteQueue.busy)return;
  const a=actions[b.dataset.act];
  if(!a)return;
  $('#dialog-msg')?.setAttribute('hidden','');
  const result=a(b.dataset.id||'',b,e);
  if(result instanceof Promise){
    b.disabled=true;
    try{await result}finally{if(b.isConnected)b.disabled=false}
  }
}));
modal.addEventListener('cancel',e=>{e.preventDefault();requestDismiss()});
window.addEventListener('beforeunload',e=>{
  if(modal.open&&hasDraft?.()){e.preventDefault();e.returnValue=''}
});
box.addEventListener('click',e=>{if(e.target===box)box.close()});
box.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight')actions.boxNext();if(e.key==='ArrowLeft')actions.boxBack();
});
let touchX;
box.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX},{passive:true});
box.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-touchX;
  if(Math.abs(dx)>70)(dx<0?actions.boxNext:actions.boxBack)();
},{passive:true});
