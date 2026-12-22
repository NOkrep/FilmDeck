// Y8 source latency (user design, 22 Dec 2026) with the installed extension.
// Real Hls.js and Video.js (tests/artifacts/runtime, checksum-verified by prepare-browser-fixtures.cjs) play the committed
// 12 s tests/fixtures/hls stream from local servers that answer at different speeds. Nothing is requested before Measure,
// the quicker server is named, a refusal gives its reason, choosing a source moves the player and keeps the place, and a
// site that replaces its player frame leaves both servers in the top panel's list. Easy-read shows the same list as a
// section in Settings (v0.8.10), here with a server that refuses the question and one that never answers it.
// node tests/source-latency-browser.cjs --engine=firefox|chromium
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {createDriver,until,delay,easyRead}=require('./resource-driver.cjs');
const args=Object.fromEntries(process.argv.slice(2).map(arg=>arg.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
const engine=args.engine||'firefox';
const root=path.join(__dirname,'fixtures','hls'),runtime=path.join(__dirname,'artifacts','runtime');
for(const file of ['hls.min.js','video.min.js'])if(!fs.existsSync(path.join(runtime,file)))throw new Error(`${file} missing: node tests/prepare-browser-fixtures.cjs --runtimes-only --download-runtimes`);
const listen=server=>new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
// One media server: its own delay, its own request counts, optionally without the CORS header.
const mediaServer=(wait,open=true,question='answers')=>{
  const seen={head:0,segments:0};
  const server=http.createServer((req,res)=>{const name=path.basename(new URL(req.url,'http://x').pathname),file=path.join(root,name);
    if(req.method==='HEAD')seen.head++;else if(name.endsWith('.ts'))seen.segments++;
    if(req.method==='HEAD'&&question==='silent')return;
    setTimeout(()=>{if(open)res.setHeader('Access-Control-Allow-Origin','*');
      if(req.method==='HEAD'&&question==='refuses'){res.writeHead(405);res.end();return;}
      if(!fs.existsSync(file)){res.writeHead(404);res.end();return;}
      res.writeHead(200,{'Content-Type':name.endsWith('.ts')?'video/mp2t':'application/vnd.apple.mpegurl'});res.end(req.method==='HEAD'?undefined:fs.readFileSync(file));},wait);});
  return {server,seen,url:name=>`http://127.0.0.1:${server.address().port}/${name}`};
};
const far=mediaServer(160),near=mediaServer(20),closed=mediaServer(20,false),all=[far,near,closed];
const refusing=mediaServer(20,true,'refuses'),silent=mediaServer(20,true,'silent'),servers=[...all,refusing,silent];
const head='<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111}video,.video-js{width:640px;height:360px}</style>';
// maxMaxBufferLength is the real limit: without it Hls.js fills 60 MB, so this small stream arrives whole within a second.
const hlsPage=src=>`${head}<video muted autoplay playsinline></video><script src="/runtime/hls.min.js"></script><script>const video=document.querySelector('video');
  const hls=new Hls({maxBufferLength:4,maxMaxBufferLength:4});window.hls=hls;hls.attachMedia(video);hls.loadSource('${src}');video.play().catch(()=>{});</script>`;
const master=list=>`#EXTM3U\n${list.map(([name,item])=>`#EXT-X-STREAM-INF:BANDWIDTH=600000,RESOLUTION=854x480,PATHWAY-ID="${name}"\n${item.url('480.m3u8')}\n`).join('')}`;
const pages={
  '/master.m3u8':()=>master([['Far',far],['Near',near],['Closed',closed]]),
  '/reasons.m3u8':()=>master([['Near',near],['Refusing',refusing],['Silent',silent]]),
  '/reasons':()=>hlsPage('/reasons.m3u8'),
  '/pathways':()=>hlsPage('/master.m3u8'),
  '/far':()=>hlsPage(far.url('480.m3u8')),
  '/near':()=>hlsPage(near.url('480.m3u8')),
  '/videojs':()=>`${head}<video class="video-js" muted playsinline></video><script src="/runtime/video.min.js"></script><script>const player=videojs(document.querySelector('video'),{autoplay:'muted'});window.player=player;
    player.src([{src:'${far.url('480.m3u8')}',type:'application/x-mpegURL'},{src:'${near.url('480.m3u8')}',type:'application/x-mpegURL'}]);</script>`
};
const site=http.createServer((req,res)=>{const url=new URL(req.url,'http://x');
  if(url.pathname.startsWith('/runtime/')){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(fs.readFileSync(path.join(runtime,path.basename(url.pathname))));return;}
  const make=pages[url.pathname];res.writeHead(make?200:404,{'Content-Type':url.pathname.endsWith('.m3u8')?'application/vnd.apple.mpegurl':'text/html; charset=utf-8'});res.end(make?.());});
const parent=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  res.end(`<!doctype html><body style="margin:0"><iframe style="width:700px;height:420px" allow="autoplay" src="http://127.0.0.1:${site.address().port}/far"></iframe></body>`);});
const visible=id=>{const node=document.getElementById(id);return !!node&&node.getClientRects().length>0;};
const text=id=>document.getElementById(id).textContent;
const playing=()=>{const video=document.querySelector('video');return !!video&&video.readyState>=2&&!video.paused&&video.currentTime>0.3;};
const rows=id=>[...document.querySelectorAll(`#${id} .pvc-tb-src-row`)].map(row=>{const part=name=>{const node=row.querySelector(name);return node&&node.getClientRects().length?node.textContent:'';};
  return {name:part('.pvc-tb-src-name'),tag:part('.pvc-tb-src-tag'),sub:part('.pvc-tb-src-sub'),value:part('.pvc-tb-src-value > strong'),checked:row.getAttribute('aria-checked')};});
