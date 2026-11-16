/* User-confirmed flow, 2026-11-16: final telephone guess + one shared memory preview. */
'use strict';
function telephoneTurnRole(index, count) {
  return index === count - 1 ? 'guess' : index === 0 ? 'prompt' : 'draw';
}
function finalTelephoneGuess(history) {
  return history.findLast(step => step.type === 'text' && step.role === 'final-guess') || null;
}
let sharedMemoryViewed = false;
let telephoneGuessSubmitted = false;
const flowBase = {start, playAgain, handoff, revealStage, openCanvas, submitText, results, show, memoryPreview, beginMemoryPreview, beginMemoryDrawing, openArt};
const displayPrompt = value => locale === 'ja' ? value : (english[value] || value);

const referenceCard = document.createElement('div');
referenceCard.id = 'telephoneReference';
referenceCard.hidden = true;
const referenceImage = document.createElement('img');
referenceImage.id = 'telephoneReferenceImage';
referenceImage.alt = ui('直前の人から受け取った絵', 'The drawing passed by the previous player');
const referenceCopy = document.createElement('div');
const referenceLabel = document.createElement('strong');
referenceLabel.textContent = ui('受け取った絵', 'The picture you received');
const referenceHelp = document.createElement('p');
referenceHelp.textContent = ui('この絵をもとに、次の人へ絵でつなごう。', 'Use this picture to pass the idea on in your own drawing.');
const referenceExpand = document.createElement('button');
referenceExpand.type = 'button';
referenceExpand.textContent = ui('大きく見る', 'Enlarge picture');
referenceCopy.append(referenceLabel, referenceHelp, referenceExpand);
referenceCard.append(referenceImage, referenceCopy);
canvas.before(referenceCard);
const referenceDialog = document.createElement('dialog');
referenceDialog.id = 'telephoneReferenceDialog';
const referenceLarge = document.createElement('img');
referenceLarge.alt = referenceImage.alt;
const referenceClose = document.createElement('button');
referenceClose.textContent = ui('閉じる', 'Close');
referenceClose.onclick = () => referenceDialog.close();
referenceDialog.append(referenceLarge, referenceClose);
document.body.append(referenceDialog);
referenceExpand.onclick = () => {referenceLarge.src = referenceImage.src; referenceDialog.showModal();};

const guessImage = document.createElement('img');
guessImage.id = 'telephoneGuessImage';
guessImage.alt = ui('最後に受け取った絵', 'The final picture to guess');
const guessLabel = document.createElement('label');
guessLabel.htmlFor = 'response';
guessLabel.textContent = ui('何のお題だったと思う？', 'What do you think the original prompt was?');
const guessError = document.createElement('p');
guessError.id = 'telephoneGuessError';
guessError.setAttribute('role', 'alert');
guessError.hidden = true;
$('response').before(guessImage, guessLabel);
$('response').after(guessError);
$('response').addEventListener('input', () => {guessError.hidden = true;});
$('response').addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.isComposing && mode === 'telephone') {
    event.preventDefault(); submitText();
  }
});

show = function(screen) {
  referenceCard.hidden = true;
  referenceImage.removeAttribute('src');
  if (referenceDialog.open) referenceDialog.close();
  referenceLarge.removeAttribute('src');
  if (screen !== 'textStage') {guessImage.removeAttribute('src'); $('response').value = ''; guessError.hidden = true;}
  if (screen === 'home' || screen === 'settings') sharedMemoryViewed = false;
  flowBase.show(screen);
  const privacyHint = $('sessionNav')?.querySelector('span');
  if (privacyHint) privacyHint.textContent = screen === 'memoryPreview'
    ? ui('全員で画面を見てね · お手本は10秒！', 'EVERYONE LOOK · ONE 10-SECOND PREVIEW')
    : ui('スマホを回して遊ぼう · お題は秘密！', 'PASS THE PHONE · KEEP THE PROMPT SECRET');
};

start = function() {
  if ($('settings').classList.contains('hide')) return;
  sharedMemoryViewed = false;
  telephoneGuessSubmitted = false;
  flowBase.start();
  if (mode === 'memory') memoryPreview();
};
playAgain = function() {
  sharedMemoryViewed = false;
  telephoneGuessSubmitted = false;
  flowBase.playAgain();
  if (mode === 'memory') memoryPreview();
};

handoff = function() {
  flowBase.handoff();
  if (mode === 'telephone') {
    const role = telephoneTurnRole(turn, players.length);
    $('handoffTitle').textContent = players[turn] + '：' + (role === 'guess' ? ui('最後のお題を当てる番', 'the final guesser') : ui('絵で伝える番', 'your turn to draw'));
    $('handoff').querySelector('p').textContent = role === 'guess'
      ? ui('最後の人は描きません。受け取った絵だけを見て、元のお題が何だったか言葉で答えます。ほかの人は答えを教えないでください。', 'You are the final guesser. Do not draw: look only at the picture and type what the original prompt was. Everyone else, keep the answer secret!')
      : ui('この人だけが画面を見てください。最初の人は文字のお題、途中の人は直前の絵だけを見て、絵でつなぎます。', 'Only this player should look. The first artist gets the word; later artists get only the previous picture. Pass the idea on through drawings.');
  }
  if (mode === 'memory' && sharedMemoryViewed) {
    $('handoffTitle').textContent = players[turn] + '：' + ui('記憶だけで描く番', 'draw from memory');
    $('handoff').querySelector('p').textContent = ui('全員で見たお手本を、記憶だけで描いてください。お手本も前の人の絵も、ここからは表示されません。', 'Draw the picture everyone saw, using only your memory. The reference and other players’ drawings stay hidden from now on.');
  }
};

