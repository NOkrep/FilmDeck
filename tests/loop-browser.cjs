// Y4 loop / A–B range (user design, 19 Dec 2026) with the installed extension.
// Real Hls.js (tests/artifacts/runtime, checksum-verified by prepare-browser-fixtures.cjs) plays the committed 12 s
// tests/fixtures/hls stream. The chip's two times mark A and B, the popover sets, nudges and clears them, the whole
// video loops at its end, the repeat icon pauses and resumes without forgetting A and B (v0.8.8.1), only the arrow opens
// the popover, and a cross-origin frame covers the top panel driving the frame and hearing its notices.
// Easy-read has the same controls as its own section (v0.8.10): the nodes move there and back with the layout.
// node tests/loop-browser.cjs --engine=firefox|chromium
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {createDriver,until,delay,easyRead}=require('./resource-driver.cjs');
const args=Object.fromEntries(process.argv.slice(2).map(arg=>arg.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
const engine=args.engine||'firefox';
const root=path.join(__dirname,'fixtures'),runtime=path.join(__dirname,'artifacts','runtime','hls.min.js');
if(!fs.existsSync(runtime))throw new Error('Hls.js runtime missing: node tests/prepare-browser-fixtures.cjs --runtimes-only --download-runtimes');
const types={'.m3u8':'application/vnd.apple.mpegurl','.ts':'video/mp2t'};
const hlsPage=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111}video{width:640px;height:360px}</style><video muted autoplay playsinline></video>
<script src="/runtime/hls.min.js"></script><script>const video=document.querySelector('video');const hls=new Hls();window.hls=hls;hls.attachMedia(video);hls.loadSource('/fixtures/hls/master.m3u8');video.play().catch(()=>{});</script>`;
const media=http.createServer((req,res)=>{const url=new URL(req.url,'http://x');
  if(url.pathname==='/runtime/hls.min.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(fs.readFileSync(runtime));return;}
  if(url.pathname.startsWith('/fixtures/')){const file=path.join(root,path.normalize(url.pathname.slice(10)));
    if(!file.startsWith(root)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Access-Control-Allow-Origin':'*'});res.end(fs.readFileSync(file));return;}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(hlsPage);});
const parent=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  res.end(`<!doctype html><body style="margin:0"><iframe style="width:700px;height:420px" allow="autoplay" src="http://127.0.0.1:${media.address().port}/hls"></iframe></body>`);});
const visible=id=>{const node=document.getElementById(id);return !!node&&node.getClientRects().length>0;};
const chip=()=>{const node=document.getElementById('pvc-tb-loop');return {a:document.getElementById('pvc-tb-loop-a').textContent,b:document.getElementById('pvc-tb-loop-b').textContent,
  on:document.getElementById('pvc-tb-loop-menu').classList.contains('pvc-tb-on'),whole:!document.getElementById('pvc-tb-loop-whole').hidden};};
const at=seconds=>{const video=document.querySelector('video');video.pause();video.currentTime=seconds;return true;};
const ready=()=>document.querySelector('video').readyState>=2&&Number.isFinite(document.querySelector('video').duration)&&document.querySelector('video').duration>10;
(async()=>{let driver;
try{
  await new Promise(resolve=>media.listen(0,'127.0.0.1',resolve));await new Promise(resolve=>parent.listen(0,'127.0.0.1',resolve));
  driver=await createDriver(engine,args.browser||(engine==='firefox'?'C:/Program Files/Mozilla Firefox/firefox.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),path.resolve(__dirname,'../node_modules'),{toolbarControls:true});
  await driver.install();
  const page=await driver.open(`http://127.0.0.1:${media.address().port}/hls`);
  await until(driver,page,ready,'Hls.js plays the 12 s stream');
  await driver.toolbar(page);
  await until(driver,page,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','panel opens');
  await driver.evaluate(page,()=>document.getElementById('pvc-a11y-keepVisible').click());
  // The chip sits right after Seek and reads --:-- – --:-- before anything is marked.
  await until(driver,page,visible,'the loop chip appears','pvc-tb-loop');
  assert.equal(await driver.evaluate(page,()=>document.getElementById('pvc-tb-loop').previousElementSibling?.id),'pvc-tb-seek','chip after Seek');
  assert.deepEqual(await driver.evaluate(page,chip),{a:'--:--',b:'--:--',on:false,whole:false});
  // Its own border, like the seek control; with nothing marked the icon does nothing and opens nothing.
  assert.deepEqual(await driver.evaluate(page,()=>{const edge=id=>{const style=getComputedStyle(document.getElementById(id));return [style.borderTopStyle,style.borderTopWidth,style.borderTopColor].join(' ');};return {border:edge('pvc-tb-loop').startsWith('solid')&&edge('pvc-tb-loop')===edge('pvc-tb-seek'),disabled:document.getElementById('pvc-tb-loop-menu').getAttribute('aria-disabled')};}),
    {border:true,disabled:'true'},'the same border as the seek control (Firefox rounds 1 px to device pixels); the icon waits for a loop');
  // A dimmed (aria-disabled) icon can still be clicked by a user; Playwright refuses, so the click is sent in the page.
  await driver.evaluate(page,()=>document.getElementById('pvc-tb-loop-menu').click());await delay(300);
  assert.equal(await driver.evaluate(page,visible,'pvc-tb-pop-loop'),false,'the icon does not open the popover');
  // First time marks A, second marks B; the loop starts at A and wraps from B.
  await driver.evaluate(page,at,2);
  await driver.pointerClick(page,'#pvc-tb-loop-a');
  await until(driver,page,()=>document.getElementById('pvc-tb-loop-a').textContent==='00:02','A marked at 00:02');
  await driver.evaluate(page,at,5);
  await driver.pointerClick(page,'#pvc-tb-loop-b');
  await until(driver,page,()=>document.getElementById('pvc-tb-loop-menu').classList.contains('pvc-tb-on'),'the chip shows a running loop');
  assert.deepEqual(await driver.evaluate(page,chip),{a:'00:02',b:'00:05',on:true,whole:false});
  assert.ok(await driver.evaluate(page,()=>Math.abs(document.querySelector('video').currentTime-2)<0.3),'starting the loop jumps to A');
  await driver.evaluate(page,()=>document.querySelector('video').play());
  await driver.pointerClick(page,'#pvc-tb-loop-arrow');
  await until(driver,page,visible,'the arrow opens the loop popover','pvc-tb-pop-loop');
  assert.deepEqual(await driver.evaluate(page,()=>{const frame=document.getElementById('pvc-tb-loop');return [frame.classList.contains('pvc-tb-open'),document.getElementById('pvc-tb-loop-arrow').getAttribute('aria-expanded'),getComputedStyle(frame).backgroundImage.startsWith('linear-gradient'),getComputedStyle(frame,'::after').boxShadow.includes('inset')];}),[true,'true',true,true],'the whole loop control looks open');
  await until(driver,page,()=>/^3 s · repeated [1-9]\d*×$/.test(document.getElementById('pvc-tb-loop-summary').textContent),'B wraps back to A and the footer counts it',15000);
  // The chip stays near the approved 158 px; the bar and the popover stay on screen.
  const geometry=await driver.evaluate(page,()=>{const box=id=>document.getElementById(id).getBoundingClientRect(),bar=box('pvc-toolbar'),pop=box('pvc-tb-pop-loop');
    return {chip:Math.round(box('pvc-tb-loop').width),inside:bar.left>=0&&bar.right<=innerWidth&&pop.left>=0&&pop.right<=innerWidth&&pop.top>=0&&pop.bottom<=innerHeight};});
  assert.ok(geometry.inside,'bar and popover stay on screen');assert.ok(geometry.chip<=180,`chip width ${geometry.chip} px`);
  if(args.screenshots==='true'&&engine==='chromium'){const dir=path.join(__dirname,'artifacts','loop');fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,'loop-range.png')});}
  assert.ok(await driver.evaluate(page,()=>{const t=document.querySelector('video').currentTime;return t>=1.7&&t<5.4;}),'playback stays inside the range');
  assert.deepEqual(await driver.evaluate(page,()=>['a','b'].map(point=>document.getElementById(`pvc-tb-loop-handle-${point}`).getClientRects().length>0)),[true,true],'both handles on the bar');
  assert.equal(await driver.evaluate(page,()=>document.getElementById('pvc-tb-loop-bar').textContent.trim()),'','no times on the bar');
  // The icon pauses without forgetting A and B: playback runs past B. Pressed again it resumes from A.
  await driver.pointerClick(page,'#pvc-tb-loop-menu');
  await until(driver,page,()=>document.getElementById('pvc-tb-loop-summary').textContent==='3 s · paused','paused footer');
  assert.deepEqual(await driver.evaluate(page,()=>({icon:document.getElementById('pvc-tb-loop-menu').getAttribute('aria-pressed'),tip:document.getElementById('pvc-tb-loop-menu').getAttribute('data-pvc-tip'),
    bar:document.getElementById('pvc-tb-loop-bar').classList.contains('pvc-tb-loop-paused'),popover:document.getElementById('pvc-tb-pop-loop').hidden})),
    {icon:'false',tip:'Resume the loop',bar:true,popover:false},'icon unpressed, bar dimmed, popover stays open');
  assert.deepEqual(await driver.evaluate(page,chip),{a:'00:02',b:'00:05',on:false,whole:false},'A and B kept');
  await driver.evaluate(page,()=>{const video=document.querySelector('video');video.currentTime=4.5;video.play();});
  await until(driver,page,()=>document.querySelector('video').currentTime>5.6,'a paused loop lets playback pass B',10000);
  await driver.pointerClick(page,'#pvc-tb-loop-menu');
  await until(driver,page,()=>{const t=document.querySelector('video').currentTime;return document.getElementById('pvc-tb-loop-menu').getAttribute('aria-pressed')==='true'&&t>=1.7&&t<5.4;},'resuming jumps back into the range');
  assert.equal(await driver.evaluate(page,()=>document.getElementById('pvc-tb-loop-menu').getAttribute('data-pvc-tip')),'Pause the loop (A and B stay)');
  // Rows: +1 moves B, the A handle answers the arrow keys, × removes a point and stops the loop.
  await driver.evaluate(page,()=>document.querySelector('[data-pvc-loop="nudge-b"][data-pvc-loop-value="1"]').click());
  await until(driver,page,()=>document.getElementById('pvc-tb-loop-b-time').textContent==='00:06','+1 moves B');
  await driver.evaluate(page,()=>document.getElementById('pvc-tb-loop-handle-a').focus());
  await driver.press(page,'ArrowRight');
  await until(driver,page,()=>document.getElementById('pvc-tb-loop-a-time').textContent==='00:03','the A handle moves with the arrow key');
  await driver.evaluate(page,()=>document.querySelector('[data-pvc-loop="clear-b"]').click());
  await until(driver,page,()=>document.getElementById('pvc-tb-loop-summary').textContent==='Mark the other point','one point left');
  assert.deepEqual(await driver.evaluate(page,chip),{a:'00:03',b:'--:--',on:false,whole:false});
  assert.equal(await driver.evaluate(page,()=>document.querySelector('[data-pvc-loop="nudge-b"]').disabled),true,'B buttons wait for B');
  // Repeat the last 5 s fills both points from now.
  await driver.evaluate(page,at,9);
  await driver.evaluate(page,()=>document.querySelector('[data-pvc-loop-quick="5"]').click());
  await until(driver,page,()=>document.getElementById('pvc-tb-loop-b').textContent==='00:09','repeat the last 5 s');
  assert.deepEqual(await driver.evaluate(page,chip),{a:'00:04',b:'00:09',on:true,whole:false});
  // Under one second is refused with a toast and the points stay.
  await driver.evaluate(page,at,4.4);
  await driver.evaluate(page,()=>document.querySelector('[data-pvc-loop="mark-b"]').click());
  await until(driver,page,()=>document.getElementById('pvc-quick-toast')?.textContent==='A and B must be at least 1 second apart.','the 1 s rule is explained');
  assert.deepEqual(await driver.evaluate(page,chip),{a:'00:04',b:'00:09',on:true,whole:false});
  // Whole video: the chip names it, and the end starts the video again.
  await driver.evaluate(page,()=>document.getElementById('pvc-tb-loop-whole-opt').click());
  await until(driver,page,()=>!document.getElementById('pvc-tb-loop-whole').hidden,'the chip says Whole video');
  assert.equal(await driver.evaluate(page,()=>document.getElementById('pvc-tb-loop-whole').textContent),'Whole video');
  await driver.evaluate(page,()=>{const video=document.querySelector('video');video.currentTime=video.duration-0.6;video.play();});
  await until(driver,page,()=>/^Whole video · repeated [1-9]\d*×$/.test(document.getElementById('pvc-tb-loop-summary').textContent)&&document.querySelector('video').currentTime<6&&!document.querySelector('video').paused,'the end starts the video again',15000);
  await driver.pointerClick(page,'#pvc-tb-loop-menu');
  await until(driver,page,()=>document.getElementById('pvc-tb-loop-summary').textContent==='Whole video · paused','the whole-video loop pauses the same way');
  assert.equal(await driver.evaluate(page,()=>!document.getElementById('pvc-tb-loop-whole').hidden),true,'the chip still says Whole video');
  await driver.pointerClick(page,'#pvc-tb-loop-menu');
  await until(driver,page,()=>/^Whole video · repeated [1-9]\d*×$/.test(document.getElementById('pvc-tb-loop-summary').textContent),'and resumes');
  // Turkish names, then Clear forgets everything.
  await driver.evaluate(page,()=>document.querySelector('[data-pvc-lang="tr"]').click());
  await until(driver,page,()=>/^Tüm video · [1-9]\d* kez tekrarlandı$/.test(document.getElementById('pvc-tb-loop-summary').textContent),'Turkish footer');
  assert.deepEqual(await driver.evaluate(page,()=>[document.getElementById('pvc-tb-loop-whole').textContent,document.getElementById('pvc-tb-loop-clear').textContent,document.querySelector('[data-pvc-loop="mark-a"]').textContent]),['Tüm video','Temizle','Şimdi']);
  await driver.evaluate(page,()=>document.querySelector('[data-pvc-lang="en"]').click());
  await driver.evaluate(page,()=>document.getElementById('pvc-tb-loop-clear').click());
  await until(driver,page,()=>document.getElementById('pvc-tb-loop-summary').textContent==='Not set','Clear forgets the loop');
  assert.deepEqual(await driver.evaluate(page,chip),{a:'--:--',b:'--:--',on:false,whole:false});
  await driver.press(page,'Escape');

  // Easy-read: a closed section after Speed, its badge says what the loop does, and a button takes the repeat icon's place.
  await easyRead(driver,page);
  await until(driver,page,()=>document.getElementById('pvc-hdr-loop-badge').getClientRects().length>0&&document.getElementById('pvc-hdr-loop-badge').textContent==='Off','the closed Loop section says Off');
  assert.deepEqual(await driver.evaluate(page,()=>({after:document.getElementById('pvc-section-loop').previousElementSibling.id,content:document.getElementById('pvc-content-loop').getClientRects().length,left:document.getElementById('pvc-tb-pop-loop').querySelectorAll('button').length})),
    {after:'pvc-section-speed',content:0,left:0},'closed by default, and the popover holds no second copy');
  await driver.pointerClick(page,'#pvc-section-loop .pvc-section-header');
  await until(driver,page,visible,'the section opens','pvc-tb-loop-bar');
  assert.equal(await driver.evaluate(page,visible,'pvc-tb-loop-toggle'),false,'nothing to pause yet');
  await driver.evaluate(page,at,2);await driver.pointerClick(page,'#pvc-host-loop [data-pvc-loop="mark-a"]');
  await until(driver,page,()=>document.getElementById('pvc-hdr-loop-badge').textContent==='00:02 – --:--','one point is set');
  await driver.evaluate(page,at,5);await driver.pointerClick(page,'#pvc-host-loop [data-pvc-loop="mark-b"]');
  await until(driver,page,()=>document.getElementById('pvc-hdr-loop-badge').textContent==='00:02 – 00:05'&&document.getElementById('pvc-tb-loop-toggle').textContent.trim()==='Pause','the badge shows the range and Pause appears');
  await driver.evaluate(page,()=>document.querySelector('video').play());
  await until(driver,page,()=>/^3 s · repeated [1-9]\d*×$/.test(document.getElementById('pvc-tb-loop-summary').textContent),'the footer counts while playing',15000);
  // Everything fits: 30px buttons, nothing cut off or outside the section.
  const easy=await driver.evaluate(page,()=>{const host=document.getElementById('pvc-host-loop'),area=host.getBoundingClientRect(),shown=[...host.querySelectorAll('button')].filter(node=>node.getClientRects().length);
    return{count:shown.length,low:shown.filter(node=>node.getBoundingClientRect().height<29.5).length,cut:shown.filter(node=>{const box=node.getBoundingClientRect();return box.left<area.left-0.5||box.right>area.right+0.5||node.scrollWidth>node.clientWidth+1;}).length,overflow:host.scrollWidth-host.clientWidth};});
  assert.deepEqual(easy,{count:14,low:0,cut:0,overflow:0});
  await driver.pointerClick(page,'#pvc-tb-loop-toggle');
  await until(driver,page,()=>document.getElementById('pvc-hdr-loop-badge').textContent==='Paused'&&document.getElementById('pvc-tb-loop-toggle').textContent.trim()==='Resume','Pause');
  await driver.pointerClick(page,'#pvc-tb-loop-toggle');
  await until(driver,page,()=>document.getElementById('pvc-hdr-loop-badge').textContent==='00:02 – 00:05','Resume');
  await driver.evaluate(page,()=>document.getElementById('pvc-tb-loop-handle-b').focus());await driver.press(page,'ArrowRight');
  await until(driver,page,()=>document.getElementById('pvc-hdr-loop-badge').textContent==='00:02 – 00:06','the handle works here too');
  // At 150% the section still fits the wider panel.
  await driver.evaluate(page,()=>document.querySelector('[data-pvc-scale="150"]').click());await delay(300);
  assert.ok(await driver.evaluate(page,()=>{const host=document.getElementById('pvc-host-loop');return host.scrollWidth<=host.clientWidth;}),'fits at 150%');
  await driver.evaluate(page,()=>document.querySelector('[data-pvc-scale="100"]').click());
  // Idle, the panel does not keep rewriting itself.
  const writes=await driver.evaluate(page,async()=>{document.querySelector('video').pause();await new Promise(done=>setTimeout(done,1000));let count=0;
    const watch=new MutationObserver(list=>{count+=list.length;});watch.observe(document.getElementById('pvc-section-loop').parentElement,{subtree:true,childList:true,attributes:true,characterData:true});
    await new Promise(done=>setTimeout(done,1600));watch.disconnect();return count;});
  assert.ok(writes<150,`${writes} writes in 1.6 s`);
  await driver.evaluate(page,()=>document.getElementById('pvc-tb-loop-whole-opt').click());
  await until(driver,page,()=>document.getElementById('pvc-hdr-loop-badge').textContent==='Whole video','Whole video');
  await driver.evaluate(page,()=>{const select=document.getElementById('pvc-language-select');select.value='tr';select.dispatchEvent(new Event('change',{bubbles:true}));});
  await until(driver,page,()=>document.getElementById('pvc-hdr-loop-badge').textContent==='Tüm video'&&document.getElementById('pvc-tb-loop-toggle').textContent.trim()==='Duraklat','Turkish section');
  await driver.evaluate(page,()=>{const select=document.getElementById('pvc-language-select');select.value='en';select.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('pvc-layout-easyread-toggle').click();});
  // Back in the toolbar the same loop runs in the chip, and the popover has its controls again.
  await until(driver,page,()=>!document.getElementById('pvc-tb-loop-whole').hidden&&document.getElementById('pvc-host-loop').children.length===0,'back to the toolbar');
  await driver.pointerClick(page,'#pvc-tb-loop-arrow');
  await until(driver,page,visible,'the popover has the controls again','pvc-tb-loop-bar');
  assert.equal(await driver.evaluate(page,visible,'pvc-tb-loop-toggle'),false,'the toolbar pauses with its icon');
  await driver.pointerClick(page,'#pvc-tb-loop-clear');
  await until(driver,page,()=>document.getElementById('pvc-tb-loop-summary').textContent==='Not set','cleared');
  await driver.press(page,'Escape');

  // Cross-origin frame: the top panel sends the marks, the frame runs the loop and the top says why it refused.
  const top=await driver.open(`http://127.0.0.1:${parent.address().port}/`);
  let owner=null;
  for(let i=0;i<100&&!owner;i++){await new Promise(resolve=>setTimeout(resolve,100));for(const frame of await driver.frames(top))if(await driver.evaluate(frame.target,ready).catch(()=>false))owner=frame.target;}
  assert.ok(owner,'frame Hls.js ready');
  await driver.toolbar(top);
  await until(driver,top,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','top panel opens');
  await driver.evaluate(top,()=>document.getElementById('pvc-a11y-keepVisible').click());
  await until(driver,top,visible,'the top chip appears for the frame video','pvc-tb-loop');
  await driver.evaluate(owner,at,1);
  await driver.pointerClick(top,'#pvc-tb-loop-a');
  await until(driver,top,()=>document.getElementById('pvc-tb-loop-a').textContent==='00:01','the frame marks A and the top shows it');
  await driver.evaluate(owner,at,4);
  await driver.pointerClick(top,'#pvc-tb-loop-b');
  await until(driver,top,()=>document.getElementById('pvc-tb-loop-menu').classList.contains('pvc-tb-on'),'the frame runs the loop');
  await driver.evaluate(owner,()=>document.querySelector('video').play());
  await driver.pointerClick(top,'#pvc-tb-loop-arrow');
  await until(driver,top,()=>/^3 s · repeated [1-9]\d*×$/.test(document.getElementById('pvc-tb-loop-summary').textContent),'the frame wraps and the top counts it',15000);
  await driver.pointerClick(top,'#pvc-tb-loop-menu');
  await until(driver,top,()=>document.getElementById('pvc-tb-loop-summary').textContent==='3 s · paused','the top pauses the frame loop');
  await driver.pointerClick(top,'#pvc-tb-loop-menu');
  await until(driver,top,()=>document.getElementById('pvc-tb-loop-menu').getAttribute('aria-pressed')==='true','and resumes it');
  await driver.evaluate(owner,at,1.5);
  await driver.evaluate(top,()=>document.querySelector('[data-pvc-loop="mark-b"]').click());
  await until(driver,top,()=>document.getElementById('pvc-quick-toast')?.textContent==='A and B must be at least 1 second apart.','the top shows the frame\'s refusal');
  await driver.evaluate(top,()=>document.getElementById('pvc-tb-loop-clear').click());
  await until(driver,top,()=>document.getElementById('pvc-tb-loop-summary').textContent==='Not set','the top clears the frame loop');
  assert.equal(await driver.evaluate(owner,()=>document.getElementById('pvc-controller-popup')?.style.display==='block'),false,'the frame shows no panel of its own');
  // The same frame through the Easy-read section of the top panel.
  await easyRead(driver,top);
  await until(driver,top,()=>document.getElementById('pvc-hdr-loop-badge').getClientRects().length>0&&document.getElementById('pvc-hdr-loop-badge').textContent==='Off','the top shows the section for the frame video');
  await driver.pointerClick(top,'#pvc-section-loop .pvc-section-header');
  await until(driver,top,visible,'the section opens','pvc-tb-loop-bar');
  await driver.evaluate(owner,at,6);
  await driver.pointerClick(top,'#pvc-host-loop [data-pvc-loop-quick="5"]');
  await until(driver,top,()=>document.getElementById('pvc-hdr-loop-badge').textContent==='00:01 – 00:06','the frame loops its last 5 s');
  await driver.pointerClick(top,'#pvc-tb-loop-toggle');
  await until(driver,top,()=>document.getElementById('pvc-hdr-loop-badge').textContent==='Paused','the top pauses the frame loop here too');
  console.log(JSON.stringify({engine,version:driver.version,chipWidth:geometry.chip,result:'pass'}));
}finally{await driver?.close();media.close();parent.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
