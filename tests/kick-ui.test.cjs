const { test } = require('node:test');
const assert = require('node:assert/strict');
const engine = require('./engine.cjs').loadEngine('players/kick');

function harness() {
  const timers = new Map(), logs = [], ivsRates = []; let id = 0;
  class Event { constructor(type, options) { this.type = type; Object.assign(this, options); } }
  const video = { playbackRate: 1, defaultPlaybackRate: 1, dispatchEvent() {} };
  const { world: context, run } = engine.start({
    HOSTNAME: 'kick.com', window: { location: { pathname: '/videos/sample' }, scrollX: 0, scrollY: 0, scrollTo() {} },
    document: { querySelector: () => null, querySelectorAll: () => [] },
    Event, MouseEvent: Event, PointerEvent: Event,
    setTimeout: callback => { timers.set(++id, callback); return id; }, clearTimeout: id => timers.delete(id),
    video,
    addDiagnosticLog: (level, event, details) => logs.push({ level, event, details }),
    ivs: { setPlaybackRate: rate => ivsRates.push(rate) }
  });
  const flush = () => { const callbacks = [...timers.values()]; timers.clear(); callbacks.forEach(callback => callback()); };
  return { context, run, flush, timers, logs, ivsRates };
}

test('Radix volume onValueChange uses array scale and cached handler without rescanning', () => {
  for (const max of [1, 100]) {
    const h = harness(), values = []; let scans = 0;
    const root = { isConnected: true, __reactFiber$sample: { memoizedProps: { max, value: [max / 2],
      onValueChange: value => values.push(value) }, memoizedState: { queue: { dispatch() { throw Error('Do not touch arbitrary hook'); } } } } };
    h.context.document.querySelectorAll = () => { scans++; return [root]; };
    assert.equal(h.run('KickAdapter.findAndInvokeReactVolume(80)'), true);
    const firstScans = scans;
    assert.equal(h.run('KickAdapter.findAndInvokeReactVolume(30)'), true);
    assert.equal(scans, firstScans);
    assert.deepEqual(JSON.parse(JSON.stringify(values)), [[max * 0.8], [max * 0.3]]);
    root.isConnected = false; h.context.document.querySelectorAll = () => [];
    assert.equal(h.run('KickAdapter.findAndInvokeReactVolume(40)'), false);
    assert.equal(values.length, 2);
  }
});

test('pointer simulation invokes one semantic click instead of toggling twice', () => {
  const h = harness(); let clicks = 0; const events = [];
  h.context.button = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }),
    dispatchEvent: event => events.push(event.type), click: () => clicks++ };
  assert.equal(h.run('simulateFullPointerClick(button)'), true);
  assert.equal(clicks, 1); assert.equal(events.filter(event => event === 'click').length, 0);
});

test('Radix volume supports direct React props and default max with cached array dispatch',()=>{
  const h=harness(),values=[];
  const root={isConnected:true,__reactProps$sample:{value:[50],onValueChange:value=>values.push(value)}};
  h.context.document.querySelectorAll=()=>[root];
  assert.equal(h.run('KickAdapter.findAndInvokeReactVolume(40)'),true);
  h.context.document.querySelectorAll=()=>{throw Error('cached handler should skip DOM scan');};
  assert.equal(h.run('KickAdapter.findAndInvokeReactVolume(60)'),true);
  assert.deepEqual(JSON.parse(JSON.stringify(values)),[[40],[60]]);
});

test('known React speed setter in direct props is cached and finite-duration VOD needs no legacy URL shape',()=>{
  const h=harness(),rates=[];
  const root={isConnected:true,__reactProps$sample:{setPlaybackRate:rate=>rates.push(rate)}};
  h.context.document.querySelector=()=>root;
  assert.equal(h.run('KickAdapter.findAndInvokeReactSpeed(1.5)'),true);
  h.context.document.querySelector=()=>{throw Error('cached setter must skip DOM scan');};
  assert.equal(h.run('KickAdapter.findAndInvokeReactSpeed(2)'),true);
  assert.deepEqual(rates,[1.5,2]);
  h.context.window.location.pathname='/watch/sample';
  assert.equal(h.run('KickAdapter.isVodPage({duration:600})'),true);
  assert.equal(h.run('KickAdapter.isVodPage({duration:Infinity})'),false);
});

