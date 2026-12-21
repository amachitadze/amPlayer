package ge.avma.play;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Shader;
import android.graphics.SweepGradient;
import android.widget.RemoteViews;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * მთავარი ეკრანის ვიჯეტები (პატარა 2×2, საშუალო 4×2, ვიწრო 4×1).
 * ყველა ზომა ერთსა და იმავე მდგომარეობას (NowPlaying) აჩვენებს: დისკს ტრეკის ყდით და აქცენტის ფერით.
 */
final class WidgetUpdater {
    static final String ACT_PREV = "ge.avma.play.W_PREV";
    static final String ACT_TOGGLE = "ge.avma.play.W_TOGGLE";
    static final String ACT_NEXT = "ge.avma.play.W_NEXT";
    static final String ACT_SLEEP = "ge.avma.play.W_SLEEP";
    static final String ACT_CAR = "ge.avma.play.W_CAR";

    private static final int NEUTRAL = 0xFF32353F;
    private static final Object LOCK = new Object();
    private static volatile Bitmap art;
    private static volatile String artFor = "";
    private static volatile int accent = NEUTRAL;

    private WidgetUpdater() { }

    /** ტრეკი შეიცვალა: სურათს ვტვირთავთ და ვიჯეტებს ვაახლებთ */
    static void trackChanged(Context ctx) {
        final Context c = ctx.getApplicationContext();
        final String url = NowPlaying.artworkUrl;
        if (url.isEmpty()) {
            art = null; artFor = ""; accent = NEUTRAL;
        } else if (!url.equals(artFor)) {
            artFor = url;
            new Thread(() -> {
                HttpURLConnection h = null;
                try {
                    h = (HttpURLConnection) new URL(url).openConnection();
                    h.setConnectTimeout(8000);
                    h.setReadTimeout(8000);
                    if (h.getContentLengthLong() > 5_000_000L) return;
                    try (InputStream in = h.getInputStream()) {
                        BitmapFactory.Options o = new BitmapFactory.Options();
                        o.inSampleSize = 2;
                        Bitmap b = BitmapFactory.decodeStream(in, null, o);
                        if (b != null && url.equals(NowPlaying.artworkUrl)) {
                            art = b;
                            accent = accentOf(b);
                            update(c);
                        }
                    }
                } catch (Exception ignored) {
                } finally {
                    if (h != null) h.disconnect();
                }
            }, "avma-widget-art").start();
        }
        update(c);
    }

    static void update(Context ctx) {
        final Context c = ctx.getApplicationContext();
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        synchronized (LOCK) {
            push(c, m, AvmaWidgetSmall.class, R.layout.widget_small, 0);
            push(c, m, AvmaWidgetMedium.class, R.layout.widget_medium, 1);
            push(c, m, AvmaWidgetWide.class, R.layout.widget_wide, 2);
        }
    }

    private static void push(Context c, AppWidgetManager m, Class<?> cls, int layout, int kind) {
        int[] ids = m.getAppWidgetIds(new ComponentName(c, cls));
        if (ids == null || ids.length == 0) return;
        m.updateAppWidget(ids, build(c, layout, kind));
    }

    private static RemoteViews build(Context c, int layout, int kind) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        final int ac = accent;
        final boolean playing = NowPlaying.playing;
        int discPx = kind == 0 ? 360 : kind == 1 ? 300 : 150;
        v.setImageViewBitmap(R.id.w_disc, disc(discPx, art, ac));
        v.setImageViewBitmap(R.id.w_play, playButton(120, ac, playing));
        v.setOnClickPendingIntent(R.id.w_root, openApp(c, null));
        v.setOnClickPendingIntent(R.id.w_play, action(c, ACT_TOGGLE));

