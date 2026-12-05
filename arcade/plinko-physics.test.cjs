"use strict";
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('./plinko-physics.js');
test('third-party physics constructs 81 pegs and ten numbered compartments',()=>{
 const s=P.create();
 assert.equal(s.pegs.length,81);
 assert.equal(s.bounds.length,12);
 assert.equal(s.status,'ready');
 assert.equal(P.SLOTS,10);
 assert.equal(s.engine.world.bodies.length,93);
});
test('fixed-step physics lands in a real compartment for representative initial positions',()=>{
 for(let offset=-18;offset<=18;offset+=3){
  const s=P.launch(P.create(),offset);
  while(s.status==='running')P.step(s);
  assert.equal(s.status,'landed','offset '+offset);
  assert.equal(s.bin,Math.floor(s.ball.position.x/P.SPACING)+1);
  assert.ok(s.bin>=1&&s.bin<=P.SLOTS);
  assert.ok(s.ball.position.y>=P.H-34);
  assert.ok(s.steps<=P.MAX_STEPS);
  assert.ok(s.trail.length>1);
  const before=s.steps;P.step(s);assert.equal(s.steps,before);
 }
});
test('launch validation and independent experiments',()=>{
 const a=P.create(),b=P.create();
 assert.throws(()=>P.launch(a,19),RangeError);
 assert.throws(()=>P.launch(a,NaN),RangeError);
 P.launch(a,0);
 assert.throws(()=>P.launch(a,0));
 assert.equal(b.ball,null);assert.equal(b.steps,0);
 assert.equal(b.status,'ready');
});
