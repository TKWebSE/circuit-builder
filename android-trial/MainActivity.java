package io.github.tkwebse.circuitbuilder.trial;

import android.app.Activity;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.*;

import java.io.*;
import android.content.Intent;
import java.nio.charset.StandardCharsets;


public final class MainActivity extends Activity {
    private WebView page;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        page = new WebView(this);
        page.setBackgroundColor(0xff090e1c);
        android.widget.FrameLayout frame = new android.widget.FrameLayout(this);
        frame.addView(page);
        frame.setOnApplyWindowInsetsListener((view, insets) -> {
            view.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                    insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        WebSettings settings = page.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        page.setWebChromeClient(new WebChromeClient());
        WebView.setWebContentsDebuggingEnabled(false);
        page.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                if (req.isForMainFrame() && "https://offline.invalid/index.html".equals(
                        req.getUrl().buildUpon().fragment(null).build().toString())) return false;
                if (req.isForMainFrame() && req.hasGesture() && "https://offline.invalid/index.html".equals(view.getUrl().split("#", 2)[0])) {
                    String url = req.getUrl().toString();
                    if (url.equals("https://offline.invalid/import")) transfer(READ);
                    if (url.equals("https://offline.invalid/export")) transfer(WRITE);
                }
                return true;
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                String root = "https://offline.invalid/";
                if (url.startsWith(root)) {
                    String path = url.substring(root.length()).split("#", 2)[0];
                    if (path.equals("index.html")) {
                        String type = "text/html";
                        try {
                            return new WebResourceResponse(type, "UTF-8", getAssets().open(path));
                        } catch (IOException ignored) { /* fail closed */ }
                    }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        setContentView(frame);
        page.setImportantForAutofill(WebView.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        page.loadUrl("https://offline.invalid/index.html");
    }

    private static final int READ = 31, WRITE = 32, LIMIT = 2 * 1024 * 1024;
    private byte[] pending;
    private boolean busy;

    private void notice(String message) {
        android.widget.Toast.makeText(this, message, android.widget.Toast.LENGTH_LONG).show();
    }

    private void choose(int code) {
        Intent intent = new Intent(code == READ ? Intent.ACTION_OPEN_DOCUMENT : Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.putExtra(Intent.EXTRA_LOCAL_ONLY, true);
        intent.setType(code == READ ? "*/*" : "application/json");
        if (code == WRITE) intent.putExtra(Intent.EXTRA_TITLE, "circuit.json");
        try {
            startActivityForResult(intent, code);
        } catch (RuntimeException e) {
            pending = null;
            busy = false;
            notice("ファイル選択を開始できませんでした");
        }
    }

    private void transfer(int code) {
        if (busy) return;
        busy = true;
        if (code == READ) {
            choose(code);
            return;
        }
        page.evaluateJavascript("trialExport()", value -> {
            try {
                Object json = new org.json.JSONTokener(value).nextValue();
                if (!(json instanceof String)) throw new IOException();
                byte[] bytes = ((String) json).getBytes(StandardCharsets.UTF_8);
                if (bytes.length == 0 || bytes.length > LIMIT) throw new IOException();
                pending = bytes;
                choose(WRITE);
            } catch (Exception e) {
                busy = false;
                notice("書き出せません。内容と2 MiB上限を確認してください");
            }
        });
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != READ && code != WRITE) return;
        byte[] bytes = pending;
        pending = null;
        android.net.Uri uri = data == null ? null : data.getData();
        if (result != RESULT_OK || uri == null) { busy = false; return; }
        if (!busy || !"content".equals(uri.getScheme()) || (code == WRITE && bytes == null)) {
            busy = false;
            notice("もう一度ファイルを選択してください");
            return;
        }
        new Thread(() -> {
            try {
                String encoded = null;
                if (code == WRITE) {
                    try (OutputStream stream = getContentResolver().openOutputStream(uri, "wt")) {
                        stream.write(bytes);
                    }
                } else {
                    try (InputStream stream = getContentResolver().openInputStream(uri);
                         ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                        byte[] buf = new byte[8192];
                        for (int n; (n = stream.read(buf)) != -1;) {
                            if (out.size() + n > LIMIT) throw new IOException();
                            out.write(buf, 0, n);
                        }
                        encoded = android.util.Base64.encodeToString(out.toByteArray(), android.util.Base64.NO_WRAP);
                    }
                }
                String payload = encoded;
                runOnUiThread(() -> {
                    busy = false;
                    if (isDestroyed()) return;
                    if (code == WRITE) notice("JSONを保存しました");
                    else page.evaluateJavascript("trialImport('" + payload + "')", null);
                });
            } catch (Exception e) {
                runOnUiThread(() -> {
                    busy = false;
                    notice("ファイルを処理できません。アクセスと2 MiB上限を確認してください");
                });
            }
        }).start();
    }

    @Override public void onBackPressed() {
        page.evaluateJavascript("!!document.querySelector('dialog[open]')", open -> {
            if ("true".equals(open)) page.evaluateJavascript("document.querySelector('dialog[open]').close()", null);
            else finish();
        });
    }

    @Override protected void onDestroy() {
        if (page.getParent() instanceof ViewGroup) ((ViewGroup) page.getParent()).removeView(page);
        page.destroy();
        super.onDestroy();
    }
}
