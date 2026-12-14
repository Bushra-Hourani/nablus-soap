const fs=require('node:fs'),ts=require('typescript'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=ts.transpileModule(fs.readFileSync('src/pourTimeline.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const moduleValue={exports:{}};vm.runInNewContext(code,{module:moduleValue,exports:moduleValue.exports});const {pourFrame,POUR_DURATION}=moduleValue.exports;
let previous=1;for(let t=1600;t<=7600;t+=50){const frame=pourFrame(t);assert(frame.fill<=previous);assert(frame.fill>=0);previous=frame.fill;}assert.equal(previous,0,'Every pour drains completely');
for(const t of [8300,8700,9300]){const frame=pourFrame(t);assert.equal(frame.phase,'empty');assert.equal(frame.fill,0);assert.equal(frame.streamStart,0);assert.equal(frame.streamEnd,0);assert.equal(frame.opacity,1,'Empty vessel remains visible before reset');}
assert.equal(pourFrame(9800).fill,0,'Bottle stays empty while returning');assert.equal(pourFrame(10400).opacity,0,'Refill is concealed during reset');assert.equal(pourFrame(10400).fill,1);assert.equal(pourFrame(11500).fill,1);assert.equal(pourFrame(11500).tilt,0);assert.equal(pourFrame(11500).phase,'ready');
assert.equal(JSON.stringify(pourFrame(POUR_DURATION+500)),JSON.stringify(pourFrame(500)),'Loop returns to the starting state');
console.log('PASS: monotonic complete drain, visible empty hold, stream termination, empty return, concealed refill, and repeat cycle.');
