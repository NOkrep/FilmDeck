import { announceEvent } from '../core/events.js';
import { setUiMarkup, setUiText, uiIcon, uiLabel, uiText, uiWaiting } from '../ui/messages.js';
import { clampPopupToViewport, EDGE_MARGIN, visibleViewport } from '../ui/viewport.js';
import {
  chooseHudLayout, chooseToolbarGroup, hudLayout, setToolbarShown, toolbarGroup, toolbarShown
} from '../ui/preferences.js';
import { resetIdleTimer } from '../ui/idle.js';
import { UI_ROOT_IDS } from '../ui/themes.js';
import { setUiTip } from '../ui/tooltip.js';
import { applyUiAccessibility, syncHudPreferences, updateTextScaleControls } from '../ui/accessibility.js';
import { hudCollapsed } from '../frames/remote.js';
import { LOOP_QUICK_SECONDS } from '../features/loop.js';
import { renderSubtitleLines } from '../subtitles/overlay.js';

export let toolbarWidthCache = 0, toolbarSyncFrame = 0, toolbarBubbleTimer = null;
export let toolbarOpenPopover = null; // { panel, anchor } of the open popover
// While the name is held or dragged, its bubble stays closed.
let toolbarBrandHeld = false;
export function holdToolbarBrand(held) { toolbarBrandHeld = held; }
export function rememberToolbarWidth(width) { toolbarWidthCache = width; }
// =========================================================================
// COMPACT TOOLBAR (preview, TOOLBAR_REDESIGN.md). It lives inside the panel root, so placement,
// dragging, idle fading, themes and the embedded-player bridge stay shared with the classic panel.
// Controls call the same functions as the classic panel; shown values are read back from the
// classic panel, which stays the one place where state is rendered.
// =========================================================================
export const TOOLBAR_SEEK_STEPS = [5, 10, 30, 60];
export const TOOLBAR_SUBTITLE_STEPS = [50, 100, 250, 500, 1000];
const TOOLBAR_FIT_HYSTERESIS = 48;
// Upper half of the screen: popovers open below the bar; lower half: above it.
function toolbarOpensBelow(rect, viewportHeight) { return rect.top + rect.height / 2 < viewportHeight / 2; }
// A wider return threshold keeps a window at the limit from flipping between layouts.
export function toolbarFitsViewport(toolbarWidth, viewportWidth, showingToolbar, margin) {
  if (!(toolbarWidth > 0)) return true;
  const room = viewportWidth - 2 * margin;
  return showingToolbar ? toolbarWidth <= room : toolbarWidth + TOOLBAR_FIT_HYSTERESIS <= room;
}
function toolbarPopoverLeft(anchorLeft, popoverWidth, rootLeft, viewportWidth, margin) {
  const left = Math.max(margin, Math.min(anchorLeft, viewportWidth - popoverWidth - margin));
  return Math.round(left - rootLeft);
}
export function toolbarStepAfter(steps, current, direction, fallback = steps[0]) {
  const index = steps.indexOf(current);
  const start = index < 0 ? Math.max(0, steps.indexOf(fallback)) : index;
  return steps[Math.max(0, Math.min(steps.length - 1, start + direction))];
}
export function toolbarGroupAfter(groups, current, direction) {
  const index = Math.max(0, groups.indexOf(current));
  return groups[(index + direction + groups.length) % groups.length];
}

export const TOOLBAR_GROUP_IDS = ['player', 'subtitles', 'settings', 'accessibility'];
// Shown while the stream is DRM-protected: the strip's shield plus a shield on each control DRM limits.
// A control that becomes limited later gets its own mark here.
export const TOOLBAR_DRM_MARKS = ['pvc-tb-drm', 'pvc-tb-volume-limit'];
// Accessibility switches: key, label, icon, tooltip. "easyRead" is the classic panel itself (TOOLBAR_REDESIGN.md).
export const TOOLBAR_A11Y = [['keepVisible', 'Açık tut', 'pin', 'Araç çubuğu izlerken solmadan ekranda kalır'],
  ['easyRead', 'Kolay okunur düzen', 'typeface', 'Klasik paneli gösterir; araç çubuğuna oradaki Erişilebilirlik bölümünden dönülür'],
  ['highContrast', 'Yüksek kontrast', 'contrast', 'Tema renklerini geçici olarak yüksek kontrastlı renklerle değiştirir'],
  ['reduceMotion', 'Hareketi azalt', 'wave', 'Panel animasyonlarını kapatır']];
