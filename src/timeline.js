'use strict';
// A bounded, read-only projection over the journal. Keep a single layout for
// the entire range, revealing only the visited prefix, including repeat visits.
const Rewind=(()=>{
  const stage=$('#time-stage');
  let run=null,timer=0,layoutFrame=0,sliderFrame=0,observe=null;
  const dated=rows=>rows.filter(v=>v.date);
  const current=()=>run?.rows[run.index];
  const isTrip=()=>!!run?.scope.startsWith('trip:');
  function choices(){
    const out=new Map();
    function add(id,name,group,rows,trip=false){
      const vs=trip?rows:chronologicalRows(dated(rows));
      if(vs.length)out.set(id,{id,name,group,rows:vs,missing:rows.length-vs.length});
    }
    add('all','全部足迹','',data.visits);
    for(const [kind,label] of [['year','按年份'],['stage','人生阶段'],['companion','旅行伙伴']]){
      for(const [id,name] of collectionItems(kind))add(kind+':'+id,name,label,collectionRows(kind,id));
    }
    for(const t of data.trips)add('trip:'+t.id,t.name,'已确认的旅程',orderVisits(t.stops),true);
    return out;
  }
  function launcher(){
    if(WriteQueue.active||ui.tab==='profile')return '';
    let scope='all';
    if(ui.tab==='trips'&&ui.tripId){
      if(findTrip(ui.tripId)?.draft)return '';
      scope='trip:'+ui.tripId;
    }else if(ui.tab==='year'){
      if(!dated(timeRows()).length)return '';
      if(ui.lens==='year')scope='year:'+ui.year;
      else if(ui.lensId)scope=ui.lens+':'+ui.lensId;
    }else if(ui.tab==='map'&&ui.mapYear)scope='year:'+ui.mapYear;
    else if(ui.filter==='wishes'||ui.tag)return '';
    if(!data.visits.some(v=>v.date)&&scope==='all')return '';
    return btn('rewind',icon('play',15)+'<span>时光拖杆</span>','time-open',scope,'aria-label="打开时光拖杆"');
  }
  const yearLink=(y,n)=>btn('rewind',icon('play',16)+'<span>时光拖杆</span><small>'+n+' 次到访</small>'+icon('next',14),'time-jump','year:'+y);
  function selectOptions(list){
    const groups=keys(Array.from(list.values()).map(o=>o.group));
    return [...list.values()].filter(t=>!t.group).map(t=>option(t.id,t.name,run.scope)).join('')+
      groups.map(g=>`<optgroup label="${h(g)}">${[...list.values()].filter(t=>t.group===g).map(t=>option(t.id,t.name,run.scope)).join('')}</optgroup>`).join('');
  }
  const stageButton=(act,symbol,name)=>ib(act,symbol,name,'','time-key');
  function prepare(){
    stage.innerHTML=`<header id="time-head">
      <div class="time-heading">${icon('stars',28)}<h2>时光拖杆</h2></div>
      <label class="time-scope">${icon('calendar',16)}
        <select id="time-scope" aria-label="选择回放范围">${selectOptions(run.choices)}</select>${icon('down',14)}
      </label>
      <div id="time-stats"></div>
      <label class="time-edition" title="切换主题">${icon('layers',18)}<span>${Editions.names[ui.theme]}</span>
        <select id="time-theme" aria-label="切换主题">${Object.entries(Editions.names).map(([k,n])=>option(k,n,ui.theme)).join('')}</select>
      </label>
      ${btn('timeClose',icon('close',18)+'<span>退出</span>','time-close','','aria-label="退出时光拖杆"')}
    </header>
    <div id="time-foot">
      <div class="time-main">
        <div class="time-now" aria-live="polite" aria-atomic="true"></div>
        <div id="time-film" role="group" aria-label="相邻到访"></div>
        <div id="time-line">
          <div class="time-buttons">
            ${stageButton('timePrev','back','上一站')}
            ${btn('timePlay','','time-play')}
            ${stageButton('timeNext','next','下一站')}
          </div>
          <div class="time-track">
            <input type="range" id="time-slider" min="0" max="1" step="1" value="1" aria-label="按到访时间逐站点亮">
            <div class="time-bounds" aria-hidden="true"><span></span><span></span></div>
          </div>
          <output id="time-index" for="time-slider"></output>
          ${btn('timeSpeed','1×','time-speed','','aria-label="播放速度，当前 1 倍"')}
        </div>
      </div>
    </div>`;
    $('#time-scope').onchange=e=>choose(e.target.value);
    $('#time-theme').onchange=e=>{
      pause();Editions.choose(e.target.value);
      $('.time-edition span').textContent=Editions.names[ui.theme];
      run.strip='';
      applyLook();
    };
    const slider=$('#time-slider');
    slider.onpointerdown=()=>pause();
    slider.oninput=()=>{
      pause();
      const value=slider.valueAsNumber;
      cancelAnimationFrame(sliderFrame);
      sliderFrame=requestAnimationFrame(()=>{
        sliderFrame=0;
        if(run)step(value,false);
      });
    };
    slider.onchange=()=>{
      cancelAnimationFrame(sliderFrame);sliderFrame=0;
      if(run&&run.index!==slider.valueAsNumber)step(slider.valueAsNumber);
    };
    for(const s of [$('#time-scope'),$('#time-theme')])s.addEventListener('pointerdown',pause);
  }
  function choose(id){
    pause();cancelAnimationFrame(sliderFrame);sliderFrame=0;
    const entry=run.choices.get(id)||run.choices.values().next().value;
    run.scope=entry.id;run.rows=entry.rows;run.missing=entry.missing;
    run.index=run.rows.length-1;run.points=placesFor(run.rows);
    run.fresh=true;run.strip='';
    $('#time-scope').value=run.scope;
    const slider=$('#time-slider');
    slider.max=String(Math.max(1,run.index));slider.disabled=run.index===0;
    $('#time-line .time-speed').disabled=slider.disabled;
    const ends=$$('.time-bounds span');
    const one=run.rows[0],two=run.rows.at(-1);
    ends[0].textContent=dateLabel(one.date,'number');
    ends[1].textContent=run.rows.length>1?dateLabel(two.date,'number'):'';
    refresh(true);
  }
  function open(id='all'){
    if(run||WriteQueue.active||ui.picking)return;
    const list=choices();
    if(!list.size){toast('先为一段足迹补上日期，或确认一段旅程');return}
    dismiss(false);$('#messages').replaceChildren();
    const start=list.has(id)?id:list.keys().next().value;
    run={scope:start,choices:list,rows:[],seen:new Map(),speed:1,index:0,up:document.body.classList.contains('sheet-up'),
      scroll:$('#panel').scrollTop,tab:ui.tab,returnFocus:document.activeElement?.dataset.act||'rewind'};
    sheet(false);document.body.classList.add('rewinding');stage.hidden=false;
    StarMap.playbackLock(true);
    prepare();choose(start);
    observe=new ResizeObserver(()=>{
      cancelAnimationFrame(layoutFrame);
      layoutFrame=requestAnimationFrame(()=>{if(run)refresh(true)});
    });
    observe.observe($('#time-head'));observe.observe($('#time-foot'));
    $('#time-slider:not(:disabled)')?.focus({preventScroll:true});
    if(run.rows.length===1)$('[data-act="timeClose"]').focus({preventScroll:true});
  }
  function close(read=false){
    if(!run)return;
    pause();observe?.disconnect();observe=null;
    cancelAnimationFrame(layoutFrame);cancelAnimationFrame(sliderFrame);layoutFrame=sliderFrame=0;
    const id=current()?.id,prev=run;
    run=null;stage.hidden=true;stage.replaceChildren();
    document.body.classList.remove('rewinding');
    $('#sky').style.removeProperty('--time-foot');
    StarMap.playbackLock(false);sheet(prev.up);
    StarMap.redrawSky();
    if(read&&visit(id)){
      setCity(visit(id).place);ui.focusVisit=id;
      render({fit:true,scroll:true});StarMap.reveal(ui.pid);return;
    }
    render({fit:true});$('#panel').scrollTop=prev.scroll;
    const target=$$('[data-act="rewind"]').find(b=>b.dataset.id===prev.scope&&b.offsetWidth)||$('#time-entry button')||$('#mast .brand');
    target?.focus({preventScroll:true});
  }
  function buttons(){
    if(!run)return;
    const last=run.index===run.rows.length-1,solo=run.rows.length===1;
    $('[data-act="timePrev"]').disabled=!run.index;
    $('[data-act="timeNext"]').disabled=last;
    const play=$('[data-act="timePlay"]');
    play.disabled=solo;
    const state=timer?'暂停':last&&!run.fresh?'重播':run.index&&!run.fresh?'继续':'播放';
    play.innerHTML=icon(timer?'pause':state==='重播'?'undo':'play',17)+'<span>'+state+'</span>';
    play.setAttribute('aria-label',timer?'暂停':last?'从头播放':state);
  }
  function strip(){
    const reel=$('#time-film'),use=ui.theme==='film';
    reel.hidden=!use;
    if(!use){reel.replaceChildren();return}
    const start=Math.min(Math.max(0,run.index-2),Math.max(0,run.rows.length-5));
    const key=run.scope+'/'+start;
    if(key!==run.strip){
      run.strip=key;
      const slice=run.rows.slice(start,start+5);
      reel.style.setProperty('--frames',String(slice.length));
      reel.innerHTML=slice.map((v,j)=>{
        const title=shortName(place(v.place).name);
        return btn('timeFrame',Editions.still(v)+`<span>${h(cap(title,6))}</span>`,'reel-frame',String(j+start),
          `aria-label="第 ${j+start+1} 站，${h(title)} · ${h(dateLabel(v.date,'number'))}"`);
      }).join('');
    }
    for(const b of $$('button',reel))b.setAttribute('aria-pressed',String(+b.dataset.id===run.index));
  }
  function refresh(fit=false,pulse=false){
    if(!run||!current())return;
    const v=current(),p=place(v.place),n=run.rows.length,idx=run.index;
    run.shown=run.rows.slice(0,idx+1);
    run.seen=new Map();
    for(const row of run.shown){
      if(!run.seen.has(row.place))run.seen.set(row.place,[]);
      run.seen.get(row.place).push(row);
    }
    const times=run.seen.get(v.place).length;
    const phrase=times>1?'重游 · 第 '+times+' 次':isTrip()?'第 '+(idx+1)+' 站':run.scope==='all'?'初次点亮':'首次出现';
    const note=[plainText(v),v.spot,momentCaption(bestMoment(v)),visitTags(v).map(t=>'#'+t).join('  ')].find(Boolean)||'';
    const slider=$('#time-slider'),date=dateLabel(v.date,'number'),name=shortName(p.name);
    slider.value=String(idx);
    slider.style.setProperty('--progress',(n===1?100:100*idx/(n-1))+'%');
    slider.setAttribute('aria-valuetext',date+' · '+name+' · '+(idx+1)+' / '+n);
    $('#time-index').textContent=pad(idx+1)+' / '+pad(n);
    $('#time-stats').innerHTML=`<span>${run.seen.size} 城 · ${idx+1} 次到访</span>${run.missing?'<small>'+run.missing+' 次日期待补</small>':''}`;
    const hint=isTrip()?'按确认顺序':!isDay(v.date)?'约略日期':run.rows[idx-1]?.date===v.date||run.rows[idx+1]?.date===v.date?'同日多站':'';
    $('.time-now').innerHTML=`<div class="time-place"><time>${h(date)}</time><small>${phrase}${hint?' · '+hint:''}</small></div>
      <div class="time-name">${btn('timeRead','<strong>'+h(name)+'</strong>'+icon('next',19),'','',`aria-label="打开${h(name)}这次到访的手账"`)}<span>${h(cityEn(p))}</span></div>
      <p>${h(note||regionName(p.country,p.province))}</p>`;
    buttons();strip();
    const foot=Math.ceil($('#time-foot').getBoundingClientRect().height);
    if(run.foot!==foot){
      fit=true;run.foot=foot;$('#sky').style.setProperty('--time-foot',foot+'px');
    }
    Scenery.apply(p,v);
    if(fit)StarMap.redrawSky();
    // All positions are computed against the final scene. Only past stops are interactive.
    StarMap.set(run.points,p.id,isTrip()?run.shown.map(row=>row.place):[],fit);
    if(pulse&&ui.motion&&!reduceMotion())StarMap.pulse(p.id);
  }
  function step(n,pulse=true){
    if(!run||!Number.isInteger(n))return;
    run.index=Math.min(run.rows.length-1,Math.max(n,0));run.fresh=false;
    refresh(false,pulse);
  }
  function pause(){
    if(timer)clearTimeout(timer);
    timer=0;buttons();
  }
  function tick(){
    if(!run||document.hidden){pause();return}
    if(run.index===run.rows.length-1){pause();return}
    step(run.index+1);
    if(run.index===run.rows.length-1)pause();else schedule();
  }
  function schedule(){
    timer=setTimeout(tick,Math.round(1500/run.speed));
    buttons();
  }
  function toggle(){
    if(!run||run.rows.length<2)return;
    if(timer){pause();return}
    if(run.index===run.rows.length-1)step(0);
    schedule();
  }
  function speed(){
    const rates=[.5,1,1.5,2];
    run.speed=rates[(rates.indexOf(run.speed)+1)%rates.length];
    const b=$('[data-act="timeSpeed"]');
    b.textContent=run.speed+'×';b.setAttribute('aria-label','播放速度，当前 '+run.speed+' 倍');
    if(timer){pause();schedule()}
  }
  function jump(n){pause();step(n)}
  function select(pid){
    const hits=run.seen.get(pid);
    if(!hits?.length)return;
    const index=hits.findIndex(v=>v.id===current().id);
    const v=hits[index>0?index-1:hits.length-1];
    jump(run.rows.indexOf(v));
  }
  function keyboard(e){
    if(e.key==='Escape'){e.preventDefault();close();return}
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('select'))return;
    if(e.key===' '&&!e.target.closest('button')){e.preventDefault();toggle();return}
    if(e.target.closest('input'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();jump(run.index+(e.key==='ArrowRight'?1:-1));
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&run)pause()});
  window.addEventListener('pagehide',()=>{if(run)pause()});
  Object.assign(actions,{
    rewind:open,timeClose:()=>close(),timeRead:()=>close(true),
    timePlay:toggle,timePrev:()=>jump(run.index-1),timeNext:()=>jump(run.index+1),timeFrame:id=>jump(+id),timeSpeed:speed
  });
  function future(id){
    if(!run||!isTrip())return;
    const index=run.rows.findIndex((v,i)=>i>run.index&&v.place===id);
    if(index>=0)jump(index);
  }
  return {launcher,yearLink,keyboard,refresh,select,future,rowsAt:id=>run?.seen.get(id)||[],
    get ahead(){return run&&isTrip()&&run.points.length===run.rows.length?run.points.slice(run.index+1):[]},
    get active(){return !!run},get isTrip(){return isTrip()},get shown(){return run?.shown||[]}};
})();
