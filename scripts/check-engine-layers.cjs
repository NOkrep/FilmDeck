// Checks two rules of src/engine: a part may use its own floor and the floors below it, never one above;
// and a shared value is changed only by the part that declares it. src/engine/layers.json holds the floors
// and the older exceptions to both rules that are still waiting to be removed.
// This is a small reader for the style of these files, not a full JavaScript parser.
const path = require('node:path');
const {engineParts, readText} = require('./build-engine.cjs');

const LAYERS = 'src/engine/layers.json';
const NAME = /(?<![\w$])[A-Za-z_$][\w$]*/g;
const ASSIGNS = /^(?:(?:[-+*/%&|^]|\*\*|<<|>>>?|&&|\|\||\?\?)?=(?![=>])|\+\+|--)/; // name = 1, name += 1, name++

// Drops comments, strings and regular expressions; keeps line breaks and the ${...} code inside templates.
function codeOnly(source, file) {
  const templates = []; // open braces inside each ${...} we are in
  let out = '', i = 0;
  const lines = (from, to) => '\n'.repeat(source.slice(from, to).split('\n').length - 1);
  const fail = what => { throw Error(`${file}:${out.split('\n').length} could not be read: ${what} has no end.`); };
  while (i < source.length) {
    const char = source[i], next = source[i + 1];
    if (char === '/' && next === '/') { while (i < source.length && source[i] !== '\n') i++; continue; }
    if (char === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2); if (end < 0) fail('a comment');
      out += lines(i, end); i = end + 2; continue;
    }
    if (char === '"' || char === "'") {
      let end = i + 1;
      while (source[end] !== char) { if (source[end] === '\\') end++; else if (end >= source.length || source[end] === '\n') fail('a string'); end++; }
      out += '""' + lines(i, end); i = end + 1; continue;
    }
    if (char === '/') {
      const before = out.trimEnd();
      if (!before || /\b(?:return|typeof|case)$/.test(before) || '(,=:[!&|?{};+-*%~^<>'.includes(before.at(-1))) {
        let end = i + 1, inClass = false;
        while (inClass || source[end] !== '/') {
          if (end >= source.length || source[end] === '\n') fail('a regular expression');
          if (source[end] === '\\') end++; else if (source[end] === '[') inClass = true; else if (source[end] === ']') inClass = false;
          end++;
        }
        i = end + 1; while (/[a-z]/.test(source[i])) i++;
        out += '0'; continue;
      }
    }
    if (char === '`' || (char === '}' && templates.at(-1) === 0)) {
      if (char === '}') { templates.pop(); out += ')+'; }
      let end = i + 1;
      while (source[end] !== '`' && !(source[end] === '$' && source[end + 1] === '{')) { if (end >= source.length) fail('a template'); if (source[end] === '\\') end++; end++; }
      out += '""' + lines(i, end);
      if (source[end] === '`') i = end + 1; else { templates.push(0); out += '+('; i = end + 2; }
      continue;
    }
    if (templates.length) { if (char === '{') templates[templates.length - 1]++; else if (char === '}') templates[templates.length - 1]--; }
    out += char; i++;
  }
  return out;
}

// Shared names are the ones declared two spaces in, the outermost level inside core/intro.js.
function sharedNames(code, file) {
  const names = [...code.matchAll(/^  (?:async )?(?:function\*? ?|class )([\w$]+)/gm)].map(match => match[1]);
  for (const match of code.matchAll(/^  (?:const|let|var) /gm)) {
    let depth = 0, expectName = true;
    for (let i = match.index + match[0].length; i < code.length && !(depth === 0 && code[i] === ';'); i++) {
      if (expectName && /\S/.test(code[i])) {
        const name = code.slice(i).match(/^[A-Za-z_$][\w$]*/)?.[0];
        if (!name) throw Error(`${file}:${code.slice(0, i).split('\n').length} declares shared names by destructuring; the floor check cannot read that. Declare them one by one.`);
        names.push(name); expectName = false;
      }
      if ('([{'.includes(code[i])) depth++; else if (')]}'.includes(code[i])) depth--; else if (code[i] === ',' && depth === 0) expectName = true;
    }
  }
  return names;
}

