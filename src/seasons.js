'use strict';
// Season is a visual cue, never inferred weather. A year alone stays neutral.
// For numeric months south of the equator the palette follows the local season.
const Seasons=(()=>{
  function at(p,date){
    const s=seasonOf(date);
    return p?.lat<0&&s&&!date.includes('-S')?seasons[(seasons.indexOf(s)+2)%4]:s;
  }
  function palette(base,profile,jade){
    if(!profile?.season)return base;
    const target=(jade?{
      春:['#c6dfd5','#e8e5cd','#ffe1ce','#fff4db','#b0b492','#719377','#386451','#214b46'],
      夏:['#9bcec5','#c2e1da','#faf2df','#fff3c9','#95bcab','#468874','#1f6358','#103e41'],
      秋:['#e5c49a','#f9deb2','#ffebcd','#fff2d1','#b59d7a','#966444','#704738','#483332'],
      冬:['#a7c8d9','#e8edeb','#f6ffff','#ffffff','#afc5cc','#7798a1','#3f6477','#203c54']
    }:{
      春:['#4a4369','#e596a4','#f7bda1','#fff0c2','#b76b7d','#754967','#442943','#291c34'],
      夏:['#16385f','#458d9f','#f89e66','#ffe5a9','#6c7081','#3a4359','#192f42','#102131'],
      秋:['#453554','#bf514f','#ffb648','#ffeb9d','#be5936','#713940','#482539','#28172d'],
      冬:['#16375b','#779fc7','#cbbace','#fbf6ee','#8091b2','#4e668c','#354d6b','#16253c']
    })[profile.season];
    const k=jade?.48:.49;
    return base.map((hex,i)=>'#'+[1,3,5].map(n=>Math.round(parseInt(hex.slice(n,n+2),16)*(1-k)+parseInt(target[i].slice(n,n+2),16)*k).toString(16).padStart(2,'0')).join(''));
  }
  function finish(a){
    const {person,ctx:c,w,h,unit:u,shore:y,isJade,thumb,frame,near,dark,mid,low,haze,rand,range,box,circle,poly,path,line,reflection,bank,boat,birds,smallPine}=a;
    const {name,theme,season,tropical}=person,light=isJade?'#ffdf99':'#ffc27b';
    const water=!['field','wall','peaks','valley','hall','gate','karst'].includes(theme);
    const scale=(left,top,size,fn)=>{
      c.save();c.translate(left,top);c.scale(size,size);fn();c.restore();
    };
    function arch(left,base,size){
      scale(left,base,size,()=>{
        box(-72,-15,144,15,dark);
        for(let i=-4;i<=4;i++){
          box(i*15-6,-13,12,13,near);
          box(i*15-5,-12,10,7,i%2?light:mid);
        }
        for(let k=-1;k<=1;k++){
          const x=k*49,T=k===0?-32:-23;
          box(x-17,T,34,-T-12,dark);
          for(let i=-2;i<=2;i++)box(x+5*i-1.5,T+3,3,5,light);
          poly([[x-28,T-4],[x-14,T-4],[x,T-13],[x+14,T-4],[x+28,T-4],[x+18,T+1],[x-18,T+1]],dark);
        }
        for(let j=-2;j<=2;j++){
          c.beginPath();c.arc(j*29,12,14,Math.PI,Math.PI*2);path(dark,3);
          line(j*29-14,0,j*29-14,12,dark,3);
        }
      });
    }
    function ship(x,y,s,sail){
      reflection(x,y,s*.6,s*.16,near);
      scale(x,y,s/100,()=>{
        poly([[-46,-10],[0,-8],[47,-14],[37,0],[-32,1]],dark);
        line(-38,-7,40,-9,light,1.1);
        if(sail){
          for(const [x,H] of [[-23,44],[0,62],[24,48]]){
            line(x,-8,x,-H-5,dark,1.4);
            c.beginPath();c.moveTo(x-10,-H+5);c.quadraticCurveTo(x+4,-H-12,x+10,-H+2);
            c.quadraticCurveTo(x+3,-H*.5,x+10,-14);c.lineTo(x-12,-12);c.quadraticCurveTo(x-4,-H*.4,x-10,-H+5);path('#b63d31');
            for(let b=0;b<4;b++)line(x-9,-H+6+(H-21)*b/4,x+8,-H+4+(H-21)*b/4,'#612634',1.1);
          }
        }else{
          for(let i=0;i<2;i++){
            box(-31+i*8,-18-i*7,62-i*16,9,dark);
            for(let j=0;j<8-i*2;j++)box(-29+j*7.5+i*8,-16-i*7,5,3.4,light);
          }
          line(4,-26,4,-35,dark,1.2);circle(4,-35,1.5,light);
        }
      });
    }
    function palms(left,right){
      for(let k=0;k<5;k++){
        const x=range(left,right)*w,H=u*range(.095,.216);
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-.06*H,y-H*.58,x+.08*H,y-H);path(dark,H*.045);
        for(let j=0;j<11;j++){
          const dx=H*(j-5)*.08,dy=range(-.24,.15)*H,top=y-H;
          c.beginPath();c.moveTo(x+.08*H,top);c.quadraticCurveTo(x+dx,top-.28*H,x+dx+.05*H,top+dy);
          c.quadraticCurveTo(x+dx*.68,top-.065*H,x+.08*H,top);path(dark);
        }
      }
    }
    function roof(x,Y,size){
      scale(x,Y,size/90,()=>{
        box(-29,-29,59,30,near);box(-17,-38,32,39,'#fae0ad');
        poly([[-35,-28],[-13,-46],[16,-46],[34,-28]],'#aa4832');
        for(let i=0;i<4;i++)box(i*10-19,-21,5,11,i%2?dark:light);
      });
    }
    // Local landmarks keep their silhouettes across all four palettes.
    if(name==='香港')ship(.44*w,y+.159*u,.227*u,true);
    if(name==='武汉'||name==='上海'||name==='宜昌')ship(.318*w,y+.103*u,.149*u,false);
    if(name==='深圳'){
      const x=w*.42,H=u*.472;
      poly([[x-.043*u,y],[x-.025*u,y-H*.79],[x,y-H],[x+.023*u,y-H*.8],[x+.04*u,y]],dark);
      for(let j=1;j<=8;j++)line(x-.031*u,y-.032*u*j,x+.029*u,y-.032*u*j,mid,.002*u);
      line(x,y-H,x,y,low,.002*u);
    }
    if(name==='重庆'){
      const deck=y+.044*u;
      for(let i=0;i<5;i++)box(w*.107*i,deck,.009*u,u*.053,near);
      box(0,deck,w*.46,.012*u,dark);
      scale(w*.27,deck-.002*u,u*.0023,()=>{
        for(let j=0;j<3;j++){
          const x=-68+46*j;
          box(x,-13,45,11,'#e6b272');box(x,-5,45,3,'#ae4530');
          for(let k=0;k<6;k++)box(x+2+7*k,-11,5.5,5,dark);
          line(x+3,-1,x+40,-1,near,2);
        }
      });
    }
    if(name==='青岛'||name==='大连'){
      for(let i=0;i<10;i++)roof(w*(.01+i*.042),y-u*range(.01,.04),u*range(.068,.155));
      bank(-1,.49*w,y+.018*u,.025*u,near,false);
      birds(w*.29,h*.35,u/300,dark);
    }
    if(name==='成都')arch(.43*w,y+.054*u,u/259);
    if(name==='西安'){
      const x=w*.24;
      for(let i=0;i<7;i++){
        const span=u*(.072-.006*i),top=y-u*(.19+i*.041);
        box(x-span,top,span*2,.05*u,near);box(x-span-.007*u,top,span*2+.014*u,.007*u,dark);
        box(x-.005*u,top+.015*u,.01*u,.019*u,light);
      }
      line(x,y-.436*u,x,y-.468*u,dark,.006*u);
    }
    if(name==='天津')ship(.368*w,y+.152*u,u*.128,false);
    if(name==='嘉兴')ship(.357*w,y+.101*u,u*.134,false);
    if(name==='曼谷'||name==='珠海'||name==='惠州'||name==='澳门')palms(0,.22);
    if(name==='乌兰察布'||name==='张家口'){
      for(let i=0;i<4;i++){
        const x=w*(.05+i*.113),height=u*(.18+.068*Math.cos(i*1.4));
        const base=h*.802;
        line(x,base,x,base-height,'#f5efd4',.007*u);
        for(let j=0;j<3;j++){
          const angle=j*2.094+i*.4;
          const r=height*.56,dx=Math.cos(angle),dy=Math.sin(angle);
          poly([[x,base-height],[x+r*dx,base-height+r*dy],[x+.32*r*dx-r*.088*dy,base-height+.32*r*dy+.088*r*dx]],'#fff5d9');
        }
      }
    }
    if(name==='潍坊'){
      for(let i=0;i<2;i++){
        const x=(.34+i*.08)*w,top=(.34+i*.068)*h,r=u*(i?.019:.03);
        c.beginPath();c.moveTo(x,top);c.quadraticCurveTo(x-.04*w,y-.083*h,w*.233,y);path(mid,u*.0017);
        poly([[x-r,top],[x,top-1.1*r],[x+r,top],[x,top+r*1.4]],'#c55838');
        poly([[x,top-r*1.1],[x+r,top],[x,top+r*1.4]],light);
      }
    }
    if(name==='安顺'){
      for(let i=0;i<38;i++){
        const x=w*.42+range(-.102,.102)*u,H=u*range(.08,.215);
        c.beginPath();c.moveTo(x,y-H);c.quadraticCurveTo(x+u*.015,y-H*.63,x+u*.012,y);path('#e3f8ff86',u*range(.002,.009));
        circle(x+.01*u,y,u*range(.007,.025),'#e6f4fe70',.012*u);
      }
    }
    // Keep nearby stops on the same trip visually distinct, including small
    // cities with no photographs. Features are motifs, not surveyed geometry.
    function stone(x,base,size,tiers=4){
      scale(x,base,size/100,()=>{
        for(let i=0;i<tiers;i++){
          const width=42-i*6,t=-i*16;
          box(-width*.61,t-16,width*1.22,17,dark);
          for(let k=-2;k<=2;k++)box(k*width*.188-1.6,t-11,3.2,7,k%2?light:mid);
          poly([[-width,t-18],[-width*.45,t-22],[0,t-30],[width*.45,t-22],[width,t-18],[width*.53,t-14],[-width*.53,t-14]],near);
          line(-width*.75,t-17,width*.75,t-17,mid,1);
        }
        line(0,-16*tiers-12,0,-16*tiers-26,dark,1.6);
      });
    }
    function grove(left,n,tall,col){
      for(let k=0;k<n;k++)smallPine(w*left+range(-.1,.1)*u,y+u*.018,u*tall*range(.54,1.15),col);
    }
    function viaduct(left,top,size,train){
      scale(left,top,size/260,()=>{
        box(-131,0,262,6,near);
        for(let j=0;j<7;j++){const x=-130+j*38;box(x,3,4,18,dark);box(x-3,4,10,3,near)}
        line(-130,-4,131,-4,near,1.2);
        if(train){
          box(-86,-14,128,12,dark);poly([[39,-14],[68,-4],[68,-2],[39,-2]],dark);
          for(let k=-81;k<39;k+=9)box(k,-11,6,4,light);
          line(-86,-5,47,-5,low,1);
        }else{
          for(const dir of [-1,1]){
            line(68*dir,16,68*dir,-58,dark,3.5);
            for(let i=0;i<7;i++)for(const sign of [-1,1])line(68*dir,-55+3*i,68*dir+(58-i*7)*sign,0,near,.9);
          }
        }
      });
    }
    function flyingGeese(x,top,t){
      for(let i=0;i<5;i++){
        const xx=x+(i-2)*t*.47,yy=top+Math.abs(i-2)*t*.27;
        c.beginPath();c.moveTo(xx-.2*t,yy-.14*t);c.quadraticCurveTo(xx,yy-.16*t,xx,yy);
        c.quadraticCurveTo(xx+.1*t,yy-.19*t,xx+.23*t,yy-.13*t);path(dark,.03*t);
      }
    }
    if(name==='洛阳'){
      // Weathered relief niches on the riverbank.
      const x=w*.256;
      scale(x,y+.02*u,u/320,()=>{
        poly([[-102,0],[-97,-51],[-80,-53],[-71,-78],[-37,-74],[-22,-98],[6,-88],[22,-69],[58,-64],[83,-12],[92,4]],near);
        for(let j=0;j<36;j++){
          const off=range(-69,46);line(off,-range(25,58),off+range(-9,7),-range(10,28),mid,range(.4,2));
        }
        for(let j=-2;j<=2;j++){
          const X=27*j-5,H=j===0?59:27;
          c.beginPath();c.arc(X,-H,j===0?17:9,Math.PI,2*Math.PI);c.lineTo(X+(j===0?17:9),0);c.lineTo(X-(j===0?17:9),0);path(dark);
          circle(X,-.98*H,H*.153,mid,H*.197);
          circle(X,-.45*H,H*.182,mid,H*.35);
          circle(X,-.14*H,H*.26,mid,.078*H);
        }
      });
    }
    if(name==='南京'){stone(.267*w,y,u*.301,6);grove(.24,9,.097,dark)}
    if(name==='大同'){stone(.205*w,y,u*.312,5);stone(.356*w,y,u*.268,4);grove(.284,14,.094,near)}
    if(name==='保定')arch(w*.28,y+.045*u,u/315);
    if(name==='黄冈'){stone(.265*w,y,u*.236,2);grove(.285,8,.092,near)}
    if(name==='鄂州'){viaduct(.29*w,y-.033*u,.55*u,false);flyingGeese(w*.4,h*.344,u*.071)}
    if(name==='福州'){stone(.266*w,y,.285*u,6);stone(.403*w,y,.228*u,6)}
    if(name==='抚州')arch(.61*w,y+.052*u,u/313);
    if(name==='淄博'){stone(.38*w,y,.186*u,4);flyingGeese(.47*w,h*.431,.066*u)}
    if(name==='苏州'){stone(.795*w,y,.24*u,6);grove(.925,8,.086,near)}
    if(name==='贵阳'){arch(.343*w,y+.023*u,u/231);stone(.343*w,y-.065*u,.19*u,3)}
    if(name==='黔东南'){
      for(let i=0;i<7;i++)stone((.19+i*.071)*w,y-.047*u*Math.sin(i*.6),u*(i===2?.304:range(.093,.19)),i===2?6:2);
      bank(-1,.691*w,y+.025*u,.036*u,near,true);
    }
    if(name==='遵义'){
      scale(w*.35,y,u/276,()=>{
        box(-65,-37,130,37,dark);
        poly([[-73,-36],[-43,-54],[41,-54],[73,-36]],near);
        for(let j=-4;j<=4;j++){box(j*13-4,-27,8,11,light);box(j*13-4,-12,8,10,mid)}
        line(-63,-14,63,-14,low,1.8);
      });
    }
    if(name==='株洲'||name==='东莞')viaduct(.32*w,y-.016*u,u*.624,true);
    if(name==='中山'||name==='吉林'||name==='珠海')viaduct(.28*w,y-.017*u,u*.68,false);
    if(name==='长春'){
      grove(.116,18,.163,dark);
      scale(.336*w,y,u/310,()=>{
        box(-21,-51,42,52,near);poly([[-25,-51],[0,-83],[25,-51]],dark);
        circle(0,-37,10,light);line(0,-44,0,-36,dark,1.5);line(0,-36,6,-35,dark,1.5);
        for(let i=-1;i<=1;i++)box(i*10-2,-17,5,14,light);
      });
    }
    if(name==='延边'||name==='迪庆'){grove(.32,18,.241,dark);grove(.13,14,.15,near)}
    if(name==='延边')flyingGeese(.418*w,h*.34,u*.089);
    if(name==='甘孜'){
      for(let i=0;i<3;i++){
        const x=w*(.201+.083*i),s=u*(i===1?.18:.136);
        scale(x,y,s/100,()=>{
          box(-27,-23,54,23,mid);box(-21,-28,42,6,haze);circle(0,-39,18,haze,15);
          for(let i=0;i<7;i++)box(-10+i,-55-4*i,20-i*2,4,i%2?mid:light);
          line(0,-81,0,-93,low,2);circle(0,-90,3,light);
        });
      }
    }
    if(name==='丽江'){stone(.267*w,y,.257*u,4);arch(.448*w,y+.023*u,u/336)}
    if(name==='衡阳'){flyingGeese(.36*w,h*.345,u*.096);stone(.29*w,y,u*.224,4)}
    if(name==='韶关'){
      for(let i=0;i<4;i++){
        const x=w*.165+i*.071*w,H=u*range(.153,.297),r=u*range(.046,.093);
        poly([[x-r,y],[x-.68*r,y-.97*H],[x+.62*r,y-H],[x+r,y]],isJade?'#906552':'#834137');
        for(let j=0;j<8;j++)line(x-r*.62,y-H*(.15+.093*j),x+.54*r,y-H*(.16+.093*j),'#deb28663',u*.0029);
        for(let j=0;j<5;j++)smallPine(x+range(-r*.55,.57*r),y-.97*H,.03*u,dark);
      }
    }
    if(name==='咸宁'||name==='黔南'){
      for(let i=0;i<15;i++){
        const x=w*range(.01,.225),H=u*range(.13,.32);
        line(x,y,x+H*.25,y-H,near,u*.004);
        for(let k=0;k<7;k++){
          const q=range(.25,1),ang=k%2?.74:-.45;
          circle(x+q*H*.25,y-q*H,u*.046,dark,.005*u,ang);
        }
      }
    }
    if(name==='秦皇岛'||name==='惠州')flyingGeese(.36*w,h*.326,u*.114);
    if(name==='长沙'){
      bank(w*.188,w*.603,y+.092*u,.022*u,dark,true);
      for(let i=0;i<9;i++)smallPine(w*range(.268,.537),y+.089*u,u*range(.016,.049),near);
    }
    if(name==='呼和浩特')stone(.321*w,y+.048*u,u*.26,4);
    if(name==='张家口')viaduct(.721*w,y+.043*u,u*.633,true);
    if(name==='泰安'){stone(.386*w,y-.068*u,.164*u,2);grove(.361,10,.157,dark)}
    // Shoreline vignettes use the same horizon as the main painting.
    const pen=(d,col,width=0)=>{
      const shape=new Path2D(d);
      if(width){c.strokeStyle=col;c.lineWidth=width;c.stroke(shape)}
      else{c.fillStyle=col;c.fill(shape)}
    };
    if(name==='杭州'){
      // Three little stone lanterns on the lake, each with a broken reflection.
      for(const [x,t,k] of [[.39,.10,1],[.47,.064,.72],[.54,.113,1.18]]){
        scale(w*x,y+u*t,u*.0013*k,()=>{
          pen('M-14 0H14L12-5H7V-10Q19-18 6-28L13-31 4-35 0-49-4-35-13-31-6-28Q-19-18-7-10V-5H-12Z',dark);
          circle(0,-19,3.5,light);line(-13,-30,13,-30,light,1.2);
          for(let j=1;j<10;j++)box(-9+j*.72+Math.sin(j*4)*4,j*3,18-j*1.5,1.55,dark);
          line(-29,2,22,2,light,1);
        });
      }
    }
    if(['武汉','南京','长沙','宜昌'].includes(name)){
      scale(w*(name==='武汉'?.32:.68),y+.128*u,u*.00132,()=>{
        pen('M-83-14Q-12-6 91-16L74 0H-70ZM-54-14V-30H33V-15H27V-42H-20V-31H52V-12Z',near);
        box(-56,-33,115,4,dark);box(-22,-44,52,3,dark);
        for(let i=0;i<11;i++)box(-49+i*9,-26,5,6,i%3?light:mid);
        line(-5,-43,-5,-64,dark,2);pen('M-5-63L16-58-5-54Z','#bc5431');
        for(let i=0;i<13;i++)line(-73+i*8,4+i%3*6,-46+i*8,4+i%3*6,i%2?light:dark,1.4);
      });
    }
    if(['上海','澳门','香港','深圳','重庆','天津'].includes(name)){
      scale(w*(name==='上海'?.2:.73),y+.14*u,u*.00144,()=>{
        pen('M-62-5L-42 0H37L64-9ZM-35-10V-21H27V-8Z',dark);
        box(-39,-23,74,3,near);
        for(let j=0;j<7;j++)box(-29+j*8,-18,5,5,light);
        line(0,-22,0,-82,near,2);
        pen('M-4-79Q-49-62-51-26L-4-30ZM5-67Q37-51 42-29L5-31Z',isJade?'#a14831':'#c25938');
        for(let j=0;j<5;j++){line(-4,-34-j*9,-48+j*6,-31-j*10,dark,1.4);line(5,-34-j*7,39-j*6,-32-j*7,dark,1.2)}
        for(let j=0;j<15;j++)box(-41+Math.sin(j*5)*9+j*2,4+j*2.6,range(9,48),1.6,j%3?'#b4503680':light);
      });
    }
    if(['苏州','绍兴','嘉兴','福州','抚州'].includes(name)){
      scale(w*.16,h,u*.0023,()=>{
        pen('M-8 0L-7-128-4-146H4L7-128 8 0ZM-35-115H74V-108H-35Z',near);
        for(const [x,t] of [[-24,-88],[28,-80],[62,-90]]){
          line(x,-112,x,t,near,1.6);line(x,t,x,t+40,'#b2421f',2);
          circle(x,t+10,11,'#b64223',15);circle(x,t+10,7,'#ff9555',13);circle(x,t+9,3,light,10);
          box(x-6,t-6,12,3,dark);box(x-6,t+23,12,3,dark);
        }
      });
    }
    if(water&&season!=='春'&&season!=='秋'){
      c.save();if(person.seed%2){c.translate(w,0);c.scale(-1,1)}
      for(let i=0;i<29;i++){
        const x=u*range(-.01,.30),a=range(-.038,.078)*u,t=h-u*range(.03,.165)*(1-.62*x/(.3*u));
        c.beginPath();c.moveTo(x,h);c.quadraticCurveTo(x+a*.18,t+u*.038,x+a,t);c.lineWidth=u*.0024;c.strokeStyle=near;c.stroke();
        if(i%3===0)circle(x+a,t,u*.0043,isJade?'#977646':'#b7875b',u*.022,a/u*9);
      }
      c.restore();
    }
    if(season==='春'||season==='秋'){
      const spring=season==='春',side=theme==='lake'&&!isJade?1:-1;
      const tones=spring?['#ffb4b7','#fbdad3','#e68b9a','#fff0da']:['#eb8838','#ffcb53','#c65229','#d78c34'];
      // A bough grows into one margin; the far bank keeps its open sky.
      c.save();if(side===1){c.translate(w,0);c.scale(-1,1)}
      const branch=(x,Y,angle,length,n)=>{
        const ex=x+length*Math.cos(angle),ey=Y-length*Math.sin(angle);
        line(x,Y,ex,ey,dark,length*(n?.078:.052));
        if(n){
          branch(ex,ey,angle-.37,length*.72,n-1);branch(ex,ey,angle+.57,length*.62,n-1);
        }
        if(n<=1){
          for(let j=0;j<(spring?20:12);j++){
            const xx=ex+range(-.038,.038)*u,yy=ey+range(-.028,.028)*u;
            const r=u*range(.004,.014);
            circle(xx,yy,r,tones[j%4],spring?r*.82:r*.52,rand()*Math.PI);
            if(spring&&j%3===0)circle(xx,yy,r*.28,'#b56949');
          }
        }
      };
      branch(-.018*u,h*.92,.85,u*.151,4);
      c.restore();
    }else if(season==='夏'&&water&&['lake','canal','boat','arch','pavilion','riverside','terrace'].includes(theme)){
      const centre=isJade?(w<580?.79:.302):.87;
      for(let i=0;i<19;i++){
        const x=centre*w+u*range(-.174,.173),Y=h*range(.883,1.023),r=u*range(.018,.067);
        circle(x,Y,r,i%3?'#194a49':'#37685a',r*range(.21,.44),range(-.15,.15));
        line(x,Y,x+r*.84,Y-r*.09,'#98aa7580',.0017*u);
      }
      for(let j=0;j<3;j++){
        const x=centre*w+(j-1)*u*.092,Y=h*(.87+Math.abs(j-1)*.036),size=u*(j===1?.044:.028);
        line(x,Y,x-size*.23,Y+size*2.3,'#24483b',u*.004);
        for(let k=-3;k<=3;k++)circle(x+k*size*.187,Y-size*.36+Math.abs(k)*.1*size,size*.24,k%2?'#e68c8d':'#ffd0b8',size*.62,k*.36);
        circle(x,Y,size*.2,light,size*.109);
      }
    }else if(season==='冬'&&!tropical){
      if(['wall','hall','peaks','valley','hill','field'].includes(theme)){
        for(let i=0;i<14;i++){
          const x=w*range(.02,.28),top=h*.91,r=range(.043,.18)*u;
          smallPine(x,top,r,dark);
          for(let j=0;j<6;j++){
            const pos=top-r*(.9-.117*j);
            circle(x,pos,r*(.026+.019*j),'#e4f1f9ba',r*.023);
          }
        }
      }
      for(let i=0;i<(thumb?34:125);i++)circle(w*rand(),h*rand(),range(.001,.0044)*u,'#f4faff97');
    }
    if(season==='夏'&&tropical&&theme==='towers')palms(.035,.24);
  }

  // Lightweight compositor layers keep the canvas and its exported PNG static.
  function motion(host,p,map){
    if(!host)return;
    const key=p&&ui.motion&&!reduceMotion()?p.key+ui.theme:'';
    if(host.dataset.illustration===key)return;
    host.dataset.illustration=key;host.replaceChildren();
    if(!key)return;
    const snow=p.season==='冬'&&!p.tropical,leaf=p.season==='秋',spring=p.season==='春';
    let seed=p.seed;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function dot(cls,x,y,delay,period,width){
      const el=document.createElement('i');
      el.className=cls;
      el.style.cssText='left:'+x+'%;top:'+y+'%;animation-delay:-'+delay+'s;animation-duration:'+period+'s;width:'+width+'px';
      host.append(el);
    }
    if(snow||spring||leaf){
      for(let i=0;i<(snow?19:9);i++)dot(snow?'snow':leaf?'leaf':'petal',rnd()*94,(map?55:9)+rnd()*(map?16:28),rnd()*17,9+rnd()*13,(snow?1.3:3)+rnd()*3);
    }
    if(!['field','wall','hall','gate','valley','karst','peaks'].includes(p.theme)){
      for(let i=0;i<13;i++)dot('ripple',27+rnd()*45,(map?89:76)+rnd()*(map?9:11),rnd()*8,3+rnd()*4,4+rnd()*17);
    }else{
      for(let i=0;i<8;i++)dot('firefly',5+rnd()*40,(map?81:54)+rnd()*15,rnd()*12,6+rnd()*9,1.7+rnd()*2);
    }
    if(['city','towers','cable','spire'].includes(p.theme)){
      for(let i=0;i<13;i++)dot('lamplight',22+rnd()*70,(map?85:67)+rnd()*2.2,rnd()*9,3+rnd()*7,1+rnd()*1.8);
    }
  }
  function light(id,again){
    if(!ui.motion||reduceMotion())return;
    requestAnimationFrame(()=>{
      const target=$('[data-point="'+id+'"] i');
      if(target){
        target.animate(again?[{filter:'brightness(1)'},{filter:'brightness(2.1)'},{filter:'brightness(1)'}]:
          [{opacity:0,transform:'scale(.08)'},{opacity:1,transform:'scale(1.7)',offset:.58},{transform:'scale(.92)',offset:.8},{transform:'none'}],
          {duration:again?800:1000,easing:'ease-out'});
        if(!again)for(let j=0;j<12;j++){
          const a=j*Math.PI/6,r=j%2?28:49,spark=document.createElement('b');
          spark.style.cssText='position:absolute;left:50%;top:50%;width:5px;height:8px;pointer-events:none;background:var(--gold);clip-path:polygon(50% 0,62% 39%,100% 50%,62% 61%,50% 100%,38% 61%,0 50%,38% 39%)';
          target.append(spark);
          spark.animate([{opacity:0,transform:'scale(.1)'},{opacity:1,offset:.29},{opacity:0,transform:'translate('+Math.cos(a)*r+'px,'+Math.sin(a)*r+'px) scale(.65)'}],{duration:940,delay:240+j%3*54,fill:'both'}).finished.then(()=>spark.remove());
        }
        const wave=document.createElement('span');wave.className='light-ring';
        target.append(wave);wave.addEventListener('animationend',()=>wave.remove(),{once:true});
      }
      const stamp=$('.stamp-link .seal-ink'),frame=$('.leaf-scene,.cf-preview');
      stamp?.animate([{opacity:0,transform:'scale(2) rotate(16deg)'},{opacity:1,transform:'scale(.91)',filter:'blur(.2px)',offset:.32},{opacity:.95,transform:'scale(1.035)',filter:'blur(1.55px)',offset:.45},{opacity:.82,transform:'none',filter:'blur(0)'}],{duration:910,delay:260,fill:'backwards'});
      frame?.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:460,delay:590,fill:'backwards'});
    });
  }
  return {at,palette,finish,motion,light};
})();
