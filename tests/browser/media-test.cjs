module.exports=async({page,shot,doAct,assert,path,folder,fs})=>{
 const p=await page(1366,768,{permissions:['geolocation'],geolocation:{latitude:37.5665,longitude:126.978}});
 const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
 const live=()=>p.evaluate('({visits:data.visits.length,places:summary().city,pics:summary().photo})');
 const addfile=path.join(folder,'test-exif.jpg');
 const nofile=path.resolve('vendor/images/marker-icon-2x.png');
 try{
 await act('nav','profile');await act('importPhotos');await p.locator('#batch-upload').setInputFiles([addfile,nofile]);await p.waitForSelector('.batch-row');
 await shot(p,'batch-start');
 console.log(await p.evaluate('batch.items.map(i=>[i.p?.name,i.date,i.location])'));
 assert.equal(await p.evaluate('batch.items[0].p?.country'),'韩国');
 assert.equal(await p.evaluate('batch.items[0].date'),'2023-05-15');
 await act('batchUnplaced');await p.fill('#city-query','杭州');await act('chooseSaved');
 await p.locator('[data-shot]').nth(1).fill('2024-06-25');
 await shot(p,'batch-ready');
 await act('batchSave');console.log('batch',await live());
 assert.deepEqual(await live(),{visits:56,places:56,pics:4});await p.reload();await p.waitForSelector('#panel .when');
 assert.equal(await p.evaluate('place(ui.pid).country'),'韩国');
 await act('search');await p.fill('#city-query','西湖');await act('chooseSaved');assert.equal(await p.evaluate('shortName(place(ui.pid).name)'),'杭州');
 await act('editVisit');await p.locator('#photo-input').setInputFiles([addfile,nofile]);
 await p.waitForFunction(()=>!entry.working&&entry.photos.length===3);
 await act('firstPhoto');await p.fill('#memory','西湖新记忆 #荷花');await act('saveEntry');
 await p.waitForSelector('.gallery');await act('photo');await act('boxNext');await act('boxBack');await act('boxEnd');
 console.log('more',await live());await p.reload();await p.waitForSelector('.gallery');
 // The classified photo is shown once, in its moment. All three photos
 // remain available in the full visit album including after a reload.
 assert.equal(await p.locator('.gallery img').count(),2);
 assert.equal(await p.locator('.moment-pic img').count(),1);
 assert.equal(await p.locator('.gallery img, .moment-pic img').count(),3);
 for(const selector of ['.gallery button:last-child','.moment-pic']){
   const item=p.locator(selector).first(),src=await item.locator('img').getAttribute('src');
   await item.click();assert.equal(await p.locator('#lightbox img').getAttribute('src'),src);
   assert.equal(await p.evaluate(()=>photoSet.length),3);await act('boxEnd');
 }
 await act('editVisit');await act('removePhoto');await act('saveEntry');await p.waitForFunction(()=>summary().photo===5);
 await act('undo');await p.waitForFunction(()=>summary().photo===6);
 const check=await p.evaluate(async()=>{for(const id of photosFor(data.visits))await Vault.decode(images.get(id));return photosFor(data.visits).length});assert.equal(check,6);
 await act('nav','profile');await act('editProfile');
 await p.fill('#nickname','新名字');await p.fill('#slogan','人间有味是清欢');
 await p.locator('#avatar-file').setInputFiles(addfile);await p.waitForFunction(()=>profileDraft?.imgs.size===1);await act('saveProfile');
 await p.reload();await p.waitForFunction(()=>data?.profile?.name==='新名字');
 assert.ok(await p.evaluate('photoSrc(data.profile.avatar).startsWith("data:image/jpeg")'));
 await act('add');await act('locate');await p.waitForSelector('#loc-country');
 console.log('GPS',await p.inputValue('#loc-country'),await p.inputValue('#loc-name'));
 assert.equal(await p.inputValue('#loc-country'),'韩国');await act('close',null,'#modal');
 await act('mapPick');await p.locator('#map').click({position:{x:740,y:356}});await act('choosePick');
 assert.ok(await p.inputValue('#loc-lat'));
 await p.fill('#loc-name','赤道测试站');await p.fill('#loc-lat','0');await p.fill('#loc-lng','0');await p.fill('#loc-country','自定义');await act('locDone');await act('saveEntry');
 await p.waitForFunction(()=>data.places[0].lat===0&&data.places[0].lng===0);
 await act('editPlace');await p.fill('#loc-name','新地点');await act('locDone');await p.waitForFunction(()=>data.places[0].name==='新地点');
 await act('editPlace');await act('deletePlace');await p.locator('dialog.ask button[value=yes]').click();
 await p.waitForFunction(()=>!data.places.some(p=>p.name==='新地点'));console.log('photo storage, profile, map picking, zero coordinates verified');
 }catch(e){await shot(p,'mediaFailed');throw e}finally{await p.context().close()}
};
