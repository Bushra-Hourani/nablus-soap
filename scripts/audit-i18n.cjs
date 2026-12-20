const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),Module=require('node:module');
const languages=['ar','en','nl','de','zh','ko','es','id','ms','tr','ja','fi'];
const inventory=new Map(),seeds=Object.fromEntries(languages.map(l=>[l,{}]));
const brands=new Set(['NABLUS','Nablus','SOAP & STORIES','Soap & Stories','Zaytouna AI','Nablus Soap Company','Nablus Soap','AI','QR','SVG','PNG','CSV','UTC','EN','NL','DE','KO','ES','ID','MS','NFC','NFKC','NFKD','GET','PUT','POST','PATCH','BEGIN IMMEDIATE']);
const words=new Set(('active paused new contacted closed original traditional modern premium plain olive tiles classic arched band linen gold none square rounded round botanical heritage minimal herbal floral fruit citrus milk spice mineral gift everyday discovery ingredients mixing pouring cutting stamping drying wrapping soap water base color name summary concept notes title message palette packaging ribbon stamp save download share send error success language description approved unknown unavailable dashboard collection rewards history reviews acne wrinkles aging blackheads sensitive dry honey lavender mint fig cinnamon date saffron thyme lemon sage avocado pomegranate indonesia japan malaysia usa singapore germany turkey finland oman spain learn public private prototype company points model connected account confirm cancel back next yes no retry delete remove enter close scan source filter search loading open footer story explore workshop starts completed product products reset restart welcome busy idle enabled disabled help settings insights feedback contact phone email address year month day today'.split(' ')));
function human(s,display=false){
 if(typeof s!=='string')return false;s=s.trim();
 if(!s||brands.has(s)||s.length>3000||/^(https?:|mailto:|tel:|data:|\.|\/|#)/i.test(s)||/[\u0600-\u06ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(s)||s.includes('|'))return false;
 if(languages.includes(s))return false;
 if(/^(?:translate|rotate|scale)\(|^(?:skin|collection|factory|admin|world|intro|discover|showcase)-[\w-]*\{/.test(s))return false;
 // CSS variables, media queries and DOM selectors are implementation strings.
 if(/^--[a-z][\w-]*$|^\[data-[\w-]+\]$|^\([a-z-]+:\s*[a-z-]+\)(?: and .*)?$/.test(s))return false;
 if(/\.(?:png|svg|jpe?g|mp4|vtt|csv|json)$|^(?=.*[A-Z])(?=.*\d)[A-Z\d_-]+$/.test(s))return false;
 if(/^url\(|^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$|^(?:Arial|Tahoma|Georgia|sans-serif|serif)[, ]/.test(s))return false;
 if(/^(?:image|text|application|video)\/[\w.+-]+$/.test(s))return false;
 if(/^[@^;&]|\d+(?:px|deg)\b|\.json$|prefers-reduced-motion|keep enum values|company\/catalog facts/.test(s))return false;
 if(/^(SELECT|INSERT|UPDATE|CREATE|DELETE|PRAGMA|ALTER|Return JSON)/.test(s))return false;
 if(/[<>\\_=]/.test(s)||/\b(?:rgba|localhost|function|sqlite|VARCHAR|typeof|await|undefined|px|require|useState|application\/json)\b/.test(s))return false;
 if(!/[A-Za-z]{2}/.test(s))return false;
 if(/^[a-z][a-z0-9-]*$/.test(s)&&!words.has(s)&&!display)return false;
 if(/^[A-Za-z]+(?:[-/][A-Za-z]+)+$/.test(s)&&!words.has(s.toLowerCase()))return false;
 return true;
}
function add(source,file,kind='literal',display=false){if(!human(source,display))return;source=source.trim();if(!inventory.has(source))inventory.set(source,{source,files:[],kinds:[]});const entry=inventory.get(source);if(!entry.files.includes(file))entry.files.push(file);if(!entry.kinds.includes(kind))entry.kinds.push(kind);}
function displayed(n,sf){
 for(let p=n.parent;p;p=p.parent){
  if(ts.isCallExpression(p)&&['t','adminCopy'].includes(p.expression.getText(sf))&&p.arguments.length===1)return false;
  if(ts.isPropertyAssignment(p)&&['year','month','day','hour','minute','second','timeZone'].includes(p.name.getText(sf)))return false;
  if(ts.isBinaryExpression(p)&&['===','!==','==','!='].includes(p.operatorToken.getText(sf)))return false;
  if(ts.isJsxAttribute(p))return ['accessibilityLabel','accessibilityHint','title','placeholder','label','subtitle'].includes(p.name.getText(sf));
  if(ts.isJsxElement(p))return /^(?:Text|SText|SvgText|AText)$/.test(p.openingElement.tagName.getText(sf));
  if(ts.isSourceFile(p))break;
 }return false;
}
function pair(source,target,language,file){if(typeof source!=='string'||typeof target!=='string'||!source.trim()||!target.trim())return;if(language==='en')return;seeds[language][source.trim()]=target.trim();add(source,file,'existing-translation',true);}
function literal(node){if(ts.isStringLiteralLike(node))return node.text;if(ts.isTemplateExpression(node))return node.head.text+node.templateSpans.map((span,i)=>`{${i}}`+span.literal.text).join('');return null;}
const files=[...fs.readdirSync('src').filter(f=>/\.tsx?$/.test(f)).map(f=>'src/'+f),'App.tsx','NaplusSoapApp.tsx'];
for(const file of files){
 const sf=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 function walk(n){
  if(file==='src/worldLocale.ts'&&ts.isPropertyAssignment(n)&&ts.isStringLiteral(n.name)&&ts.isArrayLiteralExpression(n.initializer)){add(n.name.text,file);return;}
  if(ts.isPropertyAssignment(n)&&languages.includes(n.name.getText(sf).replace(/['"]/g,''))&&n.name.getText(sf).replace(/['"]/g,'')!=='en')return;
  if(ts.isCallExpression(n)&&['t','label'].includes(n.expression.getText(sf))&&n.arguments.length>=2){const a=literal(n.arguments[0]),e=literal(n.arguments[1]);if(a&&e&&/[\u0600-\u06ff]/.test(a))pair(e,a,'ar',file);}
  if(ts.isConditionalExpression(n)){const a=literal(n.whenTrue),e=literal(n.whenFalse);if(a&&e&&/[\u0600-\u06ff]/.test(a))pair(e,a,'ar',file);}
  if(ts.isObjectLiteralExpression(n)){
   const values={};for(const prop of n.properties)if(ts.isPropertyAssignment(prop)){const v=literal(prop.initializer);if(v!==null)values[prop.name.getText(sf).replace(/['"]/g,'')]=v;}
   if(values.en&&values.ar)pair(values.en,values.ar,'ar',file);
   for(const key of Object.keys(values))if(key.endsWith('En')&&values[key.slice(0,-2)+'Ar'])pair(values[key],values[key.slice(0,-2)+'Ar'],'ar',file);
  }
  if(ts.isStringLiteralLike(n)||ts.isJsxText(n))add(n.text,file,'literal',displayed(n,sf));
  if(ts.isTemplateExpression(n))add(literal(n),file,'template');
  ts.forEachChild(n,walk);
 }walk(sf);
}
function jsonStrings(value,file){
 if(typeof value==='string'){add(value,file);return;}
 if(Array.isArray(value)){value.forEach(v=>jsonStrings(v,file));return;}
 if(!value||typeof value!=='object')return;
 if(value.en&&value.ar)pair(value.en,value.ar,'ar',file);
 for(const key of Object.keys(value)){if(languages.includes(key)&&key!=='en')continue;jsonStrings(value[key],file);if(key.endsWith('En')&&typeof value[key]==='string'&&value[key.slice(0,-2)+'Ar'])pair(value[key],value[key.slice(0,-2)+'Ar'],'ar',file);}
}
for(const file of ['backend/seed.json','backend/knowledge/soap_faq.json','backend/knowledge/soap_handbook.json','shared/skincare.json','shared/world.json'])jsonStrings(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),file);
// All previously shipped source keys remain supported; omit malformed/technical keys.
for(const file of ['tr','ja','fi'])for(const [source,target] of Object.entries(JSON.parse(fs.readFileSync(`shared/locales/${file}.json`,'utf8')))){if(human(source)){seeds[file][source]=target;}}
function load(file,stubs={}){const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,m={exports:{}},req=Module.createRequire(path.resolve(file));new Function('require','module','exports',code)(name=>{if(name in stubs)return stubs[name];const target=path.resolve(path.dirname(file),name+'.ts');return name.startsWith('.')&&fs.existsSync(target)?load(target,stubs):req(name);},m,m.exports);return m.exports;}
for(const [file,key] of [['src/i18n.ts','baseWords'],['src/locale.ts','baseExtras']]){
 const data=load(file,{'./translations':{translateText:x=>x}})[key];
 for(const lang of languages.filter(l=>!['en','tr','ja','fi'].includes(l)))data.en.forEach((source,i)=>pair(source,data[lang][i],lang,file));
}
const admin=load('src/adminCopy.ts',{'./Localization':{},'./translations':{translateText:x=>x},'./adminPolishCopy':load('src/adminPolishCopy.ts')});
for(const key of admin.adminKeys)for(const lang of languages)pair(admin.adminText(key,'en'),admin.adminText(key,lang),lang,'src/adminCopy.ts');
const reviewed=JSON.parse(fs.readFileSync('shared/locales/reviewed.json','utf8'));for(const [source,translations] of Object.entries(reviewed))for(const [lang,target] of Object.entries(translations))pair(source,target,lang,'shared/locales/reviewed.json');
const products=load('src/locale.ts',{'./translations':{translateText:x=>x}}).productNames;
for(const lang of languages)if(products[lang])products.tr.forEach((source,i)=>{if(!['tr','ja','fi'].includes(lang))pair(source,products[lang][i],lang,'src/locale.ts');});
const worldFile='src/worldLocale.ts',worldSource=ts.createSourceFile(worldFile,fs.readFileSync(worldFile,'utf8'),ts.ScriptTarget.Latest,true);
function worldSeeds(n){if(ts.isPropertyAssignment(n)&&ts.isStringLiteral(n.name)&&ts.isArrayLiteralExpression(n.initializer)){const values=n.initializer.elements.map(literal);if(values.length===7)['nl','de','zh','ko','es','id','ms'].forEach((l,i)=>pair(n.name.text,values[i],l,worldFile));}ts.forEachChild(n,worldSeeds);}worldSeeds(worldSource);
// Compile multilingual country, skincare and collection labels from explicit data.
function align(value,file){
 if(!value||typeof value!=='object')return;
 // In catalog/world records, "id" is the stable record ID, not Indonesian.
 // Indonesian labels come from explicit locale tables and names.id instead.
 if(!Array.isArray(value)&&typeof value.en==='string')for(const lang of languages)if(lang!=='id'&&typeof value[lang]==='string')pair(value.en,value[lang],lang,file);
 if(!Array.isArray(value)&&typeof value.en==='string'&&value.names)for(const lang of languages)if(value.names[lang])pair(value.en,value.names[lang],lang,file);
 Object.values(value).forEach(v=>{if(v&&typeof v==='object')align(v,file);});
}
for(const file of ['shared/world.json','shared/skincare.json'])align(JSON.parse(fs.readFileSync(file,'utf8')),file);
fs.mkdirSync('artifacts',{recursive:true});fs.mkdirSync('.tools',{recursive:true});
const list=[...inventory.values()].sort((a,b)=>a.source.localeCompare(b.source));
fs.writeFileSync('artifacts/i18n-source-inventory.json',JSON.stringify({languages,count:list.length,entries:list},null,2));
fs.writeFileSync('.tools/i18n-seeds.json',JSON.stringify(seeds,null,2));
console.log(JSON.stringify({sources:list.length,existing:Object.fromEntries(languages.map(l=>[l,Object.keys(seeds[l]).length])),unseeded:Object.fromEntries(languages.filter(l=>l!=='en').map(l=>[l,list.filter(x=>!seeds[l][x.source]).length]))}));
