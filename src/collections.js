'use strict';
// Optional fields keep old journals readable without adding anything to the seed.
const SOLO='独行';
const namesOf=v=>v?.people||[];
const chapters=()=>data.stages||[];
const peopleList=()=>keys([...data.visits].sort(recentFirst).flatMap(namesOf));
const companionName=n=>n===SOLO?'一个人的旅行':'和'+n+'一起';
const parsePeople=s=>keys(String(s||'').normalize('NFKC').split(/[，,、;；\n]/u).map(x=>x.trim().replace(/\s+/g,' ')).map(x=>x==='一个人'?SOLO:x));
function checkPeople(list){
  if(!Array.isArray(list)||list.some(x=>typeof x!=='string'||!x.trim()||x.trim()!==x||/[，,、;；\n\r]/u.test(x)))return '同行人请用顿号分隔';
  if(list.some(x=>Array.from(x).length>24))return '每位同行人的称呼最多 24 个字';
  if(list.length>1&&list.includes(SOLO))return '已选独行，请先取消独行，或清空其他同行人';
  if(list.length!==new Set(list).size)return '请去掉重复的同行人';
  return '';
}
function putPeople(row,people){
  const problem=checkPeople(people);if(problem)throw new Error(problem);
  if(people.length)row.people=people.slice();else delete row.people;
}
// Vague dates stay vague. Only include them automatically when the whole
// recorded period belongs to the stage. Manual choices can resolve ambiguity.
function periodOf(d){
  if(!d)return null;
  if(isDay(d))return [d,d];
  const y=d.slice(0,4);
  if(d.length===4||d.endsWith('-S4'))return [y+'-01-01',y+'-12-31'];
  if(d.includes('-S')){
    const m=Number(d.slice(-1))*3;
    return [y+'-'+pad(m)+'-01',dateString(new Date(+y,m+2,0))];
  }
  return [d+'-01',dateString(new Date(+y,Number(d.slice(5,7)),0))];
}
function insideStage(v,s){
  const period=periodOf(v.date);
  return !!(period&&period[0]>=s.start&&period[1]<=(s.end||today()));
}
const inStage=(v,s)=>!s.exclude.includes(v.id)&&(s.include.includes(v.id)||insideStage(v,s));
function stageProblem(s){
  if(!s.name.trim())return '给这段时光起一个名字';
  if(!isDay(s.start)||!validateDate(s.start))return '请选择开始日期';
  if(s.end&&(!isDay(s.end)||!validateDate(s.end)))return '请填写正确的结束日期';
  if(s.start>(s.end||today()))return '结束日期不能早于开始日期';
  return '';
}
function collectionRows(kind,id){
  if(kind==='stage'){
    const stage=chapters().find(s=>s.id===id);
    return stage?data.visits.filter(v=>inStage(v,stage)).sort(recentFirst):[];
  }
  if(kind==='companion')return data.visits.filter(v=>namesOf(v).includes(id)).sort(recentFirst);
  return byYear(id).sort(recentFirst);
}
function collectionTitle(kind,id){
  if(kind==='stage')return chapters().find(s=>s.id===id)?.name||'人生阶段';
  if(kind==='companion')return id?companionName(id):'旅行伙伴';
  return id+' 年的旅行';
}
function collectionItems(kind){
  if(kind==='stage')return [...chapters()].sort((a,b)=>b.start.localeCompare(a.start)).map(s=>[s.id,s.name]);
  if(kind==='companion')return peopleList().map(n=>[n,companionName(n)]);
  return keys(data.visits.map(v=>v.date.slice(0,4))).sort().reverse().map(y=>[y,y+' 年']);
}
function visitCollections(v){
  return [...namesOf(v),...namesOf(v).map(companionName),...chapters().filter(s=>inStage(v,s)).map(s=>s.name)];
}
function chronologicalRows(rows){
  // For same-day visits, use only orders the user has already confirmed.
  // Leave other time slots in place, including unrelated visits on that day.
  const ordered=rows.slice().sort(inOrder);
  if(data.trips.length){
    const slots=new Map(ordered.map((v,i)=>[v.id,{v,i}]));
    for(const trip of data.trips){
      const days=new Map();
      for(const id of trip.stops){
        const entry=slots.get(id);
        if(!entry||!isDay(entry.v.date))continue;
        if(!days.has(entry.v.date))days.set(entry.v.date,[]);
        days.get(entry.v.date).push(entry);
      }
      for(const group of days.values()){
        if(group.length<2)continue;
        const indexes=group.map(e=>e.i).sort((a,b)=>a-b);
        group.forEach(({v},i)=>{ordered[indexes[i]]=v;slots.delete(v.id)});
      }
    }
  }
  return ordered;
}
function collectionLine(rows){
  return placesFor(chronologicalRows(rows)).map(p=>p.id);
}
