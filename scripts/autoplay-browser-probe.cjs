// Test instrumentation only: call the browser's real play() with its real policy.
// Record outcomes without synthesizing playback or changing media permissions.
module.exports=`(()=>{
 const original=HTMLMediaElement.prototype.play;
 let next=0;
 HTMLMediaElement.prototype.play=function(...args){
  if(this.getAttribute('data-testid')!=='cinematic-video')return original.apply(this,args);
  if(!this.__autoplayProbe){
   this.__autoplayProbe={id:++next,calls:[],events:[]};
   for(const name of ['playing','pause','seeking','loadedmetadata','emptied'])this.addEventListener(name,()=>this.__autoplayProbe.events.push({name,time:this.currentTime,muted:this.muted}));
  }
  const call={muted:this.muted,time:this.currentTime,success:false};this.__autoplayProbe.calls.push(call);
  return original.apply(this,args).then(result=>{call.success=true;return result;},error=>{call.error=error.name;throw error;});
 };
})();`;
