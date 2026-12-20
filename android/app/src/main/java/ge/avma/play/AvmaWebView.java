package ge.avma.play;

import android.content.Context;
import android.view.View;
import android.webkit.WebView;

/**
 * WebView, რომელიც "ხილულად" რჩება მაშინაც, როცა აპი ფონშია.
 *
 * Chromium-ი ფონში გადასულ (INVISIBLE) WebView-ს აჩერებს: document.visibilityState = "hidden",
 * ტაიმერები იზღუდება, YouTube-ის ფლეერი კი ზოგჯერ პაუზდება. აქ ვიზუალურ ხილვადობას ყოველთვის
 * VISIBLE-ად ვაცნობებთ, ხოლო აპის სიცოცხლეს PlaybackService (foreground service) უზრუნველყოფს.
 */
public class AvmaWebView extends WebView {
    public AvmaWebView(Context context) {
        super(context);
    }

    @Override
    protected void onWindowVisibilityChanged(int visibility) {
        if (visibility != View.GONE) {
            super.onWindowVisibilityChanged(View.VISIBLE);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasWindowFocus) {
        // ფოკუსის დაკარგვა (ეკრანის გამორთვა, სხვა აპი) დაკვრას არ უნდა ეხებოდეს
        super.onWindowFocusChanged(true);
    }
}
