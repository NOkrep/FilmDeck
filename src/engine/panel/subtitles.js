import { setUiText, uiIcon, uiLabel } from '../ui/messages.js';
import { resetIdleTimer } from '../ui/idle.js';
import {
  customSubtitleCues, failSubtitleLoad, loadSubtitleCues, resetSubtitleTiming, setSubtitleVisible, subtitleAppearance,
  subtitleOverlayEnabled
} from '../subtitles/state.js';
import { remoteControl, remotePresentation } from '../frames/link.js';
import { addDiagnosticLog } from '../report/log.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { decodeSubtitleBytes, subtitleLanguageHints } from '../subtitles/encoding.js';
import { parseSrtOrVttContent, setSubtitleAppearance } from '../subtitles/parse-look.js';
import {
  applySubtitleTiming, bindSubtitleLinePicker, bindSubtitleOffsetInput, clearSubtitleDrift, injectNativeTextTrackCues,
  markSubtitleSyncPoint, renderCustomSubtitleCue, renderSubtitleLines, shiftSubtitleSync, updateSubtitleDriftControls
} from '../subtitles/overlay.js';
import { monitorVideoResolution } from '../quality/watch.js';

// Section of the subtitles tab.
export function panelSubtitlesMarkup() {
  return `
      <!-- 5. BÖLÜM: Bellek İçi Harici Altyazı (.srt / .vtt) & Senkron (Madde 4) -->
      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-subtitles">
        <div class="pvc-section-header" data-target="pvc-content-subtitles">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('subtitles', 'Harici Altyazı & Senkron')}</span>
          </div>
          <span id="pvc-sub-offset-badge" class="pvc-val-badge">0ms</span>
        </div>
        <div id="pvc-content-subtitles" class="pvc-section-content">
          <input type="file" id="pvc-sub-file-input" accept=".srt,.vtt" style="display: none !important;" />
          <button id="pvc-sub-load-btn" class="pvc-action-btn pvc-full-btn pvc-raise" title="RAM üzerinden .srt veya .vtt dosyası yükle">${uiLabel('folder', '.SRT / .VTT Yükle')}</button>
          <button id="pvc-sub-toggle-btn" class="pvc-switch-btn pvc-active" role="switch" aria-checked="true" title="Altyazı katmanını göster/gizle">${uiLabel('eye', 'Altyazı: Açık')}</button>
          <label id="pvc-sub-tracks-row" class="pvc-video-target-row pvc-media-track-row" hidden><span>Videonun kendi altyazısı</span><select id="pvc-sub-tracks-select" aria-label="Videonun kendi altyazısı"></select></label>
          <div id="pvc-sub-status-text" class="pvc-status-line">
            Yüklü altyazı yok (Sıfır Depolama RAM Modu)
          </div>
          <p id="pvc-sub-why" class="pvc-settings-note" hidden></p>
          <div class="pvc-btn-grid-3">
            <button id="pvc-sub-sync-m100" class="pvc-action-btn" title="Altyazıyı 100ms geri çek">${uiLabel('rewind', '-100ms')}</button>
            <button id="pvc-sub-sync-reset" class="pvc-action-btn" title="Senkron kaymasını sıfırla">${uiLabel('reset', '0ms Sıfırla')}</button>
            <button id="pvc-sub-sync-p100" class="pvc-action-btn" title="Altyazıyı 100ms ileri al">${uiLabel('forward', '+100ms')}</button>
          </div>
          <div class="pvc-sub-drift" aria-label="Zamanla kayma düzeltmesi">
            <p id="pvc-sub-drift-status" class="pvc-settings-note">Altyazı zamanla kayıyorsa: doğruyken 1. noktayı kaydedin, kayınca − / + ile düzeltip 2. noktayı kaydedin.</p>
            <div class="pvc-btn-grid-2">
              <button id="pvc-sub-drift-mark" class="pvc-action-btn pvc-raise">${uiLabel('pin', '1. noktayı kaydet')}</button>
              <button id="pvc-sub-drift-cancel" class="pvc-action-btn pvc-raise" data-pvc-drift-action="cancel" hidden>Vazgeç</button>
            </div>
          </div>
          <details id="pvc-sub-jump" class="pvc-sub-appearance">
            <summary>Kaymayı yaz veya satır seç</summary>
            <label class="pvc-sub-field"><span>Kaymayı yaz (− erken, + geç)</span>
              <span class="pvc-sub-field-row"><span class="pvc-line pvc-line-one"><input type="text" id="pvc-sub-offset-input" class="pvc-sub-input" placeholder="örn. -41:35 veya +2.5" autocomplete="off" spellcheck="false" /></span><button id="pvc-sub-offset-apply" class="pvc-action-btn pvc-raise">Uygula</button></span></label>
            <label class="pvc-sub-field"><span>Şu an bu satır</span>
              <span class="pvc-line pvc-line-one"><input type="search" id="pvc-sub-line-search" class="pvc-sub-input" placeholder="Duyduğunuz bir kelimeyi yazın" autocomplete="off" spellcheck="false" /></span></label>
            <div id="pvc-sub-lines" class="pvc-sub-lines" role="listbox" aria-label="Altyazı satırları"></div>
            <p class="pvc-settings-note">Şu an duyduğunuz satırı seçin; altyazı o satırdan devam eder.</p>
          </details>
          <details class="pvc-sub-appearance">
            <summary>Altyazı görünümü</summary>
            <label>Yazı boyutu <output id="pvc-sub-fontSize-value">20px</output><input id="pvc-sub-fontSize" type="range" min="12" max="48" value="20" class="pvc-range-slider" /></label>
            <label>Alt kenardan uzaklık <output id="pvc-sub-bottom-value">%8</output><input id="pvc-sub-bottom" type="range" min="0" max="40" value="8" class="pvc-range-slider" /></label>
            <label>Arka plan opaklığı <output id="pvc-sub-background-value">%82</output><input id="pvc-sub-background" type="range" min="0" max="100" value="82" class="pvc-range-slider" /></label>
            <label>Yazı rengi <select id="pvc-sub-color"><option value="white">Beyaz</option><option value="yellow">Sarı</option></select></label>
            <button id="pvc-sub-appearance-reset" class="pvc-action-btn">${uiLabel('reset', 'Görünümü sıfırla')}</button>
            <p class="pvc-settings-note">Yazı boyutu katmanda uygulanır; yerel tam ekran/PiP yazısını tarayıcı yönetir.</p>
          </details>
        </div>
      </div>
`;
}