function openTelephoneGuess() {
  if (telephoneTurnRole(turn, players.length) !== 'guess') return;
  const lastDrawing = steps.findLast(step => step.type === 'drawing');
  if (!lastDrawing) return;
  show('textStage');
  $('textTitle').textContent = players[turn] + ui('：', ': ') + ui('元のお題は何だった？', 'what was the original prompt?');
  $('textContext').textContent = ui('最後に届いた絵だけを見て答えてね。答えを確定したあと、元のお題と絵の変化を発表します。', 'Guess from the final picture only. Lock in your answer to reveal the original prompt and the drawing journey.');
  guessImage.src = lastDrawing.value;
  $('response').placeholder = ui('答えをここに入力', 'Type your guess here');
  $('response').setAttribute('aria-label', guessLabel.textContent);
  $('textStage').querySelector('button').textContent = ui('答えを確定して結果を見る', 'Lock in my guess & reveal');
  telephoneGuessSubmitted = false;
}

revealStage = function() {
  if (mode === 'telephone' && telephoneTurnRole(turn, players.length) === 'guess') {openTelephoneGuess(); return;}
  if (mode === 'memory') {sharedMemoryViewed ? openCanvas() : memoryPreview(); return;}
  flowBase.revealStage();
  if (mode === 'telephone' && turn > 0) {
    $('reveal').querySelector('h2').textContent = ui('受け取った絵でつなごう', 'Pass the idea on');
    $('reveal').querySelector('p').textContent = ui('元の文字のお題は見せません。この絵をもとに次の絵を描き、最後の人に当ててもらおう。描画中もこの絵を見返せます。', 'The original word stays secret. Use this picture to draw the next one for the final guesser. You can refer to it while drawing.');
    promptVisible = true; reveal();
    hold.textContent = ui('絵を隠す', 'Hide picture');
  }
};
hold.addEventListener('click', () => {
  if (mode === 'telephone' && turn > 0) hold.textContent = promptVisible ? ui('絵を隠す', 'Hide picture') : ui('受け取った絵を見る', 'Show received picture');
});

openCanvas = function() {
  if (mode === 'telephone' && telephoneTurnRole(turn, players.length) === 'guess') {openTelephoneGuess(); return;}
  if (mode === 'memory' && !sharedMemoryViewed) {memoryPreview(); return;}
  flowBase.openCanvas();
  if (mode === 'telephone' && turn > 0) {
    const previous = steps.findLast(step => step.type === 'drawing');
    if (previous) {referenceImage.src = previous.value; referenceCard.hidden = false;}
    $('drawTitle').textContent = players[turn] + '：' + ui('絵でつなごう', 'pass it on in a picture');
  }
  if (mode === 'telephone') $('studioStatus').textContent = ui('描く番','DRAWING TURN') + ' ' + (turn + 1) + ' / ' + (players.length - 1) + ' · ' + ui('最後は','FINAL GUESSER: ') + players.at(-1);
};

submitText = function() {
  if (mode !== 'telephone') {flowBase.submitText(); return;}
  if ($('textStage').classList.contains('hide') || telephoneTurnRole(turn, players.length) !== 'guess' || telephoneGuessSubmitted) return;
  const value = $('response').value.trim();
  if (!value) {guessError.textContent = ui('答えを入力してから確定してください。', 'Type your guess before locking it in.'); guessError.hidden = false; $('response').focus(); return;}
  telephoneGuessSubmitted = true;
  steps.push({player:players[turn], type:'text', value, role:'final-guess'});
  turn++;
  results();
};

