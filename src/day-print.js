'use strict';
// Read-only export. The preview canvas is the only source for the download.
// Each image is bounded to five entries, even for very long photo albums.
function dayPrint(frames,date,back){
  const cities=keys(frames.map(f=>f.city)),pages=DayPage.pageCount(frames);
  const defaultTitle=cities.length<3?cities.join(' · '):'旅行中的一天';
  const covers=[['lake','月夜'],['golden','落日'],['canal','水巷']];
  const photos=frames.some(f=>f.src),details=frames.some(f=>f.text||f.title);
  const showTime=frames.some(f=>f.time),hasDate=!!date;
  const opts={index:0,title:defaultTitle,cover:'lake',date:hasDate?dateLabel(date,'number'):'',time:true,words:false,photos:false};
  dialog('手账长图',`<div class="studio-body" id="leaf-studio">
    <button type="button" id="poster-stage" aria-label="放大手账预览" aria-busy="true"><span>正在绘制这一页…</span></button>
    <div class="poster-controls stack">
      ${field('手账标题',`<input id="leaf-name" value="${h(defaultTitle)}" maxlength="32" placeholder="这一天">`)}
      <div><span class="form-label">封面插画</span>
        <div class="leaf-covers">${covers.map(([key,name])=>`<button type="button" data-cover="${key}" aria-pressed="${key===opts.cover}"><img alt="" src="${DayArt.scene(key)}">${name}</button>`).join('')}</div>
      </div>
      <div class="privacy-picks">
        ${hasDate||showTime?switchLabel('leaf-dated','显示日期和时刻',true):''}
        ${details?switchLabel('leaf-words','显示具体地点和手记摘录',false):''}
        ${photos?switchLabel('leaf-photos','使用旅行照片',false):''}
      </div>
      ${pages>1?`<label class="field"><span>选择要保存的页</span>
        <select id="leaf-page">${Array.from({length:pages},(_,i)=>option(String(i),'第 '+(i+1)+' 页，共 '+pages+' 页',String(opts.index))).join('')}</select></label>`:''}
      ${muted('只保存预览中的内容。未选用照片时以插画代替，手记过长会节选。请在分享前核对标题、地点和日期。')}
    </div></div>`,`<small id="leaf-size" role="status"></small><button type="button" class="primary" id="leaf-save" disabled>${icon('download')}${pages>1?'保存本页 PNG':'保存 PNG'}</button>`,'card-dialog leaf-dialog',back);
  const stage=$('#poster-stage'),size=$('#leaf-size'),save=$('#leaf-save');
  let seq=0,canvas=null;
  async function renderSheet(){
    const cur=++seq;canvas=null;save.disabled=true;size.textContent='';
    stage.setAttribute('aria-busy','true');
    try{
      const model=DayPage.layout(frames,opts),c=await DayPage.draw(model);
      if(cur!==seq||!stage.isConnected)return;
      c.setAttribute('role','img');c.setAttribute('aria-label',model.title+'，手账长图，第 '+(model.index+1)+' 页');
      stage.replaceChildren(c);canvas=c;stage.setAttribute('aria-busy','false');
      size.textContent=c.width+' × '+c.height+(pages>1?'  ·  '+(opts.index+1)+' / '+pages:'');save.disabled=false;
    }catch(e){
      if(cur!==seq||!stage.isConnected)return;
      stage.replaceChildren('暂时无法绘制，请重试。');stage.setAttribute('aria-busy','false');reportError(e);
    }
  }
  const recheck=()=>{
    opts.title=$('#leaf-name').value.trim();opts.index=Number($('#leaf-page')?.value||0);
    opts.time=!!$('#leaf-dated')?.checked;opts.date=opts.time&&hasDate?dateLabel(date,'number'):'';
    opts.words=!!$('#leaf-words')?.checked;opts.photos=!!$('#leaf-photos')?.checked;renderSheet();
  };
  $('#leaf-name').oninput=recheck;
  for(const el of modal.querySelectorAll('.privacy-picks input,#leaf-page'))el.onchange=recheck;
  for(const b of modal.querySelectorAll('[data-cover]'))b.onclick=()=>{
    opts.cover=b.dataset.cover;
    for(const el of modal.querySelectorAll('[data-cover]'))el.setAttribute('aria-pressed',String(b===el));
    renderSheet();
  };
  stage.onclick=()=>{
    if(!canvas)return;
    const view=document.createElement('dialog');
    view.className='leaf-zoom';view.setAttribute('aria-label','放大手账预览');
    const button=document.createElement('button');
    button.type='button';button.setAttribute('aria-label','收起预览');
    button.innerHTML=icon('shrink',17)+'<span>收起预览</span>';
    const sheet=document.createElement('canvas');
    sheet.width=canvas.width;sheet.height=canvas.height;
    sheet.getContext('2d').drawImage(canvas,0,0);
    sheet.setAttribute('role','img');sheet.setAttribute('aria-label',canvas.getAttribute('aria-label'));
    view.append(button,sheet);document.body.appendChild(view);
    view.addEventListener('click',()=>view.close());
    view.addEventListener('close',()=>view.remove(),{once:true});
    view.showModal();
  };
  save.onclick=async()=>{
    if(!canvas)return;
    const source=canvas;save.disabled=true;
    try{
      const blob=await new Promise(resolve=>source.toBlob(resolve,'image/png'));
      if(!save.isConnected||source!==canvas)return;
      if(!blob)throw Error('长图生成失败，请重试。');
      saveBlob(blob,'Stary-World-Day-'+String(opts.index+1).padStart(2,'0')+'.png');size.textContent='PNG 已生成';
    }catch(e){if(save.isConnected)reportError(e)}
    finally{if(save.isConnected&&source===canvas)save.disabled=false}
  };
  renderSheet();
}
