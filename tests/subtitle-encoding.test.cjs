const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Subtitle files saved in an old regional code page must read as the same words, not as "Ä±" or "þ".
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'injected.js'), 'utf8').replace(/\r\n/g, '\n');
const from = source.indexOf('  // SUBTITLE ENCODING'), to = source.indexOf('  // END SUBTITLE ENCODING', from);
assert.ok(from >= 0 && to > from, 'subtitle encoding section');
const context = vm.createContext({ TextDecoder, Uint8Array, Set });
vm.runInContext(source.slice(from, to) + '\nthis.decode = decodeSubtitleBytes; this.hints = subtitleLanguageHints;', context);

// Bytes of a text in a single-byte code page, from the decoder's own table.
function encode(text, encoding) {
  const decoder = new TextDecoder(encoding), table = new Map();
  for (let byte = 0; byte < 256; byte++) table.set(decoder.decode(Uint8Array.of(byte)), byte);
  return Uint8Array.from([...text].map(ch => { assert.ok(table.has(ch), `${ch} in ${encoding}`); return table.get(ch); }));
}
const srt = line => `1\r\n00:00:01,000 --> 00:00:04,000\r\n${line}\r\n`;
const read = (bytes, hints = []) => { const result = context.decode(bytes, hints); return { text: result.text, encoding: result.encoding }; };

test('Turkish in windows-1254 is read correctly with no hint and with an English hint', () => {
  const text = srt('Şimdi gitmeliyiz, ağabey.\r\nIşığı kapat, çocuk uyuyor. İyi geceler.');
  for (const hints of [[], ['en'], ['tr']]) assert.deepEqual(read(encode(text, 'windows-1254'), hints), { text, encoding: 'windows-1254' });
});

test('Russian in windows-1251 and Polish in windows-1250 are found without a hint', () => {
  const russian = srt('Привет, как дела?\r\nМы уходим сейчас.');
  assert.deepEqual(read(encode(russian, 'windows-1251')), { text: russian, encoding: 'windows-1251' });
  const polish = srt('Zażółć gęślą jaźń.\r\nŁódź jest daleko.');
  assert.deepEqual(read(encode(polish, 'windows-1250')), { text: polish, encoding: 'windows-1250' });
});

test('Western text in windows-1252 keeps its accents', () => {
  const french = srt('Où est la fenêtre ? Ça va très bien, señor.');
  assert.equal(read(encode(french, 'windows-1252')).text, french);
});

test('a language hint picks pages the bytes alone cannot tell apart', () => {
  const greek = srt('Καλημέρα, πού πάμε;'), arabic = srt('مرحبا، كيف حالك؟'), hebrew = srt('שלום, מה שלומך?');
  assert.deepEqual(read(encode(greek, 'windows-1253'), ['el']), { text: greek, encoding: 'windows-1253' });
  assert.deepEqual(read(encode(arabic, 'windows-1256'), ['ar']), { text: arabic, encoding: 'windows-1256' });
  assert.deepEqual(read(encode(hebrew, 'windows-1255'), ['he']), { text: hebrew, encoding: 'windows-1255' });
  const japanese = Uint8Array.of(0x82, 0xB1, 0x82, 0xF1, 0x82, 0xC9, 0x82, 0xBF, 0x82, 0xCD);
  assert.deepEqual(read(japanese, ['ja']), { text: 'こんにちは', encoding: 'shift_jis' });
});

test('UTF-8, a byte-order mark and UTF-16 stay as they are', () => {
  const text = srt('Işığı kapat — Привет');
  assert.deepEqual(read(new TextEncoder().encode(text), ['ru']), { text, encoding: 'utf-8' });
  assert.equal(read(Uint8Array.from([0xEF, 0xBB, 0xBF, ...new TextEncoder().encode(text)])).text, text, 'the mark itself is dropped');
  const utf16 = Uint8Array.from([...text].flatMap(ch => [ch.charCodeAt(0) & 255, ch.charCodeAt(0) >> 8]));
  assert.deepEqual(read(Uint8Array.from([0xFF, 0xFE, ...utf16])), { text, encoding: 'utf-16le' });
  assert.deepEqual(read(utf16), { text, encoding: 'utf-16le' }, 'without a mark');
});

test('language hints come from the file name first, then the page and browser', () => {
  assert.deepEqual([...context.hints('Gonul.Dagi.S01E233.Turkish.srt', ['en-US'])], ['tr', 'en']);
  assert.deepEqual([...context.hints('episode-01.tr.srt', [])], ['tr']);
  assert.deepEqual([...context.hints('film.rus.srt', ['tr-TR', 'zh-TW'])], ['ru', 'tr', 'zh-tw']);
  assert.deepEqual([...context.hints('ep.srt', [undefined, ''])], []);
});
