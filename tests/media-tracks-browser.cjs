// D-06: the video's own audio and subtitle tracks, with the installed extension.
// Real Hls.js (tests/artifacts/runtime, checksum-verified by prepare-browser-fixtures.cjs) plays the committed
// tests/fixtures/hls-tracks stream (two audio and two subtitle renditions). A plain <video> with two <track>
// elements covers the browser's own lists, and a cross-origin frame covers the top panel driving the frame.
// A JW Player stand-in in a cross-origin frame covers JW's own track API and the 5/60 s seek steps crossing frames.
// A YouTube player stand-in covers long lists: 21 audio languages and 26 captions scroll inside the window.
// node tests/media-tracks-browser.cjs --engine=firefox|chromium [--shaka]
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {createDriver,easyRead,until}=require('./resource-driver.cjs');
const args=Object.fromEntries(process.argv.slice(2).map(arg=>arg.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
const engine=args.engine||'firefox';
const root=path.join(__dirname,'fixtures'),runtime=path.join(__dirname,'artifacts','runtime','hls.min.js'),vjsRuntime=path.join(__dirname,'artifacts','runtime','video.min.js');
const includeShaka=process.argv.includes('--shaka');
const shakaRuntime=path.join(__dirname,'artifacts','runtime','shaka-player.compiled.js');
if(includeShaka&&!fs.existsSync(shakaRuntime))throw new Error('Shaka Player runtime missing: node tests/prepare-browser-fixtures.cjs --runtimes-only --download-runtimes --shaka-runtime');
if(!fs.existsSync(runtime)||!fs.existsSync(vjsRuntime))throw new Error('Hls.js or Video.js runtime missing: node tests/prepare-browser-fixtures.cjs --runtimes-only --download-runtimes');
const vjsPage=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111}.video-js{width:640px;height:360px}</style><video id="v" class="video-js" muted autoplay playsinline></video>
<script src="/runtime/video.min.js"></script><script>const player=videojs('v');window.player=player;player.src({src:'/fixtures/hls-tracks/master.m3u8',type:'application/x-mpegURL'});player.play()?.catch?.(()=>{});</script>`;
const types={'.m3u8':'application/vnd.apple.mpegurl','.ts':'video/mp2t','.vtt':'text/vtt; charset=utf-8'};
const hlsPage=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111}video{width:640px;height:360px}</style><video muted autoplay playsinline></video>
<script src="/runtime/hls.min.js"></script><script>const video=document.querySelector('video');const hls=new Hls();window.hls=hls;hls.attachMedia(video);hls.loadSource('/fixtures/hls-tracks/master.m3u8');video.play().catch(()=>{});</script>`;
const shakaPage=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111}video{width:640px;height:360px}</style><video muted autoplay playsinline></video>
<script src="/runtime/shaka-player.compiled.js"></script><script>
shaka.polyfill.installAll();
const video=document.querySelector('video');
const player=window.fixtureShaka=new shaka.Player();
(async()=>{await player.attach(video);await player.load('/fixtures/hls-tracks/master.m3u8');await video.play();})()
  .catch(error=>{window.fixtureShakaError=String(error.code??error.name);});
</script>`;
const nativePage=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111}video{width:640px;height:360px}</style><video muted autoplay playsinline>
<track kind="subtitles" srclang="tr" label="Türkçe" src="/fixtures/hls-tracks/sub-tr.vtt"><track kind="subtitles" srclang="en" label="English" src="/fixtures/hls-tracks/sub-en.vtt"></video><script>
const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const ctx=canvas.getContext('2d');setInterval(()=>{ctx.fillStyle='#213847';ctx.fillRect(0,0,640,360);},100);
const video=document.querySelector('video');video.srcObject=canvas.captureStream(10);video.play().catch(()=>{});</script>`;
// JW Player itself is licensed and not fetched; this stand-in exposes the public API calls FilmDeck uses (getAudioTracks,
// getCaptionsList with its "Off" entry first, get/setCurrent…). The video records every position it is sent to.
const jwPage=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111}video{width:640px;height:360px}</style>
<div class="jwplayer" id="jw-1"><video muted autoplay playsinline></video></div><script>
const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const ctx=canvas.getContext('2d');setInterval(()=>{ctx.fillStyle='#213847';ctx.fillRect(0,0,640,360);},100);
const video=document.querySelector('video');video.srcObject=canvas.captureStream(10);video.play().catch(()=>{});
let position=300;window.seeks=[];Object.defineProperty(video,'currentTime',{configurable:true,get(){return position;},set(value){window.seeks.push(value);position=value;}});
const api=window.jwApi={audio:0,captions:0,getContainer:()=>document.getElementById('jw-1'),
  getAudioTracks:()=>[{name:'Türkçe',language:'tr'},{name:'English',language:'en'}],getCurrentAudioTrack(){return this.audio;},setCurrentAudioTrack(index){this.audio=index;},
  getCaptionsList:()=>[{id:'off',label:'Off'},{id:'1',label:'Türkçe',language:'tr'},{id:'2',label:'English',language:'en'}],getCurrentCaptions(){return this.captions;},setCurrentCaptions(index){this.captions=index;}};
