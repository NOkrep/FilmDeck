import { uiIcon, uiLabel, uiWaiting } from '../ui/messages.js';
import { resetIdleTimer } from '../ui/idle.js';
import { setSpeed } from '../media/speed.js';
import { currentAudioVolumePercent, seekBy, setAudioMode, setAudioVolume, updateVolumeSliderVisualGain } from '../media/audio.js';
import { retryPuhuSource } from '../quality/control.js';

// Sections of the player tab: speed, loop, audio, quality.
export function panelPlayerMarkup() {
  return `
      <!-- 1. BÖLÜM: Oynatma Hızı & Sarma -->
      <div class="pvc-menu-section" id="pvc-section-speed">
        <div class="pvc-section-header" data-target="pvc-content-speed">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('speed', 'Oynatma Hızı & Sarma')}</span>
          </div>
          <span id="pvc-hdr-speed-badge" class="pvc-val-badge">1.0x</span>
        </div>
        <div id="pvc-content-speed" class="pvc-section-content">
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound">0.25x</span>
            <input type="range" id="pvc-speed-slider" aria-label="Oynatma hızı" min="0.25" max="3.0" step="0.25" value="1.0" class="pvc-range-slider" title="Çift tıklayarak 1.0x değerine sıfırlayabilirsiniz ([ / ])" />
            <span class="pvc-slider-bound">3.0x</span>
          </div>
          <div class="pvc-quick-speed-buttons">
            <button class="pvc-chip-btn" data-speed="1.0">1.0x</button>
            <button class="pvc-chip-btn" data-speed="1.25">1.25x</button>
            <button class="pvc-chip-btn" data-speed="1.5">1.5x</button>
            <button class="pvc-chip-btn" data-speed="2.0">2.0x</button>
          </div>
          <div class="pvc-btn-grid-4" style="margin-top: 6px;">
            <button id="pvc-seek-m30" class="pvc-action-btn">${uiLabel('rewind', '-30s')}</button>
            <button id="pvc-seek-m10" class="pvc-action-btn">${uiLabel('rewind', '-10s')}</button>
            <button id="pvc-seek-p10" class="pvc-action-btn">${uiLabel('forward', '+10s')}</button>
            <button id="pvc-seek-p30" class="pvc-action-btn">${uiLabel('forward', '+30s')}</button>
          </div>
        </div>
      </div>

      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-loop" hidden>
        <div class="pvc-section-header" data-target="pvc-content-loop">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('repeat', 'Döngü')}</span>
          </div>
          <span id="pvc-hdr-loop-badge" class="pvc-val-badge"></span>
        </div>
        <div id="pvc-content-loop" class="pvc-section-content"><div id="pvc-host-loop" class="pvc-er-host"></div></div>
      </div>

      <!-- 2. BÖLÜM: Ses Düzeyi (%0 - %300 Booster) & Stereo/Mono (Madde 8) -->
      <div class="pvc-menu-section" id="pvc-section-audio">
        <div class="pvc-section-header" data-target="pvc-content-audio">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('volume', 'Ses Seviyesi & Kanallar')}</span>
          </div>
          <div style="display: flex; gap: 4px; align-items: center;">
            <span id="pvc-hdr-audio-badge" class="pvc-val-badge">STEREO</span>
            <span id="pvc-hdr-volume-badge" class="pvc-val-badge">%100</span>
          </div>
        </div>
        <div id="pvc-content-audio" class="pvc-section-content">
          <div class="pvc-slider-row">
            <span class="pvc-slider-bound">%0</span>
            <input type="range" id="pvc-volume-slider" aria-label="Ses" min="0" max="300" step="5" value="100" class="pvc-range-slider pvc-gain-normal" title="Ses (%0-%300 Güçlendirici) • Çift tıklayarak %100'e sıfırlayın" />
            <span class="pvc-slider-bound" style="color: var(--pvc-danger, #f43f5e);" title="Maksimum %300 Ses Güçlendirici">%300</span>
          </div>
          <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px; margin-top: 4px;">
            <div class="pvc-quick-speed-buttons" style="flex: 1 1 100%;">
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="0">%0</button>
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="100">%100</button>
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="200">%200</button>
              <button class="pvc-chip-btn pvc-vol-preset-btn" data-vol="300">%300</button>
            </div>
            <div class="pvc-segment" role="group" aria-label="Ses kanalı">
              <button id="pvc-audio-stereo-btn" class="pvc-audio-mode-btn pvc-audio-active" title="Stereo (M)">${uiLabel('headphones', 'Stereo')}</button>
              <button id="pvc-audio-mono-btn" class="pvc-audio-mode-btn" title="Mono (M)">${uiLabel('monoSource', 'Mono')}</button>
            </div>
          </div>
          <label id="pvc-audio-tracks-row" class="pvc-video-target-row pvc-media-track-row" hidden><span>Ses parçası</span><select id="pvc-audio-tracks-select" aria-label="Ses parçası"></select></label>
        </div>
      </div>

      <!-- 3. BÖLÜM: Akış Paket Kaliteleri -->
      <div class="pvc-menu-section pvc-section-collapsed" id="pvc-section-quality">
        <div class="pvc-section-header" data-target="pvc-content-quality">
          <div class="pvc-section-title-wrap">
            <span class="pvc-section-arrow">${uiIcon('chevron')}</span>
            <span class="pvc-label">${uiLabel('video', 'Akış Paket Kaliteleri')}</span>
          </div>
          <span id="pvc-quality-count-badge" class="pvc-val-badge">Paketler...</span>
        </div>
        <div id="pvc-content-quality" class="pvc-section-content">
          <div id="pvc-dynamic-quality-container" class="pvc-quality-chips"></div>
          <div class="pvc-wait-row">${uiWaiting('pvc-quality-wait')}<p id="pvc-quality-status" class="pvc-settings-note" aria-live="polite">Kalite isteği yok.</p></div>
          <button type="button" id="pvc-puhu-retry-source-btn" class="pvc-action-btn pvc-raise" hidden title="Alternatif 1080p kaynağını yeniden dener; gerekirse sayfayı yeniler. Yenileme bellek içi ayarları ve altyazıları sıfırlar.">${uiLabel('refresh', '1080p kaynağını yeniden dene')}${uiWaiting('pvc-puhu-retry-wait')}</button>
        </div>
      </div>
`;
}