// Same ranges as the classic Picture filters: key, label, icon, min, max, step.
export const TOOLBAR_FILTERS = [['brightness', 'Parlaklık', 'sun', 50, 150, 5], ['contrast', 'Kontrast', 'contrast', 50, 150, 5], ['saturate', 'Doygunluk', 'palette', 0, 200, 10]];
const TOOLBAR_GROUP_INFO = { player: ['Oynatıcı', 'video'], subtitles: ['Altyazı', 'subtitles'], settings: ['Ayarlar', 'sliders'], accessibility: ['Erişilebilirlik', 'access'] };
export function toolbarMarkup() {
  const opts = (attribute, values, label) => values.map(value => `<button type="button" class="pvc-tb-opt" data-pvc-${attribute}="${value}">${label(value)}</button>`).join('');
  return `
      <div class="pvc-tb-bar">
        <div id="pvc-tb-brand" class="pvc-tb-brand" aria-label="FilmDeck: taşımak için sürükleyin"><span id="pvc-tb-brand-text">FilmDeck</span></div>
        <div id="pvc-tb-bubble" class="pvc-tb-bubble" hidden><button type="button" id="pvc-tb-close" class="pvc-tb-close" aria-label="FilmDeck'i kapat">${uiIcon('close')}</button></div>
        <span class="pvc-tb-sep"></span>
        <button type="button" id="pvc-tb-pip" class="pvc-tb-icon" aria-label="Resim içinde resim">${uiIcon('pip')}</button>
        <button type="button" id="pvc-tb-keys" class="pvc-tb-icon" aria-label="Klavye kısayolları">${uiIcon('keyboard')}</button>
        <button type="button" id="pvc-tb-report" class="pvc-tb-icon" aria-label="Sorun bildir">${uiIcon('report')}</button>
        <span class="pvc-tb-sep"></span>
        <div class="pvc-tb-group" data-pvc-group="player">
          <button type="button" id="pvc-tb-speed" class="pvc-tb-chip" data-pvc-popover="speed">${uiIcon('speed')}<span id="pvc-tb-speed-val" data-pvc-i18n-skip>1.0×</span></button>
          <div id="pvc-tb-seek" class="pvc-tb-seek" aria-label="Sarma">
            <button type="button" id="pvc-tb-seek-back" class="pvc-tb-icon" aria-label="Geri sar">${uiIcon('rewind')}</button>
            <button type="button" id="pvc-tb-seek-step" class="pvc-tb-step" data-pvc-popover="seek"><span id="pvc-tb-seek-val" data-pvc-i18n-skip>10s</span></button>
            <button type="button" id="pvc-tb-seek-fwd" class="pvc-tb-icon" aria-label="İleri sar">${uiIcon('forward')}</button>
          </div>
          <div id="pvc-tb-loop" class="pvc-tb-loop" role="group" aria-label="Döngü" hidden>
            <button type="button" id="pvc-tb-loop-menu" class="pvc-tb-loop-icon" aria-label="Döngü" aria-pressed="false" aria-disabled="true">${uiIcon('repeat')}</button>
            <span id="pvc-tb-loop-times" class="pvc-tb-loop-times"><button type="button" id="pvc-tb-loop-a" class="pvc-tb-loop-time pvc-tb-loop-unset" data-pvc-i18n-skip>--:--</button><span class="pvc-tb-loop-dash" aria-hidden="true" data-pvc-i18n-skip>–</span><button type="button" id="pvc-tb-loop-b" class="pvc-tb-loop-time pvc-tb-loop-unset" data-pvc-i18n-skip>--:--</button></span>
            <span id="pvc-tb-loop-whole" class="pvc-tb-loop-label" hidden>Tüm video</span>
            <button type="button" id="pvc-tb-loop-arrow" class="pvc-tb-loop-arrow" data-pvc-popover="loop" aria-label="Döngü ayarları">${uiIcon('chevron')}</button>
          </div>
          <button type="button" id="pvc-tb-volume" class="pvc-tb-chip" data-pvc-popover="volume">${uiIcon('volume')}<span id="pvc-tb-volume-val" data-pvc-i18n-skip>100%</span><span id="pvc-tb-volume-limit" class="pvc-tb-limit" hidden>${uiIcon('shield')}</span></button>
          <button type="button" id="pvc-tb-audio-tracks" class="pvc-tb-chip" data-pvc-popover="audiotracks" hidden>${uiIcon('audioTrack')}<span id="pvc-tb-audio-tracks-val" data-pvc-i18n-skip>Ses</span><span id="pvc-tb-audio-tracks-count" class="pvc-tb-count" data-pvc-i18n-skip></span></button>
          <button type="button" id="pvc-tb-quality" class="pvc-tb-chip" data-pvc-popover="quality">${uiIcon('video')}<span id="pvc-tb-quality-val">Kalite</span><span id="pvc-tb-quality-retry" class="pvc-tb-mark" hidden>${uiIcon('refresh')}</span></button>
        </div>
        <div class="pvc-tb-group" data-pvc-group="subtitles" hidden>
          <button type="button" id="pvc-tb-sub-load" class="pvc-tb-chip">${uiIcon('folder')}<span>Dosya yükle</span></button>
          <button type="button" id="pvc-tb-sub-toggle" class="pvc-tb-chip"><span id="pvc-tb-sub-eye" class="pvc-tb-iconbox">${uiIcon('eye')}</span><span id="pvc-tb-sub-eye-off" class="pvc-tb-iconbox" hidden>${uiIcon('eyeOff')}</span><span id="pvc-tb-sub-toggle-val">Görünür</span></button>
          <div id="pvc-tb-sub-timing" class="pvc-tb-seek" aria-label="Altyazı zamanlaması">
            <button type="button" id="pvc-tb-sub-earlier" class="pvc-tb-icon" aria-label="Altyazıyı erken göster">${uiIcon('minus')}</button>
            <button type="button" id="pvc-tb-sub-step" class="pvc-tb-step" data-pvc-popover="subtiming"><span id="pvc-tb-sub-step-val" data-pvc-i18n-skip>100ms</span></button>
            <button type="button" id="pvc-tb-sub-later" class="pvc-tb-icon" aria-label="Altyazıyı geç göster">${uiIcon('plus')}</button>
            <span id="pvc-tb-sub-dot" class="pvc-tb-dot" hidden></span>
          </div>
          <button type="button" id="pvc-tb-sub-look" class="pvc-tb-chip" data-pvc-popover="sublook">${uiIcon('typeface')}<span>Görünüm</span></button>
          <button type="button" id="pvc-tb-sub-tracks" class="pvc-tb-chip" data-pvc-popover="subtracks" hidden>${uiIcon('subtitles')}<span id="pvc-tb-sub-tracks-val" data-pvc-i18n-skip></span></button>
        </div>
        <div class="pvc-tb-group" data-pvc-group="settings" hidden>
          <button type="button" id="pvc-tb-lang" class="pvc-tb-chip" data-pvc-popover="language">${uiIcon('globe')}<span id="pvc-tb-lang-val" data-pvc-i18n-skip>Türkçe</span></button>
          <button type="button" id="pvc-tb-picture" class="pvc-tb-chip pvc-tb-marked" data-pvc-popover="picture"><span id="pvc-tb-picture-dot" class="pvc-tb-dot" hidden></span>${uiIcon('sun')}<span>Görüntü ve gece</span></button>
          <button type="button" id="pvc-tb-theme" class="pvc-tb-chip" data-pvc-popover="theme">${uiIcon('palette')}<span id="pvc-tb-theme-val" data-pvc-i18n-skip>Atlas</span></button>
          <button type="button" id="pvc-tb-sources" class="pvc-tb-chip" data-pvc-popover="sources">${uiIcon('signal')}<span id="pvc-tb-sources-val">Kaynaklar</span></button>
        </div>
        <div class="pvc-tb-group" data-pvc-group="accessibility" hidden>
          ${TOOLBAR_A11Y.map(([key, label, icon]) => `<button type="button" id="pvc-tb-a11y-${key}" class="pvc-tb-chip pvc-tb-toggle" role="switch" aria-checked="false">${uiIcon(icon)}<span>${label}</span><span class="pvc-tb-switch" aria-hidden="true"></span></button>`).join('')}
        </div>
        <span class="pvc-tb-sep"></span>
        <button type="button" id="pvc-tb-mode" class="pvc-tb-mode"><span id="pvc-tb-mode-icon" class="pvc-tb-mode-icon"></span><span id="pvc-tb-mode-label">Oynatıcı</span><span class="pvc-tb-dots"><span></span><span></span><span></span><span></span></span></button>
      </div>
      <div id="pvc-tb-strip" class="pvc-tb-strip" data-pvc-strip="player"><button type="button" id="pvc-tb-playpause" class="pvc-tb-play" aria-label="Oynat / duraklat"><span id="pvc-tb-play-icon" class="pvc-tb-iconbox">${uiIcon('play')}</span><span id="pvc-tb-pause-icon" class="pvc-tb-iconbox" hidden>${uiIcon('pause')}</span></button>${uiIcon('video')}<span id="pvc-tb-playing">Çözünürlük bekleniyor</span><button type="button" id="pvc-tb-refresh" class="pvc-tb-mini">${uiIcon('refresh')}<span>Yenile</span></button><button type="button" id="pvc-tb-drm" class="pvc-tb-shield" hidden>${uiIcon('shield')}<span class="pvc-tb-shield-label">Korumalı akış</span></button></div>
      <div id="pvc-tb-sub-strip" class="pvc-tb-strip pvc-tb-strip-muted" data-pvc-strip="subtitles" hidden>${uiIcon('subtitles')}<span id="pvc-tb-sub-status" class="pvc-tb-strip-text" data-pvc-i18n-skip><span id="pvc-tb-sub-name" class="pvc-tb-strip-name"></span><span id="pvc-tb-sub-count" class="pvc-tb-strip-count"></span></span>
        <span id="pvc-tb-sub-offset" class="pvc-tb-offset" hidden><span id="pvc-tb-sub-offset-val"></span><button type="button" id="pvc-tb-sub-offset-reset" class="pvc-tb-mini">${uiIcon('reset')}<span>Sıfırla</span></button></span></div>
      <div id="pvc-tb-a11y-strip" class="pvc-tb-strip pvc-tb-strip-muted" data-pvc-strip="accessibility" hidden>${uiIcon('info')}<span>Bu tercihler sayfa yenilenince sıfırlanır · klavye kısayolları: soldaki tuş simgesi</span></div>
      <div id="pvc-tb-waiting-strip" class="pvc-tb-strip pvc-tb-alert pvc-tb-alert-danger" role="status" hidden>${uiIcon('warning')}<span class="pvc-tb-alert-text"><strong>Aktif Oynatıcı Bekleniyor</strong><span>Sayfadaki video henüz başlamadı veya farklı bir çerçeve içinde.</span></span>
        <button type="button" id="pvc-tb-rescan" class="pvc-tb-mini pvc-tb-mini-strong">${uiIcon('refresh')}<span>Yeniden Tara</span></button><button type="button" id="pvc-tb-waiting-report" class="pvc-tb-mini">${uiIcon('report')}<span>Teşhis Raporu</span></button></div>
      <div id="pvc-tb-frameloss-strip" class="pvc-tb-strip pvc-tb-alert pvc-tb-alert-warning" role="status" hidden>${uiIcon('warning')}<span id="pvc-tb-frameloss-text" class="pvc-tb-alert-text" data-pvc-i18n-skip></span>
        <button type="button" id="pvc-tb-frameloss-yes" class="pvc-tb-mini pvc-tb-mini-strong">Evet</button><button type="button" id="pvc-tb-frameloss-no" class="pvc-tb-mini">Hayır</button></div>
      <div id="pvc-tb-pop-subtiming" class="pvc-tb-popover" aria-label="Altyazı zamanlaması" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>− ve + adımı</span></div><div class="pvc-tb-opts">${opts('substep', TOOLBAR_SUBTITLE_STEPS, value => value >= 1000 ? `${value / 1000}s` : `${value}ms`)}</div></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Şu anki kayma</span><button type="button" id="pvc-tb-sub-reset" class="pvc-tb-mini">${uiIcon('reset')}<span>Sıfırla</span></button></div>
          <span id="pvc-tb-sub-offset-big" class="pvc-tb-big" data-pvc-i18n-skip>0 ms</span>
          <span class="pvc-sub-field-row"><span class="pvc-line pvc-line-one"><input type="text" id="pvc-tb-sub-offset-input" class="pvc-sub-input" placeholder="örn. -41:35 veya +2.5" aria-label="Kaymayı yaz (− erken, + geç)" autocomplete="off" spellcheck="false" /></span><button type="button" id="pvc-tb-sub-offset-apply" class="pvc-tb-mini">Uygula</button></span></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Şu an bu satır</span></div>
          <span class="pvc-line pvc-line-one"><input type="search" id="pvc-tb-sub-line-search" class="pvc-sub-input" placeholder="Duyduğunuz bir kelimeyi yazın" aria-label="Satır ara" autocomplete="off" spellcheck="false" /></span>
          <div id="pvc-tb-sub-lines" class="pvc-sub-lines" role="listbox" aria-label="Altyazı satırları"></div>
          <span class="pvc-tb-note">Şu an duyduğunuz satırı seçin; altyazı o satırdan devam eder.</span></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Zamanla kayma</span></div>
          <span id="pvc-tb-sub-drift-text" class="pvc-tb-note" data-pvc-i18n-skip></span>
          <div class="pvc-tb-opts pvc-tb-drift-opts"><button type="button" id="pvc-tb-sub-drift-mark" class="pvc-tb-opt">${uiIcon('pin')}<span id="pvc-tb-sub-drift-mark-val" data-pvc-i18n-skip>1. noktayı kaydet</span></button><button type="button" id="pvc-tb-sub-drift-cancel" class="pvc-tb-opt" hidden><span id="pvc-tb-sub-drift-cancel-val" data-pvc-i18n-skip>Vazgeç</span></button></div></div>
        <div id="pvc-tb-sub-why-card" class="pvc-tb-card" hidden><span id="pvc-tb-sub-why" class="pvc-tb-note" data-pvc-i18n-skip></span></div>
      </div>
      <div id="pvc-tb-pop-sublook" class="pvc-tb-popover" aria-label="Altyazı görünümü" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Altyazı görünümü</span>
            <span class="pvc-tb-segment"><button type="button" id="pvc-tb-sub-white" class="pvc-tb-seg"><span class="pvc-tb-swatch pvc-tb-swatch-white"></span>Beyaz</button><button type="button" id="pvc-tb-sub-yellow" class="pvc-tb-seg"><span class="pvc-tb-swatch pvc-tb-swatch-yellow"></span>Sarı</button></span></div>
          <div class="pvc-tb-row"><span class="pvc-tb-muted">Yazı boyutu</span><span id="pvc-tb-sub-fontSize-value" class="pvc-tb-muted" data-pvc-i18n-skip>20px</span></div>
          <input type="range" id="pvc-tb-sub-fontSize" class="pvc-range-slider" min="12" max="48" step="1" value="20" aria-label="Yazı boyutu" />
          <div class="pvc-tb-row"><span class="pvc-tb-muted">Alt kenardan uzaklık</span><span id="pvc-tb-sub-bottom-value" class="pvc-tb-muted" data-pvc-i18n-skip>8%</span></div>
          <input type="range" id="pvc-tb-sub-bottom" class="pvc-range-slider" min="0" max="40" step="1" value="8" aria-label="Alt kenardan uzaklık" />
          <div class="pvc-tb-row"><span class="pvc-tb-muted">Arka plan opaklığı</span><span id="pvc-tb-sub-background-value" class="pvc-tb-muted" data-pvc-i18n-skip>82%</span></div>
          <input type="range" id="pvc-tb-sub-background" class="pvc-range-slider" min="0" max="100" step="1" value="82" aria-label="Arka plan opaklığı" /></div>
        <div class="pvc-tb-card"><button type="button" id="pvc-tb-sub-look-reset" class="pvc-tb-opt">${uiLabel('reset', 'Görünümü sıfırla')}</button>
          <span class="pvc-tb-note">Yazı boyutu katmanda uygulanır; yerel tam ekran/PiP yazısını tarayıcı yönetir.</span></div>
      </div>
      <div id="pvc-tb-pop-speed" class="pvc-tb-popover" aria-label="Hız" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Hız</span><span id="pvc-tb-speed-badge" class="pvc-tb-badge" data-pvc-i18n-skip>1.0x</span></div>
          <div class="pvc-tb-range"><span>0.25x</span><input type="range" id="pvc-tb-speed-slider" class="pvc-range-slider" min="0.25" max="3.0" step="0.25" value="1.0" aria-label="Oynatma hızı" /><span>3.0x</span></div>
          <div class="pvc-tb-opts">${opts('speed', ['1.0', '1.25', '1.5', '2.0'], value => `${value}x`)}</div></div>
      </div>
      <div id="pvc-tb-pop-seek" class="pvc-tb-popover" aria-label="Sarma" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Ok adımı</span></div><div class="pvc-tb-opts">${opts('step', TOOLBAR_SEEK_STEPS, value => `${value}s`)}</div></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Hemen atla</span></div><div class="pvc-tb-opts">${opts('seek', [-30, -10, 10, 30], value => `${value > 0 ? '+' : ''}${value}s`)}</div></div>
      </div>
      <div id="pvc-tb-pop-loop" class="pvc-tb-popover" aria-label="Döngü" hidden>
        <span class="pvc-tb-help-title">Döngü</span>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Son kısmı tekrarla</span></div>
          <div class="pvc-tb-opts">${opts('loop-quick', LOOP_QUICK_SECONDS, value => `${value}s`)}<button type="button" id="pvc-tb-loop-whole-opt" class="pvc-tb-opt">Tümü</button></div></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Döngü aralığı</span></div>
          <div id="pvc-tb-loop-bar" class="pvc-tb-loop-bar"><span class="pvc-tb-loop-track"></span><span id="pvc-tb-loop-fill" class="pvc-tb-loop-fill" hidden></span><span id="pvc-tb-loop-head" class="pvc-tb-loop-head" hidden></span>
            ${['a', 'b'].map(point => `<span id="pvc-tb-loop-handle-${point}" class="pvc-tb-loop-handle" role="slider" tabindex="0" aria-label="${point.toUpperCase()} noktası" aria-valuemin="0" data-pvc-loop-point="${point}" hidden></span>`).join('')}</div>
          ${['a', 'b'].map(point => { const name = point.toUpperCase(); return `<div class="pvc-tb-loop-row"><span class="pvc-tb-loop-letter" aria-hidden="true" data-pvc-i18n-skip>${name}</span><span id="pvc-tb-loop-${point}-time" class="pvc-tb-loop-at" data-pvc-i18n-skip>--:--</span>
            <span class="pvc-tb-loop-acts"><button type="button" class="pvc-tb-opt" data-pvc-loop="nudge-${point}" data-pvc-loop-value="-1" aria-label="${name}: 1 sn geri" data-pvc-i18n-skip>−1</button><button type="button" class="pvc-tb-opt" data-pvc-loop="mark-${point}" aria-label="${name} noktasını şu anki zamana koy">Şimdi</button><button type="button" class="pvc-tb-opt" data-pvc-loop="nudge-${point}" data-pvc-loop-value="1" aria-label="${name}: 1 sn ileri" data-pvc-i18n-skip>+1</button><button type="button" class="pvc-tb-opt" data-pvc-loop="clear-${point}" aria-label="${name} noktasını sil" data-pvc-i18n-skip>×</button></span></div>`; }).join('')}
          <div class="pvc-tb-row"><span id="pvc-tb-loop-summary" class="pvc-tb-note">Ayarlanmadı</span><span class="pvc-tb-row-end"><button type="button" id="pvc-tb-loop-toggle" class="pvc-tb-opt pvc-raise" hidden>${uiLabel('repeat', 'Duraklat')}</button><button type="button" id="pvc-tb-loop-clear" class="pvc-tb-mini pvc-raise">Temizle</button></span></div></div>
      </div>
      <div id="pvc-tb-pop-volume" class="pvc-tb-popover" aria-label="Ses ve kanallar" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Ses ve kanallar</span>
            <span class="pvc-tb-channel"><span id="pvc-tb-channel-val" class="pvc-tb-channel-name">Stereo</span><button type="button" id="pvc-tb-channel" class="pvc-tb-channel-switch" role="switch" aria-checked="false" aria-label="Mono"><span class="pvc-tb-channel-knob"></span><span class="pvc-tb-channel-icon pvc-tb-channel-stereo">${uiIcon('headphones')}</span><span class="pvc-tb-channel-icon pvc-tb-channel-mono">${uiIcon('monoSource')}</span></button></span></div>
          <div class="pvc-tb-range"><span>%0</span><input type="range" id="pvc-tb-volume-slider" class="pvc-range-slider" min="0" max="300" step="5" value="100" aria-label="Ses" /><span>%300</span></div>
          <div class="pvc-tb-opts">${opts('vol', [0, 100, 200, 300], value => `%${value}`)}</div></div>
      </div>
      <div id="pvc-tb-pop-audiotracks" class="pvc-tb-popover" aria-label="Ses parçası" hidden>
        <div id="pvc-tb-audiotracks-card" class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Ses parçası</span></div>
          <div id="pvc-tb-audiotracks-list" class="pvc-tb-list" role="listbox" aria-label="Ses parçası"></div>
          <span class="pvc-tb-note">Oynatıcının bildirdiği parçalar; FilmDeck yeni parça eklemez.</span></div>
      </div>
      <div id="pvc-tb-pop-subtracks" class="pvc-tb-popover" aria-label="Videonun kendi altyazısı" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Videonun kendi altyazısı</span></div>
          <div id="pvc-tb-subtracks-list" class="pvc-tb-list" role="listbox" aria-label="Videonun kendi altyazısı"></div>
          <span class="pvc-tb-note">Oynatıcının sunduğu parçalar; yüklediğiniz dosyadan ayrıdır.</span></div>
      </div>
      <div id="pvc-tb-pop-quality" class="pvc-tb-popover" aria-label="Video kalitesi" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Oynatıcının bildirdiği seçenekler</span></div>
          <div id="pvc-tb-quality-list" class="pvc-tb-opts"></div>
          <span class="pvc-wait-row">${uiWaiting('pvc-tb-quality-wait')}<span id="pvc-tb-quality-status" class="pvc-tb-note" data-pvc-i18n-skip></span></span>
          <button type="button" id="pvc-tb-retry-source" class="pvc-tb-opt pvc-tb-wide" hidden>${uiIcon('refresh')}<span>1080p kaynağını yeniden dene</span>${uiWaiting('pvc-tb-retry-wait')}</button>
          <span id="pvc-tb-retry-note" class="pvc-tb-note" hidden>Alternatif 1080p kaynağını yeniden dener; gerekirse sayfayı yeniler. Yenileme bellek içi ayarları ve altyazıları sıfırlar.</span></div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Oynatıcı tespiti</span></div>
          <div class="pvc-tb-row"><span class="pvc-tb-muted">Adaptör</span><span class="pvc-tb-row-end"><span id="pvc-tb-adapter" class="pvc-tb-badge" data-pvc-i18n-skip></span><button type="button" id="pvc-tb-adapter-change" class="pvc-tb-mini">Değiştir</button></span></div>
          <div class="pvc-tb-row"><span class="pvc-tb-muted">Video hedefi</span><button type="button" id="pvc-tb-target-btn" class="pvc-tb-select" aria-haspopup="listbox" aria-expanded="false" aria-label="Video hedefi"><span id="pvc-tb-target-val" data-pvc-i18n-skip></span>${uiIcon('chevron')}</button></div>
          <div id="pvc-tb-target-list" class="pvc-tb-listbox" role="listbox" aria-label="Video hedefi" hidden></div></div>
      </div>
      <div id="pvc-tb-pop-language" class="pvc-tb-popover" aria-label="Dil" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-list">
            <button type="button" class="pvc-tb-radio" data-pvc-lang="tr" lang="tr" data-pvc-i18n-skip><span class="pvc-tb-radio-mark"></span>Türkçe</button>
            <button type="button" class="pvc-tb-radio" data-pvc-lang="en" lang="en" data-pvc-i18n-skip><span class="pvc-tb-radio-mark"></span>English</button></div>
          <span class="pvc-tb-note">Dil seçimi yalnızca bu sayfa açıkken tutulur.</span></div>
      </div>
      <div id="pvc-tb-pop-picture" class="pvc-tb-popover" aria-label="Görüntü ve gece modu" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Görüntü ve gece modu</span><button type="button" id="pvc-tb-filter-reset" class="pvc-tb-mini">${uiIcon('reset')}<span>Tümünü sıfırla</span></button></div>
          ${TOOLBAR_FILTERS.map(([key, label, icon, min, max, step]) => `<div class="pvc-tb-filter"><span class="pvc-tb-filter-name">${uiIcon(icon)}<span>${label}</span></span>
            <input type="range" id="pvc-tb-filter-${key}" class="pvc-range-slider" min="${min}" max="${max}" step="${step}" value="100" aria-label="${label}" /><span id="pvc-tb-filter-${key}-value" class="pvc-tb-muted" data-pvc-i18n-skip>100%</span></div>`).join('')}</div>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Filtreler</span></div>
          <button type="button" id="pvc-tb-night" class="pvc-tb-switchrow" role="switch" aria-checked="false">${uiIcon('moon')}<span>Gece modu</span><span class="pvc-tb-switch" aria-hidden="true"></span></button>
          <button type="button" id="pvc-tb-invert" class="pvc-tb-switchrow" role="switch" aria-checked="false">${uiIcon('contrast')}<span>Ters renk</span><span class="pvc-tb-switch" aria-hidden="true"></span></button></div>
      </div>
      <div id="pvc-tb-pop-theme" class="pvc-tb-popover" aria-label="Tema" hidden>
        <div class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Tema</span><span id="pvc-tb-theme-name" class="pvc-tb-accent" data-pvc-i18n-skip>Atlas</span></div>
          <div class="pvc-tb-row"><button type="button" id="pvc-tb-theme-list-btn" class="pvc-tb-select" aria-haspopup="listbox" aria-expanded="false"><span>Tüm temalar</span>${uiIcon('chevron')}</button>
            <span class="pvc-tb-stepper"><button type="button" id="pvc-tb-theme-prev" class="pvc-tb-round" aria-label="Önceki">${uiIcon('left')}</button><span id="pvc-tb-theme-pos" class="pvc-tb-muted" data-pvc-i18n-skip></span><button type="button" id="pvc-tb-theme-next" class="pvc-tb-round" aria-label="Sonraki">${uiIcon('right')}</button></span></div>
          <div id="pvc-tb-theme-list" class="pvc-tb-listbox" role="listbox" aria-label="Tüm temalar" hidden></div>
          <div class="pvc-tb-swatches" aria-hidden="true">${['bg', 'surface', 'elevated', 'text', 'accent'].map(color => `<span style="background: var(--pvc-${color})"></span>`).join('')}</div>
          <span id="pvc-tb-theme-note" class="pvc-tb-note" hidden>Yüksek kontrast açıkken tema renkleri geçici olarak geçersiz kılınır.</span></div>
      </div>
      <div id="pvc-tb-pop-sources" class="pvc-tb-popover" aria-label="Kaynaklar" hidden>
        <span class="pvc-tb-help-title">Kaynaklar</span>
        <div id="pvc-tb-src-player" class="pvc-tb-card"><div class="pvc-tb-card-head"><span>Bu oynatıcının kaynakları</span></div>
          <div id="pvc-tb-src-player-rows" class="pvc-tb-src-rows" aria-label="Bu oynatıcının kaynakları"></div>
          <span id="pvc-tb-src-note" class="pvc-tb-note">Bu oynatıcı tek kaynak sunuyor. Sitenin menüsünden sunucu değiştirirseniz buraya eklenir.</span></div>
        <div id="pvc-tb-src-tried" class="pvc-tb-card" hidden><div class="pvc-tb-card-head"><span>Bu sayfada denenenler</span></div>
          <span class="pvc-tb-note">İzlerken ölçüldü. Birine dönmek için sitenin kendi menüsünü kullanın.</span>
          <div id="pvc-tb-src-tried-rows" class="pvc-tb-src-rows"></div></div>
        <div id="pvc-tb-src-foot" class="pvc-tb-src-foot">${uiWaiting('pvc-tb-src-wait')}<span id="pvc-tb-src-status" class="pvc-tb-note">Yaklaşık 10 sn</span><button type="button" id="pvc-tb-src-measure" class="pvc-tb-opt pvc-raise">Ölç</button></div>
      </div>
      <div id="pvc-tb-pop-help" class="pvc-tb-popover pvc-tb-help" aria-label="Yardım" hidden>
        <span class="pvc-tb-help-title">Yardım</span>
        <button type="button" id="pvc-tb-help-keys" class="pvc-tb-help-item">${uiIcon('keyboard')}<span class="pvc-tb-help-text"><strong>Kısayollar ve izinler</strong><span>Tuşlar ve site erişimi rehberi</span></span></button>
        <button type="button" id="pvc-tb-help-report" class="pvc-tb-help-item">${uiIcon('warning')}<span class="pvc-tb-help-text"><strong>Sorun bildir</strong><span>Gizliliği koruyan teşhis raporu</span></span></button>
        <div class="pvc-tb-help-item pvc-tb-help-static">${uiIcon('info')}<span class="pvc-tb-help-text"><strong>FilmDeck Hakkında</strong><span><span id="pvc-tb-help-version"></span> · <a id="pvc-tb-help-source" href="https://github.com/NOkrep/FilmDeck" target="_blank" rel="noopener noreferrer">Kaynak kodu</a></span></span></div>
      </div>
      <div id="pvc-tb-pop-groups" class="pvc-tb-popover pvc-tb-grouplist" aria-label="Gruplar" hidden>
        ${TOOLBAR_GROUP_IDS.map(id => `<button type="button" class="pvc-tb-group-item" data-pvc-goto="${id}">${uiIcon(TOOLBAR_GROUP_INFO[id][1])}<span>${TOOLBAR_GROUP_INFO[id][0]}</span></button>`).join('')}
      </div>`;
}

