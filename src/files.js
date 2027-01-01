'use strict';
// Manual import and sync. Optional background writes use a separate, explicitly enabled mirror.
function saveBlob(blob,fileName){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fileName;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
let transfer=null;
const syncOptions={types:[{description:'Stary World 备份',accept:{'application/json':['.json']}}]};
function totals(d){
  const visited=new Set(d.visits.map(v=>v.place));
  return {city:visited.size,visits:d.visits.length,moments:momentCount(d.visits),inbox:inboxOf(d).length,photos:keys(d.visits.flatMap(v=>v.photos)).length,trips:d.trips.length,stages:d.stages?.length||0,people:keys(d.visits.flatMap(namesOf)).filter(n=>n!==SOLO).length,
    echoes:d.places.reduce((n,p)=>n+p.echoes.length,0),wishes:d.wishes.filter(w=>!visited.has(w.place)).length};
}
async function filesPanel(){
  const last=await Vault.pref('lastExport').catch(()=>null),sync=await Vault.pref('sync').catch(()=>null);
  const t=totals(data),supports=!!(window.showSaveFilePicker&&window.showOpenFilePicker&&!Vault.warning);
  const advanced=supports?`<div>
    ${sectionHead('跨设备同步文件')}
    ${muted('供不同设备之间手动读取或写入。请与自动备份使用不同文件。')}
    ${sync?.handle?
      `<div class="sync-details"><strong>${h(sync.handle.name)}</strong><small class="block">${sync.local===Vault.revision?'此后本机没有新改动':'本机有新改动'} · ${h(sync.at)}</small>
       ${grouped(secondary('syncRead','读取文件','download'),secondary('syncWrite','写入文件','upload'),btn('syncForget','解除关联','text-button'))}</div>`:
      `<div class="row sync-options">${secondary('syncNew','新建同步文件','plus')}${secondary('syncLink','打开已有文件','file')}</div>`}
    </div>`:muted('此处可通过 JSON 备份跨设备迁移。文件关联功能仅在支持文件选择与写入的浏览器中显示。');
  dialog('数据与备份',`<div class="stack">
    <div class="notice"><strong>${h(data.profile.name)} · ${Vault.warning?'临时模式':LocalBook.native?'Windows 本机手账':'保存在当前浏览器'}</strong>
      <p>${t.city} 城 · ${t.visits} 次到访 · ${t.photos} 张照片 · ${t.moments} 个瞬间 · ${t.trips} 段旅程</p>${t.inbox?`<p>另有 ${t.inbox} 张待整理照片，一并备份。</p>`:''}
      <p>${last?'上次手动导出于 '+h(last.time)+(last.rev===Vault.revision?'':'，之后有新改动'):LocalBook.native?'修改后自动备份。手动导出可另存一份历史记录。':'建议现在导出一份含照片的备份。'}</p>
    </div>
    ${LocalBook.native?JsonMirror.panel():''}
    ${mainButton('exportJSON','导出完整备份 · JSON','download')}
    ${secondary('selectImport','导入备份或旧版 data.js','upload')}
    <input type="file" id="backup-file" accept=".json,.js,application/json,text/javascript" hidden>
    ${muted('备份包括个人资料、原文、照片、回声、心愿、人生阶段、同行人、瞬间、待整理照片和已保存的旅程。文件含私人内容，请妥善保管。导入前可预览合并结果。')}
    <div class="small-divider"></div>
    ${LocalBook.native?'':JsonMirror.panel()+'<div class="small-divider"></div>'}
    ${advanced}
    <div class="small-divider"></div>
    <div>${Vault.canUndo?menuRow('undoFile','撤销上次更改','恢复到上一次保存之前','undo'):''}
    ${menuRow('initialData','查看随附的原始足迹','预览最初的 55 条记录，可合并或恢复','book')}</div>
    ${muted('v1.6 独立保存。若 v1.5 或之前的版本有新记录，请从相应版本导出完整 JSON，在这里预览并合并。更换浏览器、移动文件或清除站点数据之前，请先导出。')}</div>`,'','files');
  $('#backup-file').onchange=guard(async e=>{
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    const button=$('[data-act=selectImport]',modal);
    button.disabled=true;button.textContent='正在校验照片与记录…';
    try{const bundle=await Vault.parse(await file.text());if(button.isConnected)previewImport(bundle,file.name)}
    finally{if(button.isConnected){button.disabled=false;button.innerHTML=icon('upload')+'导入备份或旧版 data.js'}}
  });
}
function previewImport(bundle,label,handle=null,afterImport=null){
  const merged=Vault.merge(bundle);
  transfer={...bundle,merged,label,handle,afterImport,at:Vault.revision};
  const before=totals(data),incoming=totals(bundle.d),after=totals(merged.d);
  const metrics=[['city','地点'],['visits','到访'],['moments','瞬间'],['photos','已归档照片'],['inbox','待整理照片'],['echoes','回声'],['trips','旅程'],['wishes','想去'],['stages','人生阶段'],['people','旅行伙伴']];
  dialog(handle?'读取同步文件':'确认导入',`<div class="stack">
    <p class="hint">${h(label)} · ${bundle.legacy?'旧版格式':'Stary World '+h(bundle.release||'1.0')} · ${h(bundle.d.profile.name)}</p>
    <table class="import-grid"><thead><tr><th>内容</th><th>本机</th><th>文件</th><th>合并后</th></tr></thead><tbody>
      ${metrics.map(([key,title])=>`<tr><th>${title}</th><td>${before[key]}</td><td>${incoming[key]}</td><td>${after[key]}</td></tr>`).join('')}
    </tbody></table>
    <p class="notice">已逐张验证文件里的 ${incoming.photos+incoming.inbox} 张照片。确认前不会更改本机资料。</p>
    <p class="hint">合并会保留本机资料与原有记录。相同到访会补入新照片和瞬间，正文不同或同行人冲突的到访分开保留。替换会用文件中的完整记录取代本机资料。</p>
    ${afterImport?muted('确认后会启用这个专用文件，下一次自动备份将写入确认后的完整手账。取消不会写入。'):handle?muted('确认后会关联这个文件，读取不会回写文件。'):''}
    </div>`,btn('replaceData','替换本机记录','text-button danger')+mainButton('mergeData','确认合并','check'),'import-preview',()=>{transfer=null;filesPanel().catch(reportError)});
}
async function useTransfer(replace){
  const t=transfer;
  if(!t||t.at!==Vault.revision)throw new Error('当前记录已变动，请重新选择备份。');
  const draftCount=[...noteDrafts].filter(([id,word])=>visit(id)&&word.trim()).length;
  const draftWarning=draftCount?'另有 '+draftCount+' 条还没点「记下」的文字。请先返回保存，替换会丢弃这些文字。':'';
  if(replace&&!await ask('替换本机全部记录？',draftWarning+'仅影响此新版的本地资料。建议先导出本机备份。替换后可撤销一次。','确认替换',true))return;
  const chosen=replace?t:t.merged;
  await Vault.commit(structuredClone(chosen.d),chosen.imgs);
  let linked=true;
  if(t.afterImport)try{await t.afterImport()}catch{linked=false}
  if(t.handle)try{await link(t.handle,t.sourceRevision,replace)}catch{linked=false}
  if(replace)discardQuickDrafts();
  transfer=null;dismiss(false);
  const newest=placesFor(data.visits.slice().sort(recentFirst))[0]||data.places[0];
  setCity(newest?.id||'');render({fit:true,scroll:true});
  toast(!linked?(t.afterImport?'已导入，自动备份未连接，请在数据与备份中重新检查。':'记录已导入，关联失败。请重新打开同步文件。'):(replace?'已恢复':'合并完成')+' · '+data.visits.length+' 次到访，'+totals(data).photos+' 张照片',true);
}
function minuteStamp(){
  const d=new Date();return dateString(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes());
}
async function link(handle,sourceRevision,aligned=true){
  const info=await handle.getFile();
  await Vault.setting('sync',{handle,remote:sourceRevision,local:aligned?Vault.revision:'',at:minuteStamp(),size:info.size,modified:info.lastModified});
}
async function checkPermission(handle,mode){
  const settings={mode};
  if((await handle.queryPermission(settings))==='granted')return;
  if((await handle.requestPermission(settings))!=='granted')throw new Error('没有文件访问权限。可改用导出备份。');
}
async function writeSync(handle){
  await JsonMirror.protect(handle);
  const text=Vault.serialize();
  const writer=await handle.createWritable();
  try{
    await writer.write(text);
    await writer.close();
  }catch(e){try{await writer.abort()}catch{}throw e}
  const saved=await (await handle.getFile()).text();
  if(saved!==text)throw new Error('文件校验未通过，请重新导出。');
  await link(handle,Vault.revision);
  await Vault.setting('lastExport',{time:minuteStamp(),rev:Vault.revision});
  dismiss(false);toast('同步文件已写入并验证');
}
async function readSync(handle){
  await JsonMirror.protect(handle);
  await checkPermission(handle,'read');
  const f=await handle.getFile();
  const bundle=await Vault.parse(await f.text());
  if(bundle.legacy||!bundle.sourceRevision)throw new Error('请先从普通导入入口迁移旧版备份，再新建同步文件。');
  if(bundle.sourceRevision===Vault.revision){await link(handle,Vault.revision);dismiss(false);toast('本地记录与同步文件一致');return}
  previewImport(bundle,f.name,handle);
}
Object.assign(actions,{
  files:filesPanel,
  exportJSON:async()=>{
    const text=Vault.serialize();
    await Vault.parse(text);
    saveBlob(new Blob([text],{type:'application/json'}),'stary-world-v1.6-'+today()+'-'+Date.now().toString().slice(-6)+'.json');
    await Vault.setting('lastExport',{time:minuteStamp(),rev:Vault.revision}).catch(()=>{});
    dismiss(false);toast('含照片的备份已生成，请确认文件已保存');
  },
  selectImport:()=>$('#backup-file').click(),
  initialData:async()=>previewImport(await Vault.parse(JSON.stringify(travelData)),'原始足迹副本'),
  replaceData:()=>useTransfer(true),mergeData:()=>useTransfer(false),
  undoFile:async()=>{if(!await ask('撤销上一次更改？','资料将回到上次保存之前。','撤销'))return;dismiss(false);await actions.undo()},
  syncNew:async()=>{
    const handle=await window.showSaveFilePicker({...syncOptions,suggestedName:'Stary-World-'+today()+'.json'});
    const f=await handle.getFile();
    if(f.size>0)throw new Error('所选文件已有内容。请新建一个文件，或使用「打开已有文件」。');
    await writeSync(handle);
  },
  syncLink:async()=>{const [handle]=await window.showOpenFilePicker(syncOptions);await readSync(handle)},
  syncRead:async()=>{const saved=await Vault.pref('sync');if(!saved)return;await readSync(saved.handle)},
  syncWrite:async()=>{
    const saved=await Vault.pref('sync');if(!saved)return;
    const handle=saved.handle;
    await checkPermission(handle,'readwrite');
    const before=await handle.getFile(),text=await before.text();
    let remote;
    try{remote=JSON.parse(text)}catch{throw new Error('关联文件无法识别，为防止覆盖，已取消写入。')}
    if(!saved.remote||remote.revision!==saved.remote||before.size!==saved.size||before.lastModified!==saved.modified)
      throw new Error('检测到文件在其他位置有更新。请先读取并确认合并，再写入。');
    if(saved.local===Vault.revision){dismiss(false);toast('本机没有需要写入的新改动');return}
    if(!await ask('更新同步文件？','将当前全部记录写入 '+handle.name+'。其他设备需要主动读取。','写入'))return;
    const latest=await handle.getFile();
    if(latest.lastModified!==before.lastModified||await latest.text()!==text)throw new Error('文件已变化，请重新读取后再写入。');
    await writeSync(handle);
  },
  syncForget:async()=>{await Vault.setting('sync',undefined);await filesPanel()}
});
