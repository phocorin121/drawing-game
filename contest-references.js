/* Easy references use familiar objects with a few clear details; Hard uses real photographs. */
'use strict';
var ContestReferences = (() => {
  const easy = [
    {id:'mug',title:['マグカップ','Mug'],paths:['M170 220 H370 V390 Q370 440 320 440 H220 Q170 440 170 390 Z','M370 245 H405 C485 245 485 375 405 375 H370','M225 170 Q195 140 225 110 M300 170 Q270 140 300 110']},
    {id:'umbrella',title:['傘','Umbrella'],paths:['M130 300 Q300 90 470 300 Q427 267 385 300 Q342 267 300 300 Q257 267 215 300 Q172 267 130 300 Z','M300 195 Q245 230 215 300 M300 195 Q355 230 385 300','M300 300 V420 Q300 470 255 470 Q220 470 220 435']},
    {id:'ice-cream',title:['アイスクリーム','Ice cream'],paths:['M210 300 C155 280 165 210 220 205 C210 145 300 125 325 175 C385 150 440 230 390 275 Q410 310 380 320 H220 Q205 315 210 300 Z','M220 320 L300 465 L380 320','M245 365 L330 405 M280 340 L355 380 M355 365 L270 405 M320 340 L245 380']},
    {id:'cat-face',title:['猫の顔','Cat face'],paths:['M175 245 L165 135 L250 180 Q300 160 350 180 L435 135 L425 245 C470 370 390 440 300 440 C210 440 130 370 175 245 Z','M235 280 V292 M365 280 V292','M285 325 H315 L300 340 Z M300 340 Q275 375 255 350 M300 340 Q325 375 345 350','M205 325 L140 310 M205 350 L145 365 M395 325 L460 310 M395 350 L455 365']},
    {id:'fish',title:['魚','Fish'],paths:['M150 300 C200 190 350 190 400 275 L470 210 V390 L400 325 C350 410 200 410 150 300 Z','M220 280 A8 8 0 1 1 219.9 280 Z','M270 250 Q305 300 270 350']},
    {id:'apple',title:['りんご','Apple'],paths:['M300 220 C230 165 155 205 165 300 C175 410 245 465 300 425 C355 465 425 410 435 300 C445 205 370 165 300 220 Z','M300 220 Q290 170 320 135','M310 185 Q330 115 400 135 Q380 195 310 185 Z']}
  ];
  const photos = [
    {id:'pineapple',path:'assets/references/pineapple.jpg',title:['パイナップル','Pineapple'],credit:'Renee Comet / National Cancer Institute',source:'https://commons.wikimedia.org/wiki/File:Pineapple.jpg',license:'Public domain'},
    {id:'strawberries',path:'assets/references/strawberries.jpg',title:['いちご','Strawberries'],credit:'Brian Prechtel / USDA',source:'https://commons.wikimedia.org/wiki/File:Strawberries.jpg',license:'Public domain'},
    {id:'pear',path:'assets/references/pear.jpg',title:['洋梨','Pears'],credit:'Keith Weller / USDA',source:'https://commons.wikimedia.org/wiki/File:Pears_(1).jpg',license:'Public domain'}
  ];
  function easyImage(item) {return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="white"/><g fill="none" stroke="#6650a1" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">'+(item.paths||[item.path]).map(path=>'<path d="'+path+'"/>').join('')+'</g></svg>');}
  return {easy,photos,easyImage};
})();
if(typeof module!=='undefined')module.exports=ContestReferences;
