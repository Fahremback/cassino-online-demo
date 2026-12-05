const test=require('node:test');const assert=require('node:assert/strict');const e=require('./engine.js');
test('deck has 52 distinct cards; shuffle preserves all cards',()=>{const d=e.deck(()=>0);assert.equal(d.length,52);assert.equal(new Set(d.map(c=>c.rank+c.suit)).size,52);});
test('blackjack ace is counted as one when necessary',()=>{assert.equal(e.handScore([{rank:'A',value:11},{rank:'A',value:11},{rank:'9',value:9}]),21);});
test('blackjack natural beats non-natural 21 and two naturals tie',()=>{
 const c=(rank,value)=>({rank,value});
 const natural=[c('A',11),c('K',10)],ordinary=[c('7',7),c('8',8),c('6',6)];
 assert.equal(e.blackjackOutcome(natural,ordinary),'player-natural');
 assert.equal(e.blackjackOutcome(ordinary,natural),'dealer-natural');
 assert.equal(e.blackjackOutcome(natural,natural),'push');
 assert.equal(e.blackjackOutcome([c('K',10),c('Q',10),c('2',2)],natural),'player-bust');
 assert.equal(e.blackjackOutcome([c('K',10),c('9',9)],[c('K',10),c('Q',10),c('3',3)]),'dealer-bust');
});
test('blackjack alternating deal ends immediately on a natural',()=>{
 const r=e.blackjackDeal([{rank:'4',value:4},{rank:'5',value:5},{rank:'9',value:9},{rank:'K',value:10},{rank:'8',value:8},{rank:'A',value:11}]);
 assert.equal(r.remaining.length,2);
 assert.equal(e.handScore(r.player),21);
 assert.equal(e.handScore(r.dealer),17);
 assert.equal(r.ended,true);
});
test('baccarat third-card tableau and natural stop',()=>{assert.equal(e.bankerDraws(3,8),false);assert.equal(e.bankerDraws(3,7),true);assert.equal(e.bankerDraws(6,null),false);assert.equal(e.bankerDraws(6,7),true);const r=e.baccarat([{val:4},{val:4},{val:4},{val:3},{val:9}]);assert.equal(r.p.length,2);assert.equal(r.b.length,2);assert.equal(r.winner,'Jogador');});
test('baccarat alternates initial cards and follows the third-card rule',()=>{
 const shoe=[1,2,3,1,8,5].map(val=>({val}));
 const r=e.baccarat(shoe);
 assert.deepEqual(r.p.map(c=>c.val),[1,3,8]);
 assert.deepEqual(r.b.map(c=>c.val),[2,1]);
 assert.equal(r.winner,'Banca');
 assert.equal(shoe.length,6);
});
test('andar bahar stops on the first matching rank',()=>{const r=e.andarBahar([{rank:'A'},{rank:'K'},{rank:'A'},{rank:'A'}]);assert.equal(r.winner,'Bahar');assert.equal(r.count,2);});
test('keno draws ten unique numbers and rejects invalid choices',()=>{const r=e.keno([1,2,3],()=>0);assert.equal(new Set(r.drawn).size,10);assert.equal(r.hits,[1,2,3].filter(n=>r.drawn.includes(n)).length);assert.throws(()=>e.keno([1,1]));});
test('plinko bins and reel symbols',()=>{assert.equal(e.plinko(10,()=>1).bin,10);assert.deepEqual(e.reels(()=>0),Array(5).fill(e.symbols[0]));});
test('five-card poker recognizes all ten hand classes, including ace-low straight',()=>{
 const c=(r,s='♠')=>({rank:r,suit:s});
 const hand=(...cards)=>cards;
 const fixtures=[
  ['royal',hand(c('A'),c('K'),c('Q'),c('J'),c('10'))],
  ['straight-flush',hand(c('A'),c('2'),c('3'),c('4'),c('5'))],
  ['four',hand(c('A'),c('A','♥'),c('A','♦'),c('A','♣'),c('2'))],
  ['full-house',hand(c('3'),c('3','♥'),c('3','♦'),c('2'),c('2','♣'))],
  ['flush',hand(c('A'),c('3'),c('6'),c('8'),c('K'))],
  ['straight',hand(c('A'),c('2','♥'),c('3'),c('4'),c('5'))],
  ['three',hand(c('3'),c('3','♥'),c('3','♦'),c('2'),c('K'))],
  ['two-pair',hand(c('3'),c('3','♥'),c('2','♦'),c('2'),c('K'))],
  ['pair',hand(c('3'),c('3','♥'),c('6'),c('2'),c('K'))],
  ['high-card',hand(c('A'),c('3','♥'),c('6'),c('8'),c('K'))]
 ];
 for(const [kind,cards] of fixtures)assert.equal(e.classifyPoker(cards),kind);
 assert.throws(()=>e.classifyPoker(Array(5).fill(c('A'))));
});
test('poker replacement preserves kept cards and the original deck',()=>{
 const d=e.deck(()=>0), hand=d.slice(0,5), shoe=d.slice(5);
 const r=e.replacePoker(hand,shoe,[0,3]);
 assert.equal(r.remaining.length,45);assert.deepEqual(r.hand[1],hand[1]);assert.deepEqual(r.hand[4],hand[4]);
 assert.equal(new Set(r.hand.concat(r.remaining).map(c=>c.rank+c.suit)).size,50);
 assert.equal(shoe.length,47);assert.throws(()=>e.replacePoker(hand,shoe,[2,2]));
});
test('high-low compares aces high and equal ranks independent of suit',()=>{
 const c=(rank,suit='♠')=>({rank,suit});
 assert.equal(e.compareCards(c('K'),c('A')),'higher');
 assert.equal(e.compareCards(c('A'),c('2')),'lower');
 assert.equal(e.compareCards(c('Q'),c('Q','♥')),'equal');
 assert.throws(()=>e.compareCards(c('X'),c('A')));
});
test('three dice cover all 216 ordered outcomes and classify patterns',()=>{
 const counts={three:0,pair:0,distinct:0},sums=Array(19).fill(0);
 for(let a=0;a<6;a++)for(let b=0;b<6;b++)for(let c=0;c<6;c++){
  const n=[a,b,c],r=e.tripleDice(()=>n.shift());counts[r.pattern]++;sums[r.total]++;
 }
 assert.deepEqual(counts,{three:6,pair:90,distinct:120});
 assert.equal(sums[3],1);assert.equal(sums[18],1);assert.equal(sums[10],27);assert.equal(sums[11],27);
 assert.throws(()=>e.tripleDice(()=>6));
});
