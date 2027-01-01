'use strict';
// Six local silhouettes share the same horizon. The chosen illustration never
// changes the stored point or determines a place's administrative region.
const Scenery=(()=>{
  const names={auto:'跟随城市',lake:'江南水岸',sea:'海滨灯塔',hill:'山城江桥',wall:'古城灯火',city:'都市天际',field:'草原星野'};
  const types=[
    ['lake','杭州 苏州 绍兴 嘉兴 湖州 宁波 南京 扬州 镇江 无锡 台州 常州 南昌 景德镇 金华 温州 抚州 咸宁 鄂州 黄冈 桂林 大理'],
    ['sea','大连 青岛 秦皇岛 威海 烟台 日照 舟山 香港 澳门 珠海 惠州 福州 厦门 汕头 海口 三亚 湛江 泉州 深圳 北海 海宁 高雄 釜山 济州 巴厘岛 普吉岛'],
    ['hill','重庆 贵阳 宜昌 甘孜 迪庆 黔东南 黔南 遵义 安顺 恩施 丽江 韶关 衡阳 泰安 张家口 张家界 昆明 拉萨 西宁 黄山 兰州 延边 成都 遵义'],
    ['wall','北京 西安 洛阳 大同 开封 平遥 敦煌 泉州 喀什 保定 淄博 潍坊 太原 邯郸 曲阜 京都 奈良'],
    ['field','呼和浩特 乌兰察布 包头 鄂尔多斯 锡林郭勒 呼伦贝尔 阿勒泰 伊犁 长春 吉林 齐齐哈尔 赤峰 张掖'],
    ['city','上海 天津 武汉 曼谷 广州 东莞 中山 长沙 株洲 首尔 东京 巴黎 伦敦 纽约 新加坡 重庆市']
  ].map(([k,s])=>[k,new Set(s.split(' '))]);
  function forCity(p){
    if(!p)return 'lake';
    const n=shortName(p.name);
    for(const [k,set] of types)if(set.has(n))return k;
    if(/内蒙古|新疆/.test(p.province))return 'field';
    if(/贵州|云南|四川|西藏|青海|重庆/.test(p.province))return 'hill';
    if(/陕西|山西/.test(p.province))return 'wall';
    if(/浙江|江苏|江西/.test(p.province))return 'lake';
    return 'city';
  }
  const choose=p=>ui.scene==='auto'?forCity(p):ui.scene;
  const art=new Map([['lake',SHORE_SVG]]);
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const path=(d,c,extra='')=>`<path d="${d}" fill="${c}" ${extra}/>`;
  const line=(d,c='#f0d49d',w=1,extra='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${extra}/>`;
  const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  const group=(x,y,k,html)=>`<g transform="translate(${x} ${y}) scale(${k})">${html}</g>`;
  const near='#0b1e33',dark='#08192a',gold='#ffd493',slate='#233e58',mist='#57768c';
  const hills=(y1=0,y2=0)=>group(0,y1,1,path('M0 86L54 72 112 81 158 68 258 111 330 101 378 119 436 124 524 116 553 124 629 92 710 101 774 80 825 89 886 49 916 64 975 42 1000 50V210H0Z','#53738c','opacity=".65"'))+
    group(0,y2,1,path('M0 96Q78 85 117 115T222 127L367 152 495 147 592 136 670 130 730 118 761 123 876 85 937 101 1000 75V204H0Z','#345670'));
  const waters=(seed=10)=>{
    const stripes=repeat(93,i=>{
      const x=(i*347+seed*17)%995,y=174+i*37%84,w=6+(i*23)%77;
      return line('M'+x+' '+y+'h'+w,i%3?'#b7d2d8':'#efcf94',i%5===0?1.7:.9,`opacity="${(.06+(i%7)*.039).toFixed(2)}"`);
    });
    return rect(0,166,1000,94,'url(#water)')+stripes;
  };
  const light=(x,y,r=25)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#shine)"/>`;
  const reflection=(x,y,k=1)=>group(x,y,k,repeat(13,i=>line('M'+(-4-(i*7)%13)+' '+i*5+'h'+(9+(i*13)%23),gold,1.65,`opacity="${(.6-i*.04).toFixed(2)}"`)));
  const pine=(x,y,k)=>group(x,y,k,path('M0 -64L-8 -44H-4L-13 -30H-7L-17 -14H-8L-20 -4H-2V0H2V-4H20L8 -14H17L7 -30H13L4 -44H8Z',dark));
  const vessel=(x,y,k)=>group(x,y,k,path('M-28 0Q-4 5 30 0L18 8H-17ZM0 -39L-20 -3H0ZM3 -29L17 -2H3Z',near)+line('M1 -42V2',near,1.7)+rect(4,-7,3,3,gold)+light(5,-5,10));
  function coast(){
    return path('M0 132Q130 120 226 147L400 155Q472 155 537 150L610 156 700 154 790 143 886 149 1000 127V172H0Z',mist)+
      path('M585 165L664 155 724 155 764 139 808 140 840 131 897 137 938 119 1000 109V171H585Z',slate)+waters(9)+
      path('M172 46L665 124 279 69Z','url(#beam)')+
      path('M0 104L24 123 72 127 108 140 146 126 174 135 210 138 225 151 267 154 301 182 260 190 206 188 135 198 80 194 0 223Z',near)+
      path('M0 163L35 178 84 169 145 191 178 189 203 204 90 219 23 241H0Z',dark)+
      group(172,143,1,
        path('M-19 0L-10 -79H10L19 0Z',near)+path('M-10 -79H-2L-5 -1H-19Z','#577083')+
        rect(-17,-84,34,5,dark)+rect(-12,-100,24,16,near)+rect(-8,-98,16,11,gold)+
        path('M-17 -101L0 -114 17 -101Z',dark)+line('M0 -111V-121M-15 -80V-91H15V-80M0 -87V-100',near,2)+
        repeat(3,i=>rect(-3,-65+i*21,4,8,gold))+rect(18,-19,29,23,dark)+path('M14 -18L32 -31 51 -18Z',near)+rect(24,-14,6,6,gold)+light(1,-93,39))+
      reflection(176,201,.76)+vessel(528,196,1.09)+vessel(676,170,.54)+
      repeat(4,i=>group([320,366,405,436][i],[52,73,36,57][i],[1,.78,.95,.56][i],line('M-13 -4Q-3 -6 0 2Q6 -6 15 -5',near,2)))+
      path('M799 215L836 204 875 190 902 187 913 173 953 166 1000 149V260H741Z',dark);
  }
  function bridge(){
    const blocks=repeat(29,i=>{
      const x=i*34,y=109+(i*31)%52-Math.floor(Math.abs(x-480)*.09);
      return rect(x,y,35,181-y,slate)+repeat(7,j=>rect(x+6+j*17%25,y+6+j*5,3,1.8,j%2?gold:'#8caeba'));
    });
    const tower=x=>group(x,0,1,path('M-11 173L-5 53H5L11 173H5L2 84H-2L-5 173Z',near)+line('M-6 53H6',gold,2)+light(0,53,15));
    return hills(-24,-20)+blocks+waters(2)+
      path('M0 76L42 90 86 130 126 125 178 175 235 182 278 212H0ZM1000 58L944 83 876 136 833 158 725 175 680 200H1000Z',near)+
      line('M52 132Q192 121 282 54Q502 193 722 54Q824 123 989 131','#9aafaf',2)+
      repeat(49,i=>{const x=61+i*18.5,y=x<282?132-78*((x-50)/232)**1.85:x>722?54+77*(1-((988-x)/266)**2):54+278*((x-282)/440)*(1-(x-282)/440);return line('M'+x+' '+y.toFixed(1)+'V137','#99aab1',.9)})+
      tower(282)+tower(722)+rect(58,134,912,10,near)+line('M60 134H962',gold,1.3)+
      repeat(38,i=>rect(65+i*24,135,2,2,'#ffce86'))+reflection(282,172)+reflection(722,172,.87)+vessel(584,192,.62)+
      path('M0 175L87 199 143 204 164 220 276 222 289 241 377 260H0ZM1000 167L898 177 856 215 729 225 670 260H1000Z',dark)+pine(67,209,1.18)+pine(97,213,.92)+pine(906,219,1.2);
  }
  function gate(x,y,k){
    const roof=(w,z)=>group(0,z,1,path(`M-${w} -6Q-${w-2} 3 -12 -18H12Q${w-2} 3 ${w} -6L${w-5} 2H-${w-5}Z`,near)+line(`M-${w} -6Q-${w-2} 3 -12 -18H12Q${w-2} 3 ${w} -6`,'#b4916e',1.5));
    return group(x,y,k,rect(-30,-37,60,38,dark)+rect(-24,-63,48,28,dark)+roof(52,-30)+roof(42,-56)+line('M0 -73V-88',near,2)+
      repeat(6,i=>rect(-24+i*9,-24,4,12,gold))+repeat(5,i=>rect(-20+i*9,-50,5,9,'#ebb575'))+light(0,-20,38));
  }
  function oldCity(){
    return hills(21,3)+path('M0 171L1000 146V260H0Z',slate)+
      repeat(21,i=>group(i*50,169+i*7%20,.71+(i%3)/8,path('M-38 6H42V-17H-38ZM-48 -15Q-20 -17 -9 -31H12Q20 -18 47 -15Z',slate)+rect(-20,-10,4,5,gold)))+
      group(779,157,.84,line('M0 -135V-159',near,2)+repeat(6,i=>group(0,-i*22,1-i*.088,rect(-23,-23,46,27,near)+path('M-38 -18Q-15 -19 -8 -29H8Q15 -19 38 -18L29 -15H-29Z',dark)+line('M-35 -18Q0 -12 35 -18','#ccaa7e',1)+repeat(4,j=>rect(-16+9*j,-11,4,8,gold)) )))+
      path('M0 135L275 142 680 161 1000 159V230H0Z',near)+
      repeat(65,i=>rect(i*16,128+Math.min(26,i*.6),10,13,near))+gate(215,145,1.39)+gate(551,158,.72)+gate(917,160,.82)+
      line('M0 156L680 179H1000','#43536b',2)+
      path('M158 230V192Q161 125 236 160Q267 168 267 199V230Z',dark)+
      path('M182 222V192Q182 164 212 164Q242 164 242 192V222Z','#8f674e')+light(212,202,47)+
      repeat(27,i=>rect(13+i*38,161+Math.min(21,i*1.22),5,8,'#e5aa69'))+
      path('M0 213L134 205 248 211 393 204 488 222 610 214 819 208 1000 199V260H0Z',dark)+
      path('M172 212L235 212 318 260H91Z',slate)+line('M202 219H225M183 226H246M163 237H255','#c29d76',2)+pine(58,213,1.06)+pine(692,216,1.13)+pine(733,215,.73);
  }
  function metro(){
    const towers=repeat(39,i=>{
      const x=i*27,y=68+(i*43)%77,wide=24+i%13;
      return rect(x,y,wide,170-y,i%3?slate:'#36536b')+
        repeat(Math.floor((163-y)/7),j=>repeat(4,k=>(i*7+j*2+k*5)%9>4?rect(x+4+k*5,y+4+j*7,2.5,2,(j+k)%4?'#95b5c2':gold):''));
    });
    return towers+rect(0,150,1000,22,near)+waters(4)+
      path('M154 165L182 37 213 165ZM248 165V64H277V165M705 165V59L748 27 756 165ZM794 165L803 39 824 14 838 165Z',near)+
      line('M213 160L182 37V12M721 50L748 27 756 165M823 15L836 163','#91b7ce',1.8)+
      repeat(17,i=>line('M808 '+(45+i*7)+'h'+(10+i*.9),'#88b0c6',1.2))+
      group(324,166,1,path('M-18 0L-3 -91H3L18 0Z',dark)+line('M0 -71V-152',near,4)+
        '<circle cy="-43" r="19" fill="#10243c"/><circle cy="-102" r="12" fill="#112940"/>'+
        line('M-17 -43Q0 -37 17 -43M-11 -102H11M0 -140V-153',gold,2)+light(0,-103,25))+
      repeat(11,i=>reflection(47+i*92,168,.45+i%5*.22))+
      path('M0 185L124 174 168 182 194 190 259 204 292 230 403 256H0ZM1000 186L849 195 699 230 605 260H1000Z',dark)+vessel(504,203,.8);
  }
  function prairie(){
    const tent=(x,y,k)=>group(x,y,k,path('M-42 0V-22L-7 -40H8L42 -22V0Z','#92a4aa')+
      path('M3 -38L42 -22V0H4Z','#3e5b6b')+line('M-42 -22H42M-42 -5H42',slate,3)+rect(-9,-20,17,20,near)+rect(-7,-18,12,18,gold)+light(0,-8,28)+line('M-6 -41H8',near,4));
    return hills(14,9)+
      path('M0 148Q188 90 371 134T706 124Q870 70 1000 111V260H0Z','#304e5d')+
      path('M0 122Q178 98 464 174Q670 235 1000 136V260H0Z','#1c3a48')+
      path('M0 192Q349 223 607 163T1000 125V260H0Z','#142f3c')+
      tent(223,166,.87)+tent(311,177,.54)+tent(764,155,.63)+
      line('M147 171V89M153 173V102',dark,3)+path('M148 92Q172 81 193 96L177 96 191 105Q170 96 148 106Z','#d4a76f')+
      path('M0 191Q249 171 500 221Q755 159 1000 177V260H0Z',near)+
      path('M0 202Q367 259 711 203Q815 184 1000 194V260H0Z',dark)+
      repeat(68,i=>group(i*15,223+(i*31)%36,.36+i%7*.12,line('M0 0L-6 -18M0 0L5 -12M0 0V-22','#203a44',1.4)))+
      pine(920,188,1.1)+pine(949,192,.88)+pine(71,202,.63)+pine(41,208,1.28)+light(421,204,36)+path('M415 209L419 198 421 201 424 192 429 209Z',gold);
  }
  const drawings={sea:coast,hill:bridge,wall:oldCity,city:metro,field:prairie};
  function image(key){
    if(!drawings[key])return SHORE_SVG;
    if(!art.has(key)){
      const s=`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="390" viewBox="0 0 1000 260" preserveAspectRatio="none">
        <defs>
          <linearGradient id="water" x2="0" y2="1"><stop stop-color="#658398"/><stop offset=".28" stop-color="#365976"/><stop offset="1" stop-color="#102840"/></linearGradient>
          <radialGradient id="shine"><stop stop-color="#ffd489" stop-opacity=".44"/><stop offset="1" stop-color="#f8be75" stop-opacity="0"/></radialGradient>
          <linearGradient id="beam"><stop stop-color="#ffd796" stop-opacity=".51"/><stop offset="1" stop-color="#fad99a" stop-opacity="0"/></linearGradient>
        </defs>${drawings[key]()}</svg>`;
      art.set(key,'data:image/svg+xml;base64,'+btoa(s));
    }
    return art.get(key);
  }
  function apply(p,selected=null){
    const key=choose(p),sky=$('#sky'),shore=$('#shore');
    sky.classList.toggle('still',!ui.motion);
    const view=Panorama.sceneFor(p,key);
    const subject=p?.id||'';
    const when=p?(selected||[visit(ui.tripStop),visit(ui.focusVisit)].find(v=>v&&v.place===p.id)||visitsAt(p.id)[0])?.date||'':'';
    Seasons.motion($('#scene-life'),ui.scene==='auto'&&p&&ui.art&&Editions.painted()&&ui.mode==='stars'?Panorama.profile(p,when):null,true);
    if(sky.dataset.view!==view||sky.dataset.subject!==subject||sky.dataset.choice!==ui.scene||sky.dataset.when!==when){
      const redraw=Editions.painted();
      sky.dataset.when=when;
      sky.dataset.subject=subject;sky.dataset.choice=ui.scene;
      sky.dataset.view=view;
      if(redraw&&Editions.painted())StarMap.redrawSky();
    }
    if(sky.dataset.scene===key)return;
    const prev=sky.dataset.scene;
    sky.dataset.scene=key;shore.src=image(key);
    if(prev&&!Editions.painted()&&ui.art&&ui.motion&&!reduceMotion()&&!sky.classList.contains('depth')){
      shore.animate([{transform:'translateY(6px)',opacity:.4},{transform:'translateY(0)',opacity:1}],{duration:560,easing:'ease-out'});
    }
  }
  const panel=()=>`<div class="scene-choice">${Object.entries(names).map(([id,name])=>btn('scene',
    (id==='auto'?icon('compass',25):`<img src="${Editions.sceneImage(id)}" alt="">`)+`<span>${name}</span>`,'scene-item'+(ui.scene===id?' chosen':''),id,`aria-pressed="${ui.scene===id}"`)).join('')}</div>`;
  return {image,apply,choose,forCity,names,panel};
})();
