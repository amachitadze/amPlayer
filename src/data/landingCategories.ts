export interface LandingCategory {
  id: 'youtube' | 'radio' | 'local' | 'world_radio';
  title: string;
  subtitle: string;
  badge: string;
  iconType: 'youtube' | 'radio' | 'local' | 'world_radio';
  
  // Styling
  iconBgColor: string;     // e.g. 'bg-red-500'
  iconShadowColor: string; // e.g. 'shadow-red-500/30'
  accentColor: string;     // e.g. 'text-red-500'
  hoverBorderColor: string;// e.g. 'hover:border-red-500/40'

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
  subtitle: 'აირჩიეთ მოსასმენი რეჟიმი და დაიწყეთ მუსიკალური მოგზაურობა',
  footerText: 'ი ს ი ა მ ო ვ ნ ე თ   უ წ ყ ვ ე ტ ი   დ ა კ ვ რ ი თ',
  
  categories: [
    {
      id: 'youtube',
      title: 'YouTube Music',
      subtitle: 'პლეილისტები და ვიდეო',
      badge: 'ონლაინ მუსიკა',
      iconType: 'youtube',
      iconBgColor: 'bg-[#FF0000]',
      iconShadowColor: 'shadow-red-500/25',
      accentColor: 'text-[#FF0000]',
      hoverBorderColor: 'hover:border-red-500/40',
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
      subtitle: 'პირდაპირი ჩართვები',
      badge: 'FM სადგურები',
      iconType: 'radio',
      iconBgColor: 'bg-[#2563EB]',
      iconShadowColor: 'shadow-blue-500/25',
      accentColor: 'text-[#2563EB]',
      hoverBorderColor: 'hover:border-blue-500/40',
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
      id: 'local',
      title: 'ლოკალური მუსიკა',
      subtitle: 'ფაილები მოწყობილობიდან',
      badge: 'ინტერნეტის გარეშე',
      iconType: 'local',
      iconBgColor: 'bg-[#10B981]',
      iconShadowColor: 'shadow-emerald-500/25',
      accentColor: 'text-[#10B981]',
      hoverBorderColor: 'hover:border-emerald-500/40',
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
    },
    {
      id: 'world_radio',
      title: 'საერთაშორისო რადიო',
      subtitle: 'ესპანური, ლათინო & მსოფლიო',
      badge: 'გლობალური ეთერი',
      iconType: 'world_radio',
      iconBgColor: 'bg-[#9333EA]',
      iconShadowColor: 'shadow-purple-500/25',
      accentColor: 'text-[#9333EA]',
      hoverBorderColor: 'hover:border-purple-500/40',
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
    }
  ]
};
