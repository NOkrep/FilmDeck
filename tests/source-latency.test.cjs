// Y8 source latency (user design, 22 Dec 2026): sampling, the passive list and the frame bridge on stand-in players.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = readFileSync(path.join(__dirname, '..', 'injected.js'), 'utf8').replace(/\r\n/g, '\n');
const protocolSource = readFileSync(path.join(__dirname, '..', 'frame-protocol.js'), 'utf8');
function section(from, to) {
  const start = source.indexOf(from), end = source.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `section ${from} exists`);
  return source.slice(start, end);
}
const plain = value => JSON.parse(JSON.stringify(value)); // Values made inside the vm have another realm's prototypes.
function fakeVideo() {
  const listeners = {};
  return { paused: false, seeking: false, listeners,
    addEventListener(name, fn) { (listeners[name] ||= new Set()).add(fn); },
    removeEventListener(name, fn) { listeners[name]?.delete(fn); },
    fire(name) { for (const fn of [...(listeners[name] || [])]) fn(); } };
}
// Time only moves when the engine waits or a request answers, so ten seconds of sampling run at once.
function harness({ declared = [], address = 'https://one.example/a.m3u8', direct = '' } = {}) {
  const h = { now: 0, page: '/film', declared, address, direct, traffic: [], asked: [], finished: [], changes: 0, answers: {}, onHead: null };
  const context = vm.createContext({ URL, h });
  vm.runInContext(section('  const SOURCE_ROUNDS', '  // Requests the player has made since'), context);
  vm.runInContext(`const engine = createSourceMeter({ clock: () => h.now, wait: async ms => { h.now += ms; },
    head: async (url, job) => { h.asked.push({ url, at: h.now }); h.onHead?.(url, job); const next = h.answers[url]; const answer = Array.isArray(next) ? next.shift() : next ?? 100;
      if (typeof answer === 'string') return { error: answer }; h.now += answer; return { ms: answer }; },
    id: key => key.replace(/[^a-z0-9]/g, '').slice(0, 7), page: () => h.page, declared: () => h.declared, traffic: () => h.traffic.splice(0),
    direct: () => h.direct, address: () => h.address, changed: () => { h.changes += 1; }, finished: status => h.finished.push(status) });`, context);
  h.engine = vm.runInContext('engine', context);
  h.hostKey = vm.runInContext('sourceHostKey', context); h.summary = vm.runInContext('summarizeSourceSamples', context);
  return h;
}
const settle = async h => { for (let i = 0; i < 300 && h.engine.view(h.video, null).measuring; i++) await null; };
const server = (id, on, extra = {}) => ({ id, label: id, url: `https://${id}.example/v.m3u8`, on, select: () => true, ...extra });
const segment = (key, ms = 50, extra = {}) => ({ key, sure: true, ms, mbps: 8, ...extra });

test('numbered hosts of one site are one source; shared CDN customers, ports and addresses are not merged', () => {
  const { hostKey } = harness();
  assert.equal(hostKey('https://rr3---sn-abc.googlevideo.com/x'), 'googlevideo.com');
  assert.equal(hostKey('https://s1.cdn.example.com.tr/x'), 'example.com.tr');
  assert.equal(hostKey('https://d111.cloudfront.net/x'), 'd111.cloudfront.net');
  assert.notEqual(hostKey('http://127.0.0.1:81/x'), hostKey('http://127.0.0.1:82/x'));
  assert.equal(hostKey('blob:https://site.example/1'), ''); assert.equal(hostKey('nonsense'), '');
});

test('the middle value ignores one slow answer', () => {
  const { summary } = harness();
  assert.deepEqual(plain(summary([100, 110, 900, 105, 95])), { n: 5, ms: 105, spread: 5 });
  assert.deepEqual(plain(summary([])), { n: 0, ms: -1, spread: -1 });
  assert.equal(summary([40]).spread, -1, 'one sample has no spread');
});

