'use strict';
// A moment belongs to one visit. Photos stay in the visit's album. An
// unassigned photo is intentionally not a visit and never appears on the map.
const momentsOf=v=>v?.moments||[];
const inboxOf=d=>d?.inbox||[];
const clockOK=s=>typeof s==='string'&&(s===''||/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s));
const clockNow=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const timedFirst=(a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99');
const sortedMoments=v=>[...momentsOf(v)].sort(timedFirst);
const momentStrings=v=>momentsOf(v).flatMap(m=>[m.title,m.text,m.time]).filter(Boolean);
const momentCount=rows=>rows.reduce((n,v)=>n+momentsOf(v).length,0);
const bestMoment=v=>sortedMoments(v).find(m=>m.text||m.title);
const momentCaption=m=>m?[m.title,m.text].filter(Boolean).join(' · '):'';
function setMoments(v,items){
  if(items.length)v.moments=items;else delete v.moments;
}
function repairPhotoLinks(v){
  const linked=momentsOf(v).map(m=>m.photo&&!v.photos.includes(m.photo)?{...m,photo:''}:m);
  setMoments(v,linked.filter(m=>m.title||m.text||m.photo));
}
function insertInstant(v,{title='',text='',time='',photo=''},id=''){
  const items=[...momentsOf(v)],i=items.findIndex(m=>m.id===id);
  if(id&&i<0)throw Error('这个瞬间已被移除');
  const item={id:id||uid('m'),title:title.trim(),text:text.trim(),time,photo};
  if(!item.title&&!item.text&&!photo)throw Error('写一句话、填个地点或选张照片，就能留住这个瞬间。');
  if(!clockOK(time))throw Error('请核对时间');
  if(photo&&!v.photos.includes(photo))v.photos=[...v.photos,photo];
  if(i>=0)items[i]=item;else items.push(item);
  setMoments(v,items);return item;
}
function dayVisits(v){
  if(!isDay(v.date))return [v];
  const group=data.visits.filter(row=>row.date===v.date);
  const trip=data.trips.find(t=>t.stops.includes(v.id));
  if(!trip)return group.slice().sort(inOrder);
  const weight=id=>{const n=trip.stops.indexOf(id);return n===-1?Infinity:n};
  return group.sort((a,b)=>weight(a.id)-weight(b.id));
}
// Undated photos and untimed notes never receive an invented clock time.
function visitFrames(v){
  const p=place(v.place),moments=sortedMoments(v);
  const base={city:shortName(p.name),date:v.date,visit:v.id,place:p.id,time:'',photo:'',moment:''};
  const frames=moments.map(m=>({...base,moment:m.id,photo:m.photo,time:m.time,title:m.title,text:m.text}));
  const unused=v.photos.filter(id=>!moments.some(m=>m.photo===id));
  const excerpt=plainText(v)||visitTags(v).map(t=>'#'+t).join('  ');
  if(!frames.length||v.spot||excerpt||unused.length){
    const note={...base,title:v.spot||'',text:excerpt,photo:unused[0]||'',intro:true};
    if(frames.length&&!unused.length){
      // A city summary remains available without displacing timed memories.
      note.summary=true;
    }
    frames.push(note,...unused.slice(1).map(photo=>({...base,photo,title:'',text:''})));
  }
  return frames;
}
function dayFrames(v){
  const rows=dayVisits(v),all=rows.flatMap(visitFrames);
  // A confirmed trip supplies the stop order for pictures with no timestamp.
  return all.sort(timedFirst);
}
function daysWithVisits(){
  return keys(data.visits.filter(v=>isDay(v.date)).map(v=>v.date)).sort().reverse();
}
