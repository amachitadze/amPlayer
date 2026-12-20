package ge.avma.play;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Foreground service: აპის პროცესს ცოცხლად ინახავს ფონზე დაკვრისას, აჩვენებს მედია-შეტყობინებას
 * და ჩაკეტილი ეკრანის ღილაკებს (წინა / დაკვრა-პაუზა / შემდეგი). თავად ხმას WebView უკრავს,
 * ღილაკები ბრძანებას გვერდს უგზავნის (MainActivity.dispatch).
 */
public class PlaybackService extends Service {
    private static final String CHANNEL_ID = "playback";
    private static final int NOTIF_ID = 1;
    private static final String ACTION_REFRESH = "ge.avma.play.REFRESH";
    private static final String ACTION_PREV = "ge.avma.play.PREV";
    private static final String ACTION_TOGGLE = "ge.avma.play.TOGGLE";
    private static final String ACTION_NEXT = "ge.avma.play.NEXT";
    private static final String ACTION_CLOSE = "ge.avma.play.CLOSE";

    private MediaSession session;
    private NotificationManager nm;
    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private boolean inForeground = false;
    private volatile Bitmap art;
    private volatile String artLoadedFor = "";

    /** ვებიდან მონაცემი შეიცვალა (ან დაკვრა დაიწყო/შეწყდა). */
    static void refresh(Context c) {
        // სერვისს ვუშვებთ მხოლოდ დაკვრისას; მანამდე მეტამონაცემი უბრალოდ ინახება NowPlaying-ში
        if (!NowPlaying.playing && !running) return;
        Intent i = new Intent(c, PlaybackService.class).setAction(ACTION_REFRESH);
        try {
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i);
            else c.startService(i);
        } catch (Exception ignored) {
            // ფონიდან გაშვების შეზღუდვა: დაკვრა მაინც გრძელდება, უბრალოდ შეტყობინება არ განახლდება
        }
    }

    private static volatile boolean running = false;

    @Override
    public void onCreate() {
        super.onCreate();
        running = true;
        nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID, getString(R.string.channel_playback), NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
        session = new MediaSession(this, "AvmaPlay");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { MainActivity.dispatch("play"); }
            @Override public void onPause() { MainActivity.dispatch("pause"); }
            @Override public void onStop() { MainActivity.dispatch("pause"); }
            @Override public void onSkipToNext() { MainActivity.dispatch("nexttrack"); }
            @Override public void onSkipToPrevious() { MainActivity.dispatch("previoustrack"); }
        });
        session.setActive(true);

        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "avma:playback");
        wakeLock.setReferenceCounted(false);
        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wm != null) {
            int mode = Build.VERSION.SDK_INT >= 29
                    ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
            wifiLock = wm.createWifiLock(mode, "avma:playback");
            wifiLock.setReferenceCounted(false);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? null : intent.getAction();
        if (ACTION_CLOSE.equals(action)) {
            MainActivity.dispatch("pause");
            NowPlaying.playing = false;
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_PREV.equals(action)) MainActivity.dispatch("previoustrack");
        else if (ACTION_NEXT.equals(action)) MainActivity.dispatch("nexttrack");
        else if (ACTION_TOGGLE.equals(action)) MainActivity.dispatch(NowPlaying.playing ? "pause" : "play");

        update();
        loadArtworkIfNeeded();
        return START_NOT_STICKY;
    }

    private void update() {
        boolean playing = NowPlaying.playing;

        // ლოკები ხელს უშლის CPU-ს/Wi-Fi-ს ჩაძინებას დაკვრისას
        if (playing) {
            if (!wakeLock.isHeld()) wakeLock.acquire(8 * 60 * 60 * 1000L);
            if (wifiLock != null && !wifiLock.isHeld()) wifiLock.acquire();
        } else {
            if (wakeLock.isHeld()) wakeLock.release();
            if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
        }

        session.setMetadata(buildMetadata());
        session.setPlaybackState(new PlaybackState.Builder()
                .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE
                        | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT
                        | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_STOP)
                .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                        PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f)
                .build());

        Notification n = buildNotification(playing);
        if (playing) {
            if (!inForeground) {
                if (Build.VERSION.SDK_INT >= 29) {
                    startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
                } else {
                    startForeground(NOTIF_ID, n);
                }
                inForeground = true;
            } else {
                nm.notify(NOTIF_ID, n);
            }
        } else {
            if (!inForeground && Build.VERSION.SDK_INT >= 26) {
                // startForegroundService() გვავალდებულებს startForeground-ს 5 წამში
                if (Build.VERSION.SDK_INT >= 29) {
                    startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
                } else {
                    startForeground(NOTIF_ID, n);
                }
            }
            // პაუზაზე შეტყობინება რჩება (ჩამოსაშლელი), მაგრამ სერვისი აღარ არის foreground
            stopForeground(STOP_FOREGROUND_DETACH);
            inForeground = false;
            nm.notify(NOTIF_ID, buildNotification(false));
        }
    }

    private MediaMetadata buildMetadata() {
        MediaMetadata.Builder b = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, NowPlaying.title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, NowPlaying.artist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, NowPlaying.album);
        Bitmap a = art;
        if (a != null) b.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, a);
        return b.build();
    }

    private Notification buildNotification(boolean playing) {
        Intent open = new Intent(this, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        PendingIntent contentIntent = PendingIntent.getActivity(
                this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        Notification.Builder b = new Notification.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_music)
                .setContentTitle(NowPlaying.title)
                .setContentText(NowPlaying.artist.isEmpty() ? NowPlaying.album : NowPlaying.artist)
                .setContentIntent(contentIntent)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true)
                .setOngoing(playing)
                .setShowWhen(false)
                .setDeleteIntent(servicePi(ACTION_CLOSE))
                .addAction(action(android.R.drawable.ic_media_previous, R.string.action_previous, ACTION_PREV))
                .addAction(playing
                        ? action(android.R.drawable.ic_media_pause, R.string.action_pause, ACTION_TOGGLE)
                        : action(android.R.drawable.ic_media_play, R.string.action_play, ACTION_TOGGLE))
                .addAction(action(android.R.drawable.ic_media_next, R.string.action_next, ACTION_NEXT))
                .setStyle(new Notification.MediaStyle()
                        .setMediaSession(session.getSessionToken())
                        .setShowActionsInCompactView(0, 1, 2));
        Bitmap a = art;
        if (a != null) b.setLargeIcon(a);
        return b.build();
    }

    private Notification.Action action(int icon, int title, String act) {
        return new Notification.Action.Builder(Icon.createWithResource(this, icon), getString(title), servicePi(act)).build();
    }

    private PendingIntent servicePi(String act) {
        Intent i = new Intent(this, PlaybackService.class).setAction(act);
        return PendingIntent.getService(this, act.hashCode(), i,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** სურათი ცალკე ნაკადში იტვირთება (მხოლოდ https, ზომა შეზღუდულია) */
    private void loadArtworkIfNeeded() {
        final String url = NowPlaying.artworkUrl;
        if (url.isEmpty()) { art = null; artLoadedFor = ""; return; }
        if (url.equals(artLoadedFor)) return;
        artLoadedFor = url;
        new Thread(() -> {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                if (c.getContentLengthLong() > 5_000_000L) return;
                try (InputStream in = c.getInputStream()) {
                    BitmapFactory.Options o = new BitmapFactory.Options();
                    o.inSampleSize = 2;
                    Bitmap bmp = BitmapFactory.decodeStream(in, null, o);
                    if (bmp != null && url.equals(NowPlaying.artworkUrl)) {
                        art = bmp;
                        if (running) update();
                    }
                }
            } catch (Exception ignored) {
            } finally {
                if (c != null) c.disconnect();
            }
        }, "avma-art").start();
    }

    @Override
    public void onDestroy() {
        running = false;
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
        if (session != null) { session.setActive(false); session.release(); }
        nm.cancel(NOTIF_ID);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}
