'use strict';
// A combined query must describe one visit. A date from one trip and words from a
// different visit to the same city never count as a match.
function searchTerms(raw){
  const text=String(raw||'').normalize('NFKC').trim().toLowerCase();
  const terms=[],flags=new Set();
  const companion=text.match(/^(?:和|跟|与)(.+?)一起(?:去过的地方|去过的城市|的旅行|旅行|出行)?$/u);
  if(companion&&companion[1].trim())return {terms:[],flags,raw:text,person:compact(companion[1])};
  const modes={
    '瞬间':'moments','有瞬间':'moments','待补记':'empty','未补记':'empty','待补充':'empty','没有文字':'noText',
    '无照片':'noPhoto','没有照片':'noPhoto','没照片':'noPhoto','未配图':'noPhoto','还没有整理照片的旅行':'noPhoto',
    '有照片':'photo','有图':'photo','照片':'photo','多次到访':'again','重游':'again','去过两次以上的城市':'again',
    '收藏':'favorite','星标':'favorite','已收藏':'favorite','待补日期':'noDate','日期待补':'noDate','想去':'wish','去过':'visited'
  };
  for(let word of text.replace(/(\d{4})\s*年/g,'$1年').split(/[\s,，、;；/]+/u)){
    if(!word)continue;
    if(Object.hasOwn(modes,word)){flags.add(modes[word]);continue}
    if(/^(\d{4}年?)?[春夏秋冬][天季]?$/.test(word)){
      if(/^\d/.test(word))terms.push(word.slice(0,4));
      terms.push(word.match(/[春夏秋冬]/)[0]+'季');
      continue;
    }
    if(/^\d{4}年$/.test(word))word=word.slice(0,4);
    const t=compact(word);
    if(t)terms.push(t);
  }
  return {terms,flags,raw:text};
}
function dateFields(d){
  if(!d)return ['日期待补'];
  const s=seasonOf(d),[,m,day]=d.split('-');
  const fields=[d,dateLabel(d),dateLabel(d,'number')];
  if(s)fields.push(s+'季',s+'天',d.slice(0,4)+'年'+s);
  if(m&&!m.startsWith('S'))fields.push(Number(m)+'月',m+'月',day?Number(m)+'月'+Number(day)+'日':'');
  return fields.filter(Boolean);
}
function memoryFields(v){
  return [v.text,v.spot,...momentStrings(v),...visitTags(v),...visitCollections(v),...dateFields(v.date)].filter(Boolean).map(compact);
}
// A single rule shared by the saved search, its result count and the writing queue.
const awaitsMemory=v=>!!v&&!(v.text.trim()||v.spot?.trim()||v.photos.length||v.tags.length||momentsOf(v).length);
function visitFits(v,flags,count){
  if(flags.has('favorite')&&!place(v.place)?.favorite)return false;
  if(flags.has('wish')||flags.has('again')&&count<2)return false;
  if(flags.has('moments')&&!momentsOf(v).length)return false;
  if(flags.has('empty')&&!awaitsMemory(v))return false;
  if(flags.has('photo')&&!v.photos.length||flags.has('noPhoto')&&v.photos.length)return false;
  if(flags.has('noDate')&&v.date||flags.has('noText')&&(v.text||momentsOf(v).some(m=>m.text)))return false;
  return true;
}
const containsAll=(fields,terms)=>terms.every(t=>fields.some(f=>f.includes(t)));
function lookupJournal(raw,scope={}){
  const {terms,flags,person}=searchTerms(raw);
  const saved=[],hits=new Map(),rank=new Map(),trips=[];
  const ps=placesFor([...data.visits].sort(recentFirst)).concat(pendingWishes().map(w=>place(w.place)));
  for(const p of ps){
    if(scope.country&&scope.country!==p.country||scope.province&&scope.province!==p.province)continue;
    const words=wordForms(p),vs=visitsAt(p.id),wish=wished(p.id);
    if(flags.has('wish')&&!wish)continue;
    const left=terms.filter(t=>!words.some(f=>f.includes(t)));
    const matches=vs.filter(v=>(!person||namesOf(v).some(n=>compact(n)===person))&&visitFits(v,flags,vs.length)&&containsAll(memoryFields(v),left));
    const echo=!flags.size&&left.length?p.echoes.find(e=>containsAll([compact(e.text),compact(e.date)],left)):null;
    const wishOnly=!person&&!vs.length&&wish&&[...flags].every(f=>f==='wish')&&containsAll([compact(wish.text),...dateFields(wish.date).map(compact)],left);
    if(!matches.length&&!echo&&!wishOnly)continue;
    saved.push(p);
    hits.set(p.id,{visit:matches[0]||null,count:matches.length,ids:matches.map(v=>v.id),echo:matches.length?null:echo});
    rank.set(p.id,terms.length&&[compact(p.name),compact(shortName(p.name)),compact(p.en)].some(x=>terms.includes(x))?0:1);
  }
  saved.sort((a,b)=>rank.get(a.id)-rank.get(b.id));
  if(raw.trim()&&!scope.country&&!scope.province&&!flags.has('wish')){
    for(const trip of [...data.trips,...suggestTrips()]){
      const rows=orderVisits(trip.stops),names=[trip.name,trip.text].filter(Boolean).map(compact);
      const remaining=terms.filter(t=>!names.some(f=>f.includes(t)));
      if(terms.length&&remaining.length===terms.length)continue;
      if(!terms.length&&!flags.has('photo')&&!flags.has('noPhoto'))continue;
      const hasImage=rows.some(v=>v.photos.length);
      if(flags.has('photo')&&!hasImage||flags.has('noPhoto')&&hasImage)continue;
      if(!rows.some(v=>visitFits(v,flags,visitsAt(v.place).length)&&containsAll([...wordForms(place(v.place)),...memoryFields(v)],remaining)))continue;
      trips.push(trip);
    }
  }
  return {saved,hits,trips};
}
function matchMemory(v,raw){
  const {terms,flags,person}=searchTerms(raw);
  if(person&&!namesOf(v).some(n=>compact(n)===person))return false;
  return visitFits(v,flags,visitsAt(v.place).length)&&containsAll(memoryFields(v),terms);
}
function matchPlace(p,raw,rows=visitsAt(p.id)){
  const {terms,flags,person}=searchTerms(raw);
  if(person)return rows.some(v=>namesOf(v).some(n=>compact(n)===person));
  const left=terms.filter(t=>!wordForms(p).some(field=>field.includes(t)));
  if(!left.length&&!flags.size)return true;
  if(!flags.size&&p.echoes.some(e=>containsAll([compact(e.text)],left)))return true;
  return rows.some(v=>visitFits(v,flags,visitsAt(v.place).length)&&containsAll(memoryFields(v),left));
}
function memoryExcerpt(s,q){
  const text=String(s||'').replace(/\s+/g,' ').trim();
  const positions=searchTerms(q).terms.map(t=>text.toLowerCase().indexOf(t)).filter(i=>i>=0);
  const start=positions.length?Math.max(0,Math.min(...positions)-5):0;
  const chars=Array.from(text.slice(start));
  return (start?'…':'')+chars.slice(0,65).join('')+(chars.length>65?'…':'');
}