window.jwplayer=id=>id===undefined||id==='jw-1'?api:{};</script>`;
// The calls and shapes of YouTube's page player as measured on the real site; no YouTube code or content.
const youtubePage=`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111}video{width:640px;height:360px}</style>
<div class="html5-video-player" id="movie_player"><video muted autoplay playsinline></video></div><script>
const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const ctx=canvas.getContext('2d');setInterval(()=>{ctx.fillStyle='#213847';ctx.fillRect(0,0,640,360);},100);
const video=document.querySelector('video');video.srcObject=canvas.captureStream(10);video.play().catch(()=>{});
const audio=Array.from({length:21},(_,i)=>({getLanguageInfo:()=>({id:'l'+i+'.3',name:i?'Dub '+i:'English original'})}));
const captions=Array.from({length:26},(_,i)=>i===25?{vss_id:'a.en',languageCode:'en',kind:'asr',displayName:'English (auto-generated)'}:{vss_id:'.l'+i,languageCode:'l'+i,displayName:'Caption '+i});
Object.assign(document.getElementById('movie_player'),{chosenAudio:audio[0],chosenCaption:{},audioList:audio,captionList:captions,
  getPlayerState:()=>1,getAvailableQualityLevels:()=>['hd1080','auto'],getVideoElement:()=>video,
  getAvailableAudioTracks:()=>audio,getAudioTrack(){return this.chosenAudio;},
  // A language change reloads the video for a moment, as on the real site; the lists must not blink away with it.
  setAudioTrack(item){this.chosenAudio=item;const stream=video.srcObject;video.srcObject=null;setTimeout(()=>{video.srcObject=stream;video.play().catch(()=>{});},1500);return true;},
  getOption(module,name){return name==='tracklist'?captions:this.chosenCaption;},setOption(module,name,value){this.chosenCaption=value;}});</script>`;
const serve=(req,res)=>{const url=new URL(req.url,'http://x');
  if(url.pathname==='/runtime/hls.min.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(fs.readFileSync(runtime));return;}
  if(url.pathname==='/runtime/video.min.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(fs.readFileSync(vjsRuntime));return;}
  if(includeShaka&&url.pathname==='/runtime/shaka-player.compiled.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(fs.readFileSync(shakaRuntime));return;}
  if(includeShaka&&url.pathname==='/shaka'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(shakaPage);return;}
  if(url.pathname==='/jw'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(jwPage);return;}
  if(url.pathname==='/youtube'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(youtubePage);return;}
  if(url.pathname==='/vjs'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(vjsPage);return;}
  if(url.pathname.startsWith('/fixtures/')){const file=path.join(root,path.normalize(url.pathname.slice(10)));
    if(!file.startsWith(root)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Access-Control-Allow-Origin':'*'});res.end(fs.readFileSync(file));return;}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(url.pathname==='/native'?nativePage:hlsPage);};
const media=http.createServer(serve),parent=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  res.end(`<!doctype html><body style="margin:0"><iframe style="width:700px;height:420px" allow="autoplay" src="http://127.0.0.1:${media.address().port}/${new URL(req.url,'http://x').searchParams.get('p')==='jw'?'jw':'hls'}"></iframe></body>`);});
const visible=id=>{const node=document.getElementById(id);return !!node&&node.getClientRects().length>0;};
const options=id=>[...document.querySelectorAll(`#${id} [data-pvc-value]`)].map(node=>({label:node.textContent,on:node.classList.contains('pvc-tb-on')}));
const pick=([id,label])=>{const node=[...document.querySelectorAll(`#${id} [data-pvc-value]`)].find(item=>item.textContent===label);if(!node)return false;node.click();return true;};
(async()=>{let driver;
try{
  await new Promise(resolve=>media.listen(0,'127.0.0.1',resolve));await new Promise(resolve=>parent.listen(0,'127.0.0.1',resolve));
  driver=await createDriver(engine,args.browser||(engine==='firefox'?'C:/Program Files/Mozilla Firefox/firefox.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'),path.resolve(__dirname,'../node_modules'),{toolbarControls:true});
  await driver.install();
  // Hls.js: two audio and two subtitle renditions.
  const page=await driver.open(`http://127.0.0.1:${media.address().port}/hls`);
  await until(driver,page,()=>window.hls?.audioTracks?.length===2&&window.hls.subtitleTracks?.length===2&&document.querySelector('video').readyState>=2,'Hls.js lists its tracks and plays');
  await driver.toolbar(page);
  await until(driver,page,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','panel opens');
  await driver.evaluate(page,()=>document.getElementById('pvc-a11y-keepVisible').click());
  // Audio tracks have their own chip in the Player group (v0.8.7.3): word, track count, current track in the tooltip.
  await until(driver,page,visible,'the audio track chip appears','pvc-tb-audio-tracks');
  assert.deepEqual(await driver.evaluate(page,()=>{const chip=document.getElementById('pvc-tb-audio-tracks');return {word:document.getElementById('pvc-tb-audio-tracks-val').textContent,count:document.getElementById('pvc-tb-audio-tracks-count').textContent,tip:chip.getAttribute('data-pvc-tip'),label:chip.getAttribute('aria-label'),after:chip.previousElementSibling?.id,before:chip.nextElementSibling?.id};}),
    {word:'Audio',count:'2',tip:'Audio track: Türkçe',label:'Audio track: Türkçe',after:'pvc-tb-volume',before:'pvc-tb-quality'},'chip between Volume and Quality, named in English');
  await driver.pointerClick(page,'#pvc-tb-volume');
  await until(driver,page,visible,'volume popover','pvc-tb-pop-volume');
  assert.equal(await driver.evaluate(page,()=>!!document.querySelector('#pvc-tb-pop-volume #pvc-tb-audiotracks-list')),false,'the volume popover no longer holds the audio tracks');
  await driver.pointerClick(page,'#pvc-tb-audio-tracks');
  await until(driver,page,visible,'the audio track popover opens','pvc-tb-pop-audiotracks');
  assert.equal(await driver.evaluate(page,visible,'pvc-tb-pop-volume'),false,'one popover at a time');
  assert.deepEqual(await driver.evaluate(page,options,'pvc-tb-audiotracks-list'),[{label:'Türkçe',on:true},{label:'English',on:false}],'audio tracks with the playing one marked');
  assert.equal(await driver.evaluate(page,pick,['pvc-tb-audiotracks-list','English']),true);
  await until(driver,page,()=>window.hls.audioTrack===1,'English audio reaches Hls.js');
  await until(driver,page,()=>document.querySelector('#pvc-tb-audiotracks-list .pvc-tb-on')?.textContent==='English','the list follows the choice');
  await until(driver,page,()=>document.getElementById('pvc-tb-audio-tracks').getAttribute('data-pvc-tip')==='Audio track: English','the tooltip names the playing track');
  await driver.press(page,'Escape');
  await driver.evaluate(page,()=>document.querySelector('[data-pvc-goto="subtitles"]').click());
  await until(driver,page,visible,'the subtitle tracks chip appears','pvc-tb-sub-tracks');
  assert.equal(await driver.evaluate(page,()=>document.getElementById('pvc-tb-sub-tracks-val').textContent),'Video subtitles','no track shown yet');
  await driver.pointerClick(page,'#pvc-tb-sub-tracks');
  await until(driver,page,visible,'subtitle tracks popover','pvc-tb-pop-subtracks');
  assert.deepEqual(await driver.evaluate(page,options,'pvc-tb-subtracks-list'),[{label:'Off',on:true},{label:'Türkçe',on:false},{label:'English',on:false}]);
  assert.equal(await driver.evaluate(page,pick,['pvc-tb-subtracks-list','English']),true);
  await until(driver,page,()=>window.hls.subtitleTrack===1&&window.hls.subtitleDisplay===true,'English subtitles reach Hls.js');
  await until(driver,page,()=>document.getElementById('pvc-tb-sub-tracks-val').textContent==='English','the chip names the shown track');
  await until(driver,page,()=>[...document.querySelector('video').textTracks].some(track=>track.mode==='showing'&&/English/.test(track.label)),'the browser shows the English track');
  assert.equal(await driver.evaluate(page,pick,['pvc-tb-subtracks-list','Off']),true);
  await until(driver,page,()=>window.hls.subtitleTrack===-1,'Off turns the subtitles off');
  await driver.press(page,'Escape');
  // The Easy-read panel has the same choices as selects.
  await driver.evaluate(page,()=>{const select=document.getElementById('pvc-audio-tracks-select');select.value=[...select.options].find(option=>option.textContent==='Türkçe').value;select.dispatchEvent(new Event('change',{bubbles:true}));});
  await until(driver,page,()=>window.hls.audioTrack===0,'the classic select changes the audio track');
  assert.deepEqual(await driver.evaluate(page,()=>[...document.getElementById('pvc-sub-tracks-select').options].map(option=>option.textContent)),['Off','Türkçe','English']);

  // The browser's own lists: two <track> elements; FilmDeck's track for a loaded file is never listed.
  const native=await driver.open(`http://127.0.0.1:${media.address().port}/native`);
  await until(driver,native,()=>document.querySelector('video').readyState>=2,'native video plays');
  await driver.toolbar(native);
  await until(driver,native,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','native panel opens');
  await driver.evaluate(native,()=>{document.getElementById('pvc-a11y-keepVisible').click();document.querySelector('[data-pvc-goto="subtitles"]').click();
    const input=document.getElementById('pvc-sub-file-input'),data=new DataTransfer();data.items.add(new File(['1\n00:00:01,000 --> 00:00:03,000\nOwn\n'],'own.srt',{type:'text/plain'}));input.files=data.files;input.dispatchEvent(new Event('change',{bubbles:true}));});
  await until(driver,native,()=>[...document.querySelector('video').textTracks].some(track=>track.label==='NOk Harici Altyazı'),'the loaded file adds FilmDeck\'s own track');
  await until(driver,native,visible,'native subtitle tracks chip','pvc-tb-sub-tracks');
  await driver.pointerClick(native,'#pvc-tb-sub-tracks');
  await until(driver,native,visible,'native subtitle tracks popover','pvc-tb-pop-subtracks');
  assert.deepEqual(await driver.evaluate(native,options,'pvc-tb-subtracks-list'),[{label:'Off',on:true},{label:'Türkçe',on:false},{label:'English',on:false}],'FilmDeck\'s own track is not listed');
  assert.equal(await driver.evaluate(native,pick,['pvc-tb-subtracks-list','Türkçe']),true);
  await until(driver,native,()=>{const tracks=[...document.querySelector('video').textTracks];return tracks.find(track=>track.label==='Türkçe').mode==='showing'&&tracks.find(track=>track.label==='English').mode==='disabled';},'the chosen native track shows');
  assert.equal(await driver.evaluate(native,()=>[...document.querySelector('video').textTracks].find(track=>track.label==='NOk Harici Altyazı').mode),'hidden','FilmDeck\'s own track keeps its own mode');
  assert.equal(await driver.evaluate(native,()=>document.getElementById('pvc-tb-audio-tracks').hidden),true,'no audio chip for a video without audio tracks (the single-track case is in media-tracks.test.cjs)');
  // Easy-read: the hidden row must stay hidden; its own display rule once overrode the hidden attribute.
  await easyRead(driver,native);
  assert.deepEqual(await driver.evaluate(native,()=>{const row=document.getElementById('pvc-audio-tracks-row');return {hidden:row.hidden,display:getComputedStyle(row).display};}),
    {hidden:true,display:'none'},'Easy-read shows no empty audio track row');

  // Video.js with VHS: its own audio and text track lists.
  const vjs=await driver.open(`http://127.0.0.1:${media.address().port}/vjs`);
  await until(driver,vjs,()=>window.player?.audioTracks?.().length===2&&Array.from(window.player.textTracks()).filter(track=>track.kind==='subtitles').length===2&&document.querySelector('video').readyState>=2,'Video.js lists its tracks and plays');
  await driver.toolbar(vjs);
  await until(driver,vjs,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','Video.js panel opens');
  await driver.evaluate(vjs,()=>document.getElementById('pvc-a11y-keepVisible').click());
  await until(driver,vjs,()=>document.querySelectorAll('#pvc-tb-audiotracks-list [data-pvc-value]').length===2,'Video.js audio tracks listed');
  assert.equal(await driver.evaluate(vjs,pick,['pvc-tb-audiotracks-list','English']),true);
  await until(driver,vjs,()=>window.player.audioTracks()[1].enabled===true&&window.player.audioTracks()[0].enabled===false,'Video.js switches the audio track');
  assert.equal(await driver.evaluate(vjs,pick,['pvc-tb-subtracks-list','English']),true);
  await until(driver,vjs,()=>Array.from(window.player.textTracks()).find(track=>track.kind==='subtitles'&&/English/.test(track.label))?.mode==='showing','Video.js shows the English text track');

  // YouTube's page player: every language and caption is reachable in a list that stays inside the window.
  const youtube=await driver.open(`http://127.0.0.1:${media.address().port}/youtube`);
  await until(driver,youtube,()=>document.querySelector('video').readyState>=2,'the YouTube stand-in plays');
  await driver.toolbar(youtube);
  await until(driver,youtube,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','YouTube panel opens');
  await driver.evaluate(youtube,()=>document.getElementById('pvc-a11y-keepVisible').click());
  await until(driver,youtube,()=>document.getElementById('pvc-tb-audio-tracks-count')?.textContent==='21','all 21 audio languages are counted');
  const box=id=>{const list=document.getElementById(id),rect=list.getBoundingClientRect(),rows=[...list.querySelectorAll('[data-pvc-value]')],on=list.querySelector('.pvc-tb-on')?.getBoundingClientRect();
    return {rows:rows.length,inside:rect.top>=0&&rect.bottom<=innerHeight,scrolls:list.scrollHeight>list.clientHeight,top:Math.round(list.scrollTop),
      apart:rows.every((row,i)=>!i||row.getBoundingClientRect().top>=rows[i-1].getBoundingClientRect().bottom-1),readable:rows.every(row=>row.scrollHeight<=row.clientHeight+1),chosenSeen:!!on&&on.top>=rect.top-1&&on.bottom<=rect.bottom+1};};
  await driver.pointerClick(youtube,'#pvc-tb-audio-tracks');
  await until(driver,youtube,visible,'YouTube audio popover','pvc-tb-pop-audiotracks');
  assert.deepEqual(await driver.evaluate(youtube,box,'pvc-tb-audiotracks-list'),{rows:21,inside:true,scrolls:true,top:0,apart:true,readable:true,chosenSeen:true},'21 languages scroll inside the window');
  await driver.evaluate(youtube,()=>{document.getElementById('pvc-tb-audiotracks-list').scrollTop=10000;});
  assert.equal(await driver.evaluate(youtube,pick,['pvc-tb-audiotracks-list','Dub 19']),true);
  await until(driver,youtube,()=>{const player=document.getElementById('movie_player');return player.chosenAudio===player.audioList[19];},'the language reaches the player');
  await until(driver,youtube,()=>document.querySelector('#pvc-tb-audiotracks-list .pvc-tb-on')?.textContent==='Dub 19','the list marks the chosen language');
  assert.equal(await driver.evaluate(youtube,()=>document.querySelector('video').readyState),0,'the video is reloading');
  await until(driver,youtube,()=>{if(document.getElementById('pvc-tb-pop-audiotracks').hidden)window.popoverLost=true;return document.querySelector('video').readyState>=2;},'the video is back');
  assert.equal(await driver.evaluate(youtube,()=>window.popoverLost===true),false,'the open list stays open while the video reloads');
  assert.equal((await driver.evaluate(youtube,box,'pvc-tb-audiotracks-list')).chosenSeen,true,'the rebuilt list stays where it was scrolled');
  await driver.press(youtube,'Escape');
  await driver.pointerClick(youtube,'#pvc-tb-audio-tracks');
  await until(driver,youtube,visible,'YouTube audio popover again','pvc-tb-pop-audiotracks');
  assert.equal((await driver.evaluate(youtube,box,'pvc-tb-audiotracks-list')).chosenSeen,true,'the list opens at the chosen language');
  await driver.press(youtube,'Escape');
  await driver.evaluate(youtube,()=>document.querySelector('[data-pvc-goto="subtitles"]').click());
  await driver.pointerClick(youtube,'#pvc-tb-sub-tracks');
  await until(driver,youtube,visible,'YouTube captions popover','pvc-tb-pop-subtracks');
  assert.deepEqual(await driver.evaluate(youtube,box,'pvc-tb-subtracks-list'),{rows:27,inside:true,scrolls:true,top:0,apart:true,readable:true,chosenSeen:true},'Off and 26 captions scroll inside the window');
  assert.equal(await driver.evaluate(youtube,pick,['pvc-tb-subtracks-list','English (auto-generated)']),true);
  await until(driver,youtube,()=>{const player=document.getElementById('movie_player');return player.chosenCaption===player.captionList[25];},'the automatic captions are chosen with the list\'s own item');
  // During an ad the caption calls answer for the ad: both choices step aside and come back with the video.
  await driver.evaluate(youtube,()=>document.getElementById('movie_player').classList.add('ad-showing'));
  await until(driver,youtube,()=>document.getElementById('pvc-tb-sub-tracks').hidden&&document.getElementById('pvc-tb-audio-tracks').hidden,'nothing is offered during the ad');
  await driver.evaluate(youtube,()=>document.getElementById('movie_player').classList.remove('ad-showing'));
  await until(driver,youtube,()=>document.getElementById('pvc-tb-sub-tracks-val').textContent==='English (auto-generated)'&&!document.getElementById('pvc-tb-sub-tracks').hidden,'the choice is back after the ad');

  // Cross-origin frame: the top panel lists the frame's tracks and the frame applies the choice.
  const top=await driver.open(`http://127.0.0.1:${parent.address().port}/`);
  let owner=null;
  for(let i=0;i<100&&!owner;i++){await new Promise(resolve=>setTimeout(resolve,100));for(const frame of await driver.frames(top))if(await driver.evaluate(frame.target,()=>window.hls?.audioTracks?.length===2).catch(()=>false))owner=frame.target;}
  assert.ok(owner,'frame Hls.js ready');
  await driver.toolbar(top);
  await until(driver,top,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','top panel opens');
  await driver.evaluate(top,()=>document.getElementById('pvc-a11y-keepVisible').click());
  await until(driver,top,()=>document.querySelectorAll('#pvc-tb-audiotracks-list [data-pvc-value]').length===2,'the frame reports its audio tracks');
  await driver.evaluate(top,()=>document.getElementById('pvc-tb-volume').click());
  assert.equal(await driver.evaluate(top,pick,['pvc-tb-audiotracks-list','English']),true);
  await until(driver,owner,()=>window.hls.audioTrack===1,'the frame applies the top panel\'s choice');
  await until(driver,top,()=>document.querySelector('#pvc-tb-audiotracks-list .pvc-tb-on')?.textContent==='English','the top list follows the frame');
  // The report relayed from the frame says where the tracks were found and how many, without their names (v0.8.6.2).
  await driver.press(top,'Escape');await easyRead(driver,top);
  await driver.pointerClick(top,'#pvc-tab-settings');await driver.pointerClick(top,'#pvc-report-err-btn');
  await until(driver,top,()=>!!document.querySelector('#pvc-modal-code-block')?.textContent,'frame report preview');
  const relayed=await driver.evaluate(top,()=>JSON.parse(document.querySelector('#pvc-modal-code-block').textContent));
  assert.deepEqual(relayed.trackInventory&&{source:relayed.trackInventory.source,audio:relayed.trackInventory.audioCount,text:relayed.trackInventory.textCount},
    {source:'hls',audio:'2-4',text:'2-4'},'the report counts the frame\'s Hls.js tracks');
  assert.ok(relayed.playerLibraries.includes('hlsjs'),'the report names Hls.js among the frame\'s libraries');
  assert.equal(/Türkçe|English/.test(JSON.stringify(relayed)),false,'no track label reaches the report');
  await driver.pointerClick(top,'#pvc-close-modal-btn');

  // JW Player in a cross-origin frame: its own track API, and every toolbar seek step reaches the frame (v0.8.7.1).
  const jwTop=await driver.open(`http://127.0.0.1:${parent.address().port}/?p=jw`);
  let jwFrame=null;
  for(let i=0;i<100&&!jwFrame;i++){await new Promise(resolve=>setTimeout(resolve,100));for(const frame of await driver.frames(jwTop))if(await driver.evaluate(frame.target,()=>!!window.jwApi&&document.querySelector('video').readyState>=2).catch(()=>false))jwFrame=frame.target;}
  assert.ok(jwFrame,'JW frame ready');
  await driver.toolbar(jwTop);
  await until(driver,jwTop,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','JW top panel opens');
  await driver.evaluate(jwTop,()=>document.getElementById('pvc-a11y-keepVisible').click());
  await until(driver,jwTop,()=>document.querySelectorAll('#pvc-tb-audiotracks-list [data-pvc-value]').length===2,'the frame reports JW\'s audio tracks');
  assert.deepEqual(await driver.evaluate(jwTop,options,'pvc-tb-audiotracks-list'),[{label:'Türkçe',on:true},{label:'English',on:false}]);
  assert.equal(await driver.evaluate(jwTop,pick,['pvc-tb-audiotracks-list','English']),true);
  await until(driver,jwFrame,()=>window.jwApi.audio===1,'JW switches to the English audio');
  await until(driver,jwTop,()=>document.querySelectorAll('#pvc-tb-subtracks-list [data-pvc-value]').length===3,'JW captions listed');
  assert.deepEqual(await driver.evaluate(jwTop,options,'pvc-tb-subtracks-list'),[{label:'Off',on:true},{label:'Türkçe',on:false},{label:'English',on:false}],'JW\'s own "Off" entry is not a second Off');
  assert.equal(await driver.evaluate(jwTop,pick,['pvc-tb-subtracks-list','English']),true);
  await until(driver,jwFrame,()=>window.jwApi.captions===2,'JW shows the English captions');
  await until(driver,jwTop,()=>document.querySelector('#pvc-tb-subtracks-list .pvc-tb-on')?.textContent==='English','the top list follows JW');
  assert.equal(await driver.evaluate(jwTop,pick,['pvc-tb-subtracks-list','Off']),true);
  await until(driver,jwFrame,()=>window.jwApi.captions===0,'Off turns JW captions off');
  for(const step of [60,5]){
    await driver.evaluate(jwTop,step=>document.querySelector(`[data-pvc-step="${step}"]`).click(),step);
    await driver.evaluate(jwTop,()=>document.getElementById('pvc-tb-seek-fwd').click());
    await until(driver,jwFrame,step=>window.seeks.at(-1)===300+step,`+${step} s reaches the frame`,step);
    await driver.evaluate(jwTop,()=>document.getElementById('pvc-tb-seek-back').click());
    await until(driver,jwFrame,()=>window.seeks.at(-1)===300,`-${step} s reaches the frame`);
  }
  await easyRead(driver,jwTop);
  await driver.pointerClick(jwTop,'#pvc-tab-settings');await driver.pointerClick(jwTop,'#pvc-report-err-btn');
  await until(driver,jwTop,()=>!!document.querySelector('#pvc-modal-code-block')?.textContent,'JW frame report preview');
  const jwReport=await driver.evaluate(jwTop,()=>JSON.parse(document.querySelector('#pvc-modal-code-block').textContent));
  assert.deepEqual({source:jwReport.trackInventory.source,audio:jwReport.trackInventory.audioCount,text:jwReport.trackInventory.textCount},{source:'jw',audio:'2-4',text:'2-4'});
  assert.ok(jwReport.playerLibraries.includes('jwplayer'));
  assert.deepEqual(jwReport.recentEvents.filter(event=>event.event==='SEEK_REQUESTED').map(event=>event.details.delta),[60,-60,5,-5],'the report keeps the 60 s steps');
  assert.equal(/Türkçe|English/.test(JSON.stringify(jwReport)),false,'no JW track label reaches the report');
  await driver.pointerClick(jwTop,'#pvc-close-modal-btn');

  if(includeShaka){
    const shaka=await driver.open(`http://127.0.0.1:${media.address().port}/shaka`);
    await until(driver,shaka,()=>window.fixtureShakaError||(
      window.fixtureShaka?.getAudioLanguagesAndRoles().length===2&&
      window.fixtureShaka.getTextTracks().length===2&&document.querySelector('video').readyState>=2
    ),'Shaka Player reports its tracks and plays');
    assert.equal(await driver.evaluate(shaka,()=>window.fixtureShakaError??null),null,'Shaka Player loads the fixture stream');
    await driver.toolbar(shaka);
    await until(driver,shaka,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','Shaka panel opens');
    await driver.evaluate(shaka,()=>document.getElementById('pvc-a11y-keepVisible').click());
    await until(driver,shaka,visible,'Shaka audio track chip','pvc-tb-audio-tracks');
    await driver.pointerClick(shaka,'#pvc-tb-audio-tracks');
    await until(driver,shaka,visible,'Shaka audio tracks popover','pvc-tb-audiotracks-card');
    assert.deepEqual(await driver.evaluate(shaka,options,'pvc-tb-audiotracks-list'),[{label:'Türkçe',on:true},{label:'English',on:false}]);
    assert.equal(await driver.evaluate(shaka,pick,['pvc-tb-audiotracks-list','English']),true);
    await until(driver,shaka,()=>window.fixtureShaka.getVariantTracks().some(track=>track.active&&track.language==='en'),'Shaka switches the playing audio to English');
    await driver.press(shaka,'Escape');
    await driver.evaluate(shaka,()=>document.querySelector('[data-pvc-goto="subtitles"]').click());
    await until(driver,shaka,visible,'Shaka subtitle tracks chip','pvc-tb-sub-tracks');
    await driver.pointerClick(shaka,'#pvc-tb-sub-tracks');
    await until(driver,shaka,visible,'Shaka subtitle tracks popover','pvc-tb-pop-subtracks');
    assert.equal(await driver.evaluate(shaka,pick,['pvc-tb-subtracks-list','English']),true);
    await until(driver,shaka,()=>window.fixtureShaka.isTextTrackVisible()&&window.fixtureShaka.getTextTracks().some(track=>track.active&&track.language==='en'),'Shaka shows the selected English subtitle track');
    await driver.press(shaka,'Escape');
    await easyRead(driver,shaka);
    await driver.evaluate(shaka,()=>{
      document.getElementById('pvc-tab-subtitles').click();
      const section=document.getElementById('pvc-section-subtitles');
      if(section.classList.contains('pvc-section-collapsed'))section.querySelector('.pvc-section-header').click();
    });
    await until(driver,shaka,visible,'Easy-read Shaka subtitle select','pvc-sub-tracks-select');
    assert.equal(await driver.evaluate(shaka,()=>{
      const select=document.getElementById('pvc-sub-tracks-select');
      if(select.selectedOptions[0]?.textContent!=='English')return false;
      select.selectedIndex=0;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      return true;
    }),true,'Easy-read shows the selection made in the toolbar');
    await until(driver,shaka,()=>!window.fixtureShaka.isTextTrackVisible(),'Easy-read Off hides Shaka subtitles');
  }
  console.log(JSON.stringify({engine,version:driver.version,...(includeShaka?{shaka:'pass'}:{}),result:'pass'}));
}finally{await driver?.close();media.close();parent.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
