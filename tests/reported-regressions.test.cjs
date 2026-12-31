const {test}=require('node:test'),assert=require('node:assert/strict');
const {loadEngine}=require('./engine.cjs');
const boot=loadEngine('core/boot','core/page-messages'),libraries=loadEngine('players/libraries'),discovery=loadEngine('media/discovery'),puhu=loadEngine('players/puhu'),youtube=loadEngine('players/hls-youtube','players/libraries'),
  release=loadEngine('media/discovery','features/filters','frames/remote','quality/context','players/kick','ui/messages');

test('initial open continues iframe discovery when the local video has no metadata',()=>{
  const posts=[];let listener;
  const window={addEventListener(type,callback){if(type==='message')listener=callback;},postMessage:message=>posts.push(message)};window.parent=window;
  const {world:context}=boot.start({window,document:{addEventListener(){},getElementById:()=>({style:{},querySelector:()=>null})},frameProtocol:null,
    resetPopupToDefaultPosition(){},clampPopupToViewport(){},applyToolbarLayout(){},resetIdleTimer(){},startQualityWatch(){},
    renderDynamicQualityButtons(){},updateRealtimeResolutionBadge(){},showToast(){},EXTENSION_VERSION:'test',
    monitorVideoResolution(){},adoptMediaVolumeOutsideAds(){},clearFrameLossOffer(){},initAudioGraphForVideo(){},adLifecycle:{isActive:()=>false},
    video:{readyState:0},findVideoAndPlayer:()=>({video:context.video})});
  listener({source:window,data:{type:'PVC_OPEN_POPUP'}});assert.equal(posts.at(-1).type,'PVC_OPEN_IN_CHILD_FRAMES');
  context.video.readyState=4;listener({source:window,data:{type:'PVC_OPEN_POPUP'}});assert.equal(posts.at(-1).type,'PVC_HUD_OPENED');
});

test('YouTube-like classes, unrelated player APIs and unready elements never establish YouTube ownership',()=>{
  let candidate=null;
  const video={readyState:4},other={readyState:4};
  const {run}=libraries.start({video,window:{},document:{addEventListener(){},getElementById:()=>candidate,querySelector:()=>candidate}});
  const read=()=>run('findYouTubePlayer(video)');
  candidate={querySelector:()=>video};assert.equal(read(),null);
  candidate={getPlayerState:()=>1,getAvailableQualityLevels:()=>[],getVideoElement:()=>other};assert.equal(read(),null);
  candidate.getVideoElement=()=>video;assert.equal(read(),candidate);
  video.readyState=0;assert.equal(read(),null);
});

test('playing decoded video outranks a large unready preview',()=>{
  const {world:context,run}=discovery.start({document:{addEventListener(){}},window:{innerWidth:1920,innerHeight:1080}});
  const rect={top:0,left:0,bottom:500,right:900,width:900,height:500};
  context.preview={readyState:0,paused:true,muted:false,volume:1,clientWidth:1920,clientHeight:1080,getBoundingClientRect:()=>rect};
  context.playing={readyState:4,paused:false,muted:true,currentTime:5,volume:1,clientWidth:640,clientHeight:360,getBoundingClientRect:()=>rect};
  assert.equal(run('scoreVideoCandidate(playing)>scoreVideoCandidate(preview)'),true);
});

test('Puhu never fabricates a resolution from an SMIL URL or switches to a guessed CDN',()=>{
  let selected=null,applied=0;
  const levels=[{id:'declared',height:720}];
  const {world:context,run}=puhu.start({HOSTNAME:'puhutv.com',document:{querySelector:()=>null},
    findVideoJsPlayer:()=>selected,findLibraryPlayer:()=>null,
    getNativeQualityMenuOptions:()=>[],
    VideoJsAdapter:{getQualities:()=>levels,applyQuality:()=>{applied++;return true;}}});
  context.video={currentSrc:'https://media.invalid/1080p.smil'};
  assert.equal(run('PuhuTvAdapter.getQualities(video,null).length'),0);
  assert.equal(run('PuhuTvAdapter.applyQuality({height:1080},video,null)'),false);
  selected={};assert.equal(run('PuhuTvAdapter.getQualities(video,null)'),levels);
  assert.equal(run('PuhuTvAdapter.applyQuality({height:720},video,null)'),true);assert.equal(applied,1);
});

