const {test} = require('node:test'), assert = require('node:assert/strict');
const engine = require('./engine.cjs').loadEngine('players/libraries','players/kick');
function harness() {
  const video={closest:()=>null}, window={}, applied=[];
  const levels=[{name:'source',height:1080,bitrate:5000000},{name:'low',height:480,bitrate:600000}];
  const ivs={getHTMLVideoElement:()=>video,getQualities:()=>levels.map(item=>({...item})),setQuality:q=>applied.push(q)};
  const h=engine.start({video,window,ivs,HOSTNAME:'kick.com',document:{querySelector:()=>null,addEventListener(){}},applied});
  return {video,window,ivs,levels,applied,run:h.run};
}
test('Kick does not invent qualities or borrow an unbound global IVS instance',()=>{
  const h=harness(); h.window.player={getHTMLVideoElement:()=>({}),getQualities:()=>h.levels};
  assert.equal(h.run('KickAdapter.getQualities(video).length'),0);
  h.run('globalCapturedIvsPlayer=window.player'); assert.equal(h.run('KickAdapter.findIvsPlayer(video)'),null);
});
test('Kick keys real qualities by their values and applies the right rendition after SDK wrapper recreation/reordering',()=>{
  const h=harness(); h.video.__ivsPlayer=h.ivs;
  h.run('choices=KickAdapter.getQualities(video)');
  h.levels.reverse();
  assert.equal(h.run('KickAdapter.applyQuality(choices.find(item=>item.height===480),video)'),true);
  assert.equal(h.applied[0].height,480);
  assert.equal(h.run('choices.find(item=>item.height===480).id === KickAdapter.getQualities(video).find(item=>item.height===480).id'),true);
  h.levels.splice(0,1); assert.equal(h.run('KickAdapter.applyQuality(choices.find(item=>item.height===480),video)'),false);
});
test('a previously bound IVS player cannot be reused after attaching to another video',()=>{
  const h=harness(); h.video.__ivsPlayer=h.ivs;
  assert.equal(h.run('KickAdapter.getQualities(video).length'),2);
  h.ivs.getHTMLVideoElement=()=>({}); assert.equal(h.run('KickAdapter.getQualities(video).length'),0);
});
test('the page may keep the bound IVS player under any of its known names',()=>{
  for(const place of [h=>{h.video.__ivsPlayer=h.ivs;},h=>{h.video._ivsPlayer=h.ivs;},h=>{h.window.ivsPlayer=h.ivs;},h=>{h.window.__ivsPlayer=h.ivs;},h=>{h.window.player=h.ivs;},h=>{h.video.parentElement={__ivsPlayer:h.ivs};}]){
    const h=harness();place(h);assert.equal(h.run('KickAdapter.findIvsPlayer(video)'),h.ivs,String(place));
  }
});
