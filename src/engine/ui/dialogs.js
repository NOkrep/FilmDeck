import { EXTENSION_VERSION } from '../core/intro.js';
import { localizeUi, setUiMarkup, setUiText, uiIcon, uiLabel, uiLanguage, uiText } from './messages.js';
import { decorateUiComponents } from './themes.js';
import { forceAdapter, GITHUB_REPO_URL, HOSTNAME, UI_DIALOG_SELECTOR, userForcedAdapterName } from '../core/state.js';
import { remoteControl, remotePresentation } from '../frames/link.js';
import { applyUiAccessibility } from './accessibility.js';
import { placeOnPage, showToast } from './fullscreen-toast.js';
import { detectDrmStatus } from '../media/drm.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { ALL_ADAPTERS } from '../players/registry.js';
import { getActiveAdapter } from '../quality/adapter.js';
import { renderDynamicQualityButtons } from '../quality/control.js';
import { updateRealtimeResolutionBadge } from '../quality/watch.js';
import {
  buildDiagnosticPayload, DIAGNOSTIC_PLATFORMS, diagnosticChoice, diagnosticPagePlatform, diagnosticPlatform
} from '../report/payload.js';

export function reportAnonymousError(errorCode) {
  if (remotePresentation) { remoteControl('report').then(reply => { if (reply.ok && reply.report) showErrorModal(reply.report); }); return; }
  showErrorModal(buildDiagnosticPayload(errorCode));
}
// Shared dialog behaviour: named by its title, focus starts inside, Tab stays inside,
// Escape closes, and focus returns to the control that opened it.
const UI_DIALOG_FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function closeUiDialog(modal) {
  if (modal.__nokClose) modal.__nokClose(); else modal.remove();
}
// Keys belong to the open window. Stopping them on the window's own element is too late: a site that listens in the
// capture phase has already had them, paused the video and swallowed the space. So they are taken on the browser window
// and handed over here. early-hooks.js calls this first; a browser without it still has the listeners below.
function guardDialogKeys(event) {
  const modal = [...document.querySelectorAll(UI_DIALOG_SELECTOR)].at(-1);
  if (!modal?.__nokKeydown) return;
  const inside = modal.contains(event.target);
  if (event.type.startsWith('focus')) { if (inside) event.stopImmediatePropagation(); return; } // A site's own focus trap would pull it back.
  if (!inside && !event.isTrusted) return; // The site's own synthetic events stay its own.
  event.stopImmediatePropagation();
  // The browser types the key into whatever has the focus after this, so the first key after a theft is not lost.
  if (!inside) modal.__nokTakeFocus();
  if (event.type === 'keydown') modal.__nokKeydown(event);
}
window.__nokDialogKeys = guardDialogKeys;
for (const type of ['keydown', 'keypress', 'keyup', 'focus', 'focusin']) window.addEventListener(type, guardDialogKeys, true);

function activateUiDialog(modal, { initial = null, keepOnEscape = () => false } = {}) {
  const opener = document.activeElement;
  const title = modal.querySelector('.pvc-modal-header > span');
  if (title) { title.id = `${modal.id}-title`; modal.setAttribute('aria-labelledby', title.id); }
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  // Clicking plain text focuses the dialog itself, so the next Tab cannot leave it.
  modal.tabIndex = -1;
  const focusable = () => [...modal.querySelectorAll(UI_DIALOG_FOCUSABLE)].filter(item => item.getClientRects().length > 0);
  modal.__nokClose = () => {
    modal.remove();
    if (opener?.isConnected && opener !== document.body) { try { opener.focus({ preventScroll: true }); } catch (_) {} }
  };
  modal.__nokKeydown = e => {
    if (e.key === 'Escape') {
      if (!keepOnEscape()) { e.preventDefault(); closeUiDialog(modal); }
      return;
    }
    if (e.key !== 'Tab') return;
    const items = focusable();
    if (!items.length) { e.preventDefault(); modal.focus(); return; }
    const at = items.indexOf(document.activeElement);
    if (e.shiftKey ? at <= 0 : at === -1 || at === items.length - 1) {
      e.preventDefault();
      items[e.shiftKey ? items.length - 1 : 0].focus();
    }
  };
  // The window covers the page, so only a script can take the focus out of it: a player that wants its keys back, or an
  // embedded one, whose keys never reach this page. At most three returns a second, so two scripts cannot fight forever.
  let last = null, returns = [];
  modal.__nokTakeFocus = () => (last?.isConnected ? last : modal).focus({ preventScroll: true });
  modal.addEventListener('focusout', e => {
    last = e.target;
    setTimeout(() => {
      if (!modal.isConnected || modal.contains(document.activeElement)) return;
      returns = returns.filter(time => Date.now() - time < 1000);
      if (returns.length < 3 && returns.push(Date.now())) modal.__nokTakeFocus();
    }, 0);
  });
  (modal.querySelector(initial || UI_DIALOG_FOCUSABLE) || modal).focus();
}

