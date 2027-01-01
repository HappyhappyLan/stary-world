module.exports=async({page,shot,doAct,assert,fs,folder,path})=>{
 const p=await page(1440,900);
 const act=(name,id=null)=>doAct(p,name,id);
 async function verify(label,ht=1440){
   const canvas=p.locator('#poster-stage canvas');await canvas.waitFor();
   assert.equal(await canvas.evaluate(c=>c.width),1080);assert.equal(await canvas.evaluate(c=>c.height),ht);
   const waiting=p.waitForEvent('download');
   await act('exportCard');
   const dl=await waiting;
   const buf=fs.readFileSync(await dl.path());
   assert.equal(buf.readUInt32BE(16),1080);assert.equal(buf.readUInt32BE(20),ht);assert.ok(buf.length>18000);
   console.log(label,1080,ht,buf.length);
   assert.ok((await canvas.screenshot()).length>2000);
 }
 try{
  await act('cards');await verify('stars');await shot(p,'card-studio');
  await act('template','paper');await verify('post2');await act('ratio','tall');await verify('postTall',1920);
  await act('ratio','portrait');await act('scope','year');await p.selectOption('#card-item','2024');await verify('post0');
  await act('template','star');await verify('starsYear');
  await act('scope','city');await act('template','paper');await verify('post1');
  const id=await p.evaluate("data.places.find(p=>p.name==='杭州市').id");await p.selectOption('#card-item',id);
  await p.check('#share-text');await p.uncheck('#share-name');await p.uncheck('#share-date');await p.check('#share-coord');
  await verify('postHz');await act('template','star');await verify('starHz');
  await act('close');await act('nav','trips');await act('trip');await act('tripEdit');await act('saveTrip');
  await act('tripCard');await verify('tripPoster');await act('ratio','tall');await verify('tripTall',1920);
  await p.setViewportSize({width:390,height:844});await shot(p,'cardMobile');
  await p.setViewportSize({width:320,height:600});await shot(p,'cardSmall');
  await p.locator('[data-act=template][data-id=paper]').click();await verify('mobilePaper',1920);
  await p.context().close();
 }catch(e){await shot(p,'cardsFail');throw e}
}
