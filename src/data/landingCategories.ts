export interface LandingCategory {
  id: 'youtube' | 'radio' | 'local' | 'world_radio' | 'podcast';
  title: string;
  subtitle: string;
  badge: string;
  statusBadge: string;
  iconType: 'youtube' | 'radio' | 'local' | 'world_radio' | 'podcast';
  
  // Styling (No drop shadows, delicate warm subtle borders & tints)
  iconBgColor: string;     // e.g. 'bg-[#E11D48]'
  accentColor: string;     // e.g. 'text-[#E11D48]'
  borderColor: string;     // subtle calm border
  hoverBorderColor: string;// subtle hover border
  bgTint: string;          // very subtle background tint
  badgeBg: string;         // status badge background
  badgeText: string;       // status badge text

  // Info Modal content
  modalTitle: string;
  modalSubtitle: string;
  modalDescription: string;
  modalFeatures: string[];
}

export interface LandingPageConfig {
  headerBadge: string;
  mainTitle: string;
  subtitle: string;
  footerText: string;
  categories: LandingCategory[];
}

export const LANDING_PAGE_CONFIG: LandingPageConfig = {
  headerBadge: 'PREMIUM AUDIO PLAYER',
  mainTitle: 'avma Player',
  subtitle: 'აირჩიეთ სასურველი რეჟიმი და დაიწყეთ მუსიკალური მოგზაურობა',
  footerText: 'ისიამოვნეთ უწყვეტი დაკვრით • avma Play',
  
  categories: [
    {
      id: 'youtube',
      title: 'YouTube Music',
      subtitle: 'ონლაინ პლეილისტები & ვიდეო',
      badge: 'ონლაინ მუსიკა',
      statusBadge: 'HQ AUDIO',
      iconType: 'youtube',
      iconBgColor: 'bg-[#DC2626]',
      accentColor: 'text-[#EF4444]',
      borderColor: 'border-red-500/25 dark:border-red-500/30',
      hoverBorderColor: 'hover:border-red-500/60',
      bgTint: 'bg-red-500/[0.03] dark:bg-red-500/[0.04]',
      badgeBg: 'bg-red-500/10 border-red-500/25',
      badgeText: 'text-red-500 dark:text-red-400',
      modalTitle: 'YouTube Music',
      modalSubtitle: 'ონლაინ პლეილისტები & ვიდეო',
      modalDescription: 'YouTube მუსიკალური რეჟიმი გაძლევთ საშუალებას მოუსმინოთ და უყუროთ სასურველ ტრეკებს, შექმნათ მორგებული ფლეილისტები და გაუშვათ ფონურ რეჟიმში.',
      modalFeatures: [
        'ულიმიტო მორგებული ფლეილისტების შექმნა',
        'YouTube ბმულების სწრაფი დამატება და გაზიარება',
        'ფონური დაკვრა და ეკრანის დაბლოკვისას მოსმენა',
        'ძილის ტაიმერი (Auto Sleep Timer)',
        'Shuffle და Loop რეჟიმები'
      ]
    },
    {
      id: 'radio',
      title: 'ქართული რადიო',
      subtitle: 'საქართველოს FM პირდაპირი ეთერი',
      badge: 'FM სადგურები',
      statusBadge: 'LIVE FM',
      iconType: 'radio',
      iconBgColor: 'bg-[#2563EB]',
      accentColor: 'text-[#3B82F6]',
      borderColor: 'border-blue-500/25 dark:border-blue-500/30',
      hoverBorderColor: 'hover:border-blue-500/60',
      bgTint: 'bg-blue-500/[0.03] dark:bg-blue-500/[0.04]',
      badgeBg: 'bg-blue-500/10 border-blue-500/25',
      badgeText: 'text-blue-500 dark:text-blue-400',
      modalTitle: 'ქართული რადიო',
      modalSubtitle: 'საქართველოს FM პირდაპირი ეთერი',
      modalDescription: 'საქართველოს ყველა წამყვანი FM და ონლაინ რადიოსადგურის პირდაპირი ეთერი. ისარგებლეთ ანალოგური ტუნერით და Car Mode რეჟიმით.',
      modalFeatures: [
        'ავთენტური ანალოგური FM ტუნერის სკალა',
        'ყველა პოპულარული ქართული რადიოსადგური',
        'Car Mode — მანქანაში უსაფრთხო მართვისთვის',
        'ფავორიტი რადიოების სია',
        'ავტო-გათიშვის ტაიმერი (Sleep Timer)'
      ]
    },
    {
      id: 'world_radio',
      title: 'საერთაშორისო რადიო',
      subtitle: 'ესპანური, ლათინო & მსოფლიო',
      badge: 'გლობალური ეთერი',
      statusBadge: 'GLOBAL LIVE',
      iconType: 'world_radio',
      iconBgColor: 'bg-[#9333EA]',
      accentColor: 'text-[#A855F7]',
      borderColor: 'border-purple-500/25 dark:border-purple-500/30',
      hoverBorderColor: 'hover:border-purple-500/60',
      bgTint: 'bg-purple-500/[0.03] dark:bg-purple-500/[0.04]',
      badgeBg: 'bg-purple-500/10 border-purple-500/25',
      badgeText: 'text-purple-500 dark:text-purple-400',
      modalTitle: 'საერთაშორისო რადიო',
      modalSubtitle: 'ესპანური, ლათინო & მსოფლიო ჟანრები',
      modalDescription: 'მსოფლიო და ესპანური რადიოსადგურების მრავალფეროვანი კოლექცია ჟანრობრივი დაჯგუფებით (ესპანეთი, ლათინური ამერიკა, ევროპა, აშშ).',
      modalFeatures: [
        'ესპანური (Spain Hits, Los 40, SER, Dial, Kiss FM)',
        'ლათინო ამერიკული (Reggaeton, Salsa, Bachata, Cumbia)',
        'Jazz & Blues, Deep House, Rock Classics, Lo-Fi, Retro',
        'გლობალური FM ტუნერის სკალა და ჟანრების მენიუ',
        'Car Mode და რჩეული სადგურების სია'
      ]
    },
    {
      id: 'podcast',
      title: 'პოდკასტები',
      subtitle: 'RSS, Apple & აუდიო შოუები',
      badge: 'ეპიზოდები',
      statusBadge: 'NEW EPISODES',
      iconType: 'podcast',
      iconBgColor: 'bg-[#EA580C]',
      accentColor: 'text-[#F97316]',
      borderColor: 'border-orange-500/25 dark:border-orange-500/30',
      hoverBorderColor: 'hover:border-orange-500/60',
      bgTint: 'bg-orange-500/[0.03] dark:bg-orange-500/[0.04]',
      badgeBg: 'bg-orange-500/10 border-orange-500/25',
      badgeText: 'text-orange-500 dark:text-orange-400',
      modalTitle: 'პოდკასტები (Podcasts)',
      modalSubtitle: 'RSS & აუდიო ეპიზოდების ფლეიერი',
      modalDescription: 'მოუსმინეთ თქვენს საყვარელ პოდკასტებს. ჩასვით ნებისმიერი RSS ან Apple Podcast ბმული, მოძებნეთ გლობალურ კატალოგში და შეინახეთ თქვენს პირად ბიბლიოთეკაში.',
      modalFeatures: [
        'ნებისმიერი RSS Feed და Apple Podcasts ბმულის მხარდაჭერა',
        'პოდკასტების ონლაინ ძიება და 1-დაწკაპუნებით გამოწერა',
        'მოსმენის პროგრესის დამახსოვრება (Resume Playback)',
        'გადახვევის კონტროლი (-10წმ / +30წმ) და სიჩქარის რეგულირება (1x-2x)',
        'ფავორიტი ეპიზოდების შენახვა და ძილის ტაიმერი'
      ]
    },
    {
      id: 'local',
      title: 'ლოკალური მუსიკა',
      subtitle: 'ფაილები მოწყობილობიდან',
      badge: 'ინტერნეტის გარეშე',
      statusBadge: '100% OFFLINE',
      iconType: 'local',
      iconBgColor: 'bg-[#059669]',
      accentColor: 'text-[#10B981]',
      borderColor: 'border-emerald-500/25 dark:border-emerald-500/30',
      hoverBorderColor: 'hover:border-emerald-500/60',
      bgTint: 'bg-emerald-500/[0.03] dark:bg-emerald-500/[0.04]',
      badgeBg: 'bg-emerald-500/10 border-emerald-500/25',
      badgeText: 'text-emerald-500 dark:text-emerald-400',
      modalTitle: 'ლოკალური მუსიკა',
      modalSubtitle: 'მოწყობილობის აუდიო ფლეიერი',
      modalDescription: 'მოუსმინეთ თქვენს ტელეფონში ან კომპიუტერში შენახულ მუსიკალურ კოლექციას სრულიად ოფლაინ, მაღალი ხარისხით.',
      modalFeatures: [
        'MP3, WAV, FLAC, AAC, M4A ფორმატების მხარდაჭერა',
        '100% ოფლაინ მუშაობა ინტერნეტის გარეშე',
        'საქაღალდეებისა და ფაილების მარტივი იმპორტი',
        'ლოკალური ფლეილისტების მართვა',
        'ხმის სუფთა და უწყვეტი დაკვრა'
      ]
    }
  ]
};
