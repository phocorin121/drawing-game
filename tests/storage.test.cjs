const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../party.js'),'utf8');
const queueSource=source.slice(source.indexOf('let artworkQueue='),source.indexOf('const bar='));
function fixture(seed=[]){
  const data=new Map([['drawGuessMuseumV1',JSON.stringify(seed)]]),messages=[];
  let fail=false;
  const context=vm.createContext({PartyRules:require('../rules-core.js'),locale:'en',players:['Original artist'],memoryExampleUrl:'reference',MUSEUM_KEY:'drawGuessMuseumV1',crypto:{randomUUID:()=>String(Math.random())},Date,Math,JSON,Promise,Array,Error,
    ui:(ja,en)=>en,notice:(...args)=>messages.push(args),compressArtworkImage:async x=>x,
    $:()=>({classList:{contains:()=>true}}),openMuseum:()=>{},
    localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('QuotaExceededError');data.set(k,v)}}});
  vm.runInContext(queueSource,context);
  return {context,data,messages,fail:()=>fail=true,save:(game='relay',history=[{type:'drawing',player:'Original artist',value:'image'}])=>context.queueArtwork(game,history),read:()=>JSON.parse(data.get('drawGuessMuseumV1'))};
}
test('v17 records and all records above the old 20-item cap survive',async()=>{const old=Array.from({length:25},(_,i)=>({id:String(i),game:'relay',players:['Old artist'],stages:[{player:'Old artist',image:'old'}],image:'old'}));const f=fixture(old);assert.equal(await f.save(),true);assert.equal(f.read().length,26);assert.deepEqual(f.read().slice(1),old)});
test('quota failure leaves the exact existing museum untouched and reports failure',async()=>{const f=fixture([{id:'keep'}]),before=f.data.get('drawGuessMuseumV1');f.fail();assert.equal(await f.save(),false);assert.equal(f.data.get('drawGuessMuseumV1'),before);assert.equal(f.messages.at(-1)[1],true)});
test('concurrent saves are serialized without lost updates',async()=>{const f=fixture();await Promise.all([f.save(),f.save(),f.save()]);assert.equal(f.read().length,3)});
test('pending save snapshots players and drawing history before replay',async()=>{const f=fixture(),history=[{type:'drawing',player:'Original artist',value:'first'}];const pending=f.save('memory',history);f.context.players=['Next game'];history[0].value='changed';f.context.memoryExampleUrl='next reference';await pending;assert.deepEqual(f.read()[0].players,['Original artist']);assert.equal(f.read()[0].stages[0].image,'first');assert.equal(f.read()[0].example,'reference')});
test('invalid existing JSON is never replaced with a fresh empty museum',async()=>{const f=fixture();f.data.set('drawGuessMuseumV1','invalid');assert.equal(await f.save(),false);assert.equal(f.data.get('drawGuessMuseumV1'),'invalid')});
test('empty histories do not create gallery entries',async()=>{const f=fixture();assert.equal(await f.save('relay',[]),false);assert.equal(f.read().length,0)});
test('restoring a result does not duplicate an artwork',async()=>{const f=fixture([{id:'keep'}]);vm.runInContext('skipArtworkSave=true',f.context);await f.save();assert.equal(f.read().length,1)});
test('actual v17 museum delete handler removes only the selected record',async()=>{const f=fixture([{id:'keep'},{id:'delete-test'}]);const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');const handler=html.match(/del\.onclick=(.+?);card\.append/)[1];let refreshes=0;Object.assign(f.context,{a:{id:'delete-test'},getMuseum:f.read,openMuseum:()=>refreshes++,confirmAction:(_message,confirmed)=>confirmed()});const remove=vm.runInContext(handler,f.context);await remove();assert.deepEqual(f.read(),[{id:'keep'}]);assert.equal(refreshes,1)});
test('telephone museum records keep the original prompt and final answer',async()=>{const f=fixture();f.context.prompt='猫';const history=[{type:'drawing',player:'A',value:'picture'},{type:'text',player:'B',value:'cat',role:'final-guess'}];await f.save('telephone',history);assert.equal(f.read()[0].telephone.prompt,'猫');assert.equal(f.read()[0].telephone.answer.value,'cat');assert.equal(f.read()[0].stages.length,1)});

test('new game metadata is snapshotted before replay mutates winner and chain data',async()=>{
  const f=fixture([{id:'v17'}]);const meta={variant:'word-chain',language:'ja',chainWords:[{chainWord:'りんご',receivedGuess:''}],chainFinal:{value:'とまと'},contestWinners:[1]};
  f.context.partyResultMetadata=()=>meta;
  const pending=f.save();meta.chainWords[0].chainWord='next game';meta.chainFinal.value='next answer';meta.contestWinners.push(0);
  await pending;assert.equal(f.read()[0].party.chainWords[0].chainWord,'りんご');assert.equal(f.read()[0].party.chainFinal.value,'とまと');assert.deepEqual(f.read()[0].party.contestWinners,[1]);assert.equal(f.read()[1].id,'v17');
});
test('museum cover is the winning artwork and keeps every other player’s stage',async()=>{
  const f=fixture();f.context.partyResultMetadata=()=>({variant:'contest',contestWinners:[0]});
  await f.save('memory',[{type:'drawing',player:'A',value:'winner-image'},{type:'drawing',player:'B',value:'last-image'}]);
  assert.equal(f.read()[0].image,'winner-image');assert.equal(f.read()[0].stages[1].image,'last-image');
});
