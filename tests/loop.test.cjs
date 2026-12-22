// Y4 loop / A–B range engine (user design, 19 Dec 2026): pure rules on a stand-in video.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = readFileSync(path.join(__dirname, '..', 'injected.js'), 'utf8');
const protocolSource = readFileSync(path.join(__dirname, '..', 'frame-protocol.js'), 'utf8');
function section(from, to) {
  const start = source.indexOf(from);
  assert.ok(start >= 0, `section ${from} exists`);
  return source.slice(start, source.indexOf(to, start));
}
function fakeVideo(duration = 100) {
  const listeners = {};
  return { isConnected: true, duration, currentTime: 0, paused: false, ended: false, currentSrc: 'movie', src: '', srcObject: null,
    plays: 0, play() { this.plays += 1; this.paused = false; return Promise.resolve(); },
    addEventListener(name, fn) { (listeners[name] ||= new Set()).add(fn); },
    removeEventListener(name, fn) { listeners[name]?.delete(fn); },
    fire(name) { for (const fn of [...(listeners[name] || [])]) fn(); }, listeners };
}
function harness() {
  const toasts = [], changes = [], seeks = [];
  const context = vm.createContext({ toasts, changes, seeks });
  vm.runInContext(section('  const LOOP_QUICK_SECONDS', '  const loopEngine = createLoopEngine('), context);
  vm.runInContext(`const engine = createLoopEngine({ now: video => video.currentTime,
    seek: (video, player, time) => { seeks.push(time); video.currentTime = time; },
    changed: reason => changes.push(reason), toast: message => toasts.push(message) });`, context);
  const engine = vm.runInContext('engine', context);
  return { engine, toasts, changes, seeks, format: vm.runInContext('formatLoopTime', context) };
}

test('times read as mm:ss, h:mm:ss over an hour, and --:-- when unset', () => {
  const { format } = harness();
  assert.equal(format(83), '01:23'); assert.equal(format(3725), '1:02:05'); assert.equal(format(-1), '--:--'); assert.equal(format(NaN), '--:--');
});

test('marking A then B starts the loop at A and B wraps back to A', () => {
  const h = harness(), v = fakeVideo();
  v.currentTime = 20; assert.equal(h.engine.apply('mark-a', 0, v, null), true);
  assert.equal(h.engine.view(v).mode, 'off'); assert.equal(h.engine.view(v).a, 20);
  v.currentTime = 30; h.engine.apply('mark-b', 0, v, null);
  assert.deepEqual([h.engine.view(v).mode, h.engine.view(v).a, h.engine.view(v).b], ['ab', 20, 30]);
  assert.equal(v.currentTime, 20, 'starting the loop jumps to A');
  v.currentTime = 30.1; v.fire('timeupdate');
  assert.equal(v.currentTime, 20); assert.equal(h.engine.view(v).repeats, 1);
});

test('B before A is swapped; a range under one second is refused and the old point stays', () => {
  const h = harness(), v = fakeVideo();
  v.currentTime = 50; h.engine.apply('mark-a', 0, v, null);
  v.currentTime = 40; h.engine.apply('mark-b', 0, v, null);
  assert.deepEqual([h.engine.view(v).a, h.engine.view(v).b], [40, 50]);
  v.currentTime = 40.5; assert.equal(h.engine.apply('mark-b', 0, v, null), false);
  assert.deepEqual([h.engine.view(v).a, h.engine.view(v).b], [40, 50]);
  assert.match(h.toasts.at(-1), /en az 1 saniye/);
});

test('pressing a marked point again moves it to now; ±1 s nudges stay inside the video', () => {
  const h = harness(), v = fakeVideo(60);
  v.currentTime = 10; h.engine.apply('mark-a', 0, v, null); v.currentTime = 20; h.engine.apply('mark-b', 0, v, null);
  v.currentTime = 12; h.engine.apply('mark-a', 0, v, null); assert.equal(h.engine.view(v).a, 12);
  h.engine.apply('nudge-b', 1, v, null); assert.equal(h.engine.view(v).b, 21);
  h.engine.apply('nudge-a', -1, v, null); assert.equal(h.engine.view(v).a, 11);
  assert.equal(h.engine.apply('nudge-a', 5, v, null), false, 'only ±1');
  v.currentTime = 59.5; h.engine.apply('mark-b', 0, v, null); h.engine.apply('nudge-b', 1, v, null);
  assert.equal(h.engine.view(v).b, 60, 'never past the end');
});

