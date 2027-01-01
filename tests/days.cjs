'use strict';
// Isolated journal fixtures. Image decoding and IndexedDB are tested in the browser suites.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({structuredClone,console,assert,actions:{}});
for(const file of ['assets/avatar.js','data/legacy.js','data/china-cities.js','data/cities.js','data/atlas.js','src/core.js',
  'src/collections.js','src/days.js','src/search.js','src/store.js']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),ctx,{filename:file});
}
vm.runInContext(`(async()=>{
  const eq=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
  const copy=structuredClone;
  const seed=Vault.fromLegacy(travelData);
  data=copy(seed.d);images=new Map(seed.imgs);
  const hz=data.visits.find(v=>shortName(place(v.place).name)==='杭州');
  const jx=data.visits.find(v=>shortName(place(v.place).name)==='嘉兴');
  const day=hz.date;assert.equal(day,jx.date);
  const byDate=daysWithVisits();
  assert.equal(byDate.length,41);assert.equal(byDate.filter(k=>data.visits.filter(v=>v.date===k).length>1).length,12);
  eq([momentCount(data.visits),inboxOf(data).length],[0,0]);
  assert.equal(data.visits.filter(v=>!v.text&&!v.photos.length&&!v.spot&&!v.tags.length).length,29);
  for(const good of ['','00:00','07:05','23:59'])assert.ok(clockOK(good));
  for(const bad of [null,'24:00','2:9','12:60','24:01',' 07:00'])assert.ok(!clockOK(bad));
  for(const bad of [{},{title:'  '},{time:'12:00'},{time:'24:59',text:'x'}])assert.throws(()=>insertInstant(hz,bad));
  const early=insertInstant(jx,{title:'月河',time:'09:18'});
  insertInstant(hz,{text:'天黑后',time:'19:42'});
  insertInstant(hz,{text:'没有钟点'});
  insertInstant(hz,{title:'喝茶',time:'15:32'});
  const frames=dayFrames(hz);
  eq(frames.filter(f=>f.time).map(f=>f.time),['09:18','15:32','19:42']);
  eq(frames.slice(0,3).map(f=>f.visit),[jx.id,hz.id,hz.id]);
  assert.ok(frames.slice(3).every(f=>!f.time));assert.equal(visit(hz.id).moments[0].time,'19:42');
  assert.equal(dayVisits({...jx,date:day.slice(0,7)}).length,1);
  assert.equal(dayVisits({...jx,date:''}).length,1);
  assert.equal(lookupJournal('杭州 喝茶').saved.length,1);
  const refs=Array.from(images.keys()),photo=refs.find(id=>id!==data.profile.avatar);
  const simulated=copy(hz);insertInstant(simulated,{title:'相中有话',photo});insertInstant(simulated,{photo});
  assert.equal(simulated.photos.filter(id=>id===photo).length,1);
  simulated.photos=[];repairPhotoLinks(simulated);
  assert.equal(simulated.moments.length,4);assert.equal(simulated.moments.at(-1).photo,'');
  assert.equal(simulated.moments.at(-1).title,'相中有话');
  console.log('55 visits and 41 dates, same-day grouping, untimed ordering, strict clock, attached photos OK');

  const photoFree=copy(seed.d);
  photoFree.profile.avatar='';photoFree.visits.forEach(v=>v.photos=[]);
  const v4=await Vault.parse(JSON.stringify({app:'stary-world',version:4,release:'1.2',journal:photoFree,images:{}}));
  assert.equal(v4.release,'1.2');assert.equal(v4.d.visits.length,55);assert.equal(momentCount(v4.d.visits),0);
  hz.spot='湖边';hz.text+='\\n补写的句子';
  Vault.validate(data,images);
  const first=Vault.merge(seed);assert.equal(first.d.visits.length,55);
  assert.equal(momentCount(first.d.visits),4);
  const enriched=copy(data);data=copy(seed.d);
  const both=Vault.merge({d:enriched,imgs:images});
  assert.equal(both.d.visits.length,55);assert.equal(both.d.visits.find(v=>v.id===hz.id).spot,'湖边');
  data=both.d;images=both.imgs;
  const conflict=copy(data);conflict.visits.find(v=>v.id===jx.id).moments[0].text='异文';
  const one=Vault.merge({d:conflict,imgs:images});
  assert.equal(one.d.visits.length,55);assert.equal(momentCount(one.d.visits),5);
  data=one.d;images=one.imgs;const twice=Vault.merge({d:conflict,imgs:images});
  assert.equal(momentCount(twice.d.visits),5);assert.equal(visit(jx.id).moments[0].id,early.id);
  Vault.validate(twice.d,twice.imgs);
  const doc=JSON.parse(Vault.serialize());eq([doc.version,doc.release],[5,'1.5']);
  console.log('v1.2 schema import, old-to-new and new-to-old merges, different edits survive, repeat-safe export OK');

  const bad=change=>{const d=copy(data),v=d.visits.find(row=>row.id===hz.id);change(d,v);assert.throws(()=>Vault.validate(d,images))};
  bad((d,v)=>v.moments[0].time='99:19');
  bad((d,v)=>v.moments[0].photo='missing');
  bad((d,v)=>v.moments[0].title='X'.repeat(81));
  bad((d,v)=>v.moments.push(v.moments[0]));
  bad(d=>d.inbox=[{photo,date:day,time:'12:00'}]);
  bad(d=>d.inbox=[{photo:'lost',date:day,time:''}]);
  bad(d=>d.inbox=[{photo:'new',date:'2023-02-29',time:'05:00'}]);
  bad(d=>d.inbox=[{photo:'new',date:'2024-02',time:'12:00'}]);
  console.log('Incomplete and invalid records rejected OK');
})()`,ctx,{filename:'day-fixtures'}).catch(e=>{console.error(e);process.exitCode=1});
