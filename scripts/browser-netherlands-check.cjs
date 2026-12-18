// Local-only test: isolated API/database; no production or personal data is edited.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),WebSocket=require('ws');
const origin='http://localhost:8081',apiOrigin='http://127.0.0.1:8105';
const delay=ms=>new Promise(r=>setTimeout(r,ms)),checks=[],errors=[],apiRequests=[];
fs.mkdirSync('artifacts',{recursive:true});
const secret=require('node:crypto').randomBytes(24).toString('hex');
const log=fs.openSync('artifacts/netherlands-qa.log','w');
const api=spawn(path.resolve('.venv/Scripts/python.exe'),['-m','uvicorn','backend.main:app','--host','127.0.0.1','--port','8105'],{windowsHide:true,stdio:['ignore',log,log],env:{...process.env,SOAP_ENV:'',RENDER:'',SOAP_WEB_DIST:'',DATABASE_URL:'',SOAP_CHAT_PROVIDER:'knowledge',SOAP_DB_PATH:path.resolve('.tools/netherlands-qa-'+Date.now()+'.db'),ADMIN_PASSWORD:secret,AI_API_KEY:'',ALLOWED_ORIGINS:origin}});
const browser=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run',`--user-data-dir=${path.resolve('.browser-netherlands-test-'+Date.now())}`,'--remote-debugging-port=9265','about:blank'],{windowsHide:true,stdio:'ignore'});
let socket,send,evaluate;const watchdog=setTimeout(()=>{api.kill();browser.kill();process.exit(1);},240000);
(async()=>{
 for(let i=0;i<80;i++){try{if((await fetch(apiOrigin+'/api/health')).ok)break;}catch{}await delay(200);}

 let target;for(let i=0;i<60;i++){try{target=await(await fetch('http://127.0.0.1:9265/json/new?about:blank',{method:'PUT'})).json();break;}catch{await delay(250);}}
 socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.once('open',resolve);socket.once('error',reject);});let id=0;const pending=new Map();
 socket.on('message',raw=>{const m=JSON.parse(raw);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);else if(m.method==='Network.requestWillBeSent'&&m.params.request.url.includes('/api/'))apiRequests.push(m.params.request.url);});
 send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id,t=setTimeout(()=>{pending.delete(n);reject(Error('Timeout '+method));},30000);pending.set(n,{resolve:v=>{clearTimeout(t);resolve(v);},reject:e=>{clearTimeout(t);reject(e);}});socket.send(JSON.stringify({id:n,method,params}));});
 evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const wait=async(expression,label,ms=20000)=>{const start=Date.now();while(Date.now()-start<ms){if(await evaluate(expression))return;await delay(150);}throw Error('Timed out: '+label);};
 const pass=name=>{checks.push(name);console.log('PASS',name);};
 const tap=async id=>{assert(await evaluate(`(()=>{const e=document.querySelector('[data-testid="${id}"]');if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true;})()`),id);await delay(120);};
 const click=async label=>{assert(await evaluate(`(()=>{const e=Array.from(document.querySelectorAll('[role="button"]')).find(e=>e.getAttribute('aria-label')===${JSON.stringify(label)});if(!e)return false;e.click();return true;})()`),label);await delay(120);};
 const screenshot=async name=>{await evaluate(`document.querySelector('[data-testid="world-section"]').scrollIntoView({block:'start'})`);await delay(150);const result=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('artifacts/'+name,Buffer.from(result.data,'base64'));};
 const cards=()=>evaluate(`Array.from(document.querySelectorAll('[data-testid^="skin-product-"]')).map(e=>e.getAttribute('data-testid').replace('skin-product-',''))`);
 const fit=()=>evaluate(`Array.from(document.querySelectorAll('[data-testid="world-section"], [data-testid="skin-concerns"], [data-testid^="skin-concern-"], [data-testid^="skin-product-"], [data-testid="skin-ask-guide"]')).every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1;})`);
 await send('Runtime.enable');await send('Page.enable');await send('Network.enable');
 await send('Network.setBlockedURLs',{urls:['http://localhost:8000/*','http://127.0.0.1:8000/*']});
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.origin===${JSON.stringify(origin)}){localStorage.setItem('nablus-cinematic-intro-seen-v2','1');localStorage.setItem('nablus-language','en');const original=window.fetch;window.fetch=function(input,init){if(typeof input==='string')input=input.replace(/http:\\/\\/(localhost|127\\.0\\.0\\.1):8000/,${JSON.stringify(apiOrigin)});return original.call(this,input,init);};window.__sourceLinks=[];window.open=(url)=>{window.__sourceLinks.push(url);return null;};}`});
 await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1250,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:origin});
 await wait(`!!document.querySelector('[data-testid="world-banner"]')&&!!localStorage.getItem('nablus-api-session')`,'homepage and isolated API session',120000);
 assert.equal(await evaluate(`document.querySelector('[data-testid="hero-create-soap"]').innerText.includes('Create Your Own Soap')`),true);
 assert.equal(await evaluate(`!!document.querySelector('[data-testid="world-section"]')`),false);
 assert.equal(await evaluate(`!!document.querySelector('[data-testid="skin-concerns"]')`),true);
 assert(await evaluate(`(()=>{const hero=document.querySelector('[data-testid="hero-title"]').closest('[data-testid="customer-dashboard"]');const banner=document.querySelector('[data-testid="world-banner"]');return !!hero&&banner.previousElementSibling.contains(document.querySelector('[data-testid="hero-title"]'));})()`));
 await tap('world-banner-explore');await wait(`!!document.querySelector('[data-testid="global-reach-page"]')`,'dedicated global page');
 pass('Renamed hero CTA, compact banner immediately below hero, unchanged Skin Care and dedicated world page');

 const fill=async(label,value)=>{await evaluate('(()=>{const e=Array.from(document.querySelectorAll("input,textarea")).find(e=>e.getAttribute("aria-label")==='+JSON.stringify(label)+');if(!e)throw Error("Missing input "+'+JSON.stringify(label)+');e.focus();e.select();})()');await send('Input.insertText',{text:value});};
 const snap=async(name,id)=>{await evaluate('document.querySelector(\'[data-testid="'+id+'"]\').scrollIntoView({block:"start"})');await delay(350);const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('artifacts/'+name,Buffer.from(shot.data,'base64'));};
 await wait('!!document.querySelector(\'[data-testid="world-section"]\')&&!document.querySelector(\'[data-testid="world-section"] [role="progressbar"]\')','world data');
 const ts=require('typescript');require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,file);
 const {translateText}=require('../src/translations.ts'),{worldText}=require('../src/worldLocale.ts'),{defaultWorld,nablusPoint,mapPoint}=require('../src/world.ts');
 const names=defaultWorld.countries.find(c=>c.code==='NL').names,languages=Object.keys(names),label=(text,language)=>translateText(worldText(text,language),language);let language='en';
 const select=async code=>{await click(label('Choose language',language));await tap('language-option-'+code);language=code;await wait(`document.documentElement.lang==='${code}'`,'selected language');};
 const initial=await(await fetch(apiOrigin+'/api/world')).json();
 await tap('world-country-NL');assert.equal(await evaluate(`document.querySelectorAll('[data-testid^="world-map-"]').length`),12);
 const geometry=await evaluate(`(()=>{const marker=document.querySelector('[data-testid="world-map-NL"]'),line=document.querySelector('[data-testid="world-connection-NL"]');return {x:Number(marker.getAttribute('cx')),y:Number(marker.getAttribute('cy')),d:line.getAttribute('d')};})()`),p=mapPoint(52,5);
 assert.equal(geometry.x,p.x);assert.equal(geometry.y,p.y);assert(geometry.d.startsWith('M'+nablusPoint.x+','+nablusPoint.y+' Q'));assert(geometry.d.endsWith(' '+p.x+','+p.y));assert.equal(await evaluate(`!!document.querySelector('[data-testid="world-partner-link"]')`),false);
 pass('Twelve countries, Netherlands marker and curved connection from Nablus; no unverified distributor link');
 const ar={'Ask about availability':'استفسر عن التوفر','Become a distributor':'أرغب أن أصبح موزّعاً','Submit request':'إرسال الطلب'};
 for(const code of languages){
  await select(code);await tap('world-country-NL');assert((await evaluate(`document.querySelector('[data-testid="world-country-NL"]').innerText`)).includes(names[code]));assert((await evaluate(`document.querySelector('[data-testid="world-country-details"]').innerText`)).includes(names[code]));
  const visitor=await(await fetch(apiOrigin+'/api/visitor',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json();await evaluate(`localStorage.setItem('nablus-api-session',${JSON.stringify(visitor.token)})`);
  for(const kind of ['availability','distributor']){
   const button=kind==='availability'?'Ask about availability':'Become a distributor';await click(code==='ar'?ar[button]:label(button,code));
   assert((await evaluate(`document.querySelector('[data-testid="world-request-form"]').innerText`)).includes(names[code]));
   for(const [key,value] of [['name','NL Browser '+code],['email','nl-'+code+'@example.com'],['message','Local Netherlands '+kind+' inquiry in '+code+'.']]){await evaluate(`(()=>{const e=document.querySelector('[data-testid="world-field-${key}"]');e.focus();e.select();})()`);await send('Input.insertText',{text:value});}
   await evaluate(`(()=>{const e=document.querySelector('[data-testid="world-contact-consent"]');(e.querySelector('input')||e).click();})()`);
   await click(code==='ar'?ar['Submit request']:label('Submit request',code));await wait(`!!document.querySelector('[data-testid="world-request-success"]')`,'saved '+kind+' '+code);
  }
  if(['ar','nl','ja'].includes(code))await snap('netherlands-'+code+'.png','world-country-details');
 }
 const login=await(await fetch(apiOrigin+'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:secret})})).json(),headers={Authorization:'Bearer '+login.token};
 const inbox=await(await fetch(apiOrigin+'/api/admin/world/requests',{headers})).json();assert.equal(inbox.total,24);for(const code of languages){assert.equal(inbox.items.filter(i=>i.country==='NL'&&i.language===code).length,2);assert.deepEqual(inbox.items.filter(i=>i.language===code).map(i=>i.kind).sort(),['availability','distributor']);}
 pass('Netherlands names and both real inquiry submissions in all twelve languages, saved privately with original language');
 await select('en');await click('Admin dashboard');await wait(`!!document.querySelector('input[aria-label="Admin password"]')`,'admin login');await fill('Admin password',secret);await click('Sign in');await wait(`!!document.querySelector('[role="button"][aria-label="World & distribution"]')`,'admin workspace ready');await click('World & distribution');await wait(`!!document.querySelector('[data-testid="admin-world-country-NL"]')`,'Netherlands admin');
 assert((await evaluate(`document.querySelector('[data-testid="admin-distribution-inbox"]').innerText`)).includes('Netherlands'));
 await tap('admin-world-country-NL');await fill('English note','Contact the team for Netherlands inquiries.');await click('Save countries & contact details');await wait(`document.body.innerText.includes('Country directory and contact details saved.')`,'admin save');
 let directory=await(await fetch(apiOrigin+'/api/world')).json(),nl=directory.countries.find(c=>c.code==='NL');assert.equal(nl.noteEn,'Contact the team for Netherlands inquiries.');assert.deepEqual(nl.names,names);assert.equal(nl.kind,'inquiry');assert.equal(nl.url,'');
 for(const old of initial.countries.filter(c=>c.code!=='NL')){const current=directory.countries.find(c=>c.code===old.code);for(const key of ['ar','en','lat','lon','kind','partner','url','sourceUrl','verifiedOn','active'])assert.deepEqual(current[key],old[key]);}
 const item=inbox.items[0];await click(item.id+' contacted');await delay(350);assert.equal((await(await fetch(apiOrigin+'/api/admin/world/requests',{headers})).json()).items.find(i=>i.id===item.id).status,'contacted');
 await click('Back to studio');await tap('world-banner-explore');await tap('world-country-NL');await wait(`document.querySelector('[data-testid="world-country-details"]').innerText.includes('Contact the team for Netherlands inquiries.')`,'edited Netherlands note');
 pass('Netherlands editable in admin, localized names preserved, inbox status workflow and original eleven countries unchanged');
 for(const code of ['ar','nl','ja']){await select(code);for(const width of [320,390]){await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:true});await delay(180);assert(await evaluate(`['world-section','world-map','world-country-NL','world-country-details','world-request-form'].every(id=>{const e=document.querySelector('[data-testid="'+id+'"]');if(!e)return true;const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1;})`));}await snap('netherlands-mobile-'+code+'.png','world-section');}
 assert.deepEqual(errors,[]);assert(apiRequests.every(u=>new URL(u).origin===apiOrigin));pass('Arabic RTL and Dutch/Japanese mobile layout at 320 and 390 pixels; no browser errors');
 fs.writeFileSync('artifacts/netherlands-browser.json',JSON.stringify({checks,errors},null,2));
})().catch(async error=>{console.error(error);process.exitCode=1;if(evaluate)try{fs.writeFileSync('artifacts/netherlands-failure.txt',await evaluate('document.body.innerText'));const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('artifacts/netherlands-failure.png',Buffer.from(shot.data,'base64'));}catch{}}).finally(async()=>{clearTimeout(watchdog);if(send)try{await Promise.race([send('Browser.close'),delay(1000)]);}catch{}socket?.close();browser.kill();api.kill();fs.closeSync(log);process.exit(process.exitCode||0);});
