import { uiIcon, uiLabel, uiWaiting } from '../ui/messages.js';
import { resetIdleTimer } from '../ui/idle.js';
import { remoteControl, remotePresentation } from '../frames/link.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { findVideoAndPlayer, setControlledVideo } from '../media/discovery.js';
import { answerFrameLoss } from '../features/frame-loss.js';
import { renderDynamicQualityButtons } from '../quality/control.js';
import {
  lastObservedResolution, monitorVideoResolution, updateRealtimeResolutionBadge, updateVideoTargetControls
} from '../quality/watch.js';
import { reportAnonymousError, showAdapterPickerModal, showDrmInfoModal } from '../ui/dialogs.js';

// Rows above the sections: resolution, adapter, video target, DRM, frame loss, no video.
export function panelStatusMarkup() {
  return `
      <!-- Canlı Render Çözünürlüğü Rozeti -->
      <div id="pvc-realtime-res-container" class="pvc-info-bar" title="Oynatıcıda o an işlenen video piksel boyutu">
        ${uiWaiting('pvc-res-wait')}<span id="pvc-realtime-res-badge" class="pvc-info-value" aria-live="polite">
          ${uiLabel('video', 'Gerçek: Ölçülüyor...')}
        </span>
        <button id="pvc-refresh-res-btn" class="pvc-mini-btn pvc-mini-icon" title="Çözünürlük ve Paketleri Yenile">${uiIcon('refresh')}</button>
      </div>

      <!-- Basamaklı Adaptör Durumu & Manuel Seçici Barı -->
      <div id="pvc-adapter-bar" class="pvc-info-bar">
        <div class="pvc-info-group">
          <span class="pvc-info-label">Adaptör:</span>
          <span id="pvc-active-adapter-badge" class="pvc-val-badge">Otomatik</span>
        </div>
        <button id="pvc-change-adapter-btn" class="pvc-mini-btn pvc-raise" title="Adaptör Listesini Aç ve Değiştir">${uiLabel('chevron', 'Değiştir')}</button>
      </div>

      <label class="pvc-video-target-row"><span>Video hedefi</span><select id="pvc-video-target" aria-label="Video hedefi"><option value="auto">Otomatik seçim</option></select></label>

      <!-- DRM Koruma Rozeti -->
      <button type="button" id="pvc-drm-status-badge" class="pvc-alert pvc-alert-warning" style="display: none;">
        <span>${uiLabel('shield', 'DRM Korumalı Akış (Güvenli Mod)')}</span>
      </button>

      <!-- Sürekli kare kaybı önerisi: yalnız kullanıcı yanıtlarsa bir şey değişir -->
      <div id="pvc-frame-loss-notice" class="pvc-hide-on-collapse" role="status" style="display: none;">
        <p id="pvc-frame-loss-text"></p>
        <div class="pvc-frame-loss-actions">
          <button type="button" id="pvc-frame-loss-yes" class="pvc-chip-btn">Evet</button>
          <button type="button" id="pvc-frame-loss-no" class="pvc-chip-btn">Hayır</button>
        </div>
      </div>

      <!-- Video Bulunamadı Uyarısı -->
      <div id="pvc-no-video-alert" class="pvc-alert pvc-alert-danger" style="display: none;">
        <div class="pvc-alert-title">${uiLabel('warning', 'Aktif Oynatıcı Bekleniyor')}</div>
        <div class="pvc-alert-text">Sayfadaki video henüz başlamadı veya farklı bir çerçeve içinde.</div>
        <div class="pvc-alert-actions">
          <button id="pvc-rescan-btn" class="pvc-mini-btn pvc-mini-btn-strong">${uiLabel('refresh', 'Yeniden Tara')}</button>
          <button id="pvc-quick-report-btn" class="pvc-mini-btn">${uiLabel('report', 'Teşhis Raporu')}</button>
        </div>
      </div>
`;
}

export function setupPanelStatus(popup) {
  const videoTarget = popup.querySelector('#pvc-video-target');
  videoTarget.addEventListener('change', e => {
    e.stopPropagation();
    if (remotePresentation) { remoteControl('target', videoTarget.value === 'auto' ? -1 : Number(videoTarget.value)); return; }
    const candidate = videoTarget.__nokVideos?.[Number(videoTarget.value)];
    setControlledVideo(videoTarget.value !== 'auto' && candidate?.isConnected !== false ? candidate || null : null);
    renderDynamicQualityButtons(); updateRealtimeResolutionBadge(); resetIdleTimer(popup);
  });
  updateVideoTargetControls();

  popup.querySelector('#pvc-refresh-res-btn').onclick = (e) => {
    e.stopPropagation();
    if (remotePresentation) { remoteControl('refresh'); return; }
    updateRealtimeResolutionBadge();
    renderDynamicQualityButtons();
    showToast(`Güncellendi: ${lastObservedResolution}`);
  };

  popup.querySelector('#pvc-change-adapter-btn').onclick = (e) => {
    e.stopPropagation();
    showAdapterPickerModal();
  };

  popup.querySelector('#pvc-drm-status-badge').onclick = (e) => {
    e.stopPropagation();
    showDrmInfoModal();
  };

  popup.querySelector('#pvc-rescan-btn').onclick = (e) => {
    e.stopPropagation();
    if (remotePresentation) { remoteControl('refresh'); return; }
    const { video } = findVideoAndPlayer();
    if (video) {
      monitorVideoResolution(video);
      updateRealtimeResolutionBadge();
      renderDynamicQualityButtons();
      showToast('Video başarıyla yakalandı!');
    } else {
      showToast('Video henüz bulunamadı');
    }
  };

  popup.querySelector('#pvc-quick-report-btn').onclick = (e) => {
    e.stopPropagation();
    reportAnonymousError('NO_VIDEO_FOUND');
  };

  popup.querySelector('#pvc-frame-loss-yes').onclick = (e) => { e.stopPropagation(); answerFrameLoss(true); };
  popup.querySelector('#pvc-frame-loss-no').onclick = (e) => { e.stopPropagation(); answerFrameLoss(false); };
}
