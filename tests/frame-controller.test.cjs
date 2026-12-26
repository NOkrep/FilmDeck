const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {state,session,owner} = require('./frame-fixtures.cjs');
const engine = require('./engine.cjs').loadEngine('ui/placement', 'frames/link', 'frames/remote', 'features/filters');
function harness() {
  const posts = [], calls = [], timers = new Map(), cancelledFrames=[]; let next = 0;
  const window = {postMessage: message => posts.push(message), addEventListener(){}}; window.top = window;
  const world = {window, qualityWatchTimer:null, document:{getElementById:()=>null,addEventListener(){}},
    setTimeout: callback => {timers.set(++next,callback);return next;}, clearTimeout:id=>timers.delete(id),
    cancelAnimationFrame:id=>cancelledFrames.push(id),
    currentHudPreferences:()=>({theme:'atlas',layout:'classic',group:'player',tab:'player',keepVisible:false,textScale:100,highContrast:false,reduceMotion:false}), applyHudPreferences(){}, adoptMediaVolumeOutsideAds(){},
    clearPipActivationPrompt(){}, clearFrameLossOffer(){}, showToast(){}, findVideoAndPlayer:()=>({video:{},player:null}), setSpeed:value=>{calls.push(value);return true;},
    inputState:state(), session, owner, calls };
  vm.createContext(world); vm.runInContext(fs.readFileSync(path.join(__dirname,'..','frame-protocol.js'),'utf8'),world);
  const {world:context,run} = engine.start(world);
  Object.assign(context,{flushVideoFilterDraw(){}, cancelVideoFilterDraw(){}, expectHudPlacementResync(){}});
  // Exercise production request/controller functions; DOM rendering is covered by the browser fixture.
  // The listeners these tests reach (engine-events.test.cjs).
  context.announceEvent=name=>context[{remoteViewStale:'renderRemoteHud',remoteSourceOpened:'syncRemoteFullscreen',remoteCommandFailed:'showToast'}[name]]();
  Object.assign(context,{buildRemoteSourceState:()=>context.inputState,publishRemoteSourceState(){},resetPopupToDefaultPosition(){},clampPopupToViewport(){}});
  context.renderRemoteHud=()=>{}; context.resetIdleTimer=()=>{};
  return {context,posts,calls,timers,cancelledFrames,run};
}
test('source controller rejects stale owner or indexed inventory revision before invoking a setter',async()=>{
  const h=harness(); h.run('remoteSourceSession=session; remoteSourceOwner=owner');
  h.context.command={name:'quality',owner,revision:0,value:0};
  await h.run('executeRemoteCommand({session,id:1,command})');
  assert.deepEqual(h.calls,[]); assert.equal(h.posts.at(-1).payload.reply.code,'stale');
  h.context.command={name:'speed',owner:'c'.repeat(32),revision:1,value:1.5};
  await h.run('executeRemoteCommand({session,id:2,command})'); assert.deepEqual(h.calls,[]);
  h.context.command={name:'speed',owner,revision:1,value:1.5};
  await h.run('executeRemoteCommand({session,id:3,command})'); assert.deepEqual(h.calls,[1.5]); assert.equal(h.posts.at(-1).payload.reply.ok,true);
});

test('inventory-only changes cannot disable speed controls on the same media owner',async()=>{
  const h=harness();h.run('remoteSourceSession=session;remoteSourceOwner=owner');
  h.context.command={name:'speed',owner,revision:0,value:1.5};
  await h.run('executeRemoteCommand({session,id:1,command})');
  assert.deepEqual(h.calls,[1.5]);assert.equal(h.posts.at(-1).payload.reply.ok,true);
});

