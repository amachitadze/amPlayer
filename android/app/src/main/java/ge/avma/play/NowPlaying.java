package ge.avma.play;

/** მიმდინარე ტრეკის მონაცემები (ვებიდან მოდის window.AvmaNative-ით). */
final class NowPlaying {
    static volatile String title = "AvMa Play";
    static volatile String artist = "";
    static volatile String album = "";
    static volatile String artworkUrl = "";
    static volatile boolean playing = false;
    static volatile String mode = "";
    static volatile boolean sleep = false;

    private NowPlaying() { }

    static void set(String t, String a, String al, String art) {
        title = clip(t, 200, "AvMa Play");
        artist = clip(a, 200, "");
        album = clip(al, 200, "");
        // მხოლოდ https სურათი
        String u = clip(art, 1000, "");
        artworkUrl = u.startsWith("https://") ? u : "";
    }

    private static String clip(String s, int max, String fallback) {
        if (s == null || s.isEmpty()) return fallback;
        return s.length() > max ? s.substring(0, max) : s;
    }
}
