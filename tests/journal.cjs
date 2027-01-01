'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const env=vm.createContext({structuredClone,console,assert});
for(const name of ['assets/avatar.js','data/legacy.js','data/china-cities.js','data/cities.js','data/atlas.js','src/core.js','src/collections.js','src/days.js','src/search.js','src/store.js']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',name),'utf8'),env,{filename:name});
}
vm.runInContext(`(()=>{
  const initial=Vault.fromLegacy(travelData);data=initial.d;images=initial.imgs;
  const view=q=>lookupJournal(q).saved.map(p=>shortName(p.name)).join(',');
  for(const [q,city] of [['西湖','杭州'],['2024 杭州','杭州'],['苏州 园林','苏州'],['2024 夏天 西湖','杭州'],['浙江 绍兴','绍兴'],['2024年夏天 #园林','苏州'],['hangzhou 茶','杭州'],['2024.06.25 西湖','杭州'],['2025 杭州','']])assert.equal(view(q),city,q);
  assert.equal(lookupJournal('有照片').saved.length,2);
  assert.equal(lookupJournal('待补记').saved.length,29);
  assert.equal(lookupJournal('2024年夏天').saved.length,11);
  assert.equal(lookupJournal('江南四日').trips[0].name,'江南四日');
  assert.equal(lookupJournal('江南四日 2024').trips.length,1);
  const hz=lookupJournal('杭州').saved[0],id=hz.id;
  data.visits.unshift({id:'later',date:'2026-11-09',place:id,spot:'桂花茶馆',tags:['朋友'],text:'遇见秋天',photos:[],created:''});
  assert.equal(view('重游'),'杭州');
  assert.equal(view('杭州 桂花 2024'),'','Never join terms from different visits');
  assert.equal(lookupJournal('杭州 2026年秋天 茶馆').hits.get(id).visit.id,'later');
  assert.equal(lookupJournal('2024 西湖').hits.get(id).visit.date,'2024-06-25');
  console.log('v1.6 search OK. City, spot, keyword, date, season, trip, photo and repeat filters passed.');
})();`,env);
