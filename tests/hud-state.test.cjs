const {test}=require('node:test'),assert=require('node:assert/strict');
const {state}=require('./frame-fixtures.cjs');
const {loadEngine}=require('./engine.cjs');
const engine=loadEngine('frames/panel','media/audio','media/speed','quality/watch','subtitles/state');
function element(){const classes=new Set(),attributes={};return {style:{},classes,attributes,
  classList:{toggle(name,on){on?classes.add(name):classes.delete(name);},contains:name=>classes.has(name)},
  setAttribute(name,value){attributes[name]=value;}};}

test('remote audio snapshots update selected buttons and accessibility state in both directions',()=>{
  const elements=Object.fromEntries(['pvc-controller-popup','pvc-audio-stereo-btn','pvc-audio-mono-btn','pvc-hdr-audio-badge'].map(id=>[id,element()]));
  const target={tagName:'BODY',appendChild(){}};elements['pvc-controller-popup'].parentElement=target;
  const {world:context,run}=engine.start({applyHudPreferences(){},forceAdapter(){},announceEvent(name,detail){assert.equal(name,'remoteStateShown');assert.equal(detail,context.remotePresentation);},document:{getElementById:id=>elements[id]||null},remotePresentation:state({audioMode:'mono'}),
    remoteRequests:new Map(),getActiveContainer:()=>target,setUiText(el,text){if(el)el.textContent=text;},setUiWaiting(){},
    syncRemoteFilters(){},subtitleAppearance:{},updateFilterUiBadges(){},
    updateSubtitleAppearanceControls(){},renderRemoteQualities(){},renderRemoteTargets(){},
    setHudCollapsed(){},setNoVideoAlertVisible(){},renderFrameLossNotice(){},updateSubtitleExplanation(){},updateSubtitleDriftControls(){},updateMediaTrackControls(){},subtitleOffsetText(value){return (value>0?'+':'')+value+'ms';},setUiTipStop(){},adapterTip(){return null;},updatePipButtonsState(){}});
  for(const mode of ['mono','stereo']){
    context.remotePresentation.audioMode=mode;run('renderRemoteHud()');
    for(const value of ['stereo','mono']){
      const button=elements[`pvc-audio-${value}-btn`];
      assert.equal(button.classes.has('pvc-audio-active'),mode===value,`${mode}: ${value} selection`);
      assert.equal(button.attributes['aria-pressed'],String(mode===value));
    }
  }
});
