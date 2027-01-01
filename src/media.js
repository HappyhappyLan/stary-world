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
  return {date:isDay(day)&&validateDate(day)?day:'',p:suggestion,location};
}
async function readShot(file){
  const {date,p,location}=await shotMetadata(file);
  const {id,src}=await imagePayload(file);
  return {id,src,name:file.name,date,p,location};
}
function batchPlan(items){
  const groups=[];
  for(const a of items){
    if(!a.p)continue;
    let group=groups.find(g=>g.date===a.date&&placeMatch(a.p,g.p));
    if(!group){group={p:a.p,date:a.date,items:[],target:''};groups.push(group)}
    group.items.push(a);
  }
  for(const g of groups){
    const old=data.places.find(p=>placeMatch(g.p,p));
    const candidates=old&&g.date?visitsAt(old.id).filter(v=>v.date===g.date):[];
    if(candidates.length===1)g.target=candidates[0].id;
  }
  return groups;
}
function openBatch(resume=false){
  if(!resume)batch={items:[],working:false,failed:[],merge:true};
  dialog('从照片点亮',`<div class="stack">
    ${muted('从所选照片读取拍摄日期和位置，识别仅在本机进行。城市只作建议，缺少信息的照片可以手动补充。')}
    <label class="upload-btn" for="batch-upload">${icon('photo',21)}<span id="batch-hint">选择一张或多张照片</span>
      <input type="file" id="batch-upload" multiple accept="image/*" hidden></label>
    <div id="batch-body"></div>
  </div>`,secondary('close','取消')+mainButton('batchSave','确认点亮','stars'),'wide-form');
  renderBatch();
  hasDraft=()=>batch?.working||batch?.items.length>0;
  $('#batch-upload').onchange=guard(async e=>{
    const files=Array.from(e.target.files||[]);
    e.target.value='';if(!files.length)return;
    const current=batch;current.working=true;e.target.disabled=true;renderBatch();
    for(const [i,file] of files.entries()){
      if(!$('#batch-hint')||batch!==current)break;
      $('#batch-hint').textContent='正在读取 '+(i+1)+' / '+files.length;
      try{current.items.push(await readShot(file))}catch{current.failed.push(file.name)}
    }
    current.working=false;e.target.disabled=false;
    if(!$('#batch-body')||current!==batch)return;
    renderBatch();
  });
}
function renderBatch(){
  const b=batch,items=b.items;
  const save=$('[data-act=batchSave]',modal);
  const missing=items.filter(i=>!i.p);
  save.disabled=!items.length||b.working||!!missing.length;
  if(b.working){$('#batch-body').innerHTML=muted('完成后可逐张确认，关闭会取消导入。');return}
  $('#batch-hint').textContent=items.length?'继续添加照片':'选择一张或多张照片';
  const fail=b.failed.length?`<p class="notice">${b.failed.length} 张图片无法读取，请尝试 JPG 或 PNG。${h(cap(b.failed.join('、'),90))}</p>`:'';
  if(!items.length){$('#batch-body').innerHTML=fail;return}
  const groups=batchPlan(items);
  const reused=groups.filter(g=>g.target&&b.merge).length;
  const overview=missing.length?'还有 '+missing.length+' 张照片需要确认地点':items.length+' 张照片 · 新增 '+(groups.length-reused)+' 次到访'+(reused?' · 补入 '+reused+' 次已有到访':'');
  $('#batch-body').innerHTML=fail+`<div class="notice">${h(overview)}</div>
    ${missing.length?btn('batchUnplaced',icon('pin',16)+'为未定位照片统一选城市','secondary compact grow'):''}
    ${groups.some(g=>g.target)?switchLabel('merge-pics','补入已有的同日到访',b.merge,'仅当该城市当天恰好已有一条记录时合并'):''}
    <div class="batch-items">${items.map((item,i)=>`<div class="batch-row">
      <img src="${item.src}" alt="照片 ${i+1}"><div class="flex1">
      ${btn('batchCity',h(item.p?cityLabel(item.p):'选择城市')+icon('down',14),'text-button batch-city',item.id)}
      <input type="date" value="${h(item.date)}" data-shot="${item.id}" aria-label="第 ${i+1} 张拍摄日期">
      <small>${item.location?'有拍摄位置':'无位置信息'}${!item.date?' · 日期待补':''}</small></div>
      ${ib('batchDrop','close','不导入此照片',item.id)}</div>`).join('')}</div>
    ${muted('同城同日照片合为一次到访，同城无日期照片也会归为一组。确认后保存压缩副本，不改动原图。')}`;
  if($('#merge-pics'))$('#merge-pics').onchange=e=>{b.merge=e.target.checked;renderBatch()};
  $$('[data-shot]').forEach(input=>input.onchange=()=>{b.items.find(i=>i.id===input.dataset.shot).date=input.value;renderBatch()});
}
function chooseForBatch(id=''){
  const apply=p=>{
    for(const item of batch.items)if(id?item.id===id:!item.p)item.p=p;
    openBatch(true);
  };
  openFinder('choose','',apply,()=>openBatch(true));
}
Object.assign(actions,{
  importPhotos:()=>openBatch(),
  batchCity:id=>chooseForBatch(id),batchUnplaced:()=>chooseForBatch(),
  batchDrop:id=>{batch.items=batch.items.filter(x=>x.id!==id);renderBatch()},
  batchSave:async()=>{
    const b=batch;
    if(!b||b.working||b.items.some(a=>!a.p)||!b.items.length)return;
    const groups=batchPlan(b.items);
    const imgs=new Map(b.items.map(a=>[a.id,a.src]));
    let pid;
    await change(d=>{
      for(const g of groups){
        const p=ensurePlace(d,g.p);pid=pid||p.id;
        const ids=g.items.map(a=>a.id);
        if(g.target&&b.merge)d.visits.find(v=>v.id===g.target).photos.push(...ids);
        else d.visits.unshift({id:uid('v'),place:p.id,date:g.date,text:'',tags:[],photos:ids,created:new Date().toISOString()});
      }
    },'已整理 '+b.items.length+' 张照片',imgs,()=>{setCity(pid);batch=null;$('#panel').scrollTop=0});
    StarMap.reveal(pid);
  },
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