        if (kind != 0) {
            v.setTextViewText(R.id.w_title, NowPlaying.title);
            v.setTextViewText(R.id.w_artist, NowPlaying.artist.isEmpty() ? NowPlaying.album : NowPlaying.artist);
            v.setInt(R.id.w_prev, "setColorFilter", 0xFF111827);
            v.setInt(R.id.w_next, "setColorFilter", 0xFF111827);
            v.setOnClickPendingIntent(R.id.w_prev, action(c, ACT_PREV));
            v.setOnClickPendingIntent(R.id.w_next, action(c, ACT_NEXT));
        }
        if (kind == 1) {
            v.setTextViewText(R.id.w_mode, modeLabel(c));
            v.setTextColor(R.id.w_mode, ac);
            v.setInt(R.id.w_sleep, "setColorFilter", NowPlaying.sleep ? ac : 0xFF9CA3AF);
            v.setInt(R.id.w_car, "setColorFilter", 0xFF9CA3AF);
            v.setOnClickPendingIntent(R.id.w_sleep, action(c, ACT_SLEEP));
            v.setOnClickPendingIntent(R.id.w_car, openApp(c, "car"));
        }
        return v;
    }

    private static String modeLabel(Context c) {
        String m = NowPlaying.mode;
        String s;
        switch (m) {
            case "youtube": case "youtube_search": s = "YouTube"; break;
            case "radio": case "world_radio": s = "რადიო"; break;
            case "podcast": s = "პოდკასტი"; break;
            case "local": s = "ფაილები"; break;
            default: s = "AVMA PLAY";
        }
        return s.toUpperCase();
    }

    private static PendingIntent action(Context c, String act) {
        Intent i = new Intent(c, WidgetActionReceiver.class).setAction(act);
        return PendingIntent.getBroadcast(c, act.hashCode(), i,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static PendingIntent openApp(Context c, String avmaAction) {
        Intent i = new Intent(c, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        if (avmaAction != null) i.putExtra(MainActivity.EXTRA_ACTION, avmaAction);
        return PendingIntent.getActivity(c, avmaAction == null ? 100 : 101, i,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    // ── ხატვა ────────────────────────────────────────────────────────────────

    /** ყდის ყველაზე ცოცხალი ფერი (არ არის ძალიან ღია, რომ თეთრზე ჩანდეს) */
    static int accentOf(Bitmap bmp) {
        try {
            Bitmap s = Bitmap.createScaledBitmap(bmp, 24, 24, true);
            float[] hsv = new float[3];
            float best = 0.14f;
            int bc = NEUTRAL;
            for (int y = 0; y < 24; y++) {
                for (int x = 0; x < 24; x++) {
                    Color.colorToHSV(s.getPixel(x, y), hsv);
                    float score = hsv[1] * hsv[2];
                    if (hsv[2] > 0.3f && score > best) {
                        best = score;
                        float[] h2 = {hsv[0], Math.min(1f, hsv[1]), Math.min(hsv[2], 0.82f)};
                        bc = Color.HSVToColor(h2);
                    }
                }
            }
            return bc;
        } catch (Exception e) {
            return NEUTRAL;
        }
    }

    static Bitmap disc(int s, Bitmap label, int ac) {
        Bitmap b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        float r = s / 2f;
        p.setColor(0xFF15161A);
        c.drawCircle(r, r, r - 1, p);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(Math.max(1f, s / 220f));
        p.setColor(0x16FFFFFF);
        for (float rr = r * 0.44f; rr < r - 3; rr += r * 0.075f) c.drawCircle(r, r, rr, p);
        p.setStyle(Paint.Style.FILL);
        p.setShader(new SweepGradient(r, r,
                new int[]{0x00FFFFFF, 0x26FFFFFF, 0x00FFFFFF, 0x26FFFFFF, 0x00FFFFFF},
                new float[]{0f, 0.12f, 0.5f, 0.62f, 1f}));
        c.drawCircle(r, r, r - 1, p);
        p.setShader(null);

        float lr = r * 0.4f;
        if (label != null) {
            int side = Math.max(2, (int) (lr * 2));
            int min = Math.min(label.getWidth(), label.getHeight());
            Bitmap sq = Bitmap.createBitmap(label,
                    (label.getWidth() - min) / 2, (label.getHeight() - min) / 2, min, min);
            Bitmap sc = Bitmap.createScaledBitmap(sq, side, side, true);
            BitmapShader sh = new BitmapShader(sc, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
            Matrix mx = new Matrix();
            mx.setTranslate(r - side / 2f, r - side / 2f);
            sh.setLocalMatrix(mx);
            p.setShader(sh);
            c.drawCircle(r, r, lr, p);
            p.setShader(null);
        } else {
            p.setColor(ac);
            c.drawCircle(r, r, lr, p);
        }
        p.setColor(0xFFFFFFFF);
        c.drawCircle(r, r, Math.max(2f, r * 0.045f), p);
        return b;
    }

    static Bitmap playButton(int s, int ac, boolean playing) {
        Bitmap b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(ac);
        c.drawCircle(s / 2f, s / 2f, s / 2f - 1, p);
        p.setColor(0xFFFFFFFF);
        float u = s / 24f;
        if (playing) {
            c.drawRoundRect(8f * u, 6.5f * u, 11f * u, 17.5f * u, u * 0.6f, u * 0.6f, p);
            c.drawRoundRect(13f * u, 6.5f * u, 16f * u, 17.5f * u, u * 0.6f, u * 0.6f, p);
        } else {
            Path t = new Path();
            t.moveTo(9.5f * u, 6.5f * u);
            t.lineTo(9.5f * u, 17.5f * u);
            t.lineTo(18f * u, 12f * u);
            t.close();
            c.drawPath(t, p);
        }
        return b;
    }
}
