'use strict';
// Read-only checks for the packaged seed, backup and trip suggestions. No browser or network required.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash,webcrypto}=require('node:crypto');
const dir=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const expected='b623833a31f36787303d094a6b10d1d22e13c1a0af64bc854da551b822f6a28d';
assert.equal(digest(path.join(dir,'data/legacy.js')),expected,'附带的原版足迹副本发生变化');
const original=path.resolve(dir,'..','workspace-m92cv783n3','data.js');
if(fs.existsSync(original))console.log(digest(original)===expected?'旧版足迹与副本逐字节一致。':'旧版已有变化，以下校验仍以制作 1.0 时的副本为准。');
const backup=JSON.parse(read('备份/原始足迹-55城.json'));
assert.equal(backup.app,'stary-world');assert.equal(backup.version,3);
const ctx=vm.createContext({assert,structuredClone,console,backup,crypto:webcrypto});
for(const file of ['assets/avatar.js','data/china-cities.js','data/cities.js','data/atlas.js','data/legacy.js','src/core.js','src/collections.js','src/days.js','src/search.js','src/store.js']){
  new vm.Script(read(file),{filename:file}).runInContext(ctx);
}
vm.runInContext(`(()=>{
  const first=Vault.fromLegacy(travelData);
  data=first.d;images=first.imgs;
  Vault.validate(data,images);
  const s=summary();
  assert.equal(s.city,55);assert.equal(s.visit,55);assert.equal(s.country,2);assert.equal(s.province,24);
  assert.equal(s.photo,2);assert.equal(s.days,41);assert.equal(data.visits.flatMap(visitTags).length,72);
  assert.equal(data.places.flatMap(p=>p.echoes).length,1);
  assert.equal(data.profile.name,travelData.name);assert.equal(data.profile.slogan,travelData.slogan);
  const old=travelData.countries.flatMap(c=>c.cities);
  for(const [i,v] of data.visits.entries()){
    const p=place(v.place),r=old[i];
    assert.equal(p.name,r.name);assert.equal(p.lat,r.lat);assert.equal(p.lng,r.lng);
    assert.equal(v.date,r.visitDate);assert.equal(v.text,r.description);
    assert.equal(v.photos.length,r.photos.length);
    for(const [j,id] of v.photos.entries())assert.equal(images.get(id).split(',')[1],r.photos[j].split(',')[1]);
    for(const [j,e] of p.echoes.entries())assert.equal(e.text,r.comments[j].text);
  }
  assert.ok(JSON.stringify(backup.journal)===JSON.stringify(data),'初始备份与迁移后的记录不符');
  assert.equal(Object.keys(backup.images).length,images.size);
  for(const [id,value] of images)assert.ok(backup.images[id]===value,'照片或头像内容不符');
  const draft=suggestTrips();
  assert.equal(draft.length,12);assert.equal(data.trips.length,0);assert.equal(draft[0].name,'江南四日');
  assert.equal(orderVisits(draft[0].stops).map(v=>shortName(place(v.place).name)).join('、'),'上海、苏州、嘉兴、杭州、绍兴');
  assert.equal(yearFacts('2024').visit,19);assert.equal(yearFacts('2025').visit,19);assert.equal(yearFacts('2026').visit,11);
  assert.equal(regionAt(37.56,126.97).country,'韩国');assert.equal(lookUp('曼谷')[0].p.country,'泰国');
  const hz=data.places.find(p=>placeMatch(lookUp('杭州')[0].p,p));
  assert.ok(hz&&matchPlace(hz,'西湖')&&matchPlace(hz,'2024年夏天'));
  const copy=Vault.merge(first).d;assert.equal(copy.visits.length,55);assert.equal(copy.places.length,55);
  data.visits.push({id:'sample',place:hz.id,date:'2026-S2',spot:'茶馆',text:'',tags:[],photos:[],created:''});
  assert.equal(summary().city,55);assert.equal(summary().visit,56);assert.ok(matchPlace(hz,'茶馆'));
  assert.equal(validateDate('2026-02-29'),false);assert.equal(validateDate('2024-02-29'),true);
  console.log('核对通过。55 城，55 次到访，2 个国家，中国 24 个省级行政区，2 张照片，1 条回声，12 份未确认草稿。');
  console.log('搜索、同城重游、年度统计、去重和备份一致性均已验证。');
})();`,ctx);
const page=read('index.html');
const parts=Array.from(page.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
assert.equal(parts.length,(read('src/shell.html.in').match(/<script src=/g)||[]).length);
parts.forEach((s,i)=>new vm.Script(s,{filename:'inline-'+i}));
const legacy=JSON.parse(parts.find(s=>s.trim().startsWith('const travelData = ')).trim().replace(/^const travelData = /,'').replace(/;$/,''));
assert.ok(JSON.stringify(legacy)===vm.runInContext('JSON.stringify(travelData)',ctx),'发行版数据与副本不符');
for(const source of fs.readdirSync(path.join(dir,'src')).filter(f=>f.endsWith('.js'))){
  assert.ok(page.includes(read('src/'+source).trim()),'请重新打包 '+source);
}
console.log('单文件入口与脚本、初始足迹副本一致。');
