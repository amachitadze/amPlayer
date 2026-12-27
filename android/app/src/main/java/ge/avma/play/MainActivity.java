package ge.avma.play;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.widget.EditText;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.provider.DocumentsContract;
import android.database.Cursor;
import java.util.ArrayList;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.lang.ref.WeakReference;

/**
 * avma play-ის გარსი: ხსნის music.avma.ge-ს WebView-ში და ფონზე დაკვრას უზრუნველყოფს
 * PlaybackService-ით (foreground service + შეტყობინება + ჩაკეტილი ეკრანის ღილაკები).
 */
public class MainActivity extends Activity {
    static final String START_URL = "https://music.avma.ge/";
    private static final String HOST = "music.avma.ge";
    private static final int REQ_FILE = 1;
    private static final int REQ_TREE = 2;
    private volatile boolean pickFolderNext = false;
    private static final int REQ_NOTIFICATIONS = 2;
    private static final int TEST_NOTIF_ID = 77;
    static final String EXTRA_ACTION = "avma_action";
    private static volatile String pendingAction = null;

    private static WeakReference<MainActivity> instance = new WeakReference<>(null);
    private static final Handler MAIN = new Handler(Looper.getMainLooper());

    static boolean isAlive() { return instance.get() != null; }

    private AvmaWebView web;
    private FrameLayout root;
    private View customView;
    private WebChromeClient.CustomViewCallback customViewCallback;
    private ValueCallback<Uri[]> filePathCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        instance = new WeakReference<>(this);

        root = new FrameLayout(this);
        setContentView(root);

        web = new AvmaWebView(this);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setupWebView(web);

