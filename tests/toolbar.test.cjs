const { test } = require('node:test');
const assert = require('node:assert/strict');

// The toolbar's placement and stepping rules are pure; the browser test covers the DOM and real input.
const { loadEngine, declarationText } = require('./engine.cjs');
const engine = loadEngine('toolbar/layout', 'ui/messages');
const start = () => engine.start().world;

test('popovers open below in the upper half of the screen and above in the lower half', () => {
  const context = start();
  assert.equal(context.toolbarOpensBelow({ top: 16, height: 44 }, 900), true);
  assert.equal(context.toolbarOpensBelow({ top: 420, height: 44 }, 900), true, 'centre 442 is still above the middle');
  assert.equal(context.toolbarOpensBelow({ top: 440, height: 44 }, 900), false, 'centre 462 is below the middle');
  assert.equal(context.toolbarOpensBelow({ top: 840, height: 44 }, 900), false);
});

test('a window narrower than the toolbar falls back to the classic panel, with a wider way back', () => {
  const context = start();
  const margin = 12;
  assert.equal(context.toolbarFitsViewport(760, 1280, true, margin), true);
  assert.equal(context.toolbarFitsViewport(760, 780, true, margin), false, 'no room once margins are counted');
  assert.equal(context.toolbarFitsViewport(760, 784, true, margin), true, 'exactly fits while shown');
  assert.equal(context.toolbarFitsViewport(760, 784, false, margin), false, 'returning needs the extra room');
  assert.equal(context.toolbarFitsViewport(760, 832, false, margin), true);
  assert.equal(context.toolbarFitsViewport(0, 300, false, margin), true, 'an unmeasured toolbar is not ruled out');
});

test('a popover stays inside the window and is placed relative to the toolbar', () => {
  const context = start();
  assert.equal(context.toolbarPopoverLeft(500, 280, 400, 1280, 12), 100);
  assert.equal(context.toolbarPopoverLeft(1100, 280, 400, 1280, 12), 588, 'pulled in from the right edge');
  assert.equal(context.toolbarPopoverLeft(-50, 280, 0, 1280, 12), 12, 'pulled in from the left edge');
});

test('the seek step and the group stepper stop or wrap as designed', () => {
  const context = start();
  assert.deepEqual([...context.TOOLBAR_SEEK_STEPS], [5, 10, 30, 60]);
  assert.equal(context.toolbarStepAfter(context.TOOLBAR_SEEK_STEPS, 10, 1), 30);
  assert.equal(context.toolbarStepAfter(context.TOOLBAR_SEEK_STEPS, 60, 1), 60, 'stops at the largest step');
  assert.equal(context.toolbarStepAfter(context.TOOLBAR_SEEK_STEPS, 5, -1), 5, 'stops at the smallest step');
  assert.equal(context.toolbarStepAfter(context.TOOLBAR_SEEK_STEPS, 7, 1, 10), 30, 'an unknown step restarts from the given default');
  assert.deepEqual([...context.TOOLBAR_SUBTITLE_STEPS], [50, 100, 250, 500, 1000]);
  assert.equal(context.toolbarStepAfter(context.TOOLBAR_SUBTITLE_STEPS, 100, 1, 100), 250);
  assert.equal(context.toolbarStepAfter(context.TOOLBAR_SUBTITLE_STEPS, 1000, 1, 100), 1000, 'stops at one second');
  assert.equal(context.toolbarStepAfter(context.TOOLBAR_SUBTITLE_STEPS, 3, -1, 100), 50, 'an unknown subtitle step restarts from 100');
  const groups = ['player', 'subtitles', 'settings', 'accessibility'];
  assert.equal(context.toolbarGroupAfter(groups, 'player', 1), 'subtitles');
  assert.equal(context.toolbarGroupAfter(groups, 'accessibility', 1), 'player', 'click wraps to the first group');
  assert.equal(context.toolbarGroupAfter(groups, 'player', -1), 'accessibility', 'the wheel can go back past the first group');
});