// Every use of a name that another part declares: {from, to, name, line, writes}.
function engineLinks(parts) {
  const read = parts.map(({name, text}) => ({id:name.replace(/^src\/engine\/|\.js$/g, ''), code:codeOnly(text, name), name}));
  const home = new Map();
  for (const part of read) for (const name of sharedNames(part.code, part.name)) {
    if (home.has(name)) throw Error(`${name} is declared in both ${home.get(name)} and ${part.id}. All parts share one scope, so the second would replace the first.`);
    home.set(name, part.id);
  }
  const links = [];
  for (const {id, code} of read) for (const match of code.matchAll(NAME)) {
    const name = match[0], to = home.get(name);
    if (!to || to === id) continue;
    let before = match.index - 1, after = match.index + name.length;
    while (/\s/.test(code[before] || '')) before--;
    while (/\s/.test(code[after] || '')) after++;
    if (code[before] === '.' && code.slice(before - 2, before + 1) !== '...') continue; // object.name
    if (code[after] === ':' && (code[before] === '{' || code[before] === ',')) continue; // {name: value}
    const writes = ASSIGNS.test(code.slice(after, after + 4)) || /\+\+|--/.test(code.slice(before - 1, before + 1));
    links.push({from:id, to, name, line:code.slice(0, match.index).split('\n').length, writes});
  }
  return links;
}

const readLayers = root => JSON.parse(readText(path.join(root, LAYERS)));

// Compares what was found with the listed exceptions: nothing may be added, and what is gone must leave the list.
function onlyListed(found, listed, list, rule) {
  const waiting = new Set(Object.entries(listed).flatMap(([link, names]) => names.map(name => `${link}: ${name}`)));
  const added = [...found.keys()].filter(key => !waiting.has(key)), gone = [...waiting].filter(key => !found.has(key));
  if (added.length) throw Error(`${rule}:\n${added.map(key => `  ${found.get(key)}`).join('\n')}\nSee "Floors" in src/engine/README.md.`);
  if (gone.length) throw Error(`These entries of ${list} are gone. Delete them from ${LAYERS} so that they cannot come back:\n  ${gone.join('\n  ')}`);
  return waiting.size;
}

function checkEngineLayers(root, {parts = engineParts(root), layers = readLayers(root)} = {}) {
  const {floors, upwardLinks, outsideWrites, localNames} = layers, ids = parts.map(part => part.name.replace(/^src\/engine\/|\.js$/g, ''));
  const floor = new Map();
  // An exact name wins over a folder such as "players/*".
  for (const id of ids) {
    const at = pattern => floors.findIndex(entry => entry.parts.includes(pattern));
    const found = at(id) >= 0 ? at(id) : at(`${id.split('/')[0]}/*`);
    if (found < 0) throw Error(`${id} has no floor. Add it to ${LAYERS}.`);
    floor.set(id, found);
  }
  const upward = new Map(), written = new Map();
  for (const {from, to, name, line, writes} of engineLinks(parts)) {
    if (localNames[from]?.includes(name)) continue;
    const key = `${from} > ${to}: ${name}`, place = `src/engine/${from}.js:${line}`;
    if (floor.get(from) < floor.get(to) && !upward.has(key)) upward.set(key, `${place} (floor ${floor.get(from)}) uses ${name} from ${to} (floor ${floor.get(to)})`);
    if (writes && !written.has(key)) written.set(key, `${place} changes ${name}, which belongs to ${to}`);
  }
  const upwardNames = onlyListed(upward, upwardLinks, 'upwardLinks', 'A lower floor of the engine must not use a higher one');
  const outsideWriteNames = onlyListed(written, outsideWrites, 'outsideWrites', 'Only the part that declares a shared value may change it; call a function of that part instead');
  return {upwardLinks:Object.keys(upwardLinks).length, upwardNames, outsideWrites:outsideWriteNames};
}

module.exports = {checkEngineLayers, codeOnly, engineLinks, readLayers, sharedNames};
