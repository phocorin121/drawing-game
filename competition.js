/* Fair telephone scoring and reference difficulty, layered onto the existing v17 flows. */
'use strict';
const competitionBase={start,playAgain,show,handoff,results,openCanvas,makeMemoryExample,updateDifficultyHelp,partyResultMetadata,restoreLastResult,openArt,partyShareLines};
let telephoneMatch=null, preparedContestReference=null, contestReferenceMeta=null;
let referenceRequest=0, referenceBusy=false;
const photoCache=new Map(), lastReferenceByLevel=new Map();
$('memoryExample').alt=ui('全員で記憶するお手本','Reference for everyone to memorize');
const startControl=$('settings').querySelector('button[onclick="start()"]');
const referenceLoadError=ruleNode('p',undefined,'rule-error');referenceLoadError.id='referenceLoadError';referenceLoadError.hidden=true;referenceLoadError.setAttribute('role','alert');startControl.before(referenceLoadError);
const teamMinimumNotice=ruleNode('p',ui('3〜10人専用です。描く人が2人以上、回答者が1人必要です。','For 3–10 players: at least two artists and one guesser.'),'team-minimum-notice');teamMinimumNotice.id='teamMinimumNotice';teamMinimumNotice.hidden=true;$('modeDescription').after(teamMinimumNotice);
const phoneMatchHelp=ruleNode('p',undefined,'time-choice-summary');phoneMatchHelp.id='telephoneMatchHelp';phoneMatchHelp.hidden=true;$('modeDescription').after(phoneMatchHelp);
function telephoneSetupHelp(){
  phoneMatchHelp.hidden=mode!=='telephone';teamMinimumNotice.hidden=mode!=='team';
  if(mode==='telephone')phoneMatchHelp.textContent=ui('全員が1回ずつ回答したら最終ランキング。','Everyone guesses once, then see the final ranking. ')+$('count').value+ui('人なら',' players = ')+$('count').value+ui('問です。正解10点・惜しい5点。',' rounds. Correct: 10 points. Close: 5.');
}
function competitionModeDescription(){
  if(mode==='telephone')$('modeDescription').textContent=ui('最後の人が全員の絵を見て回答し、正解10点・惜しい5点。役割を交代し、全員が1回回答したら合計点で勝負します。','The final guesser uses all drawings. Correct earns 10, close earns 5. Rotate roles until everyone has guessed once, then compare total scores.');
  if(mode==='memory')$('modeDescription').textContent=(isContest()?ui('全員が同じお手本を見ながら1枚ずつ描きます。最も似た作品をみんなで選び10点。','Everyone draws while looking at the same reference. Pick the closest match for 10 points. '):ui('全員で一度だけ10秒見て覚え、お手本を隠したあと順番に記憶だけで描きます。最後に見比べる、得点なしの遊び方です。','Everyone studies one reference together for 10 seconds. Hide it, then take turns drawing from memory. Compare at the end; no points. '))+ui('どちらの遊び方も、簡単は身近なものや猫の顔のシンプルな絵、普通はカラフルなイラスト、難しいは実写です。','Both ways to play use simple drawings of familiar objects and a cat face on Easy, colorful illustrations on Normal, and real photos on Hard.');
  if(mode==='relay')$('modeDescription').textContent=isChain()?ui('同じ人が前の絵の答えを文字で入力し、次の言葉を新しい絵にします。最後に絵と言葉を公開して、どこで変わったか楽しみます。','The same player names the previous picture, then draws the next word on a fresh canvas. Reveal the pictures and words at the end to find what changed.'):ui('全員で1枚の絵に順番に描き足します。前の人の線は消さず、完成作品を楽しむ得点なしの遊び方です。','Take turns adding to one shared canvas. Earlier strokes stay. Enjoy the finished work together; no points.');
}
$('count').addEventListener('change',telephoneSetupHelp);
function setReferenceBusy(value){referenceBusy=value;startControl.disabled=value;startControl.textContent=value?ui('お手本を準備中…','Preparing the reference…'):ui('ゲーム開始！','Let’s play!');originalReplayControl.disabled=value;originalReplayControl.textContent=value?ui('お手本を準備中…','Preparing the reference…'):ui('もう一度遊ぶ','Play again');}
function chooseReference(items,level){const other=items.filter(item=>item.id!==lastReferenceByLevel.get(level));const pool=other.length?other:items;const item=pool[Math.floor(Math.random()*pool.length)];lastReferenceByLevel.set(level,item.id);return item;}
async function loadPhotoReference(item){
  if(photoCache.has(item.id))return photoCache.get(item.id);
  const pending=(async()=>{
    const response=await fetch(item.path);if(!response.ok)throw Error('Reference unavailable');
    const received=await response.blob();
    const blob=received.type?.startsWith('image/')?received:new Blob([received],{type:'image/jpeg'});
    const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Reference unreadable'));reader.readAsDataURL(blob);});
    const img=new Image();img.src=data;await img.decode();if(!img.naturalWidth||!img.naturalHeight)throw Error('Invalid reference');
    const picture=document.createElement('canvas');picture.width=picture.height=600;const context=picture.getContext('2d');context.fillStyle='#fff';context.fillRect(0,0,600,600);
    const scale=Math.min(600/img.naturalWidth,600/img.naturalHeight),width=img.naturalWidth*scale,height=img.naturalHeight*scale;
    context.drawImage(img,(600-width)/2,(600-height)/2,width,height);return picture.toDataURL('image/jpeg',.88);
  })();
  photoCache.set(item.id,pending);pending.catch(()=>photoCache.delete(item.id));return pending;
}
async function prepareContestReference(level){
  if(level==='かんたん'){const item=chooseReference(ContestReferences.easy,level);return {dataUrl:ContestReferences.easyImage(item),meta:{id:item.id,type:'simple-illustration',difficulty:level,title:item.title}};}
  if(level==='むずかしい'){const item=chooseReference(ContestReferences.photos,level);return {dataUrl:await loadPhotoReference(item),meta:{id:item.id,type:'photo',difficulty:level,title:item.title,credit:item.credit,source:item.source,license:item.license}};}
  return {dataUrl:competitionBase.makeMemoryExample(),meta:{type:'illustration',difficulty:level,title:ui('イラストのお手本','Illustrated reference')}};
}
function referenceDescription(meta){return meta?.type==='simple-illustration'?ui('簡単：身近なものと猫の顔','Easy: familiar objects and a cat face'):meta?.type==='single-path'?ui('簡単：一筆で描ける形','Easy: a single-line shape'):meta?.type==='photo'?ui('難しい：実写のお手本','Hard: a real photograph'):ui('普通：イラストのお手本','Normal: an illustrated reference');}
async function runWithContestReference(action,needsSettings){
  if(referenceBusy)return;
  if(mode!=='memory'){preparedContestReference=null;contestReferenceMeta=null;action();return;}
  const token=++referenceRequest,level=$('difficulty').value,variant=activeVariant;referenceLoadError.hidden=true;setReferenceBusy(true);
  try{
    const prepared=await prepareContestReference(level);
    if(token!==referenceRequest||mode!=='memory'||activeVariant!==variant||$('difficulty').value!==level||(needsSettings&&$('settings').classList.contains('hide')))return;
    preparedContestReference=prepared;contestReferenceMeta=prepared.meta;action();
  }catch{
    if(token===referenceRequest){referenceLoadError.textContent=needsSettings?ui('実写のお手本を準備できませんでした。もう一度「ゲーム開始」を押してください。','The photo could not load. Press Let’s play! to try again.'):ui('実写のお手本を準備できませんでした。「もう一度遊ぶ」で再試行できます。','The photo could not load. Press Play again to retry.');referenceLoadError.hidden=false;notice(referenceLoadError.textContent,true);}
  }finally{if(token===referenceRequest)setReferenceBusy(false);}
}
makeMemoryExample=function(){return mode==='memory'&&preparedContestReference?preparedContestReference.dataUrl:competitionBase.makeMemoryExample();};
updateDifficultyHelp=function(){
  if(mode==='memory'){$('difficultyHelp').textContent=$('difficulty').value==='かんたん'?ui('簡単：マグカップ・傘・アイスクリーム・猫の顔など。輪郭に少し特徴を足して描こう。一筆でなくてOK。','Easy: mugs, umbrellas, ice cream, cat faces and more. Draw the outline and a few details. More than one stroke is welcome.'):$('difficulty').value==='むずかしい'?ui('難しい：実在するものの写真がお手本です。','Hard: the reference is a photograph of a real object.'):ui('普通：今までのカラフルなイラストがお手本です。','Normal: the reference is a familiar colorful illustration.');return;}
  competitionBase.updateDifficultyHelp();
};
const previousCompetitionSetup=setup;
setup=function(game){previousCompetitionSetup(game);referenceLoadError.hidden=true;telephoneSetupHelp();competitionModeDescription();updateDifficultyHelp();};
const previousVariantChanged=variantSelect.onchange;
variantSelect.onchange=function(){previousVariantChanged();referenceLoadError.hidden=true;competitionModeDescription();updateDifficultyHelp();};
function initializeTelephoneMatch(){telephoneMatch=PartyRules.newTelephoneMatch(players);scores=[...telephoneMatch.scores];handoff();}
start=async function(){
  if($('settings').classList.contains('hide')||referenceBusy)return;
  if(mode==='team'&&(Number($('count').value)<3||Number($('count').value)>10)){teamMinimumNotice.hidden=false;notice(ui('チームチャレンジは3〜10人専用です。','Team Challenge needs 3–10 players.'),true);return;}
  await runWithContestReference(()=>{telephoneMatch=null;competitionBase.start();if(mode==='telephone'&&!$('handoff').classList.contains('hide'))initializeTelephoneMatch();},true);
};
playAgain=async function(){
  if(referenceBusy)return;
  await runWithContestReference(()=>{
    if(mode==='telephone'&&telephoneMatch){players=[...telephoneMatch.roster];$('count').value=String(players.length);names();$('names').querySelectorAll('input').forEach((input,i)=>input.value=players[i]);updateTeamRole();}
    telephoneMatch=null;competitionBase.playAgain();if(mode==='telephone')initializeTelephoneMatch();
  },false);
};
const referenceCredit=ruleNode('div',undefined,'reference-credit');referenceCredit.hidden=true;referenceCard.append(referenceCredit);
function appendReferenceCredit(area,meta,includeType=true){
  if(!meta)return;
  if(includeType)area.append(ruleNode('p',referenceDescription(meta)));
  if(meta.type==='photo'&&meta.credit){const text=ruleNode('small',ui('写真：','Photo: ')+meta.credit+' · ');area.append(text);
    if(typeof meta.source==='string'&&meta.source.startsWith('https://commons.wikimedia.org/wiki/')){const link=ruleNode('a',ui('出典','Source'));link.href=meta.source;link.target='_blank';link.rel='noopener noreferrer';text.append(link);}}
}
openCanvas=function(){
  competitionBase.openCanvas();
  if(isContest()&&contestReferenceMeta&&!$('draw').classList.contains('hide')){
    referenceLabel.textContent=referenceDescription(contestReferenceMeta);referenceHelp.textContent=contestReferenceMeta.type==='simple-illustration'?ui('輪郭と少しの特徴を描いてみよう。何度描き直してもOK。','Try the outline and a few details. Redraw as often as you like.'):contestReferenceMeta.type==='single-path'?ui('お手本は一続きの線です。一筆で描いても、描き直してもOK。','The reference is one continuous line. Try one stroke, or redraw as needed.'):ui('全員同じお手本です。大きく見ながら描いてOK。','Everyone gets this same reference. Enlarge it while drawing.');
    referenceCredit.replaceChildren();if(contestReferenceMeta.type==='photo')appendReferenceCredit(referenceCredit,contestReferenceMeta,false);referenceCredit.hidden=contestReferenceMeta.type!=='photo';
  }
};
const phoneJudge=ruleScreen('telephoneJudge');customScreens.push('telephoneJudge');
const phoneJudgeContents=ruleNode('div');const phoneJudgeButtons=ruleNode('div',undefined,'phone-judge-buttons');
for(const [points,text] of [[10,ui('正解！ 10点','Correct! 10 points')],[5,ui('惜しい！ 5点','Close! 5 points')],[0,ui('不正解 0点','Miss · 0 points')]])phoneJudgeButtons.append(ruleButton(text,()=>judgeTelephone(points)));
phoneJudge.append(ruleNode('h2',ui('回答をみんなで判定しよう','Judge the final guess together')),ruleNode('p',ui('文字の完全一致だけで決めず、同じ意味の答えも正解にしてね。回答者だけに得点が入ります。','Accept answers with the same meaning, not just exact spelling. The final guesser earns the points.')),phoneJudgeContents,phoneJudgeButtons);
function openTelephoneJudging(){
  show('telephoneJudge');phoneJudgeContents.replaceChildren();const answer=finalTelephoneGuess(steps);
  phoneJudgeContents.append(telephoneComparison(prompt,answer?.value,answer?.player));
  for(const step of drawingsNow())phoneJudgeContents.append(framedImage(step.value));
}
function judgeTelephone(points){
  if(mode!=='telephone'||!telephoneMatch||$('telephoneJudge').classList.contains('hide'))return;
  if(!PartyRules.judgeTelephoneMatch(telephoneMatch,points,prompt,finalTelephoneGuess(steps)?.value||''))return;
  scores=telephoneMatch.order.map(i=>telephoneMatch.scores[i]);if(points>0){tone('win');celebrate();}results();
}
const phoneNextButton=ruleButton('',nextTelephoneRound);phoneNextButton.id='telephoneNextRound';phoneNextButton.hidden=true;
const originalReplayControl=$('results').querySelector('[onclick="playAgain()"]');originalReplayControl.before(phoneNextButton);
function nextTelephoneRound(){
  if(mode!=='telephone'||$('results').classList.contains('hide')||!telephoneMatch||!PartyRules.nextTelephoneRound(telephoneMatch))return;
  viewingSavedRules=false;
  resetDrawing();players=telephoneMatch.order.map(i=>telephoneMatch.roster[i]);scores=telephoneMatch.order.map(i=>telephoneMatch.scores[i]);
  turn=0;steps=[];relayStrokes=[];prompt=randomPrompt();telephoneGuessSubmitted=false;handoff();
}
function telephoneScoreboard(area,match){
  const complete=match.round+1===match.total;area.append(ruleNode('h3',complete?ui('最終ランキング','Final ranking'):ui('現在の得点','Current scores')));
  const ranked=match.roster.map((name,i)=>({name,points:match.scores[i]})).sort((a,b)=>b.points-a.points);let rank=0,previous=null;
  ranked.forEach((row,i)=>{if(row.points!==previous)rank=i+1;previous=row.points;area.append(userNode('p',rank+'. '+row.name+' — '+row.points+ui('点',' pts')));});
  for(const round of match.history)area.append(userNode('p',ui('問題 ','Round ')+round.round+': '+match.roster[round.answerer]+' / '+displayPrompt(round.prompt)+' → '+round.answer+' / '+round.points+ui('点',' pts')));
}
results=function(){
  if(mode==='telephone'&&telephoneMatch&&!telephoneMatch.judged){openTelephoneJudging();return;}
  competitionBase.results();
  if($('results').classList.contains('hide'))return;
  if(mode==='telephone'&&telephoneMatch){
    $('results').querySelector('h2').textContent=ui('伝言ゲーム ','Drawing Telephone ')+(telephoneMatch.round+1)+' / '+telephoneMatch.total;
    const board=ruleNode('div',undefined,'telephone-scoreboard');telephoneScoreboard(board,telephoneMatch);$('history').prepend(board);
    const hasNext=telephoneMatch.round+1<telephoneMatch.total;phoneNextButton.hidden=!hasNext;originalReplayControl.hidden=hasNext;
    if(hasNext)phoneNextButton.textContent=ui('次の問題へ ','Next round ')+(telephoneMatch.round+2)+' / '+telephoneMatch.total;
  }
  if(mode==='memory'&&contestReferenceMeta){const caption=ruleNode('div',undefined,'reference-result-caption');appendReferenceCredit(caption,contestReferenceMeta);$('history').prepend(caption);}
};
handoff=function(){
  competitionBase.handoff();
  if(mode==='telephone'&&telephoneMatch)$('handoffTitle').textContent=ui('問題 ','Round ')+(telephoneMatch.round+1)+' / '+telephoneMatch.total+' · '+$('handoffTitle').textContent;
};
show=function(screen){
  if(screen==='home'||screen==='settings'){referenceRequest++;setReferenceBusy(false);referenceLoadError.hidden=true;}
  referenceCredit.hidden=true;phoneNextButton.hidden=true;originalReplayControl.hidden=false;
  competitionBase.show(screen);
};
partyResultMetadata=function(){return {...competitionBase.partyResultMetadata(),version:3,...(mode==='telephone'&&telephoneMatch?{telephoneMatch:JSON.parse(JSON.stringify(telephoneMatch))}:{}),...(mode==='memory'&&contestReferenceMeta?{reference:{...contestReferenceMeta}}:{})};};
restoreLastResult=function(data){
  competitionBase.restoreLastResult(data);telephoneMatch=mode==='telephone'?PartyRules.restoreTelephoneMatch(data.party?.telephoneMatch):null;contestReferenceMeta=mode==='memory'?data.party?.reference||null:null;preparedContestReference=null;
  if(contestReferenceMeta?.id&&contestReferenceMeta.difficulty)lastReferenceByLevel.set(contestReferenceMeta.difficulty,contestReferenceMeta.id);
};
openArt=function(id){
  competitionBase.openArt(id);const art=getMuseum().find(item=>item.id===id);
  if(art?.party?.reference){const caption=ruleNode('div',undefined,'reference-result-caption');appendReferenceCredit(caption,art.party.reference);$('artStages').prepend(caption);}
  const match=PartyRules.restoreTelephoneMatch(art?.party?.telephoneMatch);if(match){const board=ruleNode('div',undefined,'telephone-scoreboard');telephoneScoreboard(board,match);$('artStages').prepend(board);}
};
partyShareLines=function(){
  if(mode==='guess')return players.map((name,i)=>name+': '+scores[i]+ui('点',' pts'));
  if(mode==='telephone'&&telephoneMatch)return [ui('問題 ','Round ')+(telephoneMatch.round+1)+'/'+telephoneMatch.total,ui('お題：','Original: ')+displayPrompt(prompt),ui('答え：','Guess: ')+(finalTelephoneGuess(steps)?.value||''),...telephoneMatch.roster.map((name,i)=>name+': '+telephoneMatch.scores[i]+ui('点',' pts'))];
  return competitionBase.partyShareLines();
};
const teamCard=document.querySelector('[data-mode="team"]');teamCard.querySelector('.mode-tag').textContent=ui('3〜10人専用','3–10 PLAYERS ONLY');teamCard.querySelector('p').textContent=ui('3〜10人専用。2人以上で絵をつなぎ、回答者が連続正解に挑戦。','For 3–10 players. At least two artists build the picture for one guesser.');
document.querySelector('[data-mode="telephone"] p').textContent=ui('全員の絵から当てて10点！ 役割を交代して得点勝負。','Guess from everyone’s drawings for 10 points. Rotate roles and compete!');
