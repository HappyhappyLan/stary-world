'use strict';
async function imagePayload(file,edge=1600,quality=.88){
  let picture,url;
  try{
    try{picture=await createImageBitmap(file,{imageOrientation:'from-image'})}
    catch{
      url=URL.createObjectURL(file);
      picture=new Image();picture.src=url;await picture.decode();
    }
    const w=picture.width,h=picture.height;
    if(!w||!h)throw new Error('图片内容无法读取');
    const s=Math.min(1,edge/Math.max(w,h));
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(h*s));
    const ctx=c.getContext('2d');ctx.fillStyle='#f9f7f1';ctx.fillRect(0,0,c.width,c.height);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(picture,0,0,c.width,c.height);
    const src=c.toDataURL('image/jpeg',quality);
    if(!src.startsWith('data:image/jpeg;'))throw new Error('图片转换失败');
    return {id:uid('f'),src};
  }finally{picture?.close?.();if(url)URL.revokeObjectURL(url)}
}
let batch=null,profileDraft=null;
async function shotMetadata(file){
  let ex={};
  try{
    ex=await exifr.parse(file,{tiff:true,ifd0:true,exif:true,gps:true,reviveValues:false})||{};
  }catch{/* Metadata is optional. The photograph still works without EXIF. */}
  const raw=ex.DateTimeOriginal||ex.CreateDate;
  const day=raw instanceof Date?dateString(raw):String(raw||'').slice(0,10).replace(/:/g,'-');
  let suggestion=null,location=null;
  if(coordsOK(ex.latitude,ex.longitude)){
    location={lat:+ex.latitude.toFixed(5),lng:+ex.longitude.toFixed(5)};
    const nearby=nearestCity(location.lat,location.lng,data.places);
    if(nearby.near)suggestion=nearby.near;
  }
  const hm=raw instanceof Date?pad(raw.getHours())+':'+pad(raw.getMinutes()):String(raw||'').match(/[ T](\d{2}:\d{2})/)?.[1]||'';
  return {date:isDay(day)&&validateDate(day)?day:'',time:clockOK(hm)?hm:'',p:suggestion,location};
}
async function readShot(file){
  const {date,p,location,time}=await shotMetadata(file);
  const {id,src}=await imagePayload(file);
  return {id,src,name:file.name,date,p,location,time};
}
function batchPlan(items){
  const groups=[];
  for(const a of items){
    if(!a.p)continue;
    const pid=data.places.find(p=>placeMatch(a.p,p))?.id;
    const choices=pid&&a.date?visitsAt(pid).filter(v=>v.date===a.date):[];
    let target='';
    if(batch.merge){
      if(choices.length===1)target=choices[0].id;
      else if(choices.length>1)target=choices.some(v=>v.id===a.target)?a.target:a.target==='new'?'':'?';
    }
    let group=groups.find(g=>g.date===a.date&&g.target===target&&placeMatch(g.p,a.p));
    if(!group){group={p:a.p,date:a.date,items:[],target,choices};groups.push(group)}
    group.items.push(a);
  }
  return groups;
}
function startInbox(){
  if(!inboxOf(data).length)return openBatch();
  batch={items:inboxOf(data).map(a=>({id:a.photo,src:photoSrc(a.photo),date:a.date,time:a.time,p:null,queued:true})),working:false,merge:true,failed:[],duplicates:0,removed:new Set(),instant:true,inbox:true,dirty:false};
  openBatch(true);
}
function openBatch(resume=false){
  if(!resume)batch={items:[],working:false,merge:true,failed:[],duplicates:0,removed:new Set(),instant:true,inbox:false,dirty:false};
  const b=batch;
  dialog(b.inbox?'待整理照片':'从照片点亮',`<div class="stack">
    ${muted(b.inbox?'点选同日到访，或手动选择城市。没有归属的照片会留在这里。':'照片只在本机读取。核对拍摄日期和地点后再归档，也可以先收好，改天再整理。')}
    ${!b.inbox?`<label class="upload-btn" for="batch-upload">${icon('photo',21)}<span id="batch-hint">选择一张或多张照片</span>
      <input type="file" id="batch-upload" multiple accept="image/*" hidden></label>`:''}
    <div id="batch-body"></div>
  </div>`,`${b.inbox?secondary('close','取消'):btn('batchKeep','全部暂存','text-button')}${mainButton('batchSave','确认点亮','stars')}`,'wide-form sorting-room');
  hasDraft=()=>b.working||b.dirty;
  renderBatch();
  if(b.inbox)return;
  $('#batch-upload').onchange=guard(async e=>{
    const files=Array.from(e.target.files||[]);
    e.target.value='';if(!files.length)return;
    b.working=true;e.target.disabled=true;renderBatch();
    const known=new Set([...photosFor(data.visits).map(photoSrc),...inboxOf(data).map(a=>photoSrc(a.photo)),...b.items.map(a=>a.src)]);
    b.duplicates=0;
    for(const [i,file] of files.entries()){
      if(!$('#batch-hint')||batch!==b)break;
      $('#batch-hint').textContent='正在读取 '+(i+1)+' / '+files.length;
      try{
        const img=await readShot(file);
        if(known.has(img.src)){b.duplicates++;continue}
        b.items.push(img);b.dirty=true;known.add(img.src);
      }catch{b.failed.push(file.name)}
    }
    b.working=false;e.target.disabled=false;
    if(!$('#batch-body')||batch!==b)return;
    renderBatch();
  });
}
function shotRow(item,i,groups){
  const group=groups.find(g=>g.items.includes(item));
  const matching=item.date?placesFor(data.visits.filter(v=>v.date===item.date)):[];
  const shortcuts=matching.map(p=>btn('photoToPlace',h(shortName(p.name)),'photo-loc'+(item.p&&placeMatch(item.p,p)?' chosen':''),p.id,`data-shot-id="${h(item.id)}"`)).join('');
  const targets=group?.choices||[];
  const caption=[item.location?'拍摄定位':item.p?'已选地点':'无定位',item.time||'时间待补'].join(' · ');
  return `<article class="batch-row">
    ${btn('batchLook',`<img src="${item.src}" alt="预览第 ${i+1} 张照片">`,'shot-tile',item.id)}
    <div class="flex1">
      ${btn('batchCity',h(item.p?cityLabel(item.p):'选择城市')+icon('down',14),'text-button batch-city',item.id)}
      <small>${h(caption)}</small>
      <input type="date" value="${h(item.date)}" data-shot="${h(item.id)}" aria-label="第 ${i+1} 张拍摄日期">
    </div>
    ${ib('batchDrop','close',item.queued?'移除这张待整理照片':'不导入此照片',item.id)}
    ${shortcuts?`<div class="same-day-pick"><span>同日去过</span>${shortcuts}</div>`:''}
    ${batch.merge&&targets.length>1?`<label class="batch-target">同城同日有多次到访<select data-target="${h(item.id)}">
      ${option('','请选择归属',item.target)}${targets.map((v,n)=>option(v.id,(n+1)+' · '+cap(v.spot||v.text||momentCaption(bestMoment(v))||'未写手记',26),item.target)).join('')}
      ${option('new','另记一次到访',item.target)}</select></label>`:''}
  </article>`;
}
function renderBatch(){
  const b=batch,items=b.items;
  const save=$('[data-act=batchSave]',modal),hold=$('[data-act=batchKeep]',modal);
  const missing=items.filter(i=>!i.p);
  const groups=batchPlan(items);
  const ambiguous=groups.some(g=>g.target==='?');
  save.disabled=b.working||ambiguous||(!items.length&&!b.removed.size)||b.inbox&&!b.dirty;
  if(hold)hold.hidden=b.working||items.length===0||items.length===missing.length;
  if(b.working){$('#batch-body').innerHTML=muted('正在读取拍摄时间和地点…');return}
  if($('#batch-hint'))$('#batch-hint').textContent=items.length?'继续添加照片':'选择一张或多张照片';
  const fail=(b.failed.length?`<p class="notice">${b.failed.length} 张图片无法读取，请尝试 JPG 或 PNG。${h(cap(b.failed.join('、'),90))}</p>`:'')+
    (b.duplicates?muted('已跳过 '+b.duplicates+' 张与相册、待整理或本次选择内容相同的图片。'):'');
  const reused=groups.filter(g=>g.target&&g.target!=='?').length;
  const summaryText=[groups.length-reused&&!ambiguous?'新增 '+(groups.length-reused)+' 次到访':'',reused?'补入 '+reused+' 次到访':'',missing.length?'暂存 '+missing.length+' 张':'',b.removed.size?'移除 '+b.removed.size+' 张':''].filter(Boolean);
  const overview=ambiguous?'同城同日有多次到访，请为照片选择归属。':summaryText.join(' · ');
  const label=b.inbox?'保存整理':!groups.length&&items.length?'存到待整理':missing.length?'归档并暂存':'确认点亮';
  save.innerHTML=icon(groups.length?'stars':'tray')+label;
  $('#batch-body').innerHTML=fail+(overview?`<div class="notice">${h(overview)}</div>`:'')+
    (missing.length?btn('batchUnplaced',icon('pin',15)+'为未定位照片统一选城市','text-button'): '')+
    (items.some(a=>a.p&&a.date&&data.visits.some(v=>v.date===a.date&&placeMatch(place(v.place),a.p)))?switchLabel('merge-pics','补入已有的同日到访',b.merge,'多次到访可逐张选择归属'): '')+
    (items.some(a=>a.p)?switchLabel('shot-instants','把照片记为瞬间',b.instant,'按拍摄时间排列，缺少时间也能补记'): '')+
    `<div class="batch-items">${items.map((item,i)=>shotRow(item,i,groups)).join('')}</div>`+
    (items.length?muted('同城同日的照片归在一起，未选城市的会存到待整理。保存的是本机压缩副本，原图会保留。'):'');
  if($('#merge-pics'))$('#merge-pics').onchange=e=>{b.merge=e.target.checked;renderBatch()};
  if($('#shot-instants'))$('#shot-instants').onchange=e=>{b.instant=e.target.checked};
  $$('[data-shot]',modal).forEach(input=>input.onchange=()=>{
    const a=b.items.find(i=>i.id===input.dataset.shot);a.date=input.value;a.target='';b.dirty=true;renderBatch();
  });
  $$('[data-target]',modal).forEach(input=>input.onchange=()=>{
    const a=b.items.find(i=>i.id===input.dataset.target);a.target=input.value;b.dirty=true;renderBatch();
  });
}
function chooseForBatch(id=''){
  const apply=p=>{
    for(const item of batch.items)if(id?item.id===id:!item.p){item.p=p;item.target='';item.location=null}
    batch.dirty=true;openBatch(true);
  };
  openFinder('choose','',apply,()=>openBatch(true));
}
async function finishPhotos(hold=false){
  const b=batch;
  if(!b||b.working||!b.items.length&&!b.removed.size)return;
  const groups=hold?[]:batchPlan(b.items);
  if(groups.some(g=>g.target==='?'))return toast('请先选择同日到访');
  if(b.removed.size&&!await ask('移除待整理照片？','将移除选中的 '+b.removed.size+' 张本地副本，原图会保留。','移除',true))return;
  const imgs=new Map(b.items.filter(a=>!a.queued).map(a=>[a.id,a.src]));
  const stored=b.items.filter(a=>hold||!a.p),archived=b.items.length-stored.length;
  const label=[archived?'已归档 '+archived+' 张':'',stored.length?'待整理 '+stored.length+' 张':'',b.removed.size?'已移除 '+b.removed.size+' 张':''].filter(Boolean).join(' · ');
  let first;
  await change(d=>{
    const pending=b.inbox?[]:inboxOf(d);
    const list=[...pending,...stored.map(a=>({photo:a.id,date:a.date,time:a.time||''}))];
    if(list.length)d.inbox=list;else delete d.inbox;
    for(const g of groups){
      const p=ensurePlace(d,g.p);
      let v=g.target?d.visits.find(v=>v.id===g.target):null;
      if(!v){
        v={id:uid('v'),place:p.id,date:g.date,text:'',tags:[],photos:[],created:new Date().toISOString()};
        d.visits.unshift(v);
      }
      if(!first)first=v;
      for(const a of g.items){
        if(b.instant)insertInstant(v,{time:a.time||'',photo:a.id});
        else v.photos=[...v.photos,a.id];
      }
    }
  },label,imgs,()=>{
    if(first){setCity(first.place);ui.focusVisit=first.id;$('#panel').scrollTop=0}
    batch=null;
  });
  if(first)StarMap.reveal(first.place);
}
Object.assign(actions,{
  importPhotos:()=>openBatch(),photoInbox:startInbox,
  batchCity:id=>chooseForBatch(id),batchUnplaced:()=>chooseForBatch(),
  batchLook:id=>{
    const a=batch.items.find(x=>x.id===id);if(!a)return;
    photoSet=[];photoIndex=0;
    const preview=document.createElement('img');preview.alt='待整理照片';preview.src=a.src;
    box.innerHTML=ib('boxEnd','close','关闭照片','','box-close');box.appendChild(preview);box.showModal();
  },
  batchDrop:id=>{
    if(batch.items.find(x=>x.id===id)?.queued)batch.removed.add(id);
    batch.items=batch.items.filter(x=>x.id!==id);batch.dirty=!!batch.removed.size||batch.items.length>0;renderBatch();
  },
  photoToPlace:(id,button)=>{
    const item=batch.items.find(a=>a.id===button.dataset.shotId);
    item.p=place(id);item.target='';item.location=null;batch.dirty=true;renderBatch();
  },
  batchSave:()=>finishPhotos(),batchKeep:()=>finishPhotos(true),
  editProfile:()=>{
    const d=data.profile;
    profileDraft={id:d.avatar,imgs:new Map(),working:false};
    dialog('编辑个人资料',`<div class="stack">
      <div class="profile-head" id="profile-photo">${avatar()}</div>
      <label class="upload-btn">${icon('photo')}更换头像<input type="file" id="avatar-file" accept="image/*" hidden></label>
      ${field('昵称',`<input id="nickname" maxlength="36" value="${h(d.name)}">`)}
      ${field('签名',`<input id="slogan" maxlength="120" value="${h(d.slogan)}">`)}
      </div>`,secondary('close','取消')+mainButton('saveProfile','保存资料','check'));
    hasDraft=()=>$('#nickname').value!==d.name||$('#slogan').value!==d.slogan||profileDraft.id!==d.avatar||profileDraft.working;
    $('#avatar-file').onchange=guard(async e=>{
      const file=e.target.files?.[0],tmp=profileDraft;if(!file||tmp.working)return;
      tmp.working=true;const save=$('[data-act=saveProfile]');save.disabled=true;
      try{
        const img=await imagePayload(file,450);
        if(profileDraft!==tmp||!$('#profile-photo'))return;
        tmp.id=img.id;tmp.imgs=new Map([[img.id,img.src]]);
        $('#profile-photo').innerHTML=`<img class="avatar" src="${img.src}" alt="新头像">`;
      }finally{tmp.working=false;save.disabled=false}
    });
  },
  saveProfile:async()=>{
    const name=$('#nickname').value.trim(),slogan=$('#slogan').value.trim();
    if(!name)throw new Error('请填写昵称');
    if(profileDraft.working)return;
    await change(d=>{d.profile={name,slogan,avatar:profileDraft.id}},'个人资料已保存',profileDraft.imgs);
  }
});
