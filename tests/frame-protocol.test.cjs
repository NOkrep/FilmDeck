const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { state, report, session, owner } = require('./frame-fixtures.cjs');
const toolbar = require('./engine.cjs').loadEngine('toolbar/layout', 'ui/messages');
const source = fs.readFileSync(path.join(__dirname, '..', 'frame-protocol.js'), 'utf8');
const context = vm.createContext({}); vm.runInContext(source, context);
const protocol = context.NOkFrameProtocol;
const json = value => JSON.parse(JSON.stringify(value));

test('protocol round-trips bounded UI state and never relays extra URLs, page text, position or identifiers', () => {
  const input = state({ url: 'PRIVATE_URL', currentTime: 12345, title: 'PRIVATE_TITLE' });
  input.qualities[0].source = 'PRIVATE_SOURCE'; input.candidates[0].id = 'PRIVATE_ACCOUNT';
  const cleaned = json(protocol.cleanState(input));
  assert.deepEqual(cleaned, state());
  assert.equal(JSON.stringify(cleaned).includes('PRIVATE'), false);
});

test('playlist mapping relays only fixed categories in state and diagnostics',()=>{
  for(const mapping of ['unknown','shared-playlist','distinct-playlists']){
    assert.equal(protocol.cleanState(state({playlistMapping:mapping})).playlistMapping,mapping);
    const input=report();input.quality.playlistMapping=mapping;input.quality.playlistUrl='PRIVATE_SOURCE';
    assert.equal(protocol.cleanReport(input).quality.playlistMapping,mapping);
    assert.equal(JSON.stringify(protocol.cleanReport(input)).includes('PRIVATE'),false);
  }
  assert.equal(protocol.cleanState(state({playlistMapping:'https://private.invalid/secret'})),null);
  const input=report();input.quality.playlistMapping='PRIVATE_SOURCE';assert.equal(protocol.cleanReport(input),null);
});

test('state rejects unknown enums, nonfinite values, out-of-range controls and unbounded lists', () => {
  for (const extra of [{ adapter: 'PRIVATE_LABEL' }, { requestedRate: 16 }, { requestedIndex: 128 }, { height: Infinity }, { fullscreen: 1 }, { hudCollapsed: 'true' },
    { qualities: Array.from({ length: 129 }, () => ({ height: 720, bitrate: 0 })) }, { candidates: Array.from({ length: 33 }, () => ({ height: 720 })) }]) {
    assert.equal(protocol.cleanState(state(extra)), null);
  }
  assert.equal(protocol.cleanState(state({ appearance: { fontSize: 200, bottom: 8, background: 82, color: 'white' } })), null);
});

test('commands reconstruct only known fields and enforce owner, revision and control bounds', () => {
  const input = { name: 'speed', owner, revision: 3, value: 1.5, url: 'SECRET', arbitraryMethod: 'fetch' };
  assert.deepEqual(json(protocol.cleanCommand(input)), { name: 'speed', owner, revision: 3, value: 1.5 });
  for (const name of ['fetch', '__proto__', 'constructor', 'evaluate', 'toString']) assert.equal(protocol.cleanCommand({ ...input, name }), null);
  for (const extra of [{ owner: 'PRIVATE_ID' }, { value: 16 }, { value: NaN }, { revision: 1.5 }, { revision: 2147483648 }]) assert.equal(protocol.cleanCommand({ ...input, ...extra }), null);
  assert.equal(protocol.cleanCommand({...input,name:'hud-collapsed',value:'true'}),null);
  assert.equal(protocol.cleanCommand({...input,name:'hud-collapsed',value:true}).value,true);
});

test('panel placement travels only as bounded ratios', () => {
  const input = { name: 'hud-placement', owner, revision: 3 };
  assert.deepEqual(json(protocol.cleanCommand({ ...input, value: { x: .25, y: 1, url: 'SECRET' } })).value, { x: .25, y: 1 });
  for (const value of [null, { x: 1.5, y: 0 }, { x: -.1, y: 0 }, { x: 0 }, { x: '0', y: 0 }, { x: NaN, y: 0 }]) assert.equal(protocol.cleanCommand({ ...input, value }), null);
  assert.deepEqual(json(protocol.cleanState(state({ hudPlacement: { x: .5, y: .5, label: 'SECRET' } }))).hudPlacement, { x: .5, y: .5 });
  assert.equal(protocol.cleanState(state({ hudPlacement: null })).hudPlacement, null);
  assert.equal(protocol.cleanState(state({ hudPlacement: { x: 2, y: 0 } })), null);
});

