'use strict';
module.exports=async({page,assert,folder,path,fs,doAct})=>{
 for(const [w,h] of [[1440,900],[390,844],[320,568],[568,320]]){
   const p=await page(w,h,{reducedMotion:'reduce'});
   const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
   async function geometry(){
     const results=await p.evaluate(()=>[...document.querySelectorAll('#modal,.pp-tools,.pp-nav,.pp-note,.dialog-scroll,.pp-main')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
     assert.deepEqual(results,[]);
   }
   try{
     const initial=await p.evaluate(()=>[Vault.revision,JSON.stringify(data)]);
     const id=await p.getAttribute('.jot','data-note');
     await act('passport');if(w===1440)await act('ppLayout');await geometry();
     assert.equal(await p.locator('.pp-hit[data-id="'+id+'"]').count(),1);
     await p.selectOption('#pp-no','0');await geometry();
     await act('ppColor','1');
     if(w===1440||w===390)await p.screenshot({path:path.resolve('预览',w===1440?'电脑护照封面.png':'手机护照封面.png'),animations:'disabled'});
     await p.click('.pp-open');await p.click('.pp-open');await p.click('.pp-open');
     await geometry();
     if(w===1440||w===390)await p.screenshot({path:path.resolve('预览',w===1440?'电脑护照内页.png':'手机护照内页.png'),animations:'disabled'});
     const hits=()=>p.locator('.pp-hit').evaluateAll(nodes=>nodes.map(b=>b.dataset.id));
     const original=await hits();
     if(w===1440){
       await p.selectOption('#pp-no','13');await act('ppMove');
       const spare=await p.locator('.pp-hit').getAttribute('data-id');
       await p.locator('.pp-hit').click();await p.locator('.pp-blank[data-slot="4"]').click();
       assert.equal(await p.getAttribute('.pp-hit','data-slot'),'4');
       await act('ppMove');await p.selectOption('#pp-no','3');await p.selectOption('#pp-no','13');
       assert.equal(await p.getAttribute('.pp-hit','data-id'),spare);
       assert.equal(await p.getAttribute('.pp-hit','data-slot'),'4');
       await act('ppMove');
       const from=await p.locator('.pp-hit').boundingBox(),to=await p.locator('.pp-blank[data-slot="0"]').boundingBox();
       await p.mouse.move(from.x+from.width/2,from.y+from.height/2);await p.mouse.down();
       await p.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:8});await p.mouse.up();await p.waitForTimeout(180);
       assert.equal(await p.getAttribute('.pp-hit','data-slot'),'0');
       await act('ppMove');await p.selectOption('#pp-no','3');
     }
     assert.equal(original.length,6);
     await act('ppMove');await p.locator('.pp-hit').nth(0).click();await p.locator('.pp-hit').nth(1).click();
     const swapped=await hits();
     assert.deepEqual(swapped,[original[1],original[0],...original.slice(2)]);
     await act('ppMove');
     if(w===1440){
       const png=p.waitForEvent('download');await act('ppPng');
       const bytes=fs.readFileSync(await (await png).path());assert.equal(bytes.readUInt32BE(16),1200);
       const pdf=p.waitForEvent('download',{timeout:45000});await act('ppPdf');
       const body=fs.readFileSync(await (await pdf).path());
       const text=body.toString('latin1');
       assert.equal(text.slice(0,8),'%PDF-1.4');assert.ok(text.endsWith('%%EOF\n'));
       const count=await p.locator('#pp-no option').count();
       assert.equal(text.match(/\/Type \/Page /g).length,count);
       const xref=parseInt(text.split('startxref\n').at(-1));
       assert.equal(text.slice(xref,xref+4),'xref');
       for(const [i,line] of text.slice(xref).split('\n').slice(3,3+count*3+2).entries()){
         assert.ok(text.slice(parseInt(line)).startsWith((i+1)+' 0 obj'));
       }
       const ids=[];
       for(let i=0;i<count;i++){await p.selectOption('#pp-no',String(i));ids.push(...await hits())}
       assert.equal(new Set(ids).size,55);assert.equal(ids.length,55);
       console.log('PNG + '+count+' page PDF with verified object offsets. Exactly 55 stamps, two country dividers.');
     }
     await p.selectOption('#pp-region','浙江省');await geometry();
     assert.ok((await hits()).includes(id));
     assert.deepEqual(await p.evaluate(()=>[Vault.revision,JSON.stringify(data)]),initial);
     await p.locator('.pp-hit[data-id="'+id+'"]').click();
     await p.waitForSelector('#modal',{state:'hidden'});assert.equal(await p.evaluate(()=>ui.focusVisit),id);
     await p.reload();await p.waitForSelector('.journal-page');
     await act('nav','profile');await act('passport',null,'#panel');await p.selectOption('#pp-no','3');
     assert.deepEqual(await hits(),swapped);
     console.log(w,'passport, click back, pagination, layout, swaps and local preferences OK');
   }finally{await p.context().close()}
 }
};
