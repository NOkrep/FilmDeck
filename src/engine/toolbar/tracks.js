import { setUiAttribute, setUiMarkup, uiLanguage, uiText } from '../ui/messages.js';
import { setUiTip } from '../ui/tooltip.js';
import { chooseMediaTrack, currentMediaTracks } from '../features/media-tracks.js';
import { closeToolbarPopover, fillToolbarList, markToolbarList, toolbarOpenPopover } from './layout.js';

// TRACK CONTROLS: the video's own audio and subtitle tracks as lists, in Easy-read and in the toolbar. Reading and
// choosing a track is in features/media-tracks.js.
let mediaTrackSignature = '';
// Rebuilds the lists only when the tracks, the choice or the panel language changed.
export function updateMediaTrackControls() {
  const tracks = currentMediaTracks(), signature = JSON.stringify(tracks) + uiLanguage;
  if (signature === mediaTrackSignature) return;
  mediaTrackSignature = signature;
  const offKey = `${tracks.source}:t:-1`, activeText = tracks.text.find(item => item.active), activeAudio = tracks.audio.find(item => item.active);
  const textItems = tracks.text.length ? [{ value: offKey, label: uiText('Kapalı') }, ...tracks.text.map(item => ({ value: item.key, label: item.label }))] : [];
  const audioItems = tracks.audio.map(item => ({ value: item.key, label: item.label }));
  const fillSelect = (select, row, items, value) => {
    if (!select || !row) return;
    row.hidden = items.length === 0;
    setUiMarkup(select, '');
    for (const item of items) { const option = document.createElement('option'); option.value = item.value; option.textContent = item.label; select.appendChild(option); }
    if (items.length) select.value = value;
  };
  fillSelect(document.getElementById('pvc-sub-tracks-select'), document.getElementById('pvc-sub-tracks-row'), textItems, activeText?.key || offKey);
  fillSelect(document.getElementById('pvc-audio-tracks-select'), document.getElementById('pvc-audio-tracks-row'), audioItems, activeAudio?.key || '');
  const chip = document.getElementById('pvc-tb-sub-tracks');
  if (chip) {
    chip.hidden = textItems.length === 0;
    const value = document.getElementById('pvc-tb-sub-tracks-val');
    if (value) value.textContent = activeText ? activeText.label : uiText('Videonun altyazısı');
    setUiTip(chip, 'Videonun kendi altyazısı');
  }
  const subList = document.getElementById('pvc-tb-subtracks-list');
  fillToolbarList(subList, textItems); markToolbarList(subList, activeText?.key || offKey);
  // Audio: its own chip, shown only when the player offers a choice (two or more tracks; one track lists nothing).
  const audioChip = document.getElementById('pvc-tb-audio-tracks'), audioList = document.getElementById('pvc-tb-audiotracks-list');
  if (audioChip) {
    audioChip.hidden = audioItems.length === 0;
    const word = document.getElementById('pvc-tb-audio-tracks-val'), count = document.getElementById('pvc-tb-audio-tracks-count');
    // "Ses" alone already means Volume elsewhere, so this word is set here instead of through the dictionary.
    if (word) word.textContent = uiLanguage === 'tr' ? 'Ses' : 'Audio';
    if (count) count.textContent = audioItems.length ? String(audioItems.length) : '';
    const name = activeAudio ? `Ses parçası: ${activeAudio.label}` : 'Ses parçası';
    setUiTip(audioChip, name); setUiAttribute(audioChip, 'aria-label', name);
  }
  fillToolbarList(audioList, audioItems); markToolbarList(audioList, activeAudio?.key || '');
  if (textItems.length === 0 && toolbarOpenPopover?.panel?.id === 'pvc-tb-pop-subtracks') closeToolbarPopover();
  if (audioItems.length === 0 && toolbarOpenPopover?.panel?.id === 'pvc-tb-pop-audiotracks') closeToolbarPopover();
}
// After a choice the lists are rebuilt even if the tracks look the same: a browser list may show a refused choice.
export function redrawMediaTrackControls() { mediaTrackSignature = ''; updateMediaTrackControls(); }
export function bindMediaTrackControls(root) {
  for (const id of ['pvc-sub-tracks-select', 'pvc-audio-tracks-select']) {
    root.querySelector(`#${id}`)?.addEventListener('change', event => { event.stopPropagation(); chooseMediaTrack(event.target.value); });
  }
  for (const id of ['pvc-tb-subtracks-list', 'pvc-tb-audiotracks-list']) {
    root.querySelector(`#${id}`)?.addEventListener('click', event => {
      const option = event.target.closest?.('[data-pvc-value]');
      if (!option) return;
      event.stopPropagation(); chooseMediaTrack(option.getAttribute('data-pvc-value'));
    });
  }
}
// END TRACK CONTROLS
