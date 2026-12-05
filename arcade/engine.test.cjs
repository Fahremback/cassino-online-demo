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
test('andar bahar stops on the first matching rank',()=>{const r=e.andarBahar([{rank:'A'},{rank:'K'},{rank:'A'},{rank:'A'}]);assert.equal(r.winner,'Bahar');assert.equal(r.count,2);});
test('keno draws ten unique numbers and rejects invalid choices',()=>{const r=e.keno([1,2,3],()=>0);assert.equal(new Set(r.drawn).size,10);assert.equal(r.hits,[1,2,3].filter(n=>r.drawn.includes(n)).length);assert.throws(()=>e.keno([1,1]));});
test('plinko bins and reel symbols',()=>{assert.equal(e.plinko(10,()=>1).bin,10);assert.deepEqual(e.reels(()=>0),Array(5).fill(e.symbols[0]));});
