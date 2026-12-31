const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

// D-06: the video's own tracks. Real Hls.js, Video.js and <track> paths run in media-tracks-browser.cjs;
// here the selection rules run against small fakes, including Shaka, which has no local runtime.
const root = path.join(__dirname, '..');
const { loadEngine, partText, declarationText } = require('./engine.cjs');
const trackPart = loadEngine('features/media-tracks'), libraries = loadEngine('players/libraries');
require(path.join(root, 'frame-protocol.js'));
const protocol = globalThis.NOkFrameProtocol;
const { state } = require('./frame-fixtures.cjs');
function harness(players = {}) {
  const { world: context, run } = trackPart.start({ uiLanguage: 'en', Intl, uiText: text => text.replace(/^Parça (\d+)$/, 'Track $1'),
    findLibraryPlayer: (_video, kind) => players[kind] || null, findVideoJsPlayer: () => players.vjs || null, findJwPlayer: () => players.jw || null,
    findYouTubeOwner: () => players.youtube || null });
  return { context, run: (text, values = {}) => { Object.assign(context, values); return run(text); } };
}
const plain = value => JSON.parse(JSON.stringify(value));

test('Hls.js tracks come first, with names, languages or a numbered fallback', () => {
  const hls = { audioTracks: [{ name: 'Türkçe', lang: 'tr' }, { name: '', lang: 'en' }, { name: '', lang: '' }], audioTrack: 1,
    subtitleTracks: [{ name: 'English', lang: 'en' }], subtitleTrack: -1, subtitleDisplay: true };
  const h = harness({ hls, vjs: { audioTracks: () => [{}, {}] } });
  const tracks = plain(h.run('readMediaTracks(video, null)', { video: { textTracks: [] } }));
  assert.equal(tracks.source, 'hls');
  assert.deepEqual(tracks.audio.map(item => [item.label, item.active]), [['Türkçe', false], ['English', true], ['Track 3', false]]);
  for (const [i, item] of tracks.audio.entries()) assert.match(item.key, new RegExp(`^hls:a:${i}:[0-9a-z]{1,7}$`), 'index plus fingerprint');
  assert.deepEqual(tracks.text.map(item => [item.label, item.active]), [['English', false]]);
  assert.equal(h.run('selectMediaTrack(video, null, key)', { key: tracks.audio[2].key }), true); assert.equal(hls.audioTrack, 2);
  hls.subtitleDisplay = false;
  assert.equal(h.run('selectMediaTrack(video, null, key)', { key: tracks.text[0].key }), true); assert.equal(hls.subtitleTrack, 0); assert.equal(hls.subtitleDisplay, true);
  assert.equal(h.run('selectMediaTrack(video, null, "hls:t:-1")'), true); assert.equal(hls.subtitleTrack, -1);
});

// A small JW Player 8 stand-in: the public API calls FilmDeck uses, and its caption list's own "Off" entry first.
function jwFake() {
  return { audioTrack: 0, captions: 0,
    getAudioTracks() { return [{ name: 'Türkçe', language: 'tr' }, { name: 'English', language: 'en' }]; },
    getCurrentAudioTrack() { return this.audioTrack; }, setCurrentAudioTrack(index) { this.audioTrack = index; },
    getCaptionsList() { return [{ id: 'off', label: 'Off' }, { id: 'c1', label: 'Türkçe', language: 'tr' }, { id: 'c2', label: '', language: 'en' }]; },
    getCurrentCaptions() { return this.captions; }, setCurrentCaptions(index) { this.captions = index; } };
}

