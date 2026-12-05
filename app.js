"use strict";
const START = 1000;
const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const games = {
 dice:{title:"Dados",description:"Escolha par ou ímpar. Um dado de seis faces determina o resultado.",choices:[["even","Par"],["odd","Ímpar"]],size:6,resolve:(n,c)=>({label:String(n+1),win:(n+1)%2===(c==="even"?0:1)})},
 roulette:{title:"Roleta",description:"Escolha vermelho ou preto. O zero não pertence a nenhuma das cores.",choices:[["red","Vermelho"],["black","Preto"]],size:37,resolve:(n,c)=>({label:n===0?"0":n+" · "+(RED.has(n)?"Vermelho":"Preto"),win:n!==0&&(RED.has(n)?c==="red":c==="black")})},
 coin:{title:"Cara ou coroa",description:"Escolha um lado da moeda. Ambos têm a mesma probabilidade.",choices:[["heads","Cara"],["tails","Coroa"]],size:2,resolve:(n,c)=>({label:n===0?"Cara":"Coroa",win:n===(c==="heads"?0:1)})}
};
function uniform(size,random=()=>crypto.getRandomValues(new Uint32Array(1))[0]){
 if(!Number.isInteger(size)||size<1||size>4294967296)throw new RangeError("Tamanho inválido");
 const limit=4294967296-4294967296%size;
 let n;do{n=random();if(!Number.isInteger(n)||n<0||n>=4294967296)throw new RangeError("Amostra inválida")}while(n>=limit);
 return n%size;
}
function theoreticalOdds(key,choice){
 if(!Object.hasOwn(games,key)||!games[key].choices.some(([value])=>value===choice))throw new RangeError("Escolha inválida");
 const g=games[key];let wins=0;
 for(let n=0;n<g.size;n++)wins+=Number(g.resolve(n,choice).win);
 return {wins,total:g.size,probability:wins/g.size,expectedDelta:(2*wins-g.size)/g.size};
}
function simulate(game,choice,stake,balance,random){
 if(!Object.hasOwn(games,game)||!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(stake)||stake<1||stake>balance||stake>1000)throw new RangeError("Créditos inválidos");
 const g=games[game];if(!g.choices.some(([key])=>key===choice))throw new RangeError("Escolha inválida");
 const result=g.resolve(uniform(g.size,random),choice);
 const delta=result.win?stake:-stake;
 if(!Number.isSafeInteger(balance+delta))throw new RangeError("Limite da sessão");
 return {...result,outcome:result.label,delta,balance:balance+delta};
}
if(typeof module!=="undefined")module.exports={games,uniform,simulate,theoreticalOdds};
if(typeof document!=="undefined"){
 const $=id=>document.getElementById(id);
 const format=n=>n.toLocaleString("pt-BR");
 let balance=START,game="dice",history=[],rounds=0;
 function renderOdds(){
  const odds=theoreticalOdds(game,$("choice").value);
  const pct=n=>new Intl.NumberFormat("pt-BR",{style:"percent",maximumFractionDigits:2}).format(n);
  $("odds-text").textContent=odds.wins+" de "+odds.total+" resultados ("+pct(odds.probability)+") correspondem à escolha.";
  $("odds-expected").textContent=odds.expectedDelta===0?"Variação média teórica: zero.":"Variação média teórica: −"+pct(-odds.expectedDelta)+" dos créditos da rodada.";
 }
 function renderOutcome(label){
  const symbol=$("outcome-symbol");
  symbol.className="outcome-symbol";
  symbol.replaceChildren();
  if(!label){symbol.hidden=true;return;}
  symbol.hidden=false;
  if(game==="dice"){
   symbol.textContent=["⚀","⚁","⚂","⚃","⚄","⚅"][Number(label)-1];
   symbol.classList.add("outcome-die");
  }else if(game==="roulette"){
   const number=Number(label.split(" · ")[0]);
   symbol.textContent=String(number);
   symbol.classList.add("outcome-number",number===0?"number-zero":RED.has(number)?"number-red":"number-black");
  }else{
   symbol.textContent=label==="Cara"?"C":"K";
   symbol.classList.add("outcome-coin",label==="Cara"?"coin-heads":"coin-tails");
  }
 }
 function render(){
  $("balance").textContent=format(balance);
  $("session-rounds").textContent=format(rounds);
  $("session-net").textContent=(balance>START?"+":"")+format(balance-START);
  $("play").disabled=balance===0;
  $("stake").max=Math.min(balance,1000);
  const table=$("history");table.replaceChildren();
  if(!history.length){const tr=table.insertRow();const td=tr.insertCell();td.colSpan=3;td.textContent="Nenhuma rodada."}
  for(const row of history){const tr=table.insertRow();for(const item of [row.game,row.label,(row.delta>0?"+":"")+format(row.delta)])tr.insertCell().textContent=item;}
 }
 function selectGame(key){
  game=key;const g=games[key];$("game-title").textContent=g.title;$("description").textContent=g.description;
  $("choice").replaceChildren(...g.choices.map(([value,label])=>new Option(label,value)));
  renderOdds();
  document.querySelectorAll("[data-game]").forEach(el=>{el.classList.toggle(el.classList.contains("nav")?"active":"selected",el.dataset.game===key);el.setAttribute("aria-pressed",String(el.dataset.game===key))});
  $("error").textContent="";$("result").textContent="—";$("status").textContent="Nenhuma rodada neste jogo.";renderOutcome(null);
 }
 document.querySelectorAll("[data-game]").forEach(el=>el.addEventListener("click",()=>selectGame(el.dataset.game)));
 $("choice").addEventListener("change",renderOdds);
 $("play").addEventListener("click",()=>{
  if(globalThis.OrbitValeSession&&!globalThis.OrbitValeSession.canPlay())return;
  $("error").textContent="";
  try{const r=simulate(game,$("choice").value,$("stake").valueAsNumber,balance);balance=r.balance;rounds++;$("result").textContent=r.label;renderOutcome(r.outcome);$("status").textContent=(r.win?"+":"")+format(r.delta)+" créditos fictícios";history.unshift({...r,game:games[game].title});history=history.slice(0,30);render();}
  catch{ $("error").textContent="Informe um número inteiro entre 1 e seu saldo, limitado a 1.000."; }
 });
 $("reset").addEventListener("click",()=>{balance=START;history=[];rounds=0;$("stake").value=10;selectGame(game);render()});
 selectGame(game);render();
}
