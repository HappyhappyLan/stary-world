'use strict';
module.exports=async({page,doAct,assert,fs})=>{
  const cases=[[320,568],[360,740],[375,667],[390,844],[430,932],[768,1024],[820,750],[1024,768],[1366,768],[1440,900],[1920,1080]];
  const issues=[];
  function inspect(){
    const stars=[...document.querySelectorAll('#map .starmark')];
    const labels=[...document.querySelectorAll('#map .map-name')];
    const pins=[...document.querySelectorAll('#map .count-pin')];
    function missed(nodes,kind){
      return nodes.filter(a=>{
        const r=a.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
        const actual=document.elementFromPoint(x,y);
        return actual?.closest(kind)!==a;
      }).map(a=>{
        const r=a.getBoundingClientRect();
        const other=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return [a.title||a.innerText,other?.closest('[title]')?.title||other?.outerHTML.slice(0,55)];
      });
    }
    const loose=pins.filter(n=>{
      const a=n.getBoundingClientRect(),b=stars.find(x=>x.dataset.point===n.dataset.group).getBoundingClientRect();
      const distance=Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2);
      return distance>26||distance<18;
    }).map(n=>n.title);
    const main=document.getElementById('panel');
    return {
      count:stars.length,labels:labels.length,badStars:missed(stars,'.starmark'),
      badLabels:missed(labels,'.map-name'),badPins:[...loose,...missed(pins,'.count-pin')],pins:pins.length,
      overflow:Math.max(main.scrollWidth-main.clientWidth,document.body.scrollWidth-innerWidth),
      chosen:document.querySelector('.selected .map-name')?.innerText||''
    };
  }
  for(const [w,h] of cases){
    const p=await page(w,h,{reducedMotion:w===430?'reduce':'no-preference'});
    const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
    function check(scene,x){
      if(x.badStars.length||x.badLabels.length||x.badPins.length||x.overflow)issues.push({w,scene,...x});
    }
    try{
      assert.equal(await p.locator('#sky #moon').count(),0);
      const initial=await p.evaluate(inspect);
      assert.equal(initial.count,55);assert.equal(initial.pins,0);
      check('all',initial);
      if(initial.chosen!=='杭州')issues.push({w,scene:'name',...initial});
      if(w===430){
        const duration=await p.locator('.starmark:not(.selected) i').first().evaluate(e=>getComputedStyle(e,'::before').animationDuration);
        if(parseFloat(duration)>0.01&&duration.endsWith('s')&&!duration.endsWith('ms'))issues.push({w,scene:'reducedMotion',duration});
      }
      if(w===390||w===1440){
        const dl=p.waitForEvent('download');
        await act('wallpaper');const f=await dl;
        const bytes=fs.readFileSync(await f.path());
        assert.equal(bytes.subarray(1,4).toString(),'PNG');
        assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],w===390?[1440,2560]:[2560,1440]);
        await act('toastClose');
      }
      if([320,390,820,1440].includes(w)){
        await act('ribbonStop',null,'.ribbon-stops');
        const stops=await p.evaluate(inspect);check('trip',stops);
        assert.equal(stops.count,5);
        if(stops.labels!==5)issues.push({w,scene:'route labels',...stops});
        const sequence=await p.locator('#map .starmark').evaluateAll(ns=>ns.sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x).map(a=>a.title));
        assert.deepEqual(sequence,['上海','苏州','嘉兴','杭州','绍兴']);
        await p.locator('.starmark[title="绍兴"] i').click();
        assert.equal(await p.innerText('.name-line h1'),'绍兴');
        await act('nav','map');
      }
      await act('toggleMode','atlas');
      const atlas=await p.evaluate(inspect);
      if(!atlas.chosen)issues.push({w,scene:'selected atlas label',...atlas});
      assert.ok(atlas.pins>0);assert.ok(atlas.count<55);check('atlas',atlas);
      console.log(w,'stars',initial.count,'labels',initial.labels,'atlas badges',atlas.pins);
      if(w===390||w===1440){
        await p.locator('.count-pin').first().click();
        const options=p.locator('#modal [data-act=inGroup]');
        assert.ok(await options.count()>=2);
        const candidate=await options.nth(1).getAttribute('data-id');
        await act('inGroup',candidate,'#modal');
        assert.equal(await p.evaluate('ui.pid'),candidate);
        await act('fit');await p.waitForTimeout(920);
        await p.locator('.count-pin').first().click();
        if(await p.locator('[data-act=zoomGroup]').count())await act('zoomGroup');
        else await act('close',null,'#modal');
        await act('fit');await p.waitForTimeout(920);
        const label=p.locator('.starmark:not(.selected) .map-name').first();
        const pid=await label.evaluate(x=>x.closest('.starmark').dataset.point);
        await label.click();await p.waitForTimeout(280);
        assert.equal(await p.evaluate('ui.pid'),pid);
        assert.equal(await p.evaluate('modal.open'),false);
        await act('toggleMode','stars');
        assert.equal(await p.locator('#map .starmark').count(),55);
        assert.equal(await p.locator('#map .selected').getAttribute('data-point'),pid);
      }
    }finally{await p.context().close()}
  }
  assert.deepEqual(issues,[]);
  console.log('55 individually hit-tested stars, labels, ordered stops, geographic clusters and both wallpaper sizes OK');
};
