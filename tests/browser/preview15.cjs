'use strict';
// Preview isolated records only. Never use a normal profile for fixture writes.
module.exports=async({page,assert,doAct,path,fs})=>{
 for(const [w,h] of [[1440,900],[390,844],[320,568],[568,320]]){
   const p=await page(w,h,{reducedMotion:'reduce'});
   const prefix=w===1440?'电脑':w===390?'手机':String(w);
   const act=(a,id=null,scope='')=>doAct(p,a,id,scope);
   const save=async label=>{
     await p.mouse.move(2,2);await p.waitForTimeout(240);
     await p.screenshot({path:path.resolve('预览',prefix+label+'.png'),animations:'disabled'});
   };
   const fit=async label=>{
     const defects=await p.evaluate(()=>[...document.querySelectorAll('body,#panel,.journal-page,.leaf-scene,.leaf-writing,.journal-actions,.day-links,.jot,.dialog-scroll,.pp-main,.pp-nav,.pp-note,.pp-tools,.modal-foot,.entry-extras')].filter(n=>n.clientWidth&&n.scrollWidth-n.clientWidth>2).map(n=>[n.className,n.scrollWidth,n.clientWidth]));
     assert.deepEqual(defects,[],prefix+label+JSON.stringify(defects));
   };
   try{
     const id=await p.getAttribute('.jot','data-note');
     await fit('主页');await save('首页');
     await p.evaluate(()=>actions.files());await fit('备份');
     await p.locator('[data-act=mirrorNew]').scrollIntoViewIfNeeded();await save('备份设置');
     await act('close',null,'#modal');
     await act('cityFilm');await save('城市胶片');await act('close',null,'#modal');
     await act('editTags');await p.fill('#extra-tags','夏日、晚风');await p.waitForFunction(()=>!hasDraft());
     await fit('标签');await save('自动保存');await act('close',null,'#modal');await act('toastClose');
     await act('revisit');
     await p.fill('#date-exact','2026-04-15');await p.fill('#memory','再走一次湖边的小路，柳枝已经长过了栏杆。\n傍晚，我们坐在长椅上等风。');
     await act('expandEntry');await p.fill('#extra-tags','春天、散步、日落');await p.fill('#visit-spot','西湖边');
     await act('saveEntry');await act('toastClose');await fit('手账');
     await p.evaluate(()=>{sheet(true);$('#panel').scrollTop=0});await save('重游手账示例');
     await act('seeVisit',id,'.leaf-tabs');assert.equal(await p.getAttribute('.jot','data-note'),id);
     await act('passport');await fit('护照');await act('close',null,'#modal');
     console.log(w,'preview frames and journal OK');
   }finally{await p.context().close()}
 }
};
