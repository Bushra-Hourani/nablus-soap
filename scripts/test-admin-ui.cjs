const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require('typescript'),Module=require('node:module');
function load(file,stubs={}){const source=fs.readFileSync(file,'utf8'),code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText;const module={exports:{}};const req=Module.createRequire(require('node:path').resolve(file));new Function('require','module','exports',code)(name=>name in stubs?stubs[name]:req(name),module,module.exports);return module.exports;}
const {adminLanguages,adminKeys,adminText}=load('src/adminCopy.ts',{'./Localization':{},'./adminPolishCopy':load('src/adminPolishCopy.ts'),'./translations':{translateText:t=>t}});
for(const key of adminKeys)for(const lang of adminLanguages){const text=adminText(key,lang);assert.equal(typeof text,'string',key+'/'+lang);assert(text.trim(),key+'/'+lang);assert(!text.includes('undefined'));}
const {CUSTOMER_SITE,publicBase,campaignLink,qrSvg}=load('src/adminQr.ts',{'./export':{downloadText(){}}});
for(const url of ['http://localhost:8081','https://localhost','https://127.0.0.1','https://192.168.1.2','https://10.0.0.1','https://172.16.2.1','https://[::1]','https://example.local','javascript:alert(1)','https://user:secret@example.com','https://example.com/?token=x'])assert.equal(publicBase(url),null,url);
const link=campaignLink(CUSTOMER_SITE,'fig','factory');assert.equal(link,'https://nablus-soap.onrender.com/?product=fig&campaign=factory');
const svg=qrSvg(link);assert(svg.includes('shape-rendering="crispEdges"'));assert(svg.includes('viewBox="0 0 '));assert(svg.includes('<path d="M4 '));
fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/admin-campaign-qr.svg',svg);
console.log(`PASS: ${adminKeys.length*adminLanguages.length} workspace translations, public QR URL validation, stable campaign attribution and exportable SVG with quiet zone.`);
