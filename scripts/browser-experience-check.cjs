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
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1100,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:origin});await waitFor(`document.body.innerText.includes('NABLUS')`,'home');
 await evaluate(`localStorage.clear();localStorage.setItem('nablus-language','en');location.reload();`);
 await waitFor(`document.body.innerText.includes('A little Nablus.')`,'English homepage');
 await waitFor(`Array.from(document.images).filter(i=>i.complete&&i.naturalWidth>0).length>=4`,'factory images loaded');
 fs.mkdirSync('artifacts',{recursive:true});await screenshot('desktop-home.png');
 await click('Our story');await waitFor(`!!document.querySelector('[data-testid="story-page"]')`,'new company story');
 const storyPhoto=await evaluate(`document.querySelector('[data-testid="story-photo-frame"]').getBoundingClientRect().height`);
 assert(storyPhoto<560&&storyPhoto>350,'Story photo must remain bounded on desktop');
 await screenshot('desktop-story.png');await click('Story step 6');await waitFor(`document.body.innerText.includes('NABLUS ATELIER / 06')`,'interactive craft story');
 await click('Nablus home');

 assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false,'Desktop horizontal overflow');
 await click('Allow');await click('Make your soap');await require('./play-soap-game.cjs')({evaluate,click,waitFor});
 await click('Square');await click('Heritage');await click('Save my winning soap');await waitFor(`!!document.querySelector('[aria-label="Winning soap saved"]')`,'winning soap saved');
 const saved=await evaluate(`JSON.parse(localStorage.getItem('nablus-studio-v2'))`);
 assert.equal(saved.designs.length,1);assert.equal(saved.points,60);assert.equal(saved.designs[0].shape,'square');assert.equal(saved.designs[0].wrap,'heritage');assert(saved.designs[0].ingredients.length>=1&&saved.designs[0].ingredients.length<=3);
 await screenshot('desktop-workshop.png');
 await click('My rewards');await waitFor(`document.body.innerText.includes('Your little collection')`,'saved library');await screenshot('desktop-rewards.png');
 await click('Admin dashboard');
 if((process.env.STUDIO_TEST_CONNECTED==='1'||process.argv.includes('--connected'))){
 await waitFor(`!!document.querySelector('input[aria-label="Admin password"]')`,'admin login');
 await screenshot('desktop-admin-login.png');
 const secret=fs.readFileSync('backend/.env','utf8').match(/^ADMIN_PASSWORD=(.+)$/m)[1].trim();
 await evaluate(`(()=>{const input=document.querySelector('input[aria-label="Admin password"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,${JSON.stringify(secret)});input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));})()`);await click('Sign in');
 }
 await waitFor(`document.body.innerText.includes('COMPANY WORKSPACE')`,'admin dashboard');await screenshot('desktop-admin.png');
 await click('30 days');await click('All available');await click('7 days');
 await click('Project & research');await waitFor(`document.body.innerText.includes('One product. A clear audience.')`,'research setup');
 const originalAudience=await evaluate(`document.querySelector('textarea[aria-label="Target audience"]').value`);
 await evaluate(`(()=>{const el=document.querySelector('textarea[aria-label="Target audience"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,'Browser draft: not a research finding');el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await waitFor(`document.body.innerText.includes('You have unsaved changes')`,'unsaved changes feedback');
 await screenshot('desktop-project-setup.png');await click('Overview');await click('Project & research');
 assert.equal(await evaluate(`document.querySelector('textarea[aria-label="Target audience"]').value`),'Browser draft: not a research finding');
 await click('Discard');assert.equal(await evaluate(`document.querySelector('textarea[aria-label="Target audience"]').value`),originalAudience);
 await click('Products');await evaluate(`(()=>{const el=document.querySelector('input[aria-label="Search products"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'lavender');el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 await waitFor(`!!document.querySelector('[aria-label="Edit Lavender"]')`,'admin product search');
 assert.equal(await evaluate(`!!document.querySelector('[aria-label="Edit Mint"]')`),false);
 await click('Move Lavender up');await waitFor(`document.body.innerText.includes('You have unsaved changes')`,'reordering draft');await click('Discard');

 await click('Campaigns & QR');await waitFor(`document.body.innerText.includes('SCANNABLE QR')`,'campaign QR');await screenshot('desktop-qr.png');
 await click('Overview');await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await screenshot('mobile-dashboard.png');
 assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false,'Mobile dashboard horizontal overflow');
 await click('Back to studio');
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await click('Choose language');await click('Language عربي');await evaluate(`Array.from(document.querySelectorAll('*')).filter(e=>getComputedStyle(e).overflowY==='auto'||getComputedStyle(e).overflowY==='scroll').forEach(e=>e.scrollTop=0)`);await delay(400);
 const heroLayout=await evaluate(`(()=>{const title=document.querySelector('[data-testid="hero-title"]').getBoundingClientRect();const image=document.querySelector('[data-testid="customer-hero-art"]').getBoundingClientRect();const button=document.querySelector('[aria-label="Start the experience"]').getBoundingClientRect();return {titleTop:title.top,titleBottom:title.bottom,imageTop:image.top,buttonBottom:button.bottom};})()`);
 assert(heroLayout.titleTop>=86 && heroLayout.titleBottom<heroLayout.imageTop,JSON.stringify(heroLayout));
 await screenshot('mobile-home-ar.png');
 assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false,'Mobile horizontal overflow');
 await click('حكايتنا');await waitFor(`!!document.querySelector('[data-testid="story-page"]')`,'mobile Arabic story');await screenshot('mobile-story-ar.png');
 assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false,'Mobile story horizontal overflow');
 await click('اصنع صابونتك');await screenshot('mobile-workshop-ar.png');
 await evaluate(`location.href=${JSON.stringify(origin+'/?product=lavender&campaign=factory')}`);
 await waitFor(`document.body.innerText.includes('NABLUS / LAVENDER')`,'QR landing');await screenshot('mobile-qr-product.png');
 await evaluate(`localStorage.setItem('nablus-language','de');location.reload();`);await waitFor(`document.body.innerText.includes('Lavendel')`,'German product name');
 if(errors.length)throw Error('Browser exceptions: '+errors.join('\n'));
 console.log(JSON.stringify({passed:true,checks:['factory assets','desktop layout','three-chapter soap game','saved design','single points award','rewards library','admin dashboard','scannable QR render','mobile Arabic layout','QR product landing','German localization','bounded story images','interactive story chapters','date filters','private project setup','draft preservation and discard','product search and ordering','mobile dashboard'],screenshots:fs.readdirSync('artifacts')},null,2));
 await send('Browser.close').catch(()=>{});
})().catch(error=>{console.error(error.stack);process.exitCode=1;}).finally(()=>{socket?.close();browser.kill();});


