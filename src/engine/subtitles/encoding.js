  // =========================================================================
  // 💬 BELLEK İÇİ HARİCİ ALTYAZI (.SRT / .VTT) VE SENKRON MOTORU (MADDE 4)
  // =========================================================================
  // SUBTITLE ENCODING: many .srt files are saved in an old regional code page, not UTF-8.
  // Order of trust: byte-order mark, valid UTF-8, then each legacy code page scored on its decoded text.
  // Language hints (file name, page, browser) only break ties; the bytes decide first.
  const SUBTITLE_LEGACY_ENCODINGS = {
    tr: 'windows-1254', az: 'windows-1254',
    ru: 'windows-1251', uk: 'windows-1251', bg: 'windows-1251', be: 'windows-1251', mk: 'windows-1251', sr: 'windows-1251',
    el: 'windows-1253', ar: 'windows-1256', fa: 'windows-1256', ur: 'windows-1256', he: 'windows-1255', yi: 'windows-1255',
    pl: 'windows-1250', cs: 'windows-1250', sk: 'windows-1250', hu: 'windows-1250', ro: 'windows-1250', hr: 'windows-1250', sl: 'windows-1250', bs: 'windows-1250', sq: 'windows-1250',
    lt: 'windows-1257', lv: 'windows-1257', et: 'windows-1257', vi: 'windows-1258', th: 'windows-874',
    ja: 'shift_jis', ko: 'euc-kr', zh: 'gbk', 'zh-tw': 'big5', 'zh-hk': 'big5'
  };
  // Names and ISO 639-2 codes seen in subtitle file names ("Show.S01E02.Turkish.srt", "ep.tur.srt").
  const SUBTITLE_LANGUAGE_WORDS = {
    turkish: 'tr', tur: 'tr', turkce: 'tr', russian: 'ru', rus: 'ru', ukrainian: 'uk', ukr: 'uk', bulgarian: 'bg', bul: 'bg', serbian: 'sr', srp: 'sr',
    greek: 'el', gre: 'el', ell: 'el', arabic: 'ar', ara: 'ar', persian: 'fa', farsi: 'fa', per: 'fa', fas: 'fa', hebrew: 'he', heb: 'he',
    polish: 'pl', pol: 'pl', czech: 'cs', cze: 'cs', ces: 'cs', slovak: 'sk', slo: 'sk', slk: 'sk', hungarian: 'hu', hun: 'hu', romanian: 'ro', rum: 'ro', ron: 'ro',
    croatian: 'hr', hrv: 'hr', slovenian: 'sl', slv: 'sl', bosnian: 'bs', bos: 'bs', albanian: 'sq', alb: 'sq', sqi: 'sq',
    lithuanian: 'lt', lit: 'lt', latvian: 'lv', lav: 'lv', estonian: 'et', est: 'et', vietnamese: 'vi', vie: 'vi', thai: 'th', tha: 'th',
    japanese: 'ja', jpn: 'ja', korean: 'ko', kor: 'ko', chinese: 'zh', chi: 'zh', zho: 'zh'
  };
  const SUBTITLE_ENCODING_ORDER = ['windows-1252', 'windows-1254', 'windows-1250', 'windows-1257', 'windows-1251', 'windows-1253',
    'windows-1256', 'windows-1255', 'windows-1258', 'windows-874', 'shift_jis', 'euc-kr', 'gbk', 'big5'];
  function subtitleLanguageHints(fileName, languages) {
    const hints = [];
    const add = code => { const value = String(code || '').toLowerCase(); if (value && !hints.includes(value)) hints.push(value); };
    for (const token of String(fileName || '').toLowerCase().split(/[^a-z]+/)) {
      if (SUBTITLE_LANGUAGE_WORDS[token]) add(SUBTITLE_LANGUAGE_WORDS[token]);
      else if (token.length === 2 && SUBTITLE_LEGACY_ENCODINGS[token]) add(token);
    }
    for (const language of languages || []) {
      const tag = String(language || '').toLowerCase();
      add(SUBTITLE_LEGACY_ENCODINGS[tag] ? tag : tag.split('-')[0]);
    }
    return hints;
  }
  function subtitleScript(ch) {
    if (/\p{Script=Latin}/u.test(ch)) return 'latin';
    if (/\p{Script=Cyrillic}/u.test(ch)) return 'cyrillic';
    if (/\p{Script=Greek}/u.test(ch)) return 'greek';
    if (/\p{Script=Arabic}/u.test(ch)) return 'arabic';
    if (/\p{Script=Hebrew}/u.test(ch)) return 'hebrew';
    if (/\p{Script=Thai}/u.test(ch)) return 'thai';
    return 'cjk';
  }
  // Higher is more plausible. Wrong code pages leave control codes, stray symbols inside words, words
  // that mix two alphabets, or letters that almost only Icelandic, Croatian or old Romanian text uses.
  function scoreSubtitleText(text, hints) {
    let score = 0;
    const rare = new Set([...'ðþÐÞ'].concat(hints.includes('hr') || hints.includes('bs') || hints.includes('sr') ? [] : [...'đĐ'],
      hints.includes('ro') ? [] : [...'ţŢ']));
    const common = new Set([...'°€£♪♫']);
    for (const ch of text) {
      const code = ch.codePointAt(0);
      if (code < 128) continue;
      if (code === 0xFFFD || (code >= 0x80 && code <= 0x9F)) score -= 50;
      else if (rare.has(ch)) score -= 3;
      else if (!/\p{L}|\p{M}|\p{P}|\p{Zs}/u.test(ch) && !common.has(ch)) score -= 3;
    }
    for (const word of text.match(/[\p{L}\p{M}]+/gu) || []) {
      const scripts = new Set();
      for (const ch of word) if (/\p{L}/u.test(ch)) scripts.add(subtitleScript(ch));
      if (scripts.size > 1) score -= 10;
      // "ãÑÍÈÇ": a capital after a small letter inside one word is how other alphabets look through a Latin page.
      else if (/\p{Ll}\p{Lu}/u.test(word)) score -= 5;
    }
    return score;
  }
  function decodeSubtitleBytes(bytes, hints = []) {
    const decode = (label, fatal) => new TextDecoder(label, { fatal }).decode(bytes);
    if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) return { text: decode('utf-8', false), encoding: 'utf-8' };
    if (bytes[0] === 0xFF && bytes[1] === 0xFE) return { text: decode('utf-16le', false), encoding: 'utf-16le' };
    if (bytes[0] === 0xFE && bytes[1] === 0xFF) return { text: decode('utf-16be', false), encoding: 'utf-16be' };
    // UTF-16 without a mark: timecodes and Latin text leave a zero byte in every other position.
    // Checked before UTF-8, since zero bytes are valid UTF-8 too.
    const head = bytes.subarray(0, 512);
    let evenZero = 0, oddZero = 0;
    for (let i = 0; i < head.length; i++) if (head[i] === 0) { if (i % 2) oddZero++; else evenZero++; }
    if (oddZero > head.length / 4) return { text: decode('utf-16le', false), encoding: 'utf-16le' };
    if (evenZero > head.length / 4) return { text: decode('utf-16be', false), encoding: 'utf-16be' };
    try { return { text: decode('utf-8', true), encoding: 'utf-8' }; } catch (error) { /* not UTF-8: try the legacy pages */ }
    const hinted = hints.map(hint => SUBTITLE_LEGACY_ENCODINGS[hint] || 'windows-1252');
    const order = [...new Set([...hinted, ...SUBTITLE_ENCODING_ORDER])];
    let best = null;
    for (const encoding of order) {
      let text;
      try { text = decode(encoding, true); } catch (error) { continue; }
      const score = scoreSubtitleText(text, hints);
      if (!best || score > best.score) best = { text, encoding, score };
    }
    return best ? { text: best.text, encoding: best.encoding } : { text: decode('utf-8', false), encoding: 'utf-8' };
  }
  // END SUBTITLE ENCODING
