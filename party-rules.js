/* User-approved party rules. Extend v17; retain the original relay and memory variants. */
'use strict';
const rulesBase = {setup,start,playAgain,handoff,revealStage,openCanvas,finishDrawing,results,show,restoreLastResult,openArt};
let activeVariant = '', chainRounds = 2, chainOwnWord = '', chainReceivedGuess = '', chainFinal = null;
let contestWinners = [], contestJudged = false, viewingSavedRules = false, partySessionId = '', chainLanguage = locale;
const isChain = () => mode === 'relay' && activeVariant === 'word-chain';
const isContest = () => mode === 'memory' && activeVariant === 'contest';
const drawingsNow = () => steps.filter(s => s.type === 'drawing');
const chainLimit = () => players.length * chainRounds;
const nameSeparator = () => ui('：', ': ');
const customScreens = ['chainGuess','chainLabel','contestJudge'];
function ruleNode(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function userNode(tag,text) {const node=ruleNode(tag,text);node.setAttribute('data-user-content','');return node;}
function ruleButton(text, action) {const button=ruleNode('button',text);button.type='button';button.onclick=action;return button;}
function ruleScreen(id) {const section=ruleNode('section',undefined,'hide');section.id=id;document.querySelector('main').append(section);return section;}
function ruleError(node,text) {node.textContent=text;node.hidden=false;}
function wordHint() {return ui('ひらがな・カタカナで入力（40文字まで）','Use an English word (up to 40 characters).');}

const variantBox=ruleNode('div',undefined,'rule-options');
variantBox.id='ruleOptions';
const variantLabel=ruleNode('label',ui('遊び方','Game style'));
const variantSelect=ruleNode('select');variantSelect.id='ruleVariant';variantLabel.append(variantSelect);
const roundsLabel=ruleNode('label',ui('描く回数（1人あたり）','Drawings per player'));
const roundsSelect=ruleNode('select');roundsSelect.id='chainRounds';
for(const n of [1,2,3]) {const o=ruleNode('option',String(n));o.value=String(n);roundsSelect.append(o);}roundsSelect.value='2';roundsLabel.append(roundsSelect);
const variantDescription=ruleNode('p');variantBox.append(variantLabel,roundsLabel,variantDescription);$('modeDescription').after(variantBox);
// Keep the time choice above the player-name list, including the 10-player layout.
const drawingTimePanel=document.querySelector('.time-settings');variantBox.after(drawingTimePanel);
drawingTimePanel.setAttribute('role','group');drawingTimePanel.setAttribute('aria-label',ui('描画の時間制限','Drawing time limit'));
drawingTimePanel.querySelector('b').textContent=ui('描画の時間制限','Drawing time limit');
const drawingTimeSummary=ruleNode('p',undefined,'time-choice-summary');drawingTimeSummary.id='timeChoiceSummary';drawingTimeSummary.setAttribute('aria-live','polite');
const drawingTimeHelp=ruleNode('p',undefined,'time-choice-help');drawingTimePanel.append(drawingTimeSummary,drawingTimeHelp);
const handoffTime=ruleNode('p',undefined,'time-choice-summary');handoffTime.id='handoffTime';$('handoff').querySelector('p').after(handoffTime);
let drawingTimePreferences={};try{const saved=JSON.parse(readSetting('drawGuessTimeSettingsV1','{}'));if(saved&&typeof saved==='object'&&!Array.isArray(saved))drawingTimePreferences=saved;}catch{/* Invalid preferences must not prevent a game. */}
function describeDrawingTime(value){return value===0?ui('時間制限なし・自分で終了','No time limit · finish when ready'):ui('1人の描画時間：','Drawing time per player: ')+value+ui('秒',' seconds');}
function updateDrawingTimeSummary(){
  const value=document.querySelector('input[name=timeMode]:checked').value==='off'?0:Number($('duration').value);
  drawingTimeSummary.textContent=describeDrawingTime(value);
  drawingTimeHelp.textContent=activeVariant==='memory'?ui('描く時間の設定です。お手本を見る10秒は、記憶ゲームのルールとして固定です。','This sets drawing time. The memory game’s 10-second reference preview stays fixed.'):ui('入力・回答・採点の時間は数えません。各ゲームの設定を保存します。','Typing, guessing and judging are not timed. Each game remembers its setting.');
}
function loadDrawingTimePreference(){
  const value=PartyRules.timeSetting(drawingTimePreferences[activeVariant]);
  document.querySelector('input[name=timeMode][value="'+(value?'on':'off')+'"]').checked=true;
  $('duration').value=String(value||60);updateTimeSettings();updateDrawingTimeSummary();
}
function saveDrawingTimePreference(){
  drawingTimePreferences[activeVariant]=document.querySelector('input[name=timeMode]:checked').value==='off'?0:Number($('duration').value);
  safeStore('drawGuessTimeSettingsV1',JSON.stringify(drawingTimePreferences));updateDrawingTimeSummary();
}
document.querySelectorAll('input[name=timeMode]').forEach(input=>input.addEventListener('change',saveDrawingTimePreference));$('duration').addEventListener('change',saveDrawingTimePreference);
function configureVariant() {
  activeVariant=variantSelect.value;
  roundsLabel.hidden=!isChain();
  variantDescription.textContent=isChain()
    ? ui('同じ人が「前の絵を文字で答える→次の言葉を決めて描く」を担当します。最後の絵にも回答してから全公開。2人でも数周できます。','Each turn: name the previous picture, then draw a new word starting with its last letter. The same player does both. Guess the final picture before the reveal. Works with two players.')
    : isContest() ? ui('お手本を見ながら全員が描きます。最後にみんなで最も似た作品を選び10点。同点は複数選べます。2人でも相談して選べます。','Everyone draws with the reference visible. Together, choose the closest match for 10 points. Ties are welcome. With two players, agree on the winner together.')
    : ui('以前の遊び方をそのまま遊べます。','Play the original version.');
  $('difficulty').parentElement.hidden=isChain();
  $('settings').querySelector('h2').textContent=mode==='relay' ? (isChain()?ui('絵しりとり','Picture Chain'):ui('お絵描きリレー','Drawing Relay'))
    : mode==='memory' ? (isContest()?ui('お絵描きコンテスト','Sketch Showdown'):ui('記憶でお絵描き','Memory Sketch')) : ui(...screenTitles[mode]);
  loadDrawingTimePreference();
}
variantSelect.onchange=configureVariant;
setup=function(game) {
  activeVariant=game==='relay'?'word-chain':game==='memory'?'contest':game;
  rulesBase.setup(game);
  variantBox.hidden=!['relay','memory'].includes(game);
  variantSelect.replaceChildren();
  const choices=game==='relay' ? [['word-chain',ui('絵しりとり','Picture Chain')],['relay-art',ui('みんなで描き足す（以前のリレー）','Collaborative relay (original)')]]
    : [['contest',ui('お手本を見て競う','Reference drawing contest')],['memory',ui('全員で10秒覚える（以前の記憶ゲーム）','Shared 10-second memory game (original)')]];
  for(const [value,text] of choices){const option=ruleNode('option',text);option.value=value;variantSelect.append(option);}
  if(['relay','memory'].includes(game)){variantSelect.value=activeVariant;configureVariant();}
  else {$('difficulty').parentElement.hidden=false;if(game==='guess')$('modeDescription').textContent=ui('正解10点・惜しい5点・不正解0点。誰かが得点すれば描いた人も5点。みんなの回答後にお題を確認して採点します。','Correct: 10. Close: 5. Miss: 0. The artist earns 5 if anyone scores. Let everyone guess, then reveal the prompt and judge together.');}
  if(game==='telephone')$('modeDescription').textContent=ui('絵でお題をつなぎ、最後の回答者が全員の絵を見て元のお題を当てます。回答までは文字のお題を公開しません。','Pass the prompt through drawings. The final guesser sees every drawing to guess the original word. The word stays secret until the answer is locked in.');
  updateDifficultyHelp();
  loadDrawingTimePreference();
};

const allTelephonePictures=ruleNode('div',undefined,'received-gallery');allTelephonePictures.id='telephoneAllPictures';$('telephoneGuessImage').before(allTelephonePictures);
const previousTelephoneGuess=openTelephoneGuess;
openTelephoneGuess=function(){
  allTelephonePictures.replaceChildren();
  previousTelephoneGuess();
  if(mode!=='telephone'||$('textStage').classList.contains('hide'))return;
  $('telephoneGuessImage').hidden=true;
  for(const [i,step] of drawingsNow().entries()){
    const figure=ruleNode('figure');const img=ruleNode('img');img.src=step.value;img.alt=ui('届いた絵 ','Drawing ')+(i+1);
    figure.append(ruleNode('figcaption',ui('絵 ','Drawing ')+(i+1)),img);allTelephonePictures.append(figure);
  }
  $('textContext').textContent=ui('全員の絵を手がかりに、最初のお題を当ててね。文字のお題は答えを確定したあとに公開します。','Use all the drawings as clues to the original prompt. The secret word is revealed only after you lock in your guess.');
};

const chainGuessScreen=ruleScreen('chainGuess');
const chainGuessTitle=ruleNode('h2');const chainGuessHelp=ruleNode('p',ui('この絵は何？ 前の人の絵だけを見て答えてね。正解は最後まで秘密です。','What is this? Name the previous picture. Its intended word stays secret until the final reveal.'));
const chainGuessImage=ruleNode('img');chainGuessImage.alt=ui('前の人の絵','Previous drawing');chainGuessImage.className='chain-picture';
const chainGuessLabel=ruleNode('label',ui('前の絵の答え','Name the previous picture'));const chainGuessInput=ruleNode('input');chainGuessInput.id='chainGuessInput';chainGuessInput.maxLength=40;chainGuessInput.autocomplete='off';chainGuessLabel.htmlFor=chainGuessInput.id;
const chainGuessError=ruleNode('p',undefined,'rule-error');chainGuessError.setAttribute('role','alert');chainGuessError.hidden=true;
const chainGuessSubmit=ruleButton(ui('答えて次の絵へ','Answer & choose my drawing'),submitChainGuess);
chainGuessScreen.append(chainGuessTitle,chainGuessHelp,chainGuessImage,chainGuessLabel,chainGuessInput,ruleNode('small',wordHint()),chainGuessError,chainGuessSubmit);
const chainLabelScreen=ruleScreen('chainLabel');const chainLabelTitle=ruleNode('h2');const chainNextHint=ruleNode('p');
const chainLabelLabel=ruleNode('label',ui('自分が描く絵の名前（ほかの人には秘密）','My drawing’s word (keep it secret)'));const chainWordInput=ruleNode('input');chainWordInput.id='chainWordInput';chainWordInput.maxLength=40;chainWordInput.autocomplete='off';chainLabelLabel.htmlFor=chainWordInput.id;
const chainLabelError=ruleNode('p',undefined,'rule-error');chainLabelError.setAttribute('role','alert');chainLabelError.hidden=true;
chainLabelScreen.append(chainLabelTitle,chainNextHint,chainLabelLabel,chainWordInput,ruleNode('small',wordHint()),chainLabelError,ruleButton(ui('この言葉の絵を描く','Draw this word'),submitChainWord));
for(const [input,submit,error] of [[chainGuessInput,submitChainGuess,chainGuessError],[chainWordInput,submitChainWord,chainLabelError]]){
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();submit();}});input.addEventListener('input',()=>error.hidden=true);
}
const chainDrawingWord=ruleNode('p',undefined,'drawing-word');chainDrawingWord.id='chainDrawingWord';chainDrawingWord.hidden=true;canvas.before(chainDrawingWord);
const contestJudgeScreen=ruleScreen('contestJudge');const contestJudgeTitle=ruleNode('h2',ui('一番似ているのはどの作品？','Which picture matches best?'));
const contestChoices=ruleNode('div',undefined,'contest-grid');const contestError=ruleNode('p',undefined,'rule-error');contestError.hidden=true;contestError.setAttribute('role','alert');
const contestConfirm=ruleButton(ui('選んだ作品に10点・結果を見る','Award 10 points & reveal'),judgeContest);
contestJudgeScreen.append(contestJudgeTitle,ruleNode('p',ui('お手本への似ている度で、みんなで相談して選んでね。2人でも選べます。同点なら複数選択。上手さの自動判定はしません。','Decide together which drawing best matches the reference. This works with two players too. Select multiple artworks for a tie. There is no automatic art judge.')),contestChoices,contestError,contestConfirm);

