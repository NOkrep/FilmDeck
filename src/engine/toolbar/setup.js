import { EXTENSION_VERSION, FILMDECK_LOGO_URL } from '../core/intro.js';
import { localizeUi, setUiAttribute, setUiLanguage, setUiMarkup, setUiText, uiLanguage, uiPercent } from '../ui/messages.js';
import { clampPopupToViewport, EDGE_MARGIN, visibleViewport } from '../ui/viewport.js';
import { hotkeysEnabled, hudAccessibility, hudLayout, toolbarGroup, toolbarShown } from '../ui/preferences.js';
import { resetIdleTimer } from '../ui/idle.js';
import { currentUiThemeId, setUiTheme, UI_THEMES } from '../ui/themes.js';
import { setUiTip } from '../ui/tooltip.js';
import {
  customSubtitleCues, subtitleAppearance, subtitleDrift, subtitleOffsetMs, subtitleOverlayEnabled
} from '../subtitles/state.js';
import { remotePresentation } from '../frames/link.js';
import { syncHudPreferences } from '../ui/accessibility.js';
import { buildSwitchRow, setHotkeysEnabled } from '../ui/switches.js';
import { controlledVideo, findVideoAndPlayer } from '../media/discovery.js';
import { togglePictureInPicture } from '../features/pip.js';
import { scheduleVideoFilterUpdate, videoFilterState } from '../features/filters.js';
import { setSubtitleAppearance } from '../subtitles/parse-look.js';
import { subtitleOffsetText } from '../subtitles/timing.js';
import { bindSubtitleLinePicker, bindSubtitleOffsetInput, shiftSubtitleSync } from '../subtitles/overlay.js';
import { setSpeed } from '../media/speed.js';
import { seekBy, setAudioMode, setAudioVolume, togglePlayback, updateVolumeSliderVisualGain } from '../media/audio.js';
import { lastObservedResolution } from '../quality/watch.js';
import { showDrmInfoModal } from '../ui/dialogs.js';
import { makeDraggable } from '../ui/placement.js';
import {
  applyToolbarLayout, bindToolbarList, closeToolbarPopover, fillToolbarList, formatToolbarRate, hideToolbarBubbleNow,
  holdToolbarBrand, markToolbarList, openToolbarPopover, paintToolbarRange, placeToolbarPopover, rememberToolbarWidth,
  scheduleEasyReadRangePaint, scheduleToolbarSync, setHudLayout, setToolbarGroup, showToolbarBubble, TOOLBAR_A11Y,
  TOOLBAR_DRM_MARKS, TOOLBAR_FILTERS, TOOLBAR_GROUP_IDS, TOOLBAR_SEEK_STEPS, TOOLBAR_SUBTITLE_STEPS,
  toolbarBubbleTimer, toolbarFitsViewport, toolbarGroupAfter, toolbarMarkup, toolbarOpenPopover,
  toolbarStepAfter, toolbarWidthCache, updateToolbarModeTip, updateToolbarSide, updateToolbarStrips
} from './layout.js';
import { bindLoopBar, loopCommand, updateLoopControls } from './loop.js';
import { currentSourceView, sourceCommand, updateSourceControls } from './sources.js';
import { updateMediaTrackControls } from './tracks.js';

