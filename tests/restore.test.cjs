const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../party.js'),'utf8');
const restoreSource=source.slice(source.indexOf('function restoreLastResult('),source.indexOf('const resume='));
function fixture(){const fields=Object.fromEntries(['count','duration','difficulty'].map(k=>[k,{value:k==='difficulty'?'ふつう':''}]));const inputs=[{value:''},{value:''}],radio={checked:false};fields.names={querySelectorAll:()=>inputs};const context=vm.createContext({Object,Array,Error,difficultyTopics:{かんたん:[],ふつう:[],むずかしい:[]},$:key=>fields[key],names:()=>{},updateTeamRole:()=>{},updateTimeSettings:()=>{},updateDifficultyHelp:()=>{},document:{querySelector:selector=>{radio.selector=selector;return radio}}});vm.runInContext(restoreSource,context);return {context,fields,inputs,radio,restore:data=>context.restoreLastResult(data)}}
const saved={mode:'telephone',players:['Alex','Sam'],scores:[0,0],steps:[{type:'drawing',player:'Alex',value:'image'}],prompt:'猫',seconds:0,difficulty:'むずかしい',memoryExampleUrl:''};
test('saved telephone prompt and no-timer setting are restored together',()=>{const f=fixture();f.restore(saved);assert.equal(f.context.prompt,'猫');assert.equal(f.context.seconds,0);assert.equal(f.fields.difficulty.value,'むずかしい');assert.equal(f.radio.selector,'input[name=timeMode][value="off"]');assert.deepEqual(f.inputs.map(x=>x.value),['Alex','Sam'])});
test('saved 90-second drawing timer stays 90 seconds on replay',()=>{const f=fixture();f.restore({...saved,seconds:90});assert.equal(f.context.seconds,90);assert.equal(f.fields.duration.value,90);assert.equal(f.radio.checked,true)});
test('v17 results without new fields still load with safe defaults',()=>{const f=fixture();f.restore({mode:'memory',players:['A','B'],scores:[0,0],steps:[]});assert.equal(f.context.prompt,'');assert.equal(f.context.seconds,60);assert.equal(f.context.memoryExampleUrl,'')});
test('invalid player counts and unsupported game IDs are rejected',()=>{for(const bad of [{...saved,players:[]},{...saved,players:Array(11).fill('A')},{...saved,mode:'unknown'}])assert.throws(()=>fixture().restore(bad),/Invalid saved result/)});
test('saving a result includes the prompt and replay settings',()=>{const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');const expression=html.match(/safeStore\('drawGuessLastResult',(JSON\.stringify\([\s\S]*?\))\)\}async function shareResult/)[1];const ctx=vm.createContext({...saved,$:()=>({value:'むずかしい'})});const result=JSON.parse(vm.runInContext(expression,ctx));assert.equal(result.prompt,'猫');assert.equal(result.seconds,0);assert.equal(result.difficulty,'むずかしい')});

test('the last-result snapshot includes variant and winner metadata when available',()=>{
  const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');const expression=html.match(/safeStore\('drawGuessLastResult',(JSON\.stringify\([\s\S]*?\))\)\}async function shareResult/)[1];
  const ctx=vm.createContext({...saved,$:()=>({value:'ふつう'}),partyResultMetadata:()=>({variant:'contest',contestWinners:[1],contestJudged:true})});
  const result=JSON.parse(vm.runInContext(expression,ctx));assert.deepEqual(result.party,{variant:'contest',contestWinners:[1],contestJudged:true});
});