test('an old Video.js shell with no quality API does not hide the Hls.js levels underneath it',()=>{
  const calls=[],hlsLevels=[{id:'hls_0',index:0,height:1080}];let vjsLevels=[];
  const {world:context,run}=puhu.start({HOSTNAME:'puhutv.com',document:{querySelector:()=>null},
    findVideoJsPlayer:()=>({}),findLibraryPlayer:(_video,kind)=>kind==='hls'?{}:null,getNativeQualityMenuOptions:()=>[],
    VideoJsAdapter:{getQualities:()=>vjsLevels,applyQuality:()=>{calls.push('vjs');return true;}},
    HlsJsAdapter:{getQualities:()=>hlsLevels,applyQuality:()=>{calls.push('hls');return true;}},
    pick:hlsLevels[0],vjsPick:{id:'vjs_0',index:0,height:720},video:{}});
  assert.deepEqual(run('PuhuTvAdapter.getQualities(video,null).map(item=>item.id)'),['hls_0']);
  assert.equal(run('PuhuTvAdapter.applyQuality(pick,video,null)'),true);
  assert.deepEqual(calls,['hls'],'an Hls.js level is applied through Hls.js');
  // A Video.js list stays first when the shell has one.
  vjsLevels=[context.vjsPick];calls.length=0;
  assert.deepEqual(run('PuhuTvAdapter.getQualities(video,null).map(item=>item.id)'),['vjs_0']);
  assert.equal(run('PuhuTvAdapter.applyQuality(vjsPick,video,null)'),true);
  assert.deepEqual(calls,['vjs']);
});

test('removed media releases cached targets, filters, quality context and detached React handlers while HUD is closed',()=>{
  const removed={isConnected:false},live={isConnected:true},restored=[];
  const select={__nokVideos:[removed]};
  const {world:context,run}=release.start({mediaDiscoveryCache:{candidates:[{video:removed},{video:live}]},
    setQualityWaiting(){},clearTimeout(){},pendingTimeoutTimer:null,
    controlledVideo:removed,lastFilteredVideo:removed,GenericAdapter:{},
    document:{addEventListener(){},getElementById:()=>select},remoteSourceCandidates:[removed,live],remoteSourceQualities:[{}],
    cachedKickVolOwner:removed,cachedKickVolSetter:()=>{},cachedKickVolHook:{},
    cachedKickSpeedOwner:removed,cachedKickSpeedSetter:()=>{},cachedKickSpeedHook:{}});
  context.restoreVideoFilter=video=>restored.push(video);context.qualityControlState.context={video:removed};
  // The last three listen to 'pageMediaChanged' in this order (engine-events.test.cjs).
  run('releaseDetachedMediaState();releaseDetachedVideoFilter();releaseDetachedRemoteSource();releaseDetachedQualityContext()');
  for(const key of ['controlledVideo','lastFilteredVideo','cachedKickVolOwner','cachedKickSpeedOwner','cachedKickVolSetter','cachedKickSpeedSetter'])assert.equal(context[key],null,key);
  assert.equal(select.__nokVideos,null);assert.equal(context.qualityControlState.context,null);
  assert.deepEqual(restored,[removed]);assert.equal(context.mediaDiscoveryCache.candidates[0].video,live);
  assert.equal(context.remoteSourceCandidates.length,1);assert.equal(context.remoteSourceQualities.length,0);
});

test('YouTube volume goes through its player, also while the video loads; other players keep the video level',()=>{
  const video={readyState:0,volume:.47},calls=[];let level=100,muted=false,candidate=null;
  const {run}=youtube.start({video,window:{},document:{addEventListener(){},getElementById:()=>candidate,querySelector:()=>candidate}});
  assert.equal(run('YouTubeAdapter.readVolume(video)'),null);assert.equal(run('YouTubeAdapter.setVolume(30,video)'),false);
  candidate={getPlayerState:()=>1,getAvailableQualityLevels:()=>[],getVideoElement:()=>video,getVolume:()=>level,isMuted:()=>muted};
  assert.equal(run('YouTubeAdapter.setVolume(30,video)'),false,'a player without the setters is left to the video');
  Object.assign(candidate,{setVolume(value){level=value;calls.push(value);},mute(){muted=true;},unMute(){muted=false;}});
  assert.equal(run('YouTubeAdapter.setVolume(30,video)'),true);assert.equal(run('YouTubeAdapter.readVolume(video)'),30);
  run('YouTubeAdapter.setVolume(0,video)');assert.equal(run('YouTubeAdapter.readVolume(video)'),0);assert.equal(level,30,'mute keeps the level for the site\'s own unmute');
  run('YouTubeAdapter.setVolume(250,video)');assert.equal(run('YouTubeAdapter.readVolume(video)'),100);assert.deepEqual(calls,[30,100]);
  candidate.setVolume=()=>{throw Error('not ready');};assert.equal(run('YouTubeAdapter.setVolume(40,video)'),false);
});