function toolbarPopoverAnchor(name) {
  return document.getElementById({ speed: 'pvc-tb-speed', seek: 'pvc-tb-seek-step', loop: 'pvc-tb-loop-arrow', volume: 'pvc-tb-volume', audiotracks: 'pvc-tb-audio-tracks', quality: 'pvc-tb-quality', groups: 'pvc-tb-mode',
    subtiming: 'pvc-tb-sub-step', sublook: 'pvc-tb-sub-look', subtracks: 'pvc-tb-sub-tracks', language: 'pvc-tb-lang', picture: 'pvc-tb-picture', theme: 'pvc-tb-theme', sources: 'pvc-tb-sources' }[name]);
}
// A button that is one part of a control (rewind, step and forward; the loop control) opens its popover for the whole
// control: the control gets the open look and the popover lines up with it. Focus and aria-expanded stay on the button.
function toolbarPopoverFrame(anchor) { return anchor.closest('.pvc-tb-seek, .pvc-tb-loop') || anchor; }
// One strip at a time under the bar: a pending alert (no video found, then the frame-loss question) takes
// the place of the group's own strip until it is resolved, in every group. Alerts mirror the classic panel.
export function updateToolbarStrips() {
  const toolbar = document.getElementById('pvc-toolbar');
  if (!toolbar) return;
  const waiting = document.getElementById('pvc-no-video-alert')?.style.display === 'block';
  const frameLoss = !waiting && document.getElementById('pvc-frame-loss-notice')?.style.display === 'block';
  const alert = waiting ? 'pvc-tb-waiting-strip' : frameLoss ? 'pvc-tb-frameloss-strip' : null;
  let changed = false;
  for (const strip of toolbar.querySelectorAll('.pvc-tb-strip')) {
    const show = alert ? strip.id === alert : strip.getAttribute('data-pvc-strip') === toolbarGroup;
    if (strip.hidden === show) { strip.hidden = !show; changed = true; }
  }
  if (changed) { updateToolbarSide(); placeToolbarPopover(); }
}
function visibleToolbarStrip() {
  return [...(document.getElementById('pvc-toolbar')?.querySelectorAll('.pvc-tb-strip') || [])].find(node => !node.hidden) || null;
}
export function scheduleToolbarSync() {
  if (toolbarSyncFrame) return;
  toolbarSyncFrame = requestAnimationFrame(() => { toolbarSyncFrame = 0; announceEvent('toolbarStale'); });
}
export function updateToolbarSide() {
  const popup = document.getElementById('pvc-controller-popup'), toolbar = document.getElementById('pvc-toolbar');
  // A hidden bar measures 0 px high, which would put the strips and popovers on top of it; showPanel measures again.
  if (!popup || !toolbar || !toolbarShown || popup.style.display === 'none') return;
  const below = toolbarOpensBelow(popup.getBoundingClientRect(), visibleViewport().height);
  toolbar.classList.toggle('pvc-tb-above', !below);
  const bar = toolbar.querySelector('.pvc-tb-bar'), strip = visibleToolbarStrip();
  const gap = 8, barHeight = bar.offsetHeight;
  const set = (node, offset) => {
    node.style.setProperty(below ? 'top' : 'bottom', `${offset}px`, 'important');
    node.style.setProperty(below ? 'bottom' : 'top', 'auto', 'important');
  };
  for (const node of toolbar.querySelectorAll('.pvc-tb-strip')) set(node, barHeight + gap);
  const popoverOffset = barHeight + gap + (strip ? strip.offsetHeight + gap : 0);
  for (const panel of toolbar.querySelectorAll('.pvc-tb-popover')) set(panel, panel.id === 'pvc-tb-pop-groups' ? barHeight + gap : popoverOffset);
  // Help stays open while Settings is shown, aligned to the bar's right end; the group list covers that
  // spot for a moment, so Help steps aside while the list is open.
  const help = document.getElementById('pvc-tb-pop-help');
  if (help) {
    help.hidden = toolbarGroup !== 'settings' || toolbarOpenPopover?.panel.id === 'pvc-tb-pop-groups';
    if (!help.hidden) {
      const root = toolbar.getBoundingClientRect(), barRight = bar.getBoundingClientRect().right;
      const viewportWidth = visibleViewport().width;
      help.style.setProperty('left', `${toolbarPopoverLeft(barRight - help.offsetWidth, help.offsetWidth, root.left, viewportWidth, EDGE_MARGIN)}px`, 'important');
    }
  }
}
export function placeToolbarPopover() {
  if (!toolbarOpenPopover) return;
  updateToolbarSide();
  const { panel, anchor } = toolbarOpenPopover;
  const root = document.getElementById('pvc-toolbar').getBoundingClientRect(), at = toolbarPopoverFrame(anchor).getBoundingClientRect();
  const viewportWidth = visibleViewport().width;
  let start = panel.id === 'pvc-tb-pop-groups' ? at.right - panel.offsetWidth : at.left;
  // In Settings the open popover sits beside Help instead of covering it (TOOLBAR_REDESIGN.md).
  const help = document.getElementById('pvc-tb-pop-help');
  if (help && !help.hidden && panel !== help) {
    const helpLeft = help.getBoundingClientRect().left;
    if (start + panel.offsetWidth > helpLeft - 8) start = Math.max(EDGE_MARGIN, helpLeft - 8 - panel.offsetWidth);
  }
  const left = toolbarPopoverLeft(start, panel.offsetWidth, root.left, viewportWidth, EDGE_MARGIN);
  panel.style.setProperty('left', `${left}px`, 'important');
  // B3 link: an accent line on the popover's edge, under (or over) the button that opened it, from the button's left end
  // like the line on the button itself.
  if (panel.id === 'pvc-tb-pop-groups') { panel.removeAttribute('data-pvc-linked'); return; }
  const linkWidth = Math.max(16, Math.min(at.width - 16, 72)), corner = 16;
  const linkLeft = Math.max(corner, Math.min(at.left - root.left - left + Math.min(8, (at.width - linkWidth) / 2), panel.offsetWidth - corner - linkWidth));
  panel.style.setProperty('--pvc-tb-link-left', `${Math.round(linkLeft)}px`);
  panel.style.setProperty('--pvc-tb-link-width', `${Math.round(linkWidth)}px`);
  panel.setAttribute('data-pvc-linked', '');
}
export function closeToolbarPopover(returnFocus = false) {
  if (!toolbarOpenPopover) return;
  const { panel, anchor } = toolbarOpenPopover;
  toolbarOpenPopover = null;
  panel.hidden = true; anchor.setAttribute('aria-expanded', 'false'); toolbarPopoverFrame(anchor).classList.remove('pvc-tb-open');
  panel.querySelectorAll('.pvc-tb-listbox').forEach(list => { list.hidden = true; });
  panel.querySelectorAll('[aria-haspopup="listbox"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
  document.removeEventListener('pointerdown', onToolbarOutsidePointer, true);
  if (panel.id === 'pvc-tb-pop-groups') updateToolbarSide(); // Brings Help back in Settings.
  if (returnFocus) anchor.focus();
}
function onToolbarOutsidePointer(event) {
  const popup = document.getElementById('pvc-controller-popup');
  if (!popup?.contains(event.target)) closeToolbarPopover();
}
// Only one popover at a time, so they never push each other around (TOOLBAR_REDESIGN.md).
export function openToolbarPopover(name) {
  const panel = document.getElementById(`pvc-tb-pop-${name}`), anchor = toolbarPopoverAnchor(name);
  if (!panel || !anchor) return;
  if (toolbarOpenPopover?.panel === panel) { closeToolbarPopover(); return; }
  closeToolbarPopover();
  toolbarOpenPopover = { panel, anchor };
  panel.hidden = false; anchor.setAttribute('aria-expanded', 'true'); toolbarPopoverFrame(anchor).classList.add('pvc-tb-open');
  if (name === 'subtiming') renderSubtitleLines(document.getElementById('pvc-tb-sub-lines'), document.getElementById('pvc-tb-sub-line-search')?.value || '');
  announceEvent('toolbarStale'); placeToolbarPopover();
  if (name === 'audiotracks' || name === 'subtracks') scrollToolbarListToChoice(panel.querySelector('.pvc-tb-list'));
  document.addEventListener('pointerdown', onToolbarOutsidePointer, true);
}
export function showToolbarBubble(show) {
  const bubble = document.getElementById('pvc-tb-bubble');
  if (!bubble) return;
  clearTimeout(toolbarBubbleTimer);
  if (!show) { toolbarBubbleTimer = setTimeout(() => { bubble.hidden = true; }, 220); return; }
  // While the name is held or dragged the bar can lag behind the pointer (edge snap, window edge), so the
  // pointer may leave and re-enter the name; that must not bring the bubble back mid-drag.
  const popup = document.getElementById('pvc-controller-popup');
  if (toolbarBrandHeld || popup?.classList.contains('pvc-dragging')) { bubble.hidden = true; return; }
  bubble.hidden = false;
  // Opens to the left of the bar; without room there it sits above or below the name instead.
  const noRoom = popup.getBoundingClientRect().left < bubble.offsetWidth + 8 + EDGE_MARGIN;
  bubble.classList.toggle('pvc-tb-bubble-stack', noRoom);
}
export function hideToolbarBubbleNow() {
  clearTimeout(toolbarBubbleTimer);
  const bubble = document.getElementById('pvc-tb-bubble'); if (bubble) bubble.hidden = true;
}
export function setToolbarGroup(id) {
  if (!TOOLBAR_GROUP_IDS.includes(id)) return;
  const chosen = id !== toolbarGroup;
  chooseToolbarGroup(id);
  const toolbar = document.getElementById('pvc-toolbar'), popup = document.getElementById('pvc-controller-popup');
  if (!toolbar) return;
  // The group button stays where it is: the bar grows or shrinks to the left (TOOLBAR_REDESIGN.md).
  const before = toolbarShown && popup && popup.style.display !== 'none' ? popup.getBoundingClientRect() : null;
  if (toolbarOpenPopover?.panel.id !== 'pvc-tb-pop-groups') closeToolbarPopover();
  for (const group of toolbar.querySelectorAll('[data-pvc-group]')) group.hidden = group.getAttribute('data-pvc-group') !== id;
  updateToolbarStrips();
  const [label, icon] = TOOLBAR_GROUP_INFO[id];
  setUiMarkup(document.getElementById('pvc-tb-mode-icon'), uiIcon(icon));
  setUiText(document.getElementById('pvc-tb-mode-label'), label);
  toolbar.querySelectorAll('.pvc-tb-dots > span').forEach((dot, index) => dot.classList.toggle('pvc-tb-on', TOOLBAR_GROUP_IDS[index] === id));
  toolbar.querySelectorAll('[data-pvc-goto]').forEach(item => {
    const on = item.getAttribute('data-pvc-goto') === id;
    item.classList.toggle('pvc-tb-on', on); item.setAttribute('aria-current', String(on));
  });
  updateToolbarModeTip();
  applyToolbarLayout();
  if (before && toolbarShown && keepPopupRightEdge(popup, before)) {
    clampPopupToViewport(popup);
    updateToolbarSide(); placeToolbarPopover();
  }
  if (chosen) syncHudPreferences();
}
// The group name inside the hint is translated on its own, so it is rebuilt on every sync.
export function updateToolbarModeTip() {
  const mode = document.getElementById('pvc-tb-mode');
  if (mode) setUiTip(mode, uiText('Grup: {0} · çift tıkla: liste · tekerlek: değiştir').replace('{0}', uiText(TOOLBAR_GROUP_INFO[toolbarGroup][0])));
}
function measureToolbarWidth(popup, toolbar) {
  popup.classList.add('pvc-toolbar-measure');
  const width = toolbar.querySelector('.pvc-tb-bar').offsetWidth;
  popup.classList.remove('pvc-toolbar-measure');
  return width;
}
// The two layouts are never visible together, so the loop and source controls exist once: the same nodes move
// between their toolbar popover and their Easy-read section, with their listeners and state.
const SHARED_CONTROLS = ['loop', 'sources'];
function placeSharedControls(inToolbar) {
  for (const name of SHARED_CONTROLS) {
    const panel = document.getElementById(`pvc-tb-pop-${name}`), host = document.getElementById(`pvc-host-${name}`);
    if (!panel || !host) continue;
    const nodes = [...(inToolbar ? host : panel).children].filter(node => !node.classList.contains('pvc-tb-help-title'));
    if (!nodes.length) continue;
    (inToolbar ? panel : host).append(...nodes);
    announceEvent('sharedControlsMoved');
  }
}
// Whether the user can see these controls now: an open popover, or an open section of a visible Easy-read panel.
export function sharedControlsOpen(name) {
  if (toolbarShown) return toolbarOpenPopover?.panel.id === `pvc-tb-pop-${name}`;
  return easyReadShown() && !document.getElementById(`pvc-section-${name}`)?.classList.contains('pvc-section-collapsed');
}
export function easyReadShown() {
  const popup = document.getElementById('pvc-controller-popup');
  return !toolbarShown && !hudCollapsed && !!popup && popup.style.display !== 'none';
}
// After a width change the panel's right edge goes back to where it was. True when it had to move.
function keepPopupRightEdge(popup, before) {
  const { width } = popup.getBoundingClientRect();
  if (Math.abs(width - before.width) <= 0.5) return false;
  popup.style.setProperty('left', `${Math.round(before.right - width)}px`, 'important');
  popup.style.setProperty('right', 'auto', 'important');
  return true;
}
// Shows the toolbar when the user chose it and the window has room; otherwise the classic panel.
export function applyToolbarLayout() {
  const popup = document.getElementById('pvc-controller-popup'), toolbar = document.getElementById('pvc-toolbar');
  const toggle = document.getElementById('pvc-layout-easyread-toggle');
  if (toggle) toggle.checked = hudLayout === 'classic';
  if (!popup || !toolbar) return;
  if (hudLayout === 'toolbar') toolbarWidthCache = measureToolbarWidth(popup, toolbar) || toolbarWidthCache;
  const viewportWidth = visibleViewport().width;
  const show = hudLayout === 'toolbar' && toolbarFitsViewport(toolbarWidthCache, viewportWidth, toolbarShown, EDGE_MARGIN);
  placeSharedControls(show);
  if (show !== toolbarShown || popup.classList.contains('pvc-layout-toolbar') !== show) {
    // Switching layouts keeps the panel's right edge, as a group change does, so a toolbar near the right edge
    // becomes a panel near the right edge (and back) instead of leaving it mid-screen.
    const before = popup.style.display !== 'none' ? popup.getBoundingClientRect() : null;
    setToolbarShown(show);
    popup.classList.toggle('pvc-layout-toolbar', show);
    if (!show) { closeToolbarPopover(); hideToolbarBubbleNow(); }
    for (const id of UI_ROOT_IDS) applyUiAccessibility(document.getElementById(id)); // The width depends on the size step.
    if (before) keepPopupRightEdge(popup, before);
  }
  // Easy-read's size step depends on the layout and the window width, so it is re-applied on every pass.
  for (const id of UI_ROOT_IDS) applyUiAccessibility(document.getElementById(id));
  updateTextScaleControls();
  if (popup.style.display !== 'none') clampPopupToViewport(popup);
  if (show) {
    announceEvent('toolbarStale'); updateToolbarSide(); placeToolbarPopover();
    // A toast shown just before the switch (e.g. "FilmDeck active") moves under the bar too.
    const toast = document.getElementById('pvc-quick-toast');
    if (toast) placeToastUnderToolbar(toast);
  }
}
// Shows a hidden panel. The window can have changed size meanwhile, so the toolbar is fitted and placed again.
export function showPanel(popup) {
  if (popup.style.display === 'block') return;
  popup.style.display = 'block';
  applyToolbarLayout();
}
export function setHudLayout(layout) {
  chooseHudLayout(layout);
  applyToolbarLayout();
  syncHudPreferences();
}
export function formatToolbarRate(rate) { return `${Number.isInteger(rate) ? rate.toFixed(1) : String(rate)}×`; }
// Popover cards use the elevated colour, so the empty part of a track gets its own visible shade.
export function paintToolbarRange(slider, ratio, color) {
  if (!slider) return;
  const percent = Math.round(Math.max(0, Math.min(1, ratio)) * 1000) / 10;
  slider.style.setProperty('background', `linear-gradient(90deg, ${color} 0%, ${color} ${percent}%, color-mix(in srgb, var(--pvc-text) 18%, transparent) ${percent}%, color-mix(in srgb, var(--pvc-text) 18%, transparent) 100%)`, 'important');
}
// Easy-read sliders show their filled part like the toolbar's; the volume slider paints its own gain colours.
// Painting writes the style attribute, which the panel observer sees, so an unchanged ratio is not painted again.
const easyReadRangeRatio = new WeakMap();
let easyReadRangeFrame = 0;
export function scheduleEasyReadRangePaint() {
  if (easyReadRangeFrame) return;
  easyReadRangeFrame = requestAnimationFrame(() => {
    easyReadRangeFrame = 0;
    for (const slider of document.querySelectorAll('#pvc-controller-popup .pvc-range-slider:not(#pvc-volume-slider)')) {
      const min = Number(slider.min) || 0, max = Number(slider.max) || 100;
      const ratio = (Number(slider.value) - min) / ((max - min) || 1);
      if (easyReadRangeRatio.get(slider) === ratio) continue;
      easyReadRangeRatio.set(slider, ratio); paintToolbarRange(slider, ratio, 'var(--pvc-accent-ink)');
    }
  });
}
// Our own list in place of a native <select> (B3 popover style). Items: { value, label, color?, base? } or
// { header }. Built from DOM nodes only, so pages with Trusted Types accept it.
export function fillToolbarList(list, items) {
  if (!list) return;
  const scrolled = list.scrollTop; // A long list is rebuilt after a choice; it stays where the user scrolled it.
  setUiMarkup(list, '');
  for (const item of items) {
    if (item.header) { const head = document.createElement('span'); head.className = 'pvc-tb-list-head'; setUiText(head, item.header); list.appendChild(head); continue; }
    const option = document.createElement('button');
    option.type = 'button'; option.className = 'pvc-tb-option'; option.setAttribute('role', 'option');
    option.setAttribute('data-pvc-value', item.value); option.setAttribute('data-pvc-i18n-skip', '');
    if (item.color) {
      const dot = document.createElement('span'); dot.className = 'pvc-tb-option-dot';
      dot.style.setProperty('background', `linear-gradient(135deg, ${item.base || item.color} 50%, ${item.color} 50%)`, 'important');
      option.appendChild(dot);
    }
    const label = document.createElement('span'); label.textContent = item.label; option.appendChild(label);
    list.appendChild(option);
  }
  if (scrolled) list.scrollTop = scrolled;
}
export function markToolbarList(list, value) {
  list?.querySelectorAll('[data-pvc-value]').forEach(option => {
    const on = option.getAttribute('data-pvc-value') === value;
    option.classList.toggle('pvc-tb-on', on);
    if (option.getAttribute('aria-selected') !== String(on)) option.setAttribute('aria-selected', String(on));
  });
}
// Puts the chosen row in the middle of a list that scrolls.
function scrollToolbarListToChoice(list) {
  const current = list?.querySelector('.pvc-tb-on');
  if (current) list.scrollTop = Math.max(0, current.offsetTop - list.clientHeight / 2 + current.offsetHeight / 2);
}
function showToolbarList(button, list, show) {
  if (!button || !list) return;
  list.hidden = !show; button.setAttribute('aria-expanded', String(show));
  if (show) scrollToolbarListToChoice(list);
  placeToolbarPopover();
}
export function bindToolbarList(button, list, pick) {
  if (!button || !list) return;
  button.addEventListener('click', event => { event.stopPropagation(); resetIdleTimer(document.getElementById('pvc-controller-popup')); showToolbarList(button, list, list.hidden); });
  list.addEventListener('click', event => {
    const option = event.target.closest('[data-pvc-value]'); if (!option) return;
    event.stopPropagation(); resetIdleTimer(document.getElementById('pvc-controller-popup'));
    pick(option.getAttribute('data-pvc-value')); showToolbarList(button, list, false); button.focus(); scheduleToolbarSync();
  });
}
// A toast sits at the top centre; when the toolbar is up there, the toast moves under it.
function toolbarToastTop() {
  const popup = document.getElementById('pvc-controller-popup');
  if (!toolbarShown || !popup || popup.style.display === 'none') return null;
  const bar = popup.querySelector('.pvc-tb-bar')?.getBoundingClientRect();
  if (!bar || bar.top > 80) return null;
  // Strips and open popovers (Help in Settings too) hang below the bar; the toast goes under those
  // that reach the top centre, where it appears.
  const centre = visibleViewport().width / 2;
  const below = [...popup.querySelectorAll('#pvc-toolbar .pvc-tb-strip, #pvc-toolbar .pvc-tb-popover')].filter(node => !node.hidden)
    .map(node => node.getBoundingClientRect()).filter(rect => rect.right > centre - 180 && rect.left < centre + 180).map(rect => rect.bottom);
  return Math.round(Math.max(bar.bottom, ...below) + 10);
}
export function placeToastUnderToolbar(toast) {
  const top = toolbarToastTop();
  if (top !== null) toast.style.setProperty('top', `${top}px`, 'important');
}
