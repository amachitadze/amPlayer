/** ვერსიის ცვლილებები — პირველი ჩანაწერი მიმდინარე ვერსიაა; ყოველ გამოშვებაზე ახალი ჩანაწერი ემატება თავში */
export interface ChangelogEntry {
  version: string;
  ka: string[];
  en: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.7.0',
    ka: ["აპი აჩვენებს ნებართვების მდგომარეობას და აქვს სატესტო შეტყობინება","ნებართვას გთხოვთ მხოლოდ მაშინ, როცა დაკვრისთვის საჭიროა","ახალი ვერსიისას ჩანს, რა შეიცვალა; პარამეტრებში შეგიძლიათ შეამოწმოთ","APK ახლდება ბრაუზერით და მხოლოდ მაშინ, როცა Android-ის ნაწილი იცვლება"],
    en: ["The app shows permission status and can send a test notification","Permissions are asked only when playback needs them","New versions show what changed; you can check in Settings","The APK updates through the browser, only when its Android part changes"],
  },
  {
    version: '1.6.10',
    ka: [
      'რადიოზე სიხშირე აღარ მეორდება',
      'გასუფთავდა გამოუყენებელი YouTube ავტორიზაციის კოდი',
    ],
    en: [
      'Radio no longer shows the frequency twice',
      'Removed unused YouTube sign-in code',
    ],
  },
  {
    version: '1.6.9',
    ka: [
      'პლანშეტისა და კომპიუტერის ვერსია განახლდა ახალ დიზაინთან შესაბამისად',
      'რადიოს კომპიუტერის ვერსიას მარცხენა მენიუ აქვს: რეჟიმები, ძიება და სადგურები',
      'შეკეცილ მენიუში სადგურების ხატულები და ძიების ღილაკი ჩანს',
      'გვერდით მენიუში პლეილისტებს ყდების კოლაჟი აქვს',
    ],
    en: [
      'Tablet and desktop versions updated to match the new design',
      'Radio on desktop now has a left menu: modes, search and stations',
      'The collapsed menu shows station icons and a search button',
      'Playlists in the side menu use the cover collage',
    ],
  },
  {
    version: '1.6.8',
    ka: [
      'პლეილისტებს აქვს ყდების კოლაჟი, ტრეკების რაოდენობა მარცხნივაა',
      'ჩართულ პლეილისტს გვერდიდან ვინილი გამოუჩანს',
      'გრანდ მენიუში პლეილისტების გადაადგილება დაბრუნდა',
      'დაკვრის ღილაკები პროგრესსა და ქვედა ღილაკებს შორის ცენტრშია',
    ],
    en: [
      'Playlists show a cover collage, with the track count on the left',
      'The active playlist shows a vinyl peeking out',
      'Playlist reordering is back in the main menu',
      'Playback buttons are centered between the progress bar and the bottom buttons',
    ],
  },
  {
    version: '1.6.7',
    ka: [
      'პოდკასტებში YouTube Shorts და ძალიან მოკლე ვიდეოები აღარ ჩანს',
      'განახლების შემდეგ ამოდის ეს ბარათი — რა შეიცვალა და რომელი ვერსიაა',
    ],
    en: [
      'YouTube Shorts and very short videos no longer appear in podcasts',
      'After an update this card shows what changed and which version you have',
    ],
  },
];

export const CURRENT_VERSION = CHANGELOG[0].version;