function showErrorModal(payload) {
  const existing = document.getElementById('pvc-error-modal');
  if (existing) existing.remove();

  const updatePayloadJson = () => {
    payload.problem = diagnosticChoice(modal.querySelector('#pvc-report-problem').value,
      ['unspecified', 'detection', 'quality', 'speed', 'volume', 'subtitles', 'pip', 'hud'], 'unspecified');
    // Notlar ancak kullanıcının açık seçimiyle dışa aktarılır. Otomatik anonimlik iddiası yoktur.
    delete payload.userComments;
    delete payload.siteDomain; delete payload.siteDomainContext;
    payload.platform = 'other'; payload.platformScope = 'unlisted';
    if (modal.querySelector('#pvc-include-site').checked) {
      const domain = (window.location?.hostname || HOSTNAME).toLowerCase().replace(/\.$/, '');
      if (domain.length <= 253 && /^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/.test(domain)
          && !/(^|\.)(localhost|local|internal|invalid|test)$/.test(domain)) {
        payload.siteDomain = domain;
        payload.siteDomainContext = window === window.top ? 'page' : 'frame';
        const platform = window === window.top ? diagnosticPlatform(domain) : diagnosticPagePlatform;
        payload.platform = diagnosticChoice(platform, Object.keys(DIAGNOSTIC_PLATFORMS), 'other');
        if (payload.platform !== 'other') payload.platformScope = 'page';
      }
    }
    delete payload.deleteAfterResolutionRequested;
    if (modal.querySelector('#pvc-request-deletion').checked === true) payload.deleteAfterResolutionRequested = true;
    if (modal.querySelector('#pvc-include-comment').checked) {
      payload.userComments = modal.querySelector('#pvc-user-feedback-input').value.slice(0, 4000);
    }
    return JSON.stringify(payload, null, 2);
  };

  const modal = document.createElement('div');
  modal.id = 'pvc-error-modal';
  setUiMarkup(modal, `
      <div class="pvc-modal-card">
        <div class="pvc-modal-header">
          <span>${uiLabel('report', `Gizlilik Odaklı Teşhis Raporu (v${EXTENSION_VERSION})`)}</span>
          <button id="pvc-close-modal-btn" aria-label="Raporu Kapat">${uiIcon('close')}</button>
        </div>
        <div class="pvc-modal-body">
          <p class="pvc-modal-desc">
            Yalnızca sınırlı oynatıcı bilgileri hazırlanır; otomatik gönderim yapılmaz.
            Otomatik rapor alanlarına adresler, hesap bilgileri, izleme konumu ve sayfa konsolu eklenmez.
          </p>
          <label class="pvc-report-field"><span>Sorun yaşanan kontrol</span>
            <select id="pvc-report-problem">
              <option value="unspecified">Seçilmedi</option><option value="detection">Video bulma</option>
              <option value="quality">Kalite</option><option value="speed">Hız</option>
              <option value="volume">Ses</option><option value="subtitles">Altyazı</option>
              <option value="pip">PiP</option><option value="hud">Kontrol paneli</option>
            </select>
          </label>
          <div style="margin-bottom: 12px;">
            <label class="pvc-report-field pvc-report-check"><span>Site bilgisini rapora ekle (isteğe bağlı)</span><span class="pvc-check"><input id="pvc-include-site" type="checkbox"></span></label>
            <p id="pvc-site-scope-note" class="pvc-modal-desc"></p>
            <output id="pvc-site-domain-preview"></output>
            <label class="pvc-report-field pvc-report-check"><span>Kendi açıklamamı rapora ekle (isteğe bağlı)</span><span class="pvc-check"><input id="pvc-include-comment" type="checkbox"></span></label>
            <span class="pvc-line"><textarea id="pvc-user-feedback-input" disabled maxlength="4000" aria-label="İsteğe bağlı açıklama" placeholder="Ad, e-posta, adres, bağlantı veya hesap bilgisi yazmayın."></textarea></span>
            <output id="pvc-comment-count" aria-label="Açıklama karakter sayısı">0 / 4000</output>
            <p class="pvc-modal-desc">Açıklamanız otomatik anonimleştirilmez. Paylaşmadan önce aşağıdaki raporu kontrol edin.
              Bu panel sayfanın içinde çalışır; yazdığınız açıklama sayfanın betiklerinden gizlenmez.
              GitHub hesabınızı paylaşımınıza bağlayabilir.</p>
          </div>
          <label class="pvc-report-field pvc-report-check"><span>Sorun çözüldüğünde bu issue’nun / raporun silinmesini talep ediyorum.</span><span class="pvc-check"><input id="pvc-request-deletion" type="checkbox"></span></label>
          <p class="pvc-modal-desc">Bu seçim yalnızca bir talep ekler. Silme işlemi platformun olanaklarına ve yetkili kişinin işlemine bağlıdır; otomatik silme veya kopyaların kaldırılması garanti edilmez.</p>
          <pre id="pvc-modal-code-block" class="pvc-modal-code"></pre>
        </div>
        <div class="pvc-modal-footer">
          <button id="pvc-copy-payload-btn" class="pvc-modal-btn-secondary pvc-raise">${uiLabel('copy', 'JSON Kopyala')}</button>
          <a id="pvc-open-github-link" href="#" target="_blank" rel="noopener noreferrer" class="pvc-modal-btn-primary pvc-raise">${uiLabel('github', 'Kopyala ve GitHub’da aç')}</a>
        </div>
      </div>
    `);

  mountUiDialog(modal);

  ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'dblclick'].forEach(evtType => {
    modal.addEventListener(evtType, (e) => {
      e.stopPropagation();
      if (e.target === modal) closeUiDialog(modal);
    });
  });

  const feedbackInput = modal.querySelector('#pvc-user-feedback-input');
  const codeBlock = modal.querySelector('#pvc-modal-code-block');
  const ghLink = modal.querySelector('#pvc-open-github-link');
  const includeComment = modal.querySelector('#pvc-include-comment');
  modal.querySelector('#pvc-report-problem').value = diagnosticChoice(payload.problem,
    ['unspecified', 'detection', 'quality', 'speed', 'volume', 'subtitles', 'pip', 'hud'], 'unspecified');

  const refreshLinks = () => {
    const updatedJson = updatePayloadJson();
    codeBlock.textContent = updatedJson;
    modal.querySelector('#pvc-comment-count').textContent = `${Math.min(feedbackInput.value.length, 4000)} / 4000`;
    modal.querySelector('#pvc-site-domain-preview').textContent = payload.siteDomain || '';
    setUiText(modal.querySelector('#pvc-site-scope-note'), window === window.top
      ? 'Sayfa alan adı; tam adres ve içerik yolu eklenmez.' : 'Oynatıcı çerçevesinin alan adı; ana sitenin adı olmayabilir.');
    // The bilingual issue form (.github/ISSUE_TEMPLATE/site_support.yml). Only a fixed, non-identifying title enters
    // the address; the report and comment never do, they travel by the clipboard. A deletion request is marked in the
    // title because a form ignores a body, and the user ticks the form's own deletion box.
    const deletion = payload.deleteAfterResolutionRequested === true ? ' (deletion requested)' : '';
    const issueTitle = encodeURIComponent(`[Diagnostic/v${EXTENSION_VERSION}]: ${payload.platform} - ${payload.problem}${deletion}`);
    ghLink.href = `${GITHUB_REPO_URL}/issues/new?template=site_support.yml&title=${issueTitle}`;
  };
  // Clipboard first, synchronously inside the click, before the new tab takes focus; a page without the
  // Clipboard API (plain http) falls back to the selection copy.
  const copyReport = () => {
    const text = updatePayloadJson();
    const legacy = () => {
      const field = document.createElement('textarea');
      field.value = text; field.setAttribute('readonly', ''); field.style.cssText = 'position:fixed;opacity:0;pointer-events:none;';
      modal.appendChild(field); field.select();
      let done = false;
      try { done = document.execCommand('copy'); } catch (_) {}
      field.remove();
      return done;
    };
    try { if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).then(() => true, () => false); } catch (_) {}
    return Promise.resolve(legacy());
  };

  feedbackInput.addEventListener('input', refreshLinks);
  modal.querySelector('#pvc-include-site').addEventListener('change', refreshLinks);
  modal.querySelector('#pvc-report-problem').addEventListener('change', refreshLinks);
  modal.querySelector('#pvc-request-deletion').addEventListener('change', refreshLinks);
  includeComment.addEventListener('change', () => {
    feedbackInput.disabled = !includeComment.checked;
    if (!includeComment.checked) feedbackInput.value = '';
    refreshLinks();
  });
  // The link still opens the form itself (target=_blank); the copy only rides along with the same press.
  const copyAndOpen = (e) => {
    e.stopPropagation();
    const deletion = payload.deleteAfterResolutionRequested === true;
    copyReport().then(copied => showToast(copied
      ? (deletion ? 'Rapor panoya kopyalandı. Açılan formun ilk alanına yapıştırın; silme talebi kutusunu da işaretleyin.'
        : 'Rapor panoya kopyalandı. Açılan formun ilk alanına yapıştırın.')
      : 'Kopyalanamadı. Önizlemedeki JSON’u seçip elle kopyalayın, sonra açılan forma yapıştırın.'));
  };
  ghLink.addEventListener('click', copyAndOpen);
  refreshLinks();

  modal.querySelector('#pvc-close-modal-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
  modal.querySelector('#pvc-copy-payload-btn').onclick = async (e) => {
    e.stopPropagation();
    showToast(await copyReport() ? 'Teşhis JSON panoya kopyalandı!' : 'Kopyalanamadı. Önizlemedeki JSON’u seçip elle kopyalayın.');
  };
  // Escape must not discard a comment the user has already typed.
  activateUiDialog(modal, { keepOnEscape: () => feedbackInput.value.length > 0 });
}

