# avma play — Android (APK)

WebView-ის გარსი, რომელიც ხსნის https://music.avma.ge/-ს და უზრუნველყოფს **ფონურ დაკვრას** Brave-ის გარეშე:

| რა | როგორ |
|---|---|
| აპი ფონში არ "იძინებს" | `PlaybackService` (foreground service, `mediaPlayback`) + PARTIAL_WAKE_LOCK + Wi-Fi lock |
| YouTube არ ჩერდება | `AvmaWebView` ყოველთვის "ხილულია"; `onPause()` არ გამოიძახება; `document.hidden` = false |
| ჩაკეტილი ეკრანი / შეტყობინება | `MediaSession` + `MediaStyle` (წინა / დაკვრა-პაუზა / შემდეგი) |
| ღილაკები ↔ გვერდი | ვებ → აპი: `window.AvmaNative.*`; აპი → ვებ: `window.__avmaNative.dispatch(...)` (`src/lib/nativeBridge.ts`) |
| ბატარეის ოპტიმიზაცია | პირველი დაკვრისას ერთხელ სთხოვს გამორთვას |
| ლოკალური მუსიკა | `<input type=file>` მხარდაჭერილია (`onShowFileChooser`) |
| გაზიარება | YouTube → Share → avma play (ისევე, როგორც PWA-ში) |

iOS-ზე ისევ Brave + PWA რჩება: ეს გარსი მხოლოდ Android-ისთვისაა, ვებ-კოდი კი საერთოა.

## აწყობა (GitHub-ზე, კომპიუტერზე არაფრის დაყენების გარეშე)

1. GitHub-ზე გახსენით repo -> **Actions** -> **Android APK** -> **Run workflow**.
2. ~5 წუთში გაშვების გვერდზე, **Artifacts**-ში გაჩნდება `avma-play-apk`. ჩამოტვირთეთ, ამოაარქივეთ და APK ტელეფონზე დააყენეთ.
3. განახლებების ხელმოწერის შესანარჩუნებლად (რომ ახალი APK ძველს გადააწეროს) Settings -> Secrets-ში დაამატეთ `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`. სანამ არ დაამატებთ, ყოველ აწყობაზე დროებითი გასაღები იქმნება.

ლოკალურად (არასავალდებულო): JDK 17 + Gradle 8.11 -> `cd android && gradle assembleRelease`.

## შეზღუდვები

- Google Play-ზე ასეთი აპი, სავარაუდოდ, არ დაიშვება (YouTube-ის ფონური დაკვრის პოლიტიკა). პირადი გამოყენებისთვისაა.
- თუ YouTube მომავალში ჩაშენებულ ფლეერს ფონზე შეუზღუდავს, სისტემური გზა მხოლოდ YouTube Premium-ია.
- აპს Activity-ის დახურვა (recents-იდან ამოგდება) აჩერებს: სერვისი Activity-ს ეყრდნობა, რადგან WebView მასშია.
