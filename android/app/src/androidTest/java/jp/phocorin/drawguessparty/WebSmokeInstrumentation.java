package jp.phocorin.drawguessparty;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.json.JSONObject;
import org.json.JSONTokener;

/** Runs on an emulator: verify packaged assets and the actual loaded WebView, without test libraries. */
public class WebSmokeInstrumentation extends Instrumentation {
    @Override public void onCreate(Bundle args) { super.onCreate(args); start(); }
    private WebView findWebView(View view) {
        if (view instanceof WebView) return (WebView)view;
        if (view instanceof ViewGroup) {
            ViewGroup group=(ViewGroup)view;
            for(int i=0;i<group.getChildCount();i++){WebView found=findWebView(group.getChildAt(i));if(found!=null)return found;}
        }
        return null;
    }
    @Override public void onStart() {
        Bundle result=new Bundle();
        try {
            for(String path:new String[]{"index.html","party.js","competition.js","android-bridge.js",
                    "assets/references/pineapple.jpg","assets/references/strawberries.jpg","assets/references/pear.jpg"}) {
                try(InputStream stream=getTargetContext().getAssets().open(path)) {
                    if(stream.read()<0)throw new AssertionError("Empty asset: "+path);
                }
            }
            Activity activity=startActivitySync(new Intent(getTargetContext(),MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            AtomicReference<WebView> web=new AtomicReference<>();
            runOnMainSync(()->web.set(findWebView(activity.getWindow().getDecorView())));
            if(web.get()==null)throw new AssertionError("WebView missing");
            boolean loaded=false;String observed="";
            for(int i=0;i<120&&!loaded;i++) {
                CountDownLatch ready=new CountDownLatch(1);AtomicReference<String> answer=new AtomicReference<>();
                runOnMainSync(()->web.get().evaluateJavascript("JSON.stringify({ready:document.readyState,cards:document.querySelectorAll('.gameChoice').length,bridge:typeof AndroidArtwork!=='undefined',adapter:typeof window.handleAndroidBack==='function',title:document.title})",value->{answer.set(value);ready.countDown();}));
                if(ready.await(3,TimeUnit.SECONDS)&&answer.get()!=null){
                    Object value=new JSONTokener(answer.get()).nextValue();
                    if(value instanceof String){JSONObject page=new JSONObject((String)value);observed=page.toString();loaded=page.optString("ready").equals("complete")&&page.optInt("cards")==5&&page.optBoolean("bridge")&&page.optBoolean("adapter");}
                }
                if(!loaded)Thread.sleep(250);
            }
            if(!loaded)throw new AssertionError("Game page failed to load: "+observed);
            Bitmap screenshot=getUiAutomation().takeScreenshot();
            if(screenshot!=null){try(FileOutputStream out=new FileOutputStream(new File(getTargetContext().getExternalFilesDir(null),"apk-home.png"))){screenshot.compress(Bitmap.CompressFormat.PNG,100,out);}screenshot.recycle();}
            result.putString("summary","PASS: packaged web/photo assets, 5 game cards, JavaScript bridge and Android adapter. "+observed);
            finish(Activity.RESULT_OK,result);
        }catch(Throwable error){result.putString("failure",error.toString());finish(Activity.RESULT_CANCELED,result);}
    }
}
