// Quality lists and requests of YouTube, TRT's address fallback and Now (players/hls-youtube, players/now-trt).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const engine = require('./engine.cjs').loadEngine('players/hls-youtube', 'players/now-trt', 'players/videojs', 'players/shaka-dash-generic', 'players/libraries');

function harness(world = {}) {
  const toasts = [], suffixes = [], bandwidths = [], video = { readyState: 4, currentTime: 10, videoHeight: 480 };
  const page = { player: null };
  video.ownerDocument = { getElementById: id => id === 'movie_player' ? page.player : null, querySelector: () => null, defaultView: {} };
  const h = engine.start({ video, window: {}, HOSTNAME: 'www.trtizle.com', document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] },
    showToast: text => toasts.push(text), detectDrmStatus: media => ({ isDrm: media.drm === true }), lastCapturedTrtStreamUrl: '', getNativeQualityMenuOptions: () => [],
    requestTrtQualitySuffix: value => suffixes.push(value), requestNowBvrBandwidth: value => bandwidths.push(value), ...world });
  return { ...h, video, page, toasts, suffixes, bandwidths, json: code => JSON.parse(h.run(`JSON.stringify(${code})`)) };
}
const youTube = (video, levels, extra) => ({ getPlayerState: () => 1, getVideoElement: () => video, getAvailableQualityLevels: () => levels, ...extra });

test('YouTube levels get readable names; an unknown level keeps its own', () => {
  const h = harness(); h.page.player = youTube(h.video, ['hd1080', 'large', 'tiny', 'auto', 'hd4320']);
  assert.equal(h.run('YouTubeAdapter.matches(video)'), true);
  assert.deepEqual(h.json('YouTubeAdapter.getQualities(video).map(q => [q.id, q.height, q.raw])'),
    [['yt_hd1080', 1080, 'hd1080'], ['yt_large', 480, 'large'], ['yt_tiny', 144, 'tiny'], ['yt_auto', 0, 'auto'], ['yt_hd4320', 0, 'hd4320']]);
  assert.equal(h.run('YouTubeAdapter.getQualities(video)[4].label'), 'hd4320');
});
test('a YouTube player without levels, with an error or of another video offers nothing', () => {
  const h = harness(), list = () => h.json('YouTubeAdapter.getQualities(video)');
  h.page.player = youTube(h.video, []); assert.deepEqual(list(), []);
  h.page.player = youTube(h.video, null); assert.deepEqual(list(), []);
  h.page.player = youTube(h.video, [], { getAvailableQualityLevels() { throw Error('not ready'); } }); assert.deepEqual(list(), []);
  h.page.player = youTube({}, ['hd720']); assert.equal(h.run('YouTubeAdapter.matches(video)'), false); assert.deepEqual(list(), []);
});
test('a YouTube request names one level as both limits and is reported only when the player took it', () => {
  const h = harness(), asked = []; h.page.player = youTube(h.video, ['hd720'], { setPlaybackQualityRange: (...range) => asked.push(range) });
  assert.equal(h.run('YouTubeAdapter.applyQuality(YouTubeAdapter.getQualities(video)[0], video)'), true);
  assert.deepEqual(asked, [['hd720', 'hd720']]); assert.equal(h.toasts.length, 1);
  assert.equal(h.run("YouTubeAdapter.applyQuality({ label: 'x' }, video)"), false, 'a choice without a level');
  h.page.player.setPlaybackQualityRange = () => { throw Error('refused'); };
  assert.equal(h.run('YouTubeAdapter.applyQuality(YouTubeAdapter.getQualities(video)[0], video)'), false); assert.equal(h.toasts.length, 1);
});

test('TRT lists its address levels only for a known playlist of an unprotected video', () => {
  const h = harness(), heights = () => h.json('TrtAdapter.getQualities(video).map(q => q.height)');
  assert.deepEqual(heights(), []);
  h.world.lastCapturedTrtStreamUrl = 'https://cdn.example/film/audio.m3u8'; assert.deepEqual(heights(), []);
  h.world.lastCapturedTrtStreamUrl = 'https://cdn.example/film/master720p_001.ts'; assert.deepEqual(heights(), [1080, 720, 576, 480, 360]);
  h.video.drm = true; assert.deepEqual(heights(), []);
});
test('a TRT choice is requested and reported once; a choice that is no longer offered is refused', () => {
  const h = harness({ lastCapturedTrtStreamUrl: 'https://cdn.example/film/master.m3u8' });
  assert.equal(h.run("TrtAdapter.applyQuality({ id: 'trt_720', label: '720p', suffix: '720p' }, video)"), true);
  assert.deepEqual(h.suffixes, ['720p']); assert.equal(h.video.currentTime, 10.001, 'a tiny seek makes the player ask again');
  assert.equal(h.run("TrtAdapter.applyQuality({ id: 'trt_144', label: '144p', suffix: '144p' }, video)"), false);
  h.world.lastCapturedTrtStreamUrl = ''; assert.equal(h.run("TrtAdapter.applyQuality({ id: 'trt_720', label: '720p', suffix: '720p' }, video)"), false);
  assert.deepEqual(h.suffixes, ['720p']); assert.equal(h.toasts.length, 1);
});
test('Now asks for the chosen bandwidth and gives it back with the natural stream', () => {
  const h = harness();
  h.run('for (const item of NowTvAdapter.getQualities(video)) NowTvAdapter.applyQuality(item)');
  assert.deepEqual(h.bandwidths, [12000000, 5500000, null]);
  assert.equal(h.run('NowTvAdapter.getQualities(video)[2].height'), 480); assert.equal(h.run('NowTvAdapter.getQualities(null)[2].height'), 360);
});

test('an Hls.js player that only its library knows is found, but never one of another video', () => {
  const h = harness(), own = { media: h.video, levels: [{ height: 720 }], on() {} };
  h.video.ownerDocument.defaultView.Hls = { instances: [{ media: {}, levels: [{}] }, own] };
  assert.equal(h.run("findLibraryPlayer(video, 'hls')"), own);
  assert.equal(h.run("findLibraryPlayer(video, 'shaka')"), null);
  h.video.ownerDocument.defaultView.Hls.instances.pop(); assert.equal(h.run("findLibraryPlayer(video, 'hls')"), null);
});
