'use strict';
// Every visit IS a frame. There is deliberately no second journal to migrate,
// keep in sync, or accidentally count as a user-supplied photograph.
const CityFilm=(()=>{
  let state=null;
  const photos=v=>v.photos.filter(id=>photoSrc(id));
  const ordered=()=>chronologicalRows(data.visits.filter(v=>v.date)).concat(data.visits.filter(v=>!v.date));
  const source=v=>Editions.cover(v)?'旅行照片':'预设插画';
  function caption(v,p){
    const memory=plainText(v)||momentCaption(bestMoment(v))||visitTags(v).map(tag=>'#'+tag).join(' ');
    const detail=keys([v.spot,memory]).join('  ·  ');
    return (detail||keys([p.country,p.province]).join('  ·  ')).replace(/\s+/g,' ').trim();
  }
  function preview(v){
    if(ui.theme!=='film')return '';
    return btn('cityFilm',`${Editions.still(v)}<span>${icon('film',16)}城市胶片</span><small>${source(v)} ${icon('next',14)}</small>`,'cf-preview',v.id);
  }
  function tile(v,active){
    const p=place(v.place),name=shortName(p.name),date=dateLabel(v.date,'number');
    const image=Editions.still(v);
    return btn('filmFrame',`<span class="cf-still">${image}</span><span class="cf-name">${h(name)}</span><time>${h(date)}</time>`,'cf-frame',v.id,
      `aria-current="${active}" aria-label="${h(name+'，'+date+'，'+source(v))}" title="${h(p.name+' · '+date)}"`);
  }
  // Use the same composition for the preview and for an explicitly saved PNG.
  // Keep a full-size photo in memory only while it is the active frame.
  function compose(canvas,w,H,v,image,cover){
    const p=place(v.place),g=canvas.getContext('2d');
    g.save();
    const scale=()=>g.setTransform(canvas.width/w,0,0,canvas.height/H,0,0);
    scale();
    g.clearRect(0,0,w,H);
    if(image){
      const z=Math.max(w/image.naturalWidth,H/image.naturalHeight)*cover.zoom;
      const iw=image.naturalWidth*z,ih=image.naturalHeight*z;
      g.fillStyle='#201b23';g.fillRect(0,0,w,H);
      g.imageSmoothingQuality='high';
      g.drawImage(image,(w-iw)*cover.x,(H-ih)*cover.y,iw,ih);
    }else{
      g.save();Panorama.paint(canvas,'film','lake',w,H,false,true,Panorama.profile(p,v.date));g.restore();
    }
    scale();
    const shade=g.createLinearGradient(0,0,0,H);
    shade.addColorStop(0,'rgba(22,14,26,.38)');
    shade.addColorStop(.24,'rgba(30,20,40,0)');
    shade.addColorStop(.50,'rgba(31,15,27,0)');
    shade.addColorStop(1,image?'rgba(20,12,23,.89)':'rgba(25,15,30,.76)');
    g.fillStyle=shade;g.fillRect(0,0,w,H);
    const halo=g.createRadialGradient(0,H,0,0,H,w*.78);
    halo.addColorStop(0,'rgba(27,14,29,.56)');halo.addColorStop(1,'rgba(31,13,27,0)');
    g.fillStyle=halo;g.fillRect(0,0,w,H);
    const size=Math.min(1,Math.max(.65,Math.min(w/645,H/372)));
    const margin=Math.round(Math.min(w*.061,42)),foot=H-Math.round(34*size);
    const type=getComputedStyle(document.documentElement);
    const serif=type.getPropertyValue('--serif').trim(),sans=type.getPropertyValue('--sans').trim();
    const fit=(text,max)=>{
      if(g.measureText(text).width<=max)return text;
      const a=Array.from(text);let lo=0,hi=a.length;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(g.measureText(a.slice(0,mid).join('')+'…').width<=max)lo=mid;
        else hi=mid;
      }
      return a.slice(0,lo).join('')+'…';
    };
    g.textBaseline='alphabetic';g.textAlign='left';
    g.shadowBlur=8;g.shadowColor='rgba(21,12,22,.42)';g.shadowOffsetY=1;
    const title=shortName(p.name);
    let font=52*size;
    g.font=font+'px '+serif;
    while(font>24&&g.measureText(title).width>w-margin*2){font--;g.font=font+'px '+serif}
    const name=fit(title,w-margin*2),length=g.measureText(name).width;
    const baseline=foot-36*size;
    g.fillStyle='#fff3da';g.fillText(name,margin,baseline);
    const en=cityEn(p).toUpperCase();
    if(en&&compact(en)!==compact(title)){
      g.font=Math.max(11,14*size)+'px Georgia,serif';
      g.letterSpacing='1.4px';
      if(g.measureText(en).width+length+2*margin+15<=w){
        g.fillStyle='#f8ddc4';g.fillText(en,margin+length+13,baseline-3);
      }
      g.letterSpacing='0px';
    }
    g.font='600 '+Math.max(12,15*size)+'px Georgia,"Microsoft YaHei",serif';
    g.letterSpacing='.8px';g.fillStyle='#ffcf91';
    const top=baseline-font-13*size;
    g.fillRect(margin,top-5,24*size,1.3);
    g.fillText(dateLabel(v.date,'number'),margin+24*size+9,top);
    g.letterSpacing='0px';
    g.font=Math.max(13,16*size)+'px '+sans;
    g.fillStyle='#ffeed8';g.fillText(fit(cap(caption(v,p),120),w-2*margin),margin,foot);
    g.restore();
  }
  function selectedCover(s){return s.edit?s.edit.pick:Editions.cover(s.rows[s.i])}
  function renderCanvas(s){
    if(s!==state||s.grid||s.loading)return;
    const canvas=$('#cf-hero'),w=canvas?.clientWidth,H=canvas?.clientHeight;
    if(!w||!H)return;
    const full=Math.min(5,Math.max(2,1440/w,window.devicePixelRatio||1));
    const ratio=s.edit?Math.min(2,full):full;
    const a=Math.round(w*ratio),b=Math.round(H*ratio);
    if(!s.edit||canvas.width!==a||canvas.height!==b){canvas.width=a;canvas.height=b}
    const v=s.rows[s.i],c=selectedCover(s);
    compose(canvas,w,H,v,s.image,c);
    canvas.dataset.visit=v.id;
    canvas.dataset.kind=s.image?'photo':'art';
    Seasons.motion($('#cf-life'),s.image||s.edit?null:Panorama.profile(place(v.place),v.date),false);
  }
  function requestPaint(s){
    if(s.frame)return;
    s.frame=requestAnimationFrame(()=>{s.frame=0;renderCanvas(s)});
  }
  async function draw(s){
    const canvas=$('#cf-hero');
    if(s!==state||s.grid||!canvas||!canvas.clientWidth)return;
    const rev=++s.rev,v=s.rows[s.i],c=selectedCover(s),id=c?.photo||'';
    const save=$('[data-act=filmSave]',modal);
    save.disabled=true;s.loading=true;
    const fromDevice=id&&s.edit?.extra?.id===id;
    let image=null;
    if(id){
      const src=fromDevice?s.edit.extra.src:photoSrc(id);
      try{image=s.imageId===id&&s.image?s.image:await Vault.decode(src)}catch{/* Keep the local art available. */}
    }
    if(state!==s||rev!==s.rev||s.grid)return;
    s.loading=false;s.image=image;s.imageId=image?id:'';
    renderCanvas(s);
    const p=place(v.place),label=image?'旅行照片':'预设插画',date=dateLabel(v.date,'number');
    const info=[p.name,date,label,caption(v,p)].join('，');
    canvas.setAttribute('aria-label',info);
    $('#cf-status').textContent=info;
    $('#cf-source').innerHTML=icon(image?'photo':'film',14)+label;
    if(s.edit)updateCover(s);
    if(id&&!image)toast('这张照片暂时打不开，可以换一张或使用预设。');
    save.disabled=false;
  }
  // Keep cover drafts in memory. The source photo, crop and per-visit choice
  // are committed together, once, only after an explicit confirmation.
  const centered=photo=>({photo,x:.5,y:.5,zoom:1});
  function dirty(s){
    const old=Editions.cover(s.rows[s.i]),pick=s.edit?.pick;
    return !!s.edit&&(old?.photo!==pick?.photo||old?.zoom!==pick?.zoom||old?.x!==pick?.x||old?.y!==pick?.y);
  }
  function updateCover(s){
    const f=s.edit;if(!f)return;
    const pick=f.pick,extra=pick&&pick.photo===f.extra?.id;
    const canMove=!!pick&&s.imageId===pick.photo&&!s.loading&&!f.reading&&!f.writing;
    $('#cf-hero').classList.toggle('cf-moving',canMove);
    $('#cf-hero').tabIndex=canMove?0:-1;
    $('#cf-adjust').hidden=!pick;
    const slider=$('#cf-zoom');
    slider.disabled=!canMove;
    if(pick){slider.value=String(pick.zoom);$('#cf-scale').textContent=Number(pick.zoom.toFixed(2))+'×'}
    const hint=$('#cf-hint');
    hint.textContent=f.reading?'正在读取照片…':extra?'确认后，照片会加入本次相册，到访日期不变。':
      pick?'只更换这次到访的封面，相册顺序不变。':Editions.cover(s.rows[s.i])?'恢复预设后，照片仍会保留在相册里。':'初次默认用预设插画。选照片可预览自己的胶片。';
    for(const b of $$('#cf-editor button',modal)){
      const act=b.dataset.act;
      b.disabled=f.writing||f.reading&&act!=='filmCancel';
      if(act==='filmOption')b.setAttribute('aria-pressed',String((pick?.photo||'')===b.dataset.id));
      if(act==='filmApply'){
        b.disabled||=s.loading||!dirty(s)||!!pick&&!canMove;
        b.textContent=f.writing?'保存中…':!dirty(s)?pick?'当前封面':'当前预设':pick?'设为封面':'使用预设';
      }
    }
  }
  function options(s){
    const f=s.edit,v=s.rows[s.i];
    const upload=btn('filmUpload',icon('photo',21)+'<span>上传照片</span>','cf-upload');
    const choice=(id,src,title)=>btn('filmOption',`<img alt="" src="${src}"><span>${h(title)}</span>${icon('check',15)}`,'cf-option',id,`aria-label="${h(title)}"`);
    const preset=choice('',Editions.stripImage(place(v.place),v.date),'预设插画');
    const extra=f.extra?choice(f.extra.id,f.extra.src,'新照片'):'';
    $('#cf-options').innerHTML=preset+upload+extra+photos(v).map((id,i)=>choice(id,photoSrc(id),'相册 '+(i+1))).join('');
    updateCover(s);
    const active=$('#cf-options [aria-pressed=true]');
    if(active)active.scrollIntoView({behavior:'instant',block:'nearest',inline:'nearest'});
  }
  function edit(){
    const s=state;
    if(!s||s.grid||s.edit)return;
    stop();
    const old=Editions.cover(s.rows[s.i]);
    s.edit={pick:old?{...old}:null,extra:null,writing:false,reading:false};
    hasDraft=()=>s===state&&!!s.edit&&(dirty(s)||s.edit.reading);
    $('#cf-view').classList.add('cf-editing');
    $('#cf-editor').hidden=false;
    $('#cf-brand').textContent='选择胶片封面';
    $('#cf-hero').setAttribute('aria-describedby','cf-drag');
    options(s);draw(s).catch(reportError);
    $('#cf-options [aria-pressed=true]')?.focus({preventScroll:true});
  }
  function pick(id){
    const s=state,f=s?.edit;if(!f||f.writing||f.reading)return;
    if(id&&f.pick?.photo===id)return;
    f.pick=id?centered(id):null;
    updateCover(s);draw(s).catch(reportError);
  }
  async function upload(e){
    const file=e.target.files[0],s=state,f=s?.edit;e.target.value='';
    if(!file||!f||f.writing||f.reading)return;
    f.reading=true;updateCover(s);
    try{
      const a=await imagePayload(file);
      if(s!==state||f!==s.edit)return;
      const v=s.rows[s.i],same=photos(v).find(id=>photoSrc(id)===a.src);
      f.extra=same?null:a;
      f.pick=centered(same||a.id);
      options(s);await draw(s);
    }catch{
      if(s===state&&s.edit===f)toast('未能读取照片。请试试本机的 JPG、PNG 或 WebP 图片。');
    }finally{
      if(s===state&&s.edit===f){f.reading=false;updateCover(s)}
    }
  }
  function leave(s){
    if(!s||!s.edit||s.edit.writing)return;
    s.edit=null;s.drag=null;hasDraft=null;
    $('#cf-editor').hidden=true;
    $('#cf-options').replaceChildren();
    $('#cf-view').classList.remove('cf-editing');
    $('#cf-brand').textContent='城市胶片';
    const hero=$('#cf-hero');hero.tabIndex=-1;
    hero.removeAttribute('aria-describedby');hero.classList.remove('cf-moving');
    show(s.i);
    $('[data-act=filmEdit]',modal).focus({preventScroll:true});
  }
  async function applyCover(){
    const s=state,f=s?.edit;
    if(!f||s.loading||f.reading||f.writing||!dirty(s))return;
    const id=s.rows[s.i].id,prepared=new Map(),d=structuredClone(data),v=d.visits.find(v=>v.id===id);
    if(!v)throw Error('这次到访已更新，请重新打开胶片。');
    if(f.pick){
      if(!s.image||s.imageId!==f.pick.photo)return;
      if(f.pick.photo===f.extra?.id){
        prepared.set(f.extra.id,f.extra.src);
        if(!v.photos.includes(f.extra.id))v.photos.push(f.extra.id);
      }
      v.filmCover={...f.pick};
    }else v.filmCover=null;
    f.writing=true;updateCover(s);
    try{await Vault.commit(d,prepared)}
    finally{f.writing=false;if(state===s&&s.edit===f)updateCover(s)}
    render();
    if(s!==state)return;
    s.rows=ordered();s.i=s.rows.findIndex(v=>v.id===id);
    $('#cf-grid').replaceChildren();s.terms=[];
    leave(s);
    const message=Vault.warning?'仅本页保存，请及时导出完整备份。':v.filmCover?'已设为本次封面':'已恢复预设插画';
    $('#cf-feedback').textContent=message;$('#cf-feedback').hidden=false;
    clearTimeout(s.feedback);
    s.feedback=setTimeout(()=>{if(state===s)$('#cf-feedback').hidden=true},Vault.warning?6000:2100);
  }
  function attachCrop(s,hero){
    $('#cf-upload').onchange=guard(upload);
    const zoom=$('#cf-zoom');
    zoom.addEventListener('input',()=>{
      if(!s.edit?.pick||s.edit.writing)return;
      s.edit.pick.zoom=+zoom.value;updateCover(s);requestPaint(s);
    });
    const bound=v=>Math.min(1,Math.max(0,v));
    hero.addEventListener('pointerdown',e=>{
      if(!hero.classList.contains('cf-moving')||!e.isPrimary||e.button!==0||!s.edit?.pick)return;
      const p=s.edit.pick,im=s.image,w=hero.clientWidth,h=hero.clientHeight;
      const scale=Math.max(w/im.naturalWidth,h/im.naturalHeight)*p.zoom;
      s.drag={id:e.pointerId,fromX:e.clientX,fromY:e.clientY,x:p.x,y:p.y,
        dx:im.naturalWidth*scale-w,dy:im.naturalHeight*scale-h};
      hero.setPointerCapture(e.pointerId);
      hero.focus({preventScroll:true});
    });
    hero.addEventListener('pointermove',e=>{
      const d=s.drag,p=s.edit?.pick;
      if(!d||!p||s.edit.writing||e.pointerId!==d.id)return;
      if(d.dx>1)p.x=bound(d.x-(e.clientX-d.fromX)/d.dx);
      if(d.dy>1)p.y=bound(d.y-(e.clientY-d.fromY)/d.dy);
      updateCover(s);requestPaint(s);
    });
    hero.addEventListener('lostpointercapture',()=>{s.drag=null});
    hero.addEventListener('keydown',e=>{
      if(!s.edit?.pick||s.edit.writing||!e.key.startsWith('Arrow'))return;
      const a=e.key.slice(5),p=s.edit.pick;
      e.preventDefault();
      p.x=bound(p.x+(a==='Left'?.04:a==='Right'?-.04:0));
      p.y=bound(p.y+(a==='Up'?.04:a==='Down'?-.04:0));
      updateCover(s);requestPaint(s);
    });
  }
  function homeCrop(){
    const s=state;if(!s?.edit?.pick||s.edit.writing)return;
    s.edit.pick=centered(s.edit.pick.photo);updateCover(s);requestPaint(s);
  }
  function player(){
    const s=state;if(!s)return;
    const toggle=$('[data-act=filmToggle]',modal);
    toggle.innerHTML=icon(s.timer?'pause':'play',18);
    toggle.title=toggle.ariaLabel=s.timer?'暂停':'播放胶片';
    toggle.setAttribute('aria-pressed',String(!!s.timer));
    toggle.disabled=s.rows.length<=1;
  }
  function stop(){
    if(!state)return;
    clearInterval(state.timer);state.timer=0;player();
  }
  function toggle(){
    const s=state;if(!s||s.grid||s.rows.length<2)return;
    if(s.timer)return stop();
    if(s.i===s.rows.length-1)show(0);
    s.timer=setInterval(()=>{
      if(state!==s||!modal.open){clearInterval(s.timer);return}
      show(s.i+1,true);
      if(s.i===s.rows.length-1)stop();
    },3200);
    player();
  }
  function show(i,auto=false){
    const s=state;
    if(!s||s.edit||i<0||i>=s.rows.length)return;
    if(!auto)stop();
    const focus=document.activeElement?.closest('#cf-reel,#cf-grid');
    s.grid=false;s.i=i;$('#cf-feedback').hidden=true;
    $('#cf-album').hidden=true;
    $('#cf-view').hidden=false;
    const start=Math.max(0,Math.min(i-2,s.rows.length-5));
    const slice=s.rows.slice(start,start+5);
    const reel=$('#cf-reel');
    reel.style.setProperty('--frames',slice.length);
    reel.innerHTML=slice.map(v=>tile(v,s.rows[i].id===v.id)).join('');
    $('#cf-order').textContent=pad(i+1)+' / '+pad(s.rows.length);
    $('[data-act=filmPrev]',modal).disabled=!i;
    $('[data-act=filmNext]',modal).disabled=i===s.rows.length-1;
    if(focus)$('[aria-current=true]',reel)?.focus({preventScroll:true});
    $('.dialog-scroll',modal).scrollTop=0;
    draw(s).catch(reportError);
  }
  function grid(){
    const s=state;if(!s)return;
    stop();s.grid=true;s.rev++;
    $('#cf-view').hidden=true;
    $('#cf-album').hidden=false;
    $('#cf-query').value='';
    $('#cf-grid').innerHTML=s.rows.map((v,i)=>tile(v,i===s.i)).join('');
    $('#cf-count').textContent=placesFor(s.rows).length+' 城 · '+s.rows.length+' 帧';
    $('#cf-grid').scrollTop=0;
    $('#cf-empty').hidden=true;
    $('[data-act=filmBack]',modal).focus({preventScroll:true});
  }
  function find(e){
    const s=state;if(!s||!s.grid)return;
    const q=compact(e.target.value);
    let count=0,cities=new Set();
    for(const [i,button] of $$('#cf-grid .cf-frame').entries()){
      const v=s.rows[i],p=place(v.place);
      const key=s.terms[i]??=compact([p.name,cityEn(p),p.province,p.country,v.date,dateLabel(v.date),v.spot,v.text,caption(v,p)].join(' '));
      button.hidden=!!q&&!key.includes(q);
      if(!button.hidden){count++;cities.add(v.place)}
    }
    $('#cf-empty').hidden=!!count;
    $('#cf-count').textContent=cities.size+' 城 · '+count+' 帧';
    $('#cf-grid').scrollTop=0;
  }
  function keyboard(e){
    if(!state||state.edit||state.grid||!modal.open||box.open||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
    const delta=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
    if(delta){e.preventDefault();show(state.i+delta)}
  }
  function visibility(){if(document.hidden)stop()}
  function dispose(){
    if(!state)return;
    clearInterval(state.timer);clearTimeout(state.feedback);cancelAnimationFrame(state.frame);state.ro?.disconnect();
    document.removeEventListener('visibilitychange',visibility);
    document.removeEventListener('keydown',keyboard);
    state=null;
  }
  function open(id){
    const rows=ordered();
    if(!rows.length)return toast('先点亮一座城市，就有第一帧胶片了。');
    const i=rows.findIndex(v=>v.id===id);
    dispose();
    const s=state={rows,i:-1,terms:[],rev:0,grid:false,timer:0,edit:null,frame:0};
    const body=`<div id="cf-view">
      <div class="cf-stage">
        <canvas id="cf-hero" role="img"></canvas><div id="cf-life" aria-hidden="true"></div>
        <div class="cf-top"><span>${icon('stars',18)}<b id="cf-brand">城市胶片</b></span>
          ${btn('filmGrid',icon('list',16)+'全部 '+rows.length+' 帧','cf-chip')}
        </div>
        <div class="cf-credit"><span id="cf-source"></span>${btn('filmEdit',icon('photo',15)+'选封面','cf-chip')}</div>
        <span id="cf-feedback" role="status" hidden></span>
      </div>
      <div id="cf-status" class="cf-sr" aria-live="polite" aria-atomic="true"></div>
      <div class="cf-track"><div id="cf-reel" role="group" aria-label="附近的胶片"></div></div>
      <footer class="cf-tools">
        <div class="cf-side"><span id="cf-order"></span>${btn('filmRead',icon('book',16)+'看手账','cf-read')}</div>
        <div class="cf-controls">${ib('filmPrev','back','上一帧')}${ib('filmToggle','play','播放胶片','','cf-play')}${ib('filmNext','next','下一帧')}</div>
        ${btn('filmSave',icon('download',17)+'<span>保存胶片</span>','cf-save','','title="保存当前帧为 PNG 图片" aria-label="保存胶片"')}
      </footer>
      <section id="cf-editor" hidden aria-label="选择胶片封面">
        <input id="cf-upload" type="file" accept="image/*" hidden>
        <div id="cf-options" role="group" aria-label="选择预设、上传照片或从这次的相册挑选"></div>
        <div id="cf-adjust" hidden>
          <span id="cf-drag">拖动画面调整取景</span>
          <input id="cf-zoom" type="range" min="1" max="3" step="0.01" value="1" aria-label="放大照片">
          <output id="cf-scale" for="cf-zoom">1×</output>${btn('filmReset','复位','cf-reset')}
        </div>
        <footer class="cf-confirm">
          <span id="cf-hint"></span>
          ${btn('filmCancel','取消','cf-cancel')}${btn('filmApply','设为封面','cf-apply')}
        </footer>
      </section>
    </div>
    <section id="cf-album" hidden>
      <div class="cf-gallery-title">${btn('filmBack',icon('back',17)+'返回','cf-chip')}<h3>全部胶片</h3></div>
      <div class="cf-search"><label>${icon('search',17)}<input type="search" id="cf-query" placeholder="搜索城市、日期或手记" aria-label="搜索城市、日期或手记" autocomplete="off"></label><span id="cf-count" aria-live="polite"></span></div>
      <div id="cf-grid"></div><p id="cf-empty" hidden>没找到这帧胶片，换个关键词试试。</p>
    </section>`;
    dialog('城市胶片',body,'','city-film-dialog',dispose);
    const hero=$('#cf-hero');
    attachCrop(s,hero);
    let start=null;
    hero.addEventListener('touchstart',e=>{start=!s.edit&&e.touches.length===1?e.touches[0]:null},{passive:true});
    hero.addEventListener('touchend',e=>{
      if(!start||state!==s||s.edit)return;
      const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
      if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.35)show(s.i+(dx<0?1:-1));
      start=null;
    },{passive:true});
    $('#cf-query').addEventListener('input',find);
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('keydown',keyboard);
    show(i<0?rows.length-1:i);
    let size=hero.clientWidth+'x'+hero.clientHeight;
    s.ro=new ResizeObserver(()=>{
      const key=hero.clientWidth+'x'+hero.clientHeight;
      if(s!==state||s.grid||key===size)return;
      size=key;draw(s).catch(reportError);
    });
    s.ro.observe(hero);
  }
  async function save(){
    const s=state;if(!s||s.grid)return;
    stop();
    const v=s.rows[s.i],hero=$('#cf-hero');
    if(hero.dataset.visit!==v.id)return;
    const type=hero.dataset.kind==='photo'?'照片':'插画';
    const name=shortName(place(v.place).name).replace(/[\\/:*?"<>|\x00-\x1F]/g,'-');
    const blob=await new Promise(resolve=>hero.toBlob(resolve,'image/png'));
    if(!blob)throw Error('图片生成失败，请重试。');
    saveBlob(blob,`城市胶片-${cap(name,32)}-${v.date||'日期待补'}-${type}.png`);
  }
  Object.assign(actions,{
    cityFilm:open,filmGrid:grid,filmToggle:toggle,filmSave:save,
    filmBack:()=>{show(state.i);$('[data-act=filmGrid]',modal).focus({preventScroll:true})},
    filmFrame:id=>show(state.rows.findIndex(v=>v.id===id)),
    filmPrev:()=>show(state.i-1),filmNext:()=>show(state.i+1),
    filmEdit:edit,filmOption:pick,filmCancel:()=>leave(state),filmReset:homeCrop,
    filmUpload:()=>$('#cf-upload').click(),filmApply:()=>{applyCover().catch(reportError)},
    filmRead:()=>{
      const id=state.rows[state.i].id;
      dispose();dismiss(false);openVisit(id);
    }
  });
  return {preview,ordered,get saving(){return !!state?.edit?.writing}};
})();