const ms=row=>Number(/^(\d+) ms$/.exec(row.value)?.[1]);
(async()=>{let driver;
try{
  await Promise.all([...servers.map(item=>item.server),site,parent].map(listen));
  driver=await createDriver(engine,args.browser||(engine==='firefox'?'C:/Program Files/Mozilla Firefox/firefox.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),path.resolve(__dirname,'../node_modules'),{toolbarControls:true});
  await driver.install();
  const shot=async(page,name)=>{if(args.screenshots==='true'&&engine==='chromium'){const dir=path.join(__dirname,'artifacts','sources');fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,`${name}.png`)});}};
  const settings=async page=>{await driver.toolbar(page);
    await until(driver,page,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','panel opens');
    await driver.evaluate(page,()=>{document.getElementById('pvc-a11y-keepVisible').click();const still=document.getElementById('pvc-a11y-reduceMotion');if(still.checked)still.click();document.querySelector('[data-pvc-goto="settings"]').click();});
    await until(driver,page,visible,'the sources chip appears','pvc-tb-sources');};
  const open=async(page,name)=>{await driver.pointerClick(page,'#pvc-tb-sources');await until(driver,page,visible,`${name}: popover`,'pvc-tb-pop-sources');};

  // Backup servers declared by Hls.js.
  const page=await driver.open(`http://127.0.0.1:${site.address().port}/pathways`);
  await until(driver,page,playing,'Hls.js plays from the first server');
  await settings(page);
  assert.equal(await driver.evaluate(page,()=>document.getElementById('pvc-tb-theme').nextElementSibling?.id),'pvc-tb-sources','chip after Theme');
  await until(driver,page,()=>/^\d+ ms$/.test(document.getElementById('pvc-tb-sources-val').textContent),'the chip shows the playing source from its own requests');
  await open(page,'hls');
  const before=await driver.evaluate(page,rows,'pvc-tb-src-player-rows');
  assert.deepEqual(before.map(row=>[row.name,row.tag,row.checked]),[['Far','Playing','true'],['Near','','false'],['Closed','','false']]);
  assert.ok(ms(before[0])>=140,`the playing server reads ${before[0].value}`);assert.equal(before[1].value,'not measured');
  assert.equal(await driver.evaluate(page,text,'pvc-tb-src-status'),'About 10 s');
  assert.equal(all.reduce((sum,item)=>sum+item.seen.head,0),0,'nothing is requested before Measure');
  const geometry=await driver.evaluate(page,()=>{const box=id=>document.getElementById(id).getBoundingClientRect(),bar=box('pvc-toolbar'),pop=box('pvc-tb-pop-sources'),help=box('pvc-tb-pop-help');
    return {inside:bar.left>=0&&bar.right<=innerWidth&&pop.left>=0&&pop.right<=innerWidth&&pop.top>=0&&pop.bottom<=innerHeight,beside:pop.right<=help.left+0.5,width:Math.round(pop.width)};});
  assert.deepEqual(geometry,{inside:true,beside:true,width:300},'the popover sits beside Help');
  await shot(page,'before');
  await driver.pointerClick(page,'#pvc-tb-src-measure');
  await until(driver,page,()=>/^Measuring… \d+ s left$/.test(document.getElementById('pvc-tb-src-status').textContent)&&document.getElementById('pvc-tb-src-measure').textContent==='Stop','measuring');
  const squares=()=>{const wait=document.getElementById('pvc-tb-src-wait'),status=document.getElementById('pvc-tb-src-status').getBoundingClientRect(),box=wait.getBoundingClientRect();
    return {shown:wait.getClientRects().length>0,beside:box.width>0&&box.right<=status.left,moving:wait.children.length===5&&[...wait.children].every(node=>/^pvc-square\d$/.test(getComputedStyle(node).animationName)),dots:document.querySelectorAll('.pvc-tb-src-dots').length};};
  // The panel starts from the operating system's motion setting, so settings() turns it off first.
  assert.deepEqual(await driver.evaluate(page,squares),{shown:true,beside:true,moving:true,dots:0},'five squares by the countdown, no dots in the rows');
  await until(driver,page,()=>/^\d+ ms$/.test(document.querySelector('#pvc-tb-src-player-rows .pvc-tb-src-row:nth-child(2) .pvc-tb-src-value > strong').textContent),'values appear as samples arrive',10000);
  await shot(page,'during');
  await until(driver,page,()=>document.getElementById('pvc-tb-src-measure').textContent==='Measure again','measured',20000);
  assert.equal((await driver.evaluate(page,squares)).shown,false,'the squares end with the measurement');
  const after=await driver.evaluate(page,rows,'pvc-tb-src-player-rows');
  assert.deepEqual(after.map(row=>[row.name,row.tag,row.checked]),[['Far','Playing','true'],['Near','Quickest','false'],['Closed','','false']],'rows keep their places and the quicker one is named');
  assert.ok(ms(after[0])>=150&&ms(after[1])<ms(after[0]),`${after[0].value} against ${after[1].value}`);
  assert.deepEqual([after[2].value,after[2].sub],['–','The server or browser did not allow the measurement']);
  assert.deepEqual(all.map(item=>item.seen.head),[6,6,1],'six requests each, and a refusal is not repeated');
  await shot(page,'after');
  await driver.evaluate(page,()=>document.querySelector('[data-pvc-lang="tr"]').click());
  await until(driver,page,()=>document.getElementById('pvc-tb-src-measure').textContent==='Yeniden ölç','Turkish button');
  const turkish=await driver.evaluate(page,rows,'pvc-tb-src-player-rows');
  assert.deepEqual([turkish[1].tag,turkish[2].sub],['En hızlı','Sunucu veya tarayıcı ölçüme izin vermedi']);
  await page.close?.();

  // Choosing: paused near the start, so most of the 12 s stream is still to be loaded.
  const pick=await driver.open(`http://127.0.0.1:${site.address().port}/pathways`);
  await until(driver,pick,playing,'Hls.js plays again');
  const from=await driver.evaluate(pick,()=>{const video=document.querySelector('video');video.pause();return video.currentTime;});
  await settings(pick);await open(pick,'choosing');
  assert.equal(near.seen.segments,0,'measuring never loads media');
  const loaded=far.seen.segments;
  await driver.evaluate(pick,()=>document.querySelectorAll('#pvc-tb-src-player-rows .pvc-tb-src-row')[1].click());
  await until(driver,pick,()=>document.querySelectorAll('#pvc-tb-src-player-rows .pvc-tb-src-row')[1].getAttribute('aria-checked')==='true','the chosen source is marked');
  assert.equal(await driver.evaluate(pick,()=>document.getElementById('pvc-quick-toast')?.textContent),'Source changed.');
  assert.ok(await driver.evaluate(pick,time=>Math.abs(document.querySelector('video').currentTime-time)<0.2,from),'playback keeps its place');
  await driver.evaluate(pick,()=>document.querySelector('video').play());
  await until(driver,pick,()=>document.querySelector('video').currentTime>7,'playback goes past what the first server had sent',15000);
  assert.ok(near.seen.segments>0,'the player loads from the chosen server');assert.equal(far.seen.segments,loaded,'and no longer from the first');
  await pick.close?.();

  // Easy-read: the same list as a closed section between Picture and the footer; the old one-shot button is gone.
  const easy=await driver.open(`http://127.0.0.1:${site.address().port}/reasons`);
  await until(driver,easy,playing,'Hls.js plays for Easy-read');
  await settings(easy);await easyRead(driver,easy);
  await driver.pointerClick(easy,'#pvc-tab-settings');
  await until(driver,easy,()=>document.getElementById('pvc-hdr-sources-badge').getClientRects().length>0&&/^\d+ ms$/.test(document.getElementById('pvc-hdr-sources-badge').textContent),'the badge shows the playing source');
  assert.deepEqual(await driver.evaluate(easy,()=>({before:document.getElementById('pvc-section-sources').previousElementSibling.id,after:document.getElementById('pvc-section-sources').nextElementSibling.id,footer:[...document.querySelectorAll('#pvc-menu-footer button')].map(node=>node.id),open:document.getElementById('pvc-content-sources').getClientRects().length})),
    {before:'pvc-section-filters',after:'pvc-menu-footer',footer:['pvc-perms-btn','pvc-report-err-btn'],open:0});
  await driver.pointerClick(easy,'#pvc-hdr-sources');
  await until(driver,easy,visible,'the section opens','pvc-tb-src-measure');
  await until(driver,easy,()=>document.querySelectorAll('#pvc-tb-src-player-rows .pvc-tb-src-row').length===3,'three sources');
  await driver.pointerClick(easy,'#pvc-tb-src-measure');
  await until(driver,easy,()=>/^Measuring… \d+ s left$/.test(document.getElementById('pvc-tb-src-status').textContent),'measuring in the section');
  assert.equal((await driver.evaluate(easy,squares)).beside,true,'the squares stand by the countdown in the section too');
  await until(driver,easy,()=>document.getElementById('pvc-tb-src-measure').textContent==='Measure again','measured in the section',20000);
  const reasons=await driver.evaluate(easy,rows,'pvc-tb-src-player-rows');
  assert.ok(ms(reasons[0])>=0,reasons[0].value);
  assert.deepEqual(reasons.slice(1).map(row=>[row.name,row.value,row.sub]),[['Refusing','–','Server refused the measurement'],['Silent','–','No answer within 4 seconds']]);
  assert.deepEqual(await driver.evaluate(easy,()=>{const host=document.getElementById('pvc-host-sources'),button=document.getElementById('pvc-tb-src-measure');return [host.scrollWidth-host.clientWidth,Math.round(button.getBoundingClientRect().height)];}),[0,30],'the list fits and the button is 30 px');
  await driver.evaluate(easy,()=>document.getElementById('pvc-report-err-btn').click());
  await until(driver,easy,()=>!!document.getElementById('pvc-modal-code-block')?.textContent,'report preview');
  assert.ok(['head','http-rejected','timeout'].includes(await driver.evaluate(easy,()=>JSON.parse(document.getElementById('pvc-modal-code-block').textContent).cdnMeasurementStatus)),'the report knows a measurement was made');
  await easy.close?.();

  // Video.js: two files of one quality are backups; the choice returns to the same place.
  const vjs=await driver.open(`http://127.0.0.1:${site.address().port}/videojs`);
  await until(driver,vjs,playing,'Video.js plays',20000);
  await settings(vjs);await open(vjs,'Video.js');
  assert.deepEqual((await driver.evaluate(vjs,rows,'pvc-tb-src-player-rows')).map(row=>[row.name,row.checked]),[['Server 1','true'],['Server 2','false']]);
  await driver.evaluate(vjs,()=>{window.player.currentTime(6);});
  await until(driver,vjs,()=>document.querySelector('video').currentTime>=6&&document.querySelector('video').readyState>=2,'seek to 6 s');
  await driver.evaluate(vjs,()=>document.querySelectorAll('#pvc-tb-src-player-rows .pvc-tb-src-row')[1].click());
  await until(driver,vjs,()=>{const list=[...document.querySelectorAll('#pvc-tb-src-player-rows .pvc-tb-src-row')].map(row=>row.getAttribute('aria-checked')),video=document.querySelector('video');
    return list.join()==='false,true'&&video.readyState>=2&&video.currentTime>=5.5&&!video.paused;},'the second source plays from the same place and the rows stay put',20000);
  await vjs.close?.();

  // One source in a cross-origin frame: the frame measures, the top shows and stops it.
  for(const item of all)item.seen.head=0;
  const top=await driver.open(`http://127.0.0.1:${parent.address().port}/`);
  const frameReady=async label=>{for(let i=0;i<150;i++){await delay(100);for(const frame of await driver.frames(top))if(await driver.evaluate(frame.target,playing).catch(()=>false))return;}throw new Error(`${label} not ready`);};
  await frameReady('first server');
  await settings(top);
  await until(driver,top,()=>/^\d+ ms$/.test(document.getElementById('pvc-tb-sources-val').textContent),'the frame reports its source');
  await open(top,'frame');
  const one=await driver.evaluate(top,rows,'pvc-tb-src-player-rows');
  assert.deepEqual([one.length,one[0].name,one[0].tag,one[0].checked],[1,'Source 1','Playing',null]);
  assert.ok(await driver.evaluate(top,visible,'pvc-tb-src-note'),'the note about the site menu');
  await shot(top,'single');
  const earlier=far.seen.head;
  await driver.pointerClick(top,'#pvc-tb-src-measure');
  await until(driver,top,()=>document.getElementById('pvc-tb-src-wait').getClientRects().length>0,'the frame measures and the top shows it',10000);
  for(let i=0;i<100&&far.seen.head<earlier+3;i++)await delay(100);
  assert.ok(far.seen.head>=earlier+3,'the first samples are in before Stop');
  await driver.pointerClick(top,'#pvc-tb-src-measure');
  await until(driver,top,()=>document.getElementById('pvc-tb-src-measure').textContent==='Measure again','Stop reaches the frame and keeps the samples');
  const asked=far.seen.head;await delay(2500);assert.equal(far.seen.head,asked,'nothing is asked after Stop');
  // The site's own menu replaces the whole player frame.
  await driver.evaluate(top,url=>{document.querySelector('iframe').src=url;},`http://127.0.0.1:${site.address().port}/near`);
  await delay(500);await frameReady('second server');
  await driver.evaluate(top,()=>{if(document.getElementById('pvc-tb-pop-sources').hidden)document.getElementById('pvc-tb-sources').click();}).catch(()=>{});
  await until(driver,top,()=>document.querySelectorAll('#pvc-tb-src-tried-rows .pvc-tb-src-row').length===2,'both servers are listed',20000);
  const tried=await driver.evaluate(top,rows,'pvc-tb-src-tried-rows');
  assert.deepEqual(tried.map(row=>[row.name,row.tag]),[['Source 1',''],['Source 2','Playing']]);
  assert.ok(ms(tried[0])>=140&&ms(tried[1])<ms(tried[0]),`${tried[0].value} against ${tried[1].value}`);
  assert.match(tried[1].sub,/no stalls|stalls/);
  assert.equal(near.seen.head,0,'the second server was never asked');
  assert.equal(await driver.evaluate(top,visible,'pvc-tb-src-player'),false,'one card for a site with its own menu');
  await shot(top,'tried');
  console.log(JSON.stringify({engine,version:driver.version,far:after[0].value,near:after[1].value,tried:tried.map(row=>`${row.value} ${row.sub}`),result:'pass'}));
}finally{await driver?.close();for(const server of [...servers.map(item=>item.server),site,parent]){server.closeAllConnections();server.close();}}
})().catch(error=>{console.error(error);process.exitCode=1;});
