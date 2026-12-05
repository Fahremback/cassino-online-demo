"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=__dirname;
const pages=["index.html","arcade/index.html"];
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
test("all twelve catalog entries reference local games and unique illustrations",()=>{
 const lobby=read("index.html"),arcade=read("arcade/index.html");
 const entries=[...lobby.matchAll(/(?:<button|<a) class="game-card[^"]*"[^>]*data-catalog-item[^>]*>/g)];
 assert.equal(entries.length,12);
 const images=[...lobby.matchAll(/<img class="(?:original|arcade)-cover-img" src="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(images.length,12);
 assert.equal(new Set(images).size,12);
 for(const file of images){
  const svg=read(file);
  assert.match(svg,/<svg\b/);
  assert.doesNotMatch(svg,/<script\b|<foreignObject\b|\bon\w+\s*=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i);
 }
 const tiles=[...arcade.matchAll(/data-game="([^"]+)"/g)].map(m=>m[1]);
 const targets=[...lobby.matchAll(/href="arcade\/#([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(targets.sort(),tiles.sort());
});
test("HTML pages have unique IDs, valid label targets, and local assets",()=>{
 for(const page of pages){
  const html=read(page);
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,page+" contains duplicate IDs");
  for(const [,id] of html.matchAll(/<label\b[^>]*\bfor="([^"]+)"/g))assert.ok(ids.includes(id),page+" missing label target "+id);
  for(const [,src] of html.matchAll(/<(?:script|img|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)){
   assert.doesNotMatch(src,/^(?:https?:|\/\/|data:)/i);
   const file=path.resolve(root,path.dirname(page),src);
   assert.ok(file.startsWith(root+path.sep));
   assert.ok(fs.statSync(file).isFile(),file);
  }
  assert.match(html,/<html lang="pt-BR">/);
  assert.match(html,/name="viewport"/);
 }
});
test("the free-play pages prohibit payment forms and outbound programmatic requests",()=>{
 for(const page of pages){
  const html=read(page);
  for(const directive of ["connect-src 'none'","object-src 'none'","base-uri 'none'","form-action 'none'","script-src 'self'"])assert.ok(html.includes(directive),page+" missing "+directive);
  assert.match(html,/name="referrer" content="no-referrer"/);
  assert.doesNotMatch(html,/<form\b|<iframe\b|<input[^>]+type="password"/i);
  assert.match(html,/data-session-play/);
  assert.match(html,/id="session-pause"/);
  assert.match(html,/id="session-end"/);
 }
});
