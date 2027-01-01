'use strict';
// Shared vocabulary. Visits are dated memories, places are stable map points.
const APP_TITLE = 'Stary World';
const CN = '中国';
const PROVINCES = Object.keys(chinaCities);
const $ = (query, el=document) => el.querySelector(query);
const $$ = (query, el=document) => Array.from(el.querySelectorAll(query));
const h = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = (prefix='x') => prefix+'_'+(globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2,13));
const pad = n => String(n).padStart(2,'0');
const dateString = d => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const today = () => dateString(new Date());
const yearNow = () => new Date().getFullYear();
const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v);
const keys = xs => [...new Set(xs.filter(Boolean))];
const cap = (s,n) => Array.from(s||'').length>n ? Array.from(s).slice(0,n).join('')+'…' : s;
const compact = s => String(s||'').normalize('NFKC').toLowerCase().replace(/[\s#·，,。\-._'’]/g,'');
const shortName = s => (s||'').replace(/(?:土家族苗族|苗族侗族|布依族苗族|朝鲜族|藏族羌族|藏族|彝族|傣族|白族|哈尼族彝族|壮族苗族|傈僳族|回族|蒙古族藏族|蒙古族|哈萨克|柯尔克孜)?自治州$/,'').replace(/(特别行政区|地区|市)$/,'')||s;
const regionName = (country,prov) => country===CN && prov && prov!=='其他' ? prov : country;
const tagsFrom = text => keys(Array.from((text||'').matchAll(/[#＃]([^#＃\s]+)/gu),x=>x[1]));
const plainText = v => v.text.replace(/[#＃][^#＃\s]+/gu,'').trim();
const visitTags = v => keys([...tagsFrom(v.text),...(v.tags||[])]);
const seasons = ['春','夏','秋','冬'];
const seasonOf = date => {
  if(!date) return '';
  if(date[5]==='S') return seasons[Number(date[6])-1]||'';
  const m=Number(date.slice(5,7));
  return m ? seasons[Math.floor((m%12)/3+3)%4] : '';
};
function dateLabel(date,mode='long'){
  if(!date)return '日期待补';
  const [y,m,d]=date.split('-');
  if(!m)return y+' 年';
  if(m.startsWith('S'))return y+' 年'+seasonOf(date);
  if(mode==='number')return date.replaceAll('-','.');
  if(mode==='short')return d?m+'.'+d:y+'.'+m;
  return y+' 年 '+Number(m)+' 月'+(d?' '+Number(d)+' 日':'');
}
function validateDate(d){
  if(!d)return true;
  if(!/^\d{4}(-(0[1-9]|1[012])(-[0-3]\d)?|-S[1-4])?$/.test(d))return false;
  if(!isDay(d))return true;
  const x=new Date(d+'T12:00:00');
  return Number.isFinite(+x)&&dateString(x)===d;
}
const dateOrder = d => d?.includes('-S')?d.slice(0,5)+['','03','06','09','12'][Number(d[6])]:d||'';
const recentFirst = (a,b)=>dateOrder(b.date).localeCompare(dateOrder(a.date))||String(b.created||'').localeCompare(String(a.created||''));
const inOrder = (a,b)=>-recentFirst(a,b);
const dayNum=d=>Math.floor(Date.parse(d+'T00:00:00Z')/86400000);
function rangeLabel(rows){
  const dates=rows.map(v=>v.date).filter(Boolean).sort((a,b)=>dateOrder(a).localeCompare(dateOrder(b)));
  if(!dates.length)return '日期待补';
  const a=dates[0],b=dates.at(-1);
  if(a===b)return dateLabel(a,'number');
  return dateLabel(a,'number')+' — '+dateLabel(b,isDay(a)&&isDay(b)&&a.slice(0,4)===b.slice(0,4)?'short':'number');
}
function tripDays(rows){
  if(!rows.length||!rows.every(v=>isDay(v.date)))return 0;
  const ds=rows.map(v=>dayNum(v.date));
  return Math.max(...ds)-Math.min(...ds)+1;
}
function distance(a,b){
  const k=Math.PI/180;
  const v=Math.sin((b.lat-a.lat)*k/2)**2+Math.cos(a.lat*k)*Math.cos(b.lat*k)*Math.sin((b.lng-a.lng)*k/2)**2;
  return 12742*Math.asin(Math.min(1,Math.sqrt(v)));
}
const coordsOK=(lat,lng)=>Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180;
const coordsText=p=>Math.abs(p.lat).toFixed(3)+'°'+(p.lat<0?'S':'N')+'  '+Math.abs(p.lng).toFixed(3)+'°'+(p.lng<0?'W':'E');
function provinceName(val){
  if(!val||val==='其他')return '';
  return PROVINCES.find(p=>p===val)||PROVINCES.find(p=>p.replace(/(省|市|壮族自治区|回族自治区|维吾尔自治区|自治区|特别行政区)$/,'')===val)||val;
}
const normCountry=s=>({'大韩民国':'韩国','中华人民共和国':'中国','蒙古':'蒙古国','中国大陆':'中国','美利坚合众国':'美国'}[s]||s);
const countries=keys([CN,...ATLAS.land.map(row=>row[0])]).sort((a,b)=>a===CN?-1:b===CN?1:a.localeCompare(b,'zh'));
const BASE_CITIES=WORLD_CITIES.map(([name,province,country,lat,lng,en,pop])=>({name,province,country,lat,lng,en,pop}));
for(const row of allCities){
  const found=BASE_CITIES.find(c=>c.country===CN&&shortName(c.name)===shortName(row.city)&&(!c.province||c.province===row.province));
  if(found){
    Object.assign(found,{name:row.city,province:row.province,lat:row.lat,lng:row.lng});
  }else BASE_CITIES.push({name:row.city,province:row.province,country:CN,lat:row.lat,lng:row.lng,en:'',pop:10000});
}
const placeMatch=(a,b)=>{
  if(a.country!==b.country||compact(shortName(a.name))!==compact(shortName(b.name)))return false;
  if(a.province&&b.province&&a.province!==b.province&&a.country===CN)return false;
  return distance(a,b)<110||(a.country===CN&&a.province&&a.province===b.province);
};
const cityEn=p=>p.en||BASE_CITIES.find(c=>placeMatch(c,p))?.en||'';
const placeFields=p=>({name:p.name.trim(),country:p.country.trim(),province:(p.province||'').trim(),lat:+p.lat,lng:+p.lng,en:p.en||''});
function cityLabel(p){
  const city=shortName(p.name);
  const context=p.country===CN&&p.province&&shortName(p.province)!==city?p.province:p.country;
  return [context,city].filter(Boolean).join(' · ');
}
function wordForms(p){
  return [shortName(p.name),p.name,p.en,p.province,p.country,p.country+p.name,p.province+p.name].filter(Boolean).map(compact);
}
const catalog=BASE_CITIES.map((p,i)=>({p,i,terms:wordForms(p)}));
function lookUp(text,limit=12,scope={}){
  const q=compact(text);
  const hits=[];
  for(const {p,i,terms} of catalog){
    if(scope.country&&p.country!==scope.country||scope.province&&p.province!==scope.province)continue;
    const priority=q?terms.findIndex(t=>t===q):-1;
    let rank=priority>=0&&priority<=2?0:terms.slice(0,3).some(t=>t.startsWith(q))?1:terms.slice(0,3).some(t=>t.includes(q))?2:terms.some(t=>t.includes(q))?3:4;
    if(rank<4)hits.push({p,i,rank});
  }
  hits.sort((a,b)=>a.rank-b.rank||b.p.pop-a.p.pop);
  const out=[];
  for(const item of hits){
    if(!out.some(t=>placeMatch(t.p,item.p)))out.push(item);
    if(out.length>=limit)break;
  }
  return out;
}
// Point-in-polygon on local Natural Earth coastlines. Always let the user correct the result.
function makeRegion(name,prov,type,coords){
  const rings=type==='Polygon'?[coords]:coords;
  return rings.map(poly=>{
    const min=[Infinity,Infinity],max=[-Infinity,-Infinity];
    for(const pt of poly[0])for(let i=0;i<2;i++){min[i]=Math.min(min[i],pt[i]);max[i]=Math.max(max[i],pt[i])}
    return {name,prov,poly,min,max};
  });
}
const landBounds=ATLAS.land.flatMap(([c,p,en,type,coords])=>makeRegion(c,p,type,coords));
const provinceBounds=ATLAS.provinces.flatMap(([p,type,coords])=>makeRegion(CN,p,type,coords));
function hasPoint([x,y],rings){
  const inside=ring=>{
    let test=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[i],[c,d]=ring[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)test=!test;
    }
    return test;
  };
  return inside(rings[0])&&!rings.slice(1).some(inside);
}
function regionAt(lat,lng){
  const pick=arr=>arr.find(r=>r.min[0]<=lng&&r.max[0]>=lng&&r.min[1]<=lat&&r.max[1]>=lat&&hasPoint([lng,lat],r.poly));
  const a=pick(landBounds);
  return {country:a?.name||'',province:a?.prov||(a?.name===CN?pick(provinceBounds)?.prov:'')||''};
}
function nearestCity(lat,lng,existing=[]){
  const region=regionAt(lat,lng);
  const here={lat,lng};
  let chosen,dist=Infinity;
  for (const p of [...existing,...BASE_CITIES]){
    if(region.country&&region.country!==p.country) continue;
    if(region.province&&p.province&&region.province!==p.province)continue;
    if(Math.abs(p.lat-lat)>2)continue;
    const d=distance(here,p);
    if(d<dist){chosen=p;dist=d}
  }
  const near=dist<(region.country?60:18);
  return {name:near?chosen.name:'',en:near?chosen.en||'':'',country:region.country||(near?chosen.country:''),province:region.province||(near?chosen.province:''),lat,lng,near:near?chosen:null,km:dist};
}
let data,images=new Map();
const place=id=>data.places.find(p=>p.id===id);
const visit=id=>data.visits.find(v=>v.id===id);
const visitsAt=id=>data.visits.filter(v=>v.place===id).sort(recentFirst);
const wished=id=>data.wishes.find(w=>w.place===id);
const pendingWishes=()=>data.wishes.filter(w=>!data.visits.some(v=>v.place===w.place));
const byYear=y=>data.visits.filter(v=>!y||v.date.startsWith(y));
const placesFor=vs=>keys(vs.map(v=>v.place)).map(place).filter(Boolean);
const allVisited=()=>placesFor(data.visits);
const photoSrc=id=>images.get(id)||'';
const photosFor=vs=>keys(vs.flatMap(v=>v.photos)).filter(id=>images.has(id));
function summary(vs=data.visits){
  const ps=placesFor(vs);
  return {places:ps,city:ps.length,country:keys(ps.map(p=>p.country)).length,province:keys(ps.filter(p=>p.country===CN&&PROVINCES.includes(p.province)).map(p=>p.province)).length,
    visit:vs.length,photo:photosFor(vs).length,days:keys(vs.map(v=>v.date).filter(isDay)).length};
}
function matchesDate(v,q){
  const y=v.date.slice(0,4),season=seasonOf(v.date);
  const aliases=[v.date,dateLabel(v.date),dateLabel(v.date,'number'),dateLabel(v.date).replaceAll(' ','')];
  if(season)aliases.push(y+'年'+season+'天',y+season+'季',y+'年'+season+'季');
  return aliases.some(k=>compact(k).includes(q));
}
function matchMemory(v,raw){
  const q=compact(raw);
  return matchesDate(v,q)||compact([v.spot,v.text,...visitTags(v)].filter(Boolean).join(' ')).includes(q);
}
function matchPlace(p,raw,rows=visitsAt(p.id)){
  const q=compact(raw);
  if(!q)return true;
  if(wordForms(p).some(t=>t.includes(q)))return true;
  if(compact(wished(p.id)?.text).includes(q)||p.echoes.some(e=>compact(e.text).includes(q)))return true;
  return rows.some(v=>matchMemory(v,q));
}
const orderVisits=ids=>ids.map(visit).filter(Boolean);
function suggestTrips(){
  const used=new Set(data.trips.flatMap(t=>t.stops));
  const candidates=data.visits.filter(v=>isDay(v.date)&&!used.has(v.id)).sort(inOrder);
  const groups=[];
  for(const row of candidates){
    const last=groups.at(-1)?.at(-1);
    if(!last||dayNum(row.date)-dayNum(last.date)>1)groups.push([]);
    groups.at(-1).push(row);
  }
  return groups.filter(vs=>placesFor(vs).length>=2).map(vs=>{
    // A pair of undated-in-the-day legacy stops can be suggested between two unambiguous days.
    // Work on the draft only. Never change a visit, its date or a saved trip.
    let byDistance=false;
    const span=(a,b)=>distance(place(a.place),place(b.place));
    for(let i=1;i<vs.length-2;i++){
      const [left,a,b,right]=vs.slice(i-1,i+3);
      if(a.created||b.created||a.date!==b.date||left.date===a.date||right.date===a.date||
        vs[i-2]?.date===left.date||vs[i+3]?.date===right.date)continue;
      if(span(left,b)+span(a,right)+1<span(left,a)+span(b,right)){
        vs[i]=b;vs[i+1]=a;byDistance=true;
      }
    }
    const ps=placesFor(vs),labels=ps.map(p=>shortName(p.name));
    const jiangnan=labels.length===5&&['上海','苏州','杭州','嘉兴','绍兴'].every(c=>labels.includes(c))&&tripDays(vs)===4;
    const title=jiangnan?'江南四日':labels.length<3?labels.join(' · '):labels[0]+'到'+labels.at(-1);
    return {id:'draft_'+vs[0].id,name:title,stops:vs.map(v=>v.id),text:'',cover:'',draft:true,byDistance,priority:jiangnan?1:0};
  }).filter(t=>!data.dismissed.includes(t.id)).sort((a,b)=>b.priority-a.priority||recentFirst(visit(a.stops[0]),visit(b.stops[0])));
}
const findTrip=id=>data.trips.find(t=>t.id===id)||suggestTrips().find(t=>t.id===id);
function yearFacts(year){
  const rows=byYear(String(year)).sort(inOrder),s=summary(rows),months=Array(12).fill(0);
  const seen=new Set(data.visits.filter(v=>v.date&&v.date.slice(0,4)<year).map(v=>v.place));
  const tags=new Map();
  for(const r of rows){
    if(r.date.length>=7&&r.date[5]!=='S')months[+r.date.slice(5,7)-1]++;
    for(const tag of visitTags(r))tags.set(tag,(tags.get(tag)||0)+1);
  }
  let longest=0,pair=[];
  for(const [i,p] of s.places.entries())for(const q of s.places.slice(i+1)){
    const len=distance(p,q);
    if(len>longest){longest=len;pair=[p,q]}
  }
  const fresh=s.places.filter(p=>!seen.has(p.id)).length;
  return {...s,rows,newCity:fresh,revisits:rows.length-fresh,months,tags:[...tags].sort((a,b)=>b[1]-a[1]),km:Math.round(longest),pair};
}
