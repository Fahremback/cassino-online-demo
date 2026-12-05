/* Physics-based Galton board, adapted from Santhosh-S14/Matter.js-Plinko-Game
 * commit 6b702158b82d5e7bc1d0050e260fc270921381e3 (MIT).
 * Original physical peg, particle and boundary construction adapted to a
 * manual single-particle experiment. Matter.js 0.19.0 (MIT) is vendored.
 * No wagers, credits, prizes, autoplay, or financial functionality.
 */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./vendor/matter.js'));
 else root.PlPhysics=factory(root.Matter);
})(globalThis,function(M){
 'use strict';
 const W=600,H=640,SLOTS=10,SPACING=60,MAX_STEPS=900,DT=1000/60;
 function create(){
  const engine=M.Engine.create({enableSleeping:false});
  engine.gravity.y=1;
  const pegs=[],bounds=[];
  function peg(x,y,r){
   const body=M.Bodies.circle(x,y,r,{isStatic:true,restitution:.5,friction:0});
   pegs.push(body);M.Composite.add(engine.world,body);
  }
  function boundary(x,y,w,h){
   const body=M.Bodies.rectangle(x,y,w,h,{isStatic:true});
   bounds.push(body);M.Composite.add(engine.world,body);
  }
  for(let row=0;row<9;row++){
   for(let col=0;col<9;col++){
    peg(SPACING*(col+1)+(row%2?-SPACING/2:0),84+row*54,5);
   }
  }
  boundary(-5,H/2,10,H);boundary(W+5,H/2,10,H);
  boundary(W/2,H+5,W,10);
  for(let i=1;i<SLOTS;i++)boundary(i*SPACING,H-48,5,96);
  return {engine,pegs,bounds,ball:null,steps:0,status:'ready',bin:null,trail:[]};
 }
 function launch(state,offset=0){
  if(state.status!=='ready')throw Error('Already started');
  if(!Number.isFinite(offset)||Math.abs(offset)>18)throw RangeError('offset');
  const body=M.Bodies.circle(W/2+offset,21,9,{restitution:.5,friction:0,density:1,frictionAir:.009});
  M.Composite.add(state.engine.world,body);
  state.ball=body;state.status='running';return state;
 }
 function step(state){
  if(state.status!=='running')return state.status;
  M.Engine.update(state.engine,DT);state.steps++;
  const {x,y}=state.ball.position;
  if(state.steps%3===0){state.trail.push({x,y});if(state.trail.length>45)state.trail.shift();}
  if(y>=H-34&&x>=0&&x<W){
   state.bin=Math.floor(x/SPACING)+1;state.status='landed';
  }else if(state.steps>=MAX_STEPS||!Number.isFinite(x)||!Number.isFinite(y)){
   state.status='stalled';
  }
  return state.status;
 }
 return Object.freeze({W,H,SLOTS,SPACING,MAX_STEPS,DT,create,launch,step});
});
