  // SUBTITLE EXPLANATION: says why nothing is on screen. Times and states only, never a line of the file.
  // A file timed for another cut or frame rate slides a little further every minute. Two sync points give
  // a straight line: offset(t) = base + rate * (t - anchor), with rate in ms per second of video.
  const SUBTITLE_DRIFT_MIN_GAP = 60, SUBTITLE_DRIFT_MAX_RATE = 50; // seconds apart; 5 % covers 23.976 ↔ 25 fps
  // Six hours: a file that joins several episodes can need a shift of more than one episode.
  const SUBTITLE_OFFSET_LIMIT = 21600000;
  const clampSubtitleOffset = offset => Math.max(-SUBTITLE_OFFSET_LIMIT, Math.min(SUBTITLE_OFFSET_LIMIT, offset));
  function subtitleOffsetAt(base, drift, time) {
    return clampSubtitleOffset(base + (drift ? drift.rate * (time - drift.anchor) : 0));
  }
  // A typed shift: "-41:35", "1:02:03.5", "+2.5" or "+2,5" (seconds), "-2500ms". − shows the lines earlier.
  function parseSubtitleOffsetInput(text) {
    const raw = String(text ?? '').replace(/\s+/g, '').replace(/[−–]/g, '-').replace(',', '.');
    const match = /^([+-]?)(.+)$/.exec(raw);
    if (!match) return null;
    const body = match[2].toLowerCase();
    let ms;
    if (/^\d+(?:\.\d+)?ms$/.test(body)) ms = parseFloat(body);
    else if (/^\d+(?:\.\d+)?(?:s|sn)?$/.test(body)) ms = parseFloat(body) * 1000;
    else {
      const parts = /^(?:(\d+):)?(\d+):(\d{1,2}(?:\.\d+)?)$/.exec(body);
      if (!parts || Number(parts[3]) >= 60 || (parts[1] !== undefined && Number(parts[2]) >= 60)) return null;
      ms = (Number(parts[1] || 0) * 3600 + Number(parts[2]) * 60 + Number(parts[3])) * 1000;
    }
    ms = Math.round(match[1] === '-' ? -ms : ms);
    return Number.isFinite(ms) && Math.abs(ms) <= SUBTITLE_OFFSET_LIMIT ? ms || 0 : null;
  }
  // "+250 ms" below a minute, "-41:35.0" from a minute on.
  function subtitleOffsetText(ms, spaced = true) {
    const value = Math.round(ms) || 0, sign = value > 0 ? '+' : value < 0 ? '-' : '', abs = Math.abs(value);
    if (abs < 60000) return `${sign}${abs}${spaced ? ' ' : ''}ms`;
    const tenths = Math.round(abs / 100), hours = Math.floor(tenths / 36000), minutes = Math.floor(tenths / 600) % 60, rest = tenths % 600;
    const seconds = `${String(Math.floor(rest / 10)).padStart(2, '0')}.${rest % 10}`;
    return hours ? `${sign}${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${sign}${minutes}:${seconds}`;
  }
  function formatCueTime(seconds) {
    const total = Math.max(0, Math.floor(seconds)), hours = Math.floor(total / 3600), minutes = Math.floor(total / 60) % 60;
    const rest = String(total % 60).padStart(2, '0');
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
  }
  // The subtitle file's clock at a video time.
  function subtitleClockAt(base, drift, time) { return time - subtitleOffsetAt(base, drift, time) / 1000; }
  // The video time at which a subtitle time is shown: the inverse, for the browser's own fullscreen/PiP track.
  function videoTimeForSubtitle(base, drift, time) {
    const rate = drift ? drift.rate : 0, anchor = drift ? drift.anchor : 0;
    const linear = (time + (base - rate * anchor) / 1000) / (1 - rate / 1000);
    // Where the line passes the ±6 h limit the offset stays at the limit, so the inverse must too (N-035 F3).
    // The clock is strictly increasing (|rate| ≤ 50 ms/s), so the saturated answer is the only one there.
    const unclamped = base + rate * (linear - anchor);
    if (unclamped > SUBTITLE_OFFSET_LIMIT) return time + SUBTITLE_OFFSET_LIMIT / 1000;
    if (unclamped < -SUBTITLE_OFFSET_LIMIT) return time - SUBTITLE_OFFSET_LIMIT / 1000;
    return linear;
  }
  function subtitleDriftFrom(first, second) {
    const gap = second.time - first.time;
    if (!(Math.abs(gap) >= SUBTITLE_DRIFT_MIN_GAP)) return { error: 'too-close' };
    const rate = (second.offset - first.offset) / gap;
    if (Math.abs(rate) < 0.01) return { error: 'no-change' }; // under 0.6 s an hour
    if (Math.abs(rate) > SUBTITLE_DRIFT_MAX_RATE) return { error: 'too-large' };
    return { rate, anchor: second.time, base: Math.round(second.offset) };
  }
  // "+2.4": the seconds the correction adds every ten minutes of video.
  function subtitleDriftAmount(rate) {
    const seconds = Math.round(rate * 6) / 10;
    return `${seconds > 0 ? '+' : ''}${seconds.toFixed(1)}`;
  }
  function formatCueDelay(seconds) {
    const total = Math.max(1, Math.ceil(seconds)), hours = Math.floor(total / 3600), minutes = Math.floor(total / 60) % 60;
    const rest = String(total % 60).padStart(2, '0');
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
  }
  // Seconds until the next line starts, or -1 when none is left.
  function nextCueDelay(cues, time) {
    const next = cues.find(cue => cue.start > time);
    return next ? next.start - time : -1;
  }
  function subtitleExplanation(status, buffering, nextIn) {
    if (status === 'disabled') return 'Altyazı gizli.';
    if (status === 'no-video') return 'Video bulunamadı; altyazı video gelince görünür.';
    if (status === 'video-offscreen') return 'Video görünür alanda değil; altyazı video görününce çıkar.';
    if (status === 'native-requested') return 'Altyazı tarayıcının kendi oynatıcı yüzeyinde gösteriliyor.';
    if (status !== 'no-active-cue') return null;
    if (buffering) return 'Video yükleniyor; altyazı video ilerleyince görünür.';
    return nextIn < 0 ? 'Bu dosyanın satırları bitti; video dosyadan uzun olabilir.' : `Şu an satır yok. Sıradaki satır ${formatCueDelay(nextIn)} sonra.`;
  }
  function subtitleFrameState(video) {
    return {
      subtitleBuffering: !!video && !video.paused && video.readyState < 3,
      subtitleNextIn: video ? nextCueDelay(customSubtitleCues, subtitleClockAt(subtitleOffsetMs, subtitleDrift, video.currentTime)) : -1
    };
  }
  function updateSubtitleExplanation(video) {
    const line = document.getElementById('pvc-sub-why');
    if (!line) return;
    const state = remotePresentation, loaded = state ? state.subtitleLoaded : customSubtitleCues.length > 0;
    const media = state || subtitleFrameState(video);
    const text = loaded ? subtitleExplanation(state ? state.subtitleStatus : subtitleRenderStatus, media.subtitleBuffering, media.subtitleNextIn) : null;
    if (text) setUiText(line, text);
    line.hidden = !text;
  }
  // END SUBTITLE EXPLANATION

  // SUBTITLE LINES: "now this line" reads cue text, so it lives apart from the explanation, which never does.
  // Lines are shown only in the panel; they never reach a report, a tooltip or the frame bridge state.
  function subtitleLineText(cue) { return String(cue.text).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  // Search ignores case and Turkish accents: "isigi" finds "Işığı".
  function foldSubtitleSearch(text) {
    return String(text).toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  }
  // With words: matching lines from the whole file. Without: ten lines around the subtitle clock now.
  function findSubtitleLines(cues, query, clock, limit = 40) {
    const words = foldSubtitleSearch(query || '').split(/\s+/).filter(Boolean);
    if (words.length) {
      const found = [];
      for (const cue of cues) {
        const text = foldSubtitleSearch(subtitleLineText(cue));
        if (words.every(word => text.includes(word)) && found.push(cue) >= limit) break;
      }
      return found;
    }
    let index = clock >= 0 ? cues.findIndex(cue => cue.end >= clock) : 0;
    if (index < 0) index = cues.length;
    const start = Math.max(0, Math.min(index - 5, cues.length - 10));
    return cues.slice(start, start + 10);
  }
  // END SUBTITLE LINES

