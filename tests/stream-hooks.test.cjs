// Addresses the engine changes on their way out (net/stream-hooks): only a chosen quality of a known site, nothing else.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const engine = require('./engine.cjs').loadEngine('net/stream-hooks');

function harness(chosen = {}) {
  const opened = [], fetched = [], logs = [];
  function XMLHttpRequest() {}
  XMLHttpRequest.prototype.open = function (...args) { opened.push(args); };
  class Request { constructor(input, base) { this.url = input; this.base = base; } }
  const window = { fetch(...args) { fetched.push(args); return 'response'; } };
  const { world, run } = engine.start({ window, XMLHttpRequest, Request, targetPuhuSmilLevel: null, targetNowBvrBandwidth: null, targetTrtQualitySuffix: null,
    activeDrmState: { isDrm: false }, addDiagnosticLog: (level, event) => logs.push(event), ...chosen });
  const send = url => { window.fetch(url); return fetched.at(-1)[0]; };
  const open = url => { new XMLHttpRequest().open('GET', url, true); return opened.at(-1); };
  return { world, run, window, Request, send, open, fetched, opened, logs };
}
const TRT = 'https://cdn-v.pr.trt.com.tr/film/master.m3u8', NOW = 'https://live.ercdn.net/now/part1.ts', PUHU = 'https://dygvideo.dygdigital.com/api/video_info?id=1&akamai=true';

test('without a chosen quality every address leaves as it came', () => {
  const h = harness();
  for (const url of [TRT, NOW, PUHU, 'https://example.invalid/master.m3u8']) { assert.equal(h.send(url), url); assert.equal(h.open(url)[1], url); }
});
test('a chosen TRT quality rewrites only TRT playlists, and never a protected one', () => {
  const h = harness({ targetTrtQualitySuffix: '720p' });
  assert.equal(h.send(TRT), 'https://cdn-v.pr.trt.com.tr/film/master720p.m3u8');
  assert.equal(h.open('https://cdn-v.pr.trt.com.tr/film/master1080p_001.ts')[1], 'https://cdn-v.pr.trt.com.tr/film/master720p_001.ts', 'an earlier level is replaced');
  for (const url of ['https://example.invalid/master.m3u8', 'https://www.trtizle.com/poster.jpg', 'https://cdn-v.pr.trt.com.tr/film/audio.m3u8']) assert.equal(h.send(url), url);
  const drm = harness({ targetTrtQualitySuffix: '720p', activeDrmState: { isDrm: true } });
  assert.equal(drm.send(TRT), TRT);
});
test('the last TRT playlist or segment is remembered for the quality list, a picture is not', () => {
  const h = harness();
  h.send(TRT); h.send('https://www.trtizle.com/poster.jpg'); h.send('https://example.invalid/other.m3u8');
  assert.equal(h.run('lastCapturedTrtStreamUrl'), TRT);
});
test('a chosen Now bandwidth replaces the old value or is added with the right separator', () => {
  const h = harness({ targetNowBvrBandwidth: 5500000 });
  assert.equal(h.send(NOW), `${NOW}?bvr_bw=5500000`);
  assert.equal(h.send(`${NOW}?a=1`), `${NOW}?a=1&bvr_bw=5500000`);
  assert.equal(h.send(`${NOW}?bvr_bw=100&a=1`), `${NOW}?bvr_bw=5500000&a=1`);
  for (const url of ['https://live.ercdn.net/now/list.m3u8', 'https://example.invalid/part1.ts']) assert.equal(h.send(url), url);
});
test('Puhu moves to the other source only while 1080p is requested', () => {
  const h = harness({ targetPuhuSmilLevel: '1080p.smil' });
  assert.equal(h.send(PUHU), PUHU.replace('akamai=true', 'akamai=false'));
  assert.equal(h.run('lastCapturedDygApiUrl'), PUHU, 'the retry button needs the original address');
  assert.deepEqual(h.logs, ['STREAM_DETECTED', 'STREAM_REDIRECTED']);
  const other = harness({ targetPuhuSmilLevel: '720p.smil' }); assert.equal(other.send(PUHU), PUHU);
});
test('the page keeps its own request objects, options and return value', () => {
  const h = harness({ targetTrtQualitySuffix: '720p' }), init = { method: 'POST' }, own = new h.Request('https://example.invalid/a'), url = { href: TRT };
  assert.equal(h.window.fetch('https://example.invalid/a', init), 'response'); assert.equal(h.fetched.at(-1)[1], init);
  h.window.fetch(own, init); assert.deepEqual(h.fetched.at(-1), [own, init], 'an unchanged request is passed on as it is');
  h.window.fetch(url); assert.equal(h.fetched.at(-1)[0], url, 'a URL object is left alone');
  assert.equal(h.open(url)[1], url); assert.deepEqual(h.opened.at(-1), ['GET', url, true]);
  const trt = new h.Request(TRT); h.window.fetch(trt);
  assert.equal(h.fetched.at(-1)[0].url, 'https://cdn-v.pr.trt.com.tr/film/master720p.m3u8'); assert.equal(h.fetched.at(-1)[0].base, trt, 'headers and method come from the original');
});
