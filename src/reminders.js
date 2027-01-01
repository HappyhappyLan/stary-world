'use strict';
// The small calendar illustrations share a landscape, but the star field
// is tied to a city so even two stops beside the same lake look different.
function sceneArt(id,city=id){
  let seed=173;
  for(const ch of city)seed=(Math.imul(seed,31)+ch.codePointAt(0))>>>0;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const moon=59+Math.floor(rnd()*27);
  const stars=Array.from({length:72},(_,i)=>{
    const x=Math.round(4+rnd()*372),y=Math.round(2+rnd()*93);
    if(Math.hypot(x-3.8*moon,y-40)<23)return '';
    if(i%19===0)return `<path d="M${x} ${y-3}q0 3 3 3-3 0-3 3 0-3-3-3 3 0 3-3" opacity=".87"/>`;
    return `<circle cx="${x}" cy="${y}" r="${(.4+rnd()*.7).toFixed(1)}" opacity="${(.26+rnd()*.68).toFixed(2)}"/>`;
  }).join('');
  return `<span class="scene-art" aria-hidden="true"><svg viewBox="0 0 380 140" preserveAspectRatio="xMidYMid slice" fill="#ffeac2">${stars}</svg><i style="left:${moon}%"></i><img src="${Scenery.image(id)}" alt=""></span>`;
}
// A single invitation, with a seven-day pause for that trip. All other drafts
// are still accessible in the journeys drawer. Nothing is saved as a trip here.
let tripPause={day:'',until:{}};
function recommendedTrip(list=suggestTrips()){
  if(tripPause.day===today())return null;
  return list.find(t=>!tripPause.until[t.id]||tripPause.until[t.id]<=today())||null;
}
function invitation(t,chosen=''){
  const rows=orderVisits(t.stops),v=rows[0],season=seasonOf(v.date),days=tripDays(rows);
  const question=season?'还记得那个'+(season==='春'?'春天':season==='夏'?'夏天':season==='秋'?'秋天':'冬天')+'吗？':'还记得这趟旅行吗？';
  const sub=v.date.slice(0,4)+' 年 '+Number(v.date.slice(5,7))+' 月 · '+(days?days+' 天':'');
  return `<section class="invite">
    <div class="invite-lead"><strong>${h(question)}</strong><small>${h(sub)}</small></div>
    ${tripRibbon(t,chosen,question)}
    <div class="invite-choices">${btn('trip','看看这趟旅行','text-button',t.id)}
      ${btn('collectTrip',icon('book',14)+'收进手账','collect',t.id)}
      ${btn('laterTrip','以后再说','text-button',t.id)}</div></section>`;
}
function homeTrip(p,v){
  const connected=data.trips.filter(t=>t.stops.some(id=>visit(id)?.place===p.id));
  const member=t=>t.stops.includes(v.id);
  const saved=connected.find(member)||connected[0];
  if(saved){
    const target=member(saved)?v.id:saved.stops.find(id=>visit(id)?.place===p.id);
    return tripRibbon(saved,target)+connected.filter(t=>t!==saved).map(tripRow).join('');
  }
  if(ui.wandering||ui.backTrip||ui.backLens||ui.fromCalendar)return '';
  const suggestion=recommendedTrip();
  if(!suggestion||!ui.isHome&&!member(suggestion))return '';
  return invitation(suggestion,member(suggestion)?v.id:'');
}
async function pauseTrip(id){
  const d=new Date(today()+'T12:00:00');d.setDate(d.getDate()+7);
  const kept=Object.fromEntries(Object.entries(tripPause.until).filter(([,date])=>date>today()));
  tripPause={day:today(),until:{...kept,[id]:dateString(d)}};
  await Vault.setting('tripPause',tripPause).catch(()=>{});
  render();toast('这趟旅行已收起 7 天，随时可以在「旅程」中查看。');
}
function recallDays(day=today()){
  return data.visits.filter(v=>isDay(v.date)&&v.date<day).sort(recentFirst);
}
function recallFor(day=today()){
  const exact=anniversary(day);
  if(exact)return {row:exact,title:'那年今日',exact:true};
  const list=recallDays(day);
  if(!list.length)return null;
  const order=date=>dayNum('2000-'+date.slice(5));
  const near=v=>{const diff=Math.abs(order(v.date)-order(day));return Math.min(366-diff,diff)};
  const row=list.sort((a,b)=>near(a)-near(b)||recentFirst(a,b))[0];
  return {row,title:near(row)<=15?'那年此时':'记忆日历',exact:false};
}
function recallPicture(v){
  return v.photos.length?imageById(v.photos[0],'旅行照片'):sceneArt(Scenery.forCity(place(v.place)),v.place);
}
function recallWords(v){
  return [v.spot,v.text,...(v.tags||[]).map(t=>'#'+t)].filter(Boolean).join(' · ');
}
function recallTeaser(info){
  if(!info)return '';
  const {row:v,title}=info,p=place(v.place);
  return `<section class="recall-teaser ${info.exact?'exact':''}">
    ${btn('recallPage',`<span class="recall-image">${recallPicture(v)}</span>
      <span class="flex1"><span class="recall-date">${icon('clock',13)} ${title} · ${h(dateLabel(v.date,'number'))}</span>
        <strong>${h(shortName(p.name))}</strong><small>${h(recallWords(v)||'还想得起那一天吗？')}</small></span>`,'recall-card',v.id)}
    ${ib('calendar','calendar','那年今日 · 打开记忆日历',v.date.slice(5))}
  </section>`;
}
let calendarKey='';
function memoryCalendar(key=''){
  calendarKey=key||today().slice(5);
  const past=recallDays(),occurrences=keys(past.map(v=>v.date.slice(5))).sort();
  const choices=keys([...occurrences,calendarKey]).sort(),index=choices.indexOf(calendarKey);
  const rows=past.filter(v=>v.date.slice(5)===calendarKey);
  const label=md=>Number(md.slice(0,2))+' 月 '+Number(md.slice(3))+' 日';
  const move=(delta)=>choices[(index+choices.length+delta)%choices.length];
  const status=calendarKey===today().slice(5)?'那年今日':'记忆日历';
  const content=`<div class="stack">
    <div class="date-wheel">${ib('calendar','back','上一个有足迹的日子',move(-1))}
      <select id="history-day" aria-label="选择回忆日期">${choices.map(d=>option(d,label(d),calendarKey)).join('')}</select>
      ${ib('calendar','next','下一个有足迹的日子',move(1))}
    </div>
    ${rows.length?rows.map(v=>btn('calendarVisit',`<span class="recall-land">${recallPicture(v)}</span>
       <span class="calendar-copy"><strong>${h(shortName(place(v.place).name))}</strong><time>${h(dateLabel(v.date,'number'))}</time></span>
       <span class="calendar-text">${h(cap(recallWords(v)||'翻开那一天的手账',78))}</span>`,'day-memory',v.id)).join(''):
       muted('这一天还没有往年的足迹。用左右箭头翻到另一个有记录的日子。')}
    </div>`;
  dialog(status,content,btn('calendar','回到今天','text-button',today().slice(5))+secondary('close','关闭'),'day-dialog');
  $('#history-day').onchange=e=>memoryCalendar(e.target.value);
}

