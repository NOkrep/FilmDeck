// Loads parts of the engine for a unit test, unchanged and with their real links to each other:
//
//   const engine = loadEngine('players/kick');           // at the top of the file: which parts run for real
//   const h = engine.start({document, showToast() {}});  // in a test: a fresh copy and the world around it
//   h.run('KickAdapter.getQualities(video)');            // runs inside the parts, so it also sees what they do not export
//   h.world.document = other;                            // the world can change while the copy runs
//
// The world holds three things: the browser, a stand-in for every name the parts import from a part that is not loaded,
// and what the loaded parts declare: a test may set a `let` value (h.world.currentAudioMode = 'mono')
// or swap a function of a loaded part after the start (h.world.initAudioGraphForVideo = video => calls.push(video)).
// A stand-in that is missing throws when it is used. One that no loaded part imports throws at once, so a test cannot keep a stale one.
const {before} = require('node:test');
const path = require('node:path'), vm = require('node:vm');
const {rollup} = require('rollup'), {parseAst} = require('rollup/parseAst');
const {engineParts} = require('../scripts/build-engine.cjs');

const SOURCE = 'src/engine/', ENTRY = `${SOURCE}test-entry.js`;
const texts = new Map(engineParts(path.resolve(__dirname, '..')).map(({name, text}) => [name, text]));
const fileOf = part => `${SOURCE}${part}.js`, partOf = file => file.slice(SOURCE.length, -3);
const declarationOf = node => node.type === 'ExportNamedDeclaration' ? node.declaration : node;
const parts = new Map([...texts].map(([file, text]) => {
  const names = new Map(), imports = new Map();
  for (const node of parseAst(text).body) {
    if (node.type === 'ImportDeclaration') {
      for (const item of node.specifiers) imports.set(item.local.name, partOf(path.posix.join(path.posix.dirname(file), node.source.value)));
      continue;
    }
    const declaration = declarationOf(node);
    if (declaration.type === 'FunctionDeclaration') names.set(declaration.id.name, node);
    else for (const item of declaration.declarations || []) names.set(item.id.name, node);
  }
  return [partOf(file), {names, imports}];
}));
const isValue = (part, name) => { const node = declarationOf(parts.get(part).names.get(name)); return node.type === 'VariableDeclaration' && node.kind === 'let'; };
const ownerOf = name => [...parts].find(([, part]) => part.names.has(name))?.[0];

function partText(part) {
  const text = texts.get(fileOf(part));
  if (!text) throw Error(`No engine part ${part}`);
  return text;
}
// The source of one top-level function or value, for the few tests that check how something is written.
function declarationText(name) {
  const part = ownerOf(name);
  if (!part) throw Error(`No engine part declares ${name}`);
  const node = parts.get(part).names.get(name);
  return partText(part).slice(node.start, node.end);
}

async function bundle(loaded) {
  const result = await rollup({
    input:ENTRY, treeshake:false,
    plugins:[{
      name:'engine-parts',
      resolveId(id, importer) {
        if (!importer) return id;
        const file = path.posix.join(path.posix.dirname(importer), id);
        return {id:file, external:!loaded.includes(partOf(file))};
      },
      load:id => id === ENTRY ? loaded.map(part => `import './${part}.js';`).join('\n') : texts.get(id)
    }],
    onLog(level, log) { if (level === 'warn' && log.code !== 'CIRCULAR_DEPENDENCY') throw Error(log.message); }
  });
  try {
    // Every part that is not loaded is read from the world at the moment of use, just like a real import.
    const {output} = await result.generate({format:'iife', strict:false, globals:() => 'neighbours', outro:'globalThis.runInEngine = code => eval(code);'});
    return new vm.Script(output[0].code, {filename:`engine: ${loaded.join(', ')}`});
  } finally { await result.close(); }
}

function loadEngine(...loaded) {
  for (const part of loaded) partText(part);
  const needed = new Map(loaded.flatMap(part => [...parts.get(part).imports]).filter(([, part]) => !loaded.includes(part)));
  let script;
  before(async () => { script = await bundle(loaded); });
  return {
    start(world = {}) {
      const values = {}, wrong = [];
      for (const name of Object.keys(world)) {
        const owner = ownerOf(name);
        if (loaded.includes(owner)) {
          if (isValue(owner, name)) { values[name] = world[name]; delete world[name]; }
          else wrong.push(`${name} runs for real (${owner}), swap it after the start if you must`);
        } else if (owner && !needed.has(name)) wrong.push(`${name} (${owner}) is not used by ${loaded.join(', ')}`);
      }
      if (wrong.length) throw Error(wrong.join('; '));
      world.neighbours = new Proxy({}, {get(_, name) {
        if (!(name in world)) throw Error(`${name} (${needed.get(name)}) is neither loaded nor in the world of this test`);
        return world[name];
      }});
      vm.createContext(world);
      script.runInContext(world);
      const run = world.runInEngine, assign = (name, value) => { world.assignedValue = value; run(`${name} = assignedValue`); };
      for (const part of loaded) for (const name of parts.get(part).names.keys()) Object.defineProperty(world, name, {
        configurable:true, get:() => run(name), set:value => assign(name, value)
      });
      for (const [name, value] of Object.entries(values)) assign(name, value);
      return {world, run};
    }
  };
}
// All parts together, for the checks that nothing in the engine does something.
const engineText = () => [...texts.values()].join('\n');

module.exports = {loadEngine, partText, declarationText, engineText};
