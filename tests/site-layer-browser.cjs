// A9: a site can open its player in a <dialog> or a popover. The browser draws those above every z-index, so the panel
// has to go to the same layer. Also: the mouse over an embedded player keeps the page's panel awake.
// Installed extension, isolated profile, local synthetic media.
// node tests/site-layer-browser.cjs --engine=firefox|chromium [--report=true]
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const {createDriver,until,delay,easyRead}=require('./resource-driver.cjs');
const args=Object.fromEntries(process.argv.slice(2).map(arg=>arg.replace(/^--/,'').split(/=(.*)/s).slice(0,2)));
const engine=args.engine||'firefox',reportOnly=args.report==='true';
const executable=args.browser||(engine==='firefox'?'C:/Program Files/Mozilla Firefox/firefox.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
const listen=server=>new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const videoScript=`function startVideo(host){const video=document.createElement('video');video.muted=true;video.autoplay=true;video.playsInline=true;video.style.cssText='width:640px;height:360px;display:block';
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const ctx=canvas.getContext('2d');setInterval(()=>{ctx.fillStyle='#213847';ctx.fillRect(0,0,640,360);},100);
  video.srcObject=canvas.captureStream(10);host.append(video);video.play().catch(()=>{});return video;}`;
// The layer fills the window and is transformed and clipped, like real overlays: a panel placed in it as an ordinary child would move with it.
const LAYER='position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;border:0;padding:0;background:#222;transform:translate(3px,3px);overflow:hidden';
const look=()=>{
  const ids=['pvc-controller-popup','pvc-error-modal','pvc-quick-toast'],top=document.getElementById(ids.find(id=>document.getElementById(id))||'');
  const over=id=>{
    const node=document.getElementById(id);if(!node||node.style.display==='none')return null;
    // The message on the video ignores the pointer, so the hit test needs it on for a moment.
    const box=(id==='pvc-controller-popup'&&node.querySelector('.pvc-tb-bar')?.getClientRects().length?node.querySelector('.pvc-tb-bar'):id==='pvc-error-modal'?node.querySelector('.pvc-modal-card'):node).getBoundingClientRect();
    const old=node.style.cssText;node.style.setProperty('pointer-events','auto','important');
    const hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);node.style.cssText=old;
    return node.contains(hit)||(hit?'covered by '+(hit.id||hit.tagName):'nothing there');
  };
  const popup=document.getElementById('pvc-controller-popup'),rect=popup?.getBoundingClientRect();
  return {panel:over('pvc-controller-popup'),dialog:over('pvc-error-modal'),toast:over('pvc-quick-toast'),any:!!top,parent:popup?.parentElement?.id||popup?.parentElement?.tagName||null,
    lifted:!!popup?.hasAttribute('popover'),same:popup===window.firstPanel,panels:document.querySelectorAll('#pvc-controller-popup').length,
    shown:popup?.style.display==='block',at:rect?[Math.round(rect.left),Math.round(rect.top),Math.round(rect.width),Math.round(rect.height)]:null,hidden:!!popup?.classList.contains('pvc-idle-hidden')};
};
// Every computed value of the panel's own parts; a popover brings browser styles along and none of them may show.
const styles=id=>{const node=document.getElementById(id);if(!node)return null;const css=getComputedStyle(node),all={};for(const name of css)all[name]=css.getPropertyValue(name);return all;};
const differences=(a,b)=>Object.keys(a||{}).filter(name=>a[name]!==b?.[name]&&!/^(?:-webkit-|-moz-)?(?:transition|animation|perspective-origin|transform-origin)|^overlay$|^user-select$|^-moz-top-layer$/.test(name)).map(name=>`${name}: ${a[name]} -> ${b?.[name]}`);
async function main(){
  const child=http.createServer((_req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><body><p id="other">Player</p><script>${videoScript}startVideo(document.body);</script></body>`);});
  await listen(child);
  const parent=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');
    const query=new URL(req.url,'http://x').searchParams,kind=query.get('kind'),framed=query.get('framed')==='1',tag=kind==='modal'?'dialog':'div';
    res.end(`<!doctype html><meta charset="utf-8"><style>body{margin:12px}iframe{width:640px;height:400px;border:0;display:block}</style><body>
      <button id="open" onclick="window.postMessage({type:'PVC_TOOLBAR_TOGGLE'},'*')">Open</button><div id="stage"></div><script>${videoScript}
      const fill=host=>{${framed?`const frame=document.createElement('iframe');frame.allow='autoplay; fullscreen';frame.src='http://127.0.0.1:${child.address().port}/';host.append(frame);`:'startVideo(host);'}};
      window.openLayer=()=>{const layer=document.createElement('${tag}');layer.id='layer';layer.style.cssText='${LAYER}';${kind==='popover'||kind==='auto'?`layer.popover='${kind==='auto'?'auto':'manual'}';`:''}document.body.append(layer);
        window.layerClicks=0;layer.append(document.getElementById('stage'));${kind==='modal'?'layer.showModal();':kind==='plain'?'':'layer.showPopover();'}return true;};
      window.closeLayer=()=>{document.body.append(document.getElementById('stage'));${kind==='modal'?"document.getElementById('layer').close();":kind==='plain'?'':"document.getElementById('layer').hidePopover();"}return true;};
      window.removeLayer=()=>{document.body.append(document.getElementById('stage'));document.getElementById('layer').remove();return true;};
      fill(document.getElementById('stage'));</script></body>`);});
  await listen(parent);let driver;const results={};
  const open=async(kind,framed=false,openLayerFirst=false)=>{
    const page=await driver.open(`http://127.0.0.1:${parent.address().port}/?kind=${kind}&framed=${framed?1:0}`);await driver.activate(page);
    await until(driver,page,()=>window.__NOK_VIDEO_CONTROLLER_INJECTED__===true,'engine');await delay(800);
    if(openLayerFirst)await driver.evaluate(page,()=>window.openLayer());
    await driver.evaluate(page,()=>document.getElementById('open').click());await until(driver,page,()=>document.getElementById('pvc-controller-popup')?.style.display==='block','panel');
    await delay(700);return page;
  };
  const keepVisible=page=>driver.evaluate(page,()=>{const box=document.getElementById('pvc-a11y-keepVisible');if(box&&!box.checked)box.click();window.firstPanel=document.getElementById('pvc-controller-popup');});
  const probe=page=>driver.evaluate(page,look);
  try{
    driver=await createDriver(engine,executable,args.packages||path.resolve(__dirname,'../node_modules'),{viewport:{width:1200,height:900},visible:args.headless==='false'});
    await driver.install();
    for(const kind of ['plain','popover','auto','modal']){
      const page=await open(kind);await keepVisible(page);await delay(2800); // The opening message is gone.
      const before=await probe(page),plainStyles=await driver.evaluate(page,styles,'pvc-controller-popup');
      await driver.evaluate(page,()=>window.openLayer());await delay(1200);
      const during=await probe(page),changed=differences(plainStyles,await driver.evaluate(page,styles,'pvc-controller-popup'));
      // A real click on the panel must reach it and must not close the site's layer.
      let clicked=true;await driver.evaluate(page,()=>{window.panelClicks=0;document.getElementById('pvc-tb-speed').addEventListener('click',()=>window.panelClicks++);});
      // Not the PiP button: a real PiP window closes a headless Firefox.
      try{await driver.pointerClick(page,'#pvc-tb-speed');}catch(_){clicked=false;}await delay(300);
      const click={reached:clicked&&await driver.evaluate(page,()=>window.panelClicks===1),
        layerOpen:await driver.evaluate(page,()=>{const layer=document.getElementById('layer');return layer.getClientRects().length>0;})};
      await easyRead(driver,page);await driver.evaluate(page,()=>{document.getElementById('pvc-tab-settings').click();document.getElementById('pvc-report-err-btn').click();});await delay(400);
      const dialog=await probe(page),dialogStyles=await driver.evaluate(page,styles,'pvc-error-modal');
      await driver.evaluate(page,()=>document.getElementById('pvc-copy-payload-btn').click());await delay(400);
      const toast=await probe(page),toastStyles=await driver.evaluate(page,styles,'pvc-quick-toast');
      const log=await driver.evaluate(page,()=>/FULLSCREEN/.test(document.getElementById('pvc-modal-code-block').textContent));
      await driver.evaluate(page,()=>document.getElementById('pvc-close-modal-btn').click());
      await driver.evaluate(page,()=>window.closeLayer());await delay(1200);
      const closed=await probe(page);
      await driver.evaluate(page,()=>{document.getElementById('layer').remove();window.openLayer();});await delay(1200);const again=await probe(page);
      await driver.evaluate(page,()=>window.removeLayer());await delay(1200);const removed=await probe(page);
      results['page player: '+kind]={before,during,changed,click,dialog,toast,log,closed,again,removed,dialogStyles,toastStyles};
    }
    for(const kind of ['plain','popover','modal']){ // The layer is already open when the panel is opened, and the player is in a frame.
      const page=await open(kind,true,true);await until(driver,page,()=>/Generic/.test(document.querySelector('#pvc-active-adapter-badge')?.textContent||''),'remote player');await delay(600);
      const first=await probe(page);
      await delay(5200);const asleep=await probe(page);
      const frame=(await driver.frames(page))[1].target;
      await driver.hover(frame,'video');await delay(400);await driver.hover(frame,'#other');await delay(400);const awake=await probe(page);
      await delay(5200);const asleepAgain=await probe(page);
      await driver.evaluate(page,()=>{window.firstPanel=document.getElementById('pvc-controller-popup');});
      await driver.evaluate(page,()=>document.getElementById('layer').remove());await delay(1500);const removed=await probe(page);
      results['embedded player: '+kind]={first,asleep,awake,asleepAgain,removed};
    }
    const styleOf=(kind,name)=>results['page player: '+kind][name],shown=JSON.parse(JSON.stringify(results,(key,value)=>/Styles$/.test(key)?undefined:value));
    for(const kind of ['popover','auto','modal'])for(const part of ['dialogStyles','toastStyles'])shown['page player: '+kind][part]=differences(styleOf('plain',part),styleOf(kind,part));
    console.log(JSON.stringify({engine,browser:driver.version,results:shown},null,1));
    if(!reportOnly){
      for(const kind of ['plain','popover','auto','modal']){
        const name='page player: '+kind,row=shown[name];
        assert.equal(row.before.parent,'BODY',name+': starts on the page');assert.equal(row.before.lifted,false,name+': an ordinary page keeps an ordinary panel');
        for(const step of ['during','again'])assert.equal(row[step].panel,true,`${name}: panel on top (${step})`);
        assert.deepEqual(row.during.at,row.before.at,name+': the panel stays where it was');assert.deepEqual(row.changed,[],name+': the panel looks the same');
        assert.ok(row.click.reached,name+': the panel takes a real click');assert.ok(row.click.layerOpen,name+': a click on the panel leaves the site layer open');
        assert.equal(row.dialog.dialog,true,name+': the report window is on top');assert.equal(row.toast.toast,true,name+': the message is on top');
        assert.equal(row.log,false,name+': no false fullscreen entry in the report');
        for(const step of ['closed','removed']){assert.equal(row[step].panel,true,`${name}: panel stays (${step})`);assert.equal(row[step].parent,'BODY',`${name}: panel is back on the page (${step})`);
          assert.equal(row[step].lifted,false,`${name}: panel is ordinary again (${step})`);}
        for(const step of ['during','closed','again','removed']){assert.ok(row[step].same,`${name}: the same panel (${step})`);assert.equal(row[step].panels,1,`${name}: one panel (${step})`);}
        if(kind!=='plain')for(const part of ['dialogStyles','toastStyles'])assert.deepEqual(row[part],[],`${name}: ${part} unchanged`);
      }
      for(const kind of ['plain','popover','modal']){
        const name='embedded player: '+kind,row=shown[name];
        assert.equal(row.first.panel,true,name+': panel on top');assert.equal(row.asleep.hidden,true,name+': hides when nothing moves');
        assert.equal(row.awake.hidden,false,name+': the mouse over the player wakes it');assert.equal(row.asleepAgain.hidden,true,name+': hides again');
        assert.ok(row.removed.same&&row.removed.panels===1,name+': the panel is not lost with the site layer');assert.equal(row.removed.parent,'BODY',name+': back on the page');
      }
      console.log(JSON.stringify({engine,result:'passed'}));
    }
  }finally{
    try{await driver?.close();}finally{for(const server of [parent,child]){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}}
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
