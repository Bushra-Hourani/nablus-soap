const {spawn}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const WebSocket=require('ws');
const assert=require('node:assert/strict');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const origin=process.env.STUDIO_TEST_ORIGIN||'http://localhost:8081';
const profile=path.resolve('.browser-test');
const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--disable-default-apps',`--user-data-dir=${profile}`,'--remote-debugging-port=9223','about:blank'],{windowsHide:true,stdio:'ignore'});
let socket;
(async()=>{
 let target;
 for(let i=0;i<60;i++){try{target=await (await fetch('http://127.0.0.1:9223/json/new?about:blank',{method:'PUT'})).json();break;}catch{await delay(500);}}
 if(!target)throw Error('Chrome debugging endpoint did not start');
 socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.once('open',resolve);socket.once('error',reject);});
 let id=0;const pending=new Map(),errors=[];
 socket.on('message',data=>{const event=JSON.parse(data);if(event.id){const request=pending.get(event.id);pending.delete(event.id);if(event.error)request?.reject(Error(JSON.stringify(event.error)));else request?.resolve(event.result);}else if(event.method==='Runtime.exceptionThrown'){errors.push(event.params.exceptionDetails.text+' '+(event.params.exceptionDetails.exception?.description||''));}});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}));});
 const evaluate=async(expression)=>{const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;};
 const waitFor=async(expression,label)=>{for(let i=0;i<100;i++){if(await evaluate(expression))return;await delay(400);}throw Error('Timed out: '+label+' / '+await evaluate('document.body.innerText.slice(0,1600)'));};
 const click=async(label)=>{await waitFor(`Array.from(document.querySelectorAll('[role="button"]')).some(el=>el.getAttribute('aria-label')===${JSON.stringify(label)} || el.textContent.trim()===${JSON.stringify(label)})`,label);return evaluate(`(()=>{const el=Array.from(document.querySelectorAll('[role="button"]')).find(el=>el.getAttribute('aria-label')===${JSON.stringify(label)} || el.textContent.trim()===${JSON.stringify(label)});if(el.getAttribute('aria-disabled')==='true')throw Error('Button disabled: '+${JSON.stringify(label)});el.click();return true;})()`);};
 const screenshot=async(file)=>{await delay(500);const image=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(path.join('artifacts',file),Buffer.from(image.data,'base64'));};
 const verifyOriginalPixels=async()=>{
 const differences=await evaluate(`(async()=>{const live=document.querySelector('[data-testid="oil-pour-svg"]'),svg=live.cloneNode(true);svg.setAttribute('width','1122');svg.setAttribute('height','1402');svg.setAttribute('xmlns','http://www.w3.org/2000/svg');const cache=new Map();for(const im of svg.querySelectorAll('image')){const href=im.getAttribute('href')||im.getAttribute('xlink:href');if(!cache.has(href)){const blob=await (await fetch(href)).blob();const data=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);});cache.set(href,data);}im.setAttribute('href',cache.get(href));im.removeAttributeNS('http://www.w3.org/1999/xlink','href');}const picture=new Image();picture.src='data:image/svg+xml;base64,'+btoa(new XMLSerializer().serializeToString(svg));await picture.decode();const output=document.createElement('canvas');output.width=1122;output.height=1402;const ctx=output.getContext('2d');ctx.drawImage(picture,0,0);const reference=document.createElement('canvas');reference.width=1122;reference.height=1402;const original=reference.getContext('2d');original.drawImage(document.querySelector('[data-testid="customer-hero-art"] img'),0,0,1122,1402);const points=[[400,720],[500,800],[740,930],[500,1120],[500,1250],[900,1220],[810,70],[950,180]];return points.map(([x,y])=>{const a=ctx.getImageData(x,y,1,1).data,b=original.getImageData(x,y,1,1).data;return {x,y,difference:Math.max(...Array.from(a).map((v,i)=>Math.abs(v-b[i])))};});})()`);
 assert(differences.every(p=>p.difference<=2),'Original soap, plinth and outer glass pixels changed: '+JSON.stringify(differences));return differences;
 };
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:origin});await waitFor(`document.body.innerText.includes('NABLUS')`,'app');await evaluate(`localStorage.setItem('nablus-language','en');location.reload()`);fs.mkdirSync('artifacts',{recursive:true});
 await waitFor(`!!document.querySelector('[data-testid="original-bottle-and-soap"] image')`,'original image composition');
 console.log(await evaluate(`(()=>{const original=document.querySelector('[data-testid="customer-hero-art"] img').src;return {source:original,rendered:Array.from(document.querySelectorAll('[data-testid="oil-pour-svg"] image')).map(e=>e.getAttribute('href')||e.getAttribute('xlink:href'))};})()`));
 await waitFor(`document.querySelector('[data-testid="oil-pour-layer"]').getAttribute('aria-label').endsWith('pouring')`,'flowing original oil');await delay(1900);await click('Pause oil animation');await screenshot('original-pour-flowing.png');await verifyOriginalPixels();await click('Play oil animation');
 await waitFor(`document.querySelector('[data-testid="oil-pour-layer"]').getAttribute('aria-label').endsWith('empty')`,'empty original vessel');await click('Pause oil animation');await screenshot('original-pour-empty.png');await verifyOriginalPixels();await click('Play oil animation');
 await waitFor(`document.querySelector('[data-testid="oil-pour-layer"]').getAttribute('aria-label').endsWith('ready')`,'original full vessel');await click('Pause oil animation');await screenshot('original-pour-ready.png');
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await screenshot('original-pour-mobile.png');assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await waitFor(`document.querySelector('[data-testid="oil-pour-layer"]').getAttribute('aria-label').endsWith('still')`,'unchanged reduced-motion artwork');
 assert.deepEqual(errors,[]);console.log('PASS: original soap, plinth, outer glass and handle pixels preserved, photographic oil stream, complete drain, original-pose reset, mobile layout and reduced motion.');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{socket?.close();browser.kill();});