test('subtitle transfer is explicit, bounded, sorted plain cue data with no filenames or source metadata', () => {
  const cue = { start: 1, end: 2, text: '<b>plain</b>', filename: 'PRIVATE_NAME' };
  const command = protocol.cleanCommand({ name: 'subtitle-load', owner, revision: 1, value: [cue] });
  assert.deepEqual(json(command.value), [{ start: 1, end: 2, text: '<b>plain</b>' }]);
  for (const cues of [[], [{ start: 2, end: 1, text: 'x' }], [{ start: 3, end: 4, text: 'x' }, cue], [{ ...cue, text: 'x'.repeat(2001) }],
    Array.from({ length: 20001 }, () => cue)]) assert.equal(protocol.cleanCues(cues), undefined);
});

test('report relay strips comments, deletion preferences, DOM/URL extras and free event details', () => {
  const input = report({ userComments: 'PRIVATE_COMMENT', deleteAfterResolutionRequested: true, href: 'PRIVATE_URL',
    recentEvents: [{ ageSeconds: 5, level: 'INFO', event: 'SPEED_REQUESTED', details: { rate: 1.5, url: 'PRIVATE_EVENT' } }] });
  const cleaned = json(protocol.cleanReport(input));
  assert.equal(JSON.stringify(cleaned).includes('PRIVATE'), false);
  assert.deepEqual(cleaned.recentEvents[0].details, { rate: 1.5 });
  assert.equal(cleaned.userComments, undefined); assert.equal(cleaned.deleteAfterResolutionRequested, undefined);
  input.recentEvents[0].ageSeconds = 1; assert.equal(protocol.cleanReport(input), null);
  const seek = delta => protocol.cleanReport(report({ recentEvents: [{ ageSeconds: 5, level: 'INFO', event: 'SEEK_REQUESTED', details: { delta } }] }));
  assert.deepEqual(json(seek(60)).recentEvents[0].details, { delta: 60 }); assert.equal(seek(61), null);
  assert.equal(protocol.cleanReport(report({ platform: 'PRIVATE_DOMAIN' })), null);
  // Track inventory: counts and fixed library names only (v0.8.6.2).
  assert.deepEqual(protocol.cleanReport(report()).playerLibraries, ['jwplayer']);
  assert.equal(protocol.cleanReport(report({ trackInventory: { source: 'jw', audioCount: '2-4', textCount: '5+', trackElementCount: '0', nativeAudioApi: false } })).trackInventory.source, 'jw');
  assert.equal(protocol.cleanReport(report({ trackInventory: { source: 'youtube', audioCount: '5+', textCount: '5+', trackElementCount: '0', nativeAudioApi: false } })).trackInventory.source, 'youtube');
  for (const bad of [{ playerLibraries: ['PRIVATE_LIB'] }, { playerLibraries: 'jwplayer' },
    { trackInventory: { source: 'native', audioCount: 2, textCount: '0', trackElementCount: '0', nativeAudioApi: false } },
    { trackInventory: { source: 'native', audioCount: '0', textCount: '0', trackElementCount: '0' } },
    { trackInventory: { source: 'PRIVATE', audioCount: '0', textCount: '0', trackElementCount: '0', nativeAudioApi: false } }]) {
    assert.equal(protocol.cleanReport(report(bad)), null);
  }
  const labelled = report(); labelled.trackInventory.label = 'PRIVATE_LABEL';
  assert.equal(JSON.stringify(protocol.cleanReport(labelled)).includes('PRIVATE'), false);
});