test('media ownership changes for a new video, player, source, stream object or media epoch, but not inventory-only changes',()=>{
  const h=harness();h.context.getQualitySourceKey=video=>video?.src||'';h.context.qualityMediaEpochs=new WeakMap();
  h.context.video={src:'one'};h.context.player={};h.run('remoteSourceOwner=owner;syncRemoteMediaOwner(video,player)');
  assert.equal(h.run('remoteSourceOwner'),owner);
  h.run('syncRemoteMediaOwner(video,player)');assert.equal(h.run('remoteSourceOwner'),owner);
  for(const change of ['video={src:"one"}','player={}','video.src="two"','video.srcObject={}','qualityMediaEpochs.set(video,1)']){
    const previous=h.run('remoteSourceOwner');h.run(change+';syncRemoteMediaOwner(video,player)');
    assert.notEqual(h.run('remoteSourceOwner'),previous,change);
  }
  assert.ok(Object.values(h.run('remoteSourceTarget')).every(value=>value===null||typeof value!=='object'),'owner snapshot must not retain media/player objects');
  h.run('clearRemoteSession()');assert.equal(h.run('remoteSourceTarget'),null);
});

test('a source replacement discovered during command validation rejects the old owner without applying its setter',async()=>{
  const h=harness();h.run('remoteSourceSession=session;remoteSourceOwner=owner');
  h.context.buildRemoteSourceState=()=>{h.run('remoteSourceOwner="e".repeat(32)');return {...h.context.inputState,owner:'e'.repeat(32)};};
  h.context.command={name:'speed',owner,revision:1,value:2};
  await h.run('executeRemoteCommand({session,id:1,command})');
  assert.deepEqual(h.calls,[]);assert.equal(h.posts.at(-1).payload.reply.code,'stale');
});

test('owner replacement reasserts activity for an awake HUD without waking an idle HUD',()=>{
  for(const active of [true,false]){
    const h=harness(),calls=[];const popup={style:{},__nokLastActivity:active,__nokActivity:value=>calls.push([value,h.run('remotePresentation.owner')])};
    h.context.document.getElementById=id=>id==='pvc-controller-popup'?popup:null;
    h.run('remotePresentation=inputState;remotePresentationSession=session;acceptRemoteState({session,state:{...inputState,owner:"e".repeat(32)}})');
    assert.deepEqual(calls,active?[[true,'e'.repeat(32)]]:[]);
  }
});

test('unready source waits and retries the same session when metadata arrives',()=>{
  const h=harness(),video={readyState:0};
  h.context.findVideoAndPlayer=()=>({video});
  h.context.monitorVideoResolution=()=>{};h.context.startQualityWatch=()=>{};h.context.syncRemoteFullscreen=()=>{};
  h.run('startRemoteSource(session)');
  assert.equal(h.run('remoteSourceSession'),null);
  assert.equal(h.run('pendingRemoteSourceSession'),session);
  assert.equal(h.posts.at(-1).type,'PVC_OPEN_IN_CHILD_FRAMES');
  video.readyState=4;h.run('retryPendingRemoteSource()');
  assert.equal(h.run('remoteSourceSession'),session);
  assert.equal(h.run('pendingRemoteSourceSession'),null);
  assert.equal(h.posts.at(-1).type,'PVC_HUD_OPENED');
});

test('collapse commands keep source and presentation state aligned across fullscreen handover',async()=>{
  const h=harness(); h.run('remoteSourceSession=session;remoteSourceOwner=owner');
  h.context.command={name:'hud-collapsed',owner,revision:1,value:true};
  await h.run('executeRemoteCommand({session,id:1,command})');
  assert.equal(h.posts.at(-1).payload.reply.ok,true);
  assert.equal(h.run('hudCollapsed'),true);
  h.context.command.value=false;
  await h.run('executeRemoteCommand({session,id:2,command})');
  assert.equal(h.run('hudCollapsed'),false);
});

