'use strict';
// An etched travel seal in the margin. Only the visible artwork depends on the
// city. It doesn't assign a location, a visit date or a narrative.
function travelSeal(p,v){
  const date=dateLabel(v.date,'number');
  return `<span class="seal">
    <svg viewBox="0 0 118 78" class="seal-ink" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">
      <path d="M1 34q10-4 21 0t20 0M1 39q10-4 21 0t20 0M1 44q10-4 21 0t20 0M1 49q10-4 21 0t20 0" opacity=".58"/>
      <g transform="translate(48,9) rotate(-9 28 28)"><circle cx="28" cy="28" r="34" stroke-width="1.65"/><circle cx="28" cy="28" r="30.8" stroke-dasharray="1 2"/>
        <path transform="translate(28 31) scale(.28 .34)" stroke-width="3.4" d="${Passport.glyphFor(p)}"/>
        <path d="M25 6h6m-3-3v6M14 10h2m25 3h1m-1-2v3"/>
      </g>
    </svg>
    <time class="when">${h(date)}</time>
  </span>`;
}
function momentStrip(v,p,hasBanner=false){
  const items=sortedMoments(v);
  const action=btn('newMoment',icon('plus',15)+'记瞬间','write-instant',v.id);
  const label=isDay(v.date)?'回放这一天':'回放本次到访';
  const play=btn('dayView',icon('play',14)+`<span>${label}</span>`,'watch-day',v.id);
  const middle=hasBanner||ui.theme==='film'?(items.length?`<small>${items.length} 个瞬间</small>`:''):btn('cityFilm',icon('film',15)+'城市胶片','film-link',v.id);
  const rows=items.map(m=>{
    const title=m.title||m.text||'照片';
    const picture=m.photo?btn('momentImage',imageById(m.photo,'放大瞬间照片'),'moment-pic',v.id,`data-photo="${h(m.photo)}"`):'';
    return `<div class="instant-row">
      ${btn('editMoment',`<time>${h(m.time||'· · ·')}</time><span class="instant-dot"></span><span class="flex1"><strong>${h(title)}</strong>${m.text&&m.title?`<small>${h(m.text)}</small>`:''}</span>${icon('edit',14)}`,'instant-open',v.id,`data-mid="${h(m.id)}" aria-label="修改 ${h(cap(title,22))}"`)}
      ${picture}</div>`;
  });
  return `<section class="day-strip" aria-label="这次到访的瞬间">
    <div class="day-links">${play}${middle}${action}</div>
    ${rows.slice(0,3).join('')}${rows.length>3?`<details class="other-instants"><summary>另外 ${rows.length-3} 个瞬间</summary>${rows.slice(3).join('')}</details>`:''}
  </section>`;
}
let instantForm=null;
function instantValues(){
  return {title:$('#instant-place').value.trim(),time:$('#instant-time').value,text:$('#instant-text').value.trim(),photo:instantForm.photo};
}
function openMoment(id,mid='',back=null,photo=''){
  const v=visit(id);if(!v)return;
  const previous=momentsOf(v).find(m=>m.id===mid);
  if(mid&&!previous)return toast('这个瞬间已经不存在。');
  const f=instantForm={id,mid,photo:previous?.photo||photo,extra:null,reading:false,back};
  const time=previous?.time??(v.date===today()?clockNow():'');
  const p=place(v.place),city=shortName(p.name);
  dialog(previous?'编辑瞬间':'记一个瞬间',`<div class="stack">
    <div class="instant-city">${icon('pin',17)}<strong>${h(city)}</strong><time>${h(dateLabel(v.date,'number'))}</time><small>收进本次到访</small></div>
    <div class="instant-where">
      ${field('在哪里',`<input id="instant-place" maxlength="80" placeholder="街道、店名或风景" value="${h(previous?.title||'')}">`)}
      ${field('几点',`<input id="instant-time" type="time" value="${h(time)}">`,'选填')}
    </div>
    ${field('想记住什么',`<textarea id="instant-text" rows="3" placeholder="写下当时的一句话…" maxlength="1500">${h(previous?.text||'')}</textarea>`)}
    <div id="instant-images"></div>
    <input type="file" id="instant-file" hidden accept="image/*">
    <p class="notice" id="instant-warning" hidden></p>
  </div>`,(previous?btn('deleteMoment','删除瞬间','text-button danger'):secondary('close','取消'))+mainButton('saveMoment',previous?'保存修改':'保存瞬间','check'),'instant-editor',back);
  const original=JSON.stringify(instantValues());
  hasDraft=()=>f.reading||original!==JSON.stringify(instantValues());
  $('#instant-file').onchange=guard(async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file||f.reading)return;
    const save=$('[data-act=saveMoment]',modal);
    f.reading=true;save.disabled=true;drawInstantPics();
    try{
      const a=await readShot(file);
      if(f!==instantForm||!save.isConnected)return;
      const same=v.photos.find(id=>photoSrc(id)===a.src);
      f.extra=same?null:a;f.photo=same||a.id;
      if(a.time&&a.date===v.date&&!$('#instant-time').value)$('#instant-time').value=a.time;
      const note=$('#instant-warning');
      note.hidden=!a.date||a.date===v.date;
      note.textContent='照片拍摄于 '+dateLabel(a.date,'number')+'。保存后仍属于这次到访，原到访日期会保留。';
    }finally{
      f.reading=false;
      if(save.isConnected&&instantForm===f){save.disabled=false;drawInstantPics()}
    }
  });
  drawInstantPics();
}
function drawInstantPics(){
  const f=instantForm,v=visit(f.id);
  const choices=keys([f.extra?.id,...v.photos]);
  $('#instant-images').innerHTML=`<div class="spread"><span class="form-label">瞬间照片</span>
    ${btn('instantPick',icon('photo',16)+(f.reading?'读取中…':'从设备选择'),'text-button','',''+(f.reading?'disabled':''))}</div>
    ${choices.length?`<div class="instant-pick">${choices.map((id,i)=>btn('instantChoose',
      `<img src="${f.extra?.id===id?f.extra.src:photoSrc(id)}" alt="第 ${i+1} 张照片">${id===f.photo?icon('check',17):''}`,
      id===f.photo?'marked':'',id,`aria-pressed="${id===f.photo}"`)).join('')}</div>`:''}
    ${muted(f.photo?'再次点选可取消。已存入手账的照片会保留。':'时间、地点和照片都可省略，写一句也可以。')}`;
}
async function saveMoment(){
  const f=instantForm;if(f.reading)return;
  const item=instantValues(),photos=new Map();
  if(f.extra?.id===item.photo)photos.set(item.photo,f.extra.src);
  if(!item.title&&!item.text&&!item.photo)return toast('写一句话、填个地点或选张照片，就能留住这个瞬间。');
  let newItem;
  await change(d=>{
    const v=d.visits.find(row=>row.id===f.id);
    newItem=insertInstant(v,item,f.mid);
  },f.mid?'瞬间已更新':'已收进这次到访',photos);
  if(f.back)f.back(newItem.id);
  else{
    const current=$('[data-mid="'+newItem.id+'"]');
    const details=current?.closest('details');if(details)details.open=true;
    current?.scrollIntoView({block:'nearest'});
  }
}
async function removeMoment(){
  const f=instantForm;
  if(!f.mid||!await ask('删除这个瞬间？','会保留原来的到访、照片和其他瞬间。','删除',true))return;
  await change(d=>{
    const v=d.visits.find(row=>row.id===f.id);
    setMoments(v,momentsOf(v).filter(m=>m.id!==f.mid));
  },'已移除瞬间，照片仍在手账中');
  f.back?.();
}
Object.assign(actions,{
  newMoment:id=>openMoment(id),editMoment:(id,b)=>openMoment(id,b.dataset.mid),
  instantPick:()=>$('#instant-file').click(),instantChoose:id=>{
    instantForm.photo=instantForm.photo===id?'':id;
    if(instantForm.photo!==instantForm.extra?.id)$('#instant-warning').hidden=true;
    else $('#instant-warning').hidden=!instantForm.extra.date||instantForm.extra.date===visit(instantForm.id).date;
    drawInstantPics();
  },
  saveMoment,deleteMoment:removeMoment,
  momentImage:(id,b)=>{const ids=visit(id).photos;showPhoto(ids,ids.indexOf(b.dataset.photo))}
});