test('every new toolbar label has an English translation', () => {
  const context = start();
  const markup = declarationText('toolbarMarkup');
  assert.equal(markup.includes('Klasik panelde aç'), false, 'every group has its own controls now');
  for (const label of ['Ok adımı', 'Bu tercihler sayfa yenilenince sıfırlanır · klavye kısayolları: soldaki tuş simgesi', 'Hemen atla', 'Ses ve kanallar',
    'Oynatıcının bildirdiği seçenekler', 'Oynatıcı tespiti', 'Adaptör', 'Değiştir', 'Çözünürlük bekleniyor', 'Yenile',
    'Dosya yükle', 'Görünür', 'Görünüm', '− ve + adımı', 'Şu anki kayma', 'Altyazı zamanlaması', 'Altyazıyı erken göster', 'Altyazıyı geç göster',
    'Görüntü ve gece', 'Görüntü ve gece modu', 'Tümünü sıfırla', 'Filtreler', 'Gece modu', 'Ters renk', 'Tema', 'Tüm temalar', 'Yardım',
    'Bu oynatıcının kaynakları', 'Bu sayfada denenenler', 'Yaklaşık 10 sn', 'Ölç', 'Kısayollar ve izinler', 'Tuşlar ve site erişimi rehberi', 'Gizliliği koruyan teşhis raporu', 'Kaynak kodu',
    'Dil seçimi yalnızca bu sayfa açıkken tutulur.', 'Önceki', 'Sonraki', 'Sorun bildir', 'FilmDeck Hakkında']) {
    assert.ok(markup.includes(label), `${label} is used`);
    assert.ok(Object.hasOwn(context.UI_MESSAGES, label), `${label} is translated`);
  }
  for (const key of ['FilmDeck araç çubuğu', 'Kolay okunur düzen', 'Yazı ve denetim boyutu', 'Pencere bu boyut için dar','Grup: {0} · çift tıkla: liste · tekerlek: değiştir',
    'Geri sar: {0} sn', 'İleri sar: {0} sn', 'Oynatılıyor {0}', 'Klavye kısayolları açık', 'Klavye kısayolları kapalı',
    'Gizli', 'Kayma {0}', 'Altyazıyı {0} ms erken göster', 'Altyazıyı {0} ms geç göster', 'Zamanlama adımı (fare tekerleği)',
    'Altyazı dosyası yükle · .srt ve .vtt · yalnız bu sayfada tutulur', 'Altyazıyı göster veya gizle',
    'Sürdür', 'Duraklatıldı', 'Dil (fare tekerleği: önceki/sonraki)', 'Görüntü filtreleri ve gece modu', 'Tema (fare tekerleği: önceki/sonraki)', 'Sürüm {0} · GPL-3.0', 'Parlaklık', 'Kontrast', 'Doygunluk',
    'Açık tut', 'Kolay okunur düzen', 'Yüksek kontrast', 'Hareketi azalt', 'Araç çubuğu izlerken solmadan ekranda kalır',
    'Klasik paneli gösterir; araç çubuğuna oradaki Erişilebilirlik bölümünden dönülür', 'Tema renklerini geçici olarak yüksek kontrastlı renklerle değiştirir', 'Panel animasyonlarını kapatır']) {
    assert.ok(Object.hasOwn(context.UI_MESSAGES, key), `${key} is translated`);
  }
});

test('many changes in one frame redraw the toolbar once, and the next change can ask again', () => {
  const frames = [], news = [], { run } = engine.start({ requestAnimationFrame: callback => frames.push(callback), announceEvent: name => news.push(name) });
  run('for (let i = 0; i < 50; i++) scheduleToolbarSync()'); assert.equal(frames.length, 1);
  frames[0](); assert.deepEqual(news, ['toolbarStale']);
  run('scheduleToolbarSync()'); assert.equal(frames.length, 2);
});

test('the strips are placed under the bar only while the panel is visible, because a hidden bar measures 0 px high', () => {
  const placed = {}, strip = { hidden: false, offsetHeight: 33, style: { setProperty(name, value) { placed[name] = value; } } };
  const popup = { style: { display: 'none' }, getBoundingClientRect: () => ({ top: 16, height: 45 }) };
  const bar = { get offsetHeight() { return popup.style.display === 'none' ? 0 : 45; } };
  const toolbar = { classList: { toggle() {} }, querySelector: () => bar, querySelectorAll: selector => selector === '.pvc-tb-strip' ? [strip] : [] };
  const { run } = engine.start({ toolbarShown: true, toolbarGroup: 'player', visibleViewport: () => ({ width: 1200, height: 800 }),
    document: { getElementById: id => ({ 'pvc-controller-popup': popup, 'pvc-toolbar': toolbar })[id] || null } });
  run('updateToolbarSide()'); assert.deepEqual(placed, {}, 'nothing is measured while hidden');
  popup.style.display = 'block'; run('updateToolbarSide()'); assert.equal(placed.top, '53px', 'bar height plus the gap');
});
