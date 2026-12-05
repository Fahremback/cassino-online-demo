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
 function baccarat(shoe=deck()){const d=shoe.slice(),p=[d.shift(),d.shift()],b=[d.shift(),d.shift()];if(baccScore(p)<8&&baccScore(b)<8){let pt=null;if(baccScore(p)<=5){const c=d.shift();p.push(c);pt=c.val;}if(bankerDraws(baccScore(b),pt))b.push(d.shift());}const ps=baccScore(p),bs=baccScore(b);return {p,b,ps,bs,winner:ps>bs?'Jogador':bs>ps?'Banca':'Empate'};}
 function andarBahar(shoe=deck()){const [joker,...d]=shoe, piles=[[],[]];for(let i=0;i<d.length;i++){const side=i%2;piles[side].push(d[i]);if(d[i].rank===joker.rank)return {joker,piles,winner:side===0?'Andar':'Bahar',count:i+1};}throw new Error('No match');}
 function keno(selected,rng=randomInt){if(!Array.isArray(selected)||selected.length<1||selected.length>10||new Set(selected).size!==selected.length||selected.some(x=>!Number.isInteger(x)||x<1||x>40))throw new RangeError('Escolha de 1 a 10 números');const drawn=shuffle(Array.from({length:40},(_,i)=>i+1),rng).slice(0,10);return {drawn,hits:selected.filter(n=>drawn.includes(n)).length};}
 function plinko(rows=10,rng=randomInt){if(!Number.isInteger(rows)||rows<1||rows>16)throw new RangeError('rows');const path=Array.from({length:rows},()=>rng(2));return {path,bin:path.reduce((a,b)=>a+b,0)};}
 const symbols=['♛','◆','7','♣','★','●'];
 function reels(rng=randomInt){return Array.from({length:5},()=>symbols[rng(symbols.length)]);}
 const api={randomInt,shuffle,deck,handScore,natural,blackjackOutcome,blackjackDeal,baccScore,bankerDraws,baccarat,andarBahar,keno,plinko,reels,symbols};
 if(typeof module!=='undefined')module.exports=api;else root.ArcadeEngine=api;
})(globalThis);
