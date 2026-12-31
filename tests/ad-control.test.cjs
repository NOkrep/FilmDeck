const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine, partText } = require('./engine.cjs');
const ads = loadEngine('features/ads', 'players/videojs', 'players/libraries'), watch = loadEngine('features/page-watch', 'features/ads');
function harness(players = {}, world = {}) {
  const logs = [], calls = [];
  const video = { isConnected: true, ended: false, playbackRate: 2, defaultPlaybackRate: 2, muted: false, volume: .35, currentSrc: 'content', srcObject: null };
  const h = ads.start({ window: { addEventListener() {} }, document: { addEventListener() {} }, video, logs, calls, trtRateGuards: new WeakMap(),
    findVideoAndPlayer: () => ({ video, player: null }), KickAdapter: { findIvsPlayer: () => null },
    getNativeQualityMenuOptions: () => [], ...world });
  Object.assign(h.world, { findLibraryPlayer: () => null, findVideoJsPlayer: () => null, findYouTubeOwner: () => null }, players);
  h.run(`controller = createAdLifecycle({capture: captureAdControls, log: e => logs.push(e), panelAfterAd: () => calls.push('reset')});`);
  return { video, context: h.world, logs, calls, run: h.run };
}
test('ad lifecycle requests 16x and mute, then restores 1x and the original volume/mute once', () => {
  const h = harness();
  h.run('controller.tick({video, player:null}, false)'); assert.equal(h.video.playbackRate, 2);
  h.run('controller.tick({video, player:null}, true)'); assert.equal(h.video.playbackRate, 16); assert.equal(h.video.muted, true);
  h.video.volume = 0; h.run('controller.tick({video, player:null}, true)');
  h.run('controller.tick({video, player:null}, false)');
  assert.equal(h.video.playbackRate, 1); assert.equal(h.video.defaultPlaybackRate, 1);
  assert.equal(h.video.volume, .35); assert.equal(h.video.muted, false);
  h.run('controller.stop()'); assert.deepEqual(h.logs, ['AD_CONTROL_STARTED', 'AD_CONTROL_ENDED']);
});
test('a level the player itself chose during the ad is kept; only a mute-by-zero is undone', () => {
  const h = harness();
  h.run('controller.tick({video, player:null}, true)');
  h.video.volume = .47; // YouTube sets a per-content level when the content starts.
  h.run('controller.tick({video, player:null}, false)');
  assert.equal(h.video.volume, .47); assert.equal(h.video.muted, false);
});
test('prior mute survives completion and a rejected 16x setter does not prevent muting', () => {
  const h = harness(); h.video.muted = true;
  h.run('controller.tick({video, player:null}, true); controller.stop()'); assert.equal(h.video.muted, true);
  h.video.muted = false;
  Object.defineProperty(h.video, 'playbackRate', { configurable: true, get: () => 1, set() { throw new Error('unsupported'); } });
  h.run('controller.tick({video, player:null}, true)'); assert.equal(h.video.muted, true);
  h.run('controller.stop()'); assert.equal(h.video.muted, false);
});
// A video that reports a sound change the way a browser does, once per change.
function audible(h) {
  const listeners = new Set(); let muted = false, changes = 0;
  Object.defineProperty(h.video, 'muted', { configurable: true, get: () => muted, set(value) { if (value !== muted) { muted = value; changes++; } } });
  h.video.addEventListener = (type, listener) => { if (type === 'volumechange') listeners.add(listener); };
  h.video.removeEventListener = (type, listener) => listeners.delete(listener);
  return { listeners, changes: () => changes, notify: () => { for (const listener of [...listeners]) listener(); } };
}
test('a volume request during the ad stays silent at once and its level or mute holds after the ad', () => {
  for (const [before, percent, after] of [[false, 40, false], [false, 0, true], [true, 40, false]]) {
    const h = harness(); h.video.muted = before;
    h.run('controller.tick({video, player:null}, true)');
    h.video.muted = percent === 0; h.video.volume = percent / 100; // What setAudioVolume writes just before it says so.
    h.run('controller.levelRequested(request)', h.context.request = { video: h.video, percent });
    assert.equal(h.video.muted, true, 'silent in the same step, not at the next tick');
    h.run('controller.tick({video, player:null}, false)');
    assert.deepEqual([h.video.muted, h.video.volume], [after, percent ? .4 : .35], `${before} -> ${percent}`);
  }
  const h = harness(); h.context.request = { video: h.video, percent: 40 };
  h.run('controller.levelRequested(request)'); assert.equal(h.video.muted, false, 'without an ad nothing is muted');
});
test('sound that the player itself turns on during the ad is muted at once, without an endless exchange', () => {
  const h = harness(), sound = audible(h);
  h.run('controller.tick({video, player:null}, true)');
  h.video.muted = false; sound.notify(); assert.equal(h.video.muted, true, 'the next ad of a break starts silent');
  const before = sound.changes();
  for (let i = 0; i < 200; i++) { h.video.muted = false; sound.notify(); }
  assert.ok(sound.changes() - before < 230, 'a site that keeps unmuting is answered only by the 750 ms watch after a few times');
  h.run('controller.tick({video, player:null}, true)'); assert.equal(h.video.muted, true);
  h.run('controller.tick({video, player:null}, false)'); assert.equal(h.video.muted, false);
  assert.equal(sound.listeners.size, 0, 'nothing listens after the ad');
});
test('YouTube: the player\'s own mute, changed during the ad, decides after it', () => {
  let own = false;
  const h = harness({ findYouTubeOwner: () => ({ isMuted: () => own }) });
  h.run('controller.tick({video, player:null}, true)'); own = true;
  h.run('controller.tick({video, player:null}, false)'); assert.equal(h.video.muted, true);
  h.run('controller.tick({video, player:null}, true)'); own = false;
  h.run('controller.tick({video, player:null}, false)'); assert.equal(h.video.muted, false);
});
test('replacement/detachment never applies captured SDK state to another video', () => {
  const h = harness();
  h.run(`const c = createAdLifecycle({ capture: () => ({setRate: n => calls.push(n), restoreQuality: () => calls.push('quality')}), panelAfterAd(){}, log(){} });
    c.tick({video,player:null},true); c.tick({video:{isConnected:true,ended:false,playbackRate:2,muted:false},player:null},false)`);
  assert.deepEqual(h.calls, [16]); assert.equal(h.video.playbackRate, 1); assert.equal(h.video.muted, false);
});
test('HLS lowest declared level and previous automatic/manual mode restore only on the same source and inventory', () => {
  const levels = [{height:1080}, {height:480}, {height:720}];
  const hls = {levels, manualLevel:-1, currentLevel:0};
  const h = harness({ findLibraryPlayer: () => hls });
  h.run('controller.tick({video,player:null},true)'); assert.equal(hls.currentLevel, 1);
  h.run('controller.stop()'); assert.equal(hls.currentLevel, -1);
  hls.manualLevel = 2; h.run('controller.tick({video,player:null},true); controller.stop()'); assert.equal(hls.currentLevel, 2);
  h.run('controller.tick({video,player:null},true)'); h.video.currentSrc = 'another-content';
  h.run('controller.stop()'); assert.equal(hls.currentLevel, 1);
  h.video.currentSrc = 'content'; h.run('controller.tick({video,player:null},true)');
  hls.levels = levels.map(level => ({...level})); h.run('controller.stop()'); assert.equal(hls.currentLevel, 1);
});
test('IVS restores ABR or exact prior quality; a shared or unknown instance never receives commands', () => {
  const levels = [{name:'high',height:1080,bitrate:5000000}, {name:'low',height:360,bitrate:500000}, {name:'mid',height:720,bitrate:2000000}], calls = [];
  const ivs = {getQualities: () => levels, getQuality: () => levels[2], isAutoQualityMode: () => true,
    setQuality: q => calls.push(q.height), setAutoQualityMode: flag => calls.push(flag), setPlaybackRate: rate => calls.push(rate), setMuted: flag => calls.push(flag)};
  const h = harness({isIvsBoundToVideo: () => true}, {KickAdapter:{findIvsPlayer:()=>ivs}});
  h.run('controller.tick({video,player:null},true); controller.stop()');
  assert.deepEqual(calls, [360,16,true,1,false,true]);
  calls.length = 0; ivs.isAutoQualityMode = () => false;
  h.run('controller.tick({video,player:null},true); controller.stop()'); assert.equal(calls.at(-1),720);
  calls.length = 0; h.context.isIvsBoundToVideo = () => false;
  h.run('controller.tick({video,player:null},true); controller.stop()'); assert.deepEqual(calls, []);
});
test('an ad marker must be visible, unambiguous and inside the selected single-video player', () => {
  const h = harness({}, {HOSTNAME:'kick.com', getComputedStyle: node => node.style});
  const marker = {isConnected:true,style:{display:'block',visibility:'visible',opacity:'1'},getBoundingClientRect:()=>({width:20,height:20})};
  const root = {...marker, querySelectorAll: selector => selector === 'video' ? [h.video] : [marker], contains: () => true, matches: () => false};
  h.video.closest = () => root;
  assert.equal(h.run('hasSelectedAdMarker(video)'), true);
  marker.style.display = 'none'; assert.equal(h.run('hasSelectedAdMarker(video)'), false);
  marker.style.display = 'block'; root.querySelectorAll = selector => selector === 'video' ? [h.video, {}] : [marker];
  assert.equal(h.run('hasSelectedAdMarker(video)'), false);
  h.video.closest = () => null; assert.equal(h.run('hasSelectedAdMarker(video)'), false);
});
test('ended media restores native values without starting another ad lifecycle', () => {
  const h = harness(); h.run('controller.tick({video,player:null},true)'); h.video.ended = true;
  h.run('controller.tick({video,player:null},true)'); assert.equal(h.video.playbackRate,1); assert.equal(h.video.muted,false);
  assert.equal(h.run('controller.isActive(video)'),false);
});