let wanderBag=[],wanderKey='';
function pastVisits(rows,day=today()){
  return rows.filter(v=>v.date&&dateOrder(v.date)<=day);
}
function drawMemory(rows,origin){
  const available=pastVisits(rows);
  const key=available.map(v=>v.id).sort().join('|');
  if(!key)return null;
  if(wanderKey!==key||!wanderBag.length){
    wanderKey=key;wanderBag=keys(available.map(v=>v.place));
    for(let i=wanderBag.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [wanderBag[i],wanderBag[j]]=[wanderBag[j],wanderBag[i]];
    }
  }
  if(wanderBag.length>1&&wanderBag.at(-1)===origin){
    const last=wanderBag.pop();wanderBag.unshift(last);
  }
  const pid=wanderBag.pop();
  const visits=available.filter(v=>v.place===pid);
  return visits[Math.floor(Math.random()*visits.length)];
}
function wander(){
  const context=ui.tab==='year'?{kind:ui.lens,id:ui.lens==='year'?ui.year:ui.lensId}:ui.wandering?ui.backLens:null;
  const pool=context?collectionRows(context.kind,context.id):data.visits;
  const from=ui.tab==='map'?ui.pid:'';
  const memory=drawMemory(pool,from);
  if(!memory){toast('这个范围里还没有带日期的往日足迹。');return}
  dismiss(false);setCity(memory.place);
  ui.focusVisit=memory.id;ui.wandering=true;ui.backLens=context;
  render({fit:true,scroll:true});
  StarMap.drift(from,memory.place);
}
function wanderingBar(){
  if(!ui.wandering)return '';
  return `<div class="roam-strip">${icon('compass',16)}<span class="flex1">记忆漫游</span>
    ${btn('wander','再去一站'+icon('next',14),'text-button')}
    ${ib('endWander','close','结束漫游')}</div>`;
}
function calendarVisit(id){
  const v=visit(id);if(!v)return;
  dismiss(false);setCity(v.place);ui.focusVisit=id;ui.fromCalendar=v.date.slice(5);
  render({scroll:true});StarMap.reveal(v.place);
}
Object.assign(actions,{
  wander,endWander:()=>{ui.wandering=false;render({fit:true,scroll:true})},
  calendar:memoryCalendar,calendarVisit,recallPage:calendarVisit,
  collectTrip:id=>openTripEditor(id),laterTrip:pauseTrip,
  restorePrompts:async()=>{
    tripPause={day:'',until:{}};
    await Vault.setting('tripPause',tripPause).catch(()=>{});
    render();toast('已恢复旅程推荐');
  },
  favorite:async id=>{
    const p=place(id);if(!p)return;
    await change(d=>{
      const row=d.places.find(x=>x.id===id);
      if(row.favorite)delete row.favorite;else row.favorite=true;
    },p.favorite?'已取消星标':'已为'+shortName(p.name)+'加上星标');
  }
});
