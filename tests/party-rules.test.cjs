const {test}=require('node:test');
const assert=require('node:assert/strict');
const R=require('../rules-core.js');

test('correct and close guesses each earn points; the artist earns five once',()=>{
  assert.deepEqual(R.quizScores([0,0,0,0],0,[0,10,5,10]),[5,10,5,10]);
  assert.deepEqual(R.quizScores([8,2],1,[5,10]),[13,7]);
});
test('close-only turns still reward the artist; all misses reward no one',()=>{
  assert.deepEqual(R.quizScores([0,0],0,[0,5]),[5,5]);
  assert.deepEqual(R.quizScores([5,10],0,[10,0]),[5,10]);
});
test('unsupported grading values do not introduce arbitrary points',()=>{
  assert.deepEqual(R.quizScores([0,0,0],0,[0,-5,100]),[0,0,0]);
});
test('two to ten players all draw twice and the final guess returns to the first player',()=>{
  for(const count of [2,3,5,10]){
    const seats=Array.from({length:2*count},(_,i)=>R.chainSeat(i,count));
    for(let i=0;i<count;i++)assert.equal(seats.filter(s=>s===i).length,2);
    assert.equal(R.chainSeat(2*count,count),0);
    assert.notEqual(seats.at(-1),R.chainSeat(2*count,count));
  }
});
test('Japanese chain compares kana readings and normalizes small kana and long marks',()=>{
  assert.equal(R.word('リンゴ','ja'),R.word('りんご','ja'));
  assert.equal(R.nextLetter('コーヒー','ja'),'ひ');
  assert.equal(R.nextLetter('おもちゃ','ja'),'や');
  assert.equal(R.canFollow('りんご','ごりら','ja'),true);
  assert.equal(R.canFollow('りんご','ねこ','ja'),false);
});
test('different Japanese words retain small kana and long vowels in the reveal',()=>{
  for(const [intended,guess] of [['びょういん','びよういん'],['きゃく','きやく'],['コート','こと']])assert.equal(R.chainSummary([{chainWord:intended}],{value:guess},'ja')[0].changed,true);
  assert.equal(R.chainSummary([{chainWord:'りんご'}],{value:'リンゴ'},'ja')[0].changed,false);
  assert.equal(R.nextLetter('','ja'),'');assert.equal(R.canFollow('','ねこ','ja'),true);
});
test('English chain uses the last alphabetic letter, not Japanese word rules',()=>{
  assert.equal(R.nextLetter('Ice cream','en'),'m');
  assert.equal(R.canFollow('cat','Tiger','en'),true);
  assert.equal(R.canFollow('cat','Apple','en'),false);
});
test('a word ending in n allows a disclosed restart rather than deadlocking the game',()=>{
  assert.equal(R.nextLetter('きりん','ja'),'');
  assert.equal(R.canFollow('きりん','ねこ','ja'),true);
});
test('empty, symbols-only, unreadable Japanese, and too-long words are rejected',()=>{
  for(const v of ['', ' ', '123', '林檎', 'あ'.repeat(41)])assert.equal(R.validWord(v,'ja'),false);
  assert.equal(R.validWord('りんご','ja'),true);
  assert.equal(R.validWord('Ice cream','en'),true);
  assert.equal(R.validWord('123','en'),false);
});
test('the next player’s interpretation is compared with the artist’s intended word',()=>{
  const rows=R.chainSummary([{chainWord:'りんご'},{chainWord:'とけい',receivedGuess:'とまと'},{chainWord:'いぬ',receivedGuess:'トケイ'}],{value:'ねこ'},'ja');
  assert.deepEqual(rows.map(r=>r.changed),[true,false,true]);
  assert.equal(rows[2].guess,'ねこ');
});
test('two-player contest has an actual winner and supports ties without forced self-excluding votes',()=>{
  assert.deepEqual(R.contestScores([0,0],[1]),[0,10]);
  assert.deepEqual(R.contestScores([0,0],[0,1]),[10,10]);
});
test('duplicate player names do not make another person’s word count as your own repeat',()=>{
  const history=[{player:'Alex',playerIndex:0,chainWord:'りんご'}];
  assert.equal(R.alreadyDrew(history,1,'りんご','ja'),false);
  assert.equal(R.alreadyDrew(history,0,'リンゴ','ja'),true);
});
test('contest validates selections and cannot double-count a duplicated selection',()=>{
  assert.deepEqual(R.contestScores([5,0],[1,1,-1,100]),[5,10]);
  assert.throws(()=>R.contestScores([0,0],[]));
});
test('contest representative artwork follows the winner, while legacy games keep their final image',()=>{
  assert.equal(R.artworkIndex({variant:'contest',contestWinners:[0]},3),0);
  assert.equal(R.artworkIndex({variant:'contest',contestWinners:[1,0]},3),1);
  assert.equal(R.artworkIndex({variant:'contest',contestWinners:[999,2]},3),2);
  assert.equal(R.artworkIndex(null,3),2);
});
