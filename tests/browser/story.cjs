module.exports=async({page,shot,doAct,assert})=>{
 for(const [w,h] of [[1440,900],[390,844],[320,640],[820,750]]){
  const p=await page(w,h),act=(a,id=null,scope='')=>doAct(p,a,id,scope);
  try{
    await shot(p,'new'+w);
    await act('trip');
    const ids=await p.evaluate('findTrip(ui.tripId).stops');
    await act('storyStop',ids[3]);
    assert.equal(await p.evaluate('shortName(place(visit(ui.tripStop).place).name)'),'杭州');
    await shot(p,'draftStory'+w);
    assert.equal(await p.locator('.leaflet-overlay-pane .travel-link').count(),0);
    assert.equal(await p.locator('.starmark.selected').getAttribute('data-point'),await p.evaluate('visit(ui.tripStop).place'));
    await act('storyStop',ids[2],'.memory-actions');await act('storyStop',ids[3],'.memory-actions');
    await act('trip');await act('tripEdit');await act('stopDown',ids[2]);await act('stopUp',ids[2]);await act('saveTrip');
    await act('toastClose');await shot(p,'saved'+w);
    assert.equal(await p.locator('.leaflet-overlay-pane .travel-link').count(),1);
    await p.locator('.starmark[title="杭州"]').click();
    await p.waitForTimeout(90);await shot(p,'story'+w);
    assert.equal(await p.evaluate('ui.tripStop'),ids[3]);
    assert.equal(await p.locator('.leaflet-overlay-pane .travel-link').count(),1);
    if(w===1440){
      await p.keyboard.press('ArrowRight');assert.equal(await p.evaluate('ui.tripStop'),ids[4]);
      await p.keyboard.press('Escape');assert.equal(await p.evaluate('ui.tripStop'),'');
      await act('deleteTrip');await p.locator('dialog.ask [value=yes]').click();
      await p.waitForFunction(()=>data.trips.length===0);assert.equal(await p.evaluate('data.visits.length'),55);
      await act('undo');assert.equal(await p.evaluate('data.trips.length'),1);
    }
    assert.equal(await p.evaluate("document.querySelector('#panel').scrollWidth-document.querySelector('#panel').clientWidth"),0);
    console.log('story, map and order OK',w);
  }catch(e){await shot(p,'storyfail');throw e}finally{await p.context().close()}
 }
};
