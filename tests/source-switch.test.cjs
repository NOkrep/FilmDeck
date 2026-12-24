// Changing the player's source without losing the place (media/source-switch). Used by Puhu's 1080p retry.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const engine = require('./engine.cjs').loadEngine('media/source-switch');

function harness({ paused = false, currentTime = 40 } = {}) {
  const calls = [], toasts = [], logs = [], timeouts = new Map(), intervals = new Map(), ready = []; let id = 0, ranges = [];
  const video = { paused, currentTime, pause() { calls.push('pause'); }, buffered: { get length() { return ranges.length; }, start: i => ranges[i][0], end: i => ranges[i][1] } };
  const player = { src: source => calls.push(['src', source.src]), play: async () => { calls.push('play'); }, currentTime: value => calls.push(['seek', value]),
    one: (event, callback) => { assert.equal(event, 'loadedmetadata'); ready.push(callback); } };
  const { run } = engine.start({ video, player, showToast: text => toasts.push(text), addDiagnosticLog: (level, event) => logs.push(event),
    setTimeout: callback => { timeouts.set(++id, callback); return id; }, clearTimeout: key => timeouts.delete(key),
    setInterval: callback => { intervals.set(++id, callback); return id; }, clearInterval: key => intervals.delete(key) });
  const tick = map => [...map.values()].forEach(callback => callback());
  return { video, player, run, calls, toasts, logs, timeouts, intervals, buffer: value => { ranges = value; }, metadata: () => ready.splice(0).forEach(callback => callback()),
    check: () => tick(intervals), expire: () => tick(timeouts), start: () => run("smoothPlayerSourceSwitch(player, video, 'https://cdn.example/1080p', '1080p')") };
}

test('the picture resumes at the old place as soon as enough of it is buffered', () => {
  const h = harness(); h.start();
  assert.deepEqual(h.calls, ['pause', ['src', 'https://cdn.example/1080p']]);
  h.metadata(); assert.deepEqual(h.calls.at(-1), ['seek', 40]);
  for (const ranges of [[], [[0, 10]], [[40, 41]], [[41, 60]]]) { h.buffer(ranges); h.check(); assert.equal(h.calls.includes('play'), false, JSON.stringify(ranges)); }
  h.buffer([[0, 10], [39, 41.2]]); h.check();
  assert.equal(h.calls.at(-1), 'play'); assert.deepEqual(h.logs, ['SOURCE_SWITCH_STARTED', 'SOURCE_SWITCH_COMPLETED']);
  assert.equal(h.intervals.size + h.timeouts.size, 0, 'nothing keeps running');
});
test('two seconds without a buffer resume anyway, once', () => {
  const h = harness(); h.start(); h.metadata(); h.expire();
  assert.equal(h.calls.filter(call => call === 'play').length, 1); assert.equal(h.intervals.size, 0);
  assert.equal(h.toasts.length, 2);
});
test('a paused video stays paused and one at the start is not moved', () => {
  const h = harness({ paused: true, currentTime: 0 }); h.start(); h.metadata(); h.buffer([[0, 5]]); h.check();
  assert.deepEqual(h.calls, [['src', 'https://cdn.example/1080p']]); assert.equal(h.logs.at(-1), 'SOURCE_SWITCH_COMPLETED');
});
test('a second switch ends the waiting of the first', () => {
  const h = harness(); h.start(); h.metadata(); h.start();
  assert.equal(h.timeouts.size, 1); assert.equal(h.intervals.size, 0);
});
test('Video.js is told to fill a larger buffer at the highest bandwidth', () => {
  const h = harness(), vhs = { masterPlaylistController_: {} }; h.player.tech_ = { vhs }; h.start();
  assert.deepEqual([vhs.bandwidth, vhs.GOAL_BUFFER_LENGTH, vhs.MAX_GOAL_BUFFER_LENGTH, vhs.masterPlaylistController_.fastQualityChange_], [99999999, 30, 60, true]);
});
test('metadata arriving after the timeout still restores the place without starting a polling interval', () => {
  const h = harness(); h.start(); h.expire(); h.metadata();
  assert.deepEqual(h.calls.at(-1), ['seek', 40]);
  assert.equal(h.intervals.size, 0, 'polling does not start after playback already resumed');
});
