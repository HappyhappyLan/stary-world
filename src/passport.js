'use strict';
const Passport=(()=>{
  const covers=[['松绿','#123e39','#edd3a2'],['酒红','#662536','#ffe0ac'],['午夜蓝','#172e50','#f2daa7'],['象牙白','#eee1be','#75452b']];
  const inks=['#225e61','#a34632','#355381','#873645','#755339','#2e6a50','#574173'];
  const engravings={
    武汉:'M-85 27H85M-85 18H5M-85 11H0M-82 18l8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7 8-7 8 7M-66 18v9m37-9v9 M8 26V8L-3 9 33-5 69 9 57 8v18M7 8h51M14 4v-9L1-4 33-17 65-4 51-5V3M14-5h37M18-11v-7L7-17 33-30 59-17 48-18v8M17-18h30M33-30v-9M23 26V12h20v14M33 14v12',
    杭州:'M-86 25h174M-72 25V10h44v15M-77 11l27-13 27 13ZM-66 5V-4h32V5M-73-4l23-11 23 11ZM-62-10v-9h24v9M-68-19l18-10 18 10ZM-50-29v-10M-13 24Q32-18 81 24M-6 24Q32-10 74 24M-50 12v10M-60 12v10M-40 12v10M7 10V4m12 1v-7m12 5v-8M-25 30h43m9 0h13',
    上海:'M-82 28H82M-74 27V0h16v27M-47 28l8-20m20 20-10-20M-38-5v-16h7v16M-34-29v-11M-34-22a5 5 0 1 1 .01 0M-34 10a9 9 0 1 1 .01 0M-7 27V-9l16-7v43M17 27v-49H35v49M21-17l5 7 5-7ZM45 27Q44-6 54-30L67-36Q56-8 65 27',
    青岛:'M-82 23q20-10 42-2t40 0 40 0 40 0M-82 30q20-10 42-2t40 0 40 0 40 0M-50 16l6-28h19l6 32m-28-24h23m-24 10h26M-51-13h33l-4-6h-25zM-41-19v-9h13v9M-45-28l11-7 11 7ZM-18-22L43-30M-18-19l61 4M9 3q7-9 17 0 7-10 15-7m6 14q6-7 12 0 4-8 10-7',
    重庆:'M-86 27L-68 7H-38L-24 19H39L64-8 86 25M-85-9H83M-62-8v15m0-16v-25m111 25v-25m0 25v15M-62-33Q-4 9 49-33L77-10M-62-33L-84-10M-31-15v6m54-6v6M-44-3h43l9 9h-52zM-36 0h5m5 0h5m5 0h5M-53 27V15h11v12M52 26V13h11v13'
  };
  const motifs={
    hill:'M-84 12H84M-84 21H84M-52 30V-36H-45V30M45 30V-36H52V30M-84 9Q-65 0-52-30M-45-30Q0 43 45-30M52-30Q65 0 84 9M-32-11v23M-17 2v10M0 6v6m17-10v10m15-23v23M-18 29h39',
    wall:'M-84 28V6h10v-5h9v5h10v-5h9v5h92v-5h9v5h10v-5h9v5h10v22ZM-39 3v-12h78V3M-52-9H52L26-21h-52ZM-30-19v-8h60v8M-41-27H41L0-40ZM-12 27v-5a12 12 0 0 1 24 0v5M-67 16h17m101 0h17',
    terrace:'M-83 27H83M-69 27V14H69V27M-48 14V2h96v12M-63 2Q-44 0-32-9h64Q44 0 63 2ZM-33-8v-7h66v7M-48-15l22-9h52l22 9ZM-19-25v-7h38v7M-29-32L0-40l29 8ZM-55 20h110M-29 5v7m14-7v7M0 5v7m15-7v7m14-7v7',
    hall:'M-84 31H84M-69 31v-9H69v9M-50 22V8H50v14M-61 8Q-25 4 0-16Q25 4 61 8ZM-35-2v-8h70v8M-45-10Q0-37 45-10ZM-30-19v-6h60v6M-40-25Q0-44 40-25ZM0-38v-4M-31 10v10m14-10v10M0 10v10m17-10v10m14-10v10',
    field:'M-85 16Q-55-8 0 10T85 8M-85 29H85M-43 29V14Q-15-18 19 14v15M-45 16h67M-18 28V21H-8v7M-12 0v-27l19 5-19 5M45-2v-23m-12 7 12-7 16 5M-69-13q10-10 17 0 8-11 17-6',
    sail:'M-85 25q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0M-42 12H33L20 22h-51ZM-1 8v-46M-7-30Q-24-8-32 5h25ZM5-26V5h21ZM38 9h36L64 19H44ZM53 5v-27L38 5ZM-78-22q10-7 16 4 10-10 18-3',
    peaks:'M-89 22L-53-18-41-7-12-39 17-5 39-27 87 22ZM-34-15l12-2 5 6 5-8 10 7 5-10M25-13l11-1 5 7 8-10M-72 31h48m14 0h31m10 0h24',
    cable:'M-86 26Q-24-7 5 12T85 8M-69-25L77 3M-23-16v9h42v26h-66V-7h24M-40-2h15V8h-15ZM-19-2h13V8h-13ZM0-2h13V8H0Z',
    rim:'M-85 28H85M-45 26l17-31 17 31M-28-5m-30 0a30 30 0 1 1 60 0a30 30 0 1 1-60 0M-58-5H2M-28-35v59M-49-26l42 42M-7-26l-42 42M10 26V4h17v22m5 0V-14h16v40m6 0V1h17v25M40-14v-7',
    spire:'M-86 28H86M-62 25V9h19v16m5 0v-39h25v39m4 0V2h19v23M26 25L34-12h8L50 25M38-25v-15M19-17Q38-32 57-17L42-12H34ZM62 25V8h10v17',
    valley:'M-85 21L-51-20-25 5 0-10 16 4M-85 28H85M35 26v-48M10 7l25-15L61 7ZM14-8l21-14L56-8ZM19-20l16-13L51-20ZM35-32v-7M17 11v15m36-15v15M-64 12h28',
    karst:'M-85 21q13-2 15-18t7-16q10-1 15 34 5-53 16-55 18-4 22 55 11-30 17-30t16 30Q29-24 41-24 55-23 59 21q13-28 24 0M-83 28h43m13 0h54m7 0h32',
    arch:'M-88 19H-56Q0-58 56 19H88M-80 27H-47Q0-44 47 27H80M-37 0v-9m16-3v-9M0-19v-9m21 16v-9m16 21v-9M-70 6v-17l9-7 9 7v17M61 5v-26m-8-1 8-8 8 8',
    boat:'M-82 26h164M-72 12Q-12 24 67 10l-15 12H-46ZM-39 14Q-38-9-17-9H17Q36-9 36 14M-17-9v22M-2-9v22M13-9v22M-56 5l-9-37m9 6-10 7-9-6M46-16q7-8 15 1 7-10 15-6',
    canal:'M-85 20H85M-77 20V-8l20-14 19 14v28m-44-28h48m-26 26V6h9v12M-32 17q27-48 55 0M-24 17q19-35 39 0M37 19V-17L55-32 76-17V19M32-16h48M48-5h9v9h-9ZM-70 30h49m12 0h43m8 0h31',
    temple:'M-81 28H81M-62 25V14l17-4v-8l8-4v-13l7 13 7 4v9h41V0l10-9 10-29 11 29 10 10v8l12 5v11M-18 6l18-23L18 6ZM-12 25V7H12v18M34 24V8h10v16M-53 14h31m46-9h30',
    kite:'M-79 26Q-60 9-29 18T37 20L64 2 79 14M-4-14L12-36 33-12 10 9ZM-4-14l37 2M12-36L10 9Q2 25-19 24M-62-22q11-9 18 2 8-10 18-3',
    falls:'M-84-2l31-27 23 17h47l22-18L80 5M-32-12Q-18-9-31 24M-15-12q11 10-4 36M2-12Q-6 5 3 24M17-12q-3 10 13 36M-78 28q11-6 22 0t22 0 22 0 22 0 22 0 22 0 22 0',
    train:'M-84 24H84M-76 14H58Q77 15 64 3L48-9H-75ZM-63 8V-3h15V8ZM-37 8V-3h15V8ZM-11 8V-3H4V8ZM16 8V-3h15V8ZM-65-15l30-22 20 18L5-35 29-15M-45 14v10m63-10v10'
  };
  const subjects={鄂州:'arch',黄冈:'boat',南昌:'terrace',潍坊:'kite',安顺:'falls',绍兴:'boat',成都:'canal',宜昌:'hill',黔东南:'terrace',大连:'sail',贵阳:'arch',绍兴市:'boat',株洲:'train',甘孜:'peaks',延边:'peaks',大同:'terrace',中山:'hill',韶关:'karst',咸宁:'canal',张家口:'peaks',惠州:'arch',吉林:'hill',洛阳:'karst',衡阳:'temple',遵义:'wall',南京:'wall',西安:'terrace'};
  const latin={鄂州:'Ezhou',黄冈:'Huanggang',延边:'Yanbian',黔南:'Qiannan',黔东南:'Qiandongnan',迪庆:'Diqing',甘孜:'Garze',咸宁:'Xianning',抚州:'Fuzhou',乌兰察布:'Ulanqab',恩施:'Enshi',株洲:'Zhuzhou',韶关:'Shaoguan',衡阳:'Hengyang',安顺:'Anshun',保定:'Baoding',潍坊:'Weifang',中山:'Zhongshan',大同:'Datong',张家口:'Zhangjiakou',秦皇岛:'Qinhuangdao',遵义:'Zunyi',宜昌:'Yichang'};
  const frames=['M-145 0a145 128 0 1 0 290 0a145 128 0 1 0-290 0Z','M-144-79L-78-124H78L144-79V79L78 124H-78L-144 79Z','M-120-114H120Q149-114 149-85V85Q149 114 120 114H-120Q-149 114-149 85V-85Q-149-114-120-114Z','M-140 109V-11C-140-162 140-162 140-11V109Z','M-146 0Q-157-122 0-122T146 0Q157 122 0 122T-146 0Z'];
  let s,choice=0;
  const wide=matchMedia('(min-width: 880px) and (min-height: 570px)');
  const emblems=[
    'M0-123L21-22 105 0 21 22 0 123-21 22-105 0-21-22ZM0-123V123M-105 0H105M-74-74L-22-39M74-74L22-39M-74 74L-22 39M74 74L22 39',
    'M-121 67Q0-24 121 67M-112 82Q0 2 112 82M-69 34V-4H69V34M-95-4Q-27-14 0-57Q27-14 95-4ZM-43-25V-49H43V-25M-68-49Q-21-60 0-88Q21-60 68-49ZM0-88V-112M-40 0V22M-18 0V16M18 0V16M40 0V22M-62 99H62',
    'M-108 13L-64-72 12-29 98-96 68 54-28 89-108 13M-64-72L-28 89 12-29 68 54',
    'M-128 47L-81-18-58 5 0-65 71 16 92-8 128 47M-29-29L-11-24 0-39 13-17 32-28M-117 60H117M-87 80H39M-26 100H59M-90-70Q-55-82-43-65Q-29-92 15-98Q-23-80-39-47Q-63-67-90-70Z'
  ];
  const landmarks={
    泰安:'peaks',北京:'hall',天津:'rim',曼谷:'temple',澳门:'spire',丽江:'peaks',苏州:'canal',嘉兴:'arch',呼和浩特:'field',恩施:'karst',长沙:'hill',秦皇岛:'sail',迪庆:'valley',抚州:'boat',福州:'canal',珠海:'sail',乌兰察布:'field',淄博:'terrace',黔南:'karst',香港:'city',深圳:'city',长春:'city',东莞:'city'
  };
  motifs.city='M-84 27H84M-72 27V-3H-52V27M-44 27V-23L-21-30V27M-12 27V-9H6V27M15 27L22-32L30-40L39 27M49 27V-17H70V27M-37-12V15M-30-12V15M56-9V13M63-9V13';
  // Hand-drawn line motifs share the small seal and print coordinates.
  Object.assign(engravings,{
    香港:'M-88 25Q-68 19-46 24T0 24T49 24T86 24M-74 13V-8H-58V12M-52 12V-24L-35-12V10M-51-20L-36 8-51-7-36-12M-26 12V-4H-10V12M-2 12H70L59 19H10ZM32 9V-38M26-34Q4-27 6 6H26ZM39-27Q56-19 61 5H39ZM9-14H26M7-4H26M39-9H54',
    深圳:'M-83 29H83M-70 26V-7H-51V26M-43 26V-19L-29-28-18-13V26M-8 26V6H8V26M17 26L27-26 32-41 37-26 47 26M27 23L32-22 37 23M54 26Q63-23 75 26M-35-8V13M-28-8V13',
    成都:'M-84 28Q-56 6-30 21T20 20T84 18M-34-12A11 11 0 1 1-17-26M34-12A11 11 0 1 0 17-26M-33-5Q-30-33 0-32Q31-33 33-5Q36 20 0 20Q-36 20-33-5ZM-23-4Q-13-18-9-4Q-11 9-23-4ZM23-4Q13-18 9-4Q11 9 23-4ZM-4 4H4L0 8ZM-67 11L-53-33M-58-15Q-82-17-79-28ZM57 11L67-31M64-18L81-25 64-11',
    大连:'M-85 28H85M-82 13H83M-60 22V-21H-54V22M55 22V-21H61V22M-83 11L-60-18M-53-18Q0 23 55-18L82 10M-42-9V13M-23-1V13M24-1V13M43-9V13M-18-19Q-6-25 0-17Q7-27 23-26',
    丽江:'M-85 19L-48-20-34-8-11-39 13-6 39-27 86 20M-26-18L-14-23-7-16 0-23M-75 28H80M-23 8a20 20 0 1 0 40 0a20 20 0 1 0-40 0M-3-12V28M-23 8H17M-17-6L11 22M11-6L-17 22M28 26V6L51-6 75 6H26M64 6V26',
    黄冈:'M-82 30Q-76-1-52-9L-23-8-8 8 15 13 25 28M-62-7V-22H-24V-8M-72-22Q-54-26-43-38Q-32-26-13-22ZM-43-20V-9M30 14H79L66 24H44ZM53 12V-13L35 7H53M27 30H83',
    秦皇岛:'M-86 15L-63-8H-24L-9 5 20 9 26 26M-62-8V-24H-53V-19H-44V-24H-35V-19H-24V-8M-47-8V-13M-15 25Q0 20 15 25T45 25T75 25M39 14L47-20H59L68 14ZM42-21H64V-27H42ZM47-27V-34H59V-27M-76 26H-34',
    西安:'M-82 28H82M-76 28V9H-28M28 9H76V28M-32 26V10H32V26M-38 10H38L28 1H-28ZM-25 0V-10H25V0M-31-10H31L22-18H-22ZM-18-18V-27H18V-18M-23-27L0-39 23-27ZM-8 26V15H8V26M-53 26V16H-42V26M43 26V16H54V26',
    贵阳:'M-84 18H84M-68 18V1H-45V18M-41 18V-3H17V18M-52-3H28L-12-19ZM-33-11V-22H9V-11M-42-22L-12-36 18-22ZM-22 17V4H-2V17M28 17Q49-16 74 17M-81 26H-40M-28 26H19M32 26H76',
    乌兰察布:'M-83 14Q-40-5 0 13T84 11M-79 27H78M-37 15V-18L-65-25-37-18-15-38-37-18-25 3M28 18V-9L4-18 28-9 43-29 28-9 41 8M65 10V-17L49-25 65-17 77-31 65-17 73-3'
  });
  function glyphFor(p){
    const name=shortName(p.name);
    if(Object.hasOwn(engravings,name))return engravings[name];
    const key=Object.hasOwn(landmarks,name)?landmarks[name]:Object.hasOwn(subjects,name)?subjects[name]:Panorama.profile(p).theme;
    return motifs[key]||motifs.valley;
  }
  function miniature(){
    const [,paper,foil]=covers[choice];
    return '<i class="me-book" aria-hidden="true" style="background-color:'+paper+';color:'+foil+'"><b>STARY</b><svg width="30" height="30" viewBox="-155 -155 310 310" fill="none" stroke="currentColor"><circle r="145"/><path d="'+emblems[choice]+'"/></svg><em>✦</em></i>';
  }
  async function init(){choice=(await Vault.pref('passport16').catch(()=>null))?.color||0}
  function holder(c,page,label,line,star){
    const ink='#244d47',gold='#966136';
    c.strokeStyle='#977647';c.lineWidth=1.6;c.strokeRect(47,48,706,944);c.strokeRect(54,55,692,930);
    label('S T A R Y   ·   W O R L D',400,136,24,gold);
    label('旅 行 者',400,197,42);label('H O L D E R',400,236,18,gold);
    c.save();c.beginPath();c.arc(400,397,115,0,Math.PI*2);c.fillStyle='#fffbef';c.fill();c.clip();
    if(s.avatar){
      const im=s.avatar,r=230/Math.min(im.width,im.height);c.drawImage(im,400-im.width*r/2,397-im.height*r/2,im.width*r,im.height*r);
    }else label(Array.from(data.profile.name)[0]||'星',400,430,96);
    c.restore();c.beginPath();c.arc(400,397,124,0,Math.PI*2);c.stroke();
    label(data.profile.name,400,603,58,ink,undefined,570);
    label(data.profile.slogan||'✦',400,670,31,gold,'Georgia, KaiTi, serif',570);
    line('M190 731H368M432 731H610',gold,1);star(400,730,10,gold);
    label('首次记录   /   FIRST JOURNEY',400,802,22);
    label(page.first?shortName(place(page.first.place).name)+'   ·   '+dateLabel(page.first.date,'number'):'日期待补',400,872,35,ink,undefined,560);
    label('P E R S O N A L    E D I T I O N',400,944,16,gold);
  }
  function pageArt(page,no,total,color,positions){
    const cv=document.createElement('canvas');cv.width=1200;cv.height=1560;
    const c=cv.getContext('2d');c.scale(1.5,1.5);
    let seed=47;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const cover=page.type==='cover',intro=page.type==='intro';
    const [_,paper,foil]=covers[color],ink=cover?foil:'#295452',red=cover?foil:'#a04c35';
    function label(value,x,y,size,col=ink,font='Georgia,"SimSun",serif',max=700){
      c.fillStyle=col;c.font=size+'px '+font;c.textAlign='center';c.fillText(value,x,y,max);
    }
    function line(d,col=ink,width=2){
      c.strokeStyle=col;c.lineWidth=width;c.stroke(new Path2D(d));
    }
    function ellipse(x,y,r,ry,col,width=2){
      c.beginPath();c.ellipse(x,y,r,ry,0,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=width;c.stroke();
    }
    function star(x,y,r,col){
      c.save();c.translate(x,y);c.scale(r/10,r/10);c.fillStyle=col;
      c.fill(new Path2D('M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12'));c.restore();
    }
    c.fillStyle=cover?paper:'#f8efd9';c.fillRect(0,0,800,1040);
    const shade=c.createLinearGradient(0,0,800,0);
    for(const [p,a] of [[0,.25],[.022,.05],[.036,.17],[.055,.025],[.15,0],[.95,0],[1,.07]])shade.addColorStop(p,'rgba(36,19,10,'+a+')');
    c.fillStyle=shade;c.fillRect(0,0,800,1040);
    for(let j=0;j<38000;j++){
      c.fillStyle=random()<.5?'#56220a0d':'#ffffff10';c.fillRect(random()*800,random()*1040,random()*3,random()*2);
    }
    c.globalAlpha=.085;
    for(let i=0;i<42;i++){
      c.save();c.translate(409,526);c.rotate(i*Math.PI/42);ellipse(0,0,346,228,ink,1.2);c.restore();
    }
    c.globalAlpha=1;
    if(page.type==='holder')holder(c,page,label,line,star);
    else if(cover||intro){
      for(let d of [48,57]){c.strokeStyle=ink;c.lineWidth=d===48?2:1;c.strokeRect(d,d,800-2*d,1040-2*d)}
      for(let x of [56,744])for(let y of [56,984])star(x,y,14,ink);
      label('S T A R Y   ·   W O R L D',400,154,30);
      label(cover?'旅 行 护 照':'旅 行 足 迹',400,238,50);
      label(cover?'P  A  S  S  P  O  R  T':'C O L L E C T I O N    /    '+pad(page.number),400,285,21);
      c.save();c.translate(400,520);
      for(let r of [151,161,183])ellipse(0,0,r,r,ink,r===161?2:1.3);
      for(let i=0;i<72;i++){c.rotate(Math.PI/36);line('M0-165V-'+(i%3===0?179:172),ink,1.6)}
      const style=cover?color:2;
      if(style===2||style===0){
      c.globalAlpha=.65;
      for(let r of [55,110])ellipse(0,0,r,151,ink,1.3);
      for(let y of [-90,-50,0,50,90])ellipse(0,y,Math.sqrt(151*151-y*y),20,ink,1);
      }
      c.globalAlpha=1;c.lineJoin='round';
      line(emblems[style],ink,3.7);
      if(style===2)for(let [x,y,r] of [[-108,13,11],[-64,-72,14],[12,-29,32],[98,-96,12],[68,54,13],[-28,89,16]])star(x,y,r,ink);
      for(let [x,y,r] of [[-206,-138,7],[210,114,9],[199,-131,14],[-221,84,12]])star(x,y,r,ink);
      c.restore();
      label(cover?data.profile.name:page.country,400,807,55,ink,undefined,590);
      label(page.info,400,868,25,red,undefined,620);
      line('M255 921H370M430 921H545',ink,1.3);star(400,921,10,red);
    }else{
      label(page.country,400,63,30,ink,undefined,450);
      label('S T A R Y',115,60,17);label('Nº   '+pad(no),690,60,19);
      line('M64 85H736M64 966H736',ink,1.2);
      label('T R A V E L    S T A M P S',217,1006,17);
      label((page.region||page.country)+'   /   '+pad(no)+'  ·  '+pad(total),615,1006,20,ink,undefined,300);
      page.rows.forEach((v,r)=>{
        const i=page.slots?page.slots.indexOf(v):r;
        const p=place(v.place),name=shortName(p.name),code=Panorama.profile(p).seed;
        const col=inks[(code>>>8)%inks.length],offset=positions.get(v.id)||[0,0];
        const frame=frames[({武汉:0,杭州:0,重庆:1,上海:2,青岛:4,北京:3,西安:3})[name]??code%5];
        c.save();c.translate(222+356*(i%2)+offset[0],235+289*Math.floor(i/2)+offset[1]);
        c.rotate(((code%13)-6)*Math.PI/180);c.scale(.93,.93);
        c.lineCap='round';c.lineJoin='round';c.globalAlpha=.92;
        line(frame,col,4.3);c.save();c.scale(.946,.936);line(frame,col,1.7);
        c.scale(.96,.96);c.setLineDash([1,6]);line(frame,col,2);c.restore();
        label(cap(name,12),0,-48,33,col,undefined,164);
        c.save();c.translate(0,-1);
        line(glyphFor(p),col,2.8);
        c.restore();
        star(-104,-5,8,col);star(104,-5,8,col);
        line('M-91 39H91M-86 71H86',col,1.9);
        label(dateLabel(v.date,'number'),0,63,25,col,undefined,175);
        label((cityEn(p)||(Object.hasOwn(latin,name)&&latin[name])||p.country).toUpperCase(),0,91,15,col,undefined,136);
        c.globalAlpha=.43;c.fillStyle='#fcf1db';
        for(let z=0;z<1600;z++)c.fillRect(random()*300-150,random()*260-130,random()*3,random()*2);
        c.restore();
      });
    }
    return cv;
  }

  // A local image-based PDF. No fonts, uploads or print server required.
  async function pdf(book){
    const out=[],offset=[0];let n=0;
    const add=x=>{const bytes=typeof x==='string'?new TextEncoder().encode(x):x;out.push(bytes);n+=bytes.length};
    const obj=(i,text)=>{offset[i]=n;add(i+' 0 obj\n'+text+'\n')};
    const end=()=>add('endobj\n');
    add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');end();
    const count=book.pages.length;
    obj(2,'<< /Type /Pages /Count '+count+' /Kids ['+book.pages.map((_,i)=>(i*3+3)+' 0 R').join(' ')+'] >>');end();
    for(let i=0;i<count;i++){
      if(book!==s)return;
      $('#pp-pdf').textContent='制作中 '+(i+1)+' / '+count;
      const cv=pageArt(book.pages[i],i+1,count,book.color,book.positions);
      const blob=await new Promise(done=>cv.toBlob(done,'image/jpeg',.94));
      const img=new Uint8Array(await blob.arrayBuffer()),j=i*3+3;
      cv.width=cv.height=1;
      obj(j,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 520] /Resources << /XObject << /Picture '+(j+2)+' 0 R >> >> /Contents '+(j+1)+' 0 R >>');end();
      const draw='q 400 0 0 520 0 0 cm /Picture Do Q\n';
      obj(j+1,'<< /Length '+draw.length+' >>\nstream');add(draw+'endstream\n');end();
      obj(j+2,'<< /Type /XObject /Subtype /Image /Width 1200 /Height 1560 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream');
      add(img);add('\nendstream\n');end();
    }
    const pos=n;
    add('xref\n0 '+offset.length+'\n0000000000 65535 f \n');
    offset.slice(1).forEach(x=>add(String(x).padStart(10,'0')+' 00000 n \n'));
    add('trailer\n<< /Size '+offset.length+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n');
    if(book===s)saveBlob(new Blob(out,{type:'application/pdf'}),'Stary-Passport-'+today()+'.pdf');
  }
  function pages(){
    const rows=chronologicalRows(data.visits.filter(v=>v.date)).concat(data.visits.filter(v=>!v.date));
    const countries=keys(rows.map(v=>place(v.place).country));
    const count=vs=>new Set(vs.map(v=>v.place)).size+' 城   ·   '+vs.length+' 枚纪念章';
    const list=[{type:'cover',info:countries.length+' 国   ·   '+count(rows)},{type:'holder',first:rows.find(v=>v.date)}];
    for(const [i,country] of countries.entries()){
      const local=rows.filter(v=>place(v.place).country===country);
      list.push({type:'intro',country,number:i+1,info:count(local)});
      for(let j=0;j<local.length;j+=6){
        const batch=local.slice(j,j+6);
        const slots=Array(6).fill(null);
        for(const row of batch){
          const spot=s.order.get(row.id);
          if(Number.isInteger(spot)&&spot>=0&&spot<6&&!slots[spot])slots[spot]=row;
        }
        for(const row of batch)if(!slots.includes(row))slots[slots.indexOf(null)]=row;
        list.push({type:'page',country,slots,rows:slots.filter(Boolean)});
      }
    }
    if(!s.region)return list;
    const filtered=rows.filter(v=>regionName(place(v.place).country,place(v.place).province)===s.region);
    const result=[];
    for(let j=0;j<filtered.length;j+=6)result.push({type:'page',country:s.region,region:s.region,rows:filtered.slice(j,j+6)});
    return result;
  }
  async function remember(){
    const prefs={single:s.single,color:s.color,positions:[...s.positions],order:[...s.order]};
    try{await Vault.setting('passport16',prefs)}catch{toast('护照排版仅在本页有效')}
  }
  const art=i=>pageArt(s.pages[i],i+1,s.pages.length,s.color,s.positions);
  function halt(){
    if(!s)return;
    s.flip?.dispose();s.flip=null;s.grab=null;
  }
  function paired(){return wide.matches&&!s.single&&!s.region&&!s.edit}
  function start(i){return paired()&&i?i-(i%2===0?1:0):i}
  function next(dir){
    if(!paired())return s.i+dir;
    return s.i===0?dir:dir<0?Math.max(0,start(s.i)-2):start(s.i)+2;
  }
  function renderPage(prepared=null){
    halt();
    const page=s.pages[s.i],area=$('#pp-sheet');
    const other=$('#pp-other'),book=$('#pp-book'),spread=paired()&&s.i>0;
    const left=start(s.i),mate=left===s.i?left+1:left;
    const show=spread&&mate<s.pages.length;
    modal.classList.toggle('spread-book',!!show);
    other.hidden=!show;other.replaceChildren();
    book.classList.toggle('right-focus',!!show&&s.i!==left);
    $('#pp-layout').hidden=!wide.matches||!!s.region||s.edit;
    $('#pp-layout').textContent=s.single?'双页':'单页';
    $('[data-act="ppPng"]').innerHTML=icon('download',15)+(show?'存第 '+pad(s.i+1)+' 页':'存本页');
    s.pick=null;
    area.classList.toggle("pp-edit",!!s.edit);
    area.replaceChildren(prepared||art(s.i));
    area.setAttribute('aria-label',page.type==='cover'?'旅行护照封面':page.type==='holder'?'旅行者扉页':page.country+' · 第 '+(s.i+1)+' 页');
    $('#pp-no').value=s.i;
    $('#pp-prev').disabled=s.i===0;$('#pp-next').disabled=next(1)>=s.pages.length;
    $('#pp-move').hidden=!page.rows||!!s.region;
    $('#pp-move').textContent=s.edit?'完成排版':'调整章位';
    $('#pp-swatches').hidden=page.type!=='cover';
    for(const b of $$('#pp-swatches button'))b.setAttribute('aria-pressed',String(+b.dataset.id===s.color));
    $('#pp-tip').textContent=page.type==='cover'?'选一款封皮，轻触或左滑翻开':page.type==='intro'?'轻触查看 '+page.country+' 的足迹':s.edit?'拖动印章，或先选章再点目标位置':'点印章回到手账 · 左右拖动翻页';
    if(page.type==='holder')$('#pp-tip').textContent='旅行者扉页 · 头像和签名随个人资料更新';
    if(show){
      other.append(art(mate));
      other.setAttribute('aria-label','第 '+(mate+1)+' 页');
      if(page.rows)$('#pp-tip').textContent='点章回到手账 · 下方页码选择要排版或保存的一页';
      const pairedPage=s.pages[mate];
      if(pairedPage.rows)stampButtons(pairedPage,other);
      else other.insertAdjacentHTML('beforeend',btn('ppTurn','','pp-open','1','aria-label="翻开下一页"'));
    }
    if(!page.rows){
      area.insertAdjacentHTML('beforeend',btn('ppTurn','','pp-open','1','aria-label="翻开下一页"'));return;
    }
    stampButtons(page,area);
  }
  function stampButtons(page,area){
    const slots=page.slots||page.rows;
    function move(from,to){
      if(from!==to){
        [slots[to],slots[from]]=[slots[from],slots[to]];
        slots.forEach((row,i)=>{if(row)s.order.set(row.id,i)});
        page.rows=slots.filter(Boolean);
      }
      remember();renderPage();
    }
    slots.forEach((v,i)=>{
      if(!v&&!s.edit)return;
      const name=v?place(v.place).name+' '+dateLabel(v.date):'空白位置 '+(i+1);
      const b=document.createElement('button');b.className=v?'pp-hit':'pp-blank';b.dataset.id=v?.id||'';b.dataset.slot=i;
      b.setAttribute('aria-label',name);b.title=name;
      b.style.left=(5.5+44.5*(i%2))+'%';b.style.top=(8.7+27.8*Math.floor(i/2))+'%';
      b.onclick=()=>{
        if(!s||s.swiped||s.flip)return;
        if(!s.edit){halt();s=null;openVisit(v.id);return}
        if(!s.pick){
          if(v){s.pick=b;b.classList.add('picked')}
          return;
        }
        move(Number(s.pick.dataset.slot),i);
      };
      b.onpointerdown=e=>{
        if(!s.edit||!v)return;
        const x=e.clientX,y=e.clientY,pos=s.positions.get(v.id)||[0,0],scale=800/area.clientWidth;
        let dest=i,offset=pos;
        b.setPointerCapture(e.pointerId);
        b.onpointermove=ev=>{
          if(!b.hasPointerCapture(e.pointerId))return;
          const dx=ev.clientX-x,dy=ev.clientY-y;
          if(Math.hypot(dx,dy)<4&&!s.swiped)return;
          s.swiped=true;
          const clamp=(x,n)=>Math.max(-n,Math.min(n,x));
          const px=pos[0]+dx*scale,py=pos[1]+dy*scale;
          const col=Math.max(0,Math.min(1,Math.round(i%2+px/356)));
          const row=Math.max(0,Math.min(2,Math.round(Math.floor(i/2)+py/289)));
          dest=col+row*2;
          offset=[clamp(px-(col-i%2)*356,24),clamp(py-(row-Math.floor(i/2))*289,12)];
          b.style.translate=dx+'px '+dy+'px';b.classList.add('picked');
          for(const el of $$('[data-slot]',area))el.classList.toggle('target',Number(el.dataset.slot)===dest);
        };
        b.onpointerup=()=>{
          if(!s?.swiped)return;
          s.positions.set(v.id,offset);move(i,dest);
          setTimeout(()=>{if(s)s.swiped=false},80);
        };
        b.onpointercancel=()=>{if(s){s.swiped=false;renderPage()}};
      };
      area.append(b);
    });
  }
  function build(i){
    s.pages=pages();s.i=Math.min(i,s.pages.length-1);
    $('#pp-no').innerHTML=s.pages.map((p,k)=>option(k,pad(k+1)+' / '+pad(s.pages.length)+' · '+(p.type==='cover'?'封面':p.type==='holder'?'旅行者扉页':p.type==='intro'?p.country+' 卷首':cap(shortName(place(p.rows[0].place).name),6)+'等'),s.i)).join('');
    renderPage();
  }
  const animate=()=>ui.motion&&!reduceMotion();
  function finishFlip(leaf,forward){
    const book=s;book.flip=leaf;
    leaf.settle(forward,()=>{if(book.flip===leaf)book.flip=null});
  }
  function turn(by,drag=null,absolute=false){
    if(!s)return;
    const k=absolute?s.i+Number(by):next(Number(by));
    if(!Number.isInteger(k)||k<0||k>=s.pages.length||k===s.i)return;
    if(paired()&&(s.i||k===0)&&!drag?.leaf){
      halt();
      const old=start(s.i),flip=old!==start(k)&&animate(),dir=Math.sign(by);
      const previous=flip?$$('#pp-book > div:not([hidden]) canvas').sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x):[];
      s.i=k;s.edit=false;renderPage();
      if(flip&&previous.length===2&&$('.spread-book')){
        const leaves=$$('#pp-book > div:not([hidden]) canvas').sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x);
        const moving=dir>0?1:0,back=1-moving;
        const oldFace=previous[moving],newFace=leaves[back],host=$('#pp-book');
        const layer=document.createElement('div');layer.className='bound-turn '+(dir>0?'forward':'reverse');
        const oldStill=previous[back];oldStill.className='bound-still';layer.append(oldStill,oldFace);
        const reverse=document.createElement('canvas');reverse.width=1200;reverse.height=1560;reverse.getContext('2d').drawImage(newFace,0,0);layer.append(reverse);
        host.append(layer);
        const animation=layer.animate([{transform:'rotateY(0)'},{transform:'rotateY('+(dir*-88)+'deg) scaleY(1.035)',offset:.49},{transform:'rotateY('+(dir*-180)+'deg)'}],{duration:680,easing:'cubic-bezier(.38,.04,.25,1)'});
        host.append(oldStill);oldStill.style.left=dir>0?'0':'50%';
        const job=s.flip={dispose(){layer.remove();oldStill.remove();animation.cancel()}};
        animation.onfinish=()=>{job.dispose();if(s?.flip===job)s.flip=null};
      }
      return;
    }
    const area=$('#pp-sheet'),from=$('canvas',area),to=drag?.to||art(k);
    const dir=Math.sign(by),cover=s.pages[Math.min(k,s.i)].type==='cover';
    const leaf=drag?.leaf||(animate()?PageTurn.create(area,from,to,dir,.92,cover):null);
    if(s.flip===leaf)s.flip=null;
    s.i=k;s.edit=false;renderPage(to);
    if(leaf)finishFlip(leaf,true);
  }
  function gestures(area){
    const book=s;
    area.onpointerdown=e=>{
      if(book!==s||!e.isPrimary||e.button!==0)return;
      s.swiped=false;
      if(s.edit||s.flip)return;
      const rect=area.getBoundingClientRect();
      s.grab={id:e.pointerId,x:e.clientX,y:e.clientY,w:rect.width,at:e.timeStamp,where:(e.clientY-rect.top)/rect.height};
    };
    area.onpointermove=e=>{
      const g=book.grab;
      if(book!==s||!g||g.id!==e.pointerId||s.edit)return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(!g.dir){
        if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
        if(Math.abs(dx)<Math.abs(dy)*1.15){s.grab=null;return}
        const dir=dx<0?1:-1,k=next(dir);
        s.swiped=true;
        if(k<0||k>=s.pages.length){s.grab=null;return}
        g.dir=dir;
        area.setPointerCapture(e.pointerId);
        if(animate()&&!paired()){
          g.to=art(k);
          const cover=s.pages[Math.min(k,s.i)].type==='cover';
          s.flip=g.leaf=PageTurn.create(area,$('canvas',area),g.to,dir,g.where,cover);
          g.leaf.mount();
        }
      }
      g.leaf?.draw(Math.min(.975,Math.max(0,-g.dir*dx/g.w*.83)));
    };
    function end(e,cancel){
      const g=book.grab;
      if(book!==s||!g||g.id!==e.pointerId)return;
      s.grab=null;
      if(!g.dir)return;
      const distance=(g.x-e.clientX)*g.dir;
      const flick=distance>26&&distance/Math.max(1,e.timeStamp-g.at)>.45;
      const complete=!cancel&&(distance>Math.min(85,g.w*.21)||flick);
      if(complete)turn(g.dir,g);
      else if(g.leaf)finishFlip(g.leaf,false);
      setTimeout(()=>{if(book===s&&!s.grab)s.swiped=false},280);
    }
    area.onpointerup=e=>end(e,false);
    area.onpointercancel=area.onlostpointercapture=e=>end(e,true);
  }
  async function open(id){
    if(!data.visits.length)return toast('点亮一座城市后就能领取纪念章。');
    const prefs=await Vault.pref('passport16').catch(()=>null);
    let avatar=null;
    if(photoSrc(data.profile.avatar))try{avatar=await Vault.decode(photoSrc(data.profile.avatar))}catch{}
    s={avatar,single:!!prefs?.single,positions:new Map(prefs?.positions),order:new Map(prefs?.order),color:prefs?.color||0,i:0,edit:false,region:''};
    const regions=keys(data.visits.map(v=>regionName(place(v.place).country,place(v.place).province))).sort((a,b)=>a.localeCompare(b,'zh'));
    const body='<div class="pp-main"><div class="pp-tools"><select id="pp-region" aria-label="按地区查看">'+option('','整本护照','')+regions.map(r=>option(r,r,'')).join('')+'</select>'+btn('ppLayout','单页','text-button','','id="pp-layout"')+btn('ppPng',icon('download',15)+'存本页','text-button')+btn('ppPdf','整本 PDF','text-button','','id="pp-pdf"')+'</div>'+
      '<div id="pp-book"><div id="pp-sheet" role="group"></div><div id="pp-other" role="group" hidden></div></div><div class="pp-nav">'+btn('ppTurn',icon('back'),'icon-button','-1','id="pp-prev" aria-label="上一页"')+'<select id="pp-no" aria-label="选择页码"></select>'+btn('ppTurn',icon('next'),'icon-button','1','id="pp-next" aria-label="下一页"')+'</div>'+
      '<div class="pp-note"><span id="pp-tip"></span><div id="pp-swatches">'+covers.map(([name,color],i)=>btn('ppColor','','',i,'style="background:'+color+'" aria-label="'+name+'" title="'+name+'"')).join('')+'</div>'+btn('ppMove','','text-button','','id="pp-move"')+'</div></div>';
    dialog('旅行护照',body,'','passport',()=>{halt();s=null});
    build(0);
    if(id){const index=s.pages.findIndex(p=>p.rows?.some(v=>v.id===id));if(index>=0){s.i=index;renderPage()}}
    $('#pp-no').onchange=e=>turn(Number(e.target.value)-s.i,null,true);
    $('#pp-region').onchange=e=>{s.region=e.target.value;s.edit=false;build(0)};
    gestures($('#pp-sheet'));gestures($('#pp-other'));
  }
  document.addEventListener('keydown',e=>{
    if(!s||!$('#pp-sheet')||$('.pp-main').inert||e.target.matches('select,input'))return;
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
  });
  Object.assign(actions,{passport:open,ppTurn:(by,b)=>{if(!s?.swiped||!b?.classList.contains('pp-open'))turn(by)},
    ppLayout:()=>{s.single=!s.single;renderPage();return remember()},
    ppColor:i=>{choice=s.color=+i;const mini=$('.me-book');if(mini)mini.outerHTML=miniature();renderPage();return remember()},
    ppMove:()=>{s.edit=!s.edit;renderPage()},
    ppPng:()=>{const no=s.i+1;$('#pp-sheet canvas').toBlob(b=>saveBlob(b,'Stary-Passport-'+pad(no)+'.png'))},
    ppPdf:async()=>{
      halt();const book=s;
      if(book.region){book.region='';$('#pp-region').value='';build(0)}
      $('.pp-main').inert=true;
      try{await pdf(book)}finally{if(s===book){$('.pp-main').inert=false;$('#pp-pdf').textContent='整本 PDF'}}
    }
  });
  wide.addEventListener('change',()=>{if(s&&$('#pp-book'))renderPage()});
  return {open,init,miniature,glyphFor};
})();