test('JW Player tracks come through its own API, before an Hls.js it may run inside (v0.8.7.1)', () => {
  const jw = jwFake(), hls = { audioTracks: [{ name: 'X' }, { name: 'Y' }], audioTrack: 0, subtitleTracks: [], subtitleTrack: -1 };
  const h = harness({ jw, hls });
  const tracks = plain(h.run('readMediaTracks(video, null)', { video: { textTracks: [] } }));
  assert.equal(tracks.source, 'jw');
  assert.deepEqual(tracks.audio.map(item => [item.label, item.active]), [['Türkçe', true], ['English', false]]);
  assert.deepEqual(tracks.text.map(item => [item.label, item.active]), [['Türkçe', false], ['English', false]], '"Off" is not a track');
  for (const item of [...tracks.audio, ...tracks.text]) assert.ok(protocol.cleanCommand({ name: 'media-track', value: item.key, owner: 'a'.repeat(32), revision: 1 }), item.key);
  assert.equal(h.run('selectMediaTrack(video, null, key)', { key: tracks.audio[1].key }), true); assert.equal(jw.audioTrack, 1);
  assert.equal(h.run('selectMediaTrack(video, null, key)', { key: tracks.text[1].key }), true); assert.equal(jw.captions, 2, 'JW index counts its "Off" entry');
  assert.equal(h.run('readMediaTracks(video, null)').text[1].active, true);
  assert.equal(h.run('selectMediaTrack(video, null, "jw:t:-1")'), true); assert.equal(jw.captions, 0);
  assert.equal(h.run('selectMediaTrack(video, null, "jw:a:-1")'), false); assert.equal(hls.audioTrack, 0, 'its Hls.js is left alone');
  // One audio track and no captions: nothing to choose, the next source is asked.
  const quiet = Object.assign(jwFake(), { getAudioTracks: () => [{ name: 'Only' }], getCaptionsList: () => [{ id: 'off', label: 'Off' }] });
  assert.equal(harness({ jw: quiet }).run('readMediaTracks(video, null)', { video: { audioTracks: [], textTracks: [] } }).source, 'native');
});

// A YouTube player stand-in with the shapes measured on the real site: audio items answer getLanguageInfo(), captions go
// through get/setOption, and an automatic caption is chosen only with the list's own item.
function youtubeFake({ audio = 21, text = 26 } = {}) {
  const languages = Array.from({ length: audio }, (_, i) => ({ id: `251;${i}`, getLanguageInfo: () => ({ id: `l${i}.3`, name: i ? `Dub ${i}` : 'English original' }) }));
  const captions = Array.from({ length: text }, (_, i) => i === text - 1
    ? { vss_id: 'a.en', languageCode: 'en', kind: 'asr', displayName: 'English (auto-generated)' }
    : { vss_id: `.l${i}`, languageCode: `l${i}`, displayName: `Caption ${i}` });
  const classes = new Set();
  return { audio: 0, caption: {}, classes, captions, languages, classList: { contains: name => classes.has(name) },
    getAvailableAudioTracks: () => languages, getAudioTrack() { return languages[this.audio]; },
    setAudioTrack(item) { this.audio = languages.indexOf(item); return this.audio >= 0; },
    getOption(module, name) { return module !== 'captions' ? undefined : name === 'tracklist' ? captions : this.caption; },
    setOption(module, name, value) { if (module === 'captions' && name === 'track') this.caption = value; } };
}

test('YouTube audio languages and captions come through its own player, long lists included', () => {
  const youtube = youtubeFake(), h = harness({ youtube });
  const read = () => plain(h.run('readMediaTracks(video, null)', { video: { textTracks: [] } }));
  const tracks = read();
  assert.equal(tracks.source, 'youtube');
  assert.equal(tracks.audio.length, 21, 'every audio language is listed'); assert.equal(tracks.text.length, 26);
  assert.deepEqual([tracks.audio[0].label, tracks.audio[0].active, tracks.audio[19].label], ['English original', true, 'Dub 19']);
  assert.deepEqual([tracks.text[25].label, tracks.text.some(item => item.active)], ['English (auto-generated)', false], 'captions start off');
  for (const item of [...tracks.audio, ...tracks.text]) assert.ok(protocol.cleanCommand({ name: 'media-track', value: item.key, owner: 'a'.repeat(32), revision: 1 }), item.key);
  assert.equal(h.run('selectMediaTrack(video, null, key)', { key: tracks.audio[19].key }), true); assert.equal(youtube.audio, 19);
  assert.equal(read().audio[19].active, true);
  assert.equal(h.run('selectMediaTrack(video, null, key)', { key: tracks.text[25].key }), true);
  assert.equal(youtube.caption, youtube.captions[25], 'the list\'s own item: a copy would select the normal English caption');
  assert.deepEqual(read().text.filter(item => item.active).map(item => item.label), ['English (auto-generated)']);
  assert.equal(h.run('selectMediaTrack(video, null, "youtube:t:-1")'), true); assert.deepEqual(plain(youtube.caption), {});
  assert.equal(h.run('selectMediaTrack(video, null, "youtube:a:-1")'), false);
});

