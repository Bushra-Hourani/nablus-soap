// Compare actual rendered text with the public catalog, allowing original
// company names, language autonyms, country codes and customer-authored data.
const fs=require('node:fs'),ts=require('typescript'),assert=require('node:assert/strict');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,file);
const {translateText}=require('../src/translations.ts');
const sources=new Set(JSON.parse(fs.readFileSync('artifacts/i18n-source-inventory.json','utf8')).entries.map(e=>e.source));
const autonyms=new Set(Object.values(require('../shared/languages.json')).flatMap(v=>[v.name,v.label]));
// Original company branding, UTC units and the fixture's named campaign are
// records/identifiers, not interface copy. Borrowed product names may differ
// only in capitalization (e.g. Indonesian lavender/lemon/mint).
const originalNames=new Set(['Factory collection']);
const englishCaptions=new Set(require('../assets/intro/subtitles.en.json').map(cue=>cue.text));
const files=process.argv.slice(2);if(!files.length)files.push('artifacts/language-pages.json','artifacts/admin-language-pages.json');
const failures=[],stats=[];
for(const file of files){
 const pages=JSON.parse(fs.readFileSync(file,'utf8'));
 for(const page of pages){
  if(page.language==='en')continue;
  let checked=0;
  for(const value of page.nodes||[]){
   const text=value.trim();if(!text||/^[A-Z]{2}$/.test(text)||autonyms.has(text)||originalNames.has(text)||/^(?:NABLUS\s*·|·\s*UTC)$/.test(text))continue;
   // Arabic interfaces intentionally show the original English subtitle track.
   if(page.language==='ar'&&/video|film|story/.test(page.page)&&englishCaptions.has(text))continue;
   if(sources.has(text)){checked++;const target=translateText(text,page.language);if(target.toLocaleLowerCase()!==text.toLocaleLowerCase())failures.push({file,language:page.language,page:page.page,source:text,target});}
  }
  stats.push({file,language:page.language,page:page.page,checked,nodes:page.nodes?.length||0});
 }
}
fs.writeFileSync('artifacts/i18n-rendered-copy.json',JSON.stringify({stats,failures},null,2));
assert.equal(failures.length,0,`${failures.length} untranslated rendered catalog strings; see artifacts/i18n-rendered-copy.json`);
console.log('PASS: rendered catalog copy on '+stats.length+' localized page/section snapshots.');
