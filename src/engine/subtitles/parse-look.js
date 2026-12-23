import { setUiText } from '../ui/messages.js';
import { remoteControl, remotePresentation } from '../frames/link.js';
import { findVideoAndPlayer } from '../media/discovery.js';
import { renderCustomSubtitleCue } from './overlay.js';

function parseTimecodeToSeconds(tc) {
  if (typeof tc !== 'string') return NaN;
  const match = tc.trim().match(/^(?:(\d+):)?(\d{2}):(\d{2})[,.](\d{3})$/);
  if (!match || Number(match[2]) >= 60 || Number(match[3]) >= 60) return NaN;
  return Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000;
}

export function parseSrtOrVttContent(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];
  const normalized = rawText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.split(/\n\s*\n/);
  const cues = [];

  for (const block of blocks) {
    const lines = block.trim().split('\n');
    if (lines.length === 0) continue;
    if (/^(NOTE(?:\s|$)|STYLE(?:\s|$)|REGION(?:\s|$))/.test(lines[0])) continue;

    let timeLineIdx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('-->')) {
        timeLineIdx = i;
        break;
      }
    }
    if (timeLineIdx === -1) continue;

    const timeParts = lines[timeLineIdx].split('-->');
    if (timeParts.length < 2) continue;

    const startSec = parseTimecodeToSeconds(timeParts[0]);
    const endSec = parseTimecodeToSeconds(timeParts[1].trim().split(/\s+/)[0]);
    const textLines = lines.slice(timeLineIdx + 1).join('\n').replace(/<[^>]+>/g, '').trim();

    if (textLines && Number.isFinite(startSec) && Number.isFinite(endSec) && endSec > startSec) {
      cues.push({ start: startSec, end: endSec, text: textLines });
    }
  }
  return cues.sort((a, b) => a.start - b.start);
}

export const subtitleAppearance = { fontSize: 20, bottom: 8, background: 82, color: 'white' };
export function setSubtitleAppearance(key, value) {
  if (key === 'color') {
    if (!['white', 'yellow'].includes(value)) return false;
  } else {
    const ranges = { fontSize: [12, 48], bottom: [0, 40], background: [0, 100] };
    if (!Object.hasOwn(ranges, key) || !Number.isFinite(value)) return false;
    value = Math.round(Math.max(ranges[key][0], Math.min(ranges[key][1], value)));
  }
  subtitleAppearance[key] = value;
  if (remotePresentation) { updateSubtitleAppearanceControls(); remoteControl('appearance', { ...subtitleAppearance }); return true; }
  const input = document.getElementById(`pvc-sub-${key}`);
  if (input) input.value = String(value);
  const output = document.getElementById(`pvc-sub-${key}-value`);
  if (output) setUiText(output, key === 'fontSize' ? `${value}px` : `%${value}`);
  const { video } = findVideoAndPlayer();
  if (video) {
    if (key === 'bottom' && video.__nokSubtitleTrack?.cues) {
      for (const cue of video.__nokSubtitleTrack.cues) { cue.snapToLines = false; cue.line = 100 - value; }
    }
    renderCustomSubtitleCue(video);
  }
  return true;
}
export function updateSubtitleAppearanceControls() {
  for (const [key, value] of Object.entries(subtitleAppearance)) {
    const input = document.getElementById(`pvc-sub-${key}`); if (input && document.activeElement !== input) input.value = String(value);
    const output = document.getElementById(`pvc-sub-${key}-value`);
    if (output) setUiText(output, key === 'fontSize' ? `${value}px` : `%${value}`);
  }
}
// END SUBTITLE APPEARANCE
