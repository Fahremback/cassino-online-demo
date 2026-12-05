const test=require("node:test");
const assert=require("node:assert/strict");
const {status,PAUSE_MS}=require("./session-control.js");
test("pause expires precisely at its deadline",()=>{
 const now=1000,until=now+PAUSE_MS;
 assert.deepEqual(status({until},now),{kind:"paused",until});
 assert.equal(status({until},until-1).kind,"paused");
 assert.equal(status({until},until).kind,"active");
});
test("ended state takes precedence over an expired or future pause",()=>{
 assert.equal(status({ended:true,until:999999},0).kind,"ended");
 assert.equal(status({ended:true,until:0},1000).kind,"ended");
});
test("invalid stored deadlines do not create a permanent pause",()=>{
 for(const value of [null,undefined,{}, {until:"1000"},{until:Infinity},{until:NaN}]){
  assert.equal(status(value,0).kind,"active");
 }
});
