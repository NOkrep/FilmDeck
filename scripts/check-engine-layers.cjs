// Checks how the modules of src/engine use each other. A part may import from its own floor and the floors below it
// (src/engine/layers.json), every name it uses must be its own, imported or a browser global, and no import may be idle.
// Rollup itself refuses an import that does not exist and a change to an imported value.
const path = require('node:path');
const {parseAst} = require('rollup/parseAst');
const {engineParts, readText} = require('./build-engine.cjs');

const LAYERS = 'src/engine/layers.json', FOLDER = 'src/engine/';
const isFunction = node => /Function/.test(node.type);
const idOf = name => name.slice(FOLDER.length, -3);

// Names that a pattern such as {a, b: [c], ...rest} creates.
function patternNames(node) {
  if (!node) return [];
  if (node.type === 'Identifier') return [node.name];
  if (node.type === 'ObjectPattern') return node.properties.flatMap(item => patternNames(item.value || item.argument));
  if (node.type === 'ArrayPattern') return node.elements.flatMap(patternNames);
  return patternNames(node.left || node.argument);
}
function children(node) {
  return Object.entries(node).filter(([key]) => key !== 'type').flatMap(([, value]) => Array.isArray(value) ? value : [value]).filter(value => value?.type);
}
// `var` belongs to the whole function, however deep it is written.
const varNames = node => isFunction(node) ? [] : [...(node.type === 'VariableDeclaration' && node.kind === 'var' ? node.declarations.flatMap(item => patternNames(item.id)) : []), ...children(node).flatMap(varNames)];
function declaredNames(statements) {
  return statements.flatMap(item => {
    const node = item.type === 'ExportNamedDeclaration' ? item.declaration : item;
    if (node?.type === 'VariableDeclaration') return node.declarations.flatMap(entry => patternNames(entry.id));
    return /^(Function|Class)Declaration$/.test(node?.type) ? [node.id.name] : [];
  });
}

// Calls found(name, position) for every name that nothing in the module declares.
function findFreeNames(program, found) {
  const visit = (node, scopes) => {
    const inside = names => [...scopes, new Set(names)];
    if (node.type === 'Identifier') { if (!scopes.some(scope => scope.has(node.name))) found(node.name, node.start); return; }
    if (/^(Import|Export(All|Default))|^(MetaProperty|BreakStatement|ContinueStatement)/.test(node.type)) return;
    if (node.type === 'LabeledStatement') return visit(node.body, scopes);
    if (node.type === 'MemberExpression' && !node.computed) return visit(node.object, scopes);
    if (/^(Property|MethodDefinition|PropertyDefinition)$/.test(node.type) && !node.computed) { if (node.value) visit(node.value, scopes); return; }
    let next = scopes;
    if (isFunction(node)) next = inside(['arguments', ...(node.id ? [node.id.name] : []), ...node.params.flatMap(patternNames), ...varNames(node.body)]);
    else if (node.type === 'ClassExpression' && node.id) next = inside([node.id.name]);
    else if (node.type === 'BlockStatement' || node.type === 'StaticBlock') next = inside(declaredNames(node.body));
    else if (node.type === 'SwitchStatement') next = inside(declaredNames(node.cases.flatMap(item => item.consequent)));
    else if (node.type === 'CatchClause') next = inside(patternNames(node.param));
    else if (/^For/.test(node.type)) next = inside(declaredNames([node.init || node.left].filter(Boolean)));
    for (const child of children(node)) visit(child, next);
  };
  const top = new Set([...declaredNames(program.body), ...program.body.flatMap(varNames)]);
  for (const node of program.body) visit(node.type === 'ExportNamedDeclaration' && node.declaration ? node.declaration : node, [top]);
}

// {id, names: what the part declares, imports: [{name, from, line}], free: names it only uses -> first line}
function readPart({name, text}) {
  const program = parseAst(text), lineAt = position => text.slice(0, position).split('\n').length, imports = [], free = new Map();
  for (const node of program.body) {
    if (node.type === 'ExportNamedDeclaration' && !node.declaration) throw Error(`${name}:${lineAt(node.start)} write export in front of the declaration itself.`);
    if (node.type !== 'ImportDeclaration') continue;
    for (const item of node.specifiers) {
      if (item.imported?.name !== item.local.name) throw Error(`${name}:${lineAt(node.start)} import {names} as they are, without * or as.`);
      imports.push({name:item.local.name, from:idOf(path.posix.join(path.posix.dirname(name), node.source.value)), line:lineAt(node.start)});
    }
  }
  findFreeNames(program, (used, position) => { if (!free.has(used)) free.set(used, lineAt(position)); });
  return {id:idOf(name), names:[...new Set([...declaredNames(program.body), ...program.body.flatMap(varNames)])], imports, free};
}

const readLayers = root => JSON.parse(readText(path.join(root, LAYERS)));

function checkEngineLayers(root, {parts = engineParts(root), layers = readLayers(root)} = {}) {
  const {floors, browserNames} = layers, read = parts.map(readPart), home = new Map(), floor = new Map(), wrong = [], usedNames = new Set();
  for (const {id, names} of read) {
    // An exact name wins over a folder such as "players/*".
    const at = pattern => floors.findIndex(entry => entry.parts.includes(pattern));
    const found = at(id) >= 0 ? at(id) : at(`${id.split('/')[0]}/*`);
    if (found < 0) throw Error(`${id} has no floor. Add it to ${LAYERS}.`);
    floor.set(id, found);
    for (const name of names) {
      if (home.has(name)) throw Error(`${name} is declared in both ${home.get(name)} and ${id}. Rename one: the bundler would silently call it ${name}$1.`);
      home.set(name, id);
    }
  }
  for (const {id, imports, free} of read) {
    const place = line => `${FOLDER}${id}.js:${line}`, imported = new Set(imports.map(item => item.name));
    for (const {name, from, line} of imports) {
      if (!free.has(name)) wrong.push(`${place(line)} imports ${name} but does not use it`);
      if (floor.get(id) < floor.get(from)) wrong.push(`${place(line)} (floor ${floor.get(id)}) uses ${name} from ${from} (floor ${floor.get(from)}); a lower floor must not use a higher one`);
    }
    for (const [name, line] of free) {
      if (imported.has(name)) continue;
      if (browserNames.includes(name)) usedNames.add(name);
      else wrong.push(`${place(line)} uses ${name}, ${home.has(name) ? `which must be imported from ${home.get(name)}` : 'which nothing declares; if it belongs to the browser, add it to browserNames in layers.json'}`);
    }
  }
  for (const name of browserNames) if (!usedNames.has(name)) wrong.push(`browserNames in ${LAYERS} lists ${name}, which no part uses`);
  if (wrong.length) throw Error(`The engine parts are not connected correctly:\n  ${wrong.join('\n  ')}\nSee "Floors" in src/engine/README.md.`);
  return {parts:read.length, imports:read.reduce((sum, part) => sum + part.imports.length, 0)};
}

module.exports = {checkEngineLayers, readLayers, readPart};
