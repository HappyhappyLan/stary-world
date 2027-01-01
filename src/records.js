'use strict';
let finder,entry,locationForm;
function openFinder(mode='search',query='',callback=null,back=null){
  finder={mode,callback,back,query,scope:{},hits:[],saved:[],regions:false};
  const search=mode==='search',choose=mode==='choose',wish=mode==='wish';
  const title=search?'搜索足迹与旅程':choose?'选择城市':wish?'收藏想去的城市':'点亮城市';
  dialog(title,`<div class="stack">
    ${!choose&&!search?grouped(chip('findMode','去过','add',!wish,'star'),chip('findMode','想去','wish',wish,'heart')):''}
    <label class="search-field">${icon('find',18)}<input type="search" id="city-query" value="${h(query)}" placeholder="${search?'试试 2024 杭州、苏州 园林、江南四日':'输入城市名、中文或英文'}" aria-label="搜索城市或记忆" autocomplete="off"></label>
    ${search?`<div id="quick-searches" class="quick-searches">${['待补记','有照片','瞬间','重游','想去','星标'].map(q=>chip('suggestQuery',q,q)).join('')}</div>`:''}
    <div id="region-fields" hidden></div>
    <div id="quick-entries" class="three">
      ${btn('findRegion',icon('world',20)+'按地区选','picker-tool')}
      ${btn('locate',icon('aim',20)+'当前位置','picker-tool')}
      ${btn('mapPick',icon('pin',20)+'地图选点','picker-tool')}
    </div>
    ${!choose&&!wish?btn('importPhotos',icon('photo')+'从照片批量点亮','subtle compact'):''}
    ${!choose&&!wish&&inboxOf(data).length?btn('photoInbox',icon('tray')+'待整理照片 · '+inboxOf(data).length,'text-button'):''}
    <div id="city-matches"></div>
    ${btn('customPlace',icon('plus',16)+'没找到？手动填写地点','text-button')}
  </div>`,'','finder',back);
  const input=$('#city-query');
  input.oninput=()=>{finder.query=input.value;refreshMatches()};
  input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#city-matches button')?.click()}
  };
  refreshMatches();
  if(!isMobile()||search){input.focus({preventScroll:true});if(input.value)input.select()}
}
function filteredSaved(){
  const {mode,query:q,scope}=finder;
  finder.matches=null;
  if(mode==='search'&&q.trim()){
    finder.matches=lookupJournal(q,scope);return finder.matches.saved;
  }
  const list=placesFor(data.visits.slice().sort(recentFirst)).concat(pendingWishes().map(w=>place(w.place)));
  const saved=list.filter(p=>!(scope.country&&scope.country!==p.country||scope.province&&scope.province!==p.province)&&wordForms(p).some(t=>t.includes(compact(q))));
  if(q){
    const priority=p=>wordForms(p).slice(0,3).includes(compact(q))?0:1;
    saved.sort((a,b)=>priority(a)-priority(b));
  }
  return saved;
}
function addResult(body,p,id,isSaved,fast){
  const row=btn(isSaved?'chooseSaved':'chooseCity',body+icon('next',15),'city-row',id);
  if(!fast)return row;
  const todayDone=isSaved&&visitsAt(p.id).some(v=>v.date===today());
  const label=todayDone?'今天已记':isSaved&&visitsAt(p.id).length?'今天重游':'今天点亮';
  const quick=btn(isSaved?'todaySaved':'todayCity',icon(todayDone?'check':'star',15)+label,'quick-light'+(todayDone?' done':''),id,`aria-label="${h(label+' · '+shortName(p.name))}"`);
  return `<div class="result-actions">${row}${quick}</div>`;
}
function refreshMatches(){
  const {mode,query,scope,regions}=finder;
  const q=query.trim(),search=mode==='search',wish=mode==='wish',choose=mode==='choose';
  $('#quick-entries').hidden=!!q&&!regions;
  const importKey=$('#modal [data-act=importPhotos]');
  if(importKey)importKey.hidden=!!q;
  const pendingKey=$('#modal [data-act=photoInbox]');if(pendingKey)pendingKey.hidden=!!q;
  if($('#quick-searches'))$('#quick-searches').hidden=!!q||regions;
  const local=filteredSaved();
  finder.saved=q||regions?local:local.slice(0,4);
  const trips=finder.matches?.trips||[];
  let html=trips.length?sectionHead('旅程 · '+trips.length)+trips.map(tripRow).join(''):'';
  if(finder.saved.length){
    if(search&&finder.matches&&searchTerms(q).flags.has('empty')){
      finder.queue=local.flatMap(p=>finder.matches.hits.get(p.id)?.ids||[]);
      if(finder.queue.length)html+=btn('writeMatches',icon('edit',16)+'连续补记这 '+finder.queue.length+' 次到访'+icon('next',16),'primary run-search');
    }
    html+=sectionHead(q||regions?'我的地点 · '+finder.saved.length:search?'最近到访':'已有地点',!q&&!regions&&search?btn('list','全部足迹','text-button'):'');
    html+=finder.saved.map(p=>{
      const rows=visitsAt(p.id),matched=finder.matches?.hits.get(p.id);
      const r=matched?.visit||rows[0],w=wished(p.id);
      const content=[r?.spot,r?.text,...momentStrings(r),...namesOf(r),...(r?.tags||[]).map(t=>'#'+t)].filter(Boolean).join(' · ');
      const caption=matched?.echo?'回声 · '+matched.echo.text:content||w?.text||regionName(p.country,p.province);
      const subtitle=search?memoryExcerpt(caption,q):(regionName(p.country,p.province)+' · '+(rows.length?rows.length+' 次到访':'想去'));
      const label=choose?'选这里':search?(r?.date?dateLabel(r.date,'number'):'查看'):wish?(rows.length?'已去过':'已收藏'):'';
      const body=`${thumb(p,r?.photos?.[0])}<span class="flex1"><strong>${h(shortName(p.name))}</strong><small>${h(subtitle)}</small></span>${label?`<small>${h(label)}</small>`:''}`;
      return addResult(body,p,p.id,true,mode==='add');
    }).join('');
  }
  const dbResults=(q||regions?lookUp(q,regions?500:25,scope):['大理','厦门','京都','首尔','巴黎','新加坡'].map(k=>lookUp(k,1)[0]).filter(Boolean)).filter(({p})=>!local.some(c=>placeMatch(c,p)));
  finder.hits=dbResults.slice(0,regions?500:15);
  if(finder.hits.length&&(!search||q||regions)){
    html+=sectionHead(!q&&!regions?'下一颗星':'城市库');
    html+=finder.hits.map(({p},i)=>addResult(`<span class="menu-icon">${icon('pin',17)}</span><span class="flex1"><strong>${h(shortName(p.name))}</strong><small>${h([regionName(p.country,p.province),p.en].filter(Boolean).join(' · '))}</small></span>`,p,i,false,mode==='add'||search)).join('');
  }
  if(!html)html=muted(search?'没有匹配的记录。可以换一个关键词，或用空格组合年份、城市和记忆。':'没有匹配的地点。可以换个城市名，或在地图上选点。')+grouped(secondary('mapPick','地图选点','pin'));
  $('#city-matches').innerHTML=html;
  $('.dialog-scroll',modal).scrollTop=0;
}
function drawRegions(){
  const f=finder;
  const el=$('#region-fields');el.hidden=!f.regions;
  if(!f.regions)return;
  el.innerHTML=`<div class="two">
    ${field('国家或地区',`<select id="country-filter">${countries.map(c=>option(c,c,f.scope.country)).join('')}</select>`)}
    ${f.scope.country===CN?field('省级行政区',`<select id="province-filter">${option('','全部',f.scope.province)}${PROVINCES.map(p=>option(p,p,f.scope.province)).join('')}</select>`):muted('可在上方搜索城市名，或直接从下方列表选择。')}
    </div>`;
  $('#country-filter').onchange=e=>{f.scope={country:e.target.value};drawRegions();refreshMatches()};
  if($('#province-filter'))$('#province-filter').onchange=e=>{f.scope.province=e.target.value;refreshMatches()};
}
function resumeFinder(){
  const f=finder;
  openFinder(f.mode,f.query,f.callback,f.back);
  finder.scope=f.scope;finder.regions=f.regions;drawRegions();refreshMatches();
}
function chooseTarget(p){
  const existing=data.places.find(c=>c.id===p.id||placeMatch(c,p));
  const current=existing||placeFields(p);
  if(finder.mode==='choose')return finder.callback(current);
  if(existing&&finder.mode==='search'){
    const match=finder.matches?.hits.get(existing.id);
    const target=match?.visit;
    if(match?.echo){openCity(existing.id);$('.echoes')?.scrollIntoView({block:'nearest'});return}
    if(target)return actions.selectVisit(target.id);
    return openCity(existing.id);
  }
  if(finder.mode==='wish'&&existing)return openCity(existing.id);
  openEntry(current,finder.mode==='wish'?'wish':'visit','',resumeFinder);
}
function editLocation(p,onDone,onBack=null,title='确认地点'){
  locationForm={p:{...p},onDone,onBack,title};
  const prov=p.province||'';
  dialog(title,`<div class="stack">
      ${field('地点名称',`<input id="loc-name" maxlength="80" placeholder="如 杭州" value="${h(p.name)}">`)}
      <div class="two">${field('国家或地区',`<input id="loc-country" list="country-names" value="${h(p.country)}" placeholder="选择或输入"><datalist id="country-names">${countries.map(s=>option(s,s,'')).join('')}</datalist>`)}
      ${field('省份或地区',`<input id="loc-province" list="province-names" value="${h(prov)}" placeholder="可选"><datalist id="province-names">${PROVINCES.map(s=>option(s,s,'')).join('')}</datalist>`)}</div>
      <div class="two">${field('纬度',`<input type="number" id="loc-lat" min="-90" max="90" step="any" value="${h(p.lat)}" placeholder="-90 ~ 90">`)}
      ${field('经度',`<input type="number" id="loc-lng" min="-180" max="180" step="any" value="${h(p.lng)}" placeholder="-180 ~ 180">`)}</div>
      ${secondary('locMap','在地图上重新选点','pin')}
      ${muted(p.id?'这里的更改会同步到这座城市的历次到访和旅程。':'坐标和城市为建议值。请核对位置与归属，必要时直接修改。')}
    </div>`,(p.id?btn('deletePlace','删除地点','text-button danger',p.id):secondary('close','返回'))+mainButton('locDone',p.id?'保存修改':'使用此地点','check'),'location-form',onBack);
}
function locationValues(){
  const f=locationForm.p;
  return {name:$('#loc-name').value.trim(),country:normCountry($('#loc-country').value.trim()),province:$('#loc-province').value.trim(),lat:$('#loc-lat').valueAsNumber,lng:$('#loc-lng').valueAsNumber,en:$('#loc-name').value.trim()===f.name?f.en||'':''};
}
function startPick(cb,start=null){
  dismiss(false);StarMap.pick(cb,start);
}
function goCustom(p){
  editLocation(p,chooseTarget,resumeFinder);
}
function ensurePlace(d,p){
  let old=d.places.find(x=>p.id&&x.id===p.id)||d.places.find(x=>placeMatch(x,p));
  if(old)return old;
  const fresh={...placeFields(p),id:uid('p'),echoes:[]};
  if(!fresh.en)fresh.en=cityEn(fresh);
  d.places.unshift(fresh);return fresh;
}
function cleanJournal(d){
  const vs=new Set(d.visits.map(v=>v.id));
  d.places=d.places.filter(p=>d.visits.some(v=>v.place===p.id)||d.wishes.some(w=>w.place===p.id));
  for(const t of d.trips){
    t.stops=t.stops.filter(id=>vs.has(id));
    if(t.cover&&!t.stops.some(id=>d.visits.find(v=>v.id===id).photos.includes(t.cover)))t.cover='';
  }
  d.trips=d.trips.filter(t=>t.stops.length>=2);
  for(const stage of d.stages||[]){
    stage.include=stage.include.filter(id=>vs.has(id));
    stage.exclude=stage.exclude.filter(id=>vs.has(id));
  }
}
function afterRemove(id){
  const next=place(id)||placesFor(data.visits.slice().sort(recentFirst))[0]||data.places[0];
  setCity(next?.id||'');$('#panel').scrollTop=0;
}
function dateType(date){
  return !date?'unknown':date.includes('-S')?'season':date.length===4?'year':date.length===7?'month':'day';
}
const dateChoices=[['day','日期'],['month','月份'],['season','季节'],['year','年份'],['unknown','待补']];
function entryDateUI(){
  const a=entry,base=a.date||today(),y=base.slice(0,4),m=base.slice(5,7);
  let ctrl='';
  if(a.dateType==='day')ctrl=`<div class="row"><input id="date-exact" type="date" value="${h(isDay(base)?base:y+'-'+(/^\d\d$/.test(m)?m:'01')+'-01')}" aria-label="到访日期">${btn('dateToday','今天','secondary compact')}</div>`;
  if(a.dateType==='month')ctrl=`<input id="date-exact" type="month" value="${h(y+'-'+(/^\d\d$/.test(m)?m:pad(new Date().getMonth()+1)))}" aria-label="到访月份">`;
  if(['year','season'].includes(a.dateType)){
    ctrl=`<div class="row"><input type="number" id="date-year" min="1000" max="9999" value="${h(y)}" aria-label="到访年份">${a.dateType==='season'?`<select id="date-season" aria-label="到访季节">${seasons.map((s,i)=>option('S'+(i+1),s+'天',m.startsWith('S')?m:'S2')).join('')}</select>`:''}</div>`;
  }
  if(a.dateType==='unknown')ctrl=muted('只记住这座城，以后可以补上时间。');
  $('#date-picker').innerHTML=`<div class="spread"><strong class="form-label">到访时间</strong></div>
    <div class="date-types">${dateChoices.map(([id,t])=>chip('dateType',t,id,a.dateType===id)).join('')}</div>${ctrl}`;
}
function readDate(){
  if(entry.dateType==='unknown')return '';
  if($('#date-exact'))return $('#date-exact').value;
  return $('#date-year').value+($('#date-season')?'-'+$('#date-season').value:'');
}
// The star beside a result records today's visit in one tap. The row opens the editable form.
async function lightToday(p){
  if(!p)return;
  const existing=data.places.find(x=>x.id===p.id||placeMatch(p,x));
  const day=today();
  const same=existing&&visitsAt(existing.id).find(v=>v.date===day);
  if(same){
    actions.selectVisit(same.id);
    toast('今天已经点亮过这里，直接补一句就好。');
    return;
  }
  const returning=existing&&visitsAt(existing.id).length>0;
  let pid;
  const vid=uid('v');
  await change(d=>{
    pid=ensurePlace(d,p).id;
    d.visits.unshift({id:vid,place:pid,date:day,text:'',spot:'',tags:[],photos:[],created:new Date().toISOString()});
  },shortName(p.name)+(returning?' · 已记录今天的重游':' · 今天已点亮'),new Map(),()=>{setCity(pid);ui.focusVisit=vid;$('#panel').scrollTop=0},vid);
  StarMap.reveal(pid);StarMap.pulse(pid);Seasons.light(pid,returning);
}
function suggestPhotoDate(){
  const host=$('#photo-days');
  if(!host)return;
  const days=keys(entry.photos.map(id=>entry.photoDates.get(id))).sort();
  const candidates=days.filter(d=>d!==readDate());
  host.hidden=!candidates.length;
  if(!candidates.length){host.replaceChildren();return}
  const options=candidates.length===1&&days.length===1?
    btn('adoptDay','使用 '+dateLabel(candidates[0],'number'),'text-button',candidates[0]):
    `<select aria-label="选用照片日期" id="photo-day-list">${option('','按拍摄日选择','')}${candidates.map(d=>option(d,dateLabel(d,'number'),null)).join('')}</select>`;
  host.innerHTML=`<span>${icon('calendar',16)} 照片拍摄于${days.length===1?'另一天':'多个日期'}</span>${options}${ib('keepDay','close','保留当前日期')}`;
  if($('#photo-day-list'))$('#photo-day-list').onchange=e=>{if(e.target.value)actions.adoptDay(e.target.value)};
}
function openEntry(p,kind='visit',id='',back=null,carry=null){
  const isWish=kind==='wish',item=id?(isWish?wished(p.id):visit(id)):null;
  const date=item?item.date:today(),num=p.id?visitsAt(p.id).length:0;
  const f={p,kind,item,back,date,dateType:dateType(date),photos:[...(item?.photos||[])],pending:new Map(),photoDates:new Map(),tags:[...(item?.tags||[])],working:false};
  if(carry)Object.assign(f,carry);
  entry=f;
  const draft=item&&!isWish?noteDrafts.get(item.id):'';
  const memory=carry?.text??item?.text??'';
  const title=isWish?(item?'编辑心愿':'收进想去清单'):item?'编辑到访':num?'又到'+shortName(p.name):'点亮'+shortName(p.name);
  const sub=isWish?'留给未来的自己':item?'修改这一次的记忆':num?'第 '+(num+1)+' 次到访，城市总数不变':p.id&&wished(p.id)?'实现一个旅行心愿':'首次点亮';
  const action=isWish?(item?'保存修改':'收藏心愿'):item?'完成':num?'记录重游':'确认点亮';
  const previous=!item&&!isWish&&num?visitsAt(p.id)[0]:null;
  dialog(title,`<div class="stack">
    <div class="row location-chip"><span class="menu-icon">${icon(isWish?'heart':'pin',19)}</span>
      <div class="flex1"><strong>${h(cityLabel(p))}</strong><small class="block">${h(sub)}</small></div>
      ${!item?btn('changeCity','更换','text-button'):''}
    </div>
    ${previous?`<div class="spread last-visit"><small>上次记录　${h(dateLabel(previous.date,'number'))}</small>${btn('editPrevious','补记上次'+icon('next',13),'text-button',previous.id)}</div>`:''}
    ${isWish?'':`<div id="date-picker"></div><div id="photo-days" class="photo-days" hidden></div>`}
    ${field(isWish?'为什么想去？':'一句记忆',`<textarea id="memory" placeholder="${isWish?'留下一件到这里想做的事':'当时的心情，或几个 #关键词'}" rows="${item?3:2}">${h(memory)}</textarea>`,'选填')}
    ${draft?.trim()?muted('首页还有一条本机草稿，编辑这里不会把它并入正文。'):''}
    ${isWish?'':`<div id="edit-photos" class="preview-grid"></div>
    <div class="entry-extras">
      <button type="button" data-act="pickPhotos" class="upload-btn">${icon('photo')} <span id="photo-progress">添加照片</span></button>
      <input type="file" id="photo-input" accept="image/*" multiple hidden>
      ${btn('expandEntry',icon('book',17)+'地点、同行与标签'+icon('down',14),'text-button','','aria-expanded="'+!!(item||carry?.spot||carry?.tags?.length||carry?.peopleText)+'" aria-controls="extra-entry"')}
    </div>
    <div class="stack" id="extra-entry" ${item||carry?.spot||carry?.tags?.length||carry?.peopleText?'':'hidden'}>
      ${field('这次去了哪里',`<input id="visit-spot" value="${h(carry?.spot||item?.spot||'')}" maxlength="120" placeholder="景点、街道，或一家喜欢的小店">`,'选填')}
      ${field('与谁同行',`<input id="visit-people" autocomplete="off" value="${h(carry?.peopleText??namesOf(item).join('、'))}" placeholder="称呼用顿号分隔，留空表示未记录">`,'选填')}
      <div class="people-chips" id="people-chips"></div>
      <div id="quick-tags"></div><div id="inline-tags" hidden></div>
      ${field('自定义标签','<input id="extra-tags" placeholder="例如 日落、沿江散步" autocomplete="off" maxlength="200">','顿号或空格分隔')}
    </div>`}
  </div>`,(item?btn('removeEntry',isWish?'删除心愿':'删除本次到访','text-button danger'):secondary('close','取消'))+mainButton('saveEntry',action,isWish?'heart':'stars'),'entry-form',back);
  if(item&&!isWish)inscribe(f);
  hasDraft=()=>f.auto?f.auto.pending():f.working||!!$('#extra-tags')?.value.trim()||$('#memory').value!==(item?.text||'')||(!isWish&&(
    $('#visit-people').value!==namesOf(item).join('、')||$('#visit-spot').value!==(item?.spot||'')||readDate()!==date||f.dateType!==dateType(date)||
    JSON.stringify(f.photos)!==JSON.stringify(item?.photos||[])||JSON.stringify(f.tags)!==JSON.stringify(item?.tags||[])));
  if(!isWish){
    entryDateUI();drawPhotos();drawTags();suggestPhotoDate();drawPeople();
    $('#visit-people').oninput=drawPeople;
    $('#memory').addEventListener('input',drawInlineTags);drawInlineTags();
    $('#date-picker').addEventListener('change',suggestPhotoDate);
    $('#photo-input').onchange=guard(async e=>{
      const files=Array.from(e.target.files);e.target.value='';
      if(!files.length)return;
      f.working=true;setEntryBusy(true);
      let errors=0;
      for(const [i,file] of files.entries()){
        if(f!==entry||!$('#photo-progress'))break;
        $('#photo-progress').textContent='正在处理 '+(i+1)+' / '+files.length;
        try{
          const img=await readShot(file);
          if(img.date)f.photoDates.set(img.id,img.date);
          f.pending.set(img.id,img.src);f.photos.push(img.id);f.auto?.queue(true);
        }catch{errors++}
      }
      f.working=false;
      if(f!==entry||!$('#photo-progress'))return;
      setEntryBusy(false);drawPhotos();suggestPhotoDate();f.auto?.queue(true);
      if(!$('#photo-days').hidden)$('#photo-days').scrollIntoView({block:'nearest'});
      if(errors)toast(errors+' 张图片无法读取，其他图片已保留。请尝试 JPG 或 PNG。');
    });
  }
}
function setEntryBusy(b){
  for(const s of ['#photo-input','[data-act=pickPhotos]','[data-act=saveEntry]','[data-act=changeCity]']){const n=$(s,modal);if(n)n.disabled=b}
}
function drawPhotos(){
  $('#edit-photos').innerHTML=entry.photos.map((id,i)=>`<figure><img src="${entry.pending.get(id)||photoSrc(id)}" alt="第 ${i+1} 张照片">
    ${btn('removePhoto',icon('close',16),'remove',id,'aria-label="移除照片"')}
    ${i?btn('firstPhoto',icon('star',16),'move-photo',id,'title="移到第一张" aria-label="移到第一张"'):''}</figure>`).join('');
  $('#photo-progress').textContent=entry.photos.length?'再添加 · '+entry.photos.length+' 张':'添加照片';
}
function drawTags(){
  const picks=keys([...entry.tags,'美食','山海','人文','独行','和朋友','出差']);
  $('#quick-tags').innerHTML=`<div class="tag-list">${picks.map(k=>chip('entryTag','#'+k,k,entry.tags.includes(k))).join('')}</div>`;
}
function drawInlineTags(){
  const el=$('#inline-tags'),tags=tagsFrom($('#memory').value);
  el.hidden=!tags.length;
  el.textContent=tags.length?'正文标签  '+tags.map(t=>'#'+t).join('  ')+'  ·  可在「一句记忆」中修改':'';
}
function drawPeople(){
  const list=parsePeople($('#visit-people').value);
  const picks=keys([SOLO,'家人','朋友',...namesOf(entry.item),...peopleList()]).slice(0,9);
  $('#people-chips').innerHTML=picks.map(k=>chip('entryCompanion',k,k,list.includes(k))).join('');
}
actions.entryCompanion=n=>{
  const el=$('#visit-people'),list=parsePeople(el.value);
  el.value=(list.includes(n)?list.filter(x=>x!==n):n===SOLO?[SOLO]:[...list.filter(x=>x!==SOLO),n]).join('、');
  drawPeople();
};
async function saveEntry(){
  const a=entry;if(a.working)return;
  if(a.auto)return a.auto.finish(false);
  const isWish=a.kind==='wish',date=isWish?a.date:readDate();
  if(!isWish&&((!date&&a.dateType!=='unknown')||!validateDate(date)))throw new Error('请选择有效时间，也可以选择待补');
  const text=$('#memory').value.trim(),spot=$('#visit-spot')?.value.trim()||'';let pid;
  const vid=isWish?'':a.item?.id||uid('v');
  const retainStop=ui.tab==='trips'&&ui.tripStop&&ui.tripStop===a.item?.id;
  const msg=a.item?'修改已保存':isWish?'已加入想去清单':visitsAt(a.p.id).length?'重游已记录，城市数不变':shortName(a.p.name)+' 已点亮';
  await change(d=>{
    const p=ensurePlace(d,a.p);pid=p.id;
    if(isWish){
      const w=d.wishes.find(w=>w.place===pid);
      if(w)w.text=text;
      else d.wishes.unshift({id:uid('w'),place:pid,text,date});
    }else{
      const v={id:vid,place:pid,date,text,spot,photos:a.photos.slice(),tags:entryTags(a).filter(t=>!tagsFrom(text).includes(t)),created:a.item?.created??new Date().toISOString()};
      if(a.item?.filmCover!==undefined){
        const c=a.item.filmCover;
        v.filmCover=c&&v.photos.includes(c.photo)?{...c}:null;
      }
      if(a.item&&momentsOf(a.item).length){
        v.moments=structuredClone(a.item.moments);repairPhotoLinks(v);
      }
      putPeople(v,parsePeople($('#visit-people').value));
      if(a.item)d.visits[d.visits.findIndex(r=>r.id===v.id)]=v;
      else d.visits.unshift(v);
      cleanJournal(d);
    }
  },msg,a.pending,()=>{
    if(a.item&&!isWish)clearQuickDraft(a.item.id);
    if(!retainStop||!findTrip(ui.tripId)?.stops.includes(ui.tripStop)){
      const context=ui.backTrip,lens=ui.backLens,calendar=ui.fromCalendar;
      setCity(pid);ui.focusVisit=vid;
      if(a.item){ui.backTrip=context;ui.backLens=lens;ui.fromCalendar=calendar}
    }
    $('#panel').scrollTop=0;
  },!a.item&&!isWish?vid:'');
  StarMap.reveal(pid,ui.tab==='trips');StarMap.pulse(pid);
  if(!a.item&&!isWish)Seasons.light(pid,visitsAt(pid).length>1);
}
async function removeEntry(){
  const a=entry,isWish=a.kind==='wish',pid=a.p.id;
  if(a.auto&&(a.working||!await a.auto.flush()))return;
  const last=!isWish&&visitsAt(pid).length===1&&!wished(pid);
  const text=isWish?'移除这个心愿及其备注。':last?'这是此地最后一次到访。该地点、附图和回声将一起移除。':'其他到访会保留。此站将从相关旅程中移除。';
  if(!await ask(isWish?'删除心愿？':'删除这次到访？',text+' 操作后可撤销。','删除',true))return;
  await change(d=>{const key=isWish?'wishes':'visits';d[key]=d[key].filter(v=>v.id!==a.item.id);cleanJournal(d)},'已删除',new Map(),()=>afterRemove(pid));
}
function locate(){
  if(!navigator.geolocation)return toast('当前环境不支持定位，可以在地图上选点。');
  const b=$('[data-act=locate]',modal),saved=finder;
  if(!b||b.disabled)return;
  b.disabled=true;b.textContent='定位中…';
  const finish=()=>{if(!b.isConnected||finder!==saved)return false;b.disabled=false;b.innerHTML=icon('aim',20)+'当前位置';return true};
  navigator.geolocation.getCurrentPosition(pos=>{
    if(!finish())return;
    const {latitude,longitude}=pos.coords;
    goCustom(nearestCity(+latitude.toFixed(5),+longitude.toFixed(5),data.places));
  },()=>{if(finish())toast('定位未完成。请检查浏览器权限或使用地图选点。')},{timeout:10000,maximumAge:120000});
}
Object.assign(actions,{
  search:()=>openFinder(),add:()=>openFinder('add'),wish:()=>openFinder('wish'),locate,
  suggestQuery:q=>{finder.query=q;$('#city-query').value=q;refreshMatches()},
  findMode:id=>openFinder(id,finder.query),
  findRegion:()=>{
    const f=finder;f.regions=!f.regions;
    f.scope=f.regions?{country:CN,province:''}:{};drawRegions();refreshMatches();
  },
  chooseSaved:id=>chooseTarget(place(id)),
  chooseCity:id=>chooseTarget(finder.hits[+id].p),
  mapPick:()=>startPick(p=>p?goCustom(p):resumeFinder()),
  atPosition:(id,b,p)=>{finder={mode:'add',query:'',scope:{},hits:[],regions:false};goCustom(p)},
  customPlace:()=>goCustom({name:finder.query.trim(),country:finder.scope.country||CN,province:finder.scope.province||'',lat:'',lng:'',en:''}),
  locMap:()=>{
    const prev=locationForm,vals=locationValues();
    const restore={...prev.p,...vals};if(!coordsOK(vals.lat,vals.lng)){restore.lat='';restore.lng=''}
    startPick(p=>{
      const next=p?{...prev.p,...p,name:prev.p.id?vals.name:p.name||vals.name,en:prev.p.id?vals.en:p.en}:restore;
      editLocation(next,prev.onDone,prev.onBack,prev.title);
    },coordsOK(vals.lat,vals.lng)?vals:null);
  },
  locDone:()=>{
    const p=locationValues();
    if(!p.name||!p.country||!coordsOK(p.lat,p.lng))throw new Error('请确认地点、国家及有效的经纬度');
    if(p.country===CN)p.province=provinceName(p.province)||regionAt(p.lat,p.lng).province;
    if(p.country!==CN&&PROVINCES.includes(p.province))p.province='';
    return locationForm.onDone(p);
  },
  editPlace:id=>{
    const p=place(id);
    editLocation(p,async changed=>{
      if(data.places.some(q=>q.id!==id&&placeMatch(q,changed)))throw new Error('该地点已存在，可在已有城市中记录重游。');
      changed.en=cityEn(changed);
      await change(d=>Object.assign(d.places.find(x=>x.id===id),changed),'地点已更新',new Map(),()=>setCity(id));
    },null,'地点设置');
  },
  deletePlace:async id=>{
    const n=visitsAt(id).length;
    if(!await ask('移除'+place(id).name+'？','将删除此地的 '+n+' 次到访、附图、心愿与回声，并移除旅程中的关联站点。可撤销上一步。','移除地点',true))return;
    await change(d=>{d.visits=d.visits.filter(v=>v.place!==id);d.wishes=d.wishes.filter(w=>w.place!==id);cleanJournal(d)},'地点已移除',new Map(),()=>afterRemove(id));
  },
  changeCity:()=>{
    const f=entry;
    const keep={text:$('#memory').value,peopleText:$('#visit-people')?.value||'',spot:$('#visit-spot')?.value||'',date:f.kind==='wish'?f.date:readDate(),dateType:f.dateType,photos:f.photos,tags:entryTags(f),pending:f.pending,photoDates:f.photoDates};
    const prior=finder;
    const choose=p=>{
      if(p!==f.p&&f.kind==='wish'&&p.id&&(wished(p.id)||visitsAt(p.id).length))return toast('这里已有足迹或心愿，请选择其他城市。');
      finder=prior;
      openEntry(p,f.kind,'',f.back,keep);
    };
    openFinder('choose','',choose,()=>choose(f.p));
  },
  editPrevious:async id=>{
    if(hasDraft?.()&&!await ask('切换到上次记录？','当前填写的重游内容尚未保存，切换后会放弃这次修改。','切换到上次'))return;
    actions.editVisit(id);
  },
  editVisit:id=>openEntry(place(visit(id).place),'visit',id),
  revisit:id=>openEntry(place(id)),
  editWish:id=>openEntry(place(id),'wish',wished(id).id),
  pickPhotos:()=>$('#photo-input').click(),
  expandEntry:(id,b)=>{const extra=$('#extra-entry');extra.hidden=!extra.hidden;b.setAttribute('aria-expanded',String(!extra.hidden));if(!extra.hidden)extra.scrollIntoView({block:'nearest'})},
  todayCity:id=>lightToday(finder.hits[Number(id)]?.p),
  todaySaved:id=>lightToday(place(id)),
  adoptDay:day=>{if(isDay(day)&&validateDate(day)){entry.date=day;entry.dateType='day';entryDateUI();suggestPhotoDate()}},
  keepDay:()=>{$('#photo-days').hidden=true},
  dateType:id=>{const val=readDate();entry.date=validateDate(val)&&val?val:entry.date;entry.dateType=id;entryDateUI();suggestPhotoDate()},
  dateToday:()=>{entry.date=today();entryDateUI();suggestPhotoDate()},
  entryTag:t=>{entry.tags=entry.tags.includes(t)?entry.tags.filter(v=>v!==t):[...entry.tags,t];drawTags()},
  removePhoto:id=>{entry.photos=entry.photos.filter(x=>x!==id);entry.pending.delete(id);entry.photoDates.delete(id);drawPhotos();suggestPhotoDate()},
  firstPhoto:id=>{entry.photos=[id,...entry.photos.filter(x=>x!==id)];drawPhotos()},
  saveEntry,removeEntry,
  echo:id=>{
    dialog('写一条回声',`<div class="stack">${muted('此刻想起 '+shortName(place(id).name)+'，想对那时的自己说什么？回声不会增加到访次数。')}<textarea id="echo-note" placeholder="写下后来才想到的话…" rows="4" aria-label="回声内容"></textarea></div>`,mainButton('saveEcho','留下回声','chat',id));
    hasDraft=()=>!!$('#echo-note').value.trim();
  },
  saveEcho:async id=>{
    const text=$('#echo-note').value.trim();if(!text)throw new Error('请先写一句话');
    await change(d=>d.places.find(p=>p.id===id).echoes.push({id:uid('e'),text,date:today()}),'回声已保存');
  },
  dropEcho:async id=>{
    if(await ask('删除这条回声？','这不会影响任何到访。','删除',true))
      await change(d=>{const p=d.places.find(p=>p.id===ui.pid);p.echoes=p.echoes.filter(e=>e.id!==id)},'回声已删除');
  }
});