test('repeat the last N seconds sets A = now − N and B = now and jumps back', () => {
  const h = harness(), v = fakeVideo();
  v.currentTime = 42; h.engine.apply('quick', 10, v, null);
  assert.deepEqual([h.engine.view(v).mode, h.engine.view(v).a, h.engine.view(v).b, v.currentTime], ['ab', 32, 42, 32]);
  v.currentTime = 3; h.engine.apply('quick', 30, v, null);
  assert.deepEqual([h.engine.view(v).a, h.engine.view(v).b], [0, 3], 'clamped at the start');
  assert.equal(h.engine.apply('quick', 7, v, null), false, 'only 5, 10 or 30');
});

test('whole video loop restarts at the end and toggles off; it replaces an A–B range', () => {
  const h = harness(), v = fakeVideo();
  v.currentTime = 10; h.engine.apply('mark-a', 0, v, null);
  h.engine.apply('whole', 0, v, null);
  assert.deepEqual([h.engine.view(v).mode, h.engine.view(v).a], ['whole', -1]);
  v.currentTime = 100; v.ended = true; v.paused = true; v.fire('ended');
  assert.equal(v.currentTime, 0); assert.equal(v.plays, 1);
  h.engine.apply('whole', 0, v, null); assert.equal(h.engine.view(v).mode, 'off');
});

test('clearing one point stops the loop but keeps the other; Clear forgets everything', () => {
  const h = harness(), v = fakeVideo();
  v.currentTime = 10; h.engine.apply('mark-a', 0, v, null); v.currentTime = 20; h.engine.apply('mark-b', 0, v, null);
  h.engine.apply('clear-b', 0, v, null);
  assert.deepEqual([h.engine.view(v).mode, h.engine.view(v).a, h.engine.view(v).b], ['off', 10, -1]);
  h.engine.apply('clear', 0, v, null);
  assert.deepEqual([h.engine.view(v).a, h.engine.isActive()], [-1, false]);
  assert.equal(v.listeners.timeupdate?.size || 0, 0, 'no listener is left on the video');
});

test('an ad, another video or a new source ends the loop and says why', () => {
  const h = harness(), v = fakeVideo();
  v.currentTime = 10; h.engine.apply('mark-a', 0, v, null); v.currentTime = 20; h.engine.apply('mark-b', 0, v, null);
  h.engine.check(v, null, true);
  assert.equal(h.engine.isActive(), false); assert.match(h.toasts.at(-1), /reklam/);
  h.engine.apply('quick', 5, v, null); h.engine.check(fakeVideo(), null, false);
  assert.equal(h.engine.isActive(), false); assert.match(h.toasts.at(-1), /video değişti/);
  h.engine.apply('quick', 5, v, null); v.currentSrc = 'ad-or-next-episode'; v.fire('timeupdate');
  assert.equal(h.engine.isActive(), false);
});

test('a live stream (no finite length) cannot loop', () => {
  const h = harness(), v = fakeVideo(Infinity);
  assert.equal(h.engine.view(v).available, false);
  assert.equal(h.engine.apply('mark-a', 0, v, null), false);
});

test('the frame protocol carries loop commands and loop state with bounded values', () => {
  const context = vm.createContext({ globalThis: {} }); context.globalThis = context;
  vm.runInContext(protocolSource, context);
  const protocol = context.NOkFrameProtocol, owner = 'a'.repeat(32), plain = value => JSON.parse(JSON.stringify(value));
  assert.deepEqual(plain(protocol.cleanCommand({ name: 'loop', owner, revision: 1, value: { op: 'mark-a', value: 0 } })),
    { name: 'loop', owner, revision: 1, value: { op: 'mark-a', value: 0 } });
  assert.equal(protocol.cleanCommand({ name: 'loop', owner, revision: 1, value: { op: 'delete-everything', value: 0 } }), null);
  assert.equal(protocol.cleanCommand({ name: 'loop', owner, revision: 1, value: { op: 'set-a', value: 1e9 } }), null);
  const { state } = require('./frame-fixtures.cjs');
  assert.deepEqual(plain(protocol.cleanCommand({ name: 'loop', owner, revision: 1, value: { op: 'toggle', value: 0 } })).value, { op: 'toggle', value: 0 });
  const loop = { mode: 'ab', paused: true, a: 12, b: 20.5, repeats: 3, duration: 100, clock: 14, notice: 'gap', noticeId: 2 };
  assert.deepEqual(plain(protocol.cleanState(state({ loop })).loop), loop);
  assert.equal(protocol.cleanState(state({ loop: { ...loop, mode: 'forever' } })), null);
  assert.equal(protocol.cleanState(state({ loop: { ...loop, paused: 'yes' } })), null);
  assert.equal(protocol.cleanState(state({ loop: { ...loop, notice: 'Döngü kapandı' } })), null, 'only a code, never text');
});

