/* APK-only export and back-button adapter. The web app stays unchanged. */
'use strict';
if (typeof AndroidArtwork !== 'undefined') {
  const browserOfferImage = offerImage;
  async function nativeImage(src, filename, share, text) {
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const data = await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
      if(share)AndroidArtwork.shareImage(data,filename,text||'');else AndroidArtwork.saveImage(data,filename);
    } catch { notice(ui('画像を準備できませんでした。もう一度お試しください。','Could not prepare the image. Please try again.'),true); }
  }
  offerImage=function(src,filename,revoke=false,file=null,text='') {
    browserOfferImage(src,filename,revoke,file,text);
    $('exportDownload').onclick=event=>{event.preventDefault();nativeImage(src,filename,false,text);};
    $('nativeShare').hidden=false;
    $('nativeShare').onclick=()=>nativeImage(src,filename,true,text);
  };
  window.handleAndroidBack=function(){
    const dialog=document.querySelector('dialog[open]');if(dialog){dialog.close();return true;}
    if(!$('home').classList.contains('hide'))return false;
    if(['museum','artDetail','results','teamResult','settings'].some(id=>!$(id).classList.contains('hide'))){show('home');return true;}
    confirmAction(ui('ゲームを中止してホームに戻りますか？未完成の絵は保存されません。','End this game and go home? Unfinished drawings will not be saved.'),()=>{resetDrawing();show('home');});return true;
  };
}
