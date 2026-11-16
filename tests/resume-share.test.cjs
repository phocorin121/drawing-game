const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const R=require('../rules-core.js');
const source=fs.readFileSync(require('node:path').join(__dirname,'../competition.js'),'utf8');
test('restored telephone matches return to live judging and reach the final ranking',()=>{
  for(const count of [2,3,5,10]){
    const match=R.newTelephoneMatch(Array.from({length:count},(_,i)=>'P'+i));R.judgeTelephoneMatch(match,10,'Cat','Cat');
    let judging=0,results=0;
    const context=vm.createContext({mode:'telephone',telephoneMatch:R.restoreTelephoneMatch(match),viewingSavedRules:true,PartyRules:R,$:()=>({classList:{contains:()=>false},querySelector:()=>({}),prepend:()=>{}}),resetDrawing:()=>{},randomPrompt:()=> 'Dog',handoff:()=>{},openTelephoneJudging:()=>judging++,competitionBase:{results:()=>results++},phoneNextButton:{},originalReplayControl:{},ruleNode:()=>({}),telephoneScoreboard:()=>{},ui:ja=>ja,isContest:()=>false,contestReferenceMeta:null});
    vm.runInContext(source.slice(source.indexOf('function nextTelephoneRound()'),source.indexOf('function telephoneScoreboard')),context);
    vm.runInContext(source.slice(source.indexOf('results=function()'),source.indexOf('handoff=function()')),context);
    for(let round=1;round<count;round++){
      context.nextTelephoneRound();assert.equal(context.viewingSavedRules,false);context.results();assert.equal(judging,round);
      assert.equal(R.judgeTelephoneMatch(context.telephoneMatch,5,'Dog','Wolf'),true);context.results();
      // Reloading between every round must not turn later rounds into read-only results.
      context.telephoneMatch=R.restoreTelephoneMatch(context.telephoneMatch);context.viewingSavedRules=true;
    }
    assert.equal(context.telephoneMatch.round,count-1);assert.equal(context.telephoneMatch.history.length,count);assert.equal(results,count-1);
  }
});
test('an unjudged snapshot saved by the previous bug can still be graded after restoring',()=>{
  let judged=0;
  const context=vm.createContext({mode:'telephone',telephoneMatch:{judged:false},viewingSavedRules:true,openTelephoneJudging:()=>judged++,competitionBase:{results:()=>assert.fail('Must not skip grading')}});
  vm.runInContext(source.slice(source.indexOf('results=function()'),source.indexOf('handoff=function()')),context);context.results();assert.equal(judged,1);
});
test('actual share text localizes quiz scores in English and Japanese',()=>{
  for(const locale of ['en','ja']){
    const context=vm.createContext({mode:'guess',players:['Alex','Sam'],scores:[15,10],ui:(ja,en)=>locale==='ja'?ja:en,competitionBase:{partyShareLines:()=>null}});
    vm.runInContext(source.slice(source.indexOf('partyShareLines=function()'),source.indexOf('const teamCard=')),context);
    assert.deepEqual(Array.from(context.partyShareLines()),locale==='ja'?['Alex: 15点','Sam: 10点']:['Alex: 15 pts','Sam: 10 pts']);
  }
});