test('nothing is requested before Measure; then every source gets five counted samples over ten seconds', async () => {
  const h = harness({ declared: [server('aa', true), server('bb', false)] }); h.video = fakeVideo();
  h.answers = { 'https://aa.example/v.m3u8': [900, 180, 181, 182, 180, 181], 'https://bb.example/v.m3u8': [900, 60, 61, 62, 60, 61] };
  h.engine.check(h.video, null, false); h.engine.view(h.video, null);
  assert.equal(h.asked.length, 0);
  assert.equal(h.engine.apply('measure', '', h.video, null), true);
  assert.equal(h.engine.apply('measure', '', h.video, null), false, 'a second press does not start a second run');
  assert.equal(h.engine.view(h.video, null).left, 10);
  await settle(h);
  const view = h.engine.view(h.video, null);
  assert.deepEqual(plain(view.player.map(row => [row.id, row.ms, row.n, row.measured, row.error])), [['aa', 181, 5, true, 'none'], ['bb', 61, 5, true, 'none']], 'the slow first answer is dropped');
  assert.equal(h.asked.length, 12);
  assert.ok(h.asked.at(-1).at >= 10000 && h.asked.at(-1).at < 11000, 'spread over about ten seconds');
  assert.deepEqual(h.finished, ['head']);
});

test('a refused source is asked once and says why; one lost answer among good ones is not a refusal', async () => {
  const h = harness({ declared: [server('aa', true), server('bb', false), server('cc', false, { url: '' })] }); h.video = fakeVideo();
  h.answers = { 'https://aa.example/v.m3u8': [100, 100, 'timeout', 100, 100, 100], 'https://bb.example/v.m3u8': 'blocked' };
  h.engine.apply('measure', '', h.video, null); await settle(h);
  assert.deepEqual(plain(h.engine.view(h.video, null).player.map(row => [row.id, row.n, row.error])), [['aa', 4, 'none'], ['bb', 0, 'blocked'], ['cc', 0, 'no-source']]);
  assert.equal(h.asked.filter(item => item.url.includes('bb.')).length, 1);
});

test('Stop aborts the open request, asks nothing more and keeps the samples', async () => {
  const h = harness({ declared: [server('aa', true), server('bb', false)] }); h.video = fakeVideo();
  let aborted = 0;
  h.onHead = (url, job) => { job.abort = () => { aborted += 1; }; if (h.asked.length === 5) h.engine.apply('stop', '', h.video, null); };
  h.engine.apply('measure', '', h.video, null); await settle(h); for (let i = 0; i < 50; i++) await null;
  assert.equal(aborted, 1); assert.equal(h.asked.length, 5); assert.equal(h.engine.view(h.video, null).measuring, false);
  assert.equal(h.engine.view(h.video, null).player[0].n, 1); assert.deepEqual(h.finished, [], 'a stopped run reports no outcome');
});

test('a run ends with its video', async () => {
  const h = harness({ declared: [server('aa', true), server('bb', false)] }); h.video = fakeVideo();
  h.engine.check(h.video, null, false);
  h.onHead = () => { if (h.asked.length === 3) h.engine.check(fakeVideo(), null, false); };
  h.engine.apply('measure', '', h.video, null); await settle(h); for (let i = 0; i < 50; i++) await null;
  assert.equal(h.asked.length, 3);
  assert.equal([...h.video.listeners.waiting].length, 0, 'listeners left with the old video');
});

test('a single source is measured at the address in use; without one the reason is given', async () => {
  const h = harness(); h.video = fakeVideo();
  h.engine.apply('measure', '', h.video, null); await settle(h);
  assert.deepEqual(plain(h.engine.view(h.video, null).player.map(row => [row.id, row.ms, row.n])), [['one', 100, 5]]);
  h.address = ''; h.asked.length = 0;
  h.engine.apply('measure', '', h.video, null);
  assert.equal(h.engine.view(h.video, null).player[0].error, 'no-source'); assert.equal(h.asked.length, 0); assert.equal(h.finished.at(-1), 'no-source');
});

