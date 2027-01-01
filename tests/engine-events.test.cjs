// Engine events (src/engine/core/events.js) and the one table that says who listens (src/engine/core/event-listeners.js).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {engineParts}=require('../scripts/build-engine.cjs'),{loadEngine}=require('./engine.cjs');
const parts=engineParts(path.resolve(__dirname,'..'));
const events=loadEngine('core/events'),table=loadEngine('core/events','core/event-listeners');

const bus=()=>events.start();
// The real table with every refresh function replaced by a recorder.
function wired(state={}) {
  const calls=[],record=name=>(...details)=>{calls.push(details.length&&details[0]!==undefined?[name,details[0]]:name);};
  const names=['updateLoopControls','publishRemoteSourceState','updateSourceControls','publishSourcesSoon','updateCollapsedSummaryBar','renderRemoteLoop','scheduleToolbarSync','applyToolbarLayout','redrawSubtitleLine',
    'syncRemoteFullscreen','releaseDetachedVideoFilter','releaseDetachedRemoteSource','releaseDetachedQualityContext','retryPendingRemoteSource','invalidateQualityVideo','renderDynamicQualityButtons','renderRemoteHud','renderRemoteQualities','renderRemoteTargets',
    'updateMediaTrackControls','redrawMediaTrackControls','placeToastUnderToolbar','showToast','releaseDetachedAudioSources','syncToolbar','dropLoopDrag','updateRealtimeResolutionBadge','setToolbarGroup','showPanelTab','syncSiteLayer'];
  const {world,run}=table.start({...Object.fromEntries(names.map(name=>[name,record(name)])),remoteSourceSession:null,toolbarShown:false,adLifecycle:{levelRequested:record('levelRequested')},sharedControlsOpen:()=>false,findVideoAndPlayer:()=>({video:'selected'}),...state});
  return (name,detail)=>{calls.length=0;world.detail=detail;run(`announceEvent('${name}', detail)`);return [...calls];};
}

test('every announced event is known, and every known event has an announcer and a listener',()=>{
  const known=bus().run('[...engineListeners.keys()]'),used=call=>new Set(parts.flatMap(item=>[...item.text.matchAll(new RegExp(`\\b${call}\\((?:'(\\w+)'|([^)]*))`,'g'))].filter(()=>item.name!=='src/engine/core/events.js').map(match=>{
    assert.ok(match[1],`${item.name}: ${match[0]} needs the event name as plain text`);return match[1];})));
  assert.deepEqual([...used('announceEvent')].sort(),[...known].sort());
  assert.deepEqual([...used('onEngineEvent')].sort(),[...known].sort());
});
test('listeners run at once, in order, with the detail; a mistyped name and a failing listener are not hidden',()=>{
  const {world,run}=bus();world.calls=[];
  run("onEngineEvent('loopChanged', value => calls.push(['first', value]), value => calls.push(['second', value])); onEngineEvent('loopChanged', () => { throw new Error('broken'); }); ");
  assert.throws(()=>run("announceEvent('loopChanged', 7)"),/broken/);
  assert.deepEqual(world.calls.map(item=>[...item]),[['first',7],['second',7]]);
  assert.throws(()=>run("announceEvent('loopChnaged')"),/Unknown engine event: loopChnaged/);
  assert.throws(()=>run("onEngineEvent('loopChnaged', () => {})"),/Unknown engine event: loopChnaged/);
});
test('a page without a frame session publishes nothing; a frame with one publishes once',()=>{
  const page=wired(),frame=wired({remoteSourceSession:'session'});
  assert.deepEqual(page('frameStateChanged'),[]);assert.deepEqual(frame('frameStateChanged'),['publishRemoteSourceState']);
  assert.deepEqual(page('loopChanged'),['updateLoopControls']);assert.deepEqual(frame('loopChanged'),['updateLoopControls','publishRemoteSourceState']);
  assert.deepEqual(page('sourcesChanged'),['updateSourceControls','publishSourcesSoon'],'publishSourcesSoon checks the session itself');
});
test('the watch refreshes the toolbar lists only while they are open',()=>{
  assert.deepEqual(wired()('mediaWatchTick'),['syncSiteLayer','updateLoopControls','updateSourceControls'],'Easy-read shows both');
  assert.deepEqual(wired({toolbarShown:true})('mediaWatchTick'),['syncSiteLayer']);
  assert.deepEqual(wired({toolbarShown:true,sharedControlsOpen:name=>name==='sources'})('mediaWatchTick'),['syncSiteLayer','updateSourceControls']);
});
test('order and detail of the other listeners',()=>{
  const fire=wired();
  assert.deepEqual(fire('playbackChanged'),['updateCollapsedSummaryBar']);
  assert.deepEqual(fire('remoteStateShown','state')[0],['renderRemoteLoop','state']);assert.equal(fire('remoteStateShown','state').length,2);
  for(const name of ['hotkeysChanged','subtitleDriftChanged'])assert.deepEqual(fire(name),['scheduleToolbarSync']);
  for(const [name,view] of [['remoteSourceOpened','syncRemoteFullscreen'],['mediaTracksStale','updateMediaTrackControls'],['mediaTrackChosen','redrawMediaTrackControls'],['remoteViewStale','renderRemoteHud'],['remoteQualitiesStale','renderRemoteQualities'],['remoteTargetsStale','renderRemoteTargets'],['toolbarStale','syncToolbar'],['sharedControlsMoved','dropLoopDrag'],['qualityChosen','updateRealtimeResolutionBadge']])assert.deepEqual(fire(name),[view]);
  assert.deepEqual(fire('volumeRequested','request'),[['levelRequested','request']],'an ad stays silent when the level changes');
  assert.deepEqual(fire('toastCreated','toast'),[['placeToastUnderToolbar','toast']]);
  assert.deepEqual(fire('remoteCommandFailed','text'),[['showToast','text']]);
  assert.deepEqual(fire('layoutChanged'),['applyToolbarLayout']);
  assert.deepEqual(wired({toolbarGroup:'settings'})('toolbarGroupReceived'),[['setToolbarGroup','settings']]);assert.deepEqual(fire('panelTabReceived'),['showPanelTab']);
  assert.deepEqual(fire('fullscreenChanged'),['redrawSubtitleLine']);
  assert.deepEqual(wired({remoteSourceSession:'session'})('fullscreenChanged'),['redrawSubtitleLine','syncRemoteFullscreen'],'the line is drawn before the frame publishes');
  assert.deepEqual(fire('pageMediaChanged'),['releaseDetachedAudioSources','releaseDetachedVideoFilter','releaseDetachedRemoteSource','releaseDetachedQualityContext','retryPendingRemoteSource'],'the frame reads the old quality context before it is reset');
  assert.deepEqual(fire('hlsSourceLoading','video'),[['invalidateQualityVideo','video']]);
  assert.deepEqual(fire('hlsLevelsChanged','selected'),['renderDynamicQualityButtons']);assert.deepEqual(fire('hlsLevelsChanged','another'),[],'a video that is not selected refreshes nothing');
});