test('the current Kick injected player root still requires one owned video and a visible supported ad badge',()=>{
  const h=harness({}, {HOSTNAME:'kick.com',getComputedStyle:node=>node.style});
  const marker={isConnected:true,style:{display:'block',visibility:'visible',opacity:'1'},getBoundingClientRect:()=>({width:20,height:20})};
  const root={...marker,querySelectorAll:selector=>selector==='video'?[h.video]:[marker],contains:node=>node===h.video,matches:()=>false};
  h.video.closest=selector=>selector.split(',').map(s=>s.trim()).includes('#injected-channel-player')?root:null;
  assert.equal(h.run('hasSelectedAdMarker(video)'),true);
  marker.style.visibility='hidden';assert.equal(h.run('hasSelectedAdMarker(video)'),false);
  marker.style.visibility='visible';root.querySelectorAll=selector=>selector==='video'?[h.video,{}]:[marker];
  assert.equal(h.run('hasSelectedAdMarker(video)'),false);
  root.querySelectorAll=selector=>selector==='video'?[h.video]:[marker];h.context.HOSTNAME='other.invalid';
  assert.equal(h.run('hasSelectedAdMarker(video)'),false);
});
test('Video.js enabled flags restore exactly; VHS wrapper objects may be recreated with stable IDs', () => {
  const levels = [{height:1080,enabled:true}, {height:480,enabled:true}, {height:720,enabled:false}];
  const vjs = {qualityLevels:()=>levels};
  const h = harness({findVideoJsPlayer:()=>vjs});
  h.run('controller.tick({video,player:null},true)'); assert.deepEqual(levels.map(item=>item.enabled),[false,true,false]);
  h.run('controller.stop()'); assert.deepEqual(levels.map(item=>item.enabled),[true,true,false]);
  const flags = [true,true,false];
  vjs.qualityLevels = () => [];
  vjs.tech_ = {vhs:{representations:()=>levels.map((level,index)=>({id:String(index),height:level.height,
    enabled(value){if (value !== undefined) flags[index]=value; return flags[index];}}))}};
  h.run('controller.tick({video,player:null},true)'); assert.deepEqual(flags,[false,true,false]);
  h.run('controller.stop()'); assert.deepEqual(flags,[true,true,false]);
});
test('SDK setter failure cannot prevent native muting or rate changes; ad controls create no audio graph', () => {
  const h=harness();
  h.run(`const fail = () => { throw new Error('SDK failed'); };
    const c = createAdLifecycle({capture:()=>({setRate:fail,setMuted:fail}),panelAfterAd(){},log(){}});
    c.tick({video,player:null},true)`);
  assert.equal(h.video.playbackRate,16); assert.equal(h.video.muted,true);
  assert.equal(partText('features/ads').includes('initAudioGraph'),false);
});
test('Video.js ad restoration enables saved choices before disabling the temporary lowest choice',()=>{
  const enabled=[true,false],levels=enabled.map((_,index)=>{
    const level={height:[1080,480][index]};
    Object.defineProperty(level,'enabled',{get:()=>enabled[index],set:value=>{enabled[index]=value;assert.ok(enabled.some(Boolean));}});return level;
  });
  const h=harness({findVideoJsPlayer:()=>({qualityLevels:()=>levels})});
  h.run('controller.tick({video,player:null},true)');assert.deepEqual(enabled,[false,true]);
  h.run('controller.stop()');assert.deepEqual(enabled,[true,false]);
});
test('the ad watch runs only after the page is armed, once, and keeps running without a video', () => {
  const timers = [], ticks = [], events = [], counts = { monitor: 0 };
  let pagehide = null;
  const { world: context, run } = watch.start({ remotePresentation: null, selection: { video: null, player: null },
    setTimeout: fn => timers.push(fn), loopEngine: { check: (video, player, marked) => ticks.push(marked) }, sourceMeter: { check() {} }, announceEvent: name => events.push(name),
    trtRateGuards: new WeakMap(), KickAdapter: { findIvsPlayer: () => null }, findLibraryPlayer: () => null, findVideoJsPlayer: () => null, getNativeQualityMenuOptions: () => [],
    document: { getElementById: () => null }, addDiagnosticLog() {}, setTargetPlaybackRate() {}, setUiText() {}, adoptMediaVolume() {}, updateCollapsedSummaryBar() {},
    checkFrameLoss() {}, frameLossPanelOpen: () => false, customSubtitleCues: [],
    findVideoAndPlayer: () => context.selection,
    monitorVideoResolution: () => counts.monitor++,
    window: { addEventListener: (type, fn) => { if (type === 'pagehide') pagehide = fn; } } });
  context.hasSelectedAdMarker = video => !!video;
  assert.deepEqual([timers.length, counts.monitor], [0, 0], 'loading the engine starts nothing');

  run('armPage(); armPage();');
  assert.deepEqual([timers.length, counts.monitor], [1, 0], 'arming twice starts one watch; no video yet');
  timers.shift()();
  assert.deepEqual(ticks, [false]); assert.equal(timers.length, 1, 'a missing video does not end the watch');
  const video = { isConnected: true, ended: false, playbackRate: 1, defaultPlaybackRate: 1, muted: false, volume: .5, currentSrc: 'content', srcObject: null };
  context.selection = { video, player: null };
  timers.shift()();
  assert.deepEqual(ticks, [false, true]); assert.equal(timers.length, 1, 'a video that arrives later is seen');
  assert.deepEqual([video.playbackRate, video.muted], [16, true]);

  context.remotePresentation = {};
  timers.shift()();
  assert.deepEqual(ticks, [false, true]); assert.equal(timers.length, 1, 'a presenting frame leaves the media to its owner and keeps its timer');
  assert.deepEqual(events, ['mediaWatchTick', 'mediaWatchTick'], 'one announcement for each checked tick, none from a presenting frame');

  pagehide();
  assert.deepEqual([video.playbackRate, video.muted, video.volume], [1, false, .5]); assert.equal(timers.length, 1, 'leaving undoes the ad state; a restored page keeps its watch');
});