test('servers tried through the site menu stay listed with speed and stalls until the page changes', () => {
  const h = harness(); h.video = fakeVideo();
  h.traffic = [segment('s1.example', 180), segment('s1.example', 190), segment('s1.example', 185)]; h.engine.check(h.video, null, false);
  h.video.fire('playing'); h.video.fire('waiting'); h.video.fire('waiting');
  const next = fakeVideo();
  h.traffic = [segment('s2.example', 40, { mbps: 12.14 })]; h.engine.check(next, null, false);
  const tried = plain(h.engine.view(next, null).tried);
  assert.deepEqual(tried.map(row => [row.number, row.on, row.ms, row.mbps, row.stalls]), [[1, false, 185, 8, 1], [2, true, 40, 12.1, 0]], 'one stop is one stall');
  assert.equal(h.asked.length, 0, 'the passive list never sends a request');
  h.page = '/other'; h.engine.check(next, null, false);
  assert.deepEqual(plain(h.engine.view(next, null).tried), []);
});

test('stalls count only unasked stops', () => {
  const h = harness(); h.video = fakeVideo();
  h.traffic = [segment('s1.example')]; h.engine.check(h.video, null, false);
  const stalls = () => h.engine.view(h.video, null).tried[0].stalls;
  h.video.fire('playing'); h.video.seeking = true; h.video.fire('waiting'); h.video.seeking = false; assert.equal(stalls(), 0, 'seek');
  h.video.fire('playing'); h.video.paused = true; h.video.fire('waiting'); h.video.paused = false; assert.equal(stalls(), 0, 'pause');
  h.video.fire('playing'); h.video.fire('emptied'); h.video.fire('waiting'); assert.equal(stalls(), 0, 'new source');
  h.engine.check(h.video, null, true); h.video.fire('playing'); h.video.fire('waiting'); assert.equal(stalls(), 0, 'ad');
  h.engine.check(h.video, null, false); h.video.fire('playing'); h.video.fire('waiting'); assert.equal(stalls(), 1);
});

test('ad requests are dropped, and a stray file is not a server until it keeps answering', () => {
  const h = harness(); h.video = fakeVideo();
  h.traffic = [segment('ads.example')]; h.engine.check(h.video, null, true);
  h.engine.check(h.video, null, false); assert.equal(h.engine.view(h.video, null).tried.length, 0);
  h.traffic = [segment('x.example', 50, { sure: false }), segment('x.example', 50, { sure: false })]; h.engine.check(h.video, null, false);
  assert.equal(h.engine.view(h.video, null).tried.length, 0);
  h.traffic = [segment('x.example', 50, { sure: false })]; h.engine.check(h.video, null, false);
  assert.equal(h.engine.view(h.video, null).tried.length, 1);
});

test('a plain file names its own source, and other hosts on the page do not count for it', () => {
  const h = harness({ direct: 'files.example' }); h.video = fakeVideo();
  h.traffic = [segment('other.example', 10, { sure: false }), segment('files.example', 70, { sure: false })]; h.engine.check(h.video, null, false);
  assert.deepEqual(plain(h.engine.view(h.video, null).tried.map(row => [row.id, row.ms, row.on])), [['filesex', 70, true]]);
});

test('sources the player declares are not repeated in the tried list, and passive numbers fill the playing row', () => {
  const h = harness({ declared: [server('aa', true), server('bb', false)] }); h.video = fakeVideo();
  h.traffic = [segment('aa.example', 77)]; h.engine.check(h.video, null, false);
  const view = h.engine.view(h.video, null);
  assert.equal(view.tried.length, 0);
  assert.deepEqual(plain(view.player.map(row => [row.id, row.ms, row.measured])), [['aa', 77, false], ['bb', -1, false]]);
});

