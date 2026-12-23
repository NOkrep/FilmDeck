import { setUiText, setUiWaiting, uiLanguage, uiText } from '../ui/messages.js';
import { toolbarShown } from '../ui/preferences.js';
import { resetIdleTimer } from '../ui/idle.js';
import { remoteControl, remotePresentation, remoteSourceSession } from '../frames/link.js';
import { publishRemoteSourceState } from '../frames/remote.js';
import { showToast } from '../ui/fullscreen-toast.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { sourceMeter } from '../features/source-latency.js';
import { easyReadShown, sharedControlsOpen } from './layout.js';

// SOURCE CONTROLS (Y8): the chip after Theme in Settings and its list. The frame that owns the video measures; a
// presenting top panel sends commands, shows the frame's numbers and remembers what earlier frames reported, because
// many sites replace the whole player frame when their own server menu is used.
const SOURCE_ERRORS = Object.freeze({ 'no-source': 'Ölçülebilir medya isteği görünmüyor', 'http-rejected': 'Sunucu ölçümü reddetti',
  timeout: '4 saniyede yanıt gelmedi', blocked: 'Sunucu veya tarayıcı ölçüme izin vermedi' });
const remoteTriedSources = new Map();
let remoteTriedPage = null, sourcePublishTimer = null;
// Many results arrive close together, so the top panel gets them at most every 300 ms.
export function publishSourcesSoon() {
  if (!remoteSourceSession || sourcePublishTimer !== null) return;
  sourcePublishTimer = setTimeout(() => { sourcePublishTimer = null; publishRemoteSourceState(); }, 300);
}
export function sourceCommand(op, id = '') {
  if (remotePresentation) {
    remoteControl('sources', { op, id }).then(reply => { if (reply.ok && op === 'select') showToast('Kaynak değiştirildi.'); });
    return;
  }
  const { video, player } = findVideoAndPlayer(), done = sourceMeter.apply(op, id, video, player);
  if (op === 'select') showToast(done ? 'Kaynak değiştirildi.' : 'Oynatıcı bu kaynağa geçmedi.');
}
function mergeRemoteTriedSources(list) {
  if (remoteTriedPage !== location.pathname) { remoteTriedSources.clear(); remoteTriedPage = location.pathname; }
  for (const item of remoteTriedSources.values()) item.on = false;
  for (const item of list) {
    const known = remoteTriedSources.get(item.id);
    // A new frame starts counting again; numbers it does not have yet do not erase the ones already seen.
    const keep = known && item.ms < 0 ? { ms: known.ms, spread: known.spread, n: known.n } : {};
    remoteTriedSources.set(item.id, { ...item, ...keep, number: known ? known.number : remoteTriedSources.size + 1 });
  }
  return [...remoteTriedSources.values()];
}
export function currentSourceView() {
  if (remotePresentation) return { ...remotePresentation.sources, tried: mergeRemoteTriedSources(remotePresentation.sources.tried) };
  const { video, player } = findVideoAndPlayer();
  return sourceMeter.view(video, player);
}
function buildSourceRow(item, kind, selectable) {
  const make = (tag, name, parent) => { const node = document.createElement(tag); node.className = name; parent?.appendChild(node); return node; };
  const row = make(selectable ? 'button' : 'div', 'pvc-tb-src-row'), id = item.id;
  row.setAttribute('data-pvc-source', id);
  if (selectable) {
    row.type = 'button'; row.setAttribute('role', 'radio'); make('span', 'pvc-tb-radio-mark', row);
    row.addEventListener('click', event => {
      event.stopPropagation(); resetIdleTimer(document.getElementById('pvc-controller-popup'));
      if (row.getAttribute('aria-checked') !== 'true') sourceCommand('select', id);
    });
  }
  const text = make('span', 'pvc-tb-src-text', row), line = make('span', 'pvc-tb-src-line', text), name = make('span', 'pvc-tb-src-name', line);
  if (item.label) { name.setAttribute('data-pvc-i18n-skip', ''); name.textContent = item.label; }
  else setUiText(name, kind === 'player' && selectable ? `Sunucu ${item.number}` : `Kaynak ${item.number}`);
  const value = make('span', 'pvc-tb-src-value', row);
  row.__nokSource = { tag: make('span', 'pvc-tb-src-tag', line), sub: make('span', 'pvc-tb-src-sub', text), ms: make('strong', '', value), spread: make('small', '', value) };
  return row;
}
function renderSourceRows(container, items, kind, selectable, details) {
  if (!container) return;
  // Rows are built once and then only refilled, so focus and hover survive every new sample.
  const signature = JSON.stringify([uiLanguage, selectable, items.map(item => [item.id, item.label, item.number])]);
  if (container.__nokSignature !== signature) {
    container.__nokSignature = signature;
    container.replaceChildren(...items.map(item => buildSourceRow(item, kind, selectable)));
  }
  items.forEach((item, index) => {
    const row = container.children[index], parts = row.__nokSource, { tag, sub, sampling, empty } = details(item);
    if (selectable) row.setAttribute('aria-checked', String(item.on));
    row.classList.toggle('pvc-tb-on', !!item.on); row.classList.toggle('pvc-tb-src-best', tag === 'En hızlı');
    row.classList.toggle('pvc-tb-src-failed', item.ms < 0 && !!item.error && item.error !== 'none');
    parts.tag.hidden = !tag; setUiText(parts.tag, tag || '');
    parts.sub.hidden = !sub; setUiText(parts.sub, sub || '');
    setUiText(parts.ms, item.ms >= 0 ? `${item.ms} ms` : empty); row.classList.toggle('pvc-tb-src-empty', item.ms < 0);
    const spread = item.ms >= 0 && item.spread >= 0 && !sampling ? `± ${item.spread}` : '';
    parts.spread.hidden = !spread; if (parts.spread.textContent !== spread) parts.spread.textContent = spread;
  });
}
export function updateSourceControls() {
  const chip = document.getElementById('pvc-tb-sources');
  if (!chip || !toolbarShown && !easyReadShown()) return;
  const byId = id => document.getElementById(id), view = currentSourceView();
  const playing = view.player.find(item => item.on), tried = view.player.length < 2 ? view.tried : [];
  const ms = playing?.ms >= 0 ? playing.ms : view.tried.find(item => item.on)?.ms ?? -1;
  setUiText(byId('pvc-tb-sources-val'), ms >= 0 ? `${ms} ms` : 'Kaynaklar');
  if (!toolbarShown) {
    const badge = byId('pvc-hdr-sources-badge');
    if (badge && badge.hidden === ms >= 0) badge.hidden = ms < 0;
    setUiText(badge, `${ms} ms`);
  }
  if (!sharedControlsOpen('sources')) return;
  const several = view.player.length > 1, compare = !several && tried.length > 1;
  const measured = view.player.filter(item => item.measured), best = !view.measuring && measured.length > 1 ? Math.min(...measured.map(item => item.ms)) : -1;
  const quickest = measured.find(item => item.ms === best);
  byId('pvc-tb-src-player').hidden = compare; byId('pvc-tb-src-tried').hidden = !compare;
  const rows = byId('pvc-tb-src-player-rows');
  if (several) rows?.setAttribute('role', 'radiogroup'); else rows?.removeAttribute('role');
  renderSourceRows(rows, view.player.map((item, index) => ({ ...item, number: index + 1 })), 'player', several, item => ({
    tag: quickest?.id === item.id ? 'En hızlı' : item.on ? 'Oynuyor' : '',
    sub: SOURCE_ERRORS[item.error] || '', sampling: view.measuring && !SOURCE_ERRORS[item.error],
    empty: SOURCE_ERRORS[item.error] ? '–' : view.measuring ? 'bekliyor' : 'ölçülmedi' }));
  renderSourceRows(byId('pvc-tb-src-tried-rows'), compare ? tried : [], 'tried', false, item => {
    const speed = item.mbps > 0 ? `${item.mbps} Mb/sn` : '', stalls = item.stalls > 0 ? `${item.stalls} takılma` : item.n > 0 ? 'takılma yok' : '';
    return { tag: item.on ? 'Oynuyor' : '', sub: [speed && uiText(speed), stalls && uiText(stalls)].filter(Boolean).join(' · ') || (item.ms < 0 ? 'Bu site zamanlamayı gizliyor' : ''),
      sampling: item.on && item.ms >= 0 && item.n > 0 && item.n < 5, empty: '–' };
  });
  byId('pvc-tb-src-note').hidden = several;
  // With only tried servers there is nothing to press, unless the playing one hides its timing: then it can be asked.
  byId('pvc-tb-src-foot').hidden = !view.player.length || compare && !view.measuring && !playing?.measured && ms >= 0;
  setUiWaiting('pvc-tb-src-wait', view.measuring);
  setUiText(byId('pvc-tb-src-status'), view.measuring ? `Ölçülüyor… ${view.left} sn kaldı` : measured.length ? 'Kaynak başına 5 örnek, 10 sn' : 'Yaklaşık 10 sn');
  const button = byId('pvc-tb-src-measure');
  setUiText(button, view.measuring ? 'Durdur' : measured.length ? 'Yeniden ölç' : 'Ölç');
  button?.classList.toggle('pvc-tb-on', !view.measuring && !measured.length);
}
// END SOURCE CONTROLS
