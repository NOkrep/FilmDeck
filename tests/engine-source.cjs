// For the unit tests that cut functions out of the engine as text and run them alone: every part in the order of main.js,
// without its import and export words, in one scope. injected.js holds the same lines in the bundler's order.
// Temporary: a test that imports the module it checks does not need this file.
const path=require('node:path');
const {parseAst}=require('rollup/parseAst');
const {engineFiles}=require('../scripts/build-engine.cjs');

function plainPart({text}){
  const {body}=parseAst(text),kept=new Set(); // Lines inside a template text keep their indentation.
  const lineAt=position=>text.slice(0,position).split('\n').length-1;
  const visit=node=>{
    if(node.type==='TemplateElement')for(let line=lineAt(node.start)+1;line<=lineAt(node.end);line++)kept.add(line);
    for(const value of Object.values(node))for(const child of Array.isArray(value)?value:[value])if(child?.type)visit(child);
  };
  body.forEach(visit);
  const imports=body.filter(node=>node.type==='ImportDeclaration'),start=imports.length?lineAt(imports.at(-1).end)+1:0;
  return text.split('\n').map((line,index)=>kept.has(index)||!line?line:'  '+line.replace(/^export /,'')).slice(start).join('\n').replace(/^\n+/,'');
}
let source;
function engineSource(){
  if(!source){
    const files=engineFiles(path.resolve(__dirname,'..')),shell=name=>files.find(file=>file.name===`src/engine/shell/${name}.js`);
    source=`${shell('banner').text}\n(() => {\n${plainPart({text:'function guard() {\n'+shell('guard').text+'}\n'}).split('\n').slice(1,-2).join('\n')}\n\n${files.slice(3).map(plainPart).join('\n')}\n})();\n`;
  }
  return source;
}
module.exports={engineSource,plainPart};
