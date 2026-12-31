// I-03: the panel shows the media's real volume and follows the site's own control. Installed extension, local page.
// node tests/volume-mirror-browser.cjs --engine=firefox|chromium
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const {createDriver,until,delay}=require('./resource-driver.cjs');
const args=Object.fromEntries(process.argv.slice(2).map(arg=>arg.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
const engine=args.engine||'firefox';
const executable=args.browser||(engine==='firefox'?'C:/Program Files/Mozilla Firefox/firefox.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
const listen=server=>new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const video=`const video=document.createElement('video');video.autoplay=true;video.playsInline=true;video.volume=0.5;video.muted=false;video.style.cssText='width:640px;height:360px;display:block';
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const ctx=canvas.getContext('2d');setInterval(()=>{ctx.fillStyle='#213847';ctx.fillRect(0,0,640,360);},100);
  video.srcObject=canvas.captureStream(10);document.body.appendChild(video);video.muted=true;video.play().catch(()=>{});video.muted=false;`;
const clip=`const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const ctx=canvas.getContext('2d');let n=0;setInterval(()=>{ctx.fillStyle=n++%2?'#213847':'#325064';ctx.fillRect(0,0,640,360);},50);
  const recorder=new MediaRecorder(canvas.captureStream(20)),parts=[];recorder.ondataavailable=e=>parts.push(e.data);
  recorder.onstop=()=>{const video=document.createElement('video');video.muted=true;video.loop=true;video.playsInline=true;video.style.cssText='width:640px;height:360px;display:block';video.src=URL.createObjectURL(new Blob(parts,{type:recorder.mimeType}));document.body.appendChild(video);video.play().catch(()=>{});};
  recorder.start();setTimeout(()=>recorder.stop(),2500);`;
// YouTube's player keeps its own level, writes level x loudness factor to the video and writes it again for every new
// video (measured on the real site, 31 Dec 2026), so a level or mute given only to the video is lost.
const youtube=`const root=document.createElement('div');root.id='movie_player';root.className='html5-video-player';document.body.appendChild(root);
  ${video.replace('document.body.appendChild(video)','root.appendChild(video)')}
  let level=100,muted=false,factor=0.47;const apply=()=>{video.volume=level/100*factor;video.muted=muted;};
  Object.assign(root,{getPlayerState:()=>1,getAvailableQualityLevels:()=>[],getVideoElement:()=>undefined,getVolume:()=>level,isMuted:()=>muted,
    setVolume(value){level=value;apply();},mute(){muted=true;apply();},unMute(){muted=false;apply();}});
  apply();window.nextVideo=value=>{factor=value;apply();};`;
async function main(){
  const child=http.createServer((_req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta charset="utf-8"><body><script>${video}</script></body>`);});
  await listen(child);
  const parent=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');const framed=req.url.includes('framed');
    const script=req.url.includes('late')?video.replace('video.srcObject=canvas.captureStream(10);','window.__stream=canvas.captureStream(10);').replace('video.muted=true;video.play().catch(()=>{});video.muted=false;',''):video;
    if(req.url.includes('youtube')){res.end(`<!doctype html><meta charset="utf-8"><button id="open" onclick="window.postMessage({type:'PVC_TOOLBAR_TOGGLE'},'*')">Open</button><body><script>${youtube}</script></body>`);return;}
    if(req.url.includes('clip')){res.end(`<!doctype html><meta charset="utf-8"><body><script>${clip}</script></body>`);return;}
    res.end(`<!doctype html><meta charset="utf-8"><button id="open" onclick="window.postMessage({type:'PVC_TOOLBAR_TOGGLE'},'*')">Open</button><body><script>${framed?`document.write('<iframe style="width:640px;height:400px" allow="autoplay" src="http://127.0.0.1:${child.address().port}/"></iframe>');`:script}</script></body>`);});
  await listen(parent);let driver;
  const panel=()=>({slider:document.getElementById('pvc-volume-slider').value,badge:document.getElementById('pvc-hdr-volume-badge').textContent.replace(/\D/g,'')});
  try{
    driver=await createDriver(engine,executable,args.packages||path.resolve(__dirname,'../node_modules'),{viewport:{width:1200,height:900}});
    await driver.install();
    for(const framed of [false,true]){
      const page=await driver.open(`http://127.0.0.1:${parent.address().port}/${framed?'framed':''}`);await driver.activate(page);
      let media=page;
      if(framed)for(const {target} of await driver.frames(page))if(await driver.evaluate(target,()=>!!document.querySelector('video')))media=target;
      await until(driver,media,()=>document.querySelector('video')?.readyState>=2,'media ready');
      await until(driver,page,()=>window.__NOK_VIDEO_CONTROLLER_INJECTED__===true,'engine');await delay(800);
      await driver.pointerClick(page,'#open');await until(driver,page,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','panel');
      const label=framed?'iframe':'top';
      const expectPanel=(value,step)=>until(driver,page,value=>{const s=document.getElementById('pvc-volume-slider');return s&&s.value===String(value)&&document.getElementById('pvc-hdr-volume-badge').textContent.replace(/\D/g,'')===String(value);},`${label}: ${step}`,value);
      await expectPanel(50,'panel opens at the media level');
      await driver.evaluate(media,()=>{document.querySelector('video').volume=0.7;});await expectPanel(70,'panel follows a site volume change');
      await driver.evaluate(media,()=>{document.querySelector('video').muted=true;});await expectPanel(0,'panel follows a site mute');
      await driver.evaluate(media,()=>{document.querySelector('video').muted=false;});await expectPanel(70,'panel follows a site unmute');
      const slide=value=>driver.evaluate(page,value=>{const s=document.getElementById('pvc-volume-slider');s.value=String(value);s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));},value);
      await slide(40);await until(driver,media,()=>Math.abs(document.querySelector('video').volume-.4)<.01,`${label}: panel reaches the media`);await delay(400);
      assert.equal((await driver.evaluate(page,panel)).slider,'40',`${label}: panel keeps its own change`);
      await slide(150);await until(driver,media,()=>document.querySelector('video').volume===1,`${label}: boost uses full native volume`);await delay(400);
      assert.equal((await driver.evaluate(page,panel)).slider,'150',`${label}: boost is not reset by the media level`);
      await driver.evaluate(media,()=>{document.querySelector('video').volume=0.6;});await expectPanel(60,'a site change ends the boost');
      await page.close?.();
    }
    // A player with its own volume: the panel speaks the player's percentage, and level, mute and boost outlive a new video.
    {
      const page=await driver.open(`http://127.0.0.1:${parent.address().port}/youtube`);await driver.activate(page);
      await until(driver,page,()=>document.querySelector('video')?.readyState>=2&&window.__NOK_VIDEO_CONTROLLER_INJECTED__===true,'player ready');await delay(800);
      await driver.pointerClick(page,'#open');await until(driver,page,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','panel');
      const read=()=>{const video=document.querySelector('video'),player=document.getElementById('movie_player');return {panel:document.getElementById('pvc-volume-slider').value,player:player.getVolume(),playerMuted:player.isMuted(),native:Number(video.volume.toFixed(3)),muted:video.muted};};
      const slide=async value=>{await driver.evaluate(page,value=>{const s=document.getElementById('pvc-volume-slider');s.value=String(value);s.dispatchEvent(new Event('input',{bubbles:true}));},value);await delay(400);};
      const next=async factor=>{await driver.evaluate(page,value=>window.nextVideo(value),factor);await delay(1200);}; // Longer than the 1 s watch.
      await delay(1200);assert.equal((await driver.evaluate(page,read)).panel,'100','the panel shows the player\'s level, not the loudness-corrected one');
      await slide(30);assert.deepEqual(await driver.evaluate(page,read),{panel:'30',player:30,playerMuted:false,native:.141,muted:false},'the level reaches the player');
      await next(.35);assert.deepEqual(await driver.evaluate(page,read),{panel:'30',player:30,playerMuted:false,native:.105,muted:false},'a new video keeps the level');
      await slide(0);await next(.8);assert.deepEqual(await driver.evaluate(page,read),{panel:'0',player:30,playerMuted:true,native:.24,muted:true},'a new video keeps the mute');
      await driver.evaluate(page,()=>document.getElementById('movie_player').unMute());await until(driver,page,()=>document.getElementById('pvc-volume-slider').value==='30','the site\'s unmute returns to the level');
      await slide(150);await next(.5);assert.deepEqual(await driver.evaluate(page,read),{panel:'150',player:100,playerMuted:false,native:.5,muted:false},'a new video keeps the boost');
      await driver.evaluate(page,()=>document.getElementById('movie_player').setVolume(60));await until(driver,page,()=>document.getElementById('pvc-volume-slider').value==='60','the panel follows the site\'s own slider');
      // During an ad: a new level or a mute from the panel is never heard, a second ad starts silent, and the choice holds afterwards.
      const ad=on=>driver.evaluate(page,on=>document.getElementById('movie_player').classList.toggle('ad-showing',on),on);
      for(const [value,after] of [[40,{panel:'40',player:40,playerMuted:false,native:.2,muted:false}],[0,{panel:'0',player:40,playerMuted:true,native:.2,muted:true}]]){
        await ad(true);await until(driver,page,()=>document.querySelector('video').muted,'the ad is muted');
        const sound=await driver.evaluate(page,value=>{const s=document.getElementById('pvc-volume-slider');s.value=String(value);s.dispatchEvent(new Event('input',{bubbles:true}));return !document.querySelector('video').muted;},value);
        assert.equal(sound,false,`${value}: the ad stays silent when the level changes`);
        // The player unmutes for its next ad; at normal speed, where both browsers report it.
        const heard=await driver.evaluate(page,async()=>{const video=document.querySelector('video');video.playbackRate=1;video.muted=false;await new Promise(done=>setTimeout(done,120));return !video.muted;});
        assert.equal(heard,false,`${value}: the next ad of the break is silent at once`);
        await ad(false);await until(driver,page,()=>document.querySelector('video').playbackRate===1,'the ad is over');await delay(1200);
        assert.deepEqual(await driver.evaluate(page,read),after,`${value}: the choice made during the ad holds after it`);
      }
      await page.close?.();
    }
    // A panel opened before the media is ready has nothing to read yet; no event says the level later.
    const page=await driver.open(`http://127.0.0.1:${parent.address().port}/late`);await driver.activate(page);
    await until(driver,page,()=>window.__NOK_VIDEO_CONTROLLER_INJECTED__===true,'engine');await delay(1300);
    await driver.pointerClick(page,'#open');await until(driver,page,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','panel');
    await delay(400);assert.equal((await driver.evaluate(page,panel)).slider,'100','no media level to read yet');
    await driver.evaluate(page,()=>{const video=document.querySelector('video');video.srcObject=window.__stream;video.play().catch(()=>{});return true;});
    await until(driver,page,()=>document.querySelector('video').readyState>=2,'media ready');
    await until(driver,page,()=>document.getElementById('pvc-volume-slider').value==='50','late media: the panel shows the real level');
    // The site may already play at its own speed. Both ways to open the panel must show it: a first click that
    // loads the engine sends PVC_OPEN_POPUP, a click on a ready page toggles. A live stream is locked at 1x,
    // so this page records a short clip and plays that.
    for(const way of ['PVC_OPEN_POPUP','PVC_TOOLBAR_TOGGLE']){
      const page=await driver.open(`http://127.0.0.1:${parent.address().port}/clip`);await driver.activate(page);
      await until(driver,page,()=>window.__NOK_VIDEO_CONTROLLER_INJECTED__===true,'engine');
      await until(driver,page,()=>{const v=document.querySelector('video');return !!v?.src&&v.readyState>=2;},'clip ready');await delay(800);
      await driver.evaluate(page,()=>{const v=document.querySelector('video');v.defaultPlaybackRate=1.5;v.playbackRate=1.5;});
      await driver.evaluate(page,type=>window.postMessage({type},'*'),way);
      await until(driver,page,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','panel');await delay(500);
      assert.deepEqual(await driver.evaluate(page,()=>[document.querySelector('video').playbackRate,document.getElementById('pvc-speed-slider').value,document.getElementById('pvc-hdr-speed-badge').textContent]),
        [1.5,'1.5','1.5x'],`${way}: the panel opens at the media speed`);
      await page.close?.();
    }
    console.log(JSON.stringify({engine,browserVersion:driver.version,result:'passed'}));
  }finally{try{await driver?.close();}finally{for(const server of [parent,child]){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}}}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
