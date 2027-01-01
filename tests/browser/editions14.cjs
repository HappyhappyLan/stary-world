'use strict';
module.exports=async({assert,page,doAct})=>{
 const p=await page();
 const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
 try{
  const seed=await p.evaluate(()=>JSON.stringify(data));
  assert.equal(await p.evaluate(()=>ui.theme),'jade');
  assert.equal(await p.locator('#galaxy,#moon').count(),0);
  assert.equal(await p.locator('.starmark').count(),55);
  const pick=await p.evaluate(()=>[...new Set([...document.querySelectorAll('.starmark:not(.selected) svg')].map(el=>getComputedStyle(el).fill))]);
  assert.deepEqual(pick,['rgb(37, 93, 86)']);
  const before=await p.evaluate(()=>Vault.revision);
  await act('layers',null,'#mast');
  assert.equal(await p.locator('.theme-choice').count(),6);
  for(const theme of ['ink','paper','night','dawn','film','jade']){
    await act('theme',theme,'#modal');
    assert.equal(await p.getAttribute('html','data-theme'),theme);
    assert.equal(await p.getAttribute('#modal .theme-choice[aria-pressed=true]','data-id'),theme);
    assert.equal(await p.locator('.starmark').count(),55);
    assert.equal(await p.isChecked('#show-art'),theme!=='ink');
    if(theme==='film')assert.equal(await p.locator('.ribbon-stop i img').count(),5);
  }
  for(const theme of ['film','jade']){
    await act('theme',theme,'#modal');
    const designs=new Set();
    for(const id of ['sea','lake','wall','hill','city','field']){
      await act('scene',id,'#modal');
      assert.equal(await p.getAttribute('#sky','data-scene'),id);
      designs.add(await p.evaluate(()=>{
        const cv=document.querySelector('#stars');
        const c=document.createElement('canvas');c.width=36;c.height=28;
        c.getContext('2d').drawImage(cv,0,0,36,28);
        return c.toDataURL();
      }));
    }
    assert.equal(designs.size,6);
    await act('scene','auto','#modal');
  }
  await p.uncheck('#show-art');
  await act('theme','film','#modal');assert(await p.isChecked('#show-art'));
  await act('theme','jade','#modal');assert(!await p.isChecked('#show-art'));
  await p.check('#show-art');
  await p.uncheck('#motion');
  await act('theme','ink','#modal');
  await act('close',null,'#modal');
  await p.reload();await p.waitForSelector('.journal-page');
  assert.deepEqual(await p.evaluate(()=>[ui.theme,ui.art,ui.motion]),['ink',false,false]);
  assert.equal(await p.evaluate(()=>document.getAnimations().filter(a=>a.animationName==='citySpark').length),0);
  for(const mode of ['atlas','stars'])await act('toggleMode',mode);
  assert.equal(await p.evaluate(()=>JSON.stringify(data)),seed);
  assert.equal(await p.evaluate(()=>Vault.revision),before);
  assert.deepEqual(await p.evaluate(async()=>await indexedDB.databases().then(d=>d.map(x=>x.name))),['stary-world-v1-4-journal']);
  assert.equal(await p.evaluate(()=>[...document.images].every(im=>!im.complete||!!im.naturalWidth)),true);
  console.log('Six themes, two collections of six scenes, local persistence and no journal writes OK');
 }finally{await p.context().close()}
};
