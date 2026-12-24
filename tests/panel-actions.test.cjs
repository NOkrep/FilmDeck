// What a control of the panel does when it is used: the small bar's buttons, a jump and loading a subtitle file.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadEngine } = require('./engine.cjs');
const header = loadEngine('panel/header', 'media/audio'), subtitles = loadEngine('panel/subtitles', 'subtitles/state', 'subtitles/parse-look', 'subtitles/encoding');

function popupOf() {
  const found = new Map();
  const element = () => ({ style: {}, listeners: {}, classes: new Set(), attributes: {}, addEventListener(type, callback) { this.listeners[type] = callback; },
    classList: { add() {}, toggle() {} }, setAttribute(name, value) { this.attributes[name] = value; } });
  return { style: {}, querySelector: id => found.get(id) || found.set(id, element()).get(id) };
}
const click = target => target.onclick({ stopPropagation() {}, currentTarget: target });

function headerHarness({ video = { paused: true, currentTime: 50, play: async () => {}, pause() {} }, player = null, remote = null } = {}) {
  const popup = popupOf(), markup = [], toasts = [], sent = [];
  const { run } = header.start({ popup, document: { getElementById: () => null }, window: {}, uiLanguage: 'tr', FinalizationRegistry, WeakRef,
    remotePresentation: remote, remoteControl: (...args) => sent.push(args), findVideoAndPlayer: () => ({ video, player }), addDiagnosticLog() {}, showToast: text => toasts.push(text),
    uiLabel: (icon, text) => `${icon}:${text}`, setUiMarkup: (element, html) => markup.push(html), localizeUi() {} });
  run('setupPanelHeader(popup)');
  return { press: id => click(popup.querySelector(id)), video, run, markup, toasts, sent };
}
test('the small bar shows the state after its play button, and stays as it is when nothing played', () => {
  const h = headerHarness(); h.press('#pvc-mini-play-pause'); assert.deepEqual(h.markup, ['pause:Duraklat']);
  h.video.paused = false; h.press('#pvc-mini-play-pause'); assert.deepEqual(h.markup, ['pause:Duraklat', 'play:Oynat']);
  const empty = headerHarness({ video: null }); empty.press('#pvc-mini-play-pause'); assert.deepEqual(empty.markup, [], 'no video');
  const frame = headerHarness({ remote: {} }); frame.press('#pvc-mini-play-pause');
  assert.deepEqual(frame.markup, [], 'the frame reports its own state'); assert.deepEqual(frame.sent, [['play']]);
});
test('a jump goes through the player when it has its own clock, and never before the start', () => {
  const plain = headerHarness(); plain.press('#pvc-mini-seek-p10'); assert.equal(plain.video.currentTime, 60);
  plain.video.currentTime = 4; plain.press('#pvc-mini-seek-m10'); assert.equal(plain.video.currentTime, 0);
  let clock = 300; const player = { currentTime(value) { if (value !== undefined) clock = value; return clock; } };
  const own = headerHarness({ player }); own.press('#pvc-mini-seek-m10');
  assert.equal(clock, 290); assert.equal(own.video.currentTime, 50, 'the player moves its video itself'); assert.equal(own.toasts.length, 1);
  assert.equal(headerHarness({ video: null }).run('seekBy(10)'), false);
  const frame = headerHarness({ remote: {} }); assert.equal(frame.run('seekBy(10)'), true); assert.deepEqual(frame.sent, [['seek', 10]]);
});

function subtitleHarness({ remote = null, reply = { ok: true } } = {}) {
  const popup = popupOf(), toasts = [], sent = [], drawn = [], video = {}; let file = '';
  class FileReader { readAsArrayBuffer() { this.onload({ target: { result: file } }); } }
  const { run } = subtitles.start({ popup, video, FileReader, TextDecoder, Uint8Array, ArrayBuffer, navigator: { languages: ['en'] }, document: { getElementById: () => null },
    remotePresentation: remote, remoteControl: async (...args) => { sent.push(args); return reply; }, findVideoAndPlayer: () => ({ video }), showToast: text => toasts.push(text),
    setUiText: (element, text) => { if (element) element.text = text; }, addDiagnosticLog() {}, updateSubtitleDriftControls() {}, resetIdleTimer() {}, bindSubtitleOffsetInput() {}, bindSubtitleLinePicker() {},
    monitorVideoResolution: value => drawn.push(value), injectNativeTextTrackCues: value => drawn.push(value), renderCustomSubtitleCue: value => drawn.push(value) });
  run('setupPanelSubtitles(popup)');
  const load = async text => { file = new TextEncoder().encode(text).buffer; popup.querySelector('#pvc-sub-file-input').listeners.change({ target: { files: [{ name: 'a.srt', size: 10 }] } }); await new Promise(setImmediate); };
  return { load, run, popup, toasts, sent, drawn, video };
}
const FILE = '1\n00:00:01,000 --> 00:00:02,000\nHello\n';
test('a subtitle file is drawn on this page, or sent to the frame that holds the player', async () => {
  const own = subtitleHarness(); await own.load(FILE);
  assert.deepEqual(own.drawn, [own.video, own.video, own.video]); assert.deepEqual(own.sent, []); assert.match(own.toasts.at(-1), /1 satır/);
  const frame = subtitleHarness({ remote: {} }); await frame.load(FILE);
  assert.deepEqual(frame.drawn, [], 'this page has no player to draw on'); assert.equal(frame.sent[0][0], 'subtitle-load'); assert.equal(frame.sent[0][1].length, 1);
  assert.match(frame.toasts.at(-1), /1 satır/);
  const refused = subtitleHarness({ remote: {}, reply: { ok: false } }); await refused.load(FILE);
  assert.match(refused.toasts.at(-1), /uygulayamadı/);
});
test('a file without cues says so and keeps the earlier lines', async () => {
  const h = subtitleHarness(); await h.load(FILE); await h.load('nothing here');
  assert.equal(h.run('customSubtitleCues.length'), 1); assert.equal(h.run('subtitleLoadStatus'), 'empty');
  assert.match(h.toasts.at(-1), /geçerli zamanlanmış satır bulunamadı/); assert.equal(h.drawn.length, 3, 'nothing is drawn again');
});
