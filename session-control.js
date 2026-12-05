"use strict";
(function(root){
 const KEY="orbitvale-free-play:session-v1";
 const PAUSE_MS=5*60*1000;
 function status(value,now=Date.now()){
  if(value?.ended===true)return {kind:"ended",until:0};
  if(Number.isFinite(value?.until)&&value.until>now)return {kind:"paused",until:value.until};
  return {kind:"active",until:0};
 }
 if(typeof module!=="undefined")module.exports={status,PAUSE_MS};
 if(typeof document==="undefined")return;
 let state={},last="";
 function read(){try{const value=JSON.parse(sessionStorage.getItem(KEY)||"{}");if(value&&typeof value==="object"&&!Array.isArray(value))state=value;}catch{}}
 function save(){try{sessionStorage.setItem(KEY,JSON.stringify(state));}catch{}}
 function canPlay(){return status(state).kind==="active";}
 function render(){
  const s=status(state),locked=s.kind!=="active";
  document.querySelectorAll("[data-session-play]").forEach(el=>{el.inert=locked;el.setAttribute("aria-disabled",String(locked));});
  const pause=document.getElementById("session-pause"),end=document.getElementById("session-end");
  pause.disabled=locked;end.disabled=s.kind==="ended";
  const message=s.kind==="ended"?"Sessão encerrada nesta aba. Você pode consultar o catálogo, mas não iniciar novas rodadas.":s.kind==="paused"?"Pausa ativa até "+new Date(s.until).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit",second:"2-digit"})+". Os jogos ficam indisponíveis durante a pausa.":"Sessão disponível. Faça uma pausa quando desejar.";
  if(message!==last){document.getElementById("session-state").textContent=message;last=message;}
 }
 read();
 root.OrbitValeSession={canPlay};
 document.getElementById("session-pause").addEventListener("click",()=>{
  if(!canPlay())return;state={until:Date.now()+PAUSE_MS};save();render();document.getElementById("session-state").focus();
 });
 document.getElementById("session-end").addEventListener("click",()=>{
  if(status(state).kind==="ended")return;state={ended:true};save();render();document.getElementById("session-state").focus();
 });
 root.addEventListener("pageshow",()=>{read();render();});
 setInterval(render,1000);
 render();
})(globalThis);
