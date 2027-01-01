module.exports=async({page,shot,doAct,assert,base,folder,path,fs})=>{
 const p=await page(1366,768);
 const act=(name,id=null,scope='')=>doAct(p,name,id,scope);
 try{
 const checks=await p.evaluate(async()=>{
   const expect=(v,msg)=>{if(!v)throw new Error(msg)};
   let summaryLog=[];
   const original=Vault.serialize();
   const backup=JSON.parse(original);
   const full=await Vault.parse('const travelData = '+JSON.stringify(travelData)+';');
   expect(full.d.visits.length===55&&full.imgs.size===3,'old JS');
   expect(Vault.merge(full).d.places.length===55,'duplicate legacy');
   summaryLog.push('v0 JS');
   const oldJSON=structuredClone(travelData);
   oldJSON.countries.forEach(c=>c.cities.forEach(v=>{v.photoIds=v.photos.map((a,i)=>'old'+i)}));
   const migrated=await Vault.parse(JSON.stringify({...oldJSON,version:2,app:'stary-world'}));
   expect(migrated.imgs.size===3,'legacy IDs');
   summaryLog.push('v0.2 JSON with foreign identifiers');
   async function reject(x,label){
     let ok=false;
     try{await Vault.parse(x)}catch{ok=true}
     expect(ok,label);summaryLog.push(label);
   }
   const nopic=structuredClone(oldJSON);nopic.countries[0].cities[1].photos=[];
   await reject(JSON.stringify(nopic),'legacy missing photo');
   const broken=structuredClone(backup);delete broken.images.f_old1;
   await reject(JSON.stringify(broken),'missing image');
   const bad=structuredClone(backup);bad.images.f_old1='data:image/png;base64,iVBORw0KGgoAAAAAAAAAAAAAAAAA';
   await reject(JSON.stringify(bad),'corrupt image');
   const badDate=structuredClone(backup);badDate.journal.visits[0].date='2026-02-30';
   await reject(JSON.stringify(badDate),'invalid date');
   const malicious=structuredClone(backup);malicious.journal.visits[0].id='"><tag';
   await reject(JSON.stringify(malicious),'HTML in ID');
   await reject('const travelData = {}; alert(1);','non-JSON script');
   expect(JSON.stringify(data)===JSON.stringify(backup.journal),'data remains');
   const one=structuredClone(backup);one.images.f_old1=backup.images.f_old2;
   const t=await Vault.parse(JSON.stringify(one)),old=images.get('f_old1');
   await Vault.commit(t.d,t.imgs);
   expect(data.visits[1].photos[0]!=='f_old1','image collision');
   expect(photoSrc(data.visits[1].photos[0])===backup.images.f_old2,'changed bytes');
   await Vault.undo();
   expect(photoSrc(data.visits[1].photos[0])===old,'undo bytes');
   summaryLog.push('ID remap + undo');
   const next=structuredClone(data);next.profile.name='will fail';
   const orig=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(){throw new DOMException('full','QuotaExceededError')};
   let blocked=false;
   try{await Vault.commit(next)}catch{blocked=true}finally{IDBObjectStore.prototype.put=orig}
   expect(blocked&&data.profile.name!==next.profile.name&&(await Vault.get('current')).profile.name===data.profile.name,'transaction quota rollback');
   summaryLog.push('quota rollback');
   return summaryLog;
 });
 console.log(checks);
 const two=await p.context().newPage();await two.goto(base);await two.locator('#splash').waitFor({state:'hidden'});
 await p.evaluate(async()=>{const x=structuredClone(data);x.profile.slogan='another window';await Vault.commit(x)});
 const protect=await two.evaluate(async()=>{try{await Vault.commit(structuredClone(data));return 'overwrite'}catch(e){return e.message}});
 assert.match(protect,/另一窗口/);
 console.log('concurrent editing',protect);await two.close();
 const local=await p.context().newPage();
 await local.route('http://localhost:9321/**',route=>{
   const name=new URL(route.request().url()).pathname;
   const f=path.resolve('.'+name);
   if(!f.startsWith(process.cwd()+path.sep)||!fs.existsSync(f))return route.abort();
   return route.fulfill({path:f});
 });
 await local.goto('http://localhost:9321/index.html');await local.locator('#splash').waitFor({state:'hidden'});
 const sync=await local.evaluate(async()=>{
  if(!navigator.storage.getDirectory)return false;
  const root=await navigator.storage.getDirectory();
  const handle=await root.getFileHandle('sync-trial.json',{create:true});
  if(!handle.createWritable)return false;
  await writeSync(handle);
  const link=await Vault.pref('sync'),res=await Vault.parse(await (await handle.getFile()).text());
  if(res.d.visits.length!==55||link.remote!==Vault.revision)throw new Error('sync mismatch');
  await readSync(handle);
  const wr=await handle.createWritable();await wr.write(JSON.stringify({app:'other',revision:'updated'}));await wr.close();
  let failure='';
  try{await actions.syncWrite()}catch(e){failure=e.message}
  if(!failure.includes('其他位置'))throw new Error('failed to protect external changes');
  await Vault.setting('sync',undefined);return failure;
 });
 console.log('sync test via private filesystem',sync);assert.ok(sync);await local.close();
 await p.evaluate(async()=>{ui.theme='dawn';ui.mode='stars';await Vault.setting('appearance',preferences());await Vault.setting('lastExport',{time:'example',rev:Vault.revision})});
 await p.reload();await p.locator('#splash').waitFor({state:'hidden'});
 assert.equal(await p.evaluate("ui.theme"),'dawn');assert.equal(await p.evaluate("(async()=> (await Vault.pref('lastExport')).time)()"),'example');
 await act('files');const legacyPath=path.resolve('data/legacy.js');
 await p.locator('#backup-file').setInputFiles(legacyPath);await p.waitForSelector('.import-grid');await act('mergeData');await p.waitForFunction(()=>!document.querySelector('dialog[open]'));
 await p.reload();await p.locator('#splash').waitFor({state:'hidden'});
 assert.equal(await p.evaluate('summary().photo'),2);assert.equal(await p.evaluate('data.visits.length'),55);
 await act('search');await p.fill('#city-query','西湖');await act('chooseSaved');await act('editVisit');
 await p.fill('#memory','<i id="fake-test">原文 & 字符</i> #茶');
 await act('saveEntry');assert.equal(await p.locator('#fake-test').count(),0);assert.match(await p.innerText('#panel'),/原文/);
 await act('files');await p.locator('#backup-file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"fail":1}')});
 await p.waitForSelector('#dialog-msg:not([hidden])');assert.match(await p.innerText('#dialog-msg'),/备份/);
 await act('close',null,'#modal');assert.match(await p.innerText('#panel'),/原文/);
 console.log('all data protection tests finished');
 }catch(e){await shot(p,'resilienceFailed');throw e}finally{await p.context().close()}
}
