'use strict';
// The standalone browser edition uses only the user's file picker. The optional
// Windows host exposes exactly one journal next to index.html, never a path API.
const LocalBook=(()=>{
  const name='足迹自动备份.json';
  const port=window.staryDesktop15===true&&location.protocol==='file:'&&window.chrome?.webview;
  const pending=new Map();
  const encoder=new TextEncoder();
  let seq=0;
  async function hash(bytes){
    const digest=await crypto.subtle.digest('SHA-256',typeof bytes==='string'?encoder.encode(bytes):bytes);
    return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
  }
  function request(verb,payload=''){
    return new Promise((resolve,reject)=>{
      const id=String(++seq);
      const timer=setTimeout(()=>{pending.delete(id);reject(Error('本地文件响应超时，请先保留手账再重试。'))},45000);
      pending.set(id,{resolve,reject,timer});
      try{port.postMessage(id+'|'+verb+'|'+payload)}catch(e){clearTimeout(timer);pending.delete(id);reject(e)}
    });
  }
  async function close(){
    let answer='wait';
    try{
      if($('#auto-state')&&entry?.auto)await entry.auto.flush();
      // Let a just-submitted transaction or quick note finish before closing.
      const until=Date.now()+5000;
      while((Vault.writing||draftWrites.size)&&Date.now()<until)await new Promise(done=>setTimeout(done,25));
      if(hasDraft?.()||Vault.writing||draftWrites.size)answer='draft';
      else answer=await JsonMirror.flush()?'ready':'unsynced';
      if(hasDraft?.()||Vault.writing)answer='draft';
    }catch{answer='unsynced'}
    port.postMessage('0|exit|'+answer);
  }
  if(port)port.addEventListener('message',({data:msg})=>{
    if(typeof msg!=='string')return;
    if(msg==='close'){close();return}
    const i=msg.indexOf('|'),id=msg.slice(0,i),entry=pending.get(id);
    if(!entry)return;
    pending.delete(id);clearTimeout(entry.timer);
    const result=msg.slice(i+3);
    if(msg[i+1]==='!')entry.reject(Error(result));else entry.resolve(result);
  });
  async function read(handle){
    if(port)return request('read');
    return (await handle.getFile()).text();
  }
  async function inspect(handle){
    const text=await read(handle);
    if(!text&&port)return null;
    let file;
    try{file=JSON.parse(text)}catch{}
    if(file?.autoFile!=='stary-world-v1.5'||file?.app!=='stary-world'||file.version!==5)
      throw Error('这个文件不是 v1.5 的专用自动备份，已保留原文件。普通备份请用「导入」预览。');
    const parsed=await Vault.parse(text);
    const matches=(d,imgs)=>JSON.stringify(d)===JSON.stringify(parsed.d)&&
      Object.keys(file.images).length===parsed.imgs.size&&[...parsed.imgs].every(([id,url])=>imgs.get(id)===url);
    const seed=Vault.fromLegacy(travelData);
    return {hash:await hash(text),parsed,same:matches(data,images),seed:matches(seed.d,seed.imgs)&&seed.imgs.size===parsed.imgs.size};
  }
  return {name,native:!!port,hash,read,inspect,
    write:(before,text)=>request('write',before+'|'+text)};
})();
