"use strict";
const E=globalThis.ArcadeEngine;
const $=id=>document.getElementById(id);
const games={blackjack:['Blackjack','Aproxime-se de 21 sem ultrapassar. O ás pode valer 1 ou 11. Um ás e uma carta de valor 10 formam um blackjack natural; a banca para em 17, inclusive com ás. Nesta versão não há divisão de mãos, apostas ou seguros.'],baccarat:['Baccarat','As mãos recebem cartas segundo as regras de Punto Banco. Observe qual se aproxima mais de 9. Esta versão usa um baralho por rodada.'],andar:['Andar Bahar','As cartas são distribuídas alternadamente até encontrar o mesmo valor da carta inicial.'],keno:['Keno','Selecione de 1 a 10 números. O sorteio retira 10 números distintos entre 1 e 40.'],plinko:['Plinko','Observe a queda e as colisões simuladas por um motor de física 2D. A posição depende da trajetória; não há apostas, multiplicadores ou prêmios.'],slots:['Slots','Cinco símbolos independentes são sorteados. Observe quantos símbolos iguais aparecem consecutivamente.']};
Object.assign(games,{
 poker:['Poker de cinco cartas','Receba cinco cartas, escolha as que deseja trocar e confira a classificação da mão final. Uma troca por rodada, sem apostas.'],
 highlow:['High-Low','Compare o valor de duas cartas. O ás é o maior valor e os naipes não interferem na comparação.'],
 triple:['Dados triplos','Lance três dados independentes e observe a soma e a combinação. Há 216 resultados ordenados possíveis.']
});
let current='blackjack',shoe=[],player=[],dealer=[],active=false,picks=new Set();
function element(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
let plinkoCleanup=null;
function clear(){if(plinkoCleanup){plinkoCleanup();plinkoCleanup=null;}$('board').replaceChildren();$('actions').replaceChildren();$('result').textContent='';}
function action(label,fn,disabled=false){const b=element('button','',label);b.type='button';b.disabled=disabled;b.addEventListener('click',()=>{if(globalThis.OrbitValeSession&&!globalThis.OrbitValeSession.canPlay())return;const restore=document.activeElement===b;fn();if(restore&&!b.isConnected){const buttons=[...$('actions').querySelectorAll('button:not(:disabled)')];(buttons.find(next=>next.textContent===label)||buttons[0])?.focus({preventScroll:true});}});$('actions').append(b);return b;}
function say(s){$('result').textContent=s;}
function cardFace(el,c){
 const top=element('span','card-corner'),bottom=element('span','card-corner card-corner-bottom');
 for(const corner of [top,bottom]){
  corner.append(element('span','card-rank',c.rank),element('span','card-mini-suit',c.suit));
 }
 const center=element('b','card-suit',c.suit);
 const art=element('span','card-face');
 art.setAttribute('aria-hidden','true');art.append(top,center,bottom);el.append(art);
}
function hand(label,cs,hide=false){
 const h=element('div','hand');h.append(element('h3','',label));const row=element('div','cards');
 const suits={'♠':'espadas','♥':'copas','♦':'ouros','♣':'paus'};
 cs.forEach((c,i)=>{
  if(hide&&i===1){
   const el=element('div','card hidden');el.setAttribute('role','img');el.setAttribute('aria-label','Carta fechada');
   const back=element('span','card-back-emblem','O');back.setAttribute('aria-hidden','true');el.append(back);row.append(el);return;
  }
  const el=element('div','card'+(['♥','♦'].includes(c.suit)?' red':''));
  el.setAttribute('role','img');el.setAttribute('aria-label',c.rank+' de '+suits[c.suit]);cardFace(el,c);row.append(el);
 });
 h.append(row);$('board').append(h);
}
function blackjackNew(){const deal=E.blackjackDeal();shoe=deal.remaining;player=deal.player;dealer=deal.dealer;active=!deal.ended;blackjackRender();}
function blackjackRender(){clear();const score=E.handScore(player);hand('Sua mão · '+score,player);hand(active?'Banca':'Banca · '+E.handScore(dealer),dealer,active);if(!active){const messages={'player-bust':'Você ultrapassou 21.','dealer-bust':'A banca ultrapassou 21.','player-natural':'Blackjack natural na sua mão.','dealer-natural':'Blackjack natural da banca.','push':'Empate.','player':'Sua mão venceu.','dealer':'A banca venceu.'};say(messages[E.blackjackOutcome(player,dealer)]);}action('Nova mão',blackjackNew,active);action('Comprar carta',()=>{if(!active)return;player.push(shoe.pop());if(E.handScore(player)>=21)finish();else blackjackRender();},!active);action('Parar',finish,!active);}
function finish(){if(!active)return;while(E.handScore(player)<=21&&E.handScore(dealer)<17)dealer.push(shoe.pop());active=false;blackjackRender();}
function baccaratPlay(){clear();const r=E.baccarat();hand('Jogador · '+r.ps,r.p);hand('Banca · '+r.bs,r.b);say('Resultado: '+r.winner);action('Distribuir novamente',baccaratPlay);}
function andarPlay(){clear();const r=E.andarBahar();hand('Carta inicial',[r.joker]);hand('Andar',r.piles[0]);hand('Bahar',r.piles[1]);say(r.winner+' encontrou o valor após '+r.count+' cartas.');action('Nova distribuição',andarPlay);}
function kenoRender(result=null,focusNumber=null){clear();const grid=element('div','number-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label','Escolha de números');for(let n=1;n<=40;n++){const b=element('button','',String(n));b.type='button';b.dataset.number=String(n);b.setAttribute('aria-pressed',String(picks.has(n)));const drawn=result?.drawn.includes(n);b.setAttribute('aria-label',String(n)+(drawn?(picks.has(n)?', acerto':', sorteado'):''));if(drawn)b.classList.add(picks.has(n)?'hit':'drawn');b.addEventListener('click',()=>{const restore=document.activeElement===b;if(picks.has(n))picks.delete(n);else if(picks.size<10)picks.add(n);kenoRender(null,restore?n:null);});grid.append(b);} $('board').append(grid);action('Sortear',()=>kenoRender(E.keno([...picks])),picks.size===0);action('Limpar seleção',()=>{picks.clear();kenoRender();});const expected=(picks.size/4).toLocaleString('pt-BR');say(result?result.hits+' acertos em '+picks.size+' escolhas. Sorteio: '+result.drawn.join(', ')+'. Média teórica de acertos: '+expected+'.':picks.size+' de 10 selecionados. Cada número tem 25% de chance de ser sorteado.');if(focusNumber!==null)grid.querySelector('[data-number="'+focusNumber+'"]')?.focus({preventScroll:true});}
function plinkoRender(){
 clear();
 const P=globalThis.PlPhysics;
 const canvas=element('canvas','plinko-canvas');
 canvas.width=P.W;canvas.height=P.H;
 canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label','Tabuleiro físico com nove linhas de pinos e dez compartimentos numerados.');
 const context=canvas.getContext('2d');
 $('board').append(canvas);
 const note=element('p','plinko-note','Modelo físico de colisões · 10 compartimentos · sem prêmios.');
 $('board').append(note);
 let state=P.create(),frame=0,last=0,elapsed=0;
 const available=()=>!globalThis.OrbitValeSession||globalThis.OrbitValeSession.canPlay();
 function draw(){
  const c=context;
  c.clearRect(0,0,P.W,P.H);
  c.fillStyle='#132439';c.fillRect(0,0,P.W,P.H);
  c.fillStyle='#263b50';
  for(const p of state.pegs){
   c.beginPath();c.arc(p.position.x,p.position.y,7,0,Math.PI*2);c.fill();
   c.fillStyle='#b2c3d2';c.beginPath();c.arc(p.position.x,p.position.y,4,0,Math.PI*2);c.fill();c.fillStyle='#263b50';
  }
  for(let i=0;i<P.SLOTS;i++){
   const x=i*P.SPACING+4;
   c.fillStyle=state.bin===i+1?'#527b78':'#20344a';c.fillRect(x,P.H-95,P.SPACING-8,87);
   c.fillStyle='#edf4f8';c.textAlign='center';c.font='600 19px system-ui';c.fillText(String(i+1),x+(P.SPACING-8)/2,P.H-16);
  }
  c.strokeStyle='#8198a7';c.lineWidth=2;
  for(let i=1;i<P.SLOTS;i++){c.beginPath();c.moveTo(i*P.SPACING,P.H-96);c.lineTo(i*P.SPACING,P.H);c.stroke();}
  if(state.trail.length>1){
   c.beginPath();c.strokeStyle='#b2d8db88';c.lineWidth=2;
   state.trail.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();
  }
  const ball=state.ball?state.ball.position:{x:P.W/2,y:21};
  const gradient=c.createRadialGradient(ball.x-3,ball.y-3,1,ball.x,ball.y,10);
  gradient.addColorStop(0,'#f1f7f5');gradient.addColorStop(1,'#6c9997');
  c.fillStyle=gradient;c.beginPath();c.arc(ball.x,ball.y,9,0,Math.PI*2);c.fill();
 }
 function stop(){
  cancelAnimationFrame(frame);frame=0;
  if(state.status==='running'){state=P.create();draw();canvas.setAttribute('aria-label','Experimento interrompido.');say('Experimento interrompido.');}
  button.disabled=false;
 }
 function complete(){
  frame=0;button.disabled=false;draw();
  say(state.status==='landed'?'A peça chegou ao compartimento '+state.bin+' de '+P.SLOTS+'.':'A peça ficou presa. Não foi registrado um resultado.');
  canvas.setAttribute('aria-label',state.status==='landed'?'A peça chegou ao compartimento '+state.bin+'.':'A peça ficou presa sem alcançar um compartimento.');
 }
 function tick(now){
  if(!available()||!canvas.isConnected){stop();return;}
  if(!last)last=now;
  elapsed+=Math.min(now-last,100);last=now;
  while(elapsed>=P.DT&&state.status==='running'){P.step(state);elapsed-=P.DT;}
  draw();
  if(state.status==='running')frame=requestAnimationFrame(tick);else complete();
 }
 function launch(){
  if(state.status==='running'||!available())return;
  const random=crypto.getRandomValues(new Uint32Array(1))[0]/4294967295;
  state=P.launch(P.create(),random*36-18);
  button.disabled=true;last=0;elapsed=0;
  canvas.setAttribute('aria-label','Peça em movimento no tabuleiro de colisões.');
  say('A peça está em movimento.');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   while(state.status==='running')P.step(state);
   complete();return;
  }
  frame=requestAnimationFrame(tick);
 }
 const button=action('Soltar peça',launch);
 plinkoCleanup=()=>{cancelAnimationFrame(frame);frame=0;};
 draw();say('Solte uma peça para observar as colisões e a posição final.');
}
function slotsRender(run=false){clear();const a=run?E.reels():['♛','◆','7','♣','★'];const row=element('div','reels');for(const v of a)row.append(element('span','reel',v));$('board').append(row);action('Sortear símbolos',()=>slotsRender(true));if(run){let streak=1,max=1;for(let i=1;i<a.length;i++){streak=a[i]===a[i-1]?streak+1:1;max=Math.max(max,streak);}say('Maior sequência de símbolos iguais: '+max+'.');}else say('Cada posição é sorteada independentemente.');}
const pokerLabels={royal:'Royal flush','straight-flush':'Straight flush',four:'Quadra','full-house':'Full house',flush:'Flush',straight:'Sequência',three:'Trinca','two-pair':'Dois pares',pair:'Um par','high-card':'Carta alta'};
let pokerCards=[],pokerShoe=[],pokerPicks=new Set(),pokerDone=false,comparisonCard=null;
function pokerNew(){
 const d=E.deck();pokerCards=d.slice(0,5);pokerShoe=d.slice(5);pokerPicks.clear();pokerDone=false;pokerRender();
}
function pokerRender(){
 clear();
 if(!pokerCards.length){$('board').append(element('p','board-prompt','Distribua cinco cartas para começar.'));action('Distribuir cartas',pokerNew);return;}
 if(pokerDone){hand('Mão final',pokerCards);say('Classificação: '+pokerLabels[E.classifyPoker(pokerCards)]);action('Nova mão',pokerNew);return;}
 $('board').append(element('h3','board-prompt','Selecione as cartas que deseja trocar'));
 const row=element('div','cards poker-hand');
 const names={'♠':'espadas','♥':'copas','♦':'ouros','♣':'paus'};
 pokerCards.forEach((c,i)=>{
  const b=element('button','card poker-card'+(['♥','♦'].includes(c.suit)?' red':''));b.type='button';b.dataset.cardIndex=String(i);b.setAttribute('aria-pressed',String(pokerPicks.has(i)));b.setAttribute('aria-label',c.rank+' de '+names[c.suit]+', selecionar para troca');cardFace(b,c);b.addEventListener('click',()=>{
   if(globalThis.OrbitValeSession&&!globalThis.OrbitValeSession.canPlay())return;
   if(pokerPicks.has(i))pokerPicks.delete(i);else pokerPicks.add(i);
   b.setAttribute('aria-pressed',String(pokerPicks.has(i)));say(pokerPicks.size+' de 5 cartas selecionadas. Mão atual: '+pokerLabels[E.classifyPoker(pokerCards)]);
  });row.append(b);
 });
 $('board').append(row);
 say('Mão atual: '+pokerLabels[E.classifyPoker(pokerCards)]);
 action('Confirmar troca',()=>{const r=E.replacePoker(pokerCards,pokerShoe,[...pokerPicks]);pokerCards=r.hand;pokerShoe=r.remaining;pokerDone=true;pokerRender();});
}
function highLowNew(){
 comparisonCard=E.deck()[0];clear();hand('Carta de referência',[comparisonCard]);say('Qual será o valor da próxima carta?');
 for(const [key,label] of [['higher','Maior'],['lower','Menor'],['equal','Igual']])action(label,()=>highLowReveal(key));
}
function highLowReveal(choice){
 const next=E.deck().find(c=>c.rank!==comparisonCard.rank||c.suit!==comparisonCard.suit),actual=E.compareCards(comparisonCard,next);
 clear();hand('Carta de referência',[comparisonCard]);hand('Segunda carta',[next]);
 const labels={higher:'maior',lower:'menor',equal:'igual'};
 say('Sua previsão: '+labels[choice]+'. Resultado: '+labels[actual]+'.');action('Nova comparação',highLowNew);
}
function tripleRender(run=false){
 clear();const row=element('div','dice-triple');
 if(!run){row.append(element('p','board-prompt','Três dados, seis faces cada.'));action('Lançar dados',()=>tripleRender(true));}
 else{
  const result=E.tripleDice();for(const n of result.values){const die=element('div','triple-die',['⚀','⚁','⚂','⚃','⚄','⚅'][n-1]);die.setAttribute('role','img');die.setAttribute('aria-label','Dado: '+n);row.append(die);}
  const patterns={three:'três iguais',pair:'dois iguais',distinct:'três diferentes'};
  say('Soma: '+result.total+' · Combinação: '+patterns[result.pattern]+'.');action('Novo lançamento',()=>tripleRender(true));
 }
 $('board').append(row);
}
function choose(key,scroll=false){if(!Object.hasOwn(games,key))key='blackjack';current=key;clear();$('title').textContent=games[key][0];$('rules').textContent=games[key][1];document.querySelectorAll('[data-game]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.game===key)));if(key==='blackjack'){active=false;action('Distribuir cartas',blackjackNew);$('board').append(element('p','','Selecione Distribuir cartas para começar.'));}else if(key==='baccarat')action('Distribuir cartas',baccaratPlay);else if(key==='andar')action('Distribuir cartas',andarPlay);else if(key==='keno'){picks=new Set();kenoRender();}else if(key==='plinko')plinkoRender();else if(key==='slots')slotsRender();else if(key==='poker'){pokerCards=[];pokerPicks.clear();pokerDone=false;pokerRender();}else if(key==='highlow'){comparisonCard=null;$('board').append(element('p','board-prompt','Revele a primeira carta para começar.'));action('Revelar carta',highLowNew);}else if(key==='triple')tripleRender();if(scroll)focusTable();}
function focusTable(){
 const target=globalThis.OrbitValeSession&&!globalThis.OrbitValeSession.canPlay()?$('session-state'):$('title');
 target.scrollIntoView({block:'center'});target.focus({preventScroll:true});
}
document.querySelectorAll('[data-game]').forEach(el=>el.addEventListener('click',()=>{
 const key=el.dataset.game;
 if(key===current){if(location.hash!=='#'+key)history.replaceState(null,'','#'+key);focusTable();return;}
 location.hash=key;
}));
document.querySelector('.library-link').addEventListener('click',event=>{
 event.preventDefault();$('arcade-library-title').scrollIntoView({block:'start'});$('arcade-library-title').focus({preventScroll:true});
});
document.querySelector('.arcade-skip').addEventListener('click',event=>{event.preventDefault();focusTable();});
window.addEventListener('hashchange',()=>{
 const key=location.hash.slice(1);
 if(Object.hasOwn(games,key)){if(key!==current)choose(key,true);else focusTable();}
});
choose(location.hash.slice(1));