test('a newly delegated source inherits the already collapsed top HUD',()=>{
  const h=harness();h.run('hudCollapsed=true;acceptRemoteState({session,state:inputState})');
  const collapsed=h.posts.find(post=>post.payload?.command?.name==='hud-collapsed');
  assert.equal(collapsed.payload.command.value,true);
});
test('panel placement follows a new source, and a visible panel is not sent back to the corner',async()=>{
  const h=harness();let reset=0;h.context.resetPopupToDefaultPosition=()=>{reset++;};
  const popup={style:{display:'block'}};h.context.document.getElementById=id=>id==='pvc-controller-popup'?popup:null;
  h.run('hudPlacement={x:.25,y:.75};acceptRemoteState({session,state:inputState})');
  assert.equal(reset,0,'an open panel keeps its place when a source takes over');
  const command=h.posts.map(item=>item.payload?.command).find(item=>item?.name==='hud-placement');
  assert.deepEqual(JSON.parse(JSON.stringify(command.value)),{x:.25,y:.75});
  const next=harness();let nextReset=0;next.context.resetPopupToDefaultPosition=()=>{nextReset++;};
  next.context.document.getElementById=id=>id==='pvc-controller-popup'?{style:{display:'none'}}:null;
  next.run('acceptRemoteState({session,state:inputState})');
  assert.equal(nextReset,1,'a hidden panel still opens at the default corner');
  assert.equal(next.posts.some(item=>item.payload?.command?.name==='hud-placement'),false,'an untouched panel sends no placement');
});

test('a source stores placement without media, and leaving fullscreen brings the source placement back',async()=>{
  const h=harness();h.run('remoteSourceSession=session;remoteSourceOwner=owner');h.context.findVideoAndPlayer=()=>({video:null,player:null});
  h.context.command={name:'hud-placement',owner,revision:1,value:{x:.5,y:.25}};
  await h.run('executeRemoteCommand({session,id:1,command})');
  assert.equal(h.posts.at(-1).payload.reply.ok,true);
  assert.deepEqual(JSON.parse(JSON.stringify(h.run('hudPlacement'))),{x:.5,y:.25});
  const top=harness();let applied=0;top.context.applyHudPlacement=()=>{applied++;};
  top.context.document.getElementById=id=>id==='pvc-controller-popup'?{style:{display:'block'}}:null;
  top.run('acceptRemoteState({session,state:inputState})');
  top.context.inputState={...top.context.inputState,fullscreen:true,hudPlacement:{x:.1,y:.2}};top.run('acceptRemoteState({session,state:inputState})');
  assert.equal(applied,0,'no placement change while the source panel is shown');
  top.context.inputState={...top.context.inputState,fullscreen:false};top.run('acceptRemoteState({session,state:inputState})');
  assert.equal(applied,1);assert.deepEqual(JSON.parse(JSON.stringify(top.run('hudPlacement'))),{x:.1,y:.2});
});
test('source controller drops a previous session and malformed commands without a reply or action',async()=>{
  const h=harness(); h.run('remoteSourceSession=session; remoteSourceOwner=owner');
  h.context.command={name:'speed',owner,revision:1,value:16};
  await h.run('executeRemoteCommand({session,id:1,command})');
  h.context.command.value=1.5;
  await h.run('executeRemoteCommand({session:"d".repeat(32),id:1,command})');
  assert.deepEqual(h.posts,[]); assert.deepEqual(h.calls,[]);
});
test('presentation resolves only its own owner/session request; close cancels outstanding timers',async()=>{
  const h=harness(); h.run('remotePresentation=inputState; remotePresentationSession=session');
  const result=h.run('remoteControl("speed",1.5)'), id=h.posts.at(-1).payload.id;
  h.context.reply={id,owner:'c'.repeat(32),ok:true,code:'ok'};
  h.run('acceptRemoteReply({session,reply})'); assert.equal(h.timers.size,1);
  h.context.reply.owner=owner; h.run('acceptRemoteReply({session,reply})');
  assert.equal((await result).ok,true); assert.equal(h.timers.size,0);
  const abandoned=h.run('remoteControl("speed",2)'); h.run('clearRemoteSession()');
  assert.equal((await abandoned).code,'stale'); assert.equal(h.timers.size,0);
  h.run('acceptRemoteState({session,state:inputState})'); assert.equal(h.run('remotePresentation'),null);
});
test('presentation timeout reports timeout and a late reply cannot resurrect the request',async()=>{
  const h=harness(); h.run('remotePresentation=inputState; remotePresentationSession=session');
  const pending=h.run('remoteControl("speed",1.5)');
  [...h.timers.values()][0]();
  assert.equal((await pending).code,'timeout'); assert.equal(h.run('remoteRequests.size'),0);
  h.context.reply={id:h.posts.at(-1).payload.id,owner,ok:true,code:'ok'};
  h.run('acceptRemoteReply({session,reply})'); assert.equal(h.run('remoteRequests.size'),0);
});

