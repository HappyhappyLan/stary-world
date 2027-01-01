'use strict';
// Original scenery shared by the star field, travel strips, theme samples and wallpaper.
// The painting has its own coordinate system. A geographic marker never moves to match it.
const Panorama=(()=>{
  const previews=new Map()
  let textureTile
  function sceneFor(p,selected=Scenery.choose(p)){
    if(selected!=='lake'||ui.scene!=='auto'||!p)return selected
    return ({'苏州':'canal','嘉兴':'arch','绍兴':'boat'})[shortName(p.name)]||'lake'
  }
  // The same location always gets the same motif, palette, slopes and details.
  // Only actual visit photos are called photographs. A generated view is an illustration.
  const motifs={
    lake:'杭州',canal:'苏州 抚州 福州',arch:'嘉兴',boat:'绍兴',terrace:'南昌',pavilion:'武汉',
    hall:'北京',rim:'天津 伦敦',cable:'重庆',karst:'安顺 黔南 恩施 桂林 阳朔',gate:'京都 奈良 广岛',
    city:'上海',towers:'深圳 香港 东莞 中山 长春 吉林',spire:'澳门',
    wall:'南京 大同 西安 洛阳 保定',sea:'秦皇岛 青岛',sail:'大连 惠州 珠海',
    hill:'宜昌 长沙',field:'呼和浩特 乌兰察布 张家口',temple:'曼谷',
    peaks:'甘孜 迪庆 丽江',valley:'延边 遵义 贵阳 黔东南 咸宁 株洲 衡阳 韶关 成都 泰安',
    riverside:'黄冈 鄂州 潍坊 淄博'
  }
  const byName=new Map(Object.entries(motifs).flatMap(([scene,names])=>names.split(' ').map(n=>[n,scene])))
  function profile(p,date=''){
    const name=shortName(p.name)
    const text=[name,p.country,p.province,p.lat.toFixed(4),p.lng.toFixed(4)].join('|')
    let seed=147
    for(const c of text)seed=(Math.imul(seed,37)+c.codePointAt(0))>>>0
    const kind=Scenery.forCity(p)
    const variants={sea:['sail','sea'],lake:['canal','riverside','boat','arch'],hill:['valley','hill'],field:['field','valley'],wall:['wall'],city:['towers','riverside','valley','sail','spire']}
    const set=variants[kind]||variants.city
    const theme=byName.get(name)||set[seed%set.length]
    const season=Seasons.at(p,date),tropical=Math.abs(p.lat)<24
    return {name,theme,season,tropical,seed,key:[theme,seed,season].join('-')}
  }
  function paint(canvas,edition,view='lake',w=canvas.width,H=canvas.height,thumb=false,frame=false,person=null){
    if(!w||!H)return
    const isInk=edition==='ink',isJade=edition==='jade'
    if(person)view=person.theme
    const variants={city:0,canal:1,arch:2,lake:3,boat:4,sea:2,hill:0,wall:4,field:1,towers:0,spire:0,peaks:2,sail:2,temple:3,valley:4,riverside:1,pavilion:3,terrace:3,hall:0,rim:4,cable:1,karst:2,gate:4}
    const scene=variants[view]??3
    const h=isInk||thumb||frame?H:H*(isJade?.56:.46)
    const ctx=canvas.getContext('2d')
    if(!ctx)return
    ctx.setTransform(canvas.width/w,0,0,canvas.height/H,0,0)
    ctx.translate(0,H-h)
    ctx.lineJoin='round'
    ctx.lineCap='round'
    let seed=person?.seed??(isJade?10371:isInk?4310:32138+scene*5157)
    const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
    const range=(a,b)=>a+(b-a)*rand(),unit=Math.min(h,w)
    function gradient(y1,y2,colors){
      const g=ctx.createLinearGradient(0,y1,0,y2)
      colors.forEach(([stop,c])=>g.addColorStop(stop,c))
      return g
    }
    function box(x,y,width,height,ink){
      ctx.fillStyle=ink
      ctx.fillRect(x,y,width,height)
    }
    function circle(x,y,r,c,ry=r,ang=0){
      ctx.beginPath()
      ctx.ellipse(x,y,r,ry,ang,0,2*Math.PI)
      ctx.fillStyle=c
      ctx.fill()
    }
    function path(c,lw=0){
      if(lw){ctx.lineWidth=lw;ctx.strokeStyle=c;ctx.stroke()}
      else{ctx.fillStyle=c;ctx.fill()}
    }
    function line(x,y,ex,ey,color,weight){
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(ex,ey)
      path(color,weight)
    }
    function poly(coords,c,lineWidth=0){
      ctx.beginPath()
      coords.forEach(([x,y],k)=>k?ctx.lineTo(x,y):ctx.moveTo(x,y))
      path(c,lineWidth)
    }
    function sparkle(x,y,r,c){
      ctx.beginPath()
      ctx.moveTo(x,y-r)
      ctx.quadraticCurveTo(x+r*.11,y-r*.14,x+r,y)
      ctx.quadraticCurveTo(x+r*.11,y+r*.1,x,y+r)
      ctx.quadraticCurveTo(x-r*.11,y+r*.13,x-r,y)
      ctx.quadraticCurveTo(x-r*.13,y-r*.12,x,y-r)
      path(c)
    }
    function nightSky(){
      box(0,0,w,h,gradient(0,h,[[0,'#081527'],[.48,'#11283f'],[1,'#0c1927']]))
      const n=Math.round(w*h/975)
      for(let i=0;i<n;i++){
        const x=rand()*w,y=rand()*h
        const c=rand()>.74?'#ffe0ab':'#e3f4ff'
        ctx.globalAlpha=range(.28,.83)*(1-Math.max(0,(y/h-.7)*3.34))
        if(i%23===0)sparkle(x,y,range(1.6,3.4),c)
        else circle(x,y,range(.27,.96),c)
      }
      ctx.globalAlpha=1
    }
    if(isInk){nightSky();return}
    const theme=[
      ['#292c55','#a16477','#ffbb80','#fff3bf','#693f63','#443557','#251d37','#161329'],
      ['#3f3a58','#9a778d','#f4b790','#ffe7b6','#965765','#52394b','#372337','#201a2c'],
      ['#223f56','#698391','#d99b7e','#ffd58f','#785768','#464051','#29263d','#15192f'],
      ['#282750','#a45574','#fe956c','#ffdf9c','#a65469','#623a59','#34213c','#1e162c'],
      ['#293b56','#a65e70','#ffac75','#ffebba','#8b515f','#51334a','#261e39','#19172e']
    ][scene]
    const paper=['#bcd9d3','#d9e6da','#f5efdd','#f9ecd5','#97b8aa','#63958d','#356f67','#1b4e4d']
    const alternatives=[
      theme,
      ['#192d4f','#6b6792','#e19386','#ffd78e','#865d83','#4a4060','#242644','#11192c'],
      ['#382345','#a14b72','#ff9e75','#ffe1a4','#9c5362','#613346','#3a2334','#22182a'],
      ['#213353','#5a7e97','#f29b7d','#fff1b9','#826478','#56455d','#2c2541','#19172e'],
      ['#332343','#ad6779','#ec9867','#ffda9c','#815468','#56394d','#322640','#17172b']
    ]
    const distinctive=person&&!['city','canal','arch','lake','boat'].includes(view)
    const colours=isJade?paper:distinctive?alternatives[(person.seed>>>8)%5]:theme
    const [sky,rose,low,haze,far,mid,near,dark]=Seasons.palette(colours,person,isJade)
    const shore=(isJade?.774:(thumb?.73:.70))*h
    const axis=(isJade?.52:distinctive?.48+.33*rand():.68)*w
    function grain(){
      if(person)Seasons.finish({person,ctx,w,h,unit,shore,isJade,thumb,frame,near,dark,mid,low,haze,rand,range,box,circle,poly,path,line,reflection,bank,boat,birds,smallPine})
      if(thumb)return
      // Tile the paper grain instead of reading all the display pixels on each jump.
      if(!textureTile){
        const keep=seed
        seed=41413
        const tile=document.createElement('canvas')
        tile.width=tile.height=160
        const t=tile.getContext('2d'),idata=t.createImageData(160,160)
        for(let j=0;j<idata.data.length;j+=4){
          idata.data[j]=idata.data[j+1]=idata.data[j+2]=rand()>.52?255:0
          idata.data[j+3]=Math.floor(rand()*16)
        }
        t.putImageData(idata,0,0)
        seed=keep
        textureTile=tile
      }
      ctx.globalAlpha=isJade?.69:.93
      box(0,h-H,w,H,ctx.createPattern(textureTile,'repeat'))
      ctx.globalAlpha=1
    }
    function clouds(){
      const stops=isJade||thumb||frame?[[0,sky],[.42,rose],[.84,low],[1,haze]]:
        [[0,'#241e3b'],[.39,sky],[.70,rose],[.92,low],[1,haze]]
      box(0,h-H,w,H,gradient(h-H,shore,stops))
      if(!isJade){
        const light=ctx.createRadialGradient(axis,shore*.97,0,axis,shore*.97,Math.max(w*.55,h*.6))
        light.addColorStop(0,haze+'bb')
        light.addColorStop(.56,low+'24')
        light.addColorStop(1,low+'00')
        box(0,h-H,w,H,light)
        for(let k=0;k<w*H/3600;k++){
          const x=w*rand(),y=h-H+H*range(.04,.65)
          if(k%8===0)sparkle(x,y,range(.6,2.2),'#ffe6caa6')
          else circle(x,y,range(.2,.8),'#fff7dae3')
        }
      }
      const tint=isJade?'#fff7e5':haze
      for(let k=0;k<(isJade?21:34);k++){
        const x=rand()*w,y=h-H+range(.07,.93)*(shore+H-h),extent=range(.03,.31)*w
        const breadth=range(.002,.025)*h
        for(let i=0;i<14;i++){
          ctx.globalAlpha=range(.013,.038)
          circle(x+range(-.6,.6)*extent,y+range(-1,1)*breadth,range(.3,1)*extent,tint,breadth*range(.09,.55))
        }
      }
      ctx.globalAlpha=1
    }
    function ridge(crest,base,color,mist,detail){
      const yAt=pos=>{
        const v=pos*(crest.length-1),k=Math.floor(v)
        return k>=crest.length-1?crest.at(-1):crest[k]+(crest[k+1]-crest[k])*(v-k)
      }
      const layers=Array.from({length:6},(_,n)=>Array.from({length:Math.pow(2,n+3)+1},()=>rand()*2-1))
      const border=[]
      for(let i=0;i<=Math.ceil(w);i++){
        const t=Math.min(i/w,1)
        let y=yAt(t)
        layers.forEach((arr,n)=>{
          const b=t*(arr.length-1),j=Math.floor(b)
          const noise=arr[j]+((arr[j+1]??arr[j])-arr[j])*(b-j)
          y+=noise*.021*detail*Math.pow(.61,n)
        })
        border.push([i,y*h])
      }
      const lowY=border.reduce((min,p)=>Math.min(min,p[1]),base)
      const fill=gradient(lowY,Math.max(base,lowY+1),[[0,color],[.38,color+'d4'],[1,mist]])
      poly([[0,base],...border,[w,base]],fill)
      if(isJade&&!thumb){
        ctx.save()
        ctx.clip()
        for(let i=0;i<w*1.8;i++){
          const [x,y]=border[Math.floor(rand()*border.length)]
          ctx.globalAlpha=range(.015,.088)
          const a=range(-1,1)
          circle(x,y+h*range(.014,.09),range(.5,4),color,range(.02,.11)*h,a*.39)
        }
        ctx.restore()
      }
    }
    function birds(x,y,s,color){
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(s,s)
      for(const [dx,dy,f] of [[0,0,1],[13,-8,.68],[22,-3,.46],[-10,5,.55]]){
        ctx.beginPath()
        ctx.moveTo(dx-5*f,dy-2*f)
        ctx.quadraticCurveTo(dx-1*f,dy-1*f,dx,dy+1.6*f)
        ctx.quadraticCurveTo(dx+2*f,dy-2*f,dx+5*f,dy-2*f)
        path(color,Math.max(.75,f))
      }
      ctx.restore()
    }
    function water(){
      const stopA=isJade?'#deead8':low,stopB=isJade?'#75aaa4':mid
      box(0,shore,w,h-shore,gradient(shore,h,[[0,stopA],[.4,isJade?'#aacfc2':far],[1,stopB]]))
      const shining=ctx.createRadialGradient(axis,shore,0,axis,shore,.47*w)
      shining.addColorStop(0,haze+'a6')
      shining.addColorStop(1,haze+'00')
      box(0,shore,w,h-shore,shining)
      for(let i=0;i<(thumb?80:w*1.7);i++){
        const x=rand()*w,y=range(shore,h),t=(y-shore)/(h-shore)
        let len=w*range(.004,.065)*(.45+t)
        ctx.globalAlpha=range(.09,.4)
        line(x,y,x+len,y+(rand()-.5)*.6,rand()>.41?haze:near,range(.3,.85))
      }
      for(let i=0;i<(thumb?26:116);i++){
        const t=rand(),x=axis+range(-.5,.5)*range(.02,.5)*w*(.33+t)
        const y=shore+(h-shore)*t
        ctx.globalAlpha=range(.12,.78)
        line(x,y,x+w*range(.002,.044),y,haze,range(.36,1.22))
      }
      ctx.globalAlpha=1
    }
    function smallPine(x,y,s,c){
      line(x,y,x+.08*s,y-s,c,s*.05)
      let k=1
      for(let b=0;b<5;b++){
        const yy=y-s*(.38+b*.145)
        const wid=s*(.35-b*.057)
        const xx=x+.05*s
        k*=-1
        line(xx,yy,xx+k*wid,yy+s*.12,c,s*.042)
        circle(xx+k*wid,yy+s*.1,wid*.84,c,s*.11,-k*.12)
      }
    }
    function bank(x1,x2,base,height,color,kind){
      const pts=[[x1,base+2]]
      const n=thumb?16:Math.round(Math.abs(x1-x2)/1.8)
      for(let j=0;j<=n;j++){
        const t=j/n,x=x1+(x2-x1)*t
        const heightAt=height*Math.pow(1-t,.74)*(.71+Math.sin(7*t)*.29)+unit*range(.001,.007)
        const y=base-heightAt
        pts.push([x,y])
        if(rand()>.17){
          const s=unit*range(.006,.032)*(1-t*.71)
          circle(x,y,s,color,range(.45,1.22)*s)
          if(kind&&rand()>.82&&!thumb)smallPine(x,y+2,unit*range(.02,.11)*(1-t*.77),color)
        }
        if(!thumb){
          const l=Math.min(h-base,heightAt*1.75)
          for(let k=0;k<5;k++){
            const row=base+l*rand()
            ctx.globalAlpha=range(.07,.29)
            line(x+range(-3,3),row,x+range(2,14),row,color,range(.6,2.4))
          }
          ctx.globalAlpha=1
        }
      }
      poly([...pts,[x2,base+1.7]],color)
    }
    function reflection(x,y,ww,hh,c){
      const max=Math.min(h-y,hh)
      for(let i=0;i<(thumb?25:180);i++){
        const a=rand(),row=y+a*max,amp=(.15+.55*(1-a))
        const left=x+ww*range(-1,1)*amp+unit*range(-.013,.013)
        ctx.globalAlpha=range(.07,.35)*(1-a*.77)
        line(left,row,left+ww*range(.08,.46),row,c,range(.4,2.4))
      }
      ctx.globalAlpha=1
    }
    // Landmark painting
    function tower(x,y,height,color,stories){
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(height/120,height/120)
      const wall=isJade?'#597d6f':'#643646',lights=isJade?'#e2aa70':'#ffcb78'
      const floor=94/stories
      box(-25,-5,50,6,color)
      box(-23,-8,46,4,color)
      for(let i=0;i<stories;i++){
        const width=28-i*(14/stories),e=-8-i*floor
        const half=width*.56
        box(-half,e-floor+1,2*half,floor-1,wall)
        box(-half,e-.77*floor,half*2,floor*.17,color)
        poly([[-half,e],[-half,e-floor],[0,e-floor],[0,e]],color+'94')
        for(let k=-2;k<3;k++){
          const xx=k*half*.37
          box(xx-half*.07,e-floor*.55,half*.14,floor*.34,rand()<.85?lights:color)
        }
        for(const side of [-1,1]){
          line(side*half,e,side*half,e-floor,color,1.5)
          line(side*half*.52,e,side*half*.52,e-floor,color,1)
        }
        box(-half*1.23,e-2,half*2.46,1.9,color)
        const top=e-floor*.73,peak=i===stories-1?13:6
        const roof=new Path2D()
        roof.moveTo(-width,top-5)
        roof.quadraticCurveTo(-width*.75,top-1,-width*.4,top-4)
        roof.lineTo(0,top-peak)
        roof.lineTo(width*.4,top-4)
        roof.quadraticCurveTo(width*.75,top-1,width,top-5)
        roof.quadraticCurveTo(width*.74,top+2,0,top+1)
        roof.quadraticCurveTo(-width*.74,top+2,-width,top-5)
        ctx.fillStyle=color
        ctx.fill(roof)
        line(-width,top-5,-width-1,top-7,color,.93)
        line(width,top-5,width+1,top-7,color,.93)
        if(i===stories-1){
          line(0,top-peak+1,0,-122,color,1.45)
          for(let j=0;j<3;j++)circle(0,top-peak-2-j*3.2,1.9-j*.4,color,1)
        }
      }
      ctx.restore()
    }
    function boat(x,y,length,canopy=false){
      reflection(x,y,length*.9,length*.17,dark)
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(length/100,length/100)
      ctx.beginPath()
      ctx.moveTo(-51,-10)
      ctx.quadraticCurveTo(2,-2,51,-10)
      ctx.lineTo(38,-1)
      ctx.quadraticCurveTo(7,3,-35,0)
      ctx.closePath()
      path(dark)
      if(canopy){
        ctx.beginPath()
        ctx.moveTo(-24,-7)
        ctx.bezierCurveTo(-23,-31,12,-30,22,-23)
        ctx.lineTo(31,-8)
        path(dark)
        for(let j=0;j<3;j++){
          ctx.beginPath()
          ctx.moveTo(-20+j*14,-8)
          ctx.quadraticCurveTo(-20+j*14,-22,-12+j*14,-24)
          path(mid,1.5)
        }
        box(26,-18,3,7,'#ffbf64')
      }
      poly([[-36,-8],[-34,-21],[-31,-23],[-27,-16],[-25,-8]],dark)
      circle(-32,-26,3.4,dark)
      poly([[-40,-26],[-32,-31],[-25,-27]],dark)
      line(-32,-20,-24,-17,dark,2)
      line(-47,7,-12,-31,dark,1.4)
      line(-51,-10,-37,-11,dark,1.5)
      ctx.restore()
    }
    function bridge(x,y,ww,hh,c){
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(ww/200,hh/50)
      ctx.beginPath()
      ctx.moveTo(-100,0)
      ctx.bezierCurveTo(-75,-7,-39,-43,0,-43)
      ctx.bezierCurveTo(39,-43,75,-7,100,0)
      ctx.lineTo(42,0)
      ctx.bezierCurveTo(31,-39,-31,-39,-42,0)
      ctx.closePath()
      path(c)
      let prev=null
      for(let j=-9;j<=9;j++){
        const t=j/10,xx=t*100,yy=-42*Math.pow(1-t*t,2)-4
        line(xx,yy+8,xx,yy-5,c,1.7)
        if(prev)line(...prev,xx,yy-2,c,1.5)
        prev=[xx,yy-2]
      }
      for(let k=0;k<160;k++){
        const dx=range(-87,87),dist=Math.abs(dx)/42
        const dy=dist>1?range(1,26)*(1.9-dist):31*Math.sqrt(1-dist*dist)+range(-3,4)
        ctx.globalAlpha=range(.05,.28)
        line(dx-4,dy,dx+range(3,13),dy,c,1.5)
      }
      ctx.restore()
    }
    function village(x,y,width,scale,color){
      const n=Math.ceil(width/(39*scale))
      for(let i=0;i<n;i++){
        const xx=x+i*width/n,dw=width/n*range(1,1.29),dh=range(22,55)*scale
        const yy=y-dh
        box(xx,yy,dw,dh,color)
        box(xx+dw*.16,yy-4*scale,dw*.27,7*scale,color)
        const roofY=yy-8*scale
        poly([[xx-4*scale,yy-4*scale],[xx+dw*.16,yy-1*scale],[xx+dw*.37,roofY],[xx+dw*.74,roofY],[xx+dw,yy-2*scale],[xx+dw+5*scale,yy-6*scale],[xx+dw,yy+5*scale],[xx,yy+5*scale]],dark)
        for(let j=0;j<3;j++){
          if(rand()>.13)box(xx+dw*(.13+.27*j),yy+8*scale,3*scale,6*scale,rand()>.43?'#ffbb65':'#cf8362')
          if(dh>37*scale)box(xx+dw*(.13+.27*j),yy+27*scale,4*scale,7*scale,dark)
        }
        box(xx+dw*.85,yy+1*scale,dw*.15,dh,dark)
        if(rand()>.76)circle(xx,yy+12*scale,3.8*scale,'#de7651',5*scale)
        reflection(xx+dw*.5,y,dw,dh*.84,color)
      }
    }
    function skyline(){
      const light='#ffd881',scale=unit/300
      for(let i=0;i<60;i++){
        const width=unit*range(.016,.08),x=w*rand()
        const tall=range(.018,.165)*unit
        box(x,shore-tall,width,tall,mid)
      }
      for(let i=0;i<26;i++){
        const width=unit*range(.02,.077),x=range(.41,1)*w
        const tall=range(.055,.255)*unit
        box(x,shore-tall,width,tall,near)
        for(let j=0;j<tall;j+=7*scale)if(rand()>.29)box(x+width*.18,shore-j,width*.47,.86*scale,rand()>.61?light:mid)
        if(i%3===0)reflection(x,shore,width,tall*.55,near)
      }
      const x=w*.61,origin=shore
      ctx.save()
      ctx.translate(x,origin)
      ctx.scale(scale,scale)
      line(0,-5,0,-179,dark,1.8)
      line(0,-21,0,-139,near,6)
      line(0,-34,-16,0,dark,4)
      line(0,-34,16,0,dark,4)
      for(const [y,r] of [[-41,14],[-108,11],[-138,4]]){
        circle(0,y,r,dark)
        line(-r*.91,y,r*.91,y,'#ffb268',2)
        line(-r*.65,y+3,r*.65,y+3,'#f09068',.76)
      }
      circle(0,-180,1.9,'#ffdd94')
      const d=(w*.17)/scale
      poly([[d-9,0],[d-8,-153],[d+2,-170],[d+11,-162],[d+14,0]],dark)
      poly([[d-7,-147],[d+3,-165],[d+8,-161],[d+7,-139]],rose)
      for(let k=0;k<24;k++)line(d-6,-132+k*5.4,d+6,-132+k*5.4,rand()>.6?low:mid,.8)
      poly([[d+19,0],[d+22,-109],[d+25,-122],[d+26,-150],[d+29,-122],[d+32,-109],[d+36,0]],dark)
      ctx.restore()
      for(let z=0;z<35;z++){
        const xx=rand()*w
        box(xx,shore-2*scale,2.5*scale,scale,light)
        if(z%4===0)reflection(xx,shore,4*scale,unit*.18,light)
      }
    }
    function willow(x,y,len,c){
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(len/100,len/100)
      ctx.beginPath()
      ctx.moveTo(5,0)
      ctx.quadraticCurveTo(-5,-38,-42,-65)
      ctx.quadraticCurveTo(-6,-44,8,-22)
      path(c)
      for(let k=0;k<14;k++){
        const start=-k*4
        const top=-25+start*.7
        const end=range(14,51)
        ctx.beginPath()
        ctx.moveTo(start*.5,top+7)
        ctx.quadraticCurveTo(start-7,top-16,start-12,top+end)
        path(c,.6)
        for(let m=0;m<13;m++){
          const t=m/14
          circle(start-12+2*(1-t)*(1-t)+Math.sin(t*7),top+end*t,range(.48,1.35),c,2.8,range(-.46,.48))
        }
      }
      ctx.restore()
    }
    function lighthouse(){
      const x=w*(person?range(.68,.82):.77),y=shore+unit*.045,k=unit/(frame?232:310)
      reflection(x,y,unit*.078,unit*.173,dark)
      ctx.save();ctx.translate(x,y);ctx.scale(k,k)
      poly([[-17,0],[-10,-92],[10,-92],[17,0]],dark)
      poly([[-13,-21],[-8,-82],[1,-82],[2,-21]],mid)
      for(let j=0;j<3;j++)box(-2,-28-19*j,4,8,'#ffdf99')
      box(-15,-92,30,5,dark)
      box(-9,-108,18,16,dark)
      box(-6,-106,12,12,'#ffda83')
      poly([[-15,-108],[0,-120],[15,-108]],dark)
      line(0,-117,0,-127,dark,1.4)
      for(let i=0;i<6;i++)line(i*5-12,-95,i*5-12,-90,dark,1.2)
      line(-12,-95,13,-95,dark,1.2)
      poly([[-3,-102],[-164,-87],[-160,-61],[-3,-97]],'#ffdd873b')
      ctx.restore()
      bank(w+1,w*.635,y+.03*unit,.06*unit,dark,false)
      boat(w*.38,h*.88,unit*.14)
    }
    function cableBridge(){
      const deck=shore+.016*h,poles=[w*range(.26,.37),w*range(.68,.79)],span=unit*range(.21,.29)
      for(const x of poles){
        reflection(x,deck,.023*unit,span,dark)
        box(x-unit*.008,deck-span,unit*.016,span*1.18,dark)
        box(x-unit*.014,deck-span+1,unit*.028,unit*.012,dark)
        circle(x,deck-span,unit*.004,'#ffd584')
        for(const side of [1,-1])for(let k=1;k<=8;k++){
          line(x,deck-span+k*unit*.008,x+side*w*.026*k,deck,near,Math.max(.55,unit*.0023))
        }
      }
      box(0,deck,w,unit*.018,dark)
      for(let j=1;j<52;j++)circle(j*w/52,deck-.9,unit*.0027,'#ffdf9f')
      bank(-3,w*.18,deck+.046*unit,.07*unit,near,true)
      bank(w+3,w*.84,deck+.085*unit,.105*unit,dark,true)
      boat(w*.56,h*.9,unit*.108,true)
    }
    function rampart(){
      const x=w*(person?range(.58,.76):.68),y=shore+.027*unit
      reflection(x,y,unit*.34,unit*.15,dark)
      ctx.save();ctx.translate(x,y);ctx.scale(unit/320,unit/320)
      for(let i=-41;i<=41;i++){
        const yy=-25-7*Math.cos(i*.44)
        box(16*i,yy,17,-yy,near)
        box(16*i,yy-5,9,6,near)
        if(i%2===0)box(16*i+3,yy+5,2.5,5,'#f6c18a')
      }
      box(-58,-48,116,49,dark)
      ctx.beginPath();ctx.arc(0,-13,13,Math.PI,0);ctx.lineTo(13,0);ctx.lineTo(-13,0);path(mid)
      for(let i=0;i<2;i++){
        const width=61-i*13,top=-69-20*i
        box(-width*.61,top,width*1.22,22,dark)
        for(let j=-3;j<=3;j++)box(j*width*.15-2,top+7,4,9,'#ffd085')
        poly([[-width,top-6],[-width*.76,top-3],[-width*.44,top-9],[0,top-15],[width*.44,top-9],[width*.76,top-3],[width,top-6],[width*.67,top+4],[-width*.67,top+4]],dark)
      }
      ctx.restore()
      bank(-1,w*.45,y+unit*.012,.079*unit,dark,true)
      bank(w,w*.88,y+unit*.02,.033*unit,dark,true)
    }
    function grass(){
      ridge([.76,.735,.807,.826,.771,.73,.742,.79,.695],h+.8,mid,near,0.35)
      ridge([.81,.79,.82,.885,.91,.842,.84,.79,.763],h+.8,near,dark,0.18)
      for(const [u,d,k] of [[.19,.86,.38],[.64,.883,.58],[.72,.85,.49]]){
        const x=w*u,y=h*d,s=k*unit/268
        ctx.save();ctx.translate(x,y);ctx.scale(s,s)
        poly([[-39,0],[-38,-24],[-9,-38],[8,-38],[39,-23],[40,0]],'#cdc8a7')
        poly([[0,-36],[8,-38],[39,-23],[40,0],[20,0]],mid)
        line(-38,-21,39,-21,near,2)
        box(-7,-17,14,17,dark);box(-4,-15,8,15,'#ffd78c')
        ctx.restore()
      }
      bank(-2,w*.41,h+.2,unit*.07,dark,true)
      bank(w+2,w*.7,h+.2,unit*.058,dark,true)
    }
    function tallCity(){
      const n=Math.ceil(41*w/unit)
      for(let j=0;j<n;j++){
        const x=range(-.02,1)*w,ww=unit*range(.032,.095),hh=unit*range(.028,.19)
        const yy=shore-hh
        const c=rand()>.54?mid:near
        box(x,yy,ww,hh,c)
        if(rand()>.4)box(x+.25*ww,yy-hh*.06,.63*ww,hh*.08,c)
        for(let b=1;b<9;b++)if(rand()>.55)box(x+ww*.21,yy+hh*b*.1,ww*range(.15,.55),unit*.0024,low)
      }
      const count=view==='spire'?4:9
      const root=view==='spire'?.32:.52
      for(let k=0;k<count;k++){
        const x=(root+k*.43/count+range(-.018,.018))*w,ww=unit*range(.038,.071),hh=unit*range(.15,k===3?.51:.36)
        const y=shore-hh,c=k%3===0?dark:near
        poly([[x,shore],[x,y+hh*.11],[x+ww*.85,y],[x+ww,y+hh*.07],[x+ww,shore]],c)
        line(x+ww*.83,y,x+ww*.83,shore,mid,Math.max(.4,unit*.002))
        for(let b=0;b<19;b++)if(rand()>.28)box(x+ww*.16,y+hh*(.13+.042*b),ww*range(.27,.6),unit*.0024,rand()>.4?low:rose)
        reflection(x,shore,ww,unit*range(.065,.28),mid)
      }
      if(view==='spire'){
        const x=w*.725,s=unit/302
        ctx.save();ctx.translate(x,shore);ctx.scale(s,s)
        poly([[-9,0],[-2,-110],[2,-110],[9,0]],dark)
        line(0,-97,0,-177,dark,1.8)
        for(let j=0;j<3;j++)circle(0,-101-j*5,12-j*1.3,j===1?low:dark,3)
        circle(0,-178,1.5,haze);ctx.restore()
      }
      for(let i=0;i<100;i++)circle(rand()*w,shore-unit*range(.001,.011),range(.25,1.18),low)
      boat(w*range(.53,.75),shore+.132*h,unit*.15)
    }
    function hillsAndRiver(){
      const x=w*range(.65,.78),y=shore+.018*unit
      if(view==='peaks'){
        const sheet=range(.26,.37)*h
        for(let i=-3;i<=3;i++){
          const dx=x+i*.154*w,top=sheet+Math.abs(i)*h*range(.048,.102),r=unit*range(.2,.36)
          poly([[dx-r,shore],[dx-r*.54,top+r*.59],[dx-r*.38,top+r*.47],[dx,top],[dx+r*.27,top+r*.29],[dx+r,shore]],i%2?mid:near)
          poly([[dx,top],[dx-r*.38,top+r*.47],[dx-r*.2,top+r*.31],[dx-r*.15,top+r*.4],[dx+.025*r,top+r*.18],[dx+r*.16,top+r*.3],[dx+r*.27,top+r*.29]],'#f7d8bb')
        }
        ridge([.5,.563,.52,.57,.64,.65,.59,.634,.51],shore,near,dark,.72)
      }
      if(view==='riverside'){
        village(.51*w,shore,.54*w,unit/378,mid)
        bridge(.652*w,y,Math.min(.49*w,unit*.73),unit*.108,dark)
      }
      if(view==='valley'){
        village(.545*w,shore,.34*w,unit/349,near)
        for(let k=0;k<10;k++)smallPine((.72+rand()*.25)*w,shore,unit*range(.11,.23),near)
        tower(x,shore-.031*h,unit*range(.23,.35),dark,5)
      }
      bank(-1,.51*w,shore,.069*h,near,true)
      bank(w+1,w*.78,y,.068*h,dark,true)
      boat(w*range(.54,.71),h*.855,unit*(view==='peaks'?.128:.177),view!=='peaks')
    }
    function sails(){
      for(const [dx,dy,f] of [[.43,.046,.41],[.64,.06,.55],[.76,.16,1]]){
        const x=(dx+range(-.035,.035))*w,y=shore+h*dy,l=f*unit*range(.265,.37)
        reflection(x,y,l*.34,l*.47,near)
        line(x,y,x,y-l,dark,Math.max(.65,unit*.0032))
        poly([[x-l*.38,y-l*.1],[x+l*.37,y-l*.1],[x+l*.26,y],[x-l*.23,y]],dark)
        poly([[x-l*.02,y-l*.14],[x-l*.02,y-l*.94],[x-l*.31,y-l*.16]],haze)
        poly([[x+l*.025,y-l*.16],[x+l*.025,y-l*.79],[x+l*.31,y-l*.18]],mid)
      }
      bank(w+2,w*.84,h+.5,.11*h,dark,true)
    }
    function temple(){
      const span=unit*.23
      for(const [i,f] of [[-.73,.56],[.71,.59],[0,1]]){
        const x=w*.727+span*i,y=shore,u=span*f
        poly([[x-.48*u,y],[x-.43*u,y-.24*u],[x-.23*u,y-.62*u],[x-.125*u,y-u*1.12],[x,y-u*1.72],[x+.125*u,y-u*1.12],[x+.23*u,y-.62*u],[x+.43*u,y-.24*u],[x+.48*u,y]],dark)
        line(x,y-u*1.6,x,y-u*2.04,dark,u*.025)
        for(let j=0;j<9;j++){
          const s=u*(.36-j*.032),yy=y-u*(.25+j*.14)
          line(x-s,yy,x+s,yy,near,u*.048)
          if(j%2===0)line(x+s*.72,yy,x+s,yy,low,u*.025)
        }
        reflection(x,shore,u*.6,u,dark)
      }
      bank(-1,w*.52,shore,.053*h,near,true)
      bank(w+2,w*.47,shore+.012*unit,.04*h,dark,true)
      boat(w*.57,h*.858,unit*.213,true)
    }
    // A few city silhouettes make adjacent frames easier to tell apart.
    // The images stay local and are always identified as illustrations.
    function pavilion(){
      const old=view==='terrace',x=w*(old?.692:.778),y=shore-.016*unit,z=unit/(old?301:329)
      if(!old){
        const deck=shore-.047*unit
        for(let i=0;i<6;i++){
          const p=i*w*.118,q=p+w*.118
          box(p,deck,.009*unit,.058*unit,near)
          box(p,deck-.012*unit,q-p,.012*unit,near)
          for(let j=0;j<8;j++)line(p+(q-p)*j/8,deck-(j%2?.012:.037)*unit,p+(q-p)*(j+1)/8,deck-(j%2?.037:.012)*unit,near,unit*.0026)
          line(p,deck-.037*unit,q,deck-.037*unit,near,unit*.003)
          circle(p,deck-.04*unit,.003*unit,haze)
        }
        reflection(w*.37,shore,w*.65,unit*.073,near)
      }
      reflection(x,shore,unit*.32,unit*.219,dark)
      function wing(dx,dy,s,levels,color){
        ctx.save();ctx.translate(dx,dy);ctx.scale(s,s)
        for(let k=0;k<levels;k++){
          const b=-k*22,a=(old?55:44)-k*(old?6:4),top=b-19
          box(-a*.64,top,a*1.28,20,color)
          for(let k=-4;k<=4;k++){
            const left=k*a*.125-1.5
            box(left,top+5,3,7,k%3?haze:low)
          }
          box(-a*.78,b-5,1.56*a,2,mid)
          for(let j=-7;j<=7;j++)line(j*a*.106,b-6,j*a*.106,b-2,color,.92)
          ctx.beginPath();ctx.moveTo(-a,top-6)
          ctx.quadraticCurveTo(-.78*a,top,-.34*a,top-9)
          if(k===levels-1){
            ctx.lineTo(0,top-21)
            ctx.lineTo(.34*a,top-9)
          }else ctx.lineTo(.34*a,top-9)
          ctx.quadraticCurveTo(.78*a,top,a,top-6)
          ctx.quadraticCurveTo(.8*a,top+3,0,top+2)
          ctx.quadraticCurveTo(-.8*a,top+3,-a,top-6);path(color)
          for(const side of [-1,1]){
            line(side*a,top-6,side*(a+2),top-9,color,1.4)
            circle(side*a,top-3,1.08,low)
          }
        }
        ctx.restore()
      }
      if(old){
        for(const side of [-1,1]){
          wing(x+side*74*z,y,z*.54,2,near)
          box(x+side*48*z-20*z,y-z*11,40*z,11*z,near)
        }
      }
      for(let k=0;k<3;k++)box(x-(60-k*7)*z,y-(k+1)*7*z,(120-k*14)*z,z*8,dark)
      wing(x,y-z*20,z,old?4:5,dark)
      for(let i=0;i<2;i++)bank(w+2,w*(i?.61:.51),shore+i*h*.024,h*(i?.047:.072),i?dark:near,true)
      bank(-1,.29*w,shore+.05*h,unit*.082,dark,true)
      boat(w*.541,h*.826,unit*.192,true)
    }
    function roundHall(){
      const x=w*.704,d=unit*.64,y=shore+unit*.018
      // A round timber hall above three tiers of pale marble.
      for(let k=0;k<3;k++){
        const span=(.45-k*.05)*d,b=y-d*k*.049
        box(x-span,b-.048*d,span*2,.05*d,k%2?near:mid)
        line(x-span,b-.048*d,x+span,b-.048*d,low,.0026*d)
        for(let n=-10;n<=10;n++){
          const pos=x+n*span/10
          line(pos,b-.041*d,pos,b-.069*d,mid,.009*d)
          circle(pos,b-.070*d,.005*d,haze)
        }
      }
      for(let k=0;k<3;k++){
        const a=(.304-.054*k)*d,b=y-(.147+.164*k)*d
        box(x-.67*a,b-.111*d,a*1.34,.112*d,dark)
        for(let i=-5;i<=5;i++)box(x+.118*i*a-.006*d,b-.082*d,.012*d,.059*d,i%2?low:mid)
        const yy=b-.105*d
        ctx.beginPath()
        ctx.moveTo(x-a,yy)
        ctx.quadraticCurveTo(x-.52*a,yy-.017*d,x,yy-(k===2?.156:.112)*d)
        ctx.quadraticCurveTo(x+.52*a,yy-.017*d,x+a,yy)
        ctx.quadraticCurveTo(x,yy+.079*d,x-a,yy);path(near)
        line(x-.75*a,yy+.019*d,x+.75*a,yy+.019*d,low,.004*d)
      }
      circle(x,y-.736*d,d*.018,low)
      line(x,y-.71*d,x,y-.777*d,low,d*.006)
      for(let j=0;j<35;j++){
        const xx=(j%2?range(.03,.4):range(.885,1))*w
        smallPine(xx,shore,range(.074,.202)*unit,near)
      }
      bank(-1,.61*w,shore+.025*h,unit*.045,near,true)
      bank(w+2,w*.48,shore+.074*unit,unit*.073,dark,true)
      reflection(x,y+.05*unit,unit*.42,unit*.134,near)
    }
    function rim(){
      village(.35*w,shore,.67*w,unit/516,near)
      const x=w*.682,r=unit*.207,y=shore-1.11*r
      for(let i=-1;i<=1;i+=2)line(x,y,x+i*r*.72,shore,dark,r*.063)
      for(let i=0;i<30;i++){
        const a=Math.PI*2*i/30
        const xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r
        line(x,y,xx,yy,near,unit*.0019)
        circle(xx,yy,.037*r,dark)
        circle(xx,yy+.023*r,.018*r,haze)
      }
      for(const ratio of [.912,1]){
        ctx.beginPath();ctx.arc(x,y,r*ratio,0,Math.PI*2);path(dark,.02*r)
      }
      circle(x,y,.107*r,dark);circle(x,y,.038*r,haze)
      reflection(x,shore,r*1.76,r*.93,near)
      bridge(x,shore+.049*unit,w*.483,unit*.127,dark)
      boat(.57*w,h*.876,unit*.147,true)
    }
    function cableCar(){
      tallCity()
      for(const y of [.002,.009])line(-1,h*(.514+y),w+2,h*(.116+y),dark,unit*.003)
      for(const [offset,size] of [[.319,.53],[.724,1]]){
        const x=w*offset,y=h*(.518-offset*.398),d=unit*.153*size
        line(x,y,x,y+.212*d,dark,.038*d)
        line(x-.214*d,y+.049*d,x+.214*d,y-.048*d,dark,.043*d)
        box(x-.49*d,y+.17*d,d*.98,d*.61,dark)
        for(let i=0;i<4;i++)box(x+(i*.222-.425)*d,y+.248*d,.168*d,.289*d,i===3?low:haze)
        box(x-.461*d,y+.63*d,d*.92,d*.045,rose)
        circle(x+.43*d,y+.689*d,.026*d,haze)
      }
      bank(w+1,w*.81,h+.6,unit*.13,dark,true)
    }
    function cliffs(){
      const n=7+Math.floor(rand()*5)
      for(let i=0;i<n;i++){
        const x=(i+.19)*w/(n-1),r=w*range(.04,.127),hh=unit*range(.155,.395)
        const y=shore-hh
        ctx.beginPath();ctx.moveTo(x-r,shore)
        ctx.bezierCurveTo(x-r*.39,shore-hh*.13,x-.65*r,y-hh*.013,x,y)
        ctx.bezierCurveTo(x+.54*r,y-hh*.02,x+.55*r,shore-.04*hh,x+r,shore)
        path(i%3===0?mid:near)
        line(x-r*.22,y+.12*hh,x-r*.397,y+.41*hh,i%3===0?far:mid,unit*.004)
        reflection(x,shore,r*1.6,hh*.267,near)
      }
      bank(0,.52*w,shore+.03*unit,.077*unit,dark,true)
      bank(w+2,w*.77,shore,.106*unit,dark,true)
      boat(.686*w,.84*h,unit*.231,true)
    }
    function redGate(){
      const x=.681*w,y=shore+.082*unit,d=unit*.344
      for(const k of [-1,1]){
        line(x+.32*k*d,y,x+.275*k*d,y-d,near,.061*d)
        box(x+(k*.32-.054)*d,y-d*.139,d*.108,d*.139,dark)
      }
      box(x-.457*d,y-.808*d,d*.914,d*.069,near)
      box(x-.533*d,y-.977*d,d*1.066,d*.074,near)
      box(x-.044*d,y-d,d*.088,d*.241,dark)
      ctx.beginPath();ctx.moveTo(x-.616*d,y-1.083*d)
      ctx.quadraticCurveTo(x,y-.978*d,x+.616*d,y-1.083*d)
      ctx.lineTo(x+.53*d,y-.961*d);ctx.lineTo(x-.53*d,y-.961*d);path(dark)
      reflection(x,y,d,d*.55,near)
      tower(w*.27,shore,d*.636,mid,5)
      bank(-2,.487*w,shore+.027*unit,.092*unit,near,true)
      bank(w+2,w*.872,h+.1,unit*.116,dark,true)
      boat(.476*w,h*.852,unit*.129)
    }
    clouds()
    const other=({sea:lighthouse,hill:cableBridge,wall:rampart,field:grass,towers:tallCity,spire:tallCity,peaks:hillsAndRiver,valley:hillsAndRiver,riverside:hillsAndRiver,temple,sail:sails,
      terrace:pavilion,pavilion,hall:roundHall,rim,cable:cableCar,karst:cliffs,gate:redGate})[view]
    if(isJade){
      ridge([.46,.53,.495,.55,.515,.59,.54,.485,.54,.49,.455],shore,far,'#e8e9d9',1.3)
      ridge([.51,.57,.62,.59,.63,.67,.595,.56,.57,.52,.54],shore,mid,'#dbe5d7',1.25)
      ridge([.56,.61,.64,.71,.735,.695,.67,.655,.615,.59,.52],shore,near,'#bad6c8',1.03)
      ridge([.66,.69,.725,.712,.745,.757,.739,.707,.682,.66],shore,'#468176','#a4c3b6',.46)
      birds(w*.48,h*.50,unit/495,'#315951bf')
      water()
      if(other||scene!==3){
        if(other)other()
        else if(!scene)skyline()
        else{
          village(-.02*w,shore,.38*w,unit/343,near)
          village(.79*w,shore,.24*w,unit/335,near)
          if(scene===2)tower(w*.8,shore-.018*h,unit*.285,dark,5)
          bridge(.565*w,shore+.024*h,(scene===4?.42:.26)*w,unit*(scene===4?.118:.071),dark)
          boat(.61*w,h*.899,unit*.15,true)
        }
        bank(w+3,w*.848,h+.2,.08*h,dark,true)
        grain()
        return
      }
      bank(-1,w*.56,shore,.089*h,'#468174',true)
      bank(w+1,w*.59,shore,.071*h,'#38736e',true)
      const center=w*.225,yy=shore+.03*h
      reflection(center,yy,unit*.099,unit*.196,near)
      tower(center,yy-.038*h,Math.min(unit*.30,h*.275),dark,6)
      bank(-3,w*.41,yy,.062*h,dark,true)
      bank(-3,w*.168,yy+.075*h,.048*h,'#153f40',true)
      const by=shore+h*.035
      bridge(.802*w,by,.309*w,.078*h,'#25534e')
      bank(w,.858*w,by+.013*h,.04*h,dark,true)
      bank(w,.78*w,h*.968,.05*h,'#123e3c',true)
      boat(.535*w,h*.888,unit*.146)
      willow(w+.02*unit,h*.96,unit*.249,'#113c3b')
      bank(w+2,w*.835,h+.2,.063*h,'#153b3a',true)
    }else{
      if(scene!==0||other){
        ridge([.42,.48,.45,.56,.52,.57,.535,.54,.445,.48,.40],shore,far,low+'aa',1.18)
        ridge([.45,.53,.575,.605,.64,.627,.565,.62,.56,.525],shore,mid,far,1.04)
        ridge([.54,.61,.627,.656,.66,.643,.626,.603,.551,.5],shore,near,mid,.8)
      }
      if(!thumb)birds(w*.535,h*.34,unit/350,'#412840da')
      water()
      if(other){other();grain();return}
      if(scene===0)skyline()
      if(scene===1||scene===2||scene===4){
        const v=unit/210
        village(.015*w,shore,.43*w,v*.67,near)
        village((scene===1?.625:.81)*w,shore,(scene===1?.445:.24)*w,v*1.04,near)
        if(scene===1) {
          bridge(.52*w,shore+unit*.025,.34*w,.065*h,dark)
          boat(.677*w,shore+h*.144,unit*.23,true)
          willow(w,shore-.03*h,unit*.47,dark)
        }else if(scene===2){
          tower(.81*w,shore-.035*h,unit*.41,near,5)
          bridge(.66*w,shore+.034*h,.425*w,unit*.137,dark)
          boat(.758*w,shore+.154*h,unit*.15)
        }else{
          bridge(.595*w,shore+.022*h,.59*w,unit*.203,dark)
          boat(.711*w,shore+.163*h,unit*.32,true)
        }
      }
      if(scene===3){
        const yy=shore+.02*h,x=w*.749
        bank(-1,w*.58,shore,.068*h,near,true)
        bank(w+1,w*.54,shore,.073*h,near,true)
        tower(x,yy-.035*h,Math.min(unit*.488,h*.468),dark,6)
        reflection(x,yy,unit*.13,unit*.266,dark)
        bank(w+3,w*.605,yy,.057*h,dark,true)
        for(let i=0;i<w*.04;i++){
          const xx=w*range(.665,.96)
          circle(xx,yy-range(.004,.026)*h,range(.3,1.25),'#ffca7abf')
        }
        boat(w*.542,h*.815,.193*unit,true)
        willow(w+.024*unit,h*.647,Math.min(w*.261,unit*.52),dark)
      }
      if(scene!==0)bank(-2,w*.255,h*.804,.092*h,dark,true)
      bank(w+4,w*.843,h+3,.11*h,dark,true)
    }
    grain()
  }
  function sample(theme,scene,person=null,wide=false){
    const key=theme+'/'+(person?.key||scene)+(wide?'/wide':'')
    if(!previews.has(key)){
      const c=document.createElement('canvas')
      c.width=wide?864:328;c.height=wide?290:148
      paint(c,theme,scene,c.width,c.height,!wide,wide,person)
      if(previews.size>=90)previews.delete(previews.keys().next().value)
      previews.set(key,c.toDataURL('image/png'))
    }
    return previews.get(key)
  }
  return {paint,sample,sceneFor,profile}
})()
