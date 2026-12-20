// Production frontend against a disposable local SQLite database, never Neon.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),WebSocket=require('ws');
const stamp=Date.now(),port=18100+process.pid%1400,debug=21100+process.pid%1400,origin='http://127.0.0.1:'+port,delay=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync('artifacts',{recursive:true});
const log=fs.openSync('artifacts/discover-qa.log','w'),secret=require('node:crypto').randomBytes(24).toString('hex');
const api=spawn(path.resolve('.venv/Scripts/python.exe'),['-m','uvicorn','backend.main:app','--host','127.0.0.1','--port',String(port)],{windowsHide:true,stdio:['ignore',log,log],env:{...process.env,SOAP_ENV:'',RENDER:'',SOAP_WEB_DIST:path.resolve('dist'),DATABASE_URL:'',SOAP_CHAT_PROVIDER:'knowledge',SOAP_DB_PATH:path.resolve('.tools/discover-qa-'+stamp+'.sqlite'),ADMIN_PASSWORD:secret,AI_API_KEY:'',ALLOWED_ORIGINS:origin}});
const browser=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-background-networking','--no-first-run','--disable-features=CalculateNativeWinOcclusion','--user-data-dir='+path.resolve('.browser-discover-test-'+stamp),'--remote-debugging-port='+debug,'about:blank'],{windowsHide:true,stdio:'ignore'});
let socket,send,evaluate;const errors=[],pages=[],checks=[];
const watchdog=setTimeout(()=>{api.kill();browser.kill();process.exit(1);},480000);
(async()=>{
 let ready=false;for(let i=0;i<180;i++){try{if((await fetch(origin+'/api/health',{signal:AbortSignal.timeout(1500)})).ok){ready=true;break;}}catch{}await delay(500);}assert(ready,'isolated API becomes ready');
 let target;for(let i=0;i<80;i++){try{target=await(await fetch('http://127.0.0.1:'+debug+'/json/new?about:blank',{method:'PUT'})).json();break;}catch{await delay(150);}}
 socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{socket.once('open',r);socket.once('error',j);});let id=0;const pending=new Map();
 socket.on('message',raw=>{const m=JSON.parse(raw);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);});
 send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}));});
 evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 const wait=async(expression,label)=>{const start=Date.now();while(Date.now()-start<75000){if(await evaluate(expression))return;await delay(200);}throw Error('Timed out: '+label);};
 const pass=label=>{checks.push(label);console.log('PASS '+label);};
 const tap=async test=>{assert(await evaluate(`(()=>{const n=document.querySelector('[data-testid="${test}"]');if(!n)return false;n.scrollIntoView({block:'center'});n.click();return true;})()`),test);await delay(200);};
 const scroll=async test=>{await evaluate(`document.querySelector('[data-testid="${test}"]').scrollIntoView({block:'start'})`);await delay(1000);};
 const shot=async name=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('artifacts/discover-'+name+'.png',Buffer.from(r.data,'base64'));};
 const viewport=async width=>{await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});await delay(200);};
 const ts=require('typescript');require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f);
 const {translateText:tr}=require('../src/translations.ts');
 await send('Runtime.enable');await send('Page.enable');
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.origin===${JSON.stringify(origin)})localStorage.setItem('nablus-language','en');`});
 await viewport(1440);await send('Page.navigate',{url:origin});
 await wait(`!!document.querySelector('[data-testid="intro-skip"]')`,'preserved intro');
 await wait('document.querySelector("video")?.currentTime>0','intro starts playback');
 const time=await evaluate('document.querySelector("video").currentTime');await delay(750);assert(await evaluate('document.querySelector("video").currentTime')>time,'intro actually plays');await tap('intro-skip');
 await wait(`!!document.querySelector('[data-testid="customer-dashboard"]')`,'Discover');
 await wait(`document.querySelector('[data-testid="customer-dashboard"]').classList.contains('discover-motion')`,'motion initialized');
 const sections=['world','passport','create','craft','collection','skincare','atelier'];
 assert.equal(await evaluate(`document.querySelectorAll('[data-testid^="discover-reveal-"]').length`),7);
 await scroll('discover-hero');await shot('desktop-en');
 const first=await evaluate(`getComputedStyle(document.querySelector('[data-testid="showcase-bar-motion"]')).transform`);await delay(650);assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('[data-testid="showcase-bar-motion"]')).transform`),first);
 const oil=await evaluate(`getComputedStyle(document.querySelector('[data-testid="showcase-oil-back"]')).transform`);await delay(250);assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('[data-testid="showcase-oil-back"]')).transform`),oil);pass('soap and independently animated golden oil advance');
 const scene=await evaluate(`(()=>{const r=document.querySelector('[data-testid="showcase-stage"]').getBoundingClientRect();return {x:r.x+r.width*.7,y:r.y+r.height*.4};})()`);
 await send('Input.dispatchMouseEvent',{type:'mouseMoved',...scene});await delay(150);
 assert.notEqual(await evaluate(`document.querySelector('[data-testid="showcase-stage"]').style.getPropertyValue('--px')`),'');pass('hero pointer parallax');
 const choose=async ingredient=>{
  const point=await evaluate(`(()=>{const n=document.querySelector('[data-testid="showcase-select-${ingredient}"]');n.scrollIntoView({block:'center'});const r=n.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});await delay(800);
 };
 const backgrounds=new Set(),botanicals=new Set();
 for(const ingredient of ['mint','lavender','fig','lemon']){
  await choose(ingredient);
  assert.equal(await evaluate(`document.querySelector('[data-testid="showcase-select-${ingredient}"]').getAttribute('aria-selected')`),'true');
  assert.equal(await evaluate(`document.querySelector('[data-testid="showcase-product-name"]').innerText`),await evaluate(`document.querySelector('[data-testid="showcase-select-${ingredient}"]').getAttribute('aria-label')`));
  assert(await evaluate(`!!document.querySelector('[data-testid="showcase-layer-current"] [data-testid="showcase-photo-${ingredient}"]')`));
  assert.equal(await evaluate(`document.querySelectorAll('[data-testid="showcase-layer-exit"]').length`),0,'transition settles');
  backgrounds.add(await evaluate(`getComputedStyle(document.querySelector('[data-testid="discover-hero"]')).backgroundColor`));
  botanicals.add(await evaluate(`document.querySelector('[data-testid="showcase-layer-current"] [data-testid="showcase-botanical-front"]').innerHTML`));
  await scroll('discover-hero');await shot('showcase-'+ingredient+'-en');
 }
 assert.equal(backgrounds.size,4);assert.equal(botanicals.size,4);
 assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('[data-testid="showcase-bar-motion"]')).animationDuration`),await evaluate(`getComputedStyle(document.querySelector('[data-testid="showcase-oil-back"]')).animationDuration`));
 pass('four ingredient choices change the actual soap photo, product name, botanical illustration and scene palette');
 for(const section of sections){await scroll('discover-reveal-'+section);assert(await evaluate(`document.querySelector('[data-testid="discover-reveal-${section}"]').classList.contains('is-revealed')`),section+' reveal');if(section==='create')await shot('create-en');}
 assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-testid="showcase-bar-motion"]')).animationPlayState`),'paused');pass('all seven sections reveal; offscreen hero pauses');
 await scroll('discover-reveal-craft');await tap('discover-chapter-1');assert.equal(await evaluate(`document.querySelector('[data-testid="discover-chapter-1"]').getAttribute('aria-pressed')`),'true');await shot('craft-en');
 await scroll('discover-reveal-collection');await shot('collection-en');
 const card=await evaluate(`(()=>{const r=document.querySelector('[data-testid="discover-soap-card-fig"]').getBoundingClientRect();return {x:r.x+r.width*.6,y:r.y+r.height*.25};})()`);await send('Input.dispatchMouseEvent',{type:'mouseMoved',...card});await delay(500);assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('[data-testid="discover-soap-card-fig"]')).transform`),'none');pass('product cards respond to actual pointer hover');
 let language='en';
 const change=async code=>{await evaluate(`Array.from(document.querySelectorAll('[role="button"]')).find(n=>n.getAttribute('aria-label')===${JSON.stringify(tr('Choose language',language))}).click()`);await wait(`!!document.querySelector('[data-testid="language-option-${code}"]')`,'language menu');await tap('language-option-'+code);language=code;await wait(`document.documentElement.lang==='${code}'`,'language '+code);};
 for(const code of ['en','ar','nl','de','zh','ko','es','id','ms','tr','ja','fi']){
  if(code!==language)await change(code);
  if(code==='ar'||code==='en'){
   await scroll('showcase-ingredients');await evaluate(`document.querySelector('[data-testid="showcase-select-mint"]').focus()`);
   await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});await delay(800);
   assert.equal(await evaluate(`document.querySelector('[data-testid="showcase-select-${code==='ar'?'lemon':'lavender'}"]').getAttribute('aria-selected')`),'true',code+' keyboard direction');
  }
  for(const width of [320,390,768,1440]){
   await viewport(width);await scroll('discover-hero');
   assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-testid="showcase-bar-motion"]')).animationPlayState`),'running',code+' '+width+' motion survives resize');
   const overflow=await evaluate(`Array.from(document.querySelectorAll('[data-testid="hero-title"], [data-testid="hero-create-soap"], [data-testid="world-banner"], [data-testid^="discover-soap-card-"], [data-testid="discover-reveal-craft"], [data-testid="skin-concerns"], [data-testid="discover-atelier"]')).map(n=>({id:n.dataset.testid,r:n.getBoundingClientRect()})).filter(({r})=>r.left<-.5||r.right>innerWidth+.5).map(({id,r})=>({id,left:r.left,right:r.right}))`);
   assert.deepEqual(overflow,[],code+' '+width+' contained sections');
   if(width===390&&(code==='ar'||code==='ja'))await shot('mobile-'+code);
   if(width===1440&&code==='ar')await shot('desktop-ar');
  }
  pages.push({language:code,page:'discover',text:await evaluate('document.body.innerText'),nodes:await evaluate(`(()=>{const walker=document.createTreeWalker(document.querySelector('[data-testid="customer-dashboard"]'),NodeFilter.SHOW_TEXT),values=[];while(walker.nextNode()){const n=walker.currentNode;if(n.parentElement.tagName!=='STYLE'&&n.textContent.trim())values.push(n.textContent.trim());}return [...new Set(values)];})()`)});
  assert.equal(await evaluate(`localStorage.getItem('nablus-language')`),code);pass(code+' homepage at 320/390/768/1440px');
 }
 await change('en');await viewport(1440);
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await delay(250);await scroll('discover-hero');
 assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-testid="showcase-bar-motion"]')).animationName`),'none');
 for(const section of sections)assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-testid="discover-reveal-${section}"]')).opacity`),'1');pass('reduced motion keeps all content visible and stops effects');
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});await delay(200);
 const home=async()=>{await evaluate(`Array.from(document.querySelectorAll('[role="button"]')).find(n=>n.getAttribute('aria-label')==='Nablus home').click()`);await wait(`!!document.querySelector('[data-testid="customer-dashboard"]')`,'return home');};
 for(const button of ['showcase-product-details','world-banner-explore','world-banner-factory','discover-soap-card-fig','hero-create-soap','discover-gift-designer','discover-passport','discover-collection-photo','discover-read-story']){
  await tap(button);
  // Stable page-level IDs differ between retained features; record destination text too.
  assert.equal(await evaluate(`!!document.querySelector('[data-testid="customer-dashboard"]')`),false,button+' navigates');
  await home();pass(button+' navigation and return');
 }
 for(const concern of ['acne','aging','blackheads','dry-skin']){await tap('skin-concern-'+concern);assert(await evaluate(`document.querySelectorAll('[data-testid^="skin-product-"]').length>0`),concern+' company recommendations');}
 await tap('skin-ask-guide');await wait(`!!document.querySelector('[data-testid="ai-guide-panel"]')`,'guide opens from skin suggestions');await wait(`!!document.querySelector('[data-testid="guide-answer"]')&&!document.querySelector('[data-testid="guide-loading"]')`,'guide answers skin suggestion');pass('all four skin concerns retain recommendations and Zaytouna integration');
 const browserName=process.env.CHROME_PATH?.includes('Edge')?'Edge':'Chrome';
 assert.deepEqual(errors,[]);fs.writeFileSync('artifacts/discover-language-pages.json',JSON.stringify(pages,null,2));fs.writeFileSync('artifacts/discover-results-'+browserName+'.json',JSON.stringify({browser:browserName,checks,errors},null,2));
 pass('no browser runtime errors');
})().catch(async e=>{console.error(e);process.exitCode=1;if(evaluate)try{console.error(await evaluate('document.body.innerText.slice(0,1500)'));const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('artifacts/discover-luxury-failure.png',Buffer.from(r.data,'base64'));}catch{}}).finally(async()=>{clearTimeout(watchdog);if(send)try{await Promise.race([send('Browser.close'),delay(1000)]);}catch{}socket?.close();api.kill();browser.kill();});
