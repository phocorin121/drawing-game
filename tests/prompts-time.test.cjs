const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const C=require('../prompt-catalog.js');
const R=require('../rules-core.js');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const party=fs.readFileSync(require('node:path').join(__dirname,'../party.js'),'utf8');

test('all 104 active real-world prompts have unique Japanese names and paired English translations',()=>{
  assert.equal(C.entries.length,104);assert.equal(new Set(C.entries.map(r=>r[0])).size,104);
  for(const [ja,en] of C.entries){assert.ok(ja&&en);assert.equal(C.translations[ja],en);assert.ok(!/ドラゴン|魔法|宇宙人|空飛ぶ|サーフィンする犬|料理をする/.test(ja));}
});
test('actual random-prompt routine uses each difficulty pool without repeats until exhaustion',()=>{
  const code=html.slice(html.indexOf('let usedByDifficulty='),html.indexOf('function updateTimeSettings'));
  let level='かんたん';const context=vm.createContext({difficultyTopics:C.byDifficulty,$:()=>({value:level}),Math:{floor:Math.floor,random:()=>0}});vm.runInContext(code,context);
  for(const key of Object.keys(C.byDifficulty)){level=key;const batch=C.byDifficulty[key].map(()=>context.randomPrompt());assert.deepEqual(batch,C.byDifficulty[key]);assert.equal(context.randomPrompt(),batch[0]);}
});
test('actual English map translates new prompts correctly and retains old saved prompt translations',()=>{
  const code=party.slice(party.indexOf('// Preserve translations for older saved prompts'),party.indexOf('function englishText'));
  const context=vm.createContext({english:{},PromptCatalog:C});vm.runInContext(code,context);
  for(const [ja,en] of C.entries)assert.equal(context.english[ja],en);
  assert.equal(context.english['ドラゴン'],'Dragon');
});
test('hard reference examples have their own illustrations instead of falling back to a flower',()=>{
  const code=html.slice(html.indexOf('function memoryVector'),html.indexOf('function makeMemoryExample'));const context=vm.createContext({});vm.runInContext(code,context);
  for(const kind of ['お城','灯台','機関車'])assert.notEqual(context.memoryVector(kind),context.memoryVector('花'));
});
test('drawing time accepts off and each offered duration and rejects corrupt preferences',()=>{
  for(const seconds of [0,30,60,90])assert.equal(R.timeSetting(seconds),seconds);
  for(const bad of [undefined,null,-1,1,999,'off','0',{},[]])assert.equal(R.timeSetting(bad),60);
});
test('actual quiz scorer plays the win sound for points, never for an all-miss turn',()=>{
  const source=fs.readFileSync(require('node:path').join(__dirname,'../party-rules.js'),'utf8').match(/score=function\(correct,close=\[\]\)\{[\s\S]*?\n\};/)[0];
  for(const [correct,close,expected] of [[[],[],[]],[[1],[],['win']],[[],[1],['win']]]){
    const sound=[];const context=vm.createContext({mode:'guess',$:()=>({classList:{contains:()=>false}}),players:['A','B'],scores:[0,0],turn:0,steps:[{}],PartyRules:R,ui:ja=>ja,tone:kind=>sound.push(kind),randomPrompt:()=>'猫',handoff:()=>{},results:()=>{}});
    vm.runInContext(source,context);context.score(correct,close);assert.deepEqual(sound,expected);
  }
});
test('older contest records with a losing cover export the winner without rewriting their stored data',()=>{
  const source=fs.readFileSync(require('node:path').join(__dirname,'../party-rules.js'),'utf8').match(/function representativeArtwork\(art\)\{[^\n]+\}/)[0];
  const context=vm.createContext({PartyRules:R});vm.runInContext(source,context);
  const old={image:'last-image',stages:[{image:'winning-image'},{image:'last-image'}],party:{variant:'contest',contestWinners:[0]}};
  assert.equal(context.representativeArtwork(old).image,'winning-image');assert.equal(old.image,'last-image');
  assert.equal(R.artworkIndex({variant:'contest',contestWinners:'broken'},2),1);
});
