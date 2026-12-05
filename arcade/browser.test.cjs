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
test("arcade: desktop and mobile navigation, six interactive games, no browser errors",{timeout:45000},async()=>{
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
  await until(()=>run("document.querySelectorAll('.arcade-cards a').length===6"));
  assert.equal(await run("document.title"),"OrbitVale Bet | Jogos gratuitos");
  assert.ok(await run("document.querySelector('.top').innerText.includes('GRATUITO')"));
  const links=await run("Array.from(document.querySelectorAll('.arcade-cards a'),a=>a.getAttribute('href'))");
  assert.deepEqual(links,["arcade/#blackjack","arcade/#baccarat","arcade/#andar","arcade/#keno","arcade/#plinko","arcade/#slots"]);
  assert.equal(await run("document.querySelectorAll('.arcade-cover-img').length"),3);
  await call("Page.navigate",{url:origin+"/arcade/#blackjack"});
  await until(()=>run("document.readyState==='complete'&&!!window.ArcadeEngine&&document.querySelector('#actions button')!==null"));
  assert.equal(await run("document.title"),"OrbitVale Bet | Arcade gratuito");
  assert.equal(await run("document.querySelectorAll('.tile').length"),6);
  for(const key of ["blackjack","baccarat","andar","keno","plinko","slots"]){
   await run("location.hash="+JSON.stringify(key));
   await until(()=>run("document.querySelector('[data-game="+key+"]')?.getAttribute('aria-pressed')==='true'"));
   if(key==="keno")await run("document.querySelector('.number-grid button').click()");
   await run("document.querySelector('#actions button').click()");
   if(key==="blackjack")await run("document.querySelector('#actions button:last-child').click()");
   assert.ok(await run("document.querySelector('#result').textContent.length>0"),key+" should display a result");
   assert.equal(await run("document.querySelectorAll('input[type=number],input[type=password],form').length"),0);
  }
  await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await pause(150);
  assert.ok(await run("document.documentElement.scrollWidth<=390"),"mobile must not overflow");
  await call("Page.navigate",{url:origin+"/"});
  await until(()=>run("document.readyState==='complete'&&document.querySelector('.top')!==null"));
  assert.ok(await run("document.documentElement.scrollWidth<=390"),"mobile lobby must not overflow");
  assert.ok(await run("document.querySelector('.top .mode-label').getBoundingClientRect().right<=390"),"free-play status must remain visible");
  assert.deepEqual(errors,[]);
 }finally{
  if(socket)socket.close();if(browser&&!browser.killed)browser.kill();
  await new Promise(r=>server.close(r));await pause(200);
  try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:2});}catch{}
 }
});
