/** ვერსიის ცვლილებები — პირველი ჩანაწერი მიმდინარე ვერსიაა; ყოველ გამოშვებაზე ახალი ჩანაწერი ემატება თავში */
export interface ChangelogEntry {
  version: string;
  ka: string[];
  en: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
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