        if (getIntent() != null && getIntent().hasExtra(EXTRA_ACTION)) pendingAction = getIntent().getStringExtra(EXTRA_ACTION);
        if (savedInstanceState != null) {
            web.restoreState(savedInstanceState);
        } else {
            web.loadUrl(urlFromIntent(getIntent()));
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent != null && intent.hasExtra(EXTRA_ACTION)) {
            dispatch(intent.getStringExtra(EXTRA_ACTION));
            intent.removeExtra(EXTRA_ACTION);
        }
        if (intent != null && (Intent.ACTION_SEND.equals(intent.getAction())
                || Intent.ACTION_VIEW.equals(intent.getAction()))) {
            web.loadUrl(urlFromIntent(intent));
        }
    }

    /** გაზიარებული ტექსტი / ბმული გადადის საიტზე ისევე, როგორც PWA-ს share_target-ში */
    private String urlFromIntent(Intent intent) {
        if (intent == null) return START_URL;
        if (Intent.ACTION_SEND.equals(intent.getAction())) {
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            if (text != null && !text.isEmpty()) {
                return START_URL + "?text=" + Uri.encode(text);
            }
        } else if (Intent.ACTION_VIEW.equals(intent.getAction()) && intent.getData() != null) {
            Uri d = intent.getData();
            if (HOST.equals(d.getHost()) && "https".equals(d.getScheme())) return d.toString();
        }
        return START_URL;
    }

    private void setupWebView(WebView w) {
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE); // პოდკასტების http:// აუდიო ფაილებისთვის
        s.setSupportMultipleWindows(false);
        // "; wv" მარკერის მოხსნა: YouTube ჩაშენებულ ფლეერს ჩვეულებრივ Chrome-ად ხედავს
        String ua = s.getUserAgentString().replace("; wv", "");
        s.setUserAgentString(ua + " AvmaPlayApp/1");

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(w, true);

        w.addJavascriptInterface(new Bridge(), "AvmaNative");

        w.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                String host = u.getHost() == null ? "" : u.getHost();
                boolean https = "https".equals(u.getScheme());
                // საკუთარი საიტი და YouTube-ის ფლეერი რჩება აპში, დანარჩენი იხსნება ბრაუზერში
                if (https && (host.equals(HOST) || host.endsWith(".youtube.com")
                        || host.equals("youtube.com") || host.endsWith(".youtube-nocookie.com")
                        || host.endsWith(".google.com") || host.endsWith(".gstatic.com"))) {
                    return false;
                }
                if (!request.isForMainFrame()) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception ignored) { }
                return true;
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                injectVisibilitySpoof(view);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                injectVisibilitySpoof(view);
                final String pa = pendingAction;
                if (pa != null) {
                    pendingAction = null;
                    MAIN.postDelayed(() -> dispatch(pa), 1800);
                }
            }
        });

        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) { callback.onCustomViewHidden(); return; }
                customView = view;
                customViewCallback = callback;
                root.addView(view, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                web.setVisibility(View.INVISIBLE);
                getWindow().getDecorView().setSystemUiVisibility(
                        View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
            }

            @Override
            public void onHideCustomView() {
                if (customView == null) return;
                root.removeView(customView);
                customView = null;
                web.setVisibility(View.VISIBLE);
                getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
                if (customViewCallback != null) customViewCallback.onCustomViewHidden();
            }

            // alert / confirm / prompt: WebView-ში თავისით არ ჩანს, ამიტომ ნატიური დიალოგებით ვაჩვენებთ
            @Override
            public boolean onJsAlert(WebView view, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(message)
                        .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm())
                        .setOnCancelListener(d -> result.cancel()).show();
                return true;
            }

            @Override
            public boolean onJsConfirm(WebView view, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(message)
                        .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm())
                        .setNegativeButton(android.R.string.cancel, (d, w) -> result.cancel())
                        .setOnCancelListener(d -> result.cancel()).show();
                return true;
            }

            @Override
            public boolean onJsPrompt(WebView view, String url, String message, String def, final JsPromptResult result) {
                final EditText input = new EditText(MainActivity.this);
                input.setText(def == null ? "" : def);
                new AlertDialog.Builder(MainActivity.this).setMessage(message).setView(input)
                        .setPositiveButton(android.R.string.ok, (d, w) -> result.confirm(input.getText().toString()))
                        .setNegativeButton(android.R.string.cancel, (d, w) -> result.cancel())
                        .setOnCancelListener(d -> result.cancel()).show();
                return true;
            }

            // <input type="file"> (ლოკალური მუსიკის არჩევა)
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                try {
                    if (pickFolderNext) {
                        pickFolderNext = false;
                        startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), REQ_TREE);
                        return true;
                    }
                    boolean audio = false;
                    String[] types = params.getAcceptTypes();
                    if (types != null) for (String t : types) if (t != null && t.startsWith("audio")) audio = true;
                    if (audio) {
                        // "audio/*" + ".mp3" ნარევი ზოგ არჩევანში ფაილებს ბლოკავდა — მხოლოდ MIME ვაძლევთ
                        Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        pick.addCategory(Intent.CATEGORY_OPENABLE);
                        pick.setType("audio/*");
                        pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                        startActivityForResult(pick, REQ_FILE);
                    } else {
                        startActivityForResult(params.createIntent(), REQ_FILE);
                    }
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                request.deny(); // მიკროფონი/კამერა არ გვჭირდება
            }
        });
    }

    /** document.hidden/visibilityState მუდმივად "ხილულია" (ზედა დონის გვერდისთვის) */
    private void injectVisibilitySpoof(WebView v) {
        v.evaluateJavascript(
                "(function(){try{if(window.__avmaVis)return;window.__avmaVis=1;"
                        + "Object.defineProperty(document,'hidden',{get:function(){return false}});"
                        + "Object.defineProperty(document,'visibilityState',{get:function(){return 'visible'}});"
                        + "document.addEventListener('visibilitychange',function(e){e.stopImmediatePropagation()},true);"
                        + "}catch(e){}})();", null);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE) {
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(
                        WebChromeClient.FileChooserParams.parseResult(resultCode, data));
                filePathCallback = null;
            }
            return;
        }
        if (requestCode == REQ_TREE) {
            final ValueCallback<Uri[]> cb = filePathCallback;
            filePathCallback = null;
            if (cb == null) return;
            if (resultCode != RESULT_OK || data == null || data.getData() == null) { cb.onReceiveValue(null); return; }
            final Uri tree = data.getData();
            new Thread(() -> {
                final ArrayList<Uri> out = new ArrayList<>();
                try { walkTree(tree, DocumentsContract.getTreeDocumentId(tree), out, 0); } catch (Exception ignored) {}
                runOnUiThread(() -> cb.onReceiveValue(out.isEmpty() ? null : out.toArray(new Uri[0])));
            }).start();
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onBackPressed() {
        if (customView != null) {
            web.getWebChromeClient().onHideCustomView();
        } else if (web.canGoBack()) {
            web.goBack();
        } else {
            moveTaskToBack(true); // დახურვის ნაცვლად ფონში გადადის: მუსიკა გრძელდება
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    // ᲨᲔᲜᲘᲨᲕᲜᲐ: onPause/onStop-ში web.onPause() ს განზრახ არ ვუძახებთ — ის დაკვრას გააჩერებდა.

    @Override
    protected void onResume() {
        super.onResume();
        emit("avma:resume"); // სისტემური პარამეტრებიდან დაბრუნება: სტატუსები თავიდან შემოწმდეს
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        emit("avma:resume");
    }

    /** ვებ გვერდზე მოვლენის გაგზავნა */
    private void emit(final String event) {
        MAIN.post(() -> {
            if (web != null) web.evaluateJavascript("window.dispatchEvent(new Event('" + event + "'))", null);
        });
    }

    // ── ნებართვები და შეტყობინებები ───────────────────────────────────────────
    private boolean notificationsOn() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || !nm.areNotificationsEnabled()) return false;
        NotificationChannel ch = nm.getNotificationChannel(PlaybackService.CHANNEL_ID);
        return ch == null || ch.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    private boolean batteryUnrestricted() {
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        return pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
    }

    private void open(Intent i) {
        try {
            startActivity(i);
        } catch (Exception e) {
            try { startActivity(appDetails()); } catch (Exception ignored) { }
        }
    }

    private Intent appDetails() {
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
    }

    /** ჯერ სისტემური ფანჯარა; თუ მომხმარებელმა უარი უკვე საბოლოოდ თქვა — პარამეტრები */
    private void askNotifications() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            SharedPreferences p = getSharedPreferences("avma", Context.MODE_PRIVATE);
            if (!p.getBoolean("notifAsked", false)
                    || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) {
                p.edit().putBoolean("notifAsked", true).apply();
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFICATIONS);
                return;
            }
        }
        open(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
    }

    private void askBattery() {
        if (batteryUnrestricted()) {
            open(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
        } else {
            open(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + getPackageName())));
        }
    }

    /** სატესტო შეტყობინება იმავე არხით, რომელსაც დაკვრა იყენებს */
    private boolean postTest() {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || !notificationsOn()) return false;
        nm.createNotificationChannel(new NotificationChannel(PlaybackService.CHANNEL_ID,
                getString(R.string.channel_playback), NotificationManager.IMPORTANCE_LOW));
        nm.notify(TEST_NOTIF_ID, new Notification.Builder(this, PlaybackService.CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_music)
                .setContentTitle("AvMa Play")
                .setContentText(getString(R.string.test_notification))
                .setTimeoutAfter(60000)
                .setAutoCancel(true)
                .build());
        return true;
    }

    @Override
    protected void onDestroy() {
        NowPlaying.playing = false;
        WidgetUpdater.update(this);
        if (instance.get() == this) instance = new WeakReference<>(null);
        stopService(new Intent(this, PlaybackService.class));
        if (web != null) {
            root.removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }

    // ── სერვისიდან გვერდზე ბრძანების გადაცემა ───────────────────────────────
    static void dispatch(final String action) {
        MAIN.post(() -> {
            MainActivity a = instance.get();
            if (a == null || a.web == null) return;
            a.web.evaluateJavascript(
                    "window.__avmaNative&&window.__avmaNative.dispatch('" + action + "')", null);
        });
    }

    // ── JS ხიდი (window.AvmaNative) ──────────────────────────────────────────
    /** საქაღალდის (და ქვესაქაღალდეების) აუდიო ფაილების შეგროვება */
    private void walkTree(Uri tree, String docId, ArrayList<Uri> out, int depth) {
        if (depth > 6 || out.size() >= 3000) return;
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, docId);
        try (Cursor cur = getContentResolver().query(children, new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_MIME_TYPE,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            if (cur == null) return;
            while (cur.moveToNext()) {
                String id = cur.getString(0), mime = cur.getString(1), name = cur.getString(2);
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    walkTree(tree, id, out, depth + 1);
                } else if ((mime != null && mime.startsWith("audio/"))
                        || (name != null && name.toLowerCase().matches(".*\\.(mp3|wav|ogg|m4a|flac|aac|opus|weba)"))) {
                    out.add(DocumentsContract.buildDocumentUriUsingTree(tree, id));
                }
            }
        }
    }

    private final class Bridge {
        @JavascriptInterface
        public void pickFolderNext() { pickFolderNext = true; }

        @JavascriptInterface
        public int getVersion() { return 2; }

        @JavascriptInterface
        public int getVersionCode() {
            try {
                android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                return (int) (android.os.Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode);
            } catch (Exception e) { return 0; }
        }

        /** რეჟიმი (youtube/radio/podcast/local...) და ძილის ტაიმერის მდგომარეობა — ვიჯეტისთვის */
        @JavascriptInterface
        public void setState(String mode, boolean sleep) {
            NowPlaying.mode = mode == null ? "" : (mode.length() > 30 ? mode.substring(0, 30) : mode);
            NowPlaying.sleep = sleep;
            WidgetUpdater.update(MainActivity.this);
        }

        /** ნებართვების მდგომარეობა (JSON) */
        @JavascriptInterface
        public String getStatus() {
            try {
                return new org.json.JSONObject()
                        .put("notifications", notificationsOn())
                        .put("battery", batteryUnrestricted())
                        .put("manufacturer", Build.MANUFACTURER == null ? "" : Build.MANUFACTURER.toLowerCase())
                        .toString();
            } catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public void requestNotifications() { MAIN.post(MainActivity.this::askNotifications); }

        @JavascriptInterface
        public void requestBattery() { MAIN.post(MainActivity.this::askBattery); }

        @JavascriptInterface
        public void openAppSettings() { MAIN.post(() -> open(appDetails())); }

        @JavascriptInterface
        public boolean sendTestNotification() { return postTest(); }

        @JavascriptInterface
        public void updateMetadata(String title, String artist, String album, String artworkUrl) {
            NowPlaying.set(title, artist, album, artworkUrl);
            PlaybackService.refresh(MainActivity.this);
            WidgetUpdater.trackChanged(MainActivity.this);
        }

        @JavascriptInterface
        public void setPlaying(final boolean playing) {
            NowPlaying.playing = playing;
            PlaybackService.refresh(MainActivity.this);
            WidgetUpdater.update(MainActivity.this);
        }
    }
}