test('slow iframe filters keep one request in flight and send only the newest queued value',async()=>{
  const h=harness();h.run('remotePresentation=inputState;remotePresentationSession=session');
  h.run('queueRemoteFilters({brightness:110,contrast:100,saturate:100,nightShield:false,invert:false})');
  for(let i=0;i<200;i++)h.run(`queueRemoteFilters({brightness:${100+i%51},contrast:100,saturate:100,nightShield:false,invert:false})`);
  assert.equal(h.posts.length,1);assert.equal(h.timers.size,1);
  h.context.reply={id:h.posts[0].payload.id,owner,ok:true,code:'ok'};
  h.run('acceptRemoteReply({session,reply})');await Promise.resolve();
  assert.equal(h.posts.length,2);assert.equal(h.posts[1].payload.command.value.brightness,146);
  assert.equal(h.run('remoteRequests.size'),1);assert.equal(h.timers.size,1);
});

test('queued filters cannot cross an owner replacement or a close/reopen session',async()=>{
  for(const replacement of ['acceptRemoteState({session,state:{...inputState,owner:"e".repeat(32)}})','clearRemoteSession()']){
    const h=harness();h.run('remotePresentation=inputState;remotePresentationSession=session');
    h.run('queueRemoteFilters(inputState.filters);queueRemoteFilters({...inputState.filters,brightness:120})');
    const first=h.posts[0].payload.id;h.run(replacement);
    h.context.reply={id:first,owner,ok:true,code:'ok'};h.run('acceptRemoteReply({session,reply})');
    await Promise.resolve();
    const commands=h.posts.map(post=>post.payload.command.name);
    assert.equal(commands.filter(name=>name!=='hud-preferences').length,1,'the queued filter did not cross');
    // A source that restarts in the same session gets the top panel's own choices instead of imposing its defaults.
    if(replacement.startsWith('acceptRemoteState'))assert.deepEqual(commands.slice(1),['hud-preferences']);
  }
});

test('old iframe snapshots cannot overwrite a slider intent before dispatch or before its matching acknowledgement',async()=>{
  const h=harness();h.run('remotePresentation=inputState;remotePresentationSession=session;videoFilterState={...inputState.filters,brightness:120};rememberRemoteFilterIntent(videoFilterState);filterUpdateFrame=1');
  h.run('syncRemoteFilters(inputState)');assert.equal(h.run('videoFilterState.brightness'),120);
  h.run('filterUpdateFrame=null;queueRemoteFilters(videoFilterState);syncRemoteFilters(inputState)');assert.equal(h.run('videoFilterState.brightness'),120);
  h.context.reply={id:h.posts[0].payload.id,owner,ok:true,code:'ok'};
  h.run('acceptRemoteReply({session,reply})');await Promise.resolve();
  h.run('syncRemoteFilters(inputState)');assert.equal(h.run('videoFilterState.brightness'),120);
  h.run('syncRemoteFilters({...inputState,filters:{...inputState.filters,brightness:120}})');
  assert.equal(h.run('remoteFilterIntent'),null);
  h.run('syncRemoteFilters(inputState)');assert.equal(h.run('videoFilterState.brightness'),100,'source controls resume after the matching echo');
});

test('closing a remote session cancels an unsent animation-frame filter update',()=>{
  const h=harness();let applied=0;h.context.applyVideoFiltersToElement=()=>{applied++;};
  h.run('remotePresentation=inputState;remotePresentationSession=session;filterUpdateFrame=7;clearRemoteSession()');
  assert.deepEqual(h.cancelledFrames,[7]);assert.equal(h.run('filterUpdateFrame'),null);
  assert.equal(applied,0,'the presenting frame has no video to apply it to');
});