test('during a YouTube ad nothing is listed and an old key chooses nothing: the captions are the ad\'s then', () => {
  const youtube = youtubeFake(), h = harness({ youtube });
  const before = plain(h.run('readMediaTracks(video, null)', { video: { textTracks: [] } }));
  youtube.classes.add('ad-showing');
  const during = plain(h.run('readMediaTracks(video, null)'));
  assert.deepEqual(during, { source: 'youtube', audio: [], text: [] });
  for (const key of [before.audio[2].key, before.text[2].key, 'youtube:t:-1']) assert.equal(h.run('selectMediaTrack(video, null, key)', { key }), false, key);
  assert.equal(youtube.audio, 0); assert.deepEqual(youtube.caption, {});
  youtube.classes.clear(); assert.deepEqual(plain(h.run('readMediaTracks(video, null)')), before);
});

test('a YouTube player without these calls, or with one audio language, offers no choice', () => {
  const read = youtube => plain(harness({ youtube }).run('readMediaTracks(video, null)', { video: { textTracks: [] } }));
  assert.deepEqual(read({}), { source: 'youtube', audio: [], text: [] });
  assert.deepEqual(read(youtubeFake({ audio: 1, text: 0 })), { source: 'youtube', audio: [], text: [] });
});

test('the longest lists a player may send still pass the frame rules', () => {
  const tracks = plain(harness({ youtube: youtubeFake({ audio: 150, text: 400 }) }).run('readMediaTracks(video, null)', { video: { textTracks: [] } }));
  assert.deepEqual([tracks.audio.length, tracks.text.length], [100, 200]);
  assert.ok(protocol.cleanState(state({ mediaTracks: tracks })), 'a list the sender allows is not refused by the receiver');
});

test('the JW instance is the one whose container holds this video', () => {
  const make = (holds) => ({ getAudioTracks: () => [], getCaptionsList: () => [], getContainer: () => ({ contains: node => holds.includes(node) }) });
  const video = { closest: () => ({ id: 'player-1' }) }, other = {};
  const ours = make([video]), foreign = make([other]);
  const calls = [];
  const view = { jwplayer: id => { calls.push(id); return id === 'player-1' ? ours : foreign; } };
  const findJwPlayer = libraries.start({ window: view, document: { addEventListener() {} } }).run('findJwPlayer');
  Object.assign(video, { ownerDocument: { defaultView: view } });
  assert.equal(findJwPlayer(video), ours);
  assert.deepEqual(calls, ['player-1', undefined]);
  view.jwplayer = () => foreign; assert.equal(findJwPlayer(video), null, 'another player\'s instance is not used');
  view.jwplayer = undefined; assert.equal(findJwPlayer(video), null);
  view.jwplayer = () => { throw new Error('PRIVATE'); }; assert.equal(findJwPlayer(video), null);
});

test('a stale, foreign or malformed key changes nothing', () => {
  const hls = { audioTracks: [{ name: 'A' }, { name: 'B' }], audioTrack: 0, subtitleTracks: [], subtitleTrack: -1 };
  const h = harness({ hls });
  const real = h.run('readMediaTracks(video, null)', { video: { textTracks: [] } }).audio[1].key;
  for (const key of ['hls:a:1', 'hls:a:5:abc', 'native' + real.slice(3), 'hls:a:-1', 'hls:x:1:abc', `${real};alert(1)`, real.replace(/:[0-9a-z]+$/, ':zzzzzzz'), '', null]) {
    assert.equal(h.run('selectMediaTrack(video, null, key)', { video: { textTracks: [] }, key }), false, String(key));
  }
  assert.equal(hls.audioTrack, 0);
});

