'use strict';
// Small data-only fixtures. No browser profile and no journal writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({structuredClone,console,assert,actions:{}});
for(const filename of ['assets/avatar.js','data/legacy.js','data/china-cities.js','data/cities.js','data/atlas.js',
    'src/core.js','src/collections.js','src/days.js','src/search.js','src/store.js','src/records.js']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',filename),'utf8'),context,{filename});
}
vm.runInContext(`(async()=>{
  const eq=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b));
  const testDates=[
    ['',null],['2024',['2024-01-01','2024-12-31']],['2024-02',['2024-02-01','2024-02-29']],
    ['2023-02',['2023-02-01','2023-02-28']],['2024-02-29',['2024-02-29','2024-02-29']],
    ['2024-S1',['2024-03-01','2024-05-31']],['2024-S2',['2024-06-01','2024-08-31']],
    ['2024-S3',['2024-09-01','2024-11-30']],['2024-S4',['2024-01-01','2024-12-31']]
  ];
  for(const [d,expected] of testDates)eq(periodOf(d),expected);
  const stage={id:'s1',name:'夏日',start:'2024-06-01',end:'2024-08-31',include:['added'],exclude:['removed']};
  assert.equal(stageProblem(stage),'');
  assert.ok(stageProblem({...stage,start:'2024-02-30'}));
  assert.ok(stageProblem({...stage,start:'2025-01-01'}));
  for(const [id,date,good] of [['plain','2024-06-01',true],['bound','2024-08-31',true],['manual','2024',false],
      ['removed','2024-06',false],['added','',true],['month','2024-07',true],['season','2024-S2',true],['unknown','',false]]){
    assert.equal(inStage({id,date},stage),good,id);
  }
  assert.equal(insideStage({date:'2024-S2'},{...stage,start:'2024-06-02'}),false);
  assert.equal(insideStage({date:'2024-S4'},{...stage,start:'2024-12-01',end:'2025-02-28'}),false);
  assert.equal(insideStage({date:'2024-06-01'},{...stage,end:''}),true);
  eq(parsePeople(' 家人， 朋友、家人; 小 姐姐   '),['家人','朋友','小 姐姐']);
  eq(parsePeople('一个人'),['独行']);
  for(const names of [['独行','家人'],['家人','家人'],['a;b'],[''],[5],['海'.repeat(25)]])assert.ok(checkPeople(names));
  assert.equal(checkPeople([]),'');
  console.log('Date precision, seasons, leap days, manual overrides, companions and solo status OK');

  const seed=Vault.fromLegacy(travelData);
  data=seed.d;images=seed.imgs;
  const fromOld=structuredClone(data);
  const hz=data.visits.find(v=>shortName(place(v.place).name)==='杭州');
  const jx=data.visits.find(v=>shortName(place(v.place).name)==='嘉兴');
  const sx=data.visits.find(v=>shortName(place(v.place).name)==='绍兴');
  const group=[hz,jx,sx];
  const natural=collectionLine(group);
  const reversed=group.slice(0,2).reverse();
  assert.equal(hz.date,jx.date);
  eq(natural,[hz.place,jx.place,sx.place]);
  data.trips=[{id:'ordered',name:'同日顺序',stops:reversed.map(x=>x.id),text:'',cover:''}];
  eq(collectionLine(group),[jx.place,hz.place,sx.place]);
  eq(collectionLine([hz,sx]),[hz.place,sx.place]);
  eq(group.map(v=>v.place),natural);
  data.trips=[];
  const local=data.visits[0],other=data.visits[1];
  putPeople(local,['朋友']);
  data.places[0].favorite=true;
  data.stages=[{...stage,include:[local.id],exclude:[other.id]}];
  Vault.validate(data,images);
  const previous=Vault.merge({d:fromOld,imgs:images});
  assert.equal(previous.d.visits.length,55);
  assert.equal(previous.d.stages.length,1);
  eq(previous.d.visits[0].people,['朋友']);
  assert.equal(previous.d.places[0].favorite,true);

  const incoming=structuredClone(data);
  incoming.visits[0].text+=' 另一次记录';
  incoming.visits[1].people=['家人'];
  incoming.stages[0].name='另一个阶段';
  incoming.trips=[{id:'testTrip',name:'复核站点',stops:[local.id,other.id],text:'',cover:''}];
  Vault.validate(incoming,images);
  const bundle={d:incoming,imgs:images};
  const merged=Vault.merge(bundle);
  assert.equal(merged.d.visits.length,56);
  assert.equal(merged.d.stages.length,2);
  const remapped=merged.d.visits.at(-1);
  assert.notEqual(remapped.id,local.id);
  assert.notEqual(merged.d.stages[1].id,stage.id);
  eq(merged.d.stages[1].include,[remapped.id]);eq(merged.d.stages[1].exclude,[other.id]);
  eq(merged.d.trips[0].stops,[remapped.id,other.id]);
  eq(merged.d.visits[1].people,['家人']);
  assert.equal(data.visits.length,55);assert.equal(other.people,undefined);
  data=merged.d;images=merged.imgs;
  const repeated=Vault.merge(bundle);
  eq(repeated.d,data);
  const clone=structuredClone(data);
  clone.visits=clone.visits.filter(v=>v.id!==remapped.id);
  cleanJournal(clone);Vault.validate(clone,images);
  eq(clone.stages[1].include,[]);eq(clone.stages[0].include,[local.id]);
  assert.equal(clone.trips.length,0);
  for(const mutate of [
    d=>d.stages[1].id=d.visits[0].id, d=>d.stages[0].start='2024-02-30',
    d=>d.stages[0].include.push('none'), d=>d.stages[0].exclude.push(local.id),
    d=>d.visits[0].people=['家人','独行'], d=>d.visits[1].people='家人',
    d=>d.places[0].favorite='yes',d=>d.stages={}
  ]){
    const bad=structuredClone(data);mutate(bad);assert.throws(()=>Vault.validate(bad,images));
  }
  const old=structuredClone(fromOld);
  old.profile.avatar='';old.visits.forEach(v=>v.photos=[]);
  const clean=await Vault.parse(JSON.stringify({app:'stary-world',version:3,release:'1.1',journal:old,images:{}}));
  assert.equal(clean.d.visits.length,55);assert.equal(clean.d.stages,undefined);
  assert.ok(clean.d.visits.every(v=>v.people===undefined));
  console.log('Old v3 import, conflicting IDs, repeat-safe v4 merge, independent data, removal and invalid input OK');
})();`,context).catch(e=>{console.error(e);process.exitCode=1});
