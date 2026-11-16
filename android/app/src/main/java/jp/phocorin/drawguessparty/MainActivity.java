package jp.phocorin.drawguessparty;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

public class MainActivity extends Activity {
    private static final int SAVE_IMAGE = 101;
    private static final String HOST = "appassets.androidplatform.net";
    private WebView webView;
    private byte[] pendingSave;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        webView = new WebView(this);
        webView.setBackgroundColor(0xfffff9ef);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setAllowFileAccess(false);
        webView.getSettings().setAllowContentAccess(false);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        WebViewAssetLoader assets = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        webView.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse local = assets.shouldInterceptRequest(request.getUrl());
                return local != null ? local : new WebResourceResponse("text/plain", "UTF-8", 404,
                        "Not found", null, new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && HOST.equals(uri.getHost())) return false;
                if (request.isForMainFrame() && "https".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) { }
                }
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new ArtworkBridge(), "AndroidArtwork");
        setContentView(webView);
        webView.setOnApplyWindowInsetsListener((view, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } else {
                view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return insets;
        });
        webView.requestApplyInsets();
        webView.loadUrl("https://" + HOST + "/assets/index.html");
    }

    private byte[] imageBytes(String data) throws IOException {
        String prefix = "data:image/png;base64,";
        if (data == null || !data.startsWith(prefix) || data.length() > 24 * 1024 * 1024)
            throw new IOException("Invalid image");
        byte[] bytes;
        try { bytes = Base64.decode(data.substring(prefix.length()), Base64.DEFAULT); }
        catch (IllegalArgumentException error) { throw new IOException(error); }
        byte[] signature = {(byte)137,80,78,71,13,10,26,10};
        if (bytes.length < signature.length) throw new IOException("Invalid PNG");
        for (int i = 0; i < signature.length; i++) if (bytes[i] != signature[i]) throw new IOException("Invalid PNG");
        return bytes;
    }
    private String imageName(String name) {
        String safe = name == null ? "artwork.png" : name.replaceAll("[^A-Za-z0-9._-]", "_");
        if (safe.length() > 80) safe = safe.substring(0, 76) + ".png";
        if (!safe.endsWith(".png")) safe += ".png";
        return safe;
    }
    private void message(int resource) { runOnUiThread(() -> Toast.makeText(this, resource, Toast.LENGTH_LONG).show()); }

    public final class ArtworkBridge {
        @JavascriptInterface public void saveImage(String data, String filename) {
            try {
                byte[] bytes = imageBytes(data);
                runOnUiThread(() -> {
                    if (pendingSave != null) { message(R.string.busy); return; }
                    pendingSave = bytes;
                    Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                            .setType("image/png").putExtra(Intent.EXTRA_TITLE, imageName(filename));
                    try { startActivityForResult(create, SAVE_IMAGE); }
                    catch (Exception error) { pendingSave = null; message(R.string.save_failed); }
                });
            } catch (Exception error) { message(R.string.save_failed); }
        }
        @JavascriptInterface public void shareImage(String data, String filename, String text) {
            try {
                byte[] bytes = imageBytes(data);
                File directory = new File(getCacheDir(), "exports");
                if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("No export directory");
                File output = new File(directory, System.nanoTime() + "-" + imageName(filename));
                try (FileOutputStream stream = new FileOutputStream(output)) { stream.write(bytes); }
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", output);
                runOnUiThread(() -> {
                    Intent send = new Intent(Intent.ACTION_SEND).setType("image/png")
                            .putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_TEXT, text == null ? "" : text)
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    send.setClipData(ClipData.newUri(getContentResolver(), "Artwork", uri));
                    try { startActivity(Intent.createChooser(send, getString(R.string.share_title))); }
                    catch (Exception error) { message(R.string.save_failed); }
                });
            } catch (Exception error) { message(R.string.save_failed); }
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != SAVE_IMAGE) return;
        byte[] bytes = pendingSave; pendingSave = null;
        if (result != RESULT_OK) return;
        if (bytes == null || data == null || data.getData() == null) { message(R.string.save_failed); return; }
        try (OutputStream stream = getContentResolver().openOutputStream(data.getData())) {
            if (stream == null) throw new IOException("No output stream");
            stream.write(bytes); message(R.string.saved);
        } catch (Exception error) { message(R.string.save_failed); }
    }
    @Override public void onBackPressed() {
        webView.evaluateJavascript("window.handleAndroidBack ? window.handleAndroidBack() : false", result -> {
            if (!"true".equals(result)) finish();
        });
    }
    @Override protected void onPause() { super.onPause(); webView.onPause(); webView.pauseTimers(); }
    @Override protected void onResume() { super.onResume(); if (webView != null) { webView.onResume(); webView.resumeTimers(); } }
    @Override protected void onDestroy() { webView.removeJavascriptInterface("AndroidArtwork"); webView.destroy(); super.onDestroy(); }
}
