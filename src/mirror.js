'use strict';
// The Windows launcher supplies one fixed destination. Ordinary web pages
// write only to a file explicitly selected through the browser.
const JsonMirror=(()=>{
  const desktop=LocalBook.native,key=desktop?'desktopMirror16':'mirror16';
  let active=null,timer=0,job=null,error='',started=false,stopping=false;
  const supported=()=>!!((desktop||window.showSaveFilePicker)&&globalThis.crypto?.subtle&&!Vault.warning);
  const pending=()=>active&&active.rev!==Vault.revision;
  const line=()=>error?'JSON 自动备份已暂停':!active?'':job||pending()?'正在备份 JSON…':'JSON 已更新';
  const short=()=>Vault.warning?'临时模式':error?'备份已暂停':line()||'仅浏览器';
  const name=()=>desktop?LocalBook.name:active?.handle.name;
  const conflict='文件已在别处修改，已停止写入。请保留这份文件并预览合并，或停止后新建备份。';
  const changedElsewhere='另一窗口已更新手账，请刷新后检查备份。';
  function status(){
    const bar=$('#storage-status');
    if(bar){
      bar.textContent=Vault.warning||(error?'JSON 自动备份已暂停，请到「我的 → 数据与备份」查看。':'');
      bar.hidden=!bar.textContent;
    }
    const state=$('#auto-state');
    if(state){
      const local=state.dataset.local,sync=line();
      state.textContent=[local,/正在|尚未保存/.test(local)&&sync==='JSON 已更新'?'':sync].filter(Boolean).join(' · ');
      state.classList.toggle('mirror-error',!!error);
    }
    const badge=$('#profile-protection');
    if(badge){
      badge.textContent=short();
      badge.classList.toggle('saved',!!active&&!error);
      badge.classList.toggle('problem',!!error||!!Vault.warning);
    }
    if($('#mirror-info')){
      $('#mirror-info').textContent=error||line()+(active?.at?' · '+active.at:'');
      $('#mirror-info').classList.toggle('problem',!!error);
      $('#mirror-retry').hidden=!error;
    }
  }
  function panel(){
    if(Vault.warning)return muted('当前无法安全地自动备份。请及时手动导出完整 JSON。');
    if(!supported()&&!active)return muted('当前浏览器只在本机保存。Windows 可用同目录的「Stary World.exe」自动更新足迹自动备份.json。切换前请先导出本机新增记录。');
    const connect=!!window.showOpenFilePicker?
      secondary('mirrorConnect','连接「足迹自动备份.json」','file')+muted('选择 v1.6 文件夹中的专用 JSON 并允许写入。浏览器里的新增足迹也会一起备份。'):'';
    return '<div class="mirror-panel">'+sectionHead('自动备份到 JSON')+
      (active||desktop?'<strong>'+h(name())+'</strong><p id="mirror-info" role="status" class="'+(error?'problem':'')+'">'+h(error||line()+(active?.at?' · '+active.at:''))+'</p>'+
        grouped(btn('mirrorRetry',desktop?'检查备份并恢复':'恢复备份','secondary','','id="mirror-retry" '+(error?'':'hidden')),desktop?'':btn('mirrorOff','停止自动备份','text-button'))+
        muted(desktop?'自动更新启动程序旁的文件，包含手账和照片。需要留存历史时，请另行导出。':'停止只解除自动写入，磁盘上的文件会保留。')
        :connect+btn('mirrorNew','新建自动备份文件','text-button'))+'</div>';
  }
  const lock=fn=>navigator.locks?navigator.locks.request('stary-world-mirror16',fn):fn();
  const fingerprint=async file=>LocalBook.hash(await file.arrayBuffer());
  async function backup(current,first=false){
    const handle=current.handle;
    if(!desktop&&await handle.queryPermission({mode:'readwrite'})!=='granted')throw Error('浏览器需要重新授权，请点「恢复备份」。');
    if(!first){
      const prefs=await Vault.pref(key);
      if(!prefs||prefs.id!==current.id)throw Error('另一窗口已更改备份设置，请刷新。');
      current=prefs;
    }
    const rev=Vault.revision;
    if(await Vault.get('revision')!==rev){
      if(Vault.revision!==rev)return;
      throw Error(changedElsewhere);
    }
    if(rev!==Vault.revision)return;
    const text=Vault.serialize(!!current.dedicated);
    if(!desktop){
      const before=await handle.getFile();
      if(first?before.size!==0:await fingerprint(before)!==current.hash)throw Error(conflict);
    }
    if(!first&&rev===current.rev){active=current;return;}
    const bytes=new TextEncoder().encode(text),hash=await LocalBook.hash(bytes);
    if(desktop){
      if(await Vault.get('revision')!==rev){
        if(Vault.revision!==rev)return;
        throw Error(changedElsewhere);
      }
      const written=await LocalBook.write(current.hash,text);
      if(written!==hash)throw Error('自动备份校验失败，请另存完整 JSON。');
    }else{
      const writer=await handle.createWritable();
      try{
        await writer.write(bytes);
        const check=await handle.getFile();
        if(first?check.size!==0:await fingerprint(check)!==current.hash)throw Error(conflict);
        if(await Vault.get('revision')!==rev){
          await writer.abort();
          if(Vault.revision===rev)throw Error(changedElsewhere);
          return;
        }
        await writer.close();
      }catch(e){try{await writer.abort()}catch{}throw e}
      if(await fingerprint(await handle.getFile())!==hash)throw Error('自动备份校验失败，请另存完整 JSON。');
    }
    const link={...current,hash,rev,at:minuteStamp()};
    await Vault.setting(key,link);active=link;
  }
  function changed(){
    if(!started||!active||error||job||stopping)return;
    clearTimeout(timer);timer=setTimeout(run,desktop?320:650);status();
  }
  function pause(e){
    error=e?.name==='NotAllowedError'?'需要写入权限，请点「恢复备份」。':e?.name==='NotFoundError'?'找不到自动备份文件，请停止后新建。':e.message||'文件写入失败，请检查磁盘空间和权限。';
  }
  function run(){
    clearTimeout(timer);
    if(job||!active||error||stopping)return job;
    job=lock(()=>backup(active)).catch(pause).finally(()=>{
      job=null;status();
      if(pending()&&!error)changed();
    });
    status();return job;
  }
  async function flush(){
    while(!error&&!stopping&&(job||pending()))await (job||run());
    return !error&&!Vault.warning&&!pending()&&(!desktop||!!active);
  }
  async function bind(handle,sourceHash,same){
    const link={id:uid('auto'),dedicated:true,hash:sourceHash,rev:same?Vault.revision:'',at:same?minuteStamp():''};
    if(!desktop)link.handle=handle;
    await lock(async()=>{
      const existing=await Vault.pref(key);
      if((existing?.id||'')!==(active?.id||''))throw Error('另一窗口已更改备份设置，请刷新。');
      if(await Vault.get('revision')!==Vault.revision)throw Error(changedElsewhere);
      const latest=await LocalBook.read(handle);
      if((latest?await LocalBook.hash(latest):'')!==sourceHash)throw Error(conflict);
      await Vault.setting(key,link);active=link;error='';
    });
    status();
    if(started&&pending())await run();
  }
  async function connect(handle,initial=false){
    const revision=Vault.revision;
    const disk=await LocalBook.inspect(handle);
    if(revision!==Vault.revision)throw Error('手账刚刚有更新，请重新连接。');
    if(!disk){
      if(initial&&active)throw Error('找不到足迹自动备份.json。点「检查备份并恢复」可根据本机手账重建。');
      if(!initial&&!await ask('重建专用备份？','将在程序旁创建「足迹自动备份.json」，使用当前本机手账。','重建'))return;
      await bind(handle,'',false);return;
    }
    // A fresh desktop profile can initialize from its own dedicated file.
    // An existing journal is never replaced silently, even after a restart.
    if(initial&&Vault.seeded&&!disk.same){
      await Vault.commit(disk.parsed.d,disk.parsed.imgs,false);
      await bind(handle,disk.hash,true);return;
    }
    if(disk.same||(!active&&disk.seed)||active?.hash===disk.hash){
      await bind(handle,disk.hash,disk.same);return;
    }
    if(initial)throw Error('专用文件和本机手账不同，已保留两边内容。点「检查备份并恢复」预览合并。');
    previewImport(disk.parsed,LocalBook.name,null,()=>bind(handle,disk.hash,false));
  }
  async function init(){
    if(Vault.warning)return;
    active=await Vault.pref(key).catch(()=>null);
    try{
      if(desktop)await connect(null,true);
      else if(active){
        if(!supported())error='此环境不能持续写入文件。手账仍在本机保存。';
        else if(await active.handle.queryPermission({mode:'readwrite'})!=='granted')error='浏览器需要重新授权，请点「恢复备份」。';
        else if(await fingerprint(await active.handle.getFile())!==active.hash)error=conflict;
      }
    }catch(e){pause(e)}
    started=true;
    if(pending()&&!error)changed();
    status();
  }
  async function avoidManual(handle){
    const sync=await Vault.pref('sync');
    if(sync?.handle&&await handle.isSameEntry(sync.handle))throw Error('请勿选择手动同步文件。');
  }
  Object.assign(actions,{
    mirrorConnect:async()=>{
      if(desktop||!supported()||active||job)return;
      const [handle]=await window.showOpenFilePicker({...syncOptions,id:'stary-backup',multiple:false});
      if(handle.name!==LocalBook.name)throw Error('请选择 v1.6 目录下的「'+LocalBook.name+'」。');
      await avoidManual(handle);
      await checkPermission(handle,'readwrite');
      await connect(handle);
      if(modal.open&&modal.classList.contains('files'))await filesPanel();
    },
    mirrorNew:async()=>{
      if(desktop||!supported()||active||job)return;
      const handle=await window.showSaveFilePicker({...syncOptions,suggestedName:'Stary-World-v1.6-自动备份-'+today()+'.json'});
      if((await handle.getFile()).size)throw Error('请选择新文件，已有备份不会被覆盖。');
      await avoidManual(handle);
      job=lock(async()=>{
        if(await Vault.pref(key))throw Error('另一窗口已更改备份设置，请刷新。');
        await backup({handle,id:uid('auto')},true);
      });
      try{await job}finally{job=null}
      if(!active)throw Error('手账有更新，请重新新建自动备份。');
      error='';status();if(pending())changed();
      if(modal.open&&modal.classList.contains('files'))await filesPanel();
    },
    mirrorRetry:async()=>{
      if(job)return;
      if(desktop){
        try{await connect(null)}catch(e){pause(e)}
        status();return;
      }
      if(!active)return;
      await checkPermission(active.handle,'readwrite');
      if(active.dedicated){await connect(active.handle);return}
      error='';await run();
    },
    mirrorOff:async()=>{
      if(desktop)return;
      stopping=true;
      try{
        clearTimeout(timer);await job;
        await lock(async()=>{
          const saved=await Vault.pref(key);
          if(saved&&active?.id!==saved.id)throw Error('备份设置已变更，请刷新。');
          await Vault.setting(key,undefined);active=null;error='';
        });
      }finally{stopping=false;if(pending())changed()}
      status();await filesPanel();
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending()&&!error)run()});
  window.addEventListener('beforeunload',e=>{if(job||pending()&&!error){e.preventDefault();e.returnValue=''}});
  async function protect(handle){
    if(handle?.name===LocalBook.name||active?.handle&&typeof handle?.isSameEntry==='function'&&await handle.isSameEntry(active.handle))
      throw Error('此文件已用于自动备份，请为手动同步选择其他文件。');
  }
  return {init,changed,status,panel,protect,flush,short};
})();
