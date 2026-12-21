package ge.avma.play;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.widget.Toast;

/** ვიჯეტის ღილაკები: ბრძანება გადადის გვერდზე (რადიო, YouTube, პოდკასტი, ფაილები — ერთნაირად) */
public class WidgetActionReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String a = intent.getAction();
        if (a == null) return;
        if (!MainActivity.isAlive()) {
            Toast.makeText(context, R.string.widget_open_app, Toast.LENGTH_SHORT).show();
            return;
        }
        switch (a) {
            case WidgetUpdater.ACT_PREV: MainActivity.dispatch("previoustrack"); break;
            case WidgetUpdater.ACT_NEXT: MainActivity.dispatch("nexttrack"); break;
            case WidgetUpdater.ACT_SLEEP: MainActivity.dispatch("sleep"); break;
            case WidgetUpdater.ACT_TOGGLE: {
                boolean willPlay = !NowPlaying.playing;
                MainActivity.dispatch(willPlay ? "play" : "pause");
                NowPlaying.playing = willPlay; // ვებიდან დადასტურებამდე ვიჯეტი მაშინვე რეაგირებს
                WidgetUpdater.update(context);
                break;
            }
            default: break;
        }
    }
}
