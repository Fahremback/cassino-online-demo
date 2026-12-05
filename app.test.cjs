const assert=require("node:assert/strict");const{uniform,simulate,games,theoreticalOdds}=require("./app.js");
for(const [key,g] of Object.entries(games))for(const [choice] of g.choices){let wins=0;for(let i=0;i<g.size;i++){const r=simulate(key,choice,10,100,()=>i);assert.equal(r.balance,100+r.delta);assert.ok(r.balance>=0);wins+=Number(r.win);}assert.equal(wins,key==="roulette"?18:key==="dice"?3:1);}
for(const bad of [0,-1,1.2,NaN,101,Infinity])assert.throws(()=>simulate("dice","even",bad,100,()=>0));
assert.throws(()=>simulate("dice","bogus",10,100,()=>0));assert.throws(()=>simulate("bad","even",10,100,()=>0));assert.equal(simulate("coin","tails",100,100,()=>0).balance,0);const nums=[4294967295,42];assert.equal(uniform(37,()=>nums.shift()),5);console.log("PASS: resultados exaustivos, saldos, entradas e amostragem sem viés.");
for(const bad of [-1,NaN,0.5,4294967296,Infinity])assert.throws(()=>uniform(6,()=>bad));
assert.deepEqual(theoreticalOdds("dice","even"),{wins:3,total:6,probability:0.5,expectedDelta:0});
assert.deepEqual(theoreticalOdds("coin","heads"),{wins:1,total:2,probability:0.5,expectedDelta:0});
assert.deepEqual(theoreticalOdds("roulette","red"),{wins:18,total:37,probability:18/37,expectedDelta:-1/37});
assert.throws(()=>theoreticalOdds("roulette","invalid"));
console.log("PASS: probabilidades e variações esperadas exatas.");
