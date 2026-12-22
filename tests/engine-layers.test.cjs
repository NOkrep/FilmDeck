// The two rules of src/engine (scripts/check-engine-layers.cjs): a part uses its own floor and the floors below it,
// and a shared value is changed only by the part that declares it.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {engineParts} = require('../scripts/build-engine.cjs');
const {checkEngineLayers,codeOnly,engineLinks,readLayers,sharedNames} = require('../scripts/check-engine-layers.cjs');
const root = path.resolve(__dirname,'..');

// The real engine with text added to one part or with another floor list; nothing is written to disk.
function check({part,text,change=()=>{}}) {
  const layers=readLayers(root),parts=engineParts(root).map(item=>item.name===`src/engine/${part}.js`?{...item,text:item.text+text}:item);
  change(layers);return checkEngineLayers(root,{parts,layers});
}

test('the engine keeps both rules and the lists of older exceptions only get shorter',()=>{
  const result=checkEngineLayers(root);
  // Measured on v0.8.13.3; v0.8.13.1 had 58 upward links with 125 names. Lower these numbers when a step removes links; never raise them.
  assert.ok(result.upwardLinks<=48,`${result.upwardLinks} upward links`);assert.ok(result.upwardNames<=95,`${result.upwardNames} upward names`);
  assert.ok(result.outsideWrites<=37,`${result.outsideWrites} outside writes`);
});
test('a new upward link is reported with its place, also between parts that already have one',()=>{
  const add=text=>()=>check({part:'media/audio',text:`  function deliberate() { return ${text}; }\n`});
  assert.throws(add('scheduleToolbarSync()'),/src\/engine\/media\/audio\.js:\d+ \(floor 3\) uses scheduleToolbarSync from toolbar\/layout \(floor 6\)/);
  assert.throws(add('hudCollapsed'),/media\/audio\.js:\d+ .* uses hudCollapsed from frames\/remote/);
});
test('links downwards and on the same floor are free',()=>{
  assert.doesNotThrow(()=>check({part:'toolbar/loop',text:'  function deliberate() { return [findVideoAndPlayer, showErrorModal]; }\n'}));
});
test('a removed upward link must leave the list, and a new part needs a floor',()=>{
  assert.throws(()=>check({change:value=>{value.upwardLinks['media/audio > toolbar/layout']=['scheduleToolbarSync'];}}),/entries of upwardLinks are gone[^]*media\/audio > toolbar\/layout: scheduleToolbarSync/);
  assert.throws(()=>check({change:value=>{value.floors=value.floors.filter(floor=>!floor.parts.includes('media/*'));}}),/media\/drm has no floor/);
});
test('a value changed outside its own part is reported, reading it is free, and a removed entry must leave the list',()=>{
  const add=text=>()=>check({part:'toolbar/loop',text:`  function deliberate() { ${text} }\n`});
  assert.throws(add('subtitleOffsetMs = 250;'),/toolbar\/loop\.js:\d+ changes subtitleOffsetMs, which belongs to subtitles\/state/);
  assert.doesNotThrow(add('return subtitleOffsetMs === 250;'));assert.doesNotThrow(add('setSubtitleTiming({ offset: 250 });'));
  assert.throws(()=>check({change:value=>{value.outsideWrites['toolbar/loop > subtitles/state']=['subtitleDrift'];}}),/entries of outsideWrites are gone[^]*subtitles\/state: subtitleDrift/);
});
test('the same shared name in two parts is refused: the second would silently replace the first',()=>{
  assert.throws(()=>check({part:'features/loop',text:'  function findVideoAndPlayer() {}\n'}),/findVideoAndPlayer is declared in both media\/discovery and features\/loop/);
});
test('the reader tells code from text',()=>{
  const uses=text=>engineLinks([{name:'src/engine/a.js',text:'  const target = 1, other = [2, 3], last = () => { return 4, 5; };\n'},{name:'src/engine/b.js',text}]).map(link=>`${link.name}:${link.line}`);
  for(const text of ['// target','/* target\n target */','"target"',"'it\\'s target'",'/[/]target/g','`target`','x.target','x?.target','({target: 1})','({a: 1, target: 2})'])assert.deepEqual(uses(`f(1);${text.startsWith('//')?'':' x = '}${text}\n`),[],text);
  for(const text of ['target()','[...target]','a ? target : b','`a ${ {b: target}.b } c`','({a: target})','({target})','4 / target / 2','x[target]'])assert.deepEqual(uses(`/* one\ntwo */ x = ${text};\n`),['target:2'],text);
  const writes=text=>engineLinks([{name:'src/engine/a.js',text:'  let target = 1;\n'},{name:'src/engine/b.js',text:`  x(${text});\n`}]).filter(link=>link.writes).length;
  for(const text of ['target = 2','target += 2','target ??= 2','target ||= 2','target <<= 2','target++','--target','target\n = 2'])assert.equal(writes(text),1,text);
  for(const text of ['target == 2','target === 2','target => 2','target >= 2','target <= 2','target != 2','x = target','target + 2','target - -2'])assert.equal(writes(text),0,text);
  assert.deepEqual(sharedNames('  const target = 1, other = [2, 3], last = () => { return 4, 5; };\n    const inner = 1;\n  async function run() {}\n  class Box {}\n','a').sort(),['Box','last','other','run','target']);
  assert.throws(()=>sharedNames('  const {a} = b;\n','a.js'),/a\.js:1 declares shared names by destructuring/);
  assert.throws(()=>codeOnly("x = 'open\n",'a.js'),/a\.js:1 could not be read/);
});
