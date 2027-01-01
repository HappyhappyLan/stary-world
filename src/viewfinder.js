'use strict';
// View-only map tools. A nudge is a point offset in CSS pixels for one
// projection; it is never added to coordinates, routes, photos or exports.
const Viewfinder=(()=>{
  const sky=$('#sky'),surface=$('#map'),peek=$('#sky-glance'),bar=$('#name-tools');
  let peekTimer,hold,held=null,visible='',ignore='',ignoreTo=0;
  let state='',before,offsets={},working={},id='',drag=null,pending=false,users=[];
  const mode=()=>ui.mode==='atlas'?'atlas':'stars';
  const normal=()=>ui.tab==='map'&&!Rewind.active&&!WriteQueue.active&&!ui.picking;
  const findNode=pid=>$$('.starmark[data-point]',surface).find(n=>n.dataset.point===pid);
  function hide(){
    clearTimeout(peekTimer);clearTimeout(hold);held=null;visible='';peek.hidden=true;
  }
  function display(node){
    if(!normal()||modal.open||state||!node?.isConnected||document.body.classList.contains('sheet-up'))return;
    const p=place(node.dataset.point);if(!p)return;
    const rows=visitsAt(p.id),v=rows.find(v=>v.date)||rows[0];
    const label=v?v.date?'最近到访 · '+dateLabel(v.date,'number'):'到访日期未记':'想去这里';
    const image=Panorama.sample(ui.theme==='jade'?'jade':'film','lake',Panorama.profile(p,v?.date||''),true);
    peek.innerHTML='<img alt="" src="'+image+'"><div><strong>'+h(shortName(p.name))+'</strong><small>'+h(label)+'</small></div>';
    peek.hidden=false;visible=p.id;
    const frame=sky.getBoundingClientRect(),r=node.getBoundingClientRect();
    const cx=r.left-frame.left+r.width/2,cy=r.top-frame.top+r.height/2;
    const above=cy>peek.offsetHeight+33;
    const x=Math.max(8,Math.min(frame.width-peek.offsetWidth-8,cx-peek.offsetWidth/2));
    const y=above?cy-peek.offsetHeight-24:Math.max(7,Math.min(frame.height-peek.offsetHeight-7,cy+24));
    peek.style.left=x+'px';peek.style.top=y+'px';
    if(ui.motion&&!reduceMotion())peek.animate([{opacity:0,transform:'translateY('+(above?4:-4)+'px)'},{opacity:1,transform:'none'}],{duration:170,easing:'ease-out'});
  }
  function request(node,delay=210){
    if(!node||state||visible===node.dataset.point)return;
    hide();peekTimer=setTimeout(()=>display(node),delay);
  }
  function initPreview(){
    surface.addEventListener('pointerover',e=>{
      const n=e.target.closest('.starmark');
      if(!n||n.contains(e.relatedTarget)||e.buttons||e.pointerType==='touch')return;
      request(n);
    });
    surface.addEventListener('pointerout',e=>{
      const n=e.target.closest('.starmark');
      if(n&&!n.contains(e.relatedTarget)&&e.pointerType!=='touch')hide();
    });
    surface.addEventListener('focusin',e=>{if(e.target.matches('.starmark:focus-visible'))request(e.target,90)});
    surface.addEventListener('focusout',hide);
    document.addEventListener('pointerdown',e=>{
      hide();
      const n=e.target.closest('.starmark');
      if(state||!normal()||!n||e.pointerType!=='touch'||!e.isPrimary)return;
      held={x:e.clientX,y:e.clientY};
      hold=setTimeout(()=>{
        display(n);
        if(visible){ignore=visible;ignoreTo=performance.now()+1300}
      },470);
    },true);
    document.addEventListener('pointermove',e=>{
      if(held&&Math.hypot(e.clientX-held.x,e.clientY-held.y)>9)hide();
    },true);
    document.addEventListener('pointerup',()=>{clearTimeout(hold);held=null},true);
    surface.addEventListener('pointercancel',hide);
    surface.addEventListener('contextmenu',e=>{
      if(e.target.closest('.starmark')&&!state){e.stopImmediatePropagation();e.preventDefault()}
    },true);
    surface.addEventListener('click',e=>{
      const n=e.target.closest('.starmark');
      if(state==='view'||state==='name'||(ignore&&n?.dataset.point===ignore&&performance.now()<ignoreTo)){
        e.preventDefault();e.stopImmediatePropagation();ignore='';
        if(state==='view')leave();
        else if(state==='name'&&n&&!drag&&performance.now()>ignoreTo)select(n.dataset.point);
      }
    },true);
    window.addEventListener('blur',hide);
  }
  function get(pid){
    if(!normal())return null;
    return (state==='name'?working:offsets)[mode()+'|'+pid]||null;
  }
  // Prefer the closest valid offset; never consume the hit area of a nearby star.
  function placeLabel(pid,pt,width,free,base){
    const saved=get(pid),chosen=state==='name'&&pid===id;
    if(!saved&&!chosen)return;
    const [x,y]=saved||[0,35];
    const box=(a,b)=>[pt.x+a-width/2,pt.y+b-12,pt.x+a+width/2,pt.y+b+12];
    const exact=box(x,y);
    if(free(exact))return exact;
    const near=base.slice();
    for(let r=6;r<=(chosen?100:45);r+=6)for(let i=0;i<16;i++){
      const a=x+Math.cos(Math.PI*i/8)*r,b=y+Math.sin(Math.PI*i/8)*r;
      if(Math.hypot(a,b)<104)near.push(box(a,b));
    }
    const dist=rect=>Math.hypot(rect[0]+width*.5-pt.x-x,rect[1]+12-pt.y-y);
    return near.sort((a,b)=>dist(a)-dist(b)).find(free);
  }
  function setOffset(x,y){
    const scale=Math.min(1,98/Math.max(1,Math.hypot(x,y)));
    working[mode()+'|'+id]=[Math.round(x*scale),Math.round(y*scale)];
    StarMap.redrawLabels();controls();
  }
  function controls(){
    if(state!=='name')return;
    const label=$('#name-target'),choices=users.map(p=>option(p.id,shortName(p.name),id)).join('');
    if(label.innerHTML!==choices)label.innerHTML=choices;
    label.value=id;
    $('[data-act="resetName"]',bar).disabled=!get(id);
    $('[data-act="resetNames"]',bar).disabled=!Object.keys(working).some(k=>k.startsWith(mode()+'|'));
    $('.name-help',bar).textContent=!users.length?'当前视野暂无可调整的城市':findNode(id)?.querySelector('.map-name')?'拖动地名或按方向键微调，点星星可换城市':'这里较挤，可以先放大地图再调';
  }
  function select(pid){
    if(!pid||state!=='name')return;
    id=pid;StarMap.redrawLabels();controls();
  }
  function list(groups){
    if(state!=='name')return;
    users=groups.map(g=>g.p).sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));
    if(!users.some(p=>p.id===id))id=users[0]?.id||'';
  }
  function startDrag(e){
    if(state!=='name'||e.button!==0||!e.isPrimary)return;
    const node=e.target.closest('.starmark');if(!node)return;
    e.preventDefault();e.stopPropagation();
    const name=node.querySelector('.map-name');
    id=node.dataset.point;
    const r=node.getBoundingClientRect(),s=name?.getBoundingClientRect();
    if(!s||!e.target.closest('.map-name')){select(id);return}
    drag={px:e.clientX,py:e.clientY,origX:s.left+s.width/2-r.left-r.width/2,origY:s.top+s.height/2-r.top-r.height/2,ptr:e.pointerId};
    surface.setPointerCapture(e.pointerId);
    select(id);
  }
  function endDrag(e){
    if(!drag||drag.ptr!==e.pointerId)return;
    drag=null;ignoreTo=performance.now()+250;
    if(surface.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId);
  }
  function enter(next){
    if(state||ui.picking||WriteQueue.active||Rewind.active)return;
    dismiss(false);hide();
    before={expanded:ui.expanded,up:document.body.classList.contains('sheet-up'),labels:ui.labels};
    state=next;sheet(false);document.body.dataset.viewfinder=next;
    if(next==='view'){
      fullscreen(true);surface.focus({preventScroll:true});
      toast('轻点画面或按 Esc 退出欣赏');
    }else{
      if(ui.tab!=='map')navigate('map');
      // Use the same map size as normal reading, to keep offsets predictable.
      ui.labels=true;working={...offsets};id=ui.pid||'';
      bar.hidden=false;
      bar.innerHTML='<div><select aria-label="微调城市" id="name-target"></select>'+
        btn('resetName','复位','name-reset')+btn('resetNames','全部复位','name-reset')+
        btn('cancelNames','取消','name-reset')+btn('saveNames','完成','primary compact')+'</div><p class="name-help"></p>';
      $('#name-target').onchange=e=>{select(e.target.value);surface.focus({preventScroll:true})};
      $('#sheet').inert=true;surface.focus({preventScroll:true});StarMap.playbackLock(true);
    }
    StarMap.viewResize(next==='view');controls();
  }
  function leave(save=false){
    if(!state||pending)return;
    const was=state;state='';drag=null;users=[];id='';
    delete document.body.dataset.viewfinder;
    fullscreen(before.expanded);sheet(before.up);
    if(was==='name'){
      ui.labels=save||before.labels;
      $('#sheet').inert=false;bar.hidden=true;bar.replaceChildren();StarMap.playbackLock(false);
    }
    StarMap.viewResize(was==='view');
    if(save){
      Vault.setting('appearance',preferences()).catch(()=>{});
      toast('地名位置已保存');
    }
    const opener=$('[data-act="layers"]');
    if(opener?.offsetWidth)opener.focus({preventScroll:true});
  }
  function keyboard(e){
    if(!state){if(e.key==='Escape'&&visible){hide();return true}return false}
    if(e.key==='Escape'){e.preventDefault();leave();return true}
    if(state==='view'&&['Enter',' '].includes(e.key)){e.preventDefault();leave()}
    if(state==='name'&&id&&e.target.tagName!=='SELECT'){
      const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(dir){
        e.preventDefault();
        const n=findNode(id),r=n?.getBoundingClientRect(),t=n?.querySelector('.map-name')?.getBoundingClientRect();
        if(t){const step=e.shiftKey?12:4;setOffset(t.left+t.width/2-r.left-r.width/2+step*dir[0],t.top+t.height/2-r.top-r.height/2+step*dir[1])}
      }
    }
    return true;
  }
  async function init(){
    const settings=await Vault.pref('labelPositions16').catch(()=>null);
    for(const [k,v] of Object.entries(settings||{})){
      if(/^(stars|atlas)\|/.test(k)&&Array.isArray(v)&&v.length===2&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=99))offsets[k]=v;
    }
    initPreview();
    surface.addEventListener('pointerdown',startDrag,true);
    surface.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.ptr)return;
      e.preventDefault();setOffset(drag.origX+e.clientX-drag.px,drag.origY+e.clientY-drag.py);
    },true);
    for(const event of ['lostpointercapture','pointercancel','pointerup'])surface.addEventListener(event,endDrag,true);
    Object.assign(actions,{
      appreciate:()=>enter('view'),adjustNames:()=>enter('name'),
      resetName:()=>{delete working[mode()+'|'+id];select(id)},
      resetNames:()=>{for(const key of Object.keys(working))if(key.startsWith(mode()+'|'))delete working[key];select(id)},
      cancelNames:()=>leave(),
      saveNames:async()=>{
        if(state!=='name'||pending)return;
        pending=true;
        try{await Vault.setting('labelPositions16',working);offsets={...working}}
        catch{toast('无法保存地名位置，请检查本地存储。');return}
        finally{pending=false}
        leave(true);
      }
    });
  }
  return {init,hide,get,placeLabel,list,controls,keyboard,get active(){return state},get selected(){return state==='name'?id:''}};
})();