test('reply relay permits only fixed codes and validated diagnostic payloads', () => {
  const cleaned = protocol.cleanReply({ id: 1, owner, ok: true, code: 'ok', report: report(), privateText: 'PRIVATE' });
  assert.equal(cleaned.report.frame.context, 'iframe');
  assert.equal(JSON.stringify(cleaned).includes('PRIVATE'), false);
  const preferences = { theme: 'atlas', layout: 'toolbar', group: 'player', tab: 'player', keepVisible: true, textScale: 100, highContrast: false, reduceMotion: true };
  assert.deepEqual({ ...protocol.cleanCommand({ name: 'hud-preferences', value: preferences, owner, revision: 1 }).value }, preferences);
  assert.equal(protocol.cleanCommand({ name: 'hud-preferences', value: { ...preferences, theme: 'https://private.invalid/' }, owner, revision: 1 }), null);
  assert.equal(protocol.cleanCommand({ name: 'hud-preferences', value: { ...preferences, textScale: 110 }, owner, revision: 1 }), null);
  assert.equal(protocol.cleanCommand({ name: 'hud-preferences', value: { ...preferences, layout: 'https://private.invalid/' }, owner, revision: 1 }), null);
  for (const step of [-1000, -250, -50, 0, 50, 250, 1000]) assert.equal(protocol.cleanCommand({ name: 'subtitle-offset', value: step, owner, revision: 1 }).value, step);
  for (const step of [200, 5000, 0.5]) assert.equal(protocol.cleanCommand({ name: 'subtitle-offset', value: step, owner, revision: 1 }), null);
  // Every seek the toolbar offers must cross into an embedded player's frame: 5 s and 60 s steps were dropped there (v0.8.7.1).
  const { run } = toolbar.start({ LOOP_QUICK_SECONDS: [] }), steps = run('TOOLBAR_SEEK_STEPS');
  const jumps = [...run('toolbarMarkup()').matchAll(/data-pvc-seek="(-?\d+)"/g)].map(match => Number(match[1]));
  assert.ok(jumps.length > 0);
  for (const step of [...steps.flatMap(value => [value, -value]), ...jumps, -10, 10, -30, 30]) assert.equal(protocol.cleanCommand({ name: 'seek', value: step, owner, revision: 1 })?.value, step, `seek ${step}`);
  for (const step of [0, 15, -61, 120, 0.5, '10']) assert.equal(protocol.cleanCommand({ name: 'seek', value: step, owner, revision: 1 }), null);
  assert.equal(protocol.cleanState({ ...state(), hudPreferences: { ...preferences, theme: 'x'.repeat(33) } }), null);
  assert.deepEqual(Object.keys(protocol.cleanState({ ...state(), hudPreferences: { ...preferences, privateText: 'PRIVATE' } }).hudPreferences).sort(), Object.keys(preferences).sort());
  assert.equal(protocol.cleanCommand({ name: 'ping', owner, revision: 1 }), null, 'the one-shot measurement is gone (v0.8.10); sources measure instead');
  assert.deepEqual(Object.keys(protocol.cleanReply({ id: 1, owner, ok: true, code: 'ok', ms: 40, pingStatus: 'https://private.invalid/' })).sort(), ['code', 'id', 'ok', 'owner']);
  assert.equal(protocol.cleanReply({ id: 1, owner, ok: true, code: 'ok', report: {} }), null);
  for(const code of ['activation-required','policy-blocked','not-ready'])assert.equal(protocol.cleanReply({id:1,owner,ok:false,code}).code,code);
  assert.equal(protocol.cleanReply({id:1,owner,ok:false,code:'PRIVATE_EXCEPTION'}),null);
});

test('PiP failure categories cross frames without copying exception messages or arbitrary details',()=>{
  const recentEvents=['PIP_ACTIVATION_REQUIRED','PIP_POLICY_BLOCKED','PIP_NOT_READY','PIP_UNSUPPORTED'].map(event=>({ageSeconds:0,level:'WARN',event,details:{message:'PRIVATE_URL',stack:'PRIVATE_STACK'}}));
  const cleaned=protocol.cleanReport(report({recentEvents}));
  assert.equal(cleaned.recentEvents.length,4);assert.equal(JSON.stringify(cleaned).includes('PRIVATE'),false);
});

test('ephemeral session tokens are validated, unique and module reinjection preserves the frozen API', () => {
  assert.equal(protocol.cleanSession(session), session);
  assert.equal(protocol.cleanSession('https://PRIVATE'), null);
  assert.notEqual(protocol.newSession(), protocol.newSession());
  assert.ok(protocol.cleanSession(protocol.newSession()));
  assert.ok(Object.isFrozen(protocol));
  vm.runInContext(source, context); assert.equal(context.NOkFrameProtocol, protocol);
});