test('a reordered or replaced list refuses an old key instead of choosing another track (N-035 F1)', () => {
  const a = { id: 0, name: 'Track A', lang: 'en' }, b = { id: 1, name: 'Track B', lang: 'tr' };
  const hls = { audioTracks: [a, b], audioTrack: 0, subtitleTracks: [], subtitleTrack: -1 };
  const h = harness({ hls });
  const keyForB = h.run('readMediaTracks(video, null)', { video: { textTracks: [] } }).audio[1].key;
  hls.audioTracks = [b, a]; // Same length, same index 1, but it now holds A.
  assert.equal(h.run('selectMediaTrack(video, null, key)', { key: keyForB }), false);
  assert.equal(hls.audioTrack, 0, 'A is not chosen by B\'s old key');
  const fresh = h.run('readMediaTracks(video, null)').audio.find(item => item.label === 'Track B').key;
  assert.equal(h.run('selectMediaTrack(video, null, key)', { key: fresh }), true); assert.equal(hls.audioTrack, 0, 'the fresh key finds B at its new index');
  const video = { textTracks: [{ kind: 'subtitles', label: 'One', language: 'en', mode: 'disabled' }, { kind: 'subtitles', label: 'Two', language: 'tr', mode: 'disabled' }] };
  const native = harness();
  const keyForTwo = native.run('readMediaTracks(video, null)', { video }).text[1].key;
  video.textTracks.reverse();
  assert.equal(native.run('selectMediaTrack(video, null, key)', { key: keyForTwo }), false);
  assert.deepEqual(video.textTracks.map(track => track.mode), ['disabled', 'disabled'], 'the browser list is not touched either');
});

test('a single audio track offers no choice; the browser lists skip FilmDeck\'s own file track', () => {
  const own = { kind: 'subtitles', label: 'NOk Harici Altyazı', mode: 'hidden' };
  const video = { audioTracks: [{ label: 'Main', enabled: true }],
    textTracks: [{ kind: 'subtitles', label: 'Türkçe', language: 'tr', mode: 'disabled' }, { kind: 'metadata', label: 'cues', mode: 'hidden' },
      own, { kind: 'captions', label: '', language: 'en', mode: 'showing' }], __nokSubtitleTrack: own };
  const h = harness();
  const tracks = plain(h.run('readMediaTracks(video, null)', { video }));
  assert.equal(tracks.source, 'native'); assert.deepEqual(tracks.audio, []);
  assert.deepEqual(tracks.text.map(item => [item.label, item.active]), [['Türkçe', false], ['English', true]]);
  assert.equal(h.run('selectMediaTrack(video, null, key)', { key: tracks.text[0].key }), true);
  assert.deepEqual(video.textTracks.map(track => track.mode), ['showing', 'hidden', 'hidden', 'disabled'], 'metadata and the own track keep their modes');
  assert.equal(h.run('selectMediaTrack(video, null, "native:t:-1")'), true);
  assert.equal(video.textTracks[0].mode, 'disabled'); assert.equal(own.mode, 'hidden');
});

test('Shaka audio follows language and role; text tracks follow visibility', () => {
  const calls = [];
  const shaka = { getVariantTracks: () => [{ active: true, language: 'tr', audioRoles: ['main'] }],
    getAudioLanguagesAndRoles: () => [{ language: 'tr', role: 'main' }, { language: 'en', role: 'commentary' }],
    getTextTracks: () => [{ language: 'en', label: 'English SDH', active: true }], isTextTrackVisible: () => false,
    selectAudioLanguage: (...args) => calls.push(['audio', ...args]), selectTextTrack: track => calls.push(['text', track.label]),
    setTextTrackVisibility: on => calls.push(['visible', on]) };
  const h = harness({ shaka });
  const tracks = plain(h.run('readMediaTracks(video, null)', { video: { textTracks: [] } }));
  assert.equal(tracks.source, 'shaka');
  assert.deepEqual(tracks.audio.map(item => [item.label, item.active]), [['Turkish (main)', true], ['English (commentary)', false]]);
  assert.deepEqual(tracks.text.map(item => [item.label, item.active]), [['English SDH', false]], 'a hidden text track is not shown as chosen');
  h.run('selectMediaTrack(video, null, key)', { key: tracks.audio[1].key }); h.run('selectMediaTrack(video, null, key)', { key: tracks.text[0].key });
  h.run('selectMediaTrack(video, null, "shaka:t:-1")');
  assert.deepEqual(calls, [['audio', 'en', 'commentary'], ['text', 'English SDH'], ['visible', true], ['visible', false]]);
});

