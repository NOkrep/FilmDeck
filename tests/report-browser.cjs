// Functional guard for the report's measured rendering cost and existing privacy behavior.
const assert=require('node:assert/strict'),path=require('node:path');
const {createFixture}=require('./resource-fixture.cjs'),{createDriver,until,easyRead}=require('./resource-driver.cjs');
const engine=process.argv.find(arg=>arg.startsWith('--engine='))?.slice(9)||'firefox';
async function main(){
  let fixture,driver;
  try{
    fixture=await createFixture({canvasVideo:true});
    driver=await createDriver(engine,engine==='firefox'?'C:/Program Files/Mozilla Firefox/firefox.exe':'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',path.resolve(__dirname,'../node_modules'),{visible:!process.argv.includes('--headless=true'),toolbarControls:true});
    await driver.install();const page=await driver.open(fixture.url);
    await until(driver,page,()=>document.querySelector('video')?.readyState>=2,'video ready');await driver.toolbar(page);
    await until(driver,page,()=>document.querySelector('#pvc-controller-popup')?.style.display==='block','HUD opens');await easyRead(driver,page);
    await driver.pointerClick(page,'#pvc-tab-settings');await driver.pointerClick(page,'#pvc-report-err-btn');
    await until(driver,page,()=>!!document.querySelector('#pvc-modal-code-block')?.textContent,'report preview');
    assert.equal(await driver.evaluate(page,()=>getComputedStyle(document.querySelector('#pvc-error-modal')).backdropFilter),'none','report must not continuously blur playing content');
    // The panel starts from the operating system's setting, which a CI machine may have on.
    await driver.evaluate(page,()=>{const box=document.querySelector('#pvc-a11y-reduceMotion');if(box.checked)box.click();});
    // Motion: hover halo around the circle and the delayed check, none of it changing layout or the control's own hit area.
    const motion=selector=>driver.evaluate(page,selector=>{
      const modal=document.querySelector('#pvc-error-modal'),visual=modal.querySelector(selector+' + .pvc-check-visual'),halo=getComputedStyle(visual,'::before');
      const input=modal.querySelector(selector).getBoundingClientRect(),body=modal.querySelector('.pvc-modal-body');
      return{halo:Number(halo.opacity),haloSize:halo.width,check:getComputedStyle(visual.querySelector('polyline')).transitionDelay,
        hit:[input.width,input.height],overflowX:body.scrollWidth-body.clientWidth};},selector);
    // A short window scrolls the body: the invisible native box must travel with its row.
    const aligned=await driver.evaluate(page,()=>{const card=document.querySelector('#pvc-error-modal .pvc-modal-card'),body=card.querySelector('.pvc-modal-body');
      card.style.setProperty('max-height','260px','important');body.scrollTop=body.scrollHeight;
      const box=document.querySelector('#pvc-include-site'),gap=Math.abs(box.getBoundingClientRect().top-box.nextElementSibling.getBoundingClientRect().top),scrolled=body.scrollTop>0;
      card.style.removeProperty('max-height');body.scrollTop=0;return{scrolled,gap};});
    assert.ok(aligned.scrolled,'the test scrolled the report');assert.ok(aligned.gap<=4,'native checkbox stays on its row after scrolling');
    // The approved look (22 Dec 2026): circles end every row in one column, the window's buttons are pills, the counter is small.
    const look=await driver.evaluate(page,()=>{const modal=document.querySelector('#pvc-error-modal'),box=node=>node.getBoundingClientRect(),style=id=>getComputedStyle(modal.querySelector(id));
      const checks=[...modal.querySelectorAll('.pvc-check-input')],end=Math.round(box(modal.querySelector('#pvc-user-feedback-input')).right);
      return{column:checks.map(input=>Math.round(box(input).right)-end),over:checks.every(input=>{const a=box(input),b=box(input.nextElementSibling);return Math.abs(a.left-b.left)<1&&Math.abs(a.top-b.top)<1;}),
        after:checks.every(input=>box(input.closest('label').firstElementChild).right<=box(input).left),pills:['#pvc-copy-payload-btn','#pvc-open-github-link'].map(id=>[style(id).borderRadius,Math.round(box(modal.querySelector(id)).height)]),
        filled:style('#pvc-open-github-link').backgroundColor!==style('#pvc-copy-payload-btn').backgroundColor,close:style('#pvc-close-modal-btn').borderRadius,count:[style('#pvc-comment-count').textAlign,style('#pvc-comment-count').fontSize],field:style('#pvc-user-feedback-input').boxShadow};});
    assert.deepEqual(look,{column:[0,0,0],over:true,after:true,pills:[['15px',30],['15px',30]],filled:true,close:'50%',count:['right','11px'],field:'none'});
    // Raised buttons (user design, 22 Dec 2026): a 3px edge and a 1px line, lighter than a dark button and darker than a light one.
    const raised=()=>driver.evaluate(page,()=>{const light=text=>{const n=text.match(/[\d.]+/g).map(Number),v=text.startsWith('color')?n.slice(0,3):n.slice(0,3).map(x=>x/255);return .2126*v[0]+.7152*v[1]+.0722*v[2];};
      return ['#pvc-copy-payload-btn','#pvc-open-github-link','#pvc-perms-btn'].map(id=>{const s=getComputedStyle(document.querySelector(id)),colours=s.boxShadow.match(/(?:rgba?|color)\([^)]*\)/g);
        return {y:new DOMMatrix(s.transform).f,depth:/ 0px 3px 0px 1px,.* 0px 0px 0px 1px/.test(s.boxShadow),edge:light(colours.at(-1))>light(s.backgroundColor)?'lighter':'darker'};});});
    const theme=id=>driver.evaluate(page,id=>{const select=document.querySelector('#pvc-theme-select');select.value=id;select.dispatchEvent(new Event('change',{bubbles:true}));},id);
    const settled=()=>until(driver,page,()=>document.querySelector('#pvc-copy-payload-btn').getAnimations().length===0,'colours settle');
    const at=edge=>({y:-2,depth:true,edge});
    await settled();assert.deepEqual(await raised(),[at('lighter'),at('darker'),at('lighter')],'Atlas: dark buttons get a light edge, the light main button a dark one');
    await theme('daylight');await settled();assert.deepEqual(await raised(),[at('darker'),at('lighter'),at('darker')],'Daylight: the other way round');
    await theme('atlas');await settled();
    // The clickable area does not move with the button: the same outer points hit it at rest and raised.
    const reach=()=>driver.evaluate(page,()=>{const button=document.querySelector('#pvc-copy-payload-btn'),box=button.getBoundingClientRect(),y=new DOMMatrix(getComputedStyle(button).transform).f,top=box.top-y,x=box.left+box.width/2;
      return {y,hits:[top-2,top+32].map(point=>button.contains(document.elementFromPoint(x,point)))};});
    assert.deepEqual(await reach(),{y:-2,hits:[true,true]});
    // An older rule clipped the footer buttons, and a press on their rim was lost.
    assert.deepEqual(await driver.evaluate(page,()=>[...document.querySelectorAll('.pvc-raise')].filter(node=>getComputedStyle(node).overflow!=='visible').map(node=>node.id)),[],'no raised button clips its clickable area');
    if(await driver.evaluate(page,()=>matchMedia('(hover: hover)').matches)){
      await driver.hover(page,'#pvc-copy-payload-btn');
      await until(driver,page,()=>new DOMMatrix(getComputedStyle(document.querySelector('#pvc-copy-payload-btn')).transform).f===-3,'the button rises under the pointer');
      assert.deepEqual(await reach(),{y:-3,hits:[true,true]});
      // Every button moves alike, whatever its colours: the line thins, the foot (travel + edge + line) stays in place.
      for(const theme_ of ['daylight','atlas']){
        await theme(theme_);
        for(const id of ['#pvc-copy-payload-btn','#pvc-open-github-link']){
          await driver.hover(page,id);
          await until(driver,page,id=>{const s=getComputedStyle(document.querySelector(id));return new DOMMatrix(s.transform).f===-3&&/ 0px 4\.25px 0px 0\.75px,.* 0px 0px 0px 0\.75px/.test(s.boxShadow);},`${theme_} ${id}: the line thins as the button rises`,id);
        }
      }
    }
    // Pressed without the travel, the button takes its edge's colour. The two colours once defined each other and it vanished.
    if(engine==='chromium'){
      const still=on=>driver.evaluate(page,on=>{const box=document.getElementById('pvc-a11y-reduceMotion');if(box.checked!==on)box.click();},on);
      const paint=()=>driver.evaluate(page,()=>{const s=getComputedStyle(document.querySelector('#pvc-copy-payload-btn'));return {fill:s.backgroundColor,edge:s.boxShadow.match(/^(?:rgba?|color)\([^)]*\)/)?.[0]};});
      const before=await driver.evaluate(page,()=>document.getElementById('pvc-a11y-reduceMotion').checked);
      await still(true);await driver.hover(page,'#pvc-copy-payload-btn');await page.mouse.down();
      const pressed=await paint();
      await page.mouse.move(...await driver.evaluate(page,()=>{const box=document.querySelector('.pvc-modal-footer').getBoundingClientRect();return [box.x+4,box.y+4];}));await page.mouse.up();await still(before);
      assert.ok(pressed.edge&&pressed.fill===pressed.edge,`pressed with reduced motion: ${JSON.stringify(pressed)}`);
    }
    // This page's video is a live stream: there is nothing to loop, so Easy-read shows no Loop section.
    assert.equal(await driver.evaluate(page,()=>document.querySelector('#pvc-section-loop').hidden),true,'no Loop section on a live stream');
    const rest=await motion('#pvc-include-site');
    assert.equal(rest.haloSize,'34px');assert.equal(rest.check,'0s','unchecked rows have no pending delay');
    assert.deepEqual(rest.hit,[20,20]);assert.ok(rest.overflowX<=0,'the halo adds no sideways scroll');
    // A runner without a hover-capable pointer correctly never shows it.
    if(await driver.evaluate(page,()=>matchMedia('(hover: hover)').matches)){
      await driver.hover(page,'#pvc-include-site');
      await until(driver,page,()=>Number(getComputedStyle(document.querySelector('#pvc-include-site + .pvc-check-visual'),'::before').opacity)===1,'hover halo shows');
    }
    await driver.pointerClick(page,'#pvc-include-comment');
    assert.equal((await motion('#pvc-include-comment')).check,'0.15s','the check draws after the circle starts');
    // The comment field's lines grow from the right while it has focus.
    const lines=()=>driver.evaluate(page,()=>{const line=document.querySelector('#pvc-user-feedback-input').parentElement;return ['::before','::after'].map(name=>{const s=getComputedStyle(line,name);return [new DOMMatrix(s.transform).a,s.height,parseFloat(s.transformOrigin)>=parseFloat(s.width)-1];});});
    assert.deepEqual(await lines(),[[0,'2px',true],[0,'2px',true]],'no line without focus');
    await until(driver,page,()=>!document.querySelector('#pvc-user-feedback-input').disabled,'the comment is open');
    await driver.pointerClick(page,'#pvc-user-feedback-input');
    await until(driver,page,()=>['::before','::after'].every(name=>new DOMMatrix(getComputedStyle(document.querySelector('#pvc-user-feedback-input').parentElement,name).transform).a===1),'both lines are drawn');
    await driver.evaluate(page,()=>document.querySelector('#pvc-user-feedback-input').blur());
    await driver.evaluate(page,()=>{const box=document.querySelector('#pvc-include-comment');if(!box.checked)box.click();document.querySelector('#pvc-a11y-reduceMotion').click();});
    const reduced=await driver.evaluate(page,()=>{const modal=document.querySelector('#pvc-error-modal'),checked=document.querySelector('#pvc-include-comment + .pvc-check-visual');return[getComputedStyle(modal.querySelector('.pvc-check-visual'),'::before').transitionDuration,getComputedStyle(modal.querySelector('.pvc-check-visual polyline')).transitionDuration,getComputedStyle(checked.querySelector('polyline')).transitionDuration,getComputedStyle(checked.querySelector('path')).transitionDuration];});
    assert.deepEqual(reduced,['0s','0s','0s','0s'],'reduced motion covers the pseudo-elements and the checked drawing');
    await driver.evaluate(page,()=>{document.querySelector('#pvc-a11y-reduceMotion').click();const box=document.querySelector('#pvc-include-comment');if(box.checked)box.click();});
    const checks=await driver.evaluate(page,async()=>{
      const modal=document.querySelector('#pvc-error-modal'),input=modal.querySelector('textarea'),code=modal.querySelector('pre');
      const parsed=()=>JSON.parse(code.textContent),assert=(value,label)=>{if(!value)throw Error(label);};
      assert(parsed().platform==='other'&&!('siteDomain'in parsed())&&!('userComments'in parsed()),'private defaults');
      const comment=modal.querySelector('#pvc-include-comment');comment.click();
      input.value='Synthetic <script> text, not markup.';input.dispatchEvent(new Event('input',{bubbles:true}));
      assert(parsed().userComments===input.value&&!modal.querySelector('script'),'live text-only preview');
      const deletion=modal.querySelector('#pvc-request-deletion');deletion.click();
      assert(parsed().deleteAfterResolutionRequested===true,'deletion opt-in');
      for(const link of modal.querySelectorAll('a'))assert(!decodeURIComponent(link.href).includes(input.value)&&!link.href.includes('reportSchemaVersion'),'safe sharing URLs');
      let copied;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{copied=value;}}});
      await modal.querySelector('#pvc-copy-payload-btn').onclick({stopPropagation(){}});assert(copied===code.textContent,'copy matches preview');
      // One press copies the report and opens the bilingual issue form; the report itself never enters the address.
      const github=modal.querySelector('#pvc-open-github-link'),form=new URL(github.href);
      assert(form.pathname.endsWith('/issues/new')&&form.searchParams.get('template')==='site_support.yml','GitHub link opens the issue form');
      assert(!github.href.includes('reportSchemaVersion')&&!decodeURIComponent(github.href).includes(input.value),'form link carries no report');
      copied=undefined;github.addEventListener('click',e=>e.preventDefault(),{once:true});github.click();
      for(let i=0;i<20&&copied===undefined;i++)await new Promise(r=>setTimeout(r,25));
      assert(copied===code.textContent,'opening GitHub copies the report');
      const select=document.querySelector('#pvc-language-select');select.value='tr';select.dispatchEvent(new Event('change',{bubbles:true}));
      assert(modal.lang==='tr'&&parsed().userComments===input.value,'TR keeps machine payload and comment');
      select.value='en';select.dispatchEvent(new Event('change',{bubbles:true}));assert(modal.lang==='en','EN report');
      comment.click();assert(!('userComments'in parsed())&&input.value===''&&input.disabled,'comment withdrawal');
      deletion.click();assert(!('deleteAfterResolutionRequested'in parsed()),'deletion withdrawal');
      assert(!document.querySelector('video').paused,'video continues');return['no backdrop blur','private defaults','live text-only preview','safe draft links','copy equals preview','GitHub copies and opens the form','EN/TR','opt-in withdrawal','playing video'];
    });
    await driver.pointerClick(page,'#pvc-close-modal-btn');
    assert.equal(await driver.evaluate(page,()=>document.querySelectorAll('#pvc-error-modal').length),0);
    console.log(JSON.stringify({engine,browserVersion:driver.version,result:'passed',checks}));
  }finally{await driver?.close();await fixture?.close();}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
