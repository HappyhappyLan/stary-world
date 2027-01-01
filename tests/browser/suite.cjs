module.exports=async env=>{
  const tests=['folio','moments','inbox','day-print','transfer12','looks13','memories','phone12','upgrade','sky-test','experience','walk','media-test','resilience','story','cards'];
  const selected=process.argv.slice(2);
  for(const name of selected)env.assert.ok(tests.includes(name),'Unknown test '+name);
  for(const task of selected.length?selected:tests){
    console.log('Starting',task);
    await require('./'+task+'.cjs')(env);
    env.assert.deepEqual(env.errors,[]);console.log('Passed',task);
  }
};
