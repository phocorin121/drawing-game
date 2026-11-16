/* The easy templates are single continuous paths; hard references are real photographs. */
'use strict';
var ContestReferences = (() => {
  const easy = [
    {id:'circle',title:['まる','Circle'],path:'M300 150 A150 150 0 1 1 299.9 150 Z'},
    {id:'triangle',title:['さんかく','Triangle'],path:'M300 140 L465 440 L135 440 Z'},
    {id:'square',title:['しかく','Square'],path:'M160 160 H440 V440 H160 Z'},
    {id:'heart',title:['ハート','Heart'],path:'M300 450 C240 400 130 315 130 230 C130 130 250 115 300 200 C350 115 470 130 470 230 C470 315 360 400 300 450 Z'},
    {id:'star',title:['ほし','Star'],path:'M300 115 L348 245 L485 245 L375 330 L415 465 L300 385 L185 465 L225 330 L115 245 L252 245 Z'},
    {id:'leaf',title:['葉っぱ','Leaf'],path:'M155 445 C100 230 265 100 450 150 C460 340 335 480 155 445 Z'}
  ];
  const photos = [
    {id:'pineapple',path:'assets/references/pineapple.jpg',title:['パイナップル','Pineapple'],credit:'Renee Comet / National Cancer Institute',source:'https://commons.wikimedia.org/wiki/File:Pineapple.jpg',license:'Public domain'},
    {id:'strawberries',path:'assets/references/strawberries.jpg',title:['いちご','Strawberries'],credit:'Brian Prechtel / USDA',source:'https://commons.wikimedia.org/wiki/File:Strawberries.jpg',license:'Public domain'},
    {id:'pear',path:'assets/references/pear.jpg',title:['洋梨','Pears'],credit:'Keith Weller / USDA',source:'https://commons.wikimedia.org/wiki/File:Pears_(1).jpg',license:'Public domain'}
  ];
  function easyImage(item) {return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="white"/><path d="'+item.path+'" fill="none" stroke="#6650a1" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>');}
  return {easy,photos,easyImage};
})();
if(typeof module!=='undefined')module.exports=ContestReferences;
