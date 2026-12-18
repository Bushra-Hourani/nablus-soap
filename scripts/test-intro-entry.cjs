const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
function load(storage){const source=ts.transpileModule(fs.readFileSync('src/introStorage.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;const module={exports:{}};new Function('require','module','exports',source)(()=>({deviceStorage:storage}),module,module.exports);return module.exports;}
const values=new Map([['nablus-api-session','qa-visitor'],['nablus-studio-v2',JSON.stringify({points:145,designs:[{id:'saved-qa-design'}]})]]),storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
const {shouldShowIntro,markIntroSeen,INTRO_SEEN_KEY}=load(storage),originalSession=values.get('nablus-api-session'),originalDesigns=values.get('nablus-studio-v2');
assert.equal(shouldShowIntro(),true,'A new visitor sees the welcome film');
values.set('nablus-cinematic-intro-seen-v1','1');values.set(INTRO_SEEN_KEY,'1');
assert.equal(shouldShowIntro(),true,'Previously watched or skipped films must still appear on the next opening');
markIntroSeen();assert.equal(shouldShowIntro(),true,'Finishing or skipping does not disable the next opening');
assert.equal(values.get('nablus-api-session'),originalSession);assert.equal(values.get('nablus-studio-v2'),originalDesigns);
const blocked=load({getItem(){throw Error('Storage blocked');},setItem(){throw Error('Storage blocked');}});
assert.equal(blocked.shouldShowIntro(),true);assert.doesNotThrow(()=>blocked.markIntroSeen());
console.log('PASS welcome film on every opening, including returning visitors and blocked storage; saved designs, points and visitor sessions preserved.');
