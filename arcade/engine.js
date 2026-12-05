/* Card rules adapted from Paidguy/casino, MIT, commit 0e2c5317d0004488ec234f20c58c1fcceba3b7a0. See LICENSE. */
"use strict";
(function(root){
 const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
 const suits=['♠','♥','♦','♣'];
 function randomInt(n){if(!Number.isSafeInteger(n)||n<1||n>2**32)throw new RangeError('range');const a=new Uint32Array(1),limit=2**32-(2**32%n);do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n;}
 function shuffle(array,rng=randomInt){const a=array.slice();for(let i=a.length-1;i>0;i--){const j=rng(i+1);if(!Number.isInteger(j)||j<0||j>i)throw new RangeError('rng');[a[i],a[j]]=[a[j],a[i]];}return a;}
 function deck(rng=randomInt){return shuffle(suits.flatMap(suit=>ranks.map((rank,i)=>({rank,suit,value:i===0?11:Math.min(i+1,10),val:i<9?i+1:0}))),rng);}
 function handScore(hand){let total=hand.reduce((s,c)=>s+c.value,0),aces=hand.filter(c=>c.rank==='A').length;while(total>21&&aces>0){total-=10;aces--;}return total;}
 function natural(hand){return hand.length===2&&handScore(hand)===21;}
 function blackjackOutcome(player,dealer){
   const p=handScore(player),d=handScore(dealer);
   if(p>21)return "player-bust";
   if(natural(player)||natural(dealer))return natural(player)&&natural(dealer)?"push":natural(player)?"player-natural":"dealer-natural";
   if(d>21)return "dealer-bust";
   return p===d?"push":p>d?"player":"dealer";
 }
 function blackjackDeal(shoe=deck()){
   const remaining=shoe.slice(),player=[],dealer=[];
   for(let i=0;i<2;i++){player.push(remaining.pop());dealer.push(remaining.pop());}
   return {remaining,player,dealer,ended:natural(player)||natural(dealer)};
 }
 function baccScore(hand){return hand.reduce((s,c)=>s+c.val,0)%10;}
 function bankerDraws(score,third){return third===null?score<=5:score<=2||(score===3&&third!==8)||(score===4&&third>=2&&third<=7)||(score===5&&third>=4&&third<=7)||(score===6&&(third===6||third===7));}
 function baccarat(shoe=deck()){const d=shoe.slice(),p=[],b=[];for(let i=0;i<2;i++){p.push(d.shift());b.push(d.shift());}if(baccScore(p)<8&&baccScore(b)<8){let pt=null;if(baccScore(p)<=5){const c=d.shift();p.push(c);pt=c.val;}if(bankerDraws(baccScore(b),pt))b.push(d.shift());}const ps=baccScore(p),bs=baccScore(b);return {p,b,ps,bs,winner:ps>bs?'Jogador':bs>ps?'Banca':'Empate'};}
 function andarBahar(shoe=deck()){const [joker,...d]=shoe, piles=[[],[]];for(let i=0;i<d.length;i++){const side=i%2;piles[side].push(d[i]);if(d[i].rank===joker.rank)return {joker,piles,winner:side===0?'Andar':'Bahar',count:i+1};}throw new Error('No match');}
 function keno(selected,rng=randomInt){if(!Array.isArray(selected)||selected.length<1||selected.length>10||new Set(selected).size!==selected.length||selected.some(x=>!Number.isInteger(x)||x<1||x>40))throw new RangeError('Escolha de 1 a 10 números');const drawn=shuffle(Array.from({length:40},(_,i)=>i+1),rng).slice(0,10);return {drawn,hits:selected.filter(n=>drawn.includes(n)).length};}
 function plinko(rows=10,rng=randomInt){if(!Number.isInteger(rows)||rows<1||rows>16)throw new RangeError('rows');const path=Array.from({length:rows},()=>rng(2));return {path,bin:path.reduce((a,b)=>a+b,0)};}
 const symbols=['♛','◆','7','♣','★','●'];
 function reels(rng=randomInt){return Array.from({length:5},()=>symbols[rng(symbols.length)]);}
 function rankValue(card){
   const index=ranks.indexOf(card?.rank);
   if(index<0||!suits.includes(card?.suit))throw new RangeError('Carta inválida');
   return index===0?14:index+1;
 }
 function classifyPoker(hand){
   if(!Array.isArray(hand)||hand.length!==5)throw new RangeError('São necessárias cinco cartas');
   const values=hand.map(rankValue).sort((a,b)=>a-b);
   if(new Set(hand.map(c=>c.rank+c.suit)).size!==5)throw new RangeError('Cartas duplicadas');
   const counts=[...new Set(values)].map(v=>values.filter(x=>x===v).length).sort((a,b)=>b-a);
   const flush=hand.every(c=>c.suit===hand[0].suit);
   const straight=new Set(values).size===5&&(values[4]-values[0]===4||values.join(',')==='2,3,4,5,14');
   if(straight&&flush)return values.join(',')==='10,11,12,13,14'?'royal':'straight-flush';
   if(counts[0]===4)return 'four';
   if(counts[0]===3&&counts[1]===2)return 'full-house';
   if(flush)return 'flush';
   if(straight)return 'straight';
   if(counts[0]===3)return 'three';
   if(counts[0]===2&&counts[1]===2)return 'two-pair';
   if(counts[0]===2)return 'pair';
   return 'high-card';
 }
 function replacePoker(hand,shoe,indices){
   classifyPoker(hand);
   if(!Array.isArray(shoe)||!Array.isArray(indices)||new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||i<0||i>4)||shoe.length<indices.length)throw new RangeError('Troca inválida');
   const all=hand.concat(shoe);all.forEach(rankValue);
   if(new Set(all.map(c=>c.rank+c.suit)).size!==all.length)throw new RangeError('Cartas duplicadas');
   const next=hand.slice(),remaining=shoe.slice();
   for(const i of indices)next[i]=remaining.pop();
   return {hand:next,remaining,classification:classifyPoker(next)};
 }
 function compareCards(first,second){
   const a=rankValue(first),b=rankValue(second);
   return b>a?'higher':b<a?'lower':'equal';
 }
 function tripleDice(rng=randomInt){
   const values=Array.from({length:3},()=>{const n=rng(6);if(!Number.isInteger(n)||n<0||n>5)throw new RangeError('Amostra inválida');return n+1;});
   return {values,total:values.reduce((a,b)=>a+b,0),pattern:['three','pair','distinct'][new Set(values).size-1]};
 }
 const api={randomInt,shuffle,deck,handScore,natural,blackjackOutcome,blackjackDeal,baccScore,bankerDraws,baccarat,andarBahar,keno,plinko,reels,symbols,classifyPoker,replacePoker,compareCards,tripleDice};
 if(typeof module!=='undefined')module.exports=api;else root.ArcadeEngine=api;
})(globalThis);
