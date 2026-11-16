const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const R=require('../rules-core.js');
const references=require('../contest-references.js');
const source=fs.readFileSync(require('node:path').join(__dirname,'../competition.js'),'utf8');

test('every player gets exactly one final guess in telephone matches with 2, 3, 5 and 10 people',()=>{
  for(const count of [2,3,5,10]){
    const match=R.newTelephoneMatch(Array.from({length:count},(_,i)=>'P'+i)),guessers=[];
    for(let round=0;round<count;round++){
      guessers.push(match.order.at(-1));assert.equal(R.judgeTelephoneMatch(match,10,'Cat','Cat'),true);
      assert.equal(R.nextTelephoneRound(match),round<count-1);
    }
    assert.equal(new Set(guessers).size,count);assert.deepEqual(match.scores,Array(count).fill(10));
  }
});
test('telephone grading cannot score twice or advance an unjudged round',()=>{
  const match=R.newTelephoneMatch(['A','B']);assert.equal(R.nextTelephoneRound(match),false);
  assert.equal(R.judgeTelephoneMatch(match,5,'Dog','Wolf'),true);assert.equal(R.judgeTelephoneMatch(match,10,'Dog','Dog'),false);assert.deepEqual(match.scores,[0,5]);
  R.nextTelephoneRound(match);R.judgeTelephoneMatch(match,0,'Dog','Cat');assert.deepEqual(match.scores,[0,5]);assert.equal(R.nextTelephoneRound(match),false);
});
test('telephone snapshots resume the score and next role without mutating the saved object',()=>{
  const match=R.newTelephoneMatch(['A','B','C']);R.judgeTelephoneMatch(match,10,'Apple','Apple');
  const restored=R.restoreTelephoneMatch(match);assert.ok(restored);R.nextTelephoneRound(restored);assert.equal(restored.order.at(-1),0);assert.equal(match.round,0);assert.deepEqual(restored.scores,[0,0,10]);
  for(const bad of [null,{}, {...match,order:[0,0,1]}, {...match,scores:[0]}, {...match,round:3}])assert.equal(R.restoreTelephoneMatch(bad),null);
});
test('easy references cover familiar objects and a cat face with a few recognizable details',()=>{
  assert.equal(references.easy.length,6);
  assert.equal(new Set(references.easy.map(item=>item.id)).size,6);
  for(const id of ['mug','umbrella','ice-cream','cat-face'])assert.ok(references.easy.some(item=>item.id===id));
  for(const item of references.easy){assert.ok(item.paths.length>=2&&item.paths.length<=4);assert.equal(item.title.length,2);const svg=decodeURIComponent(references.easyImage(item).split(',')[1]);assert.equal((svg.match(/<path /g)||[]).length,item.paths.length);assert.ok(!['circle','triangle','square'].includes(item.id));}
});
test('hard references are bundled JPEG photographs with source and credit metadata',()=>{
  assert.equal(references.photos.length,3);
  for(const item of references.photos){const file=require('node:path').join(__dirname,'..',item.path);const bytes=fs.readFileSync(file);assert.equal(bytes[0],255);assert.equal(bytes[1],216);assert.ok(bytes.length>10000);assert.match(item.source,/^https:\/\/commons.wikimedia.org\/wiki\//);assert.ok(item.credit);}
});
function photoLoaderFixture(){
  const calls={fetch:0,draw:[],readTypes:[]};let fail=true,mime='image/jpeg';
  class Reader{readAsDataURL(blob){calls.readTypes.push(blob.type);this.result='data:image/jpeg;base64,cGhvdG8=';this.onload();}}
  class TypedBlob{constructor(parts,options){this.type=options.type;}}
  class Picture{constructor(){this.naturalWidth=960;this.naturalHeight=640;}async decode(){}}
  const canvas={width:0,height:0,getContext:()=>({fillRect:()=>{},drawImage:(...args)=>calls.draw.push(args)}),toDataURL:()=> 'data:image/jpeg;base64,cHJlcGFyZWQ='};
  const context=vm.createContext({photoCache:new Map(),FileReader:Reader,Blob:TypedBlob,Image:Picture,document:{createElement:()=>canvas},fetch:async()=>{calls.fetch++;return {ok:!fail,blob:async()=>({type:mime})}},Promise,Error,Math});
  vm.runInContext(source.slice(source.indexOf('async function loadPhotoReference'),source.indexOf('async function prepareContestReference')),context);
  return {context,calls,succeed:()=>fail=false,octetStream:()=>mime='application/octet-stream'};
}
test('failed photo loads clear their cache and can be retried without starting a drawing timer',async()=>{
  const f=photoLoaderFixture(),item={id:'fruit',path:'local.jpg'};
  await assert.rejects(f.context.loadPhotoReference(item),/unavailable/);assert.equal(f.context.photoCache.size,0);
  f.succeed();assert.match(await f.context.loadPhotoReference(item),/^data:image\/jpeg/);assert.equal(f.calls.fetch,2);
});
test('photo loader preserves aspect ratio on a self-contained white canvas and caches successful loads',async()=>{
  const f=photoLoaderFixture();f.succeed();const item={id:'fruit',path:'local.jpg'};
  await Promise.all([f.context.loadPhotoReference(item),f.context.loadPhotoReference(item)]);assert.equal(f.calls.fetch,1);assert.deepEqual(f.calls.draw[0].slice(1),[0,100,600,400]);
  const fallback=photoLoaderFixture();fallback.succeed();fallback.octetStream();await fallback.context.loadPhotoReference(item);assert.deepEqual(fallback.calls.readTypes,['image/jpeg']);
});
test('actual challenge start guard rejects 2 players and accepts only the supported range',async()=>{
  const startCode=source.slice(source.indexOf('start=async function()'),source.indexOf('playAgain=async function()'));
  for(const count of [2,3,10,11]){
    let starts=0;const notices=[];const context=vm.createContext({referenceBusy:false,mode:'team',teamMinimumNotice:{hidden:true},$:id=>id==='count'?{value:String(count)}:{classList:{contains:()=>false}},notice:message=>notices.push(message),ui:ja=>ja,runWithContestReference:async action=>action(),competitionBase:{start:()=>starts++}});
    vm.runInContext(startCode,context);await context.start();assert.equal(starts,count>=3&&count<=10?1:0);assert.equal(notices.length,count>=3&&count<=10?0:1);
  }
});
function referenceFlowFixture(variant,level){
  const settings={classList:{contains:()=>false}},difficulty={value:level};let illustrationCalls=0;
  const context=vm.createContext({mode:'memory',activeVariant:variant,referenceBusy:false,referenceRequest:0,preparedContestReference:null,contestReferenceMeta:null,referenceLoadError:{hidden:true},ContestReferences:references,chooseReference:items=>items[0],loadPhotoReference:async()=> 'data:image/jpeg;base64,cGhvdG8=',competitionBase:{makeMemoryExample:()=>{illustrationCalls++;return 'data:image/svg+xml,normal';}},$:id=>id==='difficulty'?difficulty:settings,setReferenceBusy:value=>context.referenceBusy=value,ui:ja=>ja,notice:()=>{}});
  vm.runInContext(source.slice(source.indexOf('async function prepareContestReference'),source.indexOf('updateDifficultyHelp=function()')),context);
  return {context,illustrationCalls:()=>illustrationCalls};
}
test('reference drawing and shared-memory games prepare the same reference types before starting',async()=>{
  for(const level of ['かんたん','ふつう','むずかしい']){
    const prepared=[];
    for(const variant of ['contest','memory']){
      const f=referenceFlowFixture(variant,level);let started=false;
      await f.context.runWithContestReference(()=>{assert.ok(f.context.preparedContestReference);assert.equal(f.context.referenceBusy,true);started=true;},true);
      assert.equal(started,true);assert.equal(f.context.referenceBusy,false);
      const reference=f.context.preparedContestReference;
      assert.equal(reference.meta.type,level==='かんたん'?'simple-illustration':level==='むずかしい'?'photo':'illustration');
      assert.equal(f.context.makeMemoryExample(),reference.dataUrl);assert.equal(f.illustrationCalls(),level==='ふつう'?1:0);
      prepared.push(JSON.stringify(reference));
    }
    assert.equal(prepared[0],prepared[1]);
  }
});
test('switching the game style during a pending photo load does not start the previous game',async()=>{
  const f=referenceFlowFixture('memory','むずかしい');let ready,starts=0;
  f.context.loadPhotoReference=()=>new Promise(resolve=>{ready=resolve;});
  const pending=f.context.runWithContestReference(()=>starts++,true);
  f.context.activeVariant='contest';ready('data:image/jpeg;base64,cGhvdG8=');await pending;
  assert.equal(starts,0);assert.equal(f.context.referenceBusy,false);assert.equal(f.context.preparedContestReference,null);
});
