package fr.foyer.plantes;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.concurrent.TimeUnit;

public class MainActivity extends Activity {
    private static final int REQ_FILE = 1;
    private WebView web;
    private ValueCallback<Uri[]> pending;
    private Uri cameraUri;
    private String pendingLink;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (pending != null) pending.onReceiveValue(null);
                pending = cb;
                Intent camera = null;
                try {
                    File dir = new File(getCacheDir(), "photos");
                    dir.mkdirs();
                    File f = new File(dir, "photo_" + System.currentTimeMillis() + ".jpg");
                    cameraUri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", f);
                    camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                    camera.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
                    camera.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                } catch (Exception e) {
                    cameraUri = null;
                }
                Intent gallery = new Intent(Intent.ACTION_GET_CONTENT);
                gallery.addCategory(Intent.CATEGORY_OPENABLE);
                gallery.setType("image/*");
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) gallery.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                Intent chooser;
                if (p.isCaptureEnabled() && camera != null) {
                    chooser = Intent.createChooser(camera, "Prendre une photo");
                    chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{gallery});
                } else {
                    chooser = Intent.createChooser(gallery, "Choisir une photo");
                    if (camera != null) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera});
                }
                try {
                    startActivityForResult(chooser, REQ_FILE);
                } catch (Exception e) {
                    pending = null;
                    return false;
                }
                return true;
            }
        });

        readLink(getIntent());
        web.addJavascriptInterface(new Bridge(), "Android");
        web.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");

        if (Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 2);
        }
        PeriodicWorkRequest daily = new PeriodicWorkRequest.Builder(ReminderWorker.class, 1, TimeUnit.DAYS)
                .setInitialDelay(ReminderWorker.delayUntilMorning(), TimeUnit.MILLISECONDS)
                .build();
        WorkManager.getInstance(this).enqueueUniquePeriodicWork("rappels", ExistingPeriodicWorkPolicy.KEEP, daily);
    }

    /** Lien nosplantes://foyer?c=… ouvert depuis un QR code ou un message. */
    private void readLink(Intent i) {
        if (i != null && i.getData() != null && "nosplantes".equals(i.getData().getScheme())) pendingLink = i.getData().toString();
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        readLink(i);
        if (pendingLink != null && web != null) {
            String js = "window.__importLink&&window.__importLink(" + JSONObject.quote(pendingLink) + ")";
            pendingLink = null;
            web.evaluateJavascript(js, null);
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_FILE || pending == null) return;
        Uri[] result = null;
        if (res == RESULT_OK) {
            if (data != null && data.getClipData() != null && data.getClipData().getItemCount() > 0) {
                int n = data.getClipData().getItemCount();
                result = new Uri[n];
                for (int i = 0; i < n; i++) result[i] = data.getClipData().getItemAt(i).getUri();
            } else if (data != null && data.getData() != null) result = new Uri[]{data.getData()};
            else if (cameraUri != null) result = new Uri[]{cameraUri};
        }
        pending.onReceiveValue(result);
        pending = null;
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onBack&&window.onBack()", v -> {
            if (!"true".equals(v)) {
                if (web.canGoBack()) web.goBack(); else MainActivity.super.onBackPressed();
            }
        });
    }

    private void callJs(String fn, String id, String json) {
        String js = "window." + fn + "(" + JSONObject.quote(id) + "," + JSONObject.quote(json) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    /** Fonctions appelées depuis la page. */
    public class Bridge {
        /** Ancienne signature, gardée pour compatibilité : une image, identification de l'espèce. */
        @JavascriptInterface
        public void identify(final String reqId, final String base64Jpeg, final String apiKey) {
            identifyMany(reqId, "all", "[\"" + base64Jpeg.replace("\n", "") + "\"]", apiKey);
        }

        /**
         * Appel Pl@ntNet côté natif (évite les blocages CORS).
         * kind : "all" pour reconnaître l'espèce, "diseases" pour le diagnostic de maladies.
         * imagesJson : tableau JSON d'images JPEG en base64 (5 au maximum).
         */
        @JavascriptInterface
        public void identifyMany(final String reqId, final String kind, final String imagesJson, final String apiKey) {
            new Thread(() -> {
                try {
                    org.json.JSONArray imgs = new org.json.JSONArray(imagesJson);
                    String path = "diseases".equals(kind) ? "v2/diseases/identify" : "v2/identify/all";
                    String boundary = "----plantes" + System.currentTimeMillis();
                    URL url = new URL("https://my-api.plantnet.org/" + path + "?include-related-images=false&no-reject=false&nb-results=5&lang=fr&api-key="
                            + URLEncoder.encode(apiKey, "UTF-8"));
                    HttpURLConnection c = (HttpURLConnection) url.openConnection();
                    c.setConnectTimeout(20000);
                    c.setReadTimeout(60000);
                    c.setDoOutput(true);
                    c.setRequestMethod("POST");
                    c.setRequestProperty("Content-Type", "multipart/form-data; boundary=" + boundary);
                    DataOutputStream out = new DataOutputStream(c.getOutputStream());
                    int n = Math.min(5, imgs.length());
                    for (int i = 0; i < n; i++) {
                        out.writeBytes("--" + boundary + "\r\nContent-Disposition: form-data; name=\"organs\"\r\n\r\nauto\r\n");
                    }
                    for (int i = 0; i < n; i++) {
                        byte[] img = Base64.decode(imgs.getString(i), Base64.DEFAULT);
                        out.writeBytes("--" + boundary + "\r\nContent-Disposition: form-data; name=\"images\"; filename=\"plante" + i + ".jpg\"\r\nContent-Type: image/jpeg\r\n\r\n");
                        out.write(img);
                        out.writeBytes("\r\n");
                    }
                    out.writeBytes("--" + boundary + "--\r\n");
                    out.flush();
                    out.close();
                    int code = c.getResponseCode();
                    InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
                    String body = read(in);
                    JSONObject wrap = new JSONObject();
                    wrap.put("status", code);
                    wrap.put("body", body);
                    callJs("__identifyDone", reqId, wrap.toString());
                } catch (Exception e) {
                    try {
                        JSONObject wrap = new JSONObject();
                        wrap.put("status", 0);
                        wrap.put("body", String.valueOf(e.getMessage()));
                        callJs("__identifyDone", reqId, wrap.toString());
                    } catch (Exception ignored) {}
                }
            }).start();
        }

        /** Lit un flux d'actualités (RSS) pour la section Découvertes. Seuls les sites prévus sont permis. */
        @JavascriptInterface
        public void fetchFeed(final String reqId, final String feedUrl) {
            new Thread(() -> {
                try {
                    URL url = new URL(feedUrl);
                    String h = url.getHost();
                    if (!"https".equals(url.getProtocol()) || !(h.equals("news.google.com") || h.equals("www.jardiner-malin.fr") || h.equals("www.sciencesetavenir.fr")))
                        throw new Exception("site non permis");
                    HttpURLConnection c = (HttpURLConnection) url.openConnection();
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(20000);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) NosPlantes");
                    int code = c.getResponseCode();
                    String body = code < 400 ? read(c.getInputStream()) : "";
                    JSONObject wrap = new JSONObject();
                    wrap.put("status", code);
                    wrap.put("body", body);
                    callJs("__feedDone", reqId, wrap.toString());
                } catch (Exception e) {
                    try {
                        JSONObject wrap = new JSONObject();
                        wrap.put("status", 0);
                        wrap.put("body", "");
                        callJs("__feedDone", reqId, wrap.toString());
                    } catch (Exception ignored) {}
                }
            }).start();
        }

        /**
         * Lecture JSON (GET) côté natif pour éviter les blocages CORS : météo Open-Meteo et base de plantes Perenual.
         * Seuls ces sites sont permis.
         */
        @JavascriptInterface
        public void fetchJson(final String reqId, final String address) {
            new Thread(() -> {
                JSONObject wrap = new JSONObject();
                try {
                    URL url = new URL(address);
                    String h = url.getHost();
                    if (!"https".equals(url.getProtocol()) || !(h.equals("api.open-meteo.com") || h.equals("geocoding-api.open-meteo.com") || h.equals("perenual.com")))
                        throw new Exception("site non permis");
                    HttpURLConnection c = (HttpURLConnection) url.openConnection();
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(20000);
                    c.setRequestProperty("User-Agent", "NosPlantes (Android)");
                    c.setRequestProperty("Accept", "application/json");
                    int code = c.getResponseCode();
                    InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
                    wrap.put("status", code);
                    wrap.put("body", in == null ? "" : read(in));
                } catch (Exception e) {
                    try {
                        wrap.put("status", 0);
                        wrap.put("body", String.valueOf(e.getMessage()));
                    } catch (Exception ignored) {}
                }
                callJs("__jsonDone", reqId, wrap.toString());
            }).start();
        }

        /** Lien d'invitation reçu au démarrage, lu une seule fois par la page. */
        @JavascriptInterface
        public String takeLink() {
            String s = pendingLink;
            pendingLink = null;
            return s == null ? "" : s;
        }

        /** Ouvre le menu de partage d'Android avec un texte (SMS, WhatsApp, Messenger…). */
        @JavascriptInterface
        public void shareText(String text) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_TEXT, text);
                try { startActivity(Intent.createChooser(i, "Envoyer le code du foyer")); } catch (Exception ignored) {}
            });
        }

        /** Partage le fichier APK de l'app elle-même (Quick Share, WhatsApp, Drive…). */
        @JavascriptInterface
        public boolean shareApp() {
            try {
                File dir = new File(getCacheDir(), "share");
                dir.mkdirs();
                File out = new File(dir, "nos-plantes.apk");
                try (InputStream in = new FileInputStream(getApplicationInfo().sourceDir); FileOutputStream o = new FileOutputStream(out)) {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                }
                Uri u = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", out);
                runOnUiThread(() -> {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("application/vnd.android.package-archive");
                    i.putExtra(Intent.EXTRA_STREAM, u);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try { startActivity(Intent.createChooser(i, "Partager l'app Nos plantes")); } catch (Exception ignored) {}
                });
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        /** Scanne un QR code avec le lecteur de Google Play (aucune autorisation caméra nécessaire). */
        @JavascriptInterface
        public void scanQr(final String reqId) {
            runOnUiThread(() -> {
                try {
                    GmsBarcodeScannerOptions o = new GmsBarcodeScannerOptions.Builder()
                            .setBarcodeFormats(Barcode.FORMAT_QR_CODE).build();
                    GmsBarcodeScanning.getClient(MainActivity.this, o).startScan()
                            .addOnSuccessListener(b -> scanDone(reqId, true, b.getRawValue()))
                            .addOnCanceledListener(() -> scanDone(reqId, false, "annule"))
                            .addOnFailureListener(e -> scanDone(reqId, false, String.valueOf(e.getMessage())));
                } catch (Exception e) {
                    scanDone(reqId, false, String.valueOf(e.getMessage()));
                }
            });
        }

        private void scanDone(String reqId, boolean ok, String text) {
            try {
                JSONObject w = new JSONObject();
                w.put("ok", ok);
                w.put("text", text == null ? "" : text);
                callJs("__scanDone", reqId, w.toString());
            } catch (Exception ignored) {}
        }

        /** La page envoie le planning des soins pour les rappels quotidiens. */
        @JavascriptInterface
        public void saveSchedule(String json) {
            SharedPreferences p = getSharedPreferences("plantes", MODE_PRIVATE);
            p.edit().putString("schedule", json).apply();
        }

        /** Couleur des barres système, selon le thème choisi dans Personnalisation. */
        @JavascriptInterface
        public void setBarColor(final String hex) {
            runOnUiThread(() -> {
                try {
                    int c = android.graphics.Color.parseColor(hex);
                    getWindow().setStatusBarColor(c);
                    getWindow().setNavigationBarColor(c);
                    getWindow().getDecorView().setBackgroundColor(c);
                } catch (Exception ignored) {}
            });
        }

        /** Taille du texte choisie dans Personnalisation (100 = normale). */
        @JavascriptInterface
        public void setTextZoom(final int percent) {
            runOnUiThread(() -> {
                try { web.getSettings().setTextZoom(Math.max(80, Math.min(160, percent))); } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public String version() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception e) {
                return "";
            }
        }
    }

    static String read(InputStream in) throws Exception {
        if (in == null) return "";
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        in.close();
        return b.toString("UTF-8");
    }
}