test('Kick speed fallback navigates two real menu levels and clicks the exact rate once', () => {
  const h = harness(); let stage = 0; const clicked = [];
  function item(name, nextStage) {
    return { textContent: name, getClientRects: () => [{}], closest: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }),
      dispatchEvent() {}, click() { clicked.push(name); stage = nextStage; } };
  }
  const settings = item('Settings', 1); settings.getAttribute = () => stage > 0 ? 'true' : 'false';
  const submenu = item('Playback Speed', 2), rate = item('1.25x', 0);
  h.context.document.querySelector = selector => selector.includes('player-settings-button') ? settings : null;
  h.context.document.querySelectorAll = () => stage === 1 ? [submenu] : stage === 2 ? [rate] : [];
  h.run('KickAdapter.findIvsPlayer = () => ivs; KickAdapter.syncKickPlayerSpeed(1.25, video)');
  h.flush(); h.flush();
  assert.deepEqual(h.ivsRates, [1.25]);
  assert.deepEqual(clicked, ['Settings', 'Playback Speed', '1.25x']);
  assert.equal(h.logs.filter(log => log.event === 'KICK_SPEED_UI_INVOKED').length, 1);
  assert.equal(h.timers.size, 0);
});

// Kick's own controls draw the values of one store. Components hold it as [selection, [getState, getInitialState, selector, isEqual]].
function kickStore(h, player) {
  const state = { ivsLivestreamPlayer: player, volume: 0.5, playbackRate: 1,
    setVolume: value => { state.volume = value; }, setPlaybackRate: rate => { state.playbackRate = rate; } };
  const store = { getState: () => state, getInitialState: () => state }; let strangers = 0;
  const hook = (deps, next = null) => ({ memoizedState: [[() => {}, () => {}], deps], next });
  const component = { memoizedState: hook([() => { strangers++; }, 1], hook([store.getState, store.getInitialState, () => {}, undefined])) };
  h.context.video.__reactFiber$sample = { memoizedState: null, return: { memoizedState: null, return: component } };
  h.context.player = h.context.ivs;
  h.run('KickAdapter.findIvsPlayer = () => player');
  return { state, strangers: () => strangers };
}

test('Kick volume goes through the store its own slider draws, also while the controls are hidden', () => {
  const h = harness(), kick = kickStore(h, h.context.ivs);
  for (const [percent, volume] of [[30, 0.3], [0, 0], [65, 0.65], [180, 1]]) {
    h.run(`KickAdapter.syncKickPlayerVolume(${percent}, video)`);
    assert.equal(kick.state.volume, volume);
  }
  assert.equal(kick.strangers(), 0, 'functions of other hooks are not called');
});

test('Kick speed goes through the store its own menu draws, and no site menu is opened', () => {
  const h = harness(), kick = kickStore(h, h.context.ivs); h.context.video.duration = 600;
  h.run('KickAdapter.syncKickPlayerSpeed(1.5, video)');
  assert.equal(kick.state.playbackRate, 1.5); assert.equal(h.context.video.playbackRate, 1.5);
  assert.equal(h.timers.size, 0); assert.equal(h.logs.some(log => log.event === 'KICK_SPEED_UI_UNAVAILABLE'), false);
});

test('a Kick store that holds another player is left alone and the player API is used', () => {
  const h = harness(), kick = kickStore(h, {}), levels = [];
  h.context.ivs.setVolume = value => levels.push(value);
  h.run('KickAdapter.syncKickPlayerVolume(40, video); KickAdapter.syncKickPlayerSpeed(1.25, video)');
  assert.deepEqual([kick.state.volume, kick.state.playbackRate], [0.5, 1]);
  assert.deepEqual([levels, h.ivsRates], [[0.4], [1.25]]);
});