show=function(screen){
  for(const id of customScreens)$(id).classList.add('hide');
  chainDrawingWord.hidden=true;
  if(screen!=='textStage')allTelephonePictures.replaceChildren();
  if(screen!=='chainGuess'){chainGuessImage.removeAttribute('src');chainGuessInput.value='';chainGuessError.hidden=true;}
  if(screen!=='chainLabel'){chainWordInput.value='';chainLabelError.hidden=true;}
  rulesBase.show(screen);
  if(customScreens.includes(screen))$(screen).classList.remove('hide');
  if(isContest()&&['draw','handoff','contestJudge'].includes(screen))privacy.textContent=ui('お手本を見て描こう · 前の人の作品は秘密！','DRAW WITH THE REFERENCE · KEEP OTHER ART SECRET');
};
function resetPartyRound(){chainLanguage=locale;chainOwnWord='';chainReceivedGuess='';chainFinal=null;contestWinners=[];contestJudged=false;viewingSavedRules=false;partySessionId=crypto.randomUUID?.()||String(Date.now());}
start=function(){if($('settings').classList.contains('hide'))return;if(['relay','memory'].includes(mode)){activeVariant=variantSelect.value;chainRounds=Number(roundsSelect.value)||2;}else activeVariant=mode;resetPartyRound();rulesBase.start();};
playAgain=function(){resetPartyRound();rulesBase.playAgain();};
handoff=function(){
  rulesBase.handoff();
  handoffTime.textContent=describeDrawingTime(seconds);
  if(isChain()){
    const count=drawingsNow().length;turn=PartyRules.chainSeat(count,players.length);
    $('handoffTitle').textContent=players[turn]+nameSeparator()+(count===chainLimit()?ui('最後の絵に答える番','guess the final picture'):ui('答えてから描く番','guess, then draw'));
    $('handoff').querySelector('p').textContent=count===chainLimit()?ui('最後の絵にも回答してから、全員の絵と言葉を発表します。','Guess the last picture, then reveal everyone’s drawings and words.')
      :ui('この人だけが画面を見てね。前の絵に文字で答え、自分の次の絵も描きます。最初の人は絵を描くところから。','Only this player should look. Name the previous picture, then draw your next word. The first player starts by drawing.');
  }
  if(isContest()){$('handoffTitle').textContent=players[turn]+nameSeparator()+ui('お手本を見て描く番','draw the reference');$('handoff').querySelector('p').textContent=ui('全員同じお手本・同じ制限時間です。お手本は描画中も見られます。前の人の作品はまだ見せません。','Everyone gets the same reference and drawing time. You can view the reference while drawing. Previous artwork stays hidden.');}
  if(mode==='telephone'&&turn===players.length-1)$('handoff').querySelector('p').textContent=ui('最後の人は全員の絵を見て、元のお題を言葉で答えます。ほかの人は答えを教えないでね。','The final player sees all the drawings and guesses the original word. Everyone else, keep the answer secret.');
};
revealStage=function(){if(isChain()){drawingsNow().length?openChainGuess():openChainWord();return;}if(isContest()){openCanvas();return;}rulesBase.revealStage();};
const previousMemoryPreview=memoryPreview;
memoryPreview=function(){if(isContest()){handoff();return;}previousMemoryPreview();};
openCanvas=function(){
  if(isChain()){
    if(!chainOwnWord){openChainWord();return;}
    // Use v17's fresh-canvas path, not the additive relay path.
    const keep=mode;mode='guess';try{rulesBase.openCanvas();}finally{mode=keep;}
    chainDrawingWord.textContent=ui('描く言葉：','DRAW: ')+chainOwnWord;chainDrawingWord.hidden=false;
    $('drawTitle').textContent=players[turn]+nameSeparator()+ui('次の人へ絵でつなごう','draw for the next player');
    $('studioStatus').textContent=ui('絵しりとり ','PICTURE CHAIN ')+(drawingsNow().length+1)+' / '+chainLimit();return;
  }
  if(isContest())sharedMemoryViewed=true;
  rulesBase.openCanvas();
  if(isContest()){
    referenceImage.alt=ui('共通のお手本','Shared reference');referenceLarge.alt=referenceImage.alt;referenceImage.src=memoryExampleUrl;referenceCard.hidden=false;referenceLabel.textContent=ui('共通のお手本','THE SHARED REFERENCE');referenceHelp.textContent=ui('見ながら描いてOK。大きく表示することもできます。','Keep looking while you draw. Enlarge it whenever you like.');
    $('drawTitle').textContent=players[turn]+nameSeparator()+ui('お手本に似せて描こう','match the reference');
  }else {referenceImage.alt=ui('前の人の絵','Previous drawing');referenceLarge.alt=referenceImage.alt;referenceLabel.textContent=ui('受け取った絵','The picture you received');referenceHelp.textContent=ui('この絵をもとに、次の人へ絵でつなごう。','Use this picture to pass the idea on in your own drawing.');}
};
function openChainGuess(){
  show('chainGuess');const count=drawingsNow().length;
  chainGuessTitle.textContent=players[turn]+nameSeparator()+ui('前の絵は何？','what is the picture?');chainGuessImage.src=drawingsNow().at(-1).value;
  chainGuessSubmit.textContent=count===chainLimit()?ui('最後の答えを確定・全公開','Lock final guess & reveal'):ui('答えて次の絵へ','Answer & choose my drawing');
}
function submitChainGuess(){
  if(!isChain()||$('chainGuess').classList.contains('hide'))return;
  const value=chainGuessInput.value.trim();
  if(!PartyRules.validWord(value,locale)){ruleError(chainGuessError,wordHint());return;}
  chainReceivedGuess=value;
  if(drawingsNow().length===chainLimit()){chainFinal={player:players[turn],value};steps.push({player:players[turn],type:'text',value,role:'chain-final'});results();return;}
  openChainWord();
}
function openChainWord(){
  show('chainLabel');chainLabelTitle.textContent=players[turn]+nameSeparator()+ui('次に描く言葉を決めよう','choose your drawing word');
  const letter=PartyRules.nextLetter(chainReceivedGuess,locale);
  chainNextHint.textContent=chainReceivedGuess?(letter?ui('あなたの答えは「','You guessed “')+chainReceivedGuess+ui('」。次は「','”. Start your new word with “')+letter+ui('」から始まる言葉を描いてね。','”.')
    :ui('「ん」で終わったときは自由な言葉で再開できます。つまずいた場所は最後に表示します。','Choose a new word to restart the chain.')):ui('最初は好きな言葉の絵を描こう。名前は次の人には見せません。','Start with any word you can draw. Your word stays secret from the next player.');
}
function submitChainWord(){
  if(!isChain()||$('chainLabel').classList.contains('hide'))return;
  const value=chainWordInput.value.trim();
  if(!PartyRules.validWord(value,locale)){ruleError(chainLabelError,wordHint());return;}
  if(!PartyRules.canFollow(chainReceivedGuess,value,locale)){ruleError(chainLabelError,ui('「','Start with “')+PartyRules.nextLetter(chainReceivedGuess,locale)+ui('」から始まる言葉を入力してください。','”.'));return;}
  if(PartyRules.alreadyDrew(drawingsNow(),turn,value,locale)){ruleError(chainLabelError,ui('自分が一度描いた言葉は使えません。別の言葉にしてください。','You already drew that word. Choose a different one.'));return;}
  chainOwnWord=value;openCanvas();
}
finishDrawing=function(timeout=false){
  if($('draw').classList.contains('hide'))return;
  if(isChain()){
    endStroke();clearInterval(timer);timer=null;
    steps.push({player:players[turn],playerIndex:turn,type:'drawing',value:canvas.toDataURL('image/png'),chainWord:chainOwnWord,receivedGuess:chainReceivedGuess,timeout});
    chainOwnWord='';chainReceivedGuess='';turn=PartyRules.chainSeat(drawingsNow().length,players.length);handoff();return;
  }
  rulesBase.finishDrawing(timeout);
  if(mode==='guess'&&!$('answer').classList.contains('hide'))buildQuizJudging();
};
function buildQuizJudging(){
  const controls=$('answerControls');controls.replaceChildren();
  $('answerHint').textContent=ui('全員が答えたら、描いた人と相談して採点してください。正解10点・惜しい5点。','Let everyone answer, then judge together with the artist. Correct earns 10; close earns 5.');
  const revealWord=ruleNode('strong');revealWord.hidden=true;
  controls.append(ruleButton(ui('回答が出たのでお題を見る','Everyone has guessed — reveal the prompt'),()=>{revealWord.textContent=displayPrompt(prompt);revealWord.hidden=false;}),revealWord);
  const grades=players.map(()=>0);
  players.forEach((player,i)=>{if(i===turn)return;const row=ruleNode('div',undefined,'quiz-grade-row');row.append(userNode('strong',player));
    for(const [points,label] of [[10,ui('正解 10点','Correct · 10')],[5,ui('惜しい 5点','Close · 5')],[0,ui('不正解 0点','Miss · 0')]]){
      const b=ruleButton(label,()=>{grades[i]=points;for(const option of row.querySelectorAll('button'))option.setAttribute('aria-pressed',String(option===b));});b.setAttribute('aria-pressed',String(points===0));row.append(b);
    }controls.append(row);
  });
  controls.append(ruleButton(ui('採点を確定して次へ','Confirm scores & continue'),()=>score(grades.map((g,i)=>g===10?i:-1).filter(i=>i>=0),grades.map((g,i)=>g===5?i:-1).filter(i=>i>=0))));
}
score=function(correct,close=[]){
  if(mode!=='guess'||$('answer').classList.contains('hide'))return;
  const grades=players.map((_,i)=>correct.includes(i)?10:close.includes(i)?5:0);
  scores=PartyRules.quizScores(scores,turn,grades);
  steps.at(-1).judgements=[...grades];
  steps.at(-1).winner=players.map((p,i)=>i!==turn&&grades[i]?p+' '+grades[i]+ui('点',' pts'):'').filter(Boolean).join(' / ')||ui('得点者なし','No points this turn');
  turn++;if(grades.some((grade,i)=>i!==turn-1&&grade>0))tone('win');if(turn<players.length){prompt=randomPrompt();handoff();}else results();
};
function openContestJudging(){
  show('contestJudge');contestChoices.replaceChildren();contestError.hidden=true;contestWinners=[];
  const ref=ruleNode('div');ref.append(ruleNode('h3',ui('共通のお手本','Reference')),framedImage(memoryExampleUrl));contestChoices.append(ref);
  drawingsNow().forEach((step,i)=>{const card=ruleNode('article');const label=ruleNode('label');const check=ruleNode('input');check.type='checkbox';check.value=String(i);check.onchange=()=>{contestWinners=[...contestChoices.querySelectorAll('input:checked')].map(el=>Number(el.value));contestConfirm.disabled=!contestWinners.length;};label.append(check,ruleNode('span',ui('作品 ','Artwork ')+(i+1)+ui('を選ぶ',' — choose')));card.append(framedImage(step.value),label);contestChoices.append(card);});
  contestConfirm.disabled=true;
}
function judgeContest(){
  if(!isContest()||contestJudged||$('contestJudge').classList.contains('hide'))return;
  if(!contestWinners.length){ruleError(contestError,ui('作品を1つ以上選んでください。','Choose at least one artwork.'));return;}
  scores=PartyRules.contestScores(scores,contestWinners);contestJudged=true;results();
}
function appendRanking(area){const ranked=players.map((name,i)=>({name,score:scores[i]})).sort((a,b)=>b.score-a.score);for(const p of ranked)area.append(userNode('p',p.name+' — '+p.score+ui('点',' pts')));}
function renderChainHistory(area,history,finalGuess,language=chainLanguage){
  area.append(ruleNode('h3',ui('絵と言葉の答え合わせ','Follow the picture chain')),ruleNode('p',ui('本人が描いたつもりの言葉と、次の人の読み取りを比べよう。表記違いや言い換えは、みんなで判断してね。','Compare each artist’s intended word with the next person’s guess. Decide together whether spelling differences or synonyms count.')));
  const rows=PartyRules.chainSummary(history,finalGuess,language);const first=rows.findIndex(r=>r.changed);
  area.append(ruleNode('p',first<0?ui('すべて同じ言葉で伝わりました！','Every word made it through!'):ui('最初に言葉が変わったのは、絵','The first different word followed drawing ')+(first+1)+ui('のあとです。','.'),'chain-summary'));
  history.forEach((step,i)=>{const card=ruleNode('article');card.append(userNode('h3',(i+1)+'. '+step.player),framedImage(step.value),userNode('p',ui('描いたつもり：','INTENDED: ')+rows[i].intended),userNode('p',ui('次の人の答え：','NEXT GUESS: ')+rows[i].guess));
    if(rows[i].changed)card.append(ruleNode('strong',ui('ここで言葉が変わりました（言い換えは相談してね）','The words changed here (check synonyms together)')));
    if(rows[i].endedWithN)card.append(ruleNode('p',ui('本人の言葉は「ん」で終わっています。読み取った人が自由な言葉で再開できます。','The chain restarted after this word.')));area.append(card);
  });
}
results=function(){
  if(isContest()&&!contestJudged&&!viewingSavedRules){openContestJudging();return;}
  rulesBase.results();
  if(isChain()){$('history').replaceChildren();$('results').querySelector('h2').textContent=ui('絵しりとりの大公開！','The Picture Chain reveal!');renderChainHistory($('history'),drawingsNow(),chainFinal);}
  if(isContest()){
    const area=$('history');area.replaceChildren();$('results').querySelector('h2').textContent=ui('お絵描きコンテスト結果','Sketch Showdown results');
    area.append(ruleNode('p',ui('最もお手本に似ていると、みんなで選んだ作品に10点。同点もOK！','The group’s closest matches earn 10 points each. Ties count!')));appendRanking(area);area.append(ruleNode('h3',ui('お手本','Reference')),framedImage(memoryExampleUrl));
    drawingsNow().forEach((s,i)=>{const article=ruleNode('article');article.append(userNode('h3',s.player+(contestWinners.includes(i)?ui(' ★ 10点',' ★ 10 pts'):'')),framedImage(s.value));area.append(article);});
  }
  if(!isChain()&&!isContest())$('results').querySelector('h2').textContent=ui('結果発表！','The big reveal!');
};
function partyResultMetadata(){return {version:2,language:chainLanguage,sessionId:partySessionId,variant:activeVariant,chainRounds,chainFinal:chainFinal?{...chainFinal}:null,chainWords:isChain()?drawingsNow().map(s=>({player:s.player,chainWord:s.chainWord,receivedGuess:s.receivedGuess})):[],contestWinners:[...contestWinners],contestJudged};}
restoreLastResult=function(data){
  rulesBase.restoreLastResult(data);const meta=data.party||{};chainLanguage=meta.language||locale;
  activeVariant=meta.variant||(mode==='relay'?'relay-art':mode==='memory'?'memory':mode);
  chainRounds=[1,2,3].includes(meta.chainRounds)?meta.chainRounds:2;chainFinal=meta.chainFinal||null;contestWinners=Array.isArray(meta.contestWinners)?meta.contestWinners:[];contestJudged=!!meta.contestJudged;partySessionId=meta.sessionId||'';viewingSavedRules=true;roundsSelect.value=String(chainRounds);
  updateDrawingTimeSummary();
};
function representativeArtwork(art){if(art?.party?.variant==='contest'&&art.stages?.length){const index=PartyRules.artworkIndex(art.party,art.stages.length);return {...art,image:art.stages[index].image};}return art;}
const savedFrameExport=saveFramed;
saveFramed=function(art){return savedFrameExport(representativeArtwork(art));};
const savedMuseumView=openMuseum;
openMuseum=function(){savedMuseumView();const records=getMuseum();$('museumList').querySelectorAll('article').forEach((card,i)=>{const art=representativeArtwork(records[i]);if(art?.image)card.querySelector('img').src=art.image;});};
openArt=function(id){
  rulesBase.openArt(id);const art=getMuseum().find(a=>a.id===id);if(!art?.party)return;
  if(art.party.variant==='word-chain'){
    $('artStages').replaceChildren();renderChainHistory($('artStages'),art.stages.map((s,i)=>({...art.party.chainWords[i],value:s.image})),art.party.chainFinal,art.party.language||locale);
    $('artStages').append(ruleButton(ui('額縁付き画像を保存','Download framed artwork'),()=>saveFramed(art)));
  }
  if(art.party.variant==='contest'){
    const label=ruleNode('p',ui('受賞作品：','Closest matches: ')+art.party.contestWinners.map(i=>art.players[i]).join(' / '));label.setAttribute('data-user-content','');$('artStages').prepend(label);
  }
};
function partyShareLines(){if(isChain())return [ui('絵しりとり','Picture Chain'),ui('絵の数：','Drawings: ')+drawingsNow().length];if(isContest())return players.map((p,i)=>p+': '+scores[i]+ui('点',' pts'));return null;}
function partyShareArtwork(){return isContest()?drawingsNow()[contestWinners[0]]||null:null;}

for(const [game,title,kicker,copy] of [
  ['relay',ui('絵しりとり','Picture Chain'),ui('答えて、描いて、つなごう','GUESS IT. DRAW THE NEXT WORD.'),ui('同じ人が答えて描く。どこでズレたか最後に公開！','Name the picture. Draw the next word. Reveal where it went sideways.')],
  ['memory',ui('お絵描きコンテスト','Sketch Showdown'),ui('一番似ているのは誰？','WHO NAILED THE REFERENCE?'),ui('お手本を見て描こう。一番似た作品に10点！','Draw with the reference. Pick the closest match for 10 points!')]
]){const card=document.querySelector('[data-mode="'+game+'"]');card.querySelector('button').textContent=title;card.querySelector('.card-kicker').textContent=kicker;card.querySelector('p').textContent=copy;}
document.querySelector('[data-mode="telephone"] p').textContent=ui('最後の人は、全員の絵をヒントにお題を当てる！','The final guesser uses everyone’s drawings to crack the prompt!');
