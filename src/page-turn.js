'use strict';
// A paper leaf bends round a slanted cylinder. The page below stays still.
// For a backwards turn we run the same geometry from the spine to the corner.
const PageTurn=(()=>{
  function canvas(w,h){
    const a=document.createElement('canvas');a.width=w;a.height=h;return a;
  }
  function paperBack(face,w,h,cover){
    const back=canvas(w,h),g=back.getContext('2d');
    g.fillStyle=cover?'#e8d5ac':'#fcf5df';g.fillRect(0,0,w,h);
    if(!cover){
      g.globalAlpha=.095;g.drawImage(face,0,0,w,h);g.globalAlpha=1;
    }
    g.save();g.scale(w/800,h/1040);
    g.lineWidth=1.5;g.strokeStyle=cover?'#99713694':'#a9855947';
    g.strokeRect(28,28,744,984);g.strokeRect(34,34,732,972);
    g.fillStyle=cover?'#8b62322c':'#80644412';
    const sparkle=new Path2D('M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8');
    for(let y=70;y<1000;y+=38)for(let x=58+((y-70)%76?0:18);x<751;x+=44){
      g.save();g.translate(x,y);g.fill(sparkle);g.restore();
    }
    g.translate(400,520);g.strokeStyle=cover?'#986c3340':'#9271551c';
    for(let k=0;k<32;k++){g.rotate(Math.PI/32);g.beginPath();g.ellipse(0,0,212,114,0,0,2*Math.PI);g.stroke()}
    g.restore();return back;
  }
  function create(area,from,to,dir,where=.9,cover=false){
    const w=Math.max(320,Math.min(970,Math.round(area.clientWidth*Math.max(1.5,Math.min(2,devicePixelRatio))))),h=Math.round(w*1.3);
    const sheet=canvas(w,h),c=sheet.getContext('2d',{alpha:false});
    sheet.className='pp-curl';sheet.setAttribute('aria-hidden','true');
    sheet.dataset.direction=dir>0?'next':'previous';
    const face=dir>0?from:to,under=dir>0?to:from,back=paperBack(face,w,h,cover);
    const pi=Math.PI,limit=2*w;
    let raf=0,at=0,stopped=false;
    function mount(){
      if(!sheet.isConnected)area.append(sheet);
      area.classList.add('pp-turning');
    }
    function draw(progress){
      at=Math.max(0,Math.min(progress,1));
      const q=dir>0?at:1-at;
      c.setTransform(1,0,0,1,0,0);
      c.drawImage(under,0,0,w,h);
      if(q>=1)return;
      if(q<=0){c.drawImage(face,0,0,w,h);return}
      const lift=Math.sin(pi*q),tilt=(where<.5?-1:1)*(.11+.25*Math.abs(2*where-1))*(1-.68*q)*Math.pow(lift,.68);
      const cos=Math.cos(tilt),sin=Math.sin(tilt);
      const max=w*cos+Math.max(0,h*sin),min=Math.min(0,h*sin);
      const radius=(cover ? .146 : .108)*w*Math.pow(lift,.73);
      const edge=max-(max-min)*q,axis=edge-radius;
      c.rotate(tilt);
      const shade=(x1,x2,stops)=>{
        const g=c.createLinearGradient(x1,0,x2,0);
        for(const [offset,ink] of stops)g.addColorStop(offset,ink);
        c.fillStyle=g;c.fillRect(x1,-limit,x2-x1,2*limit);
      };
      // A shadow and contact line fall on the exposed, stationary page.
      shade(edge-1,edge+radius*1.72,[[0,'#3723127d'],[.16,'#4b2b1552'],[.52,'#502f191e'],[1,'#542e1000']]);
      function piece(tex,x1,x2,u1,u2,ink,shadow=false){
        if(x2<=x1||x2<min||x1>max)return;
        c.save();
        c.beginPath();c.rect(x1-.55,-limit,x2-x1+1.1,2*limit);c.clip();
        c.translate(x1,0);c.scale((x2-x1)/(u2-u1),1);c.translate(-u1,0);
        c.rotate(-tilt);
        if(shadow){
          c.shadowColor='#32190673';c.shadowOffsetX=-radius*.13;c.shadowOffsetY=radius*.22;c.shadowBlur=radius*.45;
        }
        c.drawImage(tex,0,0,w,h);
        if(shadow){c.shadowBlur=c.shadowOffsetX=c.shadowOffsetY=0;c.shadowColor='transparent'}
        if(ink){c.fillStyle=ink;c.fillRect(0,0,w,h)}
        c.restore();
      }
      piece(face,-limit,axis,-limit,axis);
      // Each narrow band keeps its original arc length on the printed face.
      // The returning side uses the reverse texture, with no live stamp targets.
      const steps=Math.max(4,Math.min(20,Math.round(radius*.3)));
      function bend(reverse){
        for(let k=0;k<steps;k++){
          const a=pi*.5*k/steps,b=pi*.5*(k+1)/steps;
          const u1=axis+radius*(reverse?pi-a:a),u2=axis+radius*(reverse?pi-b:b);
          if(Math.min(u1,u2)>max)continue;
          const x1=axis+radius*Math.sin(a),x2=axis+radius*Math.sin(b);
          const fraction=(k+.5)/steps;
          const amount=reverse ? .49*Math.sin(pi*fraction)**2-.33*fraction**5 : .05*Math.sin(fraction*pi)-.38*fraction**3;
          const light=amount>0?'rgba(255,255,243,'+amount+')':'rgba(55,31,10,'+(-amount)+')';
          piece(reverse?back:face,x1,x2,u1,u2,light);
        }
      }
      bend(false);
      if(axis+pi*radius>min){
        const reflect=2*axis+pi*radius;
        piece(back,-limit,axis,reflect+limit,reflect,'#805b2710',true);
      }
      bend(true);
      c.setTransform(1,0,0,1,0,0);
    }
    function dispose(){
      stopped=true;cancelAnimationFrame(raf);sheet.remove();
      area.classList.remove('pp-turning');
      sheet.width=back.width=1;
    }
    function settle(complete,done){
      const start=at,end=complete?1:0,delta=end-start;
      const ms=complete?(cover?660:550)*Math.pow(Math.abs(delta),.62):275;
      let time;
      function step(now){
        if(stopped)return;
        if(!area.isConnected){dispose();return}
        time??=now;
        const t=ms?Math.min(1,(now-time)/ms):1;
        const ease=start===0 ? .5-.5*Math.cos(pi*t) : 1-(1-t)**2;
        if(t>=1||reduceMotion()||!ui.motion){dispose();done();return}
        draw(start+delta*ease);
        raf=requestAnimationFrame(step);
      }
      mount();draw(start);raf=requestAnimationFrame(step);
    }
    return {draw,mount,settle,dispose};
  }
  return {create};
})();