test('Shaka: an empty role matches only a variant without a role, and one item at most is chosen (N-035 F4)', () => {
  const inventory = [{ language: 'en', role: '' }, { language: 'en', role: 'commentary' }, { language: 'en', role: 'main' }];
  const read = audioRoles => {
    const shaka = { getVariantTracks: () => [{ active: true, language: 'en', audioRoles }], getAudioLanguagesAndRoles: () => inventory, getTextTracks: () => [] };
    return harness({ shaka }).run('readMediaTracks(video, null)', { video: { textTracks: [] } }).audio.map(item => item.active);
  };
  assert.deepEqual(Array.from(read(['commentary'])), [false, true, false], 'commentary playing: only commentary');
  assert.deepEqual(Array.from(read([])), [true, false, false], 'no role playing: only the empty-role entry');
  assert.deepEqual(Array.from(read(['main'])), [false, false, true]);
  assert.deepEqual(Array.from(read(['main', 'commentary'])), [false, true, false], 'never two chosen at once');
});

test('the frame bridge carries the lists and one strict command; reports never see them', () => {
  const tracks = { source: 'hls', audio: [{ key: 'hls:a:0:1k2j3h', label: 'Türkçe', active: true }, { key: 'hls:a:1:9z8y7x', label: 'English', active: false }], text: [] };
  assert.deepEqual(protocol.cleanState(state({ mediaTracks: tracks })).mediaTracks, tracks);
  for (const bad of [{ ...tracks, source: 'flash' }, { ...tracks, audio: [{ key: 'hls:a:0:1k2j3h;x', label: 'x', active: true }] },
    { ...tracks, audio: [{ key: 'hls:a:0', label: 'x', active: true }] }, { ...tracks, audio: [{ key: 'hls:a:0:1k2j3h', label: 'x'.repeat(91), active: true }] },
    { ...tracks, text: [{ key: 'hls:t:0:1k2j3h', label: 'x', active: 'yes' }] }]) {
    assert.equal(protocol.cleanState(state({ mediaTracks: bad })), null);
  }
  const command = value => protocol.cleanCommand({ name: 'media-track', owner: 'b'.repeat(32), revision: 1, value });
  assert.equal(command('vjs:t:-1').value, 'vjs:t:-1'); assert.equal(command('hls:a:1000'), null); assert.equal(command({ key: 'hls:a:0' }), null);
  assert.doesNotMatch(declarationText('buildDiagnosticPayload'), /mediaTracks|readMediaTracks/);
});

test('both layouts offer the choices and every new text is translated', () => {
  const panels = partText('panel/subtitles') + partText('panel/player') + partText('toolbar/layout'), messages = partText('ui/messages');
  for (const id of ['pvc-tb-sub-tracks', 'pvc-tb-pop-subtracks', 'pvc-tb-subtracks-list', 'pvc-tb-audio-tracks', 'pvc-tb-audio-tracks-count', 'pvc-tb-pop-audiotracks', 'pvc-tb-audiotracks-card', 'pvc-tb-audiotracks-list', 'pvc-sub-tracks-select', 'pvc-audio-tracks-select']) {
    assert.match(panels, new RegExp(`id="${id}"`), id);
  }
  for (const key of ['Ses parçası', 'Videonun kendi altyazısı', 'Videonun altyazısı', 'Kapalı', 'Parça {0}', 'Oynatıcının sunduğu parçalar; yüklediğiniz dosyadan ayrıdır.',
    'Ses parçası: {0}', 'Videonun altyazısı: {0}', 'Bu parça seçilemedi.', 'Oynatıcının bildirdiği parçalar; FilmDeck yeni parça eklemez.']) assert.ok(messages.includes(`'${key}':`), `${key} is translated`);
  // The chip's word: "Ses" alone is Volume in the dictionary, so the audio chip names itself per language.
  assert.match(partText('toolbar/tracks'), /word\.textContent = uiLanguage === 'tr' \? 'Ses' : 'Audio'/);
});
