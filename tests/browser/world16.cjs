'use strict';
module.exports=async({page,doAct,assert,path})=>{
 const p=await page(1440,900),act=(a,id=null,scope='')=>doAct(p,a,id,scope);
 const snap=name=>p.screenshot({path:path.resolve('预览',name+'.png'),animations:'disabled'});
 try{
 const initial=await p.evaluate(()=>JSON.stringify(data));
 const pin=p.locator('.starmark:not(.selected) i').first();await pin.hover();await p.waitForSelector('#sky-glance');await snap('城市悬停');
 await pin.click();await p.waitForTimeout(820);await act('fit');await p.waitForTimeout(980);assert.equal(await p.locator('.starmark').count(),55);
 await act('layers');await act('appreciate');await p.evaluate(()=>$('#messages').replaceChildren());await snap('纯欣赏');await p.keyboard.press('Escape');
 await act('layers');await act('adjustNames');await p.waitForSelector('.map-name.editing');
 await p.keyboard.press('ArrowRight');await snap('调整地名');await act('saveNames');
 assert.ok(await p.evaluate(async()=>Object.keys(await Vault.pref('labelPositions16')).length));
 await act('nav','profile');await act('passport',null,'#panel');await act('ppColor','2');await act('ppTurn','1','#modal .pp-nav');
 await p.waitForTimeout(800);await snap('旅行者扉页');await act('ppTurn','1','#modal .pp-nav');await p.waitForTimeout(800);await snap('双页护照');
 assert.equal(await p.locator('.pp-hit').count(),12);
 const right=p.locator('#pp-other .pp-hit').first(),id=await right.getAttribute('data-id');await right.click();assert.equal(await p.evaluate(()=>ui.focusVisit),id);
 assert.equal(await p.evaluate(()=>JSON.stringify(data)),initial);
 }finally{await p.context().close()}
};