/* Real, recognizable subjects. Japanese and English stay paired by entry, not array position. */
'use strict';
var PromptCatalog = (() => {
  const levels = {
    'かんたん': [
      ['猫','Cat'],['犬','Dog'],['うさぎ','Rabbit'],['魚','Fish'],['鳥','Bird'],['亀','Turtle'],['かたつむり','Snail'],['蝶','Butterfly'],
      ['蜂','Bee'],['木','Tree'],['花','Flower'],['りんご','Apple'],['バナナ','Banana'],['ぶどう','Grapes'],['いちご','Strawberry'],['にんじん','Carrot'],
      ['とうもろこし','Corn'],['パン','Bread'],['ピザ','Pizza'],['アイスクリーム','Ice cream'],['ケーキ','Cake'],['卵','Egg'],['傘','Umbrella'],['帽子','Hat'],
      ['靴','Shoe'],['椅子','Chair'],['テーブル','Table'],['時計','Clock'],['鍵','Key'],['コップ','Cup'],['スプーン','Spoon'],['フォーク','Fork'],
      ['ボール','Ball'],['家','House'],['山','Mountain'],['太陽','Sun'],['月','Moon'],['はさみ','Scissors'],['鉛筆','Pencil'],['本','Book']
    ],
    'ふつう': [
      ['自転車','Bicycle'],['自動車','Car'],['バス','Bus'],['電車','Train'],['飛行機','Airplane'],['ヘリコプター','Helicopter'],['船','Boat'],['ロケット','Rocket'],
      ['象','Elephant'],['きりん','Giraffe'],['ペンギン','Penguin'],['ライオン','Lion'],['熊','Bear'],['馬','Horse'],['イルカ','Dolphin'],['鯨','Whale'],
      ['ワニ','Crocodile'],['パイナップル','Pineapple'],['すいか','Watermelon'],['寿司','Sushi'],['ハンバーガー','Hamburger'],['ホットドッグ','Hot dog'],['やかん','Kettle'],['フライパン','Frying pan'],
      ['カメラ','Camera'],['サングラス','Sunglasses'],['手袋','Gloves'],['ギター','Guitar'],['太鼓','Drum'],['歯ブラシ','Toothbrush'],['リュックサック','Backpack'],['腕時計','Wristwatch']
    ],
    'むずかしい': [
      ['観覧車','Ferris wheel'],['灯台','Lighthouse'],['風車','Windmill'],['お城','Castle'],['橋','Bridge'],['消防車','Fire truck'],['救急車','Ambulance'],['パトカー','Police car'],
      ['オートバイ','Motorcycle'],['ヨット','Sailboat'],['トラクター','Tractor'],['機関車','Locomotive'],['潜水艦','Submarine'],['熱気球','Hot air balloon'],['パラシュート','Parachute'],['ピアノ','Piano'],
      ['バイオリン','Violin'],['サックス','Saxophone'],['トランペット','Trumpet'],['アコーディオン','Accordion'],['顕微鏡','Microscope'],['望遠鏡','Telescope'],['双眼鏡','Binoculars'],['ミシン','Sewing machine'],
      ['洗濯機','Washing machine'],['冷蔵庫','Refrigerator'],['信号機','Traffic light'],['消火器','Fire extinguisher'],['ショベルカー','Excavator'],['フォークリフト','Forklift'],['ジェットコースター','Roller coaster'],['車椅子','Wheelchair']
    ]
  };
  const help = {
    'かんたん':['かんたん：形が分かりやすい、実在する身近なもの','Easy: familiar real things with simple shapes.'],
    'ふつう':['ふつう：特徴を描くと伝わる、実在する動物や道具','Normal: real animals and objects with recognizable details.'],
    'むずかしい':['むずかしい：描き込みが多い、実在する建物や機械','Hard: real buildings and machines with more details.']
  };
  const entries=Object.values(levels).flat();
  return {levels,help,entries,byDifficulty:Object.fromEntries(Object.entries(levels).map(([key,rows])=>[key,rows.map(row=>row[0])])),translations:Object.fromEntries([...entries,...Object.values(help)])};
})();
if (typeof module !== 'undefined') module.exports=PromptCatalog;
