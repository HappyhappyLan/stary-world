'use strict';
let dayPlayer=null;
function stopDayPlayer(){
  dayPlayer?.close();dayPlayer=null;
}
function openReader(title,back){
  stopDayPlayer();
  dialog(title,'<div id="day-reader"></div>','','folio-dialog',back);
  return $('#day-reader');
}
function exampleDay(){
  const host=openReader('江南一日 · 瞬间示例');
  dayPlayer=DayFolio.example(host,{},()=>{},modal,ui.motion);
}
function dayLibrary(selected=''){
  const dates=daysWithVisits(),years=keys(dates.map(d=>d.slice(0,4)));
  const year=years.includes(selected)?selected:years[0];
  const cut=dates.filter(s=>s.startsWith(year));
  const list=cut.map(date=>{
    const rows=dayVisits(data.visits.find(v=>v.date===date));
    const ps=placesFor(rows),photos=photosFor(rows);
    const n=momentCount(rows),title=ps.map(p=>shortName(p.name)).join('、');
    const pieces=[rows.length+' 次到访',n?n+' 个瞬间':'',photos.length?photos.length+' 张照片':''].filter(Boolean);
    const pic=photos[0]?imageById(photos[0]):sceneArt(Scenery.forCity(ps[0]),ps[0].id);
    return btn('fromLibrary',`<time>${h(date.slice(5).replace('-','.'))}</time><span class="day-cover">${pic}</span>
      <span class="flex1"><strong>${h(title)}</strong><small>${h(pieces.join(' · '))}</small></span>${icon('play',15)}`,'day-row',rows[0].id);
  }).join('');
  dialog('这一天',`<div class="stack">
    ${years.length?`<div class="row wrap day-year">${years.map(y=>chip('dayYear',y,y,y===year)).join('')}</div>
    <div>${list}</div>`:muted('补上完整日期后，可以按天翻看不同城市的足迹。')}
  </div>`,btn('previewDay',icon('stars',16)+'体验江南一日示例','text-button')+secondary('close','关闭'),'day-library');
}
function openDay(options){
  const v=visit(options.id),trip=options.trip&&findTrip(options.trip);
  if(!v)return;
  const rows=trip?orderVisits(trip.stops):dayVisits(v);
  const frames=(trip?rows.flatMap(visitFrames):dayFrames(v)).map(f=>{
    const p=place(f.place),scene=Scenery.choose(p);
    const kind=!f.time?(['嘉兴','苏州','绍兴','湖州','无锡'].includes(f.city)?'canal':'lake'):
      f.time>='19:00'||f.time<'05:30'?'lake':f.time<'13:00'?'canal':'golden';
    return {...f,kind,day:isDay(f.date)?f.date.slice(5).replace('-','.'):dateLabel(f.date,'number'),
      src:f.photo?photoSrc(f.photo):'',shore:!f.photo&&scene!=='lake'?Scenery.image(scene):''};
  });
  const title=trip?trip.name:'这一天';
  const count=momentCount(rows);
  const info=[placesFor(rows).length+' 城',rows.length+' 次到访',count?count+' 个瞬间':''].filter(Boolean).join(' · ');
  const start=Number.isInteger(options.restorePage)?options.restorePage:frames.findIndex(f=>f.visit===(options.focus||v.id)&&(!options.mid||f.moment===options.mid)&&(!options.photo||f.photo===options.photo));
  const host=openReader(title,options.back);
  dayPlayer=DayFolio.mount(host,{
    frames,keyboardRoot:modal,title:cap(title,12),caption:info,showDates:!!trip,motion:ui.motion,
    start:start<0?Math.max(0,frames.findIndex(f=>f.visit===v.id)):start,
    day:trip?trip.stops.length+' 站':isDay(v.date)?dateLabel(v.date,'number'):'这次到访',
    sub:isDay(v.date)?'旅行手账':dateLabel(v.date),
    onPrint:trip?null:f=>{
      stopDayPlayer();
      const restore=()=>openDay({...options,focus:f.visit,mid:f.moment,photo:f.photo,restorePage:frames.indexOf(f)});
      dayPrint(frames,v.date,restore);
    },
    onVisit:f=>{
      if(trip){jumpToStop(trip.id,f.visit);return}
      openVisit(f.visit);
    },
    onPhoto:f=>{
      const ids=photosFor(rows);showPhoto(ids,ids.indexOf(f.photo));
    },
    onEdit:(f,add)=>{
      stopDayPlayer();
      const restore=mid=>openDay({...options,focus:f.visit,mid:mid||f.moment,photo:'',restorePage:undefined});
      openMoment(f.visit,add?'':f.moment,restore,add&&!f.moment?f.photo:'');
    }
  });
}
Object.assign(actions,{
  previewDay:exampleDay,dayView:id=>openDay({id}),dayLibrary:()=>dayLibrary(),dayYear:dayLibrary,
  fromLibrary:id=>openDay({id,back:()=>dayLibrary(visit(id).date.slice(0,4))}),
  tripPlayback:id=>{const t=findTrip(id);if(t&&!t.draft)openDay({id:t.stops[0],trip:id})}
});
