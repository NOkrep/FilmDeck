const {test}=require('node:test'),assert=require('node:assert/strict');
const engine=require('./engine.cjs').loadEngine('ui/messages');
const render=(element,markup)=>engine.start({element,markup}).run('setUiMarkup(element,markup)');
test('UI markup renders through native sanitization without calling a blocked HTML sink',()=>{
  let markup,options;const element={setHTML(value,config){markup=value;options=config;},set innerHTML(_value){throw Error('TrustedHTML required');}};
  render(element,'<button data-speed=1>1x</button>');
  assert.equal(markup,'<button data-speed=1>1x</button>');assert.equal(typeof options.sanitizer,'object');
});
test('legacy browsers retain the existing markup path when the native safe API is absent',()=>{
  const element={};render(element,'<span>FilmDeck</span>');assert.equal(element.innerHTML,'<span>FilmDeck</span>');
});
test('clearing a UI list removes its children without an HTML parser or Trusted Types sink',()=>{
  let cleared=false;const element={replaceChildren(){cleared=true;},setHTML(){throw Error('unnecessary parse');},set innerHTML(_value){throw Error('blocked');}};
  render(element,'');assert.equal(cleared,true);
});
