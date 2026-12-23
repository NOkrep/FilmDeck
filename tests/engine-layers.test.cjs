// How the parts of src/engine may use each other (scripts/check-engine-layers.cjs): imports go to the same floor or down,
// and every name is declared, imported or known to belong to the browser.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {engineParts} = require('../scripts/build-engine.cjs');
const {checkEngineLayers,readLayers,readPart} = require('../scripts/check-engine-layers.cjs');
const root = path.resolve(__dirname,'..');

// The real engine with text added to one part or with another floor list; nothing is written to disk.
function check({part,text,change=()=>{}}) {
  const layers=readLayers(root),parts=engineParts(root).map(item=>item.name===`src/engine/${part}.js`?{...item,text:item.text+text}:item);
  change(layers);return checkEngineLayers(root,{parts,layers});
}

test('the engine keeps every rule',()=>{ assert.ok(checkEngineLayers(root).parts>60); });
test('an import from a higher floor is reported with its place; the same floor and lower ones are free',()=>{
  assert.throws(()=>check({part:'media/audio',text:"import { scheduleToolbarSync } from '../toolbar/layout.js';\nscheduleToolbarSync();\n"}),/src\/engine\/media\/audio\.js:\d+ \(floor 3\) uses scheduleToolbarSync from toolbar\/layout \(floor 6\)/);
  assert.doesNotThrow(()=>check({part:'toolbar/loop',text:"import { showErrorModal } from '../ui/dialogs.js';\nimport { setSpeed } from '../media/speed.js';\nexport const deliberate = [showErrorModal, setSpeed];\n"}));
});
test('a name that is not imported, an idle import and an unknown name are reported',()=>{
  const add=text=>()=>check({part:'toolbar/loop',text});
  assert.throws(add('export function deliberate() { setSpeed(2); }\n'),/toolbar\/loop\.js:\d+ uses setSpeed, which must be imported from media\/speed/);
  assert.throws(add("import { setSpeed } from '../media/speed.js';\n"),/toolbar\/loop\.js:\d+ imports setSpeed but does not use it/);
  assert.throws(add('export function deliberate() { updateLoopControl(); }\n'),/uses updateLoopControl, which nothing declares/);
  assert.throws(()=>check({change:value=>{value.browserNames.push('SharedWorker');}}),/lists SharedWorker, which no part uses/);
});
test('every part needs a floor, and a name has one owner',()=>{
  assert.throws(()=>check({change:value=>{value.floors=value.floors.filter(floor=>!floor.parts.includes('media/*'));}}),/media\/discovery has no floor|media\/\w[\w-]* has no floor/);
  assert.throws(()=>check({part:'features/loop',text:'function findVideoAndPlayer() {}\n'}),/findVideoAndPlayer is declared in both media\/discovery and features\/loop/);
});
test('the reader follows JavaScript scopes',()=>{
  const free=text=>[...readPart({name:'src/engine/a/b.js',text}).free.keys()].sort();
  for(const text of ['({ x: 1 }).x;','function x() {} x();','const { x, y: [z = 1], ...rest } = {}; x + z + rest;','(x => x)(1);','for (const x of []) x;','try {} catch (x) { x; }','{ let x; x; }',
    'function f() { if (1) { var x = 1; } return x; } f();','x: for (;;) break x;','class A { x() {} static { let x; x; } } A;','(function x() { x(); arguments; })();','switch (1) { case 1: let x; x; }','import { x } from "./c.js";'])assert.deepEqual(free(text),[],text);
  for(const text of ['x;','x = 1;','x++;','({ x });','({ [x]: 1 });','({ a: x });','a: { x; }','`${x}`;','(a = x) => a;','{ let x; } x;','const { a = x } = {};','[1][x];','try {} catch {} x;','import { a } from "./c.js"; a; x;'])assert.ok(free(text).includes('x'),text);
  assert.deepEqual(readPart({name:'src/engine/a/b.js',text:"import { c } from '../d/e.js';\nc();\n"}).imports,[{name:'c',from:'d/e',line:1}]);
  for(const text of ["import * as c from './c.js';","import { c as d } from './c.js';","import c from './c.js';","const c = 1;\nexport { c };"])assert.throws(()=>readPart({name:'src/engine/a/b.js',text}),/a\/b\.js:\d/,text);
});
