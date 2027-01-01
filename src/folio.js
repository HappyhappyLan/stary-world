'use strict';
// Self-contained reader. Playback only moves an index. The optional example
// has no connection to a journal, its storage, the photo library or the network.
const DayFolio=(()=>{
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const shapes={
    play:'M7 4l13 8-13 8Z',pause:'M8 5v14m8-14v14',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
    pencil:'M4 16L16 4a3 3 0 0 1 4 4L8 20l-5 1Zm10-10 4 4',
    plus:'M12 4v16M4 12h16',star:'M9 3Q10 12 18 13Q10 14 9 22Q8 14 1 13Q8 12 9 3M18 1Q18 5 22 6Q18 6 18 11Q17 6 13 6Q17 5 18 1',
    pin:'M12 22Q4 14 4 10a8 8 0 0 1 16 0q0 4-8 12Zm0-15a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
    open:'M4 4h6M4 4v6M20 4h-6M20 4v6M4 20h6M4 20v-6M20 20h-6M20 20v-6',
    book:'M12 5Q8 2 3 4v15q5-2 9 1 4-3 9-1V4Q16 2 12 5v15',
    check:'m4 12 5 5L20 6',clock:'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2',
    page:'M5 16v4h14v-4M12 3v12m-5-5 5 5 5-5',
    loop:'M3 4v6h6M4 9a8.5 8.5 0 1 1 0 7'
  };
  const icon=(name,w=16)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="${name==='star'||name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[name]}"/></svg>`;
  const button=(act,label,body,cls='')=>`<button type="button" data-folio="${act}" aria-label="${escape(label)}" class="${cls}">${body}</button>`;
  const short=(s,n)=>Array.from(s||'').length<=n?s:Array.from(s).slice(0,n).join('')+'…';
  function mount(root,opts){
    const q=s=>root.querySelector(s);
    const sample=opts.sample;
    let frames=opts.frames.slice(),cursor=Math.max(0,Math.min(opts.start||0,frames.length-1)),running=false,loop=0,editing=false,closed=false,more=false;
    const selected=()=>frames[cursor];
    const save=()=>{if(sample)sample.save(selected().key)};
    const painted=()=>opts.motion!==false&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
    root.classList.add('sw-day');
    root.innerHTML=`<section class="sf-hero" aria-label="精选瞬间">
      <div class="sf-art" aria-hidden="true"></div><div class="sf-shadow"></div>
      <div class="sf-name">${icon('star',22)}<span>Stary World</span><b>${escape(opts.title)}</b>${sample?'<em>示例</em>':''}</div>
      <div class="sf-caption"><div class="sf-where"></div><h2></h2><div class="sf-sentence"></div></div>
      <div class="sf-open"></div>
    </section>
    <div class="sf-paper">
      <div class="sf-row">
        <div class="sf-heading"><strong>${escape(opts.day)}</strong><span class="sf-count"></span></div>
        <div class="sf-controls">
          ${button('prev','上一个瞬间',icon('prev'),'sf-step')}
          ${button('play','回放这一天',icon('play')+'回放','sf-play')}
          ${button('next','下一个瞬间',icon('next'),'sf-step')}
        </div>
      </div>
      <div class="sf-film" aria-label="沿途瞬间"></div>
      <div class="sf-actions"></div>
      <div class="sf-bottom"></div>
      <div class="sf-live" role="status" aria-live="polite"></div>
    </div>`;
    function playerText(){
      const b=q('[data-folio="play"]');
      let title=running?'暂停':cursor===frames.length-1?'重播':'回放';
      b.innerHTML=icon(running?'pause':title==='重播'?'loop':'play',14)+title;
      b.setAttribute('aria-label',running?'暂停回放':title==='重播'?'从头回放':'开始回放');
      b.setAttribute('aria-pressed',String(running));
      root.classList.toggle('sf-playing',running);
    }
    function pause(){
      clearTimeout(loop);running=false;if(!closed)playerText();
    }
    function advance(){
      clearTimeout(loop);
      if(!running||closed)return;
      loop=setTimeout(()=>{
        if(cursor===frames.length-1){pause();return}
        cursor++;paint();advance();
      },Math.min(9600,3300+Array.from(selected().text||'').length*72));
    }
    function go(n,remember=true){
      pause();more=false;
      cursor=(n+frames.length)%frames.length;paint();
      if(remember)save();
    }
    function play(){
      if(running){pause();return}
      if(frames.length<2)return;
      if(cursor===frames.length-1)cursor=0;
      more=false;running=true;paint();advance();
    }
    function hero(){
      const f=selected(),art=q('.sf-art');
      const photo=!!f.src;
      const kind=f.kind||'lake';
      const img=document.createElement('img');
      img.alt='';img.className='sf-image';img.src=f.src||DayArt.scene(kind,!!f.shore);
      const scene=document.createElement('div');scene.className='sf-scene';
      if(photo){
        const blur=img.cloneNode();blur.className='sf-blur';scene.appendChild(blur);
      }
      scene.appendChild(img);
      if(f.shore&&!photo){
        const shore=document.createElement('img');shore.className='sf-shore';shore.alt='';shore.src=f.shore;scene.appendChild(shore);
      }
      if(!photo&&kind==='lake'){
        for(let j=0;j<12;j++){
          const point=document.createElement('i');
          point.style.cssText='left:'+(8+(j*67)%88)+'%;top:'+(5+(j*23)%40)+'%;animation-delay:-'+(j*.54)+'s';
          scene.appendChild(point);
        }
      }
      root.classList.toggle('sf-motion',painted());
      root.classList.toggle('sf-photo',photo);
      art.replaceChildren(scene);
      const city=f.city||'';
      const where=[opts.showDates?f.day:'',f.time,f.title&&city!==f.title?city:''].filter(Boolean).join('   ·   ');
      q('.sf-where').textContent=where||opts.sub||'沿途记忆';
      q('.sf-caption h2').textContent=short(f.title||city,20);
      const note=f.text||'';
      const long=Array.from(note).length>42;
      q('.sf-sentence').innerHTML=`<span>${escape(note?short(note,42):'')}</span>${long?button('read','查看全文','全文','sf-inline'):''}${sample?button('write','改写这句示例',icon('pencil',14),'sf-pencil'):''}`;
      q('.sf-open').innerHTML=photo&&opts.onPhoto?button('photo','查看完整照片',icon('open',18),'sf-zoom'):
        `<small>${sample?'示例插画':'风景插画'}</small>`;
      if(painted()){
        q('.sf-caption').animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:380,easing:'ease-out'});
      }
    }
    function film(){
      const shown=Math.min(4,frames.length);
      const start=Math.min(Math.max(0,cursor-1),frames.length-shown);
      const host=q('.sf-film');
      host.style.setProperty('--sf-slots',shown);
      host.hidden=frames.length===1;
      const items=frames.slice(start,start+shown);
      host.innerHTML=items.map((f,i)=>{
        const n=start+i;
        const name=f.title&&f.title!==f.city?f.city+' · '+f.title:f.city;
        return `<button class="sf-slide" type="button" data-folio="jump" data-n="${n}" aria-pressed="${n===cursor}" aria-label="第 ${n+1} 页，${escape(name)} ${escape(f.time||'')}">
          <span class="sf-thumb"><img alt="">${f.shore&&!f.src?'<img class="sf-tiny-shore" alt="">':''}<b>${escape(f.time||f.day||'第 '+(n+1)+' 页')}</b>${n===cursor?icon('star',14):''}</span>
          <span class="sf-label">${f.title&&f.title!==f.city?`<span>${escape(f.city)}</span><span class="sf-divider"> · </span>${escape(short(f.title,24))}`:escape(short(name,26))}</span>
        </button>`;
      }).join('');
      host.querySelectorAll('.sf-slide').forEach((el,i)=>{
        const f=items[i];
        el.querySelector('img').src=f.src||DayArt.scene(f.kind||'lake',!!f.shore);
        const shore=el.querySelector('.sf-tiny-shore');if(shore)shore.src=f.shore;
      });
    }
    function details(){
      const f=selected();
      const row=q('.sf-actions');
      row.hidden=!!sample&&!more;
      row.innerHTML=more?`<div class="sf-full"><b>${escape(f.title)}</b><p>${escape(f.text)}</p>${button('read','收起全文','收起','sf-light')}</div>`:sample?'':`
        <span class="sf-index">${cursor+1} / ${frames.length}</span>
        ${opts.onPrint?button('print','保存手账长图',icon('page')+'<span>存长图</span>','sf-light sf-print'):''}
        ${button('visit','打开城市手账',icon('book')+'城市手账','sf-light')}
        ${f.moment?button('edit','编辑这个瞬间',icon('pencil')+'编辑瞬间','sf-light'):''}
        ${button('add','记一个瞬间',icon('plus')+'记瞬间','sf-cta')}`;
      if(!sample)return;
      const panel=q('.sf-bottom');
      if(editing){
        panel.innerHTML=`<div class="sf-note-edit"><label>改写这句示例<input type="text" maxlength="40" placeholder="记住当时的一个细节" value="${escape(f.text)}"></label>
          ${button('cancel','取消改写','取消','sf-light')}${button('keep','保存示例','记下','sf-cta')}</div>`;
        q('.sf-note-edit input').focus();
        return;
      }
      const pending=sample.state.pending;
      const thumbnail='<span class="sf-small-image"><img alt="茶盏插画"></span>';
      const who=pending==='hz'?'杭州':'嘉兴';
      if(!pending){
        panel.innerHTML=`<div class="sf-sort">${thumbnail}<div class="sf-copy"><small>15:32　·　照片无定位</small><strong>这杯茶是在哪儿喝的？</strong></div>
          <div class="sf-answer">${button('jx','归入嘉兴','嘉兴','sf-city')}${button('hz','归入杭州','杭州','sf-city')}${button('later','留待以后整理','稍后','sf-light')}</div></div>`;
      }else if(pending==='later'){
        panel.innerHTML=`<div class="sf-sort">${thumbnail}<div class="sf-copy"><small>待整理 · 1 张</small><strong>照片已暂存</strong></div>${button('undo','继续整理照片','继续整理','sf-city')}</div>`;
      }else{
        panel.innerHTML=`<div class="sf-sort">${thumbnail}<div class="sf-copy"><small>15:32　·　到访次数不变</small><strong>已收进${who}的手账</strong></div>
          <div class="sf-answer">${button('write','改写当前示例','写一句','sf-city')}${button('undo','撤销照片归属','撤销','sf-light')}</div></div>`;
      }
      q('.sf-small-image img').src=DayArt.scene('tea');
    }
    function paint(){
      const focus=root.contains(document.activeElement)?document.activeElement?.dataset?.folio:'';
      const f=selected();
      q('.sf-count').textContent=sample?'2 次到访 · '+frames.length+' 个瞬间':opts.caption;
      q('.sf-controls').hidden=frames.length===1;
      hero();film();playerText();details();
      q('.sf-live').textContent=(cursor+1)+' / '+frames.length+'  '+[f.city,f.time,f.title,f.text].filter(Boolean).join(' ');
      if(focus==='jump'&&!running)q('.sf-slide[aria-pressed=true]')?.focus({preventScroll:true});
    }
    function assign(value){
      const active=selected().key;
      sample.state.pending=value;
      frames=sample.items();
      const id=(value==='jx'||value==='hz')?'tea':active==='tea'?'willow':active;
      go(Math.max(0,frames.findIndex(f=>f.key===id)));
    }
    function edit(action){
      if(action==='keep'){
        const value=q('.sf-note-edit input').value.trim();
        if(!value){q('.sf-note-edit input').focus();return}
        selected().text=value;sample.state.notes[selected().key]=value;save();
      }
      editing=action==='write';
      q('.sf-controls').inert=editing;q('.sf-film').inert=editing;
      q('.sf-hero').inert=editing;
      paint();
    }
    function click(e){
      const b=e.target.closest('[data-folio]');if(!b||!root.contains(b)||closed)return;
      const act=b.dataset.folio;
      if(act==='play')return play();
      pause();
      if(act==='jump')return go(Number(b.dataset.n));
      if(act==='prev'||act==='next')return go(cursor+(act==='prev'?-1:1));
      if(act==='read'){more=!more;details();return}
      if(sample){
        if(['jx','hz','later','undo'].includes(act))return assign(act==='undo'?'':act);
        if(['write','keep','cancel'].includes(act))edit(act);
        return;
      }
      const f=selected();
      if(act==='print')opts.onPrint?.(f);
      if(act==='visit')opts.onVisit(f);
      if(act==='add'||act==='edit')opts.onEdit(f,act==='add');
      if(act==='photo')opts.onPhoto(f);
    }
    function keys(e){
      if(closed||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
      if(editing){
        if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();edit(e.key==='Enter'?'keep':'cancel')}
        return;
      }
      if(frames.length<2||e.target.closest('textarea,input,select'))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();go(cursor+(e.key==='ArrowLeft'?-1:1));
      }
    }
    const hidden=()=>{if(document.hidden)pause()};
    const target=opts.keyboardRoot||root;
    target.addEventListener('keydown',keys);root.addEventListener('click',click);
    document.addEventListener('visibilitychange',hidden);
    let touch=null;
    q('.sf-hero').addEventListener('touchstart',e=>{
      const t=e.touches[0];touch=[t.clientX,t.clientY];
    },{passive:true});
    q('.sf-hero').addEventListener('touchend',e=>{
      if(!touch||editing||frames.length<2)return;
      const t=e.changedTouches[0],dx=t.clientX-touch[0],dy=t.clientY-touch[1];touch=null;
      if(Math.abs(dx)>60&&Math.abs(dy)<Math.abs(dx)*.52)go(cursor+(dx<0?1:-1));
    },{passive:true});
    paint();
    return {play,pause,step:go,
      get frame(){return selected()},get running(){return running},
      get pages(){return frames.map(f=>({...f}))},
      close(){pause();closed=true;target.removeEventListener('keydown',keys);root.removeEventListener('click',click);document.removeEventListener('visibilitychange',hidden)}
    };
  }
  function example(root,raw={},onChange=()=>{},keyboardRoot=root,motion=true){
    const state={pending:['jx','hz','later'].includes(raw?.pending)?raw.pending:'',notes:{}};
    const original=[
      {key:'canal',city:'嘉兴',title:'月河老街',time:'09:18',kind:'canal',text:'沿着河走，碰见第一家开门的铺子。'},
      {key:'willow',city:'杭州',title:'苏堤',time:'17:06',kind:'golden',text:'风从柳树间穿过，落日还停在水面上。'},
      {key:'bridge',city:'杭州',title:'断桥',time:'19:42',kind:'lake',text:'等到桥上的灯一盏盏亮起来，才舍得走。'}
    ];
    for(const k of ['canal','tea','willow','bridge']){
      if(typeof raw?.notes?.[k]==='string')state.notes[k]=raw.notes[k].slice(0,40);
    }
    const items=()=>{
      const list=original.slice();
      if(state.pending==='jx'||state.pending==='hz')list.splice(1,0,{key:'tea',city:state.pending==='jx'?'嘉兴':'杭州',title:'窗边的一盏茶',time:'15:32',kind:'tea',text:'一杯茶的工夫，雨就停了。'});
      return list.map(f=>({...f,text:state.notes[f.key]||f.text}));
    };
    const sample={state,items,save:focus=>onChange({...state,focus})};
    const frames=items();
    const start=frames.findIndex(f=>f.key===(raw?.focus||'bridge'));
    return mount(root,{frames,start:Math.max(0,start),sample,keyboardRoot,motion,title:'江南一日',day:'6 月 25 日',sub:'沿途记忆',caption:''});
  }
  return {mount,example};
})();
