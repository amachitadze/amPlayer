export interface RadioStation {
  id: string;
  name: string;
  url: string;
  logo: string;
  description: string;
}

export const GEORGIAN_RADIO_STATIONS: RadioStation[] = [
  {
    id: 'radio_soma',
    name: 'Radio Soma (რადიო სომა)',
    url: 'https://tv.cdn.xsg.ge/cld9-1050/soma/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-soma.jpg',
    description: 'FM 102.4'
  },
  {
    id: 'radio_kalaki',
    name: 'Radio Kalaki (რადიო ქალაქი)',
    url: 'https://tv.cdn.xsg.ge/radiokalaki/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-kalaki.jpg',
    description: 'FM 101.9'
  },
  {
    id: 'dzveliqalaqi',
    name: 'Radio Dzveli Kalaki (ძველი ქალაქი)',
    url: 'https://tv.cdn.xsg.ge/cld9-1050/dzveliqalaqi/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-dzveli-qalaqi.jpg',
    description: 'Kutaisi FM 107.9'
  },
  {
    id: 'fortune',
    name: 'Radio Fortune (ფორტუნა)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/fortuna/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio-fortuna.jpg',
    description: 'პირველი რადიო ჰოლდინგი საქართველოში'
  },
  {
    id: 'fortunaplus',
    name: 'Fortuna Plus (ფორტუნა პლუს)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/fortunaplus/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/fortuna-plus.jpg',
    description: 'FM 103.4'
  },
  {
    id: 'ardaidardo',
    name: 'Ar Daidardo (არ დაიდარდო)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/ardaidardo/tracks-a1/mono.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/ar-daidardo.jpg',
    description: 'ქართული და პოპულარული მუსიკა'
  },
  {
    id: 'imedi',
    name: 'Radio Imedi (რადიო იმედი)',
    url: 'https://tv.cdn.xsg.ge/radioimedi/stream01/shoutcast',
    logo: 'https://radioimedi.ge/assets/images/logo.png',
    description: 'საინფორმაციო და მუსიკალური რადიო'
  },
  {
    id: 'palitra',
    name: 'Radio Palitra (რადიო პალიტრა)',
    url: 'https://radiostream.palitra.ge/stream.mp3',
    logo: 'https://www.radiopalitra.ge/templates/palitra/images/logo.png',
    description: 'საინფორმაციო-შემეცნებითი'
  },
  {
    id: 'gpb_1',
    name: 'First Radio (პირველი რადიო)',
    url: 'https://tv.cdn.xsg.ge/gpb-radio1/tracks-a1/index.m3u8',
    logo: 'https://1tv.ge/assets/images/logo.svg',
    description: 'სერვისი 102.4 FM'
  },
  {
    id: 'gpb_2',
    name: 'Radio Two (რადიო ორი)',
    url: 'https://tv.cdn.xsg.ge/gpb-radio2/tracks-a1/index.m3u8',
    logo: 'https://top-radio.ru/assets/image/radio/180/radio2ge.jpg',
    description: 'საზოგადოებრივი მაუწყებელი 100.9 FM'
  },
  {
    id: 'commersant',
    name: 'Radio Commersant (კომერსანტი)',
    url: 'https://radio.cdn.xsg.ge/fm-commersant-95.5/tracks-a1/mono.m3u8',
    logo: 'https://commersant.ge/assets/images/logo.png',
    description: 'ბიზნეს რადიო'
  },
  {
    id: 'avtoradio',
    name: 'Avtoradio (ავტორადიო)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/avtoradio/tracks-a1/mono.m3u8',
    logo: 'https://cdn.fortuna.ge/app/uploads/2024/02/avtoradio-logo-2024-02-08_07-48-41_122881.svg',
    description: 'ავტომობილისტების რადიო'
  },
  {
    id: 'starfm',
    name: 'Star FM (სთარ ფმ)',
    url: 'https://tv.cdn.xsg.ge/starfm/tracks-a1/index.m3u8',
    logo: 'https://starfm.ge/assets/img/logo.png',
    description: 'FM 93.9 - ყველა ვარსკვლავი აქ არის!'
  },
  {
    id: 'jazz',
    name: 'Radio Jazz (რადიო ჯაზი)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/jazzradio/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/0/43920.png',
    description: 'FM 92.4 - ყველაფერი ჯაზია'
  },
  {
    id: 'maestro',
    name: 'Radio Maestro (მაესტრო)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/maestro/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/2/43922.png',
    description: 'FM 94.1'
  },
  {
    id: 'shokoladi',
    name: 'Radio Shokoladi (შოკოლადი)',
    url: 'https://tv.cdn.xsg.ge/cld9-1050/shokoladi/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/4/43944.png',
    description: 'FM 98.5'
  },
  {
    id: 'gipa',
    name: 'Radio GIPA (ჯიპა)',
    url: 'https://tv.cdn.xsg.ge/cld9-0386/gipa/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/9/43959.png',
    description: 'FM 94.3'
  },
  {
    id: 'voice-of-abkhazia',
    name: 'Voice of Abkhazia (აფხაზეთის ხმა)',
    url: 'https://radio.cdn.xsg.ge/fm-abkhazetis-khma-98.9/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/2/43942.png',
    description: 'FM 98.9'
  },
  {
    id: 'ajara',
    name: 'Radio Ajara (აჭარის რადიო)',
    url: 'https://tv.cdn.xsg.ge/radioajara/tracks-a1/mono.m3u8',
    logo: 'https://ajaratv.ge/images/logo.png',
    description: 'FM 104.5'
  },
  {
    id: 'atinati',
    name: 'Radio Atinati (ათინათი)',
    url: 'https://tv.cdn.xsg.ge/cld9-1050/atinati/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/7/43917.png',
    description: 'Zugdidi FM 105.9'
  },
  {
    id: 'positive',
    name: 'Radio Positive (პოზიტივი)',
    url: 'https://stream.radiojar.com/sr4vzamzfnruv',
    logo: 'https://www.positive.ge/img/logo.png',
    description: 'FM 104.3'
  },
  {
    id: 'mtsvane',
    name: 'Green Radio (მწვანე რადიო)',
    url: 'https://tv.cdn.xsg.ge/cld9-1050/mtsvane/tracks-a1/mono.m3u8',
    logo: 'https://mtsvane.ge/images/logo.png',
    description: 'FM 107.1'
  },
  {
    id: 'radio105',
    name: 'Radio 105 (რადიო 105)',
    url: 'https://tv.cdn.xsg.ge/cld9-1050/radio105/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/5/43925.png',
    description: 'FM 105.0'
  },
  {
    id: 'hereti',
    name: 'Radio Hereti (ჰერეთი)',
    url: 'https://tv.cdn.xsg.ge/cld9-1050/hereti/tracks-a1/mono.m3u8',
    logo: 'https://cdn.onlineradiobox.com/img/logo/6/43916.png',
    description: 'Tbilisi 102.8 FM'
  }
];