export let toolbarSeekStep = 10, toolbarSubtitleStep = 100;
const toolbarState = { speed: 1, volume: 100 };
export function syncToolbar() {
  const popup = document.getElementById('pvc-controller-popup'), toolbar = document.getElementById('pvc-toolbar');
  if (!popup || !toolbar) return;
  if (!toolbarShown) { updateLoopControls(); updateSourceControls(); return; }
  const byId = id => document.getElementById(id);
  const shown = (id, value) => { const node = byId(id); if (node && node.textContent !== value) node.textContent = value; };
  const slider = (id, value) => { const node = byId(id); if (node && document.activeElement !== node && node.value !== String(value)) node.value = String(value); };
  const pressed = (node, on) => { if (!node) return; node.classList.toggle('pvc-tb-on', on); node.setAttribute('aria-pressed', String(on)); };

  const speed = parseFloat(byId('pvc-hdr-speed-badge')?.textContent) || 1;
  const volume = parseInt((byId('pvc-hdr-volume-badge')?.textContent || '').replace(/[^\d-]/g, ''), 10);
  toolbarState.speed = speed; if (Number.isFinite(volume)) toolbarState.volume = volume;
  shown('pvc-tb-speed-val', formatToolbarRate(speed)); shown('pvc-tb-speed-badge', formatToolbarRate(speed)); slider('pvc-tb-speed-slider', speed);
  shown('pvc-tb-volume-val', uiPercent(toolbarState.volume)); slider('pvc-tb-volume-slider', toolbarState.volume);
  const volumeSlider = byId('pvc-tb-volume-slider');
  updateVolumeSliderVisualGain(volumeSlider, toolbarState.volume); // Thumb colour classes for boosted volume.
  paintToolbarRange(volumeSlider, toolbarState.volume / 300, toolbarState.volume > 200 ? 'var(--pvc-danger)' : toolbarState.volume > 100 ? 'var(--pvc-warning)' : 'var(--pvc-accent-ink)');
  paintToolbarRange(byId('pvc-tb-speed-slider'), (speed - 0.25) / 2.75, 'var(--pvc-accent-ink)');
  shown('pvc-tb-seek-val', `${toolbarSeekStep}s`);
  updateLoopControls();
  setUiTip(byId('pvc-tb-seek-back'), `Geri sar: ${toolbarSeekStep} sn`);
  setUiTip(byId('pvc-tb-seek-fwd'), `İleri sar: ${toolbarSeekStep} sn`);
  updateToolbarModeTip();
  toolbar.querySelectorAll('[data-pvc-speed]').forEach(button => pressed(button, Math.abs(parseFloat(button.getAttribute('data-pvc-speed')) - speed) < 0.001));
  toolbar.querySelectorAll('[data-pvc-vol]').forEach(button => pressed(button, Number(button.getAttribute('data-pvc-vol')) === toolbarState.volume));
  toolbar.querySelectorAll('[data-pvc-step]').forEach(button => pressed(button, Number(button.getAttribute('data-pvc-step')) === toolbarSeekStep));
  const mono = byId('pvc-audio-mono-btn')?.classList.contains('pvc-audio-active') === true;
  const channel = byId('pvc-tb-channel');
  if (channel && channel.getAttribute('aria-checked') !== String(mono)) channel.setAttribute('aria-checked', String(mono));
  setUiText(byId('pvc-tb-channel-val'), mono ? 'Mono' : 'Stereo');
  pressed(byId('pvc-tb-keys'), hotkeysEnabled);
  setUiTip(byId('pvc-tb-keys'), hotkeysEnabled ? 'Klavye kısayolları açık' : 'Klavye kısayolları kapalı');
  pressed(byId('pvc-tb-pip'), byId('pvc-pip-btn')?.classList.contains('pvc-btn-active') === true);

  // Quality: the classic list stays the source; the toolbar mirrors its labels and states.
  const classic = [...(byId('pvc-dynamic-quality-container')?.querySelectorAll('button') || [])];
  const list = byId('pvc-tb-quality-list');
  const signature = JSON.stringify([uiLanguage, classic.map(button => button.textContent.trim())]);
  if (list && list.__nokSignature !== signature) {
    list.__nokSignature = signature;
    setUiMarkup(list, '');
    if (!classic.length) {
      const empty = document.createElement('span'); empty.className = 'pvc-tb-note';
      setUiText(empty, 'Bu oynatıcıda kullanılabilir kalite kontrolü bulunamadı.'); list.appendChild(empty);
    }
    classic.forEach((source, index) => {
      const option = document.createElement('button');
      option.type = 'button'; option.className = 'pvc-tb-opt'; option.setAttribute('data-pvc-i18n-skip', '');
      option.textContent = source.textContent.trim(); option.__nokQualityIndex = index;
      option.addEventListener('click', event => {
        event.stopPropagation();
        byId('pvc-dynamic-quality-container')?.querySelectorAll('button')[index]?.click();
        scheduleToolbarSync();
      });
      list.appendChild(option);
    });
  }
  let chipLabel = null, pending = false;
  list?.querySelectorAll('button').forEach(option => {
    const source = classic[option.__nokQualityIndex];
    const active = source?.classList.contains('pvc-active') === true, requested = source?.classList.contains('pvc-requested') === true;
    pressed(option, active); option.classList.toggle('pvc-tb-pending', requested);
    if (active || requested) { chipLabel = option.textContent; pending = requested; }
  });
  const playing = /^(\d+)x(\d+)/.exec(lastObservedResolution || '');
  const chip = byId('pvc-tb-quality-val');
  if (chipLabel) { chip.setAttribute('data-pvc-i18n-skip', ''); shown('pvc-tb-quality-val', chipLabel); }
  else if (playing) { chip.setAttribute('data-pvc-i18n-skip', ''); shown('pvc-tb-quality-val', `${playing[2]}p`); }
  else { chip.removeAttribute('data-pvc-i18n-skip'); setUiText(chip, 'Kalite'); }
  byId('pvc-tb-quality')?.classList.toggle('pvc-tb-pending', pending);
  shown('pvc-tb-quality-status', byId('pvc-quality-status')?.textContent.trim() || '');
  shown('pvc-tb-adapter', byId('pvc-active-adapter-badge')?.textContent.trim() || '');
  const targetList = byId('pvc-tb-target-list'), classicTarget = byId('pvc-video-target');
  if (targetList && classicTarget) {
    const targetSignature = JSON.stringify([...classicTarget.options].map(option => [option.value, option.textContent]));
    if (targetList.__nokSignature !== targetSignature) {
      targetList.__nokSignature = targetSignature;
      fillToolbarList(targetList, [...classicTarget.options].map(option => ({ value: option.value, label: option.textContent.trim() })));
    }
    markToolbarList(targetList, classicTarget.value);
    shown('pvc-tb-target-val', classicTarget.selectedOptions[0]?.textContent.trim() || '');
  }
  setUiText(byId('pvc-tb-playing'), playing ? `Oynatılıyor ${playing[1]}×${playing[2]}` : 'Çözünürlük bekleniyor');
  // Play/pause follows the video (or the embedded player's reported state).
  if (toolbarGroup === 'player') {
    const playingVideo = controlledVideo?.isConnected ? controlledVideo : findVideoAndPlayer().video; // Sync runs often; reuse the chosen video.
    const pausedNow = remotePresentation ? remotePresentation.paused !== false : playingVideo?.paused !== false;
    byId('pvc-tb-play-icon').hidden = !pausedNow; byId('pvc-tb-pause-icon').hidden = pausedNow;
    setUiTip(byId('pvc-tb-playpause'), pausedNow ? 'Oynat' : 'Duraklat');
  }
  // DRM: a shield in the Playing strip (hover names it, a click explains it) and the same shield on every
  // control the protection limits (today: volume). The explanation lives only behind the strip's shield.
  const drmOn = byId('pvc-drm-status-badge')?.style.display === 'block';
  for (const id of TOOLBAR_DRM_MARKS) byId(id).hidden = !drmOn;
  // Site-specific source retry: a button in the Quality popover, announced by a small mark on the Quality button.
  const classicRetry = byId('pvc-puhu-retry-source-btn'), retryOn = !!classicRetry && !classicRetry.hidden;
  for (const id of ['pvc-tb-retry-source', 'pvc-tb-retry-note', 'pvc-tb-quality-retry']) byId(id).hidden = !retryOn;
  byId('pvc-tb-retry-source').disabled = classicRetry?.disabled === true;
  setUiTip(byId('pvc-tb-quality'), retryOn ? 'Video kalitesi (Alt+Q) · 1080p kaynağını yeniden deneme seçeneği var' : 'Video kalitesi (Alt+Q)');
  shown('pvc-tb-frameloss-text', byId('pvc-frame-loss-text')?.textContent.trim() || '');
  updateToolbarStrips();

  // Subtitles: shared state lives in the panel's variables (the embedded-player bridge updates them too).
  const subtitlesOn = subtitleOverlayEnabled !== false;
  const subToggle = byId('pvc-tb-sub-toggle');
  pressed(subToggle, subtitlesOn);
  // Both eyes are in the markup and only shown or hidden: pages with Trusted Types reject HTML strings.
  byId('pvc-tb-sub-eye').hidden = !subtitlesOn; byId('pvc-tb-sub-eye-off').hidden = subtitlesOn;    setUiText(byId('pvc-tb-sub-toggle-val'), subtitlesOn ? 'Görünür' : 'Gizli');
  const offset = Number(subtitleOffsetMs) || 0, offsetText = subtitleOffsetText(offset);
  shown('pvc-tb-sub-step-val', toolbarSubtitleStep >= 1000 ? `${toolbarSubtitleStep / 1000}s` : `${toolbarSubtitleStep}ms`);
  toolbar.querySelectorAll('[data-pvc-substep]').forEach(button => pressed(button, Number(button.getAttribute('data-pvc-substep')) === toolbarSubtitleStep));
  setUiTip(byId('pvc-tb-sub-earlier'), `Altyazıyı ${toolbarSubtitleStep} ms erken göster`);
  setUiTip(byId('pvc-tb-sub-later'), `Altyazıyı ${toolbarSubtitleStep} ms geç göster`);
  shown('pvc-tb-sub-offset-big', offsetText);
  const drifting = !!subtitleDrift?.rate;
  byId('pvc-tb-sub-offset').hidden = offset === 0 && !drifting; byId('pvc-tb-sub-dot').hidden = offset === 0 && !drifting;
  if (offset !== 0 || drifting) setUiText(byId('pvc-tb-sub-offset-val'), drifting ? `Kayma ${offsetText} · zamanla düzeltiliyor` : `Kayma ${offsetText}`);
  // The drift card mirrors the classic panel's texts, which are already in the panel language.
  const driftCancel = byId('pvc-sub-drift-cancel');
  shown('pvc-tb-sub-drift-text', byId('pvc-sub-drift-status')?.textContent.trim() || '');
  shown('pvc-tb-sub-drift-mark-val', byId('pvc-sub-drift-mark')?.textContent.trim() || '');
  shown('pvc-tb-sub-drift-cancel-val', driftCancel?.textContent.trim() || '');
  byId('pvc-tb-sub-drift-cancel').hidden = !driftCancel || driftCancel.hidden;
  const status = byId('pvc-sub-status-text')?.textContent.trim() || '';
  // A long file name is shortened, but the cue count stays visible; the whole line is in the tooltip.
  const statusParts = /^(.*?)\s*(\([^()]*\))$/.exec(status);
  shown('pvc-tb-sub-name', statusParts ? statusParts[1] : status); shown('pvc-tb-sub-count', statusParts ? ` ${statusParts[2]}` : '');
  setUiTip(byId('pvc-tb-sub-status'), status || null);
  const loaded = remotePresentation ? remotePresentation.subtitleLoaded === true : customSubtitleCues.length > 0;
  byId('pvc-tb-sub-strip').classList.toggle('pvc-tb-strip-muted', !loaded);
  updateMediaTrackControls();
  const why = byId('pvc-sub-why');
  byId('pvc-tb-sub-why-card').hidden = !why || why.hidden;
  shown('pvc-tb-sub-why', why && !why.hidden ? why.textContent.trim() : '');
  const appearance = subtitleAppearance;
  pressed(byId('pvc-tb-sub-white'), appearance.color !== 'yellow'); pressed(byId('pvc-tb-sub-yellow'), appearance.color === 'yellow');
  for (const [key, unit, min, max] of [['fontSize', 'px', 12, 48], ['bottom', '%', 0, 40], ['background', '%', 0, 100]]) {
    slider(`pvc-tb-sub-${key}`, appearance[key]); shown(`pvc-tb-sub-${key}-value`, unit === '%' ? uiPercent(appearance[key]) : `${appearance[key]}${unit}`);
    paintToolbarRange(byId(`pvc-tb-sub-${key}`), (appearance[key] - min) / (max - min), 'var(--pvc-accent-ink)');
  }

  // Settings: language, picture filters and theme read the same state as the classic Settings tab.
  shown('pvc-tb-lang-val', uiLanguage === 'en' ? 'English' : 'Türkçe');
  toolbar.querySelectorAll('[data-pvc-lang]').forEach(button => pressed(button, button.getAttribute('data-pvc-lang') === uiLanguage));
  const filters = videoFilterState;
  for (const [key, , , min, max] of TOOLBAR_FILTERS) {
    slider(`pvc-tb-filter-${key}`, filters[key]); shown(`pvc-tb-filter-${key}-value`, uiPercent(filters[key]));
    paintToolbarRange(byId(`pvc-tb-filter-${key}`), (filters[key] - min) / (max - min), 'var(--pvc-accent-ink)');
  }
  for (const [id, on] of [['pvc-tb-night', filters.nightShield], ['pvc-tb-invert', filters.invert]]) {
    const row = byId(id); if (!row) continue;
    row.classList.toggle('pvc-tb-on', on); if (row.getAttribute('aria-checked') !== String(on)) row.setAttribute('aria-checked', String(on));
  }
  byId('pvc-tb-picture-dot').hidden = !(filters.brightness !== 100 || filters.contrast !== 100 || filters.saturate !== 100 || filters.nightShield || filters.invert);
  const theme = UI_THEMES.find(item => item.id === currentUiThemeId) || UI_THEMES[0];
  shown('pvc-tb-theme-val', theme.name); shown('pvc-tb-theme-name', theme.name);
  shown('pvc-tb-theme-pos', `${UI_THEMES.indexOf(theme) + 1} / ${UI_THEMES.length}`);
  markToolbarList(byId('pvc-tb-theme-list'), theme.id);
  byId('pvc-tb-theme-note').hidden = !hudAccessibility.highContrast;
  updateSourceControls();

  for (const [key] of TOOLBAR_A11Y) {
    const button = byId(`pvc-tb-a11y-${key}`), on = key === 'easyRead' ? hudLayout === 'classic' : hudAccessibility[key] === true;
    if (!button) continue;
    button.classList.toggle('pvc-tb-on', on);
    if (button.getAttribute('aria-checked') !== String(on)) button.setAttribute('aria-checked', String(on));
  }

  // The bar's width depends on the group and the language; recheck that it still fits.
  const width = toolbar.querySelector('.pvc-tb-bar').offsetWidth;
  if (width && width !== toolbarWidthCache) {
    rememberToolbarWidth(width);
    const viewportWidth = visibleViewport().width;
    if (!toolbarFitsViewport(width, viewportWidth, true, EDGE_MARGIN)) applyToolbarLayout();
    else if (popup.getBoundingClientRect().right > viewportWidth - EDGE_MARGIN) { clampPopupToViewport(popup); updateToolbarSide(); placeToolbarPopover(); }
  }
}
// Mouse wheel over a control steps its value; a trackpad's small deltas are summed first.
function bindToolbarWheel(node, step) {
  let sum = 0;
  node.addEventListener('wheel', event => {
    event.preventDefault(); event.stopPropagation();
    sum += event.deltaMode === 0 ? event.deltaY : event.deltaY * 40;
    if (Math.abs(sum) < 40) return;
    const direction = sum < 0 ? 1 : -1; sum = 0;
    step(direction);
    resetIdleTimer(document.getElementById('pvc-controller-popup'));
  }, { passive: false });
}
export function setupCompactToolbar(popup) {
  if (document.getElementById('pvc-toolbar')) return;
  const toolbar = document.createElement('div');
  toolbar.id = 'pvc-toolbar'; toolbar.className = 'pvc-toolbar';
  setUiMarkup(toolbar, toolbarMarkup());
  toolbar.setAttribute('role', 'toolbar');
  setUiAttribute(toolbar, 'aria-label', 'FilmDeck araç çubuğu');
  popup.appendChild(toolbar);
  const byId = id => document.getElementById(id);
  const on = (id, handler) => byId(id)?.addEventListener('click', event => { event.stopPropagation(); resetIdleTimer(popup); handler(event); });
  // Buttons that carry their value in an attribute, such as data-pvc-seek="-10".
  const onEach = (name, handler) => toolbar.querySelectorAll(`[data-pvc-${name}]`).forEach(button => button.addEventListener('click', event => {
    event.stopPropagation(); resetIdleTimer(popup); handler(button.getAttribute(`data-pvc-${name}`), button);
  }));
  const brand = byId('pvc-tb-brand');
  brand.tabIndex = 0; brand.setAttribute('role', 'button');
  // Same product logo as the classic header, with the same text fallback when the image cannot load.
  if (/^(chrome|moz)-extension:\/\//.test(FILMDECK_LOGO_URL)) {
    const logo = document.createElement('img');
    logo.className = 'pvc-product-logo'; logo.alt = ''; logo.draggable = false;
    // The logo box has a fixed size and the text hides at once, so the bar keeps its width when the image arrives.
    brand.classList.add('pvc-tb-logo-ready');
    logo.addEventListener('error', () => { logo.remove(); brand.classList.remove('pvc-tb-logo-ready'); });
    logo.src = FILMDECK_LOGO_URL;
    brand.insertBefore(logo, byId('pvc-tb-brand-text'));
  }
  for (const [id, tip] of [['pvc-tb-pip', 'Resim içinde resim (Alt+P)'], ['pvc-tb-report', 'Sorun bildir'], ['pvc-tb-speed', 'Hız ([ / ], fare tekerleği)'],
    ['pvc-tb-seek-step', 'Sarma adımı (fare tekerleği)'], ['pvc-tb-volume', 'Ses (Shift+↑/↓, fare tekerleği)'], ['pvc-tb-quality', 'Video kalitesi (Alt+Q)'],
    ['pvc-tb-close', 'FilmDeck\'i kapat (Ctrl+Shift+S)'], ['pvc-tb-sub-load', 'Altyazı dosyası yükle · .srt ve .vtt · yalnız bu sayfada tutulur'],
    ['pvc-tb-sub-toggle', 'Altyazıyı göster veya gizle'], ['pvc-tb-sub-step', 'Zamanlama adımı (fare tekerleği)'], ['pvc-tb-sub-look', 'Altyazı görünümü'],
    ['pvc-tb-lang', 'Dil (fare tekerleği: önceki/sonraki)'], ['pvc-tb-picture', 'Görüntü filtreleri ve gece modu'], ['pvc-tb-theme', 'Tema (fare tekerleği: önceki/sonraki)'],
    ['pvc-tb-sources', 'Kaynakların yanıt süresi; ağ pingi değildir'], ['pvc-hdr-sources', 'Kaynakların yanıt süresi; ağ pingi değildir']]) setUiTip(byId(id), tip);
  for (const node of toolbar.querySelectorAll('[data-pvc-popover]')) {
    node.setAttribute('aria-haspopup', 'true'); node.setAttribute('aria-expanded', 'false');
    node.addEventListener('click', event => { event.stopPropagation(); resetIdleTimer(popup); openToolbarPopover(node.getAttribute('data-pvc-popover')); });
  }
  for (const panel of toolbar.querySelectorAll('.pvc-tb-popover')) panel.setAttribute('role', 'group');
  byId('pvc-tb-seek')?.setAttribute('role', 'group');

  // FilmDeck name: hover or focus shows the close bubble; pressing to drag hides it.
  brand.addEventListener('mouseenter', () => showToolbarBubble(true));
  brand.addEventListener('mouseleave', () => showToolbarBubble(false));
  brand.addEventListener('focus', () => showToolbarBubble(true));
  brand.addEventListener('blur', event => { if (event.relatedTarget?.id !== 'pvc-tb-close') showToolbarBubble(false); });
  brand.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault(); event.stopPropagation(); showToolbarBubble(true); byId('pvc-tb-close').focus();
  });
  brand.addEventListener('mousedown', event => {
    if (event.button !== 0) return;
    holdToolbarBrand(true); hideToolbarBubbleNow(); closeToolbarPopover();
    // After the drop the bubble waits for the next hover, so it does not pop up under the released pointer.
    window.addEventListener('mouseup', () => setTimeout(() => { holdToolbarBrand(false); updateToolbarSide(); placeToolbarPopover(); }, 0), { capture: true, once: true });
  });
  const bubble = byId('pvc-tb-bubble');
  bubble.addEventListener('mouseenter', () => clearTimeout(toolbarBubbleTimer));
  bubble.addEventListener('mouseleave', () => showToolbarBubble(false));
  byId('pvc-tb-close').addEventListener('blur', event => { if (event.relatedTarget !== brand) showToolbarBubble(false); });
  on('pvc-tb-close', () => { hideToolbarBubbleNow(); byId('pvc-close-popup-btn')?.click(); });
  makeDraggable(popup, brand);

  on('pvc-tb-pip', () => togglePictureInPicture());
  on('pvc-tb-keys', () => setHotkeysEnabled(!hotkeysEnabled));
  on('pvc-tb-report', () => byId('pvc-report-err-btn')?.click());
  on('pvc-tb-refresh', () => byId('pvc-refresh-res-btn')?.click());
  on('pvc-tb-playpause', () => { togglePlayback(); scheduleToolbarSync(); });
  on('pvc-tb-drm', () => showDrmInfoModal());
  setUiTip(byId('pvc-tb-drm'), 'DRM korumalı akış: kalkanlı ayarlar sınırlı · ayrıntı için tıkla');
  on('pvc-tb-retry-source', () => { byId('pvc-puhu-retry-source-btn')?.click(); scheduleToolbarSync(); });
  // Alert strips answer through the classic buttons, so the panel's own logic decides what happens next.
  on('pvc-tb-rescan', () => byId('pvc-rescan-btn')?.click());
  on('pvc-tb-waiting-report', () => byId('pvc-quick-report-btn')?.click());
  on('pvc-tb-frameloss-yes', () => { byId('pvc-frame-loss-yes')?.click(); scheduleToolbarSync(); });
  on('pvc-tb-frameloss-no', () => { byId('pvc-frame-loss-no')?.click(); scheduleToolbarSync(); });
  // Media play/pause events do not touch the panel, so they ask for a sync themselves.
  for (const type of ['play', 'pause']) document.addEventListener(type, () => scheduleToolbarSync(), true);
  on('pvc-tb-seek-back', () => seekBy(-toolbarSeekStep));
  on('pvc-tb-seek-fwd', () => seekBy(toolbarSeekStep));
  // Loop / A–B (Y4): the two times mark A and B at the current time; the icon pauses and resumes a set loop (v0.8.8.1); only the arrow opens the popover.
  on('pvc-tb-loop-menu', () => loopCommand('toggle'));
  on('pvc-tb-loop-toggle', () => loopCommand('toggle'));
  on('pvc-tb-loop-a', () => loopCommand('mark-a'));
  on('pvc-tb-loop-b', () => loopCommand('mark-b'));
  on('pvc-tb-loop-whole-opt', () => loopCommand('whole'));
  on('pvc-tb-loop-clear', () => loopCommand('clear'));
  onEach('loop', (command, button) => loopCommand(command, Number(button.getAttribute('data-pvc-loop-value')) || 0));
  onEach('loop-quick', value => loopCommand('quick', Number(value)));
  bindLoopBar(byId('pvc-tb-loop-bar'));
  setUiTip(byId('pvc-tb-loop-a'), 'A noktasını şu anki zamana koy');
  setUiTip(byId('pvc-tb-loop-b'), 'B noktasını şu anki zamana koy');
  setUiTip(byId('pvc-tb-loop-clear'), 'Döngüyü temizle');
  setUiTip(byId('pvc-tb-loop-arrow'), 'Döngü ayarları');
  // Stereo/Mono (user choice, 16 Nov): a sliding switch; its icons and tooltip appear on hover or keyboard focus,
  // the name beside it always shows the current mode. Click/Space flips it, ←/→ pick a side, the wheel steps.
  const channel = byId('pvc-tb-channel'), channelMono = () => channel.getAttribute('aria-checked') === 'true';
  on('pvc-tb-channel', () => setAudioMode(channelMono() ? 'stereo' : 'mono'));
  channel.addEventListener('keydown', event => {
    const side = { ArrowLeft: 'stereo', ArrowRight: 'mono' }[event.key];
    if (!side) return;
    event.preventDefault(); event.stopPropagation(); if ((side === 'mono') !== channelMono()) setAudioMode(side);
  });
  bindToolbarWheel(channel, direction => setAudioMode(direction < 0 ? 'mono' : 'stereo'));
  setUiTip(channel, 'Stereo: sol ve sağ ayrı kalır · Mono: iki kanal iki kulakta, tek kulakla dinlemeye uygun');
  on('pvc-tb-adapter-change', () => { closeToolbarPopover(); byId('pvc-change-adapter-btn')?.click(); });
  onEach('speed', value => setSpeed(parseFloat(value)));
  onEach('vol', value => setAudioVolume(Number(value)));
  onEach('seek', value => seekBy(Number(value)));
  onEach('step', value => { toolbarSeekStep = Number(value); syncToolbar(); });
  byId('pvc-tb-speed-slider').addEventListener('input', event => { event.stopPropagation(); resetIdleTimer(popup); setSpeed(parseFloat(event.target.value)); });
  byId('pvc-tb-volume-slider').addEventListener('input', event => { event.stopPropagation(); resetIdleTimer(popup); setAudioVolume(parseInt(event.target.value, 10)); });
  bindToolbarList(byId('pvc-tb-target-btn'), byId('pvc-tb-target-list'), value => {
    const classicTarget = byId('pvc-video-target'); if (!classicTarget) return;
    classicTarget.value = value; classicTarget.dispatchEvent(new Event('change'));
  });
  // Subtitles group: the same functions and buttons as the classic Subtitles tab.
  on('pvc-tb-sub-load', () => byId('pvc-sub-load-btn')?.click());
  on('pvc-tb-sub-toggle', () => { byId('pvc-sub-toggle-btn')?.click(); scheduleToolbarSync(); });
  on('pvc-tb-sub-earlier', () => { shiftSubtitleSync(-toolbarSubtitleStep); scheduleToolbarSync(); });
  on('pvc-tb-sub-later', () => { shiftSubtitleSync(toolbarSubtitleStep); scheduleToolbarSync(); });
  for (const id of ['pvc-tb-sub-reset', 'pvc-tb-sub-offset-reset']) on(id, () => { byId('pvc-sub-sync-reset')?.click(); scheduleToolbarSync(); });
  for (const id of ['mark', 'cancel']) on(`pvc-tb-sub-drift-${id}`, () => { byId(`pvc-sub-drift-${id}`)?.click(); scheduleToolbarSync(); });
  bindSubtitleOffsetInput(byId('pvc-tb-sub-offset-input'), byId('pvc-tb-sub-offset-apply'));
  bindSubtitleLinePicker(byId('pvc-tb-sub-line-search'), byId('pvc-tb-sub-lines'));
  onEach('substep', value => { toolbarSubtitleStep = Number(value); syncToolbar(); });
  bindToolbarWheel(byId('pvc-tb-sub-step'), direction => { toolbarSubtitleStep = toolbarStepAfter(TOOLBAR_SUBTITLE_STEPS, toolbarSubtitleStep, direction, 100); syncToolbar(); });
  on('pvc-tb-sub-white', () => { setSubtitleAppearance('color', 'white'); scheduleToolbarSync(); });
  on('pvc-tb-sub-yellow', () => { setSubtitleAppearance('color', 'yellow'); scheduleToolbarSync(); });
  for (const key of ['fontSize', 'bottom', 'background']) {
    byId(`pvc-tb-sub-${key}`).addEventListener('input', event => { event.stopPropagation(); resetIdleTimer(popup); setSubtitleAppearance(key, Number(event.target.value)); scheduleToolbarSync(); });
  }
  on('pvc-tb-sub-look-reset', () => { byId('pvc-sub-appearance-reset')?.click(); scheduleToolbarSync(); });
  // Settings group: the same state and buttons as the classic Settings tab.
  const languages = [...toolbar.querySelectorAll('[data-pvc-lang]')].map(button => button.getAttribute('data-pvc-lang'));
  const pickLanguage = language => { setUiLanguage(language); syncToolbar(); placeToolbarPopover(); };
  onEach('lang', pickLanguage);
  // The wheel steps through the list without opening it (user request, 22 Dec 2026); it stops at the ends.
  bindToolbarWheel(byId('pvc-tb-lang'), direction => {
    const next = languages[languages.indexOf(uiLanguage) - direction];
    if (next) pickLanguage(next);
  });
  for (const [key] of TOOLBAR_FILTERS) {
    const range = byId(`pvc-tb-filter-${key}`);
    range.addEventListener('input', event => { event.stopPropagation(); resetIdleTimer(popup); videoFilterState[key] = parseInt(event.target.value, 10); scheduleVideoFilterUpdate(); scheduleToolbarSync(); });
    range.addEventListener('dblclick', event => { event.stopPropagation(); videoFilterState[key] = 100; scheduleVideoFilterUpdate(); scheduleToolbarSync(); });
  }
  on('pvc-tb-night', () => { byId('pvc-btn-night-shield')?.click(); scheduleToolbarSync(); });
  on('pvc-tb-invert', () => { byId('pvc-btn-invert-color')?.click(); scheduleToolbarSync(); });
  on('pvc-tb-filter-reset', () => { byId('pvc-btn-reset-filters')?.click(); scheduleToolbarSync(); });
  fillToolbarList(byId('pvc-tb-theme-list'), [['standard', 'Standart / koyu'], ['light', 'Açık'], ['oled', 'OLED']].flatMap(([family, name]) =>
    [{ header: name }, ...UI_THEMES.filter(item => item.family === family).map(theme => ({ value: theme.id, label: theme.name, color: theme.colors.accent, base: theme.colors.bg }))]));
  bindToolbarList(byId('pvc-tb-theme-list-btn'), byId('pvc-tb-theme-list'), value => { setUiTheme(value); syncHudPreferences(); });
  on('pvc-tb-theme-prev', () => { byId('pvc-theme-previous')?.click(); scheduleToolbarSync(); });
  on('pvc-tb-theme-next', () => { byId('pvc-theme-next')?.click(); scheduleToolbarSync(); });
  bindToolbarWheel(byId('pvc-tb-theme'), direction => { byId(direction < 0 ? 'pvc-theme-next' : 'pvc-theme-previous')?.click(); scheduleToolbarSync(); });
  on('pvc-tb-src-measure', () => sourceCommand(currentSourceView().measuring ? 'stop' : 'measure'));
  on('pvc-tb-help-keys', () => byId('pvc-perms-btn')?.click());
  on('pvc-tb-help-report', () => byId('pvc-report-err-btn')?.click());
  byId('pvc-tb-help-source').addEventListener('click', event => event.stopPropagation());
  setUiText(byId('pvc-tb-help-version'), `Sürüm ${EXTENSION_VERSION} · GPL-3.0`);
  // Every slider in a popover also follows the mouse wheel, one step per notch.
  for (const range of toolbar.querySelectorAll('.pvc-tb-popover input[type="range"]')) bindToolbarWheel(range, direction => {
    const step = Number(range.step) || 1, next = Math.max(Number(range.min), Math.min(Number(range.max), Number(range.value) + direction * step));
    if (next === Number(range.value)) return;
    range.value = String(next); range.dispatchEvent(new Event('input', { bubbles: true }));
  });
  bindToolbarWheel(byId('pvc-tb-speed'), direction => setSpeed(Math.max(0.25, Math.min(3, toolbarState.speed + direction * 0.25))));
  bindToolbarWheel(byId('pvc-tb-volume'), direction => setAudioVolume(Math.max(0, Math.min(300, toolbarState.volume + direction * 10))));
  bindToolbarWheel(byId('pvc-tb-seek-step'), direction => { toolbarSeekStep = toolbarStepAfter(TOOLBAR_SEEK_STEPS, toolbarSeekStep, direction, 10); syncToolbar(); });

  // Group button: click moves on, the wheel goes either way, a double-click lists all groups.
  const mode = byId('pvc-tb-mode');
  // Group button (user decision, 15 Nov): a single click does nothing, a double-click opens the group list,
  // the wheel steps through the groups without opening it. Enter/Space (a click with detail 0) opens the
  // list too, since a keyboard has no double-click.
  mode.addEventListener('click', event => {
    event.stopPropagation(); resetIdleTimer(popup);
    if (event.detail === 0) openToolbarPopover('groups');
  });
  mode.addEventListener('dblclick', event => { event.stopPropagation(); resetIdleTimer(popup); openToolbarPopover('groups'); });
  bindToolbarWheel(mode, direction => setToolbarGroup(toolbarGroupAfter(TOOLBAR_GROUP_IDS, toolbarGroup, -direction)));
  onEach('goto', id => { setToolbarGroup(id); closeToolbarPopover(true); });
  // Accessibility: each switch flips the classic checkbox, so both layouts and the frame bridge stay in step.
  // Easy-read is the classic panel; its Accessibility section is opened so the way back is in view.
  for (const [key, , , tip] of TOOLBAR_A11Y) {
    const button = byId(`pvc-tb-a11y-${key}`);
    setUiTip(button, tip);
    button.addEventListener('click', event => {
      event.stopPropagation(); resetIdleTimer(popup);
      if (key !== 'easyRead') { byId(`pvc-a11y-${key}`)?.click(); scheduleToolbarSync(); return; }
      setHudLayout('classic');
      byId('pvc-tab-settings')?.click();
      const details = byId('pvc-accessibility'); if (details) details.open = true;
      byId('pvc-layout-easyread-toggle')?.focus();
    });
  }
  toolbar.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (toolbarOpenPopover) { event.stopPropagation(); closeToolbarPopover(true); }
    else if (!byId('pvc-tb-bubble').hidden) { event.stopPropagation(); hideToolbarBubbleNow(); brand.focus(); }
  });

  // Classic Accessibility leads the list with the Easy-read switch: on is this panel, off returns to the toolbar.
  const accessibility = byId('pvc-accessibility');
  if (accessibility) {
    accessibility.insertBefore(buildSwitchRow('pvc-layout-easyread-toggle', 'Kolay okunur düzen', hudLayout === 'classic',
      on => { setHudLayout(on ? 'classic' : 'toolbar'); resetIdleTimer(popup); }), accessibility.querySelector('summary').nextSibling);
  }

  // The toolbar and the shared controls are written by the sync itself, so their own changes do not ask for another one.
  const written = [toolbar, ...popup.querySelectorAll('.pvc-er-host')];
  new MutationObserver(records => {
    if (records.every(record => written.some(root => root.contains(record.target)))) return;
    scheduleToolbarSync(); scheduleEasyReadRangePaint();
  }).observe(popup, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'aria-pressed', 'style', 'hidden', 'disabled'] });
  popup.addEventListener('input', event => { if (event.target?.classList?.contains('pvc-range-slider')) scheduleEasyReadRangePaint(); });
  scheduleEasyReadRangePaint();
  window.addEventListener('resize', () => applyToolbarLayout());
  localizeUi(toolbar);
  setToolbarGroup(toolbarGroup);
}