test('every engine refusal and stop carries a notice code and counts up', () => {
  const h = harness(), v = fakeVideo();
  v.currentTime = 10; h.engine.apply('mark-a', 0, v, null); v.currentTime = 10.4; h.engine.apply('mark-b', 0, v, null);
  assert.deepEqual([h.engine.view(v).notice, h.engine.view(v).noticeId], ['gap', 1]);
  assert.equal(h.engine.apply('mark-a', 0, fakeVideo(Infinity), null), false);
  assert.equal(h.engine.view(v).notice, 'unavailable');
});

// v0.8.8.1 (user request, design approved 21 Dec): the repeat icon pauses and resumes; only the arrow opens the popover.
test('the icon pauses a running A–B loop without forgetting A and B, and resumes the same range', () => {
  const h = harness(), v = fakeVideo();
  v.currentTime = 10; h.engine.apply('mark-a', 0, v, null); v.currentTime = 20; h.engine.apply('mark-b', 0, v, null);
  assert.equal(h.engine.apply('toggle', 0, v, null), true);
  assert.deepEqual([h.engine.view(v).mode, h.engine.view(v).paused, h.engine.view(v).a, h.engine.view(v).b], ['ab', true, 10, 20]);
  v.currentTime = 20.5; v.fire('timeupdate');
  assert.deepEqual([v.currentTime, h.engine.view(v).repeats], [20.5, 0], 'a paused loop does not wrap');
  assert.equal(h.engine.isActive(), true, 'the points are kept');
  h.engine.apply('toggle', 0, v, null);
  assert.deepEqual([h.engine.view(v).paused, v.currentTime], [false, 10], 'resuming outside the range jumps to A');
  v.currentTime = 15; h.engine.apply('toggle', 0, v, null); h.engine.apply('toggle', 0, v, null);
  assert.equal(v.currentTime, 15, 'resuming inside the range keeps the position');
  v.currentTime = 20.1; v.fire('timeupdate'); assert.equal(v.currentTime, 10, 'it loops again');
});

test('with one point or none the icon does nothing; the whole video loop pauses the same way', () => {
  const h = harness(), v = fakeVideo();
  assert.equal(h.engine.apply('toggle', 0, v, null), false);
  assert.deepEqual([h.engine.isActive(), h.toasts.length, v.listeners.timeupdate?.size || 0], [false, 0, 0], 'nothing happens and nothing is attached');
  v.currentTime = 10; h.engine.apply('mark-a', 0, v, null);
  assert.equal(h.engine.apply('toggle', 0, v, null), false);
  assert.deepEqual([h.engine.view(v).mode, h.engine.view(v).paused, h.engine.view(v).a], ['off', false, 10]);
  h.engine.apply('whole', 0, v, null); h.engine.apply('toggle', 0, v, null);
  assert.deepEqual([h.engine.view(v).mode, h.engine.view(v).paused], ['whole', true]);
  v.currentTime = 100; v.ended = true; v.paused = true; v.fire('ended');
  assert.deepEqual([v.currentTime, v.plays], [100, 0], 'a paused whole-video loop lets the video end');
  h.engine.apply('toggle', 0, v, null); v.fire('ended');
  assert.deepEqual([h.engine.view(v).paused, v.currentTime, v.plays], [false, 0, 1], 'resumed, the end starts it again');
});

test('moving a point while paused keeps the loop paused; repeat-the-last and Whole start it again', () => {
  const h = harness(), v = fakeVideo();
  v.currentTime = 10; h.engine.apply('mark-a', 0, v, null); v.currentTime = 20; h.engine.apply('mark-b', 0, v, null);
  h.engine.apply('toggle', 0, v, null); v.currentTime = 50;
  h.engine.apply('nudge-b', 1, v, null);
  assert.deepEqual([h.engine.view(v).paused, h.engine.view(v).b, v.currentTime], [true, 21, 50], 'no jump while paused');
  h.engine.apply('clear-a', 0, v, null);
  assert.deepEqual([h.engine.view(v).mode, h.engine.view(v).paused], ['off', false], 'one point left: nothing to pause');
  h.engine.apply('mark-a', 0, v, null); h.engine.apply('toggle', 0, v, null);
  h.engine.apply('quick', 5, v, null);
  assert.equal(h.engine.view(v).paused, false, 'repeat the last starts the loop');
  h.engine.apply('toggle', 0, v, null); h.engine.apply('whole', 0, v, null);
  assert.deepEqual([h.engine.view(v).mode, h.engine.view(v).paused], ['whole', false], 'Whole starts the whole-video loop');
});