test('panel preferences go to a new source and return only when no command is pending',async()=>{
  const h=harness(),applied=[],sent=[];
  h.context.currentHudPreferences=()=>({theme:'nova',layout:'toolbar',group:'player',tab:'player',keepVisible:true,textScale:100,highContrast:false,reduceMotion:false});
  h.context.applyHudPreferences=value=>applied.push(value.theme);
  const original=h.context.remoteControl;h.context.remoteControl=(name,value)=>{if(name==='hud-preferences')sent.push(value.theme);return original(name,value);};
  h.context.renderRemoteHud=()=>{const state=h.context.remotePresentation;if(h.context.remoteRequests.size===0)h.context.applyHudPreferences(state.hudPreferences);};
  h.run('acceptRemoteState({session,state:inputState})');
  assert.deepEqual(sent,['nova'],'the presenting frame sends its choice to a new source');
  assert.deepEqual(applied,[],'an older source snapshot does not overwrite a pending choice');
});

test('source frame applies preference commands and publishes them',async()=>{
  const h=harness(),applied=[];h.context.applyHudPreferences=value=>applied.push(value.theme);
  h.context.currentHudPreferences=()=>({theme:'atlas',layout:'classic',group:'player',tab:'player',keepVisible:false,textScale:100,highContrast:false,reduceMotion:false});
  h.context.syncRemoteMediaOwner=()=>{};
  const value={theme:'nova',layout:'toolbar',group:'player',tab:'player',keepVisible:false,textScale:125,highContrast:false,reduceMotion:false};
  h.run('remoteSourceSession=session;remoteSourceOwner=owner;remoteSourceRevision=1');
  h.context.commandPayload={session,id:1,command:{name:'hud-preferences',value,owner,revision:1}};
  await h.run('executeRemoteCommand(commandPayload)');
  assert.deepEqual(applied,['nova']);
  assert.equal(h.posts.at(-1).payload.reply.ok,true);
});

test('a source frame still applies an accepted filter when its session closes before the next frame',()=>{
  const h=harness();let applied=0;h.context.applyVideoFiltersToElement=()=>{applied++;};
  h.run('remoteSourceSession=session;filterUpdateFrame=7;clearRemoteSession()');
  assert.deepEqual(h.cancelledFrames,[7]);assert.equal(h.run('filterUpdateFrame'),null);
  assert.equal(applied,1,'accepted value reaches the video');
  h.run('remoteSourceSession=session;clearRemoteSession()');
  assert.equal(applied,1,'no pending frame, nothing extra to apply');
});

test('a panel the user never moved, a hidden one and a missing one keep their place',()=>{
  const h=harness();const moved=()=>{const popup={style:{display:'block',setProperty(name){moves.push(name);}},getBoundingClientRect:()=>({width:100,height:50})},moves=[];return {popup,moves};};
  Object.assign(h.context,{EDGE_MARGIN:10,visibleViewport:()=>({width:1000,height:500})});
  const place=(popup,at)=>{h.context.popup=popup;h.context.at=at;h.run('hudPlacement=at;applyHudPlacement(popup)');};
  const untouched=moved();place(untouched.popup,null);assert.deepEqual(untouched.moves,[]);
  const hidden=moved();hidden.popup.style.display='none';place(hidden.popup,{x:.5,y:.5});assert.deepEqual(hidden.moves,[]);
  assert.doesNotThrow(()=>place(null,{x:.5,y:.5}));
  const shown=moved();place(shown.popup,{x:.5,y:.5});assert.deepEqual(shown.moves,['left','top','right','bottom']);
});
test('a frame counts as fullscreen when it is, or when the page around it is',()=>{
  const h=harness();for(const [around,own] of [[false,false],[true,false],[false,true],[true,true]]){
    h.context.isFullscreenMode=()=>own;h.run(`setRemoteAncestorFullscreen(${around})`);assert.equal(h.run('remoteFullscreen()'),around||own,`${around} ${own}`);
  }
});
