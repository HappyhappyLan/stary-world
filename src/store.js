'use strict';
// A separate book and photo store. Other versions are only imported from explicit backups.
const Vault=(()=>{
  const name='stary-world-v1-5-journal';
  let seeded=false,db=null,rev='',previous=null,writing=false,warning='',blocked=false;
  const assert=(test,message)=>{if(!test)throw new Error(message)};
  const str=s=>typeof s==='string'?s:'';
  const properId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(x);
  const blank=()=>({profile:{name:'旅行者',slogan:'每一颗星，都藏着一段故事。',avatar:''},places:[],visits:[],wishes:[],trips:[],dismissed:[]});
  function refs(d){
    return new Set([d.profile.avatar,...d.visits.flatMap(v=>v.photos),...d.trips.map(t=>t.cover),...inboxOf(d).map(a=>a.photo)].filter(Boolean));
  }
  function normalizedImage(value){
    assert(typeof value==='string'&&/^data:[^,]*;base64,/i.test(value),'备份里有无法识别的图片');
    const b=value.slice(value.indexOf(',')+1).replace(/\s/g,'');
    const type=b.startsWith('iVBORw0KGgo')?'png':b.startsWith('/9j/')?'jpeg':b.startsWith('R0lGOD')?'gif':b.startsWith('UklGR')?'webp':null;
    assert(type&&b.length>20&&/^[a-z0-9+/]+={0,2}$/i.test(b),'图片内容不完整，已停止导入');
    return 'data:image/'+type+';base64,'+b;
  }
  async function decode(value){
    const img=new Image();
    img.src=value;
    try{await img.decode()}catch{throw new Error('有图片无法打开，原记录未更改')}
    assert(img.naturalWidth&&img.naturalHeight,'有图片缺少内容');
    return img;
  }
  function legacyDate(s){
    const x=str(s).trim();
    if(validateDate(x))return x;
    const fuzzy=x.match(/^(\d{4})\s*年?\s*([春夏秋冬])[天季]?$/);
    if(fuzzy)return fuzzy[1]+'-S'+(seasons.indexOf(fuzzy[2])+1);
    const n=x.match(/^(\d{4})(?:[年./-](\d{1,2}))?(?:[月./-](\d{1,2}))?日?$/);
    if(n){const d=n[1]+(n[2]?'-'+pad(n[2]):'')+(n[3]?'-'+pad(n[3]):'');if(validateDate(d))return d}
    throw new Error('旧记录中的日期无法识别，请检查备份');
  }
  function fromLegacy(src){
    assert(src&&Array.isArray(src.countries),'这不是 Stary World 的备份文件');
    const d=blank(),imgs=new Map();
    const avatar=src.avatar||DEFAULT_AVATAR;
    d.profile={name:str(src.name)||'旅行者',slogan:str(src.slogan),avatar:avatar?'a_default':''};
    if(avatar)imgs.set('a_default',normalizedImage(avatar));
    let row=0,imgNo=0;
    for(const group of src.countries){
      assert(group&&typeof group.name==='string'&&Array.isArray(group.cities),'备份里的国家或城市信息不完整');
      for(const c of group.cities){
        row++;
        assert(c&&str(c.name).trim()&&c.lat!=null&&c.lng!=null&&coordsOK(+c.lat,+c.lng),'第 '+row+' 条足迹缺少有效名称或坐标');
        let country=normCountry(group.name);
        let province=country===CN?provinceName(str(c.province)):str(c.province)===country?'':str(c.province);
        if(['中国香港','香港','中国澳门','澳门','中国台湾','台湾'].includes(country)){
          province=provinceName(country.replace('中国',''));country=CN;
        }
        const pos={name:c.name.trim(),country,province,lat:+c.lat,lng:+c.lng};
        let p=d.places.find(entry=>placeMatch(pos,entry));
        if(!p){
          p={...pos,id:'p_old'+row,en:cityEn(pos),echoes:[]};
          d.places.push(p);
        }
        for(const [i,echo] of (c.comments||[]).entries()){
          const text=typeof echo==='string'?echo:str(echo.text);
          if(text)p.echoes.push({id:'e_old'+row+'_'+i,text,date:str(echo.date)});
        }
        const payload=c.photos||[];
        assert(Array.isArray(payload)&&payload.length>=(c.photoIds||[]).length&&payload.every(Boolean),c.name+' 的照片缺失。请在旧版确认大图可见后重新导出含照片的备份。');
        const photos=payload.map(val=>{
          const id='f_old'+(++imgNo);imgs.set(id,normalizedImage(val));return id;
        });
        d.visits.push({id:'v_old'+row,place:p.id,date:legacyDate(c.visitDate),text:str(c.description),tags:[],photos,created:''});
      }
    }
    return {d,imgs};
  }
  function validate(d,imgs){
    assert(d&&d.profile&&typeof d.profile.name==='string'&&typeof d.profile.slogan==='string'&&typeof d.profile.avatar==='string','个人信息不完整');
    const ids=new Set();
    for(const key of ['places','visits','wishes','trips']){
      assert(Array.isArray(d[key]),'备份缺少必要的记录');
      for(const item of d[key]){
        assert(item&&properId(item.id)&&!ids.has(item.id),'记录编号缺失或重复');ids.add(item.id);
      }
    }
    if(d.stages!==undefined)assert(Array.isArray(d.stages),'人生阶段格式无效');
    const pids=new Set(d.places.map(p=>p.id));
    const vids=new Set(d.visits.map(v=>v.id));
    for(const s of d.stages||[]){
      assert(s&&properId(s.id)&&!ids.has(s.id),'人生阶段编号缺失或重复');ids.add(s.id);
      assert(typeof s.name==='string'&&s.name.length<=100&&typeof s.start==='string'&&typeof s.end==='string'&&!stageProblem(s),'人生阶段名称或日期无效');
      assert([s.include,s.exclude].every(arr=>Array.isArray(arr)&&arr.every(id=>vids.has(id))&&new Set(arr).size===arr.length)&&!s.include.some(id=>s.exclude.includes(id)),'人生阶段引用了无效的到访');
    }
    for(const p of d.places){
      assert(p.favorite===undefined||typeof p.favorite==='boolean','收藏状态无效');
      assert(str(p.name).trim()&&str(p.country).trim()&&typeof p.province==='string'&&typeof p.en==='string'&&coordsOK(p.lat,p.lng),'地点名称、国家或坐标无效');
      assert(Array.isArray(p.echoes)&&p.echoes.every(e=>properId(e.id)&&str(e.text)&&typeof e.date==='string'),'有回声缺少内容');
    }
    for(const v of d.visits){
      assert(v.people===undefined||!checkPeople(v.people),'有到访的同行人信息不完整');
      assert(v.spot===undefined||typeof v.spot==='string','到访地点格式无效');
      assert(pids.has(v.place)&&typeof v.text==='string'&&typeof v.date==='string'&&validateDate(v.date)&&Array.isArray(v.photos)&&Array.isArray(v.tags)&&v.tags.every(t=>typeof t==='string'),'有到访缺少所属地点、日期或照片列表');
      // Missing = never customized, null = explicitly returned to the preset.
      if(v.filmCover!=null){
        const c=v.filmCover;
        assert(typeof c.photo==='string'&&v.photos.includes(c.photo)&&[c.x,c.y,c.zoom].every(Number.isFinite)&&
          c.x>=0&&c.x<=1&&c.y>=0&&c.y<=1&&c.zoom>=1&&c.zoom<=3,'胶片封面照片或取景范围无效');
      }
    }
    const assigned=new Set(d.visits.flatMap(v=>v.photos));
    for(const v of d.visits){
      if(v.moments===undefined)continue;
      assert(Array.isArray(v.moments),'到访的瞬间列表格式无效');
      const seen=new Set();
      for(const m of v.moments){
        assert(m&&properId(m.id)&&!seen.has(m.id)&&clockOK(m.time)&&typeof m.text==='string'&&m.text.length<=1500&&typeof m.title==='string'&&m.title.length<=80,'瞬间的时间、名称或编号有误');
        assert(typeof m.photo==='string'&&(!m.photo||v.photos.includes(m.photo))&&(m.text.trim()||m.title.trim()||m.photo),'瞬间缺少内容或照片');
        seen.add(m.id);
      }
    }
    if(d.inbox!==undefined){
      assert(Array.isArray(d.inbox),'待整理照片格式有误');
      const queued=new Set();
      for(const a of d.inbox){
        assert(a&&properId(a.photo)&&!assigned.has(a.photo)&&!queued.has(a.photo)&&clockOK(a.time)&&typeof a.date==='string'&&(!a.date||isDay(a.date)&&validateDate(a.date)),'待整理照片的日期或编号有误');
        queued.add(a.photo);
      }
    }
    const wp=new Set();
    for(const w of d.wishes){
      assert(pids.has(w.place)&&!wp.has(w.place)&&typeof w.text==='string'&&validateDate(w.date)&&typeof w.date==='string','想去清单有重复或不完整的项目');wp.add(w.place);
    }
    for(const t of d.trips){
      assert(str(t.name).trim()&&typeof t.text==='string'&&Array.isArray(t.stops)&&t.stops.length>0&&t.stops.every(id=>vids.has(id))&&new Set(t.stops).size===t.stops.length,'旅程里有不存在或重复的站点');
    }
    assert(Array.isArray(d.dismissed)&&d.dismissed.every(properId),'旅程草稿状态无效');
    for(const id of refs(d))assert(properId(id)&&imgs.get(id),'备份不含所有照片，已保留当前资料');
  }
  async function parse(text){
    let src;
    try{
      const body=text.trim().replace(/^(?:const|let|var)\s+travelData\s*=\s*/,'').replace(/;\s*$/,'');
      src=JSON.parse(body);
    }catch{throw new Error('无法读取文件，请选择 JSON 备份或旧版 data.js')}
    let bundle;
    if(src?.app==='stary-world'&&[3,4,5].includes(src.version)){
      const d=src.journal,imgs=new Map();
      assert(src.images&&typeof src.images==='object','这个备份没有照片清单');
      for(const [id,url] of Object.entries(src.images)){
        assert(properId(id),'图片编号无效');imgs.set(id,normalizedImage(url));
      }
      bundle={d,imgs};
    }else bundle=fromLegacy(src);
    validate(bundle.d,bundle.imgs);
    for(const id of refs(bundle.d))await decode(bundle.imgs.get(id));
    return {...bundle,release:str(src.release),sourceRevision:str(src.revision),time:str(src.exportDate),legacy:!!src.countries};
  }
  // Keep the local profile and local edits. Entries with different content survive side by side.
  function merge(incoming){
    const d=structuredClone(data),imgs=new Map(images),pmap=new Map(),vmap=new Map();
    const src=incoming.d;
    const photoMap=new Map();
    function copyPhoto(id){
      if(!id)return '';
      if(photoMap.has(id))return photoMap.get(id);
      const url=incoming.imgs.get(id);
      let match=imgs.get(id)===url?id:null;
      if(!match)for(const [old,val] of imgs)if(val===url){match=old;break}
      if(!match){match=imgs.has(id)?uid('f'):id;imgs.set(match,url)}
      photoMap.set(id,match);return match;
    }
    const ids=new Set([...d.places,...d.visits,...d.wishes,...d.trips,...(d.stages||[])].map(x=>x.id));
    const fresh=(prefix,id)=>{const r=ids.has(id)?uid(prefix):id;ids.add(r);return r};
    for(const item of src.places){
      let p=d.places.find(x=>placeMatch(item,x));
      if(!p){p={...item,id:fresh('p',item.id),echoes:[]};d.places.push(p)}
      if(item.favorite)p.favorite=true;
      pmap.set(item.id,p.id);
      for(const e of item.echoes)if(!p.echoes.some(x=>x.text===e.text&&x.date===e.date))p.echoes.push({...e,id:uid('e')});
    }
    const matched=new Set();
    for(const source of src.visits){
      const v={...source,place:pmap.get(source.place),photos:source.photos.map(copyPhoto)};
      if(source.filmCover)v.filmCover={...source.filmCover,photo:copyPhoto(source.filmCover.photo)};
      setMoments(v,momentsOf(source).map(m=>({...m,photo:copyPhoto(m.photo)})));
      const candidates=d.visits.filter(x=>{
        if(matched.has(x.id)||x.place!==v.place||x.date!==v.date)return false;
        const stable=x.id===v.id;
        if((x.spot||'')!==(v.spot||'')&&(!stable||x.spot&&v.spot))return false;
        if(x.text!==v.text&&(!stable||x.text&&v.text&&!x.text.startsWith(v.text+'\n')&&!v.text.startsWith(x.text+'\n')))return false;
        return stable||JSON.stringify(x.tags)===JSON.stringify(v.tags);
      });
      const exactPhotos=x=>x.photos.length===v.photos.length&&x.photos.every((id,i)=>imgs.get(id)===imgs.get(v.photos[i]));
      const samePeople=x=>namesOf(x).length===namesOf(v).length&&namesOf(v).every(n=>namesOf(x).includes(n));
      const compatible=x=>samePeople(x)||!namesOf(x).length||!namesOf(v).length;
      // Adding photos or moments to the same stable visit enriches the local
      // copy. A different note or conflicting companion list is kept apart.
      let hit=candidates.find(x=>x.id===v.id&&compatible(x))||
        candidates.find(x=>exactPhotos(x)&&samePeople(x))||candidates.find(x=>exactPhotos(x)&&compatible(x));
      if(!hit){hit={...v,id:fresh('v',v.id)};d.visits.push(hit)}
      else{
        if(!namesOf(hit).length&&namesOf(v).length)putPeople(hit,v.people);
        if(!hit.spot&&v.spot)hit.spot=v.spot;
        if(v.text.length>hit.text.length)hit.text=v.text;
        if(v.tags.length)hit.tags=keys([...hit.tags,...v.tags]);
        const links=new Map();
        for(const id of v.photos){
          const match=hit.photos.find(k=>imgs.get(k)===imgs.get(id));
          if(!match)hit.photos.push(id);
          links.set(id,match||id);
        }
        if(hit.filmCover===undefined&&v.filmCover!==undefined)
          hit.filmCover=v.filmCover?{...v.filmCover,photo:links.get(v.filmCover.photo)}:null;
        const moments=[...momentsOf(hit)],used=new Set();
        for(const item of momentsOf(v)){
          const photo=links.get(item.photo)||'';
          const match=moments.find(m=>!used.has(m.id)&&m.title===item.title&&m.time===item.time&&m.text===item.text&&m.photo===photo);
          if(match){used.add(match.id);continue}
          const id=moments.some(m=>m.id===item.id)?uid('m'):item.id;
          moments.push({...item,id,photo});used.add(id);
        }
        setMoments(hit,moments);
      }
      matched.add(hit.id);vmap.set(v.id,hit.id);
    }
    const assigned=new Set(d.visits.flatMap(v=>v.photos));
    if(d.inbox)d.inbox=d.inbox.filter(item=>!assigned.has(item.photo));
    for(const item of inboxOf(src)){
      const photo=copyPhoto(item.photo);
      if(assigned.has(photo)||inboxOf(d).some(a=>a.photo===photo))continue;
      (d.inbox??=[]).push({...item,photo});
    }
    for(const s of src.stages||[]){
      const list=d.stages??=[];
      const include=s.include.map(id=>vmap.get(id)),exclude=s.exclude.map(id=>vmap.get(id));
      const equal=(u,v)=>u.length===v.length&&u.every(id=>v.includes(id));
      if(!list.some(a=>a.name===s.name&&a.start===s.start&&a.end===s.end&&equal(include,a.include)&&equal(exclude,a.exclude))){
        list.push({id:fresh('s',s.id),name:s.name,start:s.start,end:s.end,include,exclude});
      }
    }
    for(const w of src.wishes){
      const pid=pmap.get(w.place),old=d.wishes.find(a=>a.place===pid);
      if(!old)d.wishes.push({...w,id:fresh('w',w.id),place:pid});
      else if(w.text&&!old.text.includes(w.text))old.text=[old.text,w.text].filter(Boolean).join(' · ');
    }
    for(const t of src.trips){
      const stops=t.stops.map(id=>vmap.get(id)),cover=copyPhoto(t.cover);
      if(!d.trips.some(a=>a.name===t.name&&a.stops.join('|')===stops.join('|')&&a.text===t.text&&a.cover===cover))
        d.trips.push({...t,id:fresh('t',t.id),stops,cover});
    }
    validate(d,imgs);return {d,imgs};
  }
  function open(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open(name,1);
      req.onupgradeneeded=()=>{for(const s of ['book','pictures','prefs'])req.result.createObjectStore(s)};
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(new Error('本地资料正被另一窗口占用'));
    });
  }
  function get(key,store='book'){
    if(!db)return Promise.resolve(null);
    return new Promise((res,rej)=>{
      const req=db.transaction(store).objectStore(store).get(key);
      req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);
    });
  }
  function setting(key,value){
    if(!db)return Promise.reject(new Error('此浏览器无法保存偏好设置'));
    return new Promise((res,rej)=>{
      const tx=db.transaction('prefs','readwrite');
      const store=tx.objectStore('prefs');
      if(value===undefined)store.delete(key);else store.put(value,key);
      tx.oncomplete=res;tx.onabort=()=>rej(tx.error);
    });
  }
  async function persist(next,imgs,prev,revision){
    if(!db)return;
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(['book','pictures'],'readwrite');
      const books=tx.objectStore('book'),pics=tx.objectStore('pictures');
      const read=books.get('revision');
      let error=null;
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(error||tx.error||new Error('保存未完成'));
      read.onsuccess=()=>{
        try{
          if((read.result||'')!==rev){error=new Error('另一窗口已更新记录。请刷新页面后再编辑。');tx.abort();return}
          const wanted=refs(next);
          for(const id of wanted)if(images.get(id)!==imgs.get(id))pics.put(imgs.get(id),id);
          if(prev)for(const id of refs(prev))wanted.add(id);
          for(const id of images.keys())if(!wanted.has(id))pics.delete(id);
          books.put(next,'current');books.put(revision,'revision');
          if(prev)books.put(prev,'previous');else books.delete('previous');
        }catch(e){error=e;tx.abort()}
      };
    });
  }
  async function commit(next,prepared=new Map(),keep=true,baseline=null){
    if(writing)throw new Error('正在保存，请稍后重试');
    if(blocked)throw new Error(warning);
    writing=true;
    try{
      const imgs=new Map(images);
      for(const [id,val] of prepared)imgs.set(id,val);
      // Avoid changing the old version's image when an imported ID is reused.
      const remap=new Map();
      for(const id of refs(next))if(images.has(id)&&images.get(id)!==imgs.get(id)){
        const newId=uid('f');remap.set(id,newId);imgs.set(newId,imgs.get(id));imgs.set(id,images.get(id));
      }
      if(remap.size){
        const m=id=>remap.get(id)||id;
        next.profile.avatar=m(next.profile.avatar);
        next.visits.forEach(v=>{
          v.photos=v.photos.map(m);
          if(v.filmCover)v.filmCover.photo=m(v.filmCover.photo);
          momentsOf(v).forEach(item=>item.photo=m(item.photo));
        });
        inboxOf(next).forEach(item=>item.photo=m(item.photo));
        next.trips.forEach(t=>t.cover=m(t.cover));
      }
      validate(next,imgs);
      const revision=uid('r'),prev=keep?(baseline||data):null;
      await persist(next,imgs,prev,revision);
      previous=prev;rev=revision;data=next;
      const wanted=refs(next);
      if(prev)for(const id of refs(prev))wanted.add(id);
      images=new Map([...imgs].filter(([id])=>wanted.has(id)));
      if(typeof JsonMirror!=='undefined')JsonMirror.changed();
    }catch(e){
      if(e?.name==='QuotaExceededError')throw new Error('设备空间不足，改动未保存。请先导出备份。');
      throw e;
    }finally{writing=false}
  }
  async function init(){
    try{db=await open()}catch{
      warning='当前浏览器未提供本地存储。仅在本页临时保存，请及时导出备份。';
    }
    if(db){
      try{
        const [book,revision,old]=await Promise.all([get('current'),get('revision'),get('previous')]);
        if(book){
          const wanted=refs(book);
          if(old)for(const id of refs(old))wanted.add(id);
          const loaded=new Map(await Promise.all([...wanted].map(async id=>[id,await get(id,'pictures')])));
          validate(book,loaded);
          data=book;images=loaded;rev=revision;previous=old||null;
          db.onversionchange=()=>db.close();
          return;
        }
      }catch(e){
        blocked=true;warning='本地资料读取异常，已保护原资料。当前仅展示随附副本，请关闭其他窗口后重新打开。';
      }
    }
    const {d,imgs}=fromLegacy(travelData);
    validate(d,imgs);
    if(blocked){data=d;images=imgs;return}
    try{await commit(d,imgs,false);seeded=true}catch(e){
      warning='无法写入本地资料。仅在本页临时保存，请及时导出备份。';
      db?.close();db=null;data=d;images=imgs;rev=uid('r');
    }
  }
  function serialize(dedicated=false){
    const photos=Object.create(null);
    for(const id of refs(data))photos[id]=images.get(id);
    return JSON.stringify({app:'stary-world',version:5,release:'1.5',revision:rev,exportDate:new Date().toISOString(),journal:data,images:photos,...(dedicated?{autoFile:'stary-world-v1.5'}:{})});
  }
  return {init,commit,fromLegacy,parse,merge,validate,serialize,decode,get,pref:key=>get(key,'prefs'),setting,blank,
    get seeded(){return seeded},get writing(){return writing},get revision(){return rev},get canUndo(){return !!previous},get warning(){return warning},get blocked(){return blocked},
    async undo(){if(previous)await commit(structuredClone(previous),new Map(),false)}
  };
})();