function mountUiDialog(modal) {
  placeOnPage(modal);
  modal.setAttribute('lang', uiLanguage);
  localizeUi(modal);
  applyUiAccessibility(modal);
  decorateUiComponents(modal);
}
// The three read-only dialogs. The report dialog has a text field, so it also keeps key and touch events from the page.
function bindSimpleDialogBackdrop(modal) {
  ['click', 'mousedown', 'pointerdown'].forEach(evtType => {
    modal.addEventListener(evtType, (e) => {
      if (e.target === modal) closeUiDialog(modal);
      else e.stopPropagation();
    });
  });
}

export function showPermissionsGuideModal() {
  const existing = document.getElementById('pvc-permissions-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'pvc-permissions-modal';
  setUiMarkup(modal, `
      <div class="pvc-modal-card">
        <div class="pvc-modal-header">
          <span>${uiLabel('lockKeyhole', `İzinler & Klavye Kısayolları Rehberi (v${EXTENSION_VERSION})`)}</span>
          <button id="pvc-close-perms-btn" aria-label="Kapat">${uiIcon('close')}</button>
        </div>
        <div class="pvc-modal-body">
          <div class="pvc-perm-card">
            <div class="pvc-perm-title">${uiLabel('keyboard', 'Aktif Klavye Kısayolları')}</div>
            <div class="pvc-perm-step">• <strong>[</strong> ve <strong>]</strong> : Oynatma hızını 0.25x azalt / artır</div>
            <div class="pvc-perm-step">• <strong>R</strong> : Oynatma hızını 1.0x değerine sıfırla</div>
            <div class="pvc-perm-step">• <strong>M</strong> : Stereo / Mono ses kanalı geçişi</div>
            <div class="pvc-perm-step">• <strong>Shift + ↑ / ↓</strong> : Sesi %10 artır / azalt (%300 Booster dahil)</div>
            <div class="pvc-perm-step">• <strong>Alt + Q</strong> : Sonraki akış kalitesine geç</div>
            <div class="pvc-perm-step">• <strong>Alt + P</strong> : Resim İçinde Resim (PiP) aç / kapat</div>
            <div class="pvc-perm-step">• <strong>Ctrl + Shift + S</strong> : Kontrol panelini gizle / göster</div>
            <div class="pvc-perm-step">• <strong>Çift Tıklama</strong> : Herhangi bir slider'a çift tıklayarak sıfırlayın</div>
          </div>
          <div class="pvc-perm-card">
            <div class="pvc-perm-title">${uiLabel('globe', `Tarayıcı Site Erişimi (${HOSTNAME})`)}</div>
            <div class="pvc-perm-step">Araç çubuğundaki NOk simgesine tıklayarak veya sağ tıklayıp "Bu Siteye Erişebilir" seçeneğini aktif ederek tüm oynatıcı kancalarını çalıştırabilirsiniz.</div>
          </div>
        </div>
        <div class="pvc-modal-footer">
          <button id="pvc-dismiss-perms-btn" class="pvc-modal-btn-secondary pvc-raise" style="width:100%;">Tamam, Kapat</button>
        </div>
      </div>
    `);

  mountUiDialog(modal);
  bindSimpleDialogBackdrop(modal);
  document.getElementById('pvc-close-perms-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
  document.getElementById('pvc-dismiss-perms-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
  activateUiDialog(modal, { initial: '#pvc-dismiss-perms-btn' });
}

export function showAdapterPickerModal() {
  const existing = document.getElementById('pvc-adapter-modal');
  if (existing) existing.remove();

  const { video, player } = findVideoAndPlayer();
  const modal = document.createElement('div');
  modal.id = 'pvc-adapter-modal';

  const optionsHtml = [
    { name: '', label: 'Otomatik (Önerilen)', tier: 'Akıllı', desc: 'Sistem sayfayı ve oynatıcı prototiplerini analiz ederek en uygun adaptörü otomatik seçer.' },
    ...ALL_ADAPTERS.map(a => ({
      name: a.name,
      label: a.displayName || a.name,
      tier: `Tier ${a.tier || 3}`,
      desc: a.tier === 1 ? 'Siteye özel derin API/Ağ kancası' : a.tier === 2 ? 'Oynatıcı kütüphanesi API kancası' : 'Evrensel HTML5 ve Shadow DOM tarayıcısı'
    }))
  ].map(opt => {
    const isSelected = (!userForcedAdapterName && opt.name === '') || (userForcedAdapterName === opt.name);
    return `
        <button type="button" class="pvc-adapter-option ${isSelected ? 'pvc-adapter-selected' : ''}" data-adapter="${opt.name}" aria-pressed="${isSelected}" style="display: block; width: 100%; box-sizing: border-box; text-align: left; font: inherit; color: inherit; padding: 10px 12px; background: ${isSelected ? 'color-mix(in srgb, var(--pvc-accent) 15%, transparent)' : 'color-mix(in srgb, var(--pvc-text) 3%, transparent)'}; border: 1px solid ${isSelected ? 'var(--pvc-accent-ink, #92bfd5)' : 'color-mix(in srgb, var(--pvc-text) 14%, transparent)'}; border-radius: 8px; margin-bottom: 8px; cursor: pointer;">
          <span style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
            <span style="font-weight: 700; font-size: 13px; color: ${isSelected ? 'var(--pvc-accent-ink, #92bfd5)' : 'var(--pvc-text, #edf2f3)'};">${opt.label}</span>
            <span class="pvc-val-badge" style="font-size: 10px;">${opt.tier}</span>
          </span>
          <span style="display: block; font-size: 11px; color: var(--pvc-muted, #a2b6c0);">${opt.desc}</span>
        </button>
      `;
  }).join('');

  setUiMarkup(modal, `
      <div class="pvc-modal-card" style="max-height: 85vh; display: flex; flex-direction: column;">
        <div class="pvc-modal-header">
          <span>${uiLabel('puzzle', 'Oynatıcı Adaptörü Seçimi (Basamaklı Hat)')}</span>
          <button id="pvc-close-adapter-btn" aria-label="Kapat">${uiIcon('close')}</button>
        </div>
        <div class="pvc-modal-body" style="overflow-y: auto; flex: 1;">
          ${optionsHtml}
        </div>
        <div class="pvc-modal-footer">
          <button id="pvc-dismiss-adapter-btn" class="pvc-modal-btn-secondary pvc-raise" style="width: 100%;">Kapat</button>
        </div>
      </div>
    `);

  mountUiDialog(modal);
  bindSimpleDialogBackdrop(modal);

  modal.querySelectorAll('.pvc-adapter-option').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (remotePresentation) { remoteControl('adapter', el.getAttribute('data-adapter') || 'none'); closeUiDialog(modal); return; }
      forceAdapter(el.getAttribute('data-adapter'));
      const newAdapter = getActiveAdapter(video, player);
      renderDynamicQualityButtons();
      updateRealtimeResolutionBadge();
      showToast(userForcedAdapterName ? `Adaptör: ${newAdapter.name}` : 'Adaptör: Otomatik Mod');
      closeUiDialog(modal);
    });
  });

  document.getElementById('pvc-close-adapter-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
  document.getElementById('pvc-dismiss-adapter-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
  activateUiDialog(modal, { initial: '.pvc-adapter-selected' });
}

export function showDrmInfoModal() {
  const existing = document.getElementById('pvc-drm-modal');
  if (existing) existing.remove();

  const { video } = findVideoAndPlayer();
  const drm = remotePresentation ? { isDrm: remotePresentation.drm, keySystem: 'EME', label: 'DRM / EME' } : detectDrmStatus(video);

  const modal = document.createElement('div');
  modal.id = 'pvc-drm-modal';
  setUiMarkup(modal, `
      <div class="pvc-modal-card">
        <div class="pvc-modal-header">
          <span style="color: var(--pvc-warning, #fbbf24);">${uiLabel('shield', 'DRM / EME Korumalı Akış Bilgilendirmesi')}</span>
          <button id="pvc-close-drm-btn" aria-label="Kapat">${uiIcon('close')}</button>
        </div>
        <div class="pvc-modal-body">
          <p class="pvc-modal-desc">
            Bu video akışı <strong id="pvc-drm-key-system" data-pvc-i18n-skip></strong> ile şifrelenmiştir. Donanım ses kesintisini önlemek adına Web Audio API ses yükselticisi (%300) devre dışı bırakılmış olup yerel ses (%100), hız, görüntü filtreleri ve altyazı kontrolleri aktif tutulmuştur.
          </p>
        </div>
        <div class="pvc-modal-footer">
          <button id="pvc-dismiss-drm-btn" class="pvc-modal-btn-secondary pvc-raise" style="width: 100%;">Anladım, Kapat</button>
        </div>
      </div>
    `);

  mountUiDialog(modal);
  bindSimpleDialogBackdrop(modal);
  modal.querySelector('#pvc-drm-key-system').textContent = uiText(drm.keySystem); // Our own fallback names are translated; real key-system ids pass through.
  document.getElementById('pvc-close-drm-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
  document.getElementById('pvc-dismiss-drm-btn').onclick = (e) => { e.stopPropagation(); closeUiDialog(modal); };
  activateUiDialog(modal, { initial: '#pvc-dismiss-drm-btn' });
}
