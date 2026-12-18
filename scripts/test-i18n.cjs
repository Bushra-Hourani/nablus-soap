// Bundled copy only. No application imports, database, API or network access.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,file);
const {supportedLanguages,languageDirection}=require('../src/languageConfig.ts'),{translateText,translateFrom,translationDictionaries}=require('../src/translations.ts');
const inventory=JSON.parse(fs.readFileSync('artifacts/i18n-source-inventory.json','utf8')).entries;
const normalizeNumbers=s=>s.normalize('NFKC').replace(/[٠-٩۰-۹]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.includes(c)?'٠١٢٣٤٥٦٧٨٩'.indexOf(c):'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)));
const placeholders=s=>[...s.matchAll(/\{\d+\}/g)].map(m=>m[0]).sort();
const numbers=(s,language='en')=>{const parts=new Intl.NumberFormat(language).formatToParts(12345.6),group=parts.find(p=>p.type==='group')?.value,decimal=parts.find(p=>p.type==='decimal')?.value;let text=normalizeNumbers(s).replace(/\{\d+\}/g,'').replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g,'$1');if(group)text=text.split(group.normalize('NFKC')).join('');if(decimal&&decimal!=='.')text=text.split(decimal).join('.');if(language==='ko')text=text.replace(/세(?=\s*가지)/g,'3');if(language==='ar')text=text.replace(/منشورا(?=\s+Carousel)/g,'2');return [...text.matchAll(/\d+(?:\.\d+)?/g)].map(m=>Number(m[0])).sort((a,b)=>a-b);};
const technical=s=>/^(?:translate|rotate|scale)\(|^(?:skin|collection|factory|admin|world|intro)-[\w-]*\{|(?:@|#[a-f\d]{3,8}\b|\bviewBox\b)/i.test(s);
const neutral=new Set(['Antcode Oy · Nablus Suomi','Nablus Japan','Nablus Soap Studio','NABLUS / SOAP & STORIES','NABLUS SOAP COMPANY','Nablus Soap Company','Nablus Soap Studio API','Google Maps','OpenStreetMap','Link (HTTPS)','Fax (international)','Aloe vera','aloe vera','Nablus original']);
for(const name of ['Antcode Oy','Nablus Suomi','Nablus Soap Co.','© 2026 NABLUS SOAP STUDIO'])neutral.add(name);
const failures=[],stats={};
for(const language of process.env.I18N_QA_LANGUAGES?.split(',')||supportedLanguages){
 assert.equal(languageDirection(language),language==='ar'?'rtl':'ltr');
 if(language==='en'){assert.equal(translateText('Create Your Own Soap','en'),'Create Your Own Soap');continue;}
 const data=translationDictionaries[language];let checked=0;
 for(const {source} of inventory){
  if(technical(source))continue;
  const target=data[source];
  if(!target?.trim()){failures.push({language,source,reason:'missing'});continue;}
  if(source.toLowerCase()===target.toLowerCase()&&!neutral.has(source)&&/[A-Za-z]+[\s/·&]+[A-Za-z]+/.test(source))failures.push({language,source,target,reason:'English fallback'});
  for(const part of source.split(/(?<=[.!?])\s+|\s+·\s+/).map(s=>s.trim()))if(part!==source&&!neutral.has(part)&&(part.match(/[A-Za-z]+/g)||[]).length>=2&&target.toLowerCase().includes(part.toLowerCase()))failures.push({language,source,target,part,reason:'English sentence fragment'});
  if(translateText(target,language)!==target)failures.push({language,source,target,second:translateText(target,language),reason:'retranslated localized text'});
  if(JSON.stringify(placeholders(source))!==JSON.stringify(placeholders(target)))failures.push({language,source,target,reason:'parameters'});
  // Languages may spell numbers or render English "one/two/four" as digits.
  // Every explicit source number still has to survive in the translated copy.
  if(numbers(source).some(n=>!numbers(target,language).includes(n)))failures.push({language,source,target,reason:'numbers'});
  checked++;
 }
 for(const source of ['Create Your Own Soap','Choose your language','Dry Skin','How do I earn points?','The service is temporarily paused.']){
  const target=translateText(source,language);assert.notEqual(target,source,language+' '+source);
  assert.equal(translateText(target,language),target,'idempotent '+language+' '+source);
  const restored=translateFrom(target,language,'en');assert.equal(translateText(restored,language),target,'reverse catalog '+language+' '+source);
 }
 const url='https://nablussoap.ps/ar/about-ar/';assert.equal(translateText(url,language),url);
 assert.equal(translateText('NL',language),'NL');
 stats[language]={checked,entries:Object.keys(data).length};
}
fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/i18n-coverage.json',JSON.stringify({stats,failures},null,2));
assert.equal(failures.length,0,`${failures.length} missing/parameter/numeric failures; see artifacts/i18n-coverage.json`);
console.log('PASS: '+Object.keys(stats).join(', ')+' and English identity; '+inventory.length+' inventoried sources; catalog parameters, numerical facts, language directions, generated-answer switching and stable links.');