export function setupPanelSubtitles(popup) {
  const subFileInput = popup.querySelector('#pvc-sub-file-input');
  const subStatusText = popup.querySelector('#pvc-sub-status-text');
  const subToggleBtn = popup.querySelector('#pvc-sub-toggle-btn');

  popup.querySelector('#pvc-sub-load-btn').onclick = (e) => {
    e.stopPropagation();
    subFileInput.click();
  };

  subFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (remotePresentation && file.size > 4000000) { subFileInput.value = ''; showToast('Altyazı dosyası gömülü oynatıcı için çok büyük.'); return; }
    const reader = new FileReader();
    reader.onload = (loadEvt) => {
      const bytes = loadEvt.target && loadEvt.target.result;
      const decoded = bytes instanceof ArrayBuffer
        ? decodeSubtitleBytes(new Uint8Array(bytes), subtitleLanguageHints(file.name, [document.documentElement?.lang, ...(navigator.languages || [])]))
        : null;
      const content = decoded?.text;
      if (typeof content === 'string') {
        const parsedCues = parseSrtOrVttContent(content);
        subFileInput.value = '';
        if (parsedCues.length === 0) {
          failSubtitleLoad('empty');
          addDiagnosticLog('WARN', 'SUBTITLE_PARSE_EMPTY');
          if (subStatusText) {
            setUiText(subStatusText, 'Geçerli altyazı satırı okunamadı. SRT/VTT biçimini kontrol edin.');
            subStatusText.style.color = 'var(--pvc-danger, #f43f5e)';
          }
          showToast('Altyazı yüklenemedi: geçerli zamanlanmış satır bulunamadı.');
          return;
        }
        loadSubtitleCues(parsedCues);
        subToggleBtn.classList.add('pvc-active'); subToggleBtn.setAttribute('aria-checked', 'true');
        setUiText(subToggleBtn, 'Altyazı: Açık', 'eye');
        addDiagnosticLog('INFO', 'SUBTITLE_LOADED');
        setUiText(document.getElementById('pvc-sub-offset-badge'), '0ms');
        updateSubtitleDriftControls();
        if (subStatusText) {
          setUiText(subStatusText, `${file.name} (${customSubtitleCues.length} satır RAM'de)`);
          subStatusText.style.color = 'var(--pvc-success, #34d399)';
        }
        const { video } = findVideoAndPlayer();
        if (remotePresentation) {
          setUiText(subStatusText, 'Altyazı aktarılıyor...');
          remoteControl('subtitle-load', parsedCues).then(reply => {
            if (!reply.ok) showToast('Gömülü oynatıcı bu isteği uygulayamadı.');
            else showToast(`Altyazı Yüklendi: ${parsedCues.length} satır`);
          });
          return;
        } else if (video) {
          monitorVideoResolution(video);
          injectNativeTextTrackCues(video);
          renderCustomSubtitleCue(video);
        }
        showToast(`Altyazı Yüklendi: ${customSubtitleCues.length} satır`);
      }
    };
    reader.onerror = () => {
      failSubtitleLoad('read-error');
      addDiagnosticLog('WARN', 'SUBTITLE_READ_FAILED');
      subFileInput.value = '';
      if (subStatusText) {
        setUiText(subStatusText, 'Altyazı dosyası okunamadı.');
        subStatusText.style.color = 'var(--pvc-danger, #f43f5e)';
      }
      showToast('Altyazı dosyası okunamadı.');
    };
    reader.readAsArrayBuffer(file);
  });

  subToggleBtn.onclick = (e) => {
    e.stopPropagation();
    setSubtitleVisible(!subtitleOverlayEnabled);
    subToggleBtn.classList.toggle('pvc-active', subtitleOverlayEnabled); subToggleBtn.setAttribute('aria-checked', String(subtitleOverlayEnabled));
    setUiText(subToggleBtn, subtitleOverlayEnabled ? 'Altyazı: Açık' : 'Altyazı: Gizli', subtitleOverlayEnabled ? 'eye' : 'eyeOff');
    if (remotePresentation) { remoteControl('subtitle-visible', subtitleOverlayEnabled); return; }
    const { video } = findVideoAndPlayer();
    if (video) {
      injectNativeTextTrackCues(video);
      renderCustomSubtitleCue(video);
    }
  };

  popup.querySelector('#pvc-sub-sync-m100').onclick = (e) => { e.stopPropagation(); shiftSubtitleSync(-100); };
  for (const key of ['fontSize', 'bottom', 'background', 'color']) {
    const input = popup.querySelector(`#pvc-sub-${key}`);
    input.value = String(subtitleAppearance[key]);
    input.addEventListener(key === 'color' ? 'change' : 'input', e => {
      e.stopPropagation(); resetIdleTimer(popup);
      setSubtitleAppearance(key, key === 'color' ? input.value : Number(input.value));
    });
  }
  popup.querySelector('#pvc-sub-appearance-reset').onclick = e => {
    e.stopPropagation();
    for (const [key, value] of Object.entries({ fontSize: 20, bottom: 8, background: 82, color: 'white' })) setSubtitleAppearance(key, value);
  };
  popup.querySelector('#pvc-sub-sync-p100').onclick = (e) => { e.stopPropagation(); shiftSubtitleSync(100); };
  popup.querySelector('#pvc-sub-sync-reset').onclick = (e) => {
    e.stopPropagation();
    if (remotePresentation) { remoteControl('subtitle-offset', 0); return; }
    resetSubtitleTiming(); applySubtitleTiming();
    addDiagnosticLog('INFO', 'SUBTITLE_OFFSET_CHANGED', { offsetMs: 0 });
    showToast('Altyazı Senkronu Sıfırlandı (0ms)');
  };
  popup.querySelector('#pvc-sub-drift-mark').onclick = e => { e.stopPropagation(); markSubtitleSyncPoint(); };
  popup.querySelector('#pvc-sub-drift-cancel').onclick = e => {
    e.stopPropagation(); clearSubtitleDrift(e.currentTarget.getAttribute('data-pvc-drift-action') === 'cancel' ? 'cancel' : 'clear');
  };
  bindSubtitleOffsetInput(popup.querySelector('#pvc-sub-offset-input'), popup.querySelector('#pvc-sub-offset-apply'));
  bindSubtitleLinePicker(popup.querySelector('#pvc-sub-line-search'), popup.querySelector('#pvc-sub-lines'));
  popup.querySelector('#pvc-sub-jump').addEventListener('toggle', event => {
    if (event.target.open) renderSubtitleLines(popup.querySelector('#pvc-sub-lines'), popup.querySelector('#pvc-sub-line-search').value);
  });
  updateSubtitleDriftControls();
}
