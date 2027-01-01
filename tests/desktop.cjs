'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),compile=require('../desktop/build.cjs');
const work=path.join(root,'output','build');fs.mkdirSync(work,{recursive:true});
const fixture=JSON.parse(fs.readFileSync(path.join(root,'备份','原始足迹-55城.json'),'utf8'));
Object.assign(fixture,{version:5,release:'1.5',autoFile:'stary-world-v1.5'});
fixture.journal.profile.slogan='desktop-fixture';
const sleep=ms=>new Promise(done=>setTimeout(done,ms));
async function check(empty){
  const tmp=fs.mkdtempSync(path.join(work,'isolated-'));
  const json=path.join(tmp,'足迹自动备份.json');
  try{
    const exe=compile(tmp,true);
    fs.copyFileSync(path.join(__dirname,'browser','test-exif.jpg'),path.join(tmp,'fixture.jpg'));
    if(!empty)fs.writeFileSync(json,JSON.stringify(fixture),{flag:'wx'});
    for(const name of empty?['empty']:['start','again']){
      const job=cp.spawnSync(exe,[],{env:{...process.env,STARY_TEST_CASE:name},cwd:tmp,windowsHide:true,stdio:'inherit',timeout:60000});
      if(job.error)throw job.error;
      assert.equal(job.status,0,'WebView2 check: '+name);
      const src=JSON.parse(fs.readFileSync(json,'utf8'));
      assert.equal(src.version,5);assert.equal(src.journal.visits.length,55);
      if(empty){
        for(const [input,label] of [['profile','Windows个人主页'],['backup','Windows自动备份']]){
          fs.copyFileSync(path.join(tmp,input+'.png'),path.join(root,'预览',label+'.png'));
        }
        const archived=JSON.parse(fs.readFileSync(path.join(tmp,'manual.json'),'utf8'));
        assert.deepEqual(archived.journal,src.journal);assert.deepEqual(archived.images,src.images);
        assert.ok(!archived.autoFile);
      }else{
        const row=src.journal.visits.find(v=>v.text==='关窗前的最后一行');
        assert.ok(row?.tags.includes('海风'));assert.equal(row.photos.length,1);
        assert.match(src.images[row.photos[0]],/^data:image\/jpeg;base64,/);
        assert.equal(src.journal.profile.slogan,name==='start'?'desktop-fixture':'external-conflict');
      }
      assert.equal(fs.readdirSync(tmp).filter(n=>n.endsWith('.tmp')).length,0);
      await sleep(800);
    }
  }finally{
    if(path.dirname(tmp)!==work||!/^isolated-[a-z0-9]{6}$/i.test(path.basename(tmp)))throw Error('Unexpected fixture path');
    await sleep(1200);
    fs.rmSync(tmp,{recursive:true,force:true,maxRetries:6,retryDelay:250});
  }
}
(async()=>{await check(false);await check(true);console.log('Desktop verification passed.')})().catch(e=>{console.error(e);process.exitCode=1});