test('switching the server forgets the single measurement of the old one', async () => {
  const h = harness(); h.video = fakeVideo();
  h.traffic = [segment('s1.example', -1)]; h.engine.check(h.video, null, false);
  h.engine.apply('measure', '', h.video, null); await settle(h);
  assert.equal(h.engine.view(h.video, null).tried[0].ms, 100, 'a server that hides its timing shows the measured value');
  h.traffic = [segment('s2.example', -1)]; h.engine.check(h.video, null, false);
  const view = h.engine.view(h.video, null);
  assert.equal(view.player[0].ms, -1); assert.deepEqual(plain(view.tried.map(row => row.ms)), [-1, -1]);
});

test('only a known, idle source can be chosen, and not during an ad', () => {
  let chosen = 0;
  const h = harness({ declared: [server('aa', true), server('bb', false, { select: () => { chosen += 1; return true; } }), server('cc', false, { select: () => { throw new Error('player'); } })] }); h.video = fakeVideo();
  h.engine.check(h.video, null, false);
  assert.equal(h.engine.apply('select', 'aa', h.video, null), false); assert.equal(h.engine.apply('select', 'zz', h.video, null), false);
  assert.equal(h.engine.apply('select', 'cc', h.video, null), false, 'a player error is a refusal');
  assert.equal(h.engine.apply('select', 'bb', h.video, null), true); assert.equal(chosen, 1);
  h.engine.check(h.video, null, true); assert.equal(h.engine.apply('select', 'bb', h.video, null), false); assert.equal(chosen, 1);
});

test('the frame bridge carries what the engine reports, and nothing that looks like an address', async () => {
  const context = vm.createContext({ crypto: require('node:crypto').webcrypto, URL });
  vm.runInContext(protocolSource, context);
  const protocol = context.NOkFrameProtocol, { state, owner } = require('./frame-fixtures.cjs');
  const h = harness({ declared: [server('aa', true), server('bb', false)] }); h.video = fakeVideo();
  h.answers = { 'https://bb.example/v.m3u8': 'http-rejected' };
  h.engine.apply('measure', '', h.video, null);
  const during = plain(h.engine.view(h.video, null));
  assert.deepEqual(plain(protocol.cleanState(state({ sources: during })).sources), during);
  await settle(h);
  const after = plain(h.engine.view(h.video, null));
  assert.deepEqual(plain(protocol.cleanState(state({ sources: after })).sources), after);
  const menu = harness(); menu.video = fakeVideo();
  menu.traffic = [segment('s1.example')]; menu.engine.check(menu.video, null, false);
  const { number, ...sent } = plain(menu.engine.view(menu.video, null).tried[0]);
  const passed = plain(protocol.cleanState(state({ sources: plain(menu.engine.view(menu.video, null)) })).sources.tried[0]);
  assert.deepEqual(passed, sent, 'the top panel numbers the rows itself');
  assert.equal(protocol.cleanState(state({ sources: { ...after, player: [{ ...after.player[0], id: 'https://aa.example' }] } })), null);
  assert.equal(protocol.cleanState(state({ sources: { ...after, player: [{ ...after.player[0], label: 'x'.repeat(41) }] } })), null);
  const command = value => protocol.cleanCommand({ name: 'sources', owner, revision: 1, value });
  assert.deepEqual(plain(command({ op: 'select', id: 'aa' }).value), { op: 'select', id: 'aa' });
  assert.deepEqual(plain(command({ op: 'measure', id: '' }).value), { op: 'measure', id: '' });
  assert.equal(command({ op: 'open', id: 'aa' }), null); assert.equal(command({ op: 'select', id: 'https://aa.example' }), null);
});

test('no address or host leaves the section', () => {
  const code = section('  // SOURCE CONTROLS', '  // END SOURCE CONTROLS');
  assert.equal(/\.url\b|currentSrc|hostname|hostKey/.test(code), false);
  const view = section('    function view(video, player)', '    return Object.freeze({ apply, check, stop, view })');
  assert.equal(/\burl\b|\bkey,/.test(view.replace('([key, entry])', '')), false);
});