function telephoneComparison(original, answer, answerer) {
  const panel = document.createElement('div');
  panel.className = 'telephone-answer-reveal';
  const title = document.createElement('h3');
  title.textContent = ui('答え合わせ！', 'Did the message make it?');
  const originalLabel = document.createElement('p');
  originalLabel.textContent = ui('最初の文字のお題', 'THE ORIGINAL PROMPT');
  const originalWord = document.createElement('strong');
  originalWord.textContent = original ? displayPrompt(original) : ui('以前の保存データにはお題がありません', 'Not included in this older save');
  const guessCaption = document.createElement('p');
  guessCaption.textContent = answerer ? ui('最後の回答者：','FINAL GUESSER: ') + answerer : ui('最後の答え', 'THE FINAL GUESS');
  const answerWord = document.createElement('strong');
  answerWord.setAttribute('data-user-content','');
  answerWord.textContent = answer || ui('以前の保存データには最後の回答がありません', 'No final guess was recorded in this older save');
  const note = document.createElement('p');
  note.textContent = ui('伝わったかな？ 言い換えも含めて、みんなで答え合わせしよう。下に絵が変わっていった順番を並べています。', 'Did it get through? Compare the words together — synonyms count too. Follow the drawings below to see what changed.');
  panel.append(title, originalLabel, originalWord, guessCaption, answerWord, note);
  return panel;
}
results = function() {
  flowBase.results();
  if (mode !== 'telephone') return;
  $('history').querySelector(':scope > h3')?.remove();
  const answer = finalTelephoneGuess(steps);
  $('history').prepend(telephoneComparison(prompt, answer?.value, answer?.player));
  const articles = $('history').querySelectorAll('article');
  steps.forEach((step,index) => {if (step.type === 'text') articles[index]?.setAttribute('data-user-content','');});
};
openArt = function(id) {
  flowBase.openArt(id);
  const art = getMuseum().find(item => item.id === id);
  if (art?.game === 'telephone' && art.telephone) $('artStages').prepend(telephoneComparison(art.telephone.prompt, art.telephone.answer?.value, art.telephone.answer?.player));
};

memoryPreview = function() {
  if (mode !== 'memory') {flowBase.memoryPreview(); return;}
  if (sharedMemoryViewed) {handoff(); return;}
  clearInterval(memoryPreviewTimer); memoryPreviewTimer = null;
  show('memoryPreview');
  $('memoryTitle').textContent = ui('全員でお手本を見よう', 'Everyone, look together!');
  $('memoryPreview').querySelector('p').textContent = ui('全員が画面を見られるように集まってね。お手本を見るのは、この1回・10秒だけ。その後は隠して、一人ずつ記憶だけで描きます。', 'Gather so everyone can see the screen. You get one shared 10-second look. Then the reference disappears and each player draws from memory.');
  $('memoryExample').style.visibility = 'hidden';
  $('memoryExample').removeAttribute('src');
  $('memoryClock').textContent = ui('全員の準備ができたらスタート', 'Start when everyone is ready');
  $('memoryStartButton').disabled = false;
  $('memoryStartButton').classList.remove('hide');
  $('memoryStartButton').textContent = ui('全員で10秒のお手本を見る', 'Show everyone the picture for 10 seconds');
  $('memoryDrawButton').disabled = true;
  $('memoryDrawButton').textContent = ui('お手本を隠してゲーム開始', 'Hide the reference & begin');
};
beginMemoryPreview = function() {
  if (mode !== 'memory') {flowBase.beginMemoryPreview(); return;}
  if (sharedMemoryViewed || memoryPreviewTimer || $('memoryPreview').classList.contains('hide')) return;
  $('memoryExample').src = memoryExampleUrl;
  $('memoryExample').style.visibility = 'visible';
  $('memoryStartButton').disabled = true;
  const deadline = Date.now() + 10000;
  $('memoryClock').textContent = ui('残り 10秒', '10s left');
  memoryPreviewTimer = setInterval(() => {
    const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    $('memoryClock').textContent = ui('残り '+left+'秒', left+'s left');
    if (left > 0) return;
    clearInterval(memoryPreviewTimer); memoryPreviewTimer = null;
    sharedMemoryViewed = true;
    $('memoryExample').style.visibility = 'hidden';
    $('memoryExample').removeAttribute('src');
    $('memoryClock').textContent = ui('お手本を隠しました。ここからは記憶だけ！', 'Reference hidden. From now on, memory only!');
    $('memoryStartButton').classList.add('hide');
    $('memoryDrawButton').disabled = false;
  }, 1000);
};
beginMemoryDrawing = function() {
  if (mode !== 'memory') {flowBase.beginMemoryDrawing(); return;}
  if (!sharedMemoryViewed || $('memoryDrawButton').disabled || $('memoryPreview').classList.contains('hide')) return;
  handoff();
};

const flowSetup = setup;
setup = function(game) {
  flowSetup(game);
  if (game === 'telephone') $('modeDescription').textContent = ui('最初の人が文字のお題を描き、途中の人が絵をつなぎます。最後の人は描かず、最後の絵だけを見て元のお題を言葉で当てます。', 'The first artist draws the secret word. Others pass it on through pictures. The final player does not draw: they guess the original prompt from the last picture.');
  if (game === 'memory') $('modeDescription').textContent = ui('全員で同じお手本を1回だけ・10秒間見ます。隠したあとは、一人ずつ記憶だけで描きます。前の人の絵も、お手本の再表示もありません。', 'Everyone studies the same picture together once for 10 seconds. Then it stays hidden while each player draws from memory. No peeking at previous drawings.');
};
document.querySelector('[data-mode="telephone"] p').textContent = ui('絵でつないで、最後の人が元のお題を当てる！', 'Pass the picture. The last player guesses the original word!');
document.querySelector('[data-mode="memory"] p').textContent = ui('全員で10秒見て、隠してから記憶で描こう。', 'One shared 10-second look. Then everyone draws from memory.');
