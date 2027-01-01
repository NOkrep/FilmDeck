import { setUiText } from '../ui/messages.js';
import { applyUiTheme } from '../ui/themes.js';
import { remoteControl, remotePresentation, remoteSourceSession } from '../frames/link.js';
import { applyUiAccessibility } from '../ui/accessibility.js';
import { addDiagnosticLog } from '../report/log.js';
import { placeOnPage, showToast } from '../ui/fullscreen-toast.js';
import { findVideoAndPlayer } from '../media/discovery.js';

// =========================================================================
// 🖼️ RESİM İÇİNDE RESİM (PiP) DOĞRUDAN KONTROLÜ (MADDE 5)
// =========================================================================
export function updatePipButtonsState(isPip) {
  const pipHeaderBtn = document.getElementById('pvc-pip-btn');
  const pipMiniBtn = document.getElementById('pvc-mini-pip-btn');
  if (pipHeaderBtn) { pipHeaderBtn.classList.toggle('pvc-btn-active', isPip); pipHeaderBtn.setAttribute('aria-pressed', String(isPip)); }
  if (pipMiniBtn) { pipMiniBtn.classList.toggle('pvc-active', isPip); pipMiniBtn.setAttribute('aria-pressed', String(isPip)); }
}
let pipActivationPrompt = null;
export function clearPipActivationPrompt() {
  if (!pipActivationPrompt) return;
  clearTimeout(pipActivationPrompt.timer); pipActivationPrompt.element.remove(); pipActivationPrompt = null;
}
export function pipFailureMessage(code) {
  return {
    'activation-required': 'Gömülü videodaki PiP Aç düğmesine tıklayın.',
    'policy-blocked': 'Bu sayfanın izin politikası PiP kullanımını engelliyor.',
    'not-ready': 'PiP için videonun yüklenmesini bekleyin.',
    unsupported: 'Bu tarayıcı veya oynatıcı PiP API desteği sunmuyor; varsa tarayıcının yerleşik PiP düğmesini kullanın.'
  }[code] || 'PiP isteği uygulanamadı.';
}
function showPipActivationPrompt(video) {
  clearPipActivationPrompt();
  const ownerDocument = video.ownerDocument || document;
  const container = ownerDocument.createElement('div'); container.id = 'pvc-pip-activation-container';
  container.setAttribute('role', 'group'); container.setAttribute('aria-label', 'FilmDeck PiP');
  const label = ownerDocument.createElement('span'); label.setAttribute('role', 'status');
  setUiText(label, 'PiP için bu videoda onay gerekli.');
  const confirm = ownerDocument.createElement('button'); confirm.id = 'pvc-pip-activation'; confirm.type = 'button'; setUiText(confirm, 'PiP Aç');
  const cancel = ownerDocument.createElement('button'); cancel.type = 'button'; setUiText(cancel, 'Vazgeç');
  const session = remoteSourceSession, source = video.currentSrc || video.src || '', sourceObject = video.srcObject;
  confirm.onclick = async event => {
    event.stopPropagation(); clearPipActivationPrompt();
    if (video.isConnected === false || findVideoAndPlayer().video !== video || session !== remoteSourceSession
        || source !== (video.currentSrc || video.src || '') || sourceObject !== video.srcObject) return;
    // Call before any await: only the real click in this document grants activation.
    await toggleLocalPictureInPicture(false);
  };
  cancel.onclick = event => { event.stopPropagation(); clearPipActivationPrompt(); };
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'keydown', 'keypress', 'keyup', 'wheel']) {
    container.addEventListener(type, event => { event.stopPropagation(); if (type === 'keydown' && event.key === 'Escape') clearPipActivationPrompt(); });
  }
  container.append(label, confirm, cancel);
  if (ownerDocument === document) placeOnPage(container);
  else (ownerDocument.fullscreenElement || ownerDocument.body || ownerDocument.documentElement).appendChild(container);
  applyUiTheme(container); applyUiAccessibility(container);
  pipActivationPrompt = { element: container, timer: setTimeout(clearPipActivationPrompt, 30000) };
}
export async function togglePictureInPicture() {
  if (remotePresentation) return (await remoteControl('pip')).ok;
  return (await toggleLocalPictureInPicture()).ok;
}
export async function toggleLocalPictureInPicture(offerActivation = true) {
  clearPipActivationPrompt();
  const { video } = findVideoAndPlayer();
  if (!video) {
    addDiagnosticLog('WARN', 'PIP_NOT_READY'); showToast('PiP için aktif video bulunamadı');
    return { ok: false, code: 'not-ready' };
  }
  const ownerDocument = video.ownerDocument || document;
  try {
    if (ownerDocument.pictureInPictureElement) {
      await ownerDocument.exitPictureInPicture();
      updatePipButtonsState(false);
      showToast('PiP Modundan Çıkıldı');
    } else if (typeof video.requestPictureInPicture === 'function') {
      if (video.disablePictureInPicture) {
        video.disablePictureInPicture = false;
        video.removeAttribute('disablepictureinpicture');
      }
      await video.requestPictureInPicture();
      updatePipButtonsState(true);
      showToast('Resim İçinde Resim (PiP) Aktif');
    } else if (typeof video.webkitSetPresentationMode === 'function') {
      const mode = video.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture';
      video.webkitSetPresentationMode(mode);
      showToast(`PiP Modu: ${mode}`);
    } else {
      addDiagnosticLog('WARN', 'PIP_UNSUPPORTED'); showToast(pipFailureMessage('unsupported'));
      return { ok: false, code: 'unsupported' };
    }
    return { ok: true, code: 'ok' };
  } catch (err) {
    const failures = { NotAllowedError: 'activation-required', SecurityError: 'policy-blocked', InvalidStateError: 'not-ready', NotSupportedError: 'unsupported' };
    const code = Object.hasOwn(failures, err?.name) ? failures[err.name] : 'failed';
    const event = { 'activation-required': 'PIP_ACTIVATION_REQUIRED', 'policy-blocked': 'PIP_POLICY_BLOCKED', 'not-ready': 'PIP_NOT_READY', unsupported: 'PIP_UNSUPPORTED' }[code] || 'PIP_FAILED';
    addDiagnosticLog('WARN', event); showToast(pipFailureMessage(code));
    if (code === 'activation-required' && offerActivation) showPipActivationPrompt(video);
    return { ok: false, code };
  }
}
