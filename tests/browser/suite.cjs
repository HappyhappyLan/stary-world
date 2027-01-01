module.exports=async env=>{
  for(const task of ['experience','walk','media-test','resilience','story','cards']){
    console.log('Starting',task);
    await require('./'+task+'.cjs')(env);
    env.assert.deepEqual(env.errors,[]);console.log('Passed',task);
  }
};