export function setupPanelPlayer(popup) {
  // Hız Slider + Çift Tıkla Sıfırlama (Madde 8)
  const speedSlider = popup.querySelector('#pvc-speed-slider');
  speedSlider.addEventListener('input', (e) => {
    e.stopPropagation();
    resetIdleTimer(popup);
    setSpeed(parseFloat(e.target.value));
  });
  speedSlider.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    setSpeed(1.0);
  });

  popup.querySelectorAll('.pvc-chip-btn[data-speed]').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      setSpeed(parseFloat(btn.getAttribute('data-speed')));
    };
  });

  // Sarma Butonları
  popup.querySelector('#pvc-seek-m30').onclick = (e) => { e.stopPropagation(); seekBy(-30); };
  popup.querySelector('#pvc-seek-m10').onclick = (e) => { e.stopPropagation(); seekBy(-10); };
  popup.querySelector('#pvc-seek-p10').onclick = (e) => { e.stopPropagation(); seekBy(10); };
  popup.querySelector('#pvc-seek-p30').onclick = (e) => { e.stopPropagation(); seekBy(30); };

  // Ses Slider (%0 - %300) + Görsel Renk Geçişi + Çift Tıkla Sıfırlama (Madde 8)
  const volumeSlider = popup.querySelector('#pvc-volume-slider');
  updateVolumeSliderVisualGain(volumeSlider, currentAudioVolumePercent);
  volumeSlider.addEventListener('input', (e) => {
    e.stopPropagation();
    resetIdleTimer(popup);
    setAudioVolume(parseInt(e.target.value, 10));
  });
  volumeSlider.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    setAudioVolume(100);
  });

  popup.querySelectorAll('.pvc-vol-preset-btn').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      resetIdleTimer(popup);
      setAudioVolume(parseInt(btn.getAttribute('data-vol'), 10));
    };
  });

  popup.querySelector('#pvc-audio-stereo-btn').onclick = (e) => { e.stopPropagation(); setAudioMode('stereo'); };
  popup.querySelector('#pvc-audio-mono-btn').onclick = (e) => { e.stopPropagation(); setAudioMode('mono'); };

  popup.querySelector('#pvc-puhu-retry-source-btn').onclick = retryPuhuSource;
}
