// Local browser integration test. Run: node --test arcade/browser.test.cjs
"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const os=require("node:os");
const http=require("node:http");
const {spawn}=require("node:child_process");
const root=path.resolve(__dirname,"..");
const chrome=process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe";
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=10000){const deadline=Date.now()+ms;let err;while(Date.now()<deadline){try{const v=await fn();if(v)return v;}catch(e){err=e;}await pause(80);}throw err||new Error("Timeout");}
test("arcade: desktop and mobile navigation, twelve interactive games, no browser errors",{timeout:45000},async()=>{
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),"orbitvale-test-"));
 const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml"};
 const server=http.createServer((req,res)=>{const url=new URL(req.url,"http://localhost");let p=path.resolve(root,"."+decodeURIComponent(url.pathname));if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}if(fs.existsSync(p)&&fs.statSync(p).isDirectory())p=path.join(p,"index.html");if(!fs.existsSync(p)){res.writeHead(404).end();return;}res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"text/plain"});fs.createReadStream(p).pipe(res);});
 await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
 const origin="http://127.0.0.1:"+server.address().port;
 let browser,socket;
 const errors=[];
 try{
  browser=spawn(chrome,["--headless=new","--disable-gpu","--no-first-run","--no-default-browser-check","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
  let spawnError;browser.on("error",e=>{spawnError=e;});
  const port=await until(()=>{if(spawnError)throw spawnError;return fs.existsSync(path.join(profile,"DevToolsActivePort"))&&fs.readFileSync(path.join(profile,"DevToolsActivePort"),"utf8").split(/\r?\n/)[0];});
  const targets=await until(async()=>{const r=await fetch("http://127.0.0.1:"+port+"/json/list");return(await r.json()).find(t=>t.type==="page");});
  socket=new WebSocket(targets.webSocketDebuggerUrl);
  await new Promise((r,j)=>{socket.addEventListener("open",r,{once:true});socket.addEventListener("error",j,{once:true});});
  let seq=0;const pending=new Map();
  socket.addEventListener("message",ev=>{const m=JSON.parse(ev.data);if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(new Error(m.error.message)):p.resolve(m.result);}else if(m.method==="Runtime.exceptionThrown"){errors.push(m.params.exceptionDetails.text+" "+(m.params.exceptionDetails.exception?.description||""));}});
  function call(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});}
  async function run(expression){const result=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;}
  await call("Page.enable");await call("Runtime.enable");
  await call("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await call("Page.navigate",{url:origin+"/"});
  await until(()=>run("document.querySelectorAll('.arcade-cards a').length===9"));
  assert.equal(await run("document.title"),"OrbitVale Bet | Jogos gratuitos");
  assert.ok(await run("document.querySelector('.top').innerText.includes('GRATUITO')"));
  const links=await run("Array.from(document.querySelectorAll('.arcade-cards a'),a=>a.getAttribute('href'))");
  assert.deepEqual(links,["arcade/#blackjack","arcade/#baccarat","arcade/#andar","arcade/#keno","arcade/#plinko","arcade/#slots","arcade/#poker","arcade/#highlow","arcade/#triple"]);
  assert.equal(await run("document.querySelectorAll('.arcade-cover-img').length"),9);
  assert.equal(await run("document.querySelectorAll('.original-cover-img').length"),3);
  await until(()=>run("Array.from(document.querySelectorAll('.original-cover-img')).every(img=>img.complete&&img.naturalWidth>0)"));
  await until(()=>run("Array.from(document.querySelectorAll('.arcade-cover-img')).every(img=>img.complete&&img.naturalWidth>0)"));
  assert.equal(await run("document.querySelectorAll('[data-catalog-item]:not([hidden])').length"),12);
  await run("document.querySelector('[data-category=cards]').click()");
  assert.equal(await run("document.querySelectorAll('[data-catalog-item]:not([hidden])').length"),5);
  assert.ok(await run("document.querySelector('#originals').hidden"));
  assert.equal(await run("document.querySelector('#catalog-count').textContent"),"5 jogos disponíveis");
  await run("document.querySelector('a[href=\\'#originals\\']').click()");
  assert.equal(await run("document.querySelectorAll('[data-catalog-item]:not([hidden])').length"),12);
  await run("document.querySelector('[data-category=numbers]').click()");
  await run("document.querySelector('#game-search').value='números';document.querySelector('#game-search').dispatchEvent(new Event('input'))");
  assert.equal(await run("document.querySelectorAll('[data-catalog-item]:not([hidden])').length"),1);
  await run("document.querySelector('#game-search').value='inexistente';document.querySelector('#game-search').dispatchEvent(new Event('input'))");
  assert.equal(await run("document.querySelectorAll('[data-catalog-item]:not([hidden])').length"),0);
  assert.ok(await run("!document.querySelector('#empty-catalog').hidden"));
  await run("document.querySelector('#clear-search').click();document.querySelector('[data-category=all]').click()");
  assert.equal(await run("document.querySelectorAll('[data-catalog-item]:not([hidden])').length"),12);
  assert.ok(await run("document.querySelector('#empty-catalog').hidden"));
  assert.ok(await run("Array.from(document.querySelectorAll('.catalog-filters button')).every(b=>b.getBoundingClientRect().height>=44)"));
  for(const key of ["dice","roulette","coin"]){
   await run("document.querySelector('[data-game="+key+"]')?.click()");
   const odds=await run("document.querySelector('#odds-text').textContent");
   assert.ok(odds.includes(key==="roulette"?"18 de 37":key==="dice"?"3 de 6":"1 de 2"));
   const previous=await run("Number(document.querySelector('#session-rounds').textContent)");
   await run("document.querySelector('#play').click()");
   assert.equal(await run("Number(document.querySelector('#session-rounds').textContent)"),previous+1);
   assert.notEqual(await run("document.querySelector('#result').textContent"),"—");
   assert.ok(await run("!document.querySelector('#outcome-symbol').hidden&&document.querySelector('#outcome-symbol').textContent.length>0"));
   assert.ok(await run("document.querySelector('#outcome-symbol').classList.contains('outcome-"+(key==="dice"?"die":key==="roulette"?"number":"coin")+"')"));
  }
  await run("document.querySelector('#reset').click()");
  assert.equal(await run("document.querySelector('#session-rounds').textContent"),"0");
  assert.equal(await run("document.querySelector('#session-net').textContent"),"0");
  assert.equal(await run("document.querySelector('#history').textContent"),"Nenhuma rodada.");
  assert.ok(await run("document.querySelector('#outcome-symbol').hidden"));
  await call("Page.navigate",{url:origin+"/arcade/#blackjack"});
  await until(()=>run("document.readyState==='complete'&&!!window.ArcadeEngine&&document.querySelector('#actions button')!==null"));
  assert.equal(await run("document.title"),"OrbitVale Bet | Arcade gratuito");
  assert.equal(await run("document.querySelectorAll('.tile').length"),9);
  assert.ok(await run("document.querySelector('#game').getBoundingClientRect().right<=document.querySelector('#arcade-catalog').getBoundingClientRect().left"),"desktop table and library must be side by side");
  assert.equal(await run("document.querySelector('.library-link').getAttribute('href')"),"#arcade-catalog");
  await until(()=>run("document.querySelectorAll('.tile img').length===9&&Array.from(document.querySelectorAll('.tile img')).every(img=>img.complete&&img.naturalWidth>0)"));
  for(const key of ["blackjack","baccarat","andar","keno","plinko","slots","poker","highlow","triple"]){
   await run("location.hash="+JSON.stringify(key));
   await until(()=>run("document.querySelector('[data-game="+key+"]')?.getAttribute('aria-pressed')==='true'"));
   if(key==="plinko"){
    assert.equal(await run("Matter.version"),"0.19.0");
    assert.equal(await run("document.querySelector('.plinko-canvas').width"),600);
    await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
   }
   if(key==="keno"){
    await run("document.querySelector('.number-grid button').focus();document.activeElement.click()");
    assert.equal(await run("document.activeElement.dataset.number"),"1");
    assert.equal(await run("document.activeElement.getAttribute('aria-pressed')"),"true");
    assert.ok(await run("Array.from(document.querySelectorAll('.number-grid button')).every(b=>b.getBoundingClientRect().height>=44)"));
   }
   await run("document.querySelector('#actions button').click()");
   if(key==="plinko"){
    assert.ok(await run("/compartimento [1-9][0-9]? de 10|ficou presa/.test(document.querySelector('#result').textContent)"));
    assert.equal(await run("document.querySelector('#actions button').disabled"),false);
    await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
    await run("document.querySelector('#actions button').click()");
    assert.equal(await run("document.querySelector('#actions button').disabled"),true);
    await until(()=>run("!document.querySelector('#actions button').disabled"),20000);
    assert.ok(await run("/compartimento [1-9][0-9]? de 10|ficou presa/.test(document.querySelector('#result').textContent)"));
   }
   if(key==="blackjack")await run("document.querySelector('#actions button:last-child').click()");
   if(key==="poker"){
    assert.equal(await run("document.querySelectorAll('.poker-card').length"),5);
    assert.equal(await run("document.querySelectorAll('.poker-card .card-face[aria-hidden=true]').length"),5);
    assert.equal(await run("document.querySelectorAll('.poker-card .card-corner').length"),10);
    assert.ok(await run("Array.from(document.querySelectorAll('.poker-card')).every(card=>card.getAttribute('aria-label')&&card.querySelector('.card-suit').textContent.length>0)"));
    await run("document.querySelector('.poker-card').focus();document.activeElement.click()");
    assert.equal(await run("document.activeElement.getAttribute('aria-pressed')"),"true");
    const originalBoard=await run("document.querySelector('#board').innerHTML");
    await run("document.querySelector('.library-link').click()");
    assert.equal(await run("document.activeElement.id"),"arcade-library-title");
    assert.equal(await run("location.hash"),"#poker");
    assert.equal(await run("document.querySelector('#board').innerHTML"),originalBoard);
    await run("document.querySelector('.tile[data-game=poker]').click()");
    assert.equal(await run("document.activeElement.id"),"title");
    assert.equal(await run("document.querySelector('#board').innerHTML"),originalBoard);
    await run("document.querySelector('.arcade-skip').click()");
    assert.equal(await run("document.activeElement.id"),"title");
    assert.equal(await run("document.querySelector('#board').innerHTML"),originalBoard);
    await run("document.querySelector('#actions button').click()");
    assert.equal(await run("document.querySelectorAll('#board .card').length"),5);
    assert.ok(await run("document.querySelector('#result').textContent.includes('Classificação:')"));
   }
   if(key==="highlow"){
    assert.equal(await run("document.querySelectorAll('#actions button').length"),3);
    await run("document.querySelector('#actions button').click()");
    assert.equal(await run("document.querySelectorAll('#board .card').length"),2);
    assert.ok(await run("document.querySelector('#result').textContent.includes('Resultado:')"));
   }
   if(key==="triple"){
    assert.equal(await run("document.querySelectorAll('.triple-die').length"),3);
    assert.ok(await run("document.querySelector('#result').textContent.includes('Soma:')"));
   }
   assert.ok(await run("document.querySelector('#result').textContent.length>0"),key+" should display a result");
   if(key==="keno")assert.ok(await run("document.querySelector('#result').textContent.includes('Média teórica')"));
   assert.equal(await run("document.querySelectorAll('input[type=number],input[type=password],form').length"),0);
  }
  await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await pause(150);
  assert.ok(await run("document.querySelector('#game').getBoundingClientRect().bottom<=document.querySelector('#arcade-catalog').getBoundingClientRect().top"),"mobile table must precede library");
  assert.ok(await run("document.documentElement.scrollWidth<=390"),"mobile must not overflow");
  await call("Emulation.setDeviceMetricsOverride",{width:320,height:844,deviceScaleFactor:1,mobile:true});
  await pause(80);
  for(const key of ["blackjack","baccarat","andar","keno","plinko","slots","poker","highlow","triple"]){
   await run("location.hash="+JSON.stringify(key));
   await until(()=>run("document.querySelector('[data-game="+key+"]')?.getAttribute('aria-pressed')==='true'"));
   assert.ok(await run("document.documentElement.scrollWidth<=320"),"arcade overflow at 320: "+key);
   if(key==="plinko"){
    assert.ok(await run("document.querySelector('.plinko-canvas').getBoundingClientRect().right<=320"));
   }
   if(key==="poker"){
    await run("document.querySelector('#actions button').click()");
    assert.equal(await run("document.querySelectorAll('.poker-card .card-face').length"),5);
    assert.ok(await run("Array.from(document.querySelectorAll('.poker-card')).every(card=>card.getBoundingClientRect().right<=320)"));
    assert.ok(await run("document.documentElement.scrollWidth<=320"),"poker hand overflow at 320");
   }
  }
  await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await call("Page.navigate",{url:origin+"/"});
  await until(()=>run("document.readyState==='complete'&&document.querySelector('.top')!==null"));
  assert.ok(await run("document.documentElement.scrollWidth<=390"),"mobile lobby must not overflow");
  assert.ok(await run("document.querySelector('.top .mode-label').getBoundingClientRect().right<=390"),"free-play status must remain visible");
  assert.equal(await run("getComputedStyle(document.querySelector('.mobile-nav')).display"),"grid");
  assert.ok(await run("Array.from(document.querySelectorAll('.mobile-nav a')).every(a=>a.getBoundingClientRect().height>=44)"));
  for(const width of [320,360,768,1024,1440]){
   await call("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:width<761});
   await pause(80);
   assert.ok(await run("document.documentElement.scrollWidth<= "+width),"lobby overflow at "+width);
   assert.ok(await run("document.querySelector('.top .mode-label').getBoundingClientRect().right<= "+width),"free-play status visible at "+width);
  }
  await run("document.querySelector('#session-pause').click()");
  assert.ok(await run("document.querySelector('[data-session-play]').inert"));
  assert.ok(await run("!window.OrbitValeSession.canPlay()"));
  assert.equal(await run("document.querySelector('[data-session-play]').getAttribute('aria-disabled')"),"true");
  await run("document.querySelector('.game-card[data-game=dice]').click()");
  assert.equal(await run("document.activeElement.id"),"session-state");
  await run("document.querySelector('#play').click()");
  assert.equal(await run("document.querySelector('#session-rounds').textContent"),"0");
  await call("Page.navigate",{url:origin+"/arcade/#slots"});
  await until(()=>run("document.title==='OrbitVale Bet | Arcade gratuito'&&!!window.OrbitValeSession&&document.querySelector('#actions button')!==null"));
  assert.ok(await run("document.querySelector('[data-session-play]').inert"));
  await run("document.querySelector('.tile[data-game=poker]').click()");
  await until(()=>run("document.querySelector('.tile[data-game=poker]').getAttribute('aria-pressed')==='true'"));
  assert.equal(await run("document.activeElement.id"),"session-state");
  const before=await run("document.querySelector('#result').textContent");
  await run("document.querySelector('#actions button').click()");
  assert.equal(await run("document.querySelector('#result').textContent"),before);
  await run("document.querySelector('#session-end').click()");
  assert.ok(await run("document.querySelector('#session-state').textContent.includes('encerrada')"));
  await call("Page.navigate",{url:origin+"/"});
  await until(()=>run("document.title==='OrbitVale Bet | Jogos gratuitos'&&!!window.OrbitValeSession&&document.querySelector('#session-state').textContent.includes('encerrada')"));
  assert.ok(await run("document.querySelector('#session-pause').disabled&&document.querySelector('#session-end').disabled"));
  assert.ok(await run("document.querySelector('[data-session-play]').inert"));
  assert.deepEqual(errors,[]);
 }finally{
  if(socket)socket.close();if(browser&&!browser.killed)browser.kill();
  await new Promise(r=>server.close(r));await pause(200);
  try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:2});}catch{}
 }
});
