'use strict';
// Two clean, temporary pages. The real v1.3 exporter and v1.4 importer
// exchange an in-memory file. The user's own browser storage is never used.
const {pathToFileURL}=require('node:url');
module.exports=async({page,assert,doAct,path,fs,errors})=>{
  const next=await page(1440,900);
  const ctx=next.context();
  const old=await ctx.newPage();old.setDefaultTimeout(9000);old.on('pageerror',e=>errors.push(e.stack));
  const act=(p,a,id=null,scope='')=>doAct(p,a,id,scope);
  const exportFile=async p=>{
    await act(p,'nav','profile');await act(p,'files');
    const wait=p.waitForEvent('download');await act(p,'exportJSON');
    const downloaded=await wait;return fs.readFileSync(await downloaded.path());
  };
  const summaryOf=async(p,id)=>p.evaluate(key=>{
    const v=visit(key);
    return [data.visits.length,summary().city,summary().photo,v.text.includes('旧版模拟补记'),!!place(v.place).favorite,v.moments?.length||0];
  },id);
  try{
    await old.goto(pathToFileURL(path.resolve('..','Stary World v1.3','index.html')).href);
    await old.locator('.jot input').first().waitFor();
    const id=await old.locator('.jot').first().getAttribute('data-note');
    assert.equal(await next.locator('.jot').first().getAttribute('data-note'),id);
    await old.fill('.jot input','旧版模拟补记');await old.click('.jot-save');
    await old.waitForFunction(id=>visit(id).text.includes('旧版模拟补记'),id);
    await act(old,'favorite');
    const payload=await exportFile(old);
    const doc=JSON.parse(payload);assert.equal(doc.release,'1.3');assert.equal(doc.version,5);
    assert.deepEqual(await summaryOf(old,id),[55,55,2,true,true,0]);
    await next.reload();await next.waitForSelector('.jot input');
    assert.deepEqual(await summaryOf(next,id),[55,55,2,false,false,0]);
    await act(next,'newMoment');await next.fill('#instant-text','新版的独立瞬间');await act(next,'saveMoment');
    for(let trial=0;trial<2;trial++){
      await act(next,'nav','profile');await act(next,'files');
      await next.locator('#backup-file').setInputFiles({buffer:payload,name:'backup13.json',mimeType:'application/json'});
      await next.waitForSelector('[data-act=mergeData]');
      assert.match(await next.innerText('#modal'),/Stary World 1\.3/);await act(next,'mergeData');
      await next.locator('#modal').waitFor({state:'hidden'});
      assert.deepEqual(await summaryOf(next,id),[55,55,2,true,true,1]);
    }
    const stored=JSON.parse(await exportFile(next));
    assert.equal(stored.release,'1.4');assert.equal(stored.version,5);
    const v=stored.journal.visits.find(v=>v.id===id);
    assert.equal(v.text.split('旧版模拟补记').length,2);assert.equal(v.moments[0].text,'新版的独立瞬间');
    for(const oldPhoto of Object.values(doc.images))assert.ok(Object.values(stored.images).includes(oldPhoto));
    await old.reload();await old.waitForSelector('.jot');
    assert.deepEqual(await summaryOf(old,id),[55,55,2,true,true,0]);
    assert.equal(await old.evaluate(()=>JSON.stringify(data)),JSON.stringify(doc.journal));
    await next.reload();await next.waitForSelector('.jot');assert.deepEqual(await summaryOf(next,id),[55,55,2,true,true,1]);
    console.log('v1.3 real export → v1.4 two UI merges, old image bytes, old note, favorite and new moment preserved, old book stays separate OK');
  }finally{await ctx.close()}
};
