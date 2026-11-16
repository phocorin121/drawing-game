/* Shared, deterministic rules. UI and tests use the same calculations. */
'use strict';
var PartyRules = (() => {
  function quizScores(previous, artist, grades) {
    const next = [...previous];
    let rewarded = false;
    next.forEach((_, i) => {
      if (i === artist) return;
      const grade = Number(grades[i]);
      const points = grade === 10 ? 10 : grade === 5 ? 5 : 0;
      next[i] += points;
      rewarded ||= points > 0;
    });
    if (rewarded) next[artist] += 5;
    return next;
  }
  function word(value, language = 'ja') {
    let text = String(value || '').normalize('NFKC').trim().toLowerCase();
    if (language === 'ja') {
      text = text.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
      return text.replace(/\s/g, '');
    }
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s'-]/g, '');
  }
  function validWord(value, language) {
    if (!value || value.trim().length > 40) return false;
    const normalized = word(value, language);
    return language === 'ja' ? /^[ぁ-ゖー]+$/.test(normalized) && /[ぁ-ゖ]/.test(normalized) : /^[a-z]+$/.test(normalized);
  }
  function connectionLetter(letter) {
    if(!letter)return '';
    const small='ぁぃぅぇぉゃゅょっゎ';const index=small.indexOf(letter);
    return index<0?letter:'あいうえおやゆよつわ'[index];
  }
  function nextLetter(guess, language) {
    const normalized=word(guess,language);
    const last = [...(language==='ja'?normalized.replace(/ー+$/,''):normalized)].at(-1) || '';
    return language === 'ja' ? last==='ん'?'':connectionLetter(last) : last;
  }
  function canFollow(guess, next, language) {
    const letter = nextLetter(guess, language);
    return !letter || (language==='ja'?connectionLetter([...word(next,language)][0]||''):word(next,language)[0])===letter;
  }
  function chainSeat(drawingsCompleted, count) { return drawingsCompleted % count; }
  function alreadyDrew(drawings, playerIndex, value, language) {
    return drawings.some(s => s.playerIndex === playerIndex && word(s.chainWord, language) === word(value, language));
  }
  function chainSummary(drawings, finalGuess, language) {
    return drawings.map((drawing, index) => {
      const guess = drawings[index + 1]?.receivedGuess || (index === drawings.length - 1 ? finalGuess?.value : '') || '';
      return {intended:drawing.chainWord || '', guess,
        changed:!!guess && word(drawing.chainWord, language) !== word(guess, language),
        endedWithN:language === 'ja' && word(drawing.chainWord, language).endsWith('ん')};
    });
  }
  function contestScores(previous, winners) {
    const valid = [...new Set(winners)].filter(i => Number.isInteger(i) && i >= 0 && i < previous.length);
    if (!valid.length) throw Error('Select at least one artwork');
    return previous.map((score, i) => score + (valid.includes(i) ? 10 : 0));
  }
  function artworkIndex(meta,count) {
    if(meta?.variant==='contest') {
      const winners=Array.isArray(meta.contestWinners)?meta.contestWinners:[];
      const first=winners.find(i=>Number.isInteger(i)&&i>=0&&i<count);
      if(first!==undefined)return first;
    }
    return count-1;
  }
  function timeSetting(value) {return [0,30,60,90].includes(value)?value:60;}
  return {quizScores, word, validWord, nextLetter, canFollow, chainSeat, alreadyDrew, chainSummary, contestScores, artworkIndex, timeSetting};
})();
if (typeof module !== 'undefined') module.exports = PartyRules;
