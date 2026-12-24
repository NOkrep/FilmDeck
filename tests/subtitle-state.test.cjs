// The one owner of the subtitle values (src/engine/subtitles/state.js). An imported value cannot be written, so nobody else changes them.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const engine = require('./engine.cjs').loadEngine('subtitles/state');

function harness() {
  const {run} = engine.start();
  const read = () => JSON.parse(run(`JSON.stringify({cues:customSubtitleCues.length,offset:subtitleOffsetMs,drift:subtitleDrift,
    point:subtitleSyncPoint,visible:subtitleOverlayEnabled,load:subtitleLoadStatus,render:subtitleRenderStatus})`));
  return {run,read};
}

test('before any file: no lines, no shift, and the switch stands on',()=>{
  assert.deepEqual(harness().read(),{cues:0,offset:0,drift:null,point:null,visible:true,load:'not-loaded',render:'not-loaded'});
});
test('a loaded file is shown and starts without the shift, drift or sync point of the file before it',()=>{
  const h=harness();
  h.run("setSubtitleVisible(false); setSubtitleTiming({ offset: 900, drift: { rate: 4, anchor: 60 }, syncPoint: { time: 5, offset: 900 } })");
  h.run("loadSubtitleCues([{ start: 1, end: 2, text: 'a' }, { start: 3, end: 4, text: 'b' }])");
  assert.deepEqual(h.read(),{cues:2,offset:0,drift:null,point:null,visible:true,load:'loaded',render:'not-loaded'});
});
test('a file that cannot be used leaves the earlier lines, shift and visibility alone',()=>{
  const h=harness();h.run("loadSubtitleCues([{ start: 1, end: 2, text: 'a' }]); setSubtitleTiming({ offset: 250 }); setSubtitleVisible(false)");
  for(const status of ['empty','read-error']){
    h.run(`failSubtitleLoad('${status}')`);
    assert.deepEqual(h.read(),{cues:1,offset:250,drift:null,point:null,visible:false,load:status,render:'not-loaded'});
  }
});
test('a timing change touches only the values it names, and null is a value',()=>{
  const h=harness();h.run('setSubtitleTiming({ offset: 100, drift: { rate: 4, anchor: 60 }, syncPoint: { time: 5, offset: 100 } })');
  h.run('setSubtitleTiming({ offset: 200 })');assert.deepEqual([h.read().offset,h.read().drift.rate,h.read().point.time],[200,4,5]);
  h.run('setSubtitleTiming({ syncPoint: null })');assert.deepEqual([h.read().offset,h.read().drift.rate,h.read().point],[200,4,null]);
  h.run('setSubtitleTiming({ offset: 300, drift: null })');assert.deepEqual([h.read().offset,h.read().drift],[300,null]);
});
