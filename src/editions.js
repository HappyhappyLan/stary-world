'use strict';
// Each edition remembers its own scenery switch. The star and atlas controls
// remain shared, so changing the paper never changes a visit or its position.
const Editions=(()=>{
  const names={jade:'青瓷山水',film:'暮色胶片',ink:'墨蓝极简',paper:'星空手账',night:'夜色',dawn:'晨光'};
  const paperColors={jade:'#d1e4db',film:'#302039',ink:'#081727',paper:'#102238',night:'#122338',dawn:'#c9dfe6'};
  const arts={ink:false};
  const painted=()=>ui.theme==='jade'||ui.theme==='film';
  const key=()=>$('#sky').dataset.view||'lake';
  const isDay=()=>ui.theme==='jade'||ui.theme==='dawn';
  function choose(theme){
    if(!Object.hasOwn(names,theme))return;
    arts[ui.theme]=ui.art;
    ui.theme=theme;
    ui.art=arts[theme]!==false;
  }
  function load(a){
    if(a?.arts)for(const name of Object.keys(names))if(typeof a.arts[name]==='boolean')arts[name]=a.arts[name];
    if(Object.hasOwn(names,a?.theme))ui.theme=a.theme;
    ui.art=a&&typeof a.art==='boolean'?a.art:arts[ui.theme]!==false;
    ui.labels=a?.labels!==false;
    ui.mode=a?.mode==='atlas'?'atlas':'stars';
    apply();
  }
  function apply(){
    document.documentElement.dataset.theme=ui.theme;
    $('meta[name=theme-color]').content=paperColors[ui.theme];
    arts[ui.theme]=ui.art;
  }
  function launcher(){
    return btn('layers',icon('layers',18)+'<span>'+names[ui.theme]+'</span>','icon-button appearance-trigger','','title="地图外观" aria-label="地图外观 · '+names[ui.theme]+'"');
  }
  function panel(){
    return `<div class="theme-grid" role="group" aria-label="切换主题">${Object.entries(names).map(([id,name])=>{
      const picture=['jade','film','ink'].includes(id)?`<img src="${Panorama.sample(id,'lake')}" alt="">`:'';
      return btn('theme',`<i class="theme-dot ${id}">${picture}${icon('stars',20)}</i><span>${name}</span>`,'theme-choice'+(ui.theme===id?' chosen':''),id,`aria-pressed="${ui.theme===id}"`);
    }).join('')}</div>`;
  }
  function sceneImage(id){
    return painted()?Panorama.sample(ui.theme,id):Scenery.image(id);
  }
  function stripImage(p,date='',wide=false){
    return Panorama.sample('film','lake',Panorama.profile(p,date),wide);
  }
  function cover(v){
    const c=v?.filmCover;
    return c&&v.photos.includes(c.photo)&&photoSrc(c.photo)?c:null;
  }
  function still(v,wide=false){
    const c=cover(v);
    if(!c)return `<img src="${stripImage(place(v.place),v.date,wide)}" alt="">`;
    const position=(c.x*100)+'% '+(c.y*100)+'%';
    return `<i class="cf-crop"><img loading="lazy" alt="" src="${photoSrc(c.photo)}" style="object-position:${position};transform-origin:${position};transform:scale(${c.zoom})"></i>`;
  }
  function draw(canvas,w,h){
    if(!['jade','film','ink'].includes(ui.theme))return false;
    if(!ui.art&&ui.theme!=='ink')return true;
    const p=painted()&&ui.scene==='auto'&&place($('#sky').dataset.subject);
    Panorama.paint(canvas,ui.theme,key(),w,h,false,false,p?Panorama.profile(p,$("#sky").dataset.when):null);
    return true;
  }
  return {names,arts,choose,load,apply,panel,launcher,painted,key,isDay,draw,sceneImage,stripImage,still,cover};
})();
